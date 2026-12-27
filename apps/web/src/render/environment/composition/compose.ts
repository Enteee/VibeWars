/**
 * Map 2.0's composition (#4925): a scene description turned into planes,
 * each a display list the scene shows at one depth of its existing layer
 * order (ADR-0051): the ground's floor, each layer's walls, each deck
 * layer's side faces and top, and each climb's stairs. What is the same
 * everywhere (the ground's patches and cover) is dealt per cell, seeded by
 * the cell, so a tile draws only the cells it shows and any tile, baked in
 * any order, draws the same.
 */

import type { RenderItem } from "../../render-order.js";
import { clip, fill, put, type Placed } from "../../vector/display-list.js";
import {
  boxOfPoints,
  cutToConvex,
  distanceToOutline,
  grownBox,
  insideOf,
  insidePolygon,
  joinPaths,
  outlineNear,
  polygonPath,
  type Box,
  type Point,
} from "../../vector/path.js";
import {
  asIs,
  nothingBuilt,
  partRandom,
  place,
  placing,
  within,
  type Built,
  type Moving,
} from "../components/component.js";
import { stairs } from "../components/elevation.js";
import { groundPatches, pitRim, plateCell } from "../components/ground.js";
import { paving, transitionBorder } from "../components/surface.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import { DECOR_COMPONENTS, GROWTH_FACES } from "../components/nature.js";
import { ruinedWall, stoneDeck } from "../components/structures.js";
import { lavaStream } from "../components/lava.js";
import { glowPool, pool } from "../components/water.js";
import type { DeckPlatform, DecorPlacement, EnvironmentScene } from "./map-interpretation.js";
import { siteOf } from "./placement.js";
import { scattering, scatteringCell } from "./scatter.js";
import { composeRandom } from "./seed.js";
import { layingTransitions, type TransitionBand } from "./transitions.js";

/** Art drawn on a floor and nowhere else. */
const onFloor = (floor: Placed[]): Built => ({ ...nothingBuilt(), floor });

/** One run of a plane's paint order: a fixed list, or one pass of its cells. */
export type Stratum =
  | { readonly kind: "static"; readonly placed: readonly Placed[] }
  | { readonly kind: "cells"; readonly pass: number };

/**
 * What a plane is lit by: the scene's light map over it, a tint on it
 * (it stands over its layer's map), or itself (#5149): over its layer's
 * map and untinted, as a glow pool's surface is.
 */
export type PlaneLight = "light-map" | "tint" | "self";

export interface Plane {
  readonly key: string;
  readonly item: RenderItem;
  readonly light: PlaneLight;
  readonly strata: readonly Stratum[];
  /**
   * Its floors' outlines, each filled flat in its material's base tone
   * (water in its own): shown under its tiles, so a tile not baked yet
   * shows its floor's colour, never the clear colour (#5060). None for
   * a plane with no floor.
   */
  readonly underlay: readonly Placed[];
}

/** The side of a cell, world units. */
export const CELL = 160;
/** How far a cell's art can reach past its edge: a tile asks for the cells this near too. */
export const CELL_REACH = 48;
/** The passes a ground cell deals: patches, cover patches, clumps, blades. */
export const CELL_PASSES = 4;

/** How dense the ground cover grows (research.md): one at the map's edge, little on open floor, none on a fight's floor. */
const EDGE_REACH = 260;
const RUIN_REACH = 90;
const OPEN_FLOOR = 0.18;
/** How deep the darkening round a pit's rim reaches onto the ground (§8.3). */
const PIT_RIM = 5;

/** A moving element (#4931) and the plane it stands on, shown just over that plane. */
export interface Standing {
  readonly item: RenderItem;
  readonly moving: Moving;
}

/** A ground cell's art: its paints by pass, and what of it moves, on the ground's floor. */
export interface CellArt {
  readonly passes: readonly (readonly Placed[])[];
  readonly moving: readonly Moving[];
}

/** Where the ground's floor plane paints, and what moves on it stands. */
export const GROUND_FLOOR: RenderItem = { kind: "ground-grain", part: "floor" };

/** The planes env2 draws `scene` in. */
export interface Composition {
  readonly planes: readonly Plane[];
  /** What moves, beyond the ground cells' scattering. */
  readonly moving: readonly Standing[];
  /** What each moving element's phase is seeded by. */
  readonly motionSeed: number;
  /** The ground cover's density at a point, 0 to 1. */
  readonly coverWeight: (at: Point) => number;
  /** Ground cell `cx`, `cy`'s art. */
  readonly cell: (cx: number, cy: number) => CellArt;
  /** `cell` a step at a time, so a tile's first cells spread over frames (#4932). */
  readonly dealing: (cx: number, cy: number) => Generator<void, CellArt>;
}

/**
 * Composes `scene` into planes, its floor scattered at `density` times
 * its biome's own. Deterministic: the same scene always gives the same paints.
 */
export function compose(scene: EnvironmentScene, density = 1): Composition {
  const steps = composing(scene, density);
  for (;;) {
    const step = steps.next();
    if (step.done === true) {
      return step.value;
    }
  }
}

/** How near a prop stands to a deck's foot edge to be at that deck's foot. */
const AT_FOOT = 8;

/** The deck above `prop`'s layer at whose foot edge `prop` stands, if any. */
function deckFootAt(scene: EnvironmentScene, prop: DecorPlacement): DeckPlatform | undefined {
  return scene.decks.find(
    (deck) =>
      deck.layer > prop.layer &&
      deck.edges.some((edge) => distanceToOutline(prop.at, [edge.from, edge.to]) <= AT_FOOT),
  );
}

/** The ground's floor of `scene`, which every map has. */
function groundOf(scene: EnvironmentScene): EnvironmentScene["floors"][number] {
  const ground = scene.floors.find(({ source }) => source === "ground");
  if (ground === undefined) {
    throw new Error(`env2: map ${scene.mapId} has no ground`);
  }
  return ground;
}

/**
 * The colour the ground's base is filled with, known before anything is
 * composed. Plates lie on their bed (#5052): the joints between them are
 * the base showing through.
 */
export function groundBedOf(scene: EnvironmentScene): number {
  const material = MATERIALS[groundOf(scene).material];
  return material.pattern === "plates" ? material.seam : material.base;
}

/**
 * `compose` a piece at a time: each step one water body, floor, band,
 * pit, deck, wall, flight or prop, so a map's load spreads it over
 * frames (#4932). The same paints as `compose`.
 */
export function* composing(scene: EnvironmentScene, density = 1): Generator<void, Composition> {
  const ground = scene.ground;
  const floorPaints = new Map<number, Placed[]>();
  const floorOf = (layer: number): Placed[] => {
    const list = floorPaints.get(layer) ?? [];
    floorPaints.set(layer, list);
    return list;
  };
  const sidePaints = new Map<number, Placed[]>();
  const sideOf = (layer: number): Placed[] => {
    const list = sidePaints.get(layer) ?? [];
    sidePaints.set(layer, list);
    return list;
  };
  const glowPaints = new Map<number, Placed[]>();
  const glowOf = (layer: number): Placed[] => {
    const list = glowPaints.get(layer) ?? [];
    glowPaints.set(layer, list);
    return list;
  };
  const wallPaints = new Map<number, Placed[]>();
  const wallsOf = (layer: number): Placed[] => {
    const list = wallPaints.get(layer) ?? [];
    wallPaints.set(layer, list);
    return list;
  };
  const stairPaints = new Map<number, Placed[]>();

  // The ground's base: its material over its outline, its openings cut out.
  const groundFloor = groundOf(scene);
  const groundMaterial = MATERIALS[groundFloor.material];
  const groundBed = groundBedOf(scene);
  const base: Placed[] = [];
  put(
    base,
    fill(
      joinPaths([polygonPath(groundFloor.outline), ...groundFloor.holes.map(polygonPath)]),
      groundBed,
      1,
      "evenodd",
    ),
  );

  // Paving, then where materials meet, then water, on each floor: water
  // paints last, as the legacy renderer's does, so a paving reaching into
  // a pool shows only round it (Canthan Terraces' paddy bunds, #5091).
  for (const floor of scene.floors) {
    if (floor.source !== "paving") {
      continue;
    }
    const spec = {
      outline: floor.outline.map(({ x, y }) => ({ x, y: y - floor.lift })),
      holes: floor.holes.map((hole) => hole.map(({ x, y }) => ({ x, y: y - floor.lift }))),
      material: floor.material,
    };
    yield* placing(
      onFloor(floorOf(floor.layer)),
      paving,
      spec,
      asIs(paving),
      composeRandom(scene, `paving:${floor.id}`),
      scene.light,
    );
    // A lava stream's molten sheet goes to its layer's own plane, as a glow pool's surface does; its banks stay lit with the floor.
    if (floor.molten) {
      place(
        onFloor(glowOf(floor.layer)),
        lavaStream,
        spec,
        asIs(lavaStream),
        composeRandom(scene, `lava:${floor.id}`),
        scene.light,
      );
    }
    yield;
  }
  // Each band seeded by its own id, so editing one region leaves every other band as it was.
  const mapSeed = composeRandom(scene, "transitions")();
  const { bands } = yield* layingTransitions(scene);
  for (const band of bands) {
    const lifted = (points: readonly Point[]) =>
      points.map(({ x, y }) => ({ x, y: y - band.lift }));
    place(
      onFloor(floorOf(band.layer)),
      transitionBorder,
      { ...band, boundary: lifted(band.boundary), band: lifted(band.band) },
      asIs(transitionBorder),
      partRandom(mapSeed, band.id),
      scene.light,
    );
    yield;
  }
  for (const body of scene.water) {
    place(
      onFloor(floorOf(body.layer)),
      pool,
      body,
      asIs(pool),
      composeRandom(scene, `water:${body.id}`),
      scene.light,
    );
    // A glow pool's surface goes to its layer's own plane, over the light map; its shore stays lit with the floor.
    if (body.glow) {
      place(
        onFloor(glowOf(body.layer)),
        glowPool,
        body,
        asIs(glowPool),
        composeRandom(scene, `glow:${body.id}`),
        scene.light,
      );
    }
    yield;
  }

  // The ground darkened just outside each pit, above its transition band.
  for (const { outline } of scene.openings) {
    pitRim(floorOf(ground), outline, scene.light, PIT_RIM);
    yield;
  }

  // Decks: the shadow on the floor below, the side faces, the top. Lower decks first.
  const deckTops = new Map<number, Placed[]>();
  for (const platform of [...scene.decks].sort((a, b) => a.layer - b.layer)) {
    const below = platform.layer - 1;
    const floorLift =
      below === ground ? 0 : (scene.decks.find((d) => d.layer === below)?.lift ?? 0);
    const tops = deckTops.get(platform.layer) ?? [];
    deckTops.set(platform.layer, tops);
    yield* placing(
      {
        floor: below === ground ? floorOf(below) : (deckTops.get(below) ?? floorOf(below)),
        side: sideOf(platform.layer),
        top: tops,
        moving: [],
      },
      stoneDeck,
      { platform, floorLift },
      asIs(stoneDeck),
      composeRandom(scene, `deck:${platform.id}`),
      scene.light,
    );
    yield;
  }
  for (const piece of scene.walls) {
    const list = wallsOf(piece.layer);
    const built: Built = {
      floor:
        piece.layer === ground
          ? floorOf(ground)
          : (deckTops.get(piece.layer) ?? floorOf(piece.layer)),
      side: list,
      top: [],
      moving: [],
    };
    yield* placing(
      built,
      ruinedWall,
      piece,
      asIs(ruinedWall),
      composeRandom(scene, `wall:${piece.id}`),
      scene.light,
    );
    list.push(...built.top);
    yield;
  }
  for (const flight of scene.stairs) {
    const upper = Math.max(flight.from, flight.to);
    const list = stairPaints.get(upper) ?? [];
    stairPaints.set(upper, list);
    place(
      { ...nothingBuilt(), side: list },
      stairs,
      flight,
      { ...asIs(stairs), variant: flight.look === "ladder" ? "ladder" : "stairs" },
      composeRandom(scene, `stair:${flight.id}`),
      scene.light,
    );
    yield;
  }
  // The props env2 draws, on their floors; what of them moves, over them.
  const moving: Standing[] = [];
  for (const prop of scene.decor) {
    if (prop.drawnBy !== "env2") {
      continue;
    }
    const component = DECOR_COMPONENTS.get(prop.kind);
    if (component === undefined) {
      throw new Error(`env2 draws no ${prop.kind}`);
    }
    const list =
      prop.layer === ground ? floorOf(ground) : (deckTops.get(prop.layer) ?? floorOf(prop.layer));
    // Growth draws up the face it stands at, into that face's plane: a deck's
    // side plane at a deck's foot, else its layer's wall plane (#5051).
    const climbs = component.layers.includes("side");
    const deck = climbs ? deckFootAt(scene, prop) : undefined;
    const built: Built = {
      ...nothingBuilt(),
      floor: list,
      side: climbs ? (deck === undefined ? wallsOf(prop.layer) : sideOf(deck.layer)) : [],
    };
    const asked = climbs
      ? { ...prop, variant: GROWTH_FACES.indexOf(deck === undefined ? "wall" : "deck") }
      : prop;
    place(
      built,
      component,
      { biome: scene.biome, ascentAct: scene.ascentAct },
      within(component, { x: prop.at.x, y: prop.at.y - prop.lift }, asked),
      composeRandom(scene, `decor:${prop.id}`),
      scene.light,
    );
    const item: RenderItem =
      prop.layer === ground ? GROUND_FLOOR : { kind: "deck", deckLayer: prop.layer };
    moving.push(...built.moving.map((one) => ({ item, moving: one })));
    yield;
  }

  const coverWeight = weightOf(scene, bands);
  const scatter = scattering(siteOf(scene, bands), coverWeight, density);
  yield;
  const plateSalt = Math.floor(composeRandom(scene, "plates")() * 0x7fffffff);
  const dealing = function* (cx: number, cy: number): Generator<void, CellArt> {
    const random = composeRandom(scene, `cell:${String(cx)}:${String(cy)}`);
    const box = { left: cx * CELL, top: cy * CELL, size: CELL };
    const centre = { x: box.left + CELL / 2, y: box.top + CELL / 2 };
    const patches: Placed[] = [];
    if (insidePolygon(centre, scene.outline) || distanceToOutline(centre, scene.outline) < CELL) {
      const over = { left: box.left, top: box.top, right: box.left + CELL, bottom: box.top + CELL };
      if (groundMaterial.pattern === "plates") {
        plateCell(patches, over, groundFloor, groundMaterial, random, plateSalt, scene.light);
      } else if (
        insidePolygon(centre, groundFloor.outline) &&
        distanceToOutline(centre, groundFloor.outline) > CELL / Math.SQRT2 + CELL_REACH
      ) {
        groundPatches(patches, over, groundMaterial, random);
      } else {
        // A cell on the ground's edge runs past it, out over the void: its patches stop at the edge (#5204).
        const laid: Placed[] = [];
        groundPatches(laid, over, groundMaterial, random);
        const reach = grownBox(over, CELL_REACH);
        const near = cutToConvex(groundFloor.outline, [
          { x: reach.left, y: reach.top },
          { x: reach.right, y: reach.top },
          { x: reach.right, y: reach.bottom },
          { x: reach.left, y: reach.bottom },
        ]);
        // Cut to the cell's reach too, so its clip asks for this cell's tiles, not the whole map's.
        put(patches, clip(polygonPath(near), laid));
      }
    }
    yield;
    const { passes, moving: swaying } = yield* scatteringCell(scatter, cx, cy);
    return { passes: [patches, ...passes], moving: swaying };
  };
  const cell = (cx: number, cy: number): CellArt => {
    const steps = dealing(cx, cy);
    for (;;) {
      const step = steps.next();
      if (step.done === true) {
        return step.value;
      }
    }
  };

  // Each floor flat, in the order its art paints: the ground or deck tops, paving, then water.
  const underlays = new Map<number, Placed[]>();
  const underlayOf = (layer: number): Placed[] => {
    const list = underlays.get(layer) ?? [];
    underlays.set(layer, list);
    return list;
  };
  const liftedPath = (points: readonly Point[], lift: number) =>
    polygonPath(points.map(({ x, y }) => ({ x, y: y - lift })));
  underlayOf(ground).push(...base);
  for (const platform of [...scene.decks].sort((a, b) => a.layer - b.layer)) {
    put(
      underlayOf(platform.layer),
      fill(liftedPath(platform.footprint, platform.lift), MATERIALS[platform.material].base),
    );
  }
  for (const floor of scene.floors) {
    if (floor.source === "paving") {
      put(
        underlayOf(floor.layer),
        fill(
          joinPaths([floor.outline, ...floor.holes].map((ring) => liftedPath(ring, floor.lift))),
          MATERIALS[floor.material].base,
          1,
          "evenodd",
        ),
      );
    }
  }
  for (const body of scene.water) {
    put(
      underlayOf(body.layer),
      fill(
        liftedPath(body.outline, body.lift),
        body.depth === "deep" ? SHARED.deep : SHARED.shallow,
      ),
    );
  }

  const planes: Plane[] = [
    {
      key: "ground",
      item: GROUND_FLOOR,
      light: "light-map",
      underlay: underlayOf(ground),
      strata: [
        { kind: "static", placed: base },
        { kind: "cells", pass: 0 },
        { kind: "cells", pass: 1 },
        { kind: "static", placed: floorOf(ground) },
        { kind: "cells", pass: 2 },
        { kind: "cells", pass: 3 },
      ],
    },
    ...[...wallPaints].map(([layer, placed]): Plane => ({
      key: `wall-${String(layer)}`,
      item: { kind: "wall", layer },
      light: "tint",
      strata: [{ kind: "static", placed }],
      underlay: [],
    })),
    ...[...sidePaints].map(([layer, placed]): Plane => ({
      key: `side-${String(layer)}`,
      item: { kind: "side-face", deckLayer: layer },
      light: "light-map",
      strata: [{ kind: "static", placed }],
      underlay: [],
    })),
    ...[...deckTops].map(([layer, placed]): Plane => ({
      key: `deck-${String(layer)}`,
      item: { kind: "deck", deckLayer: layer },
      light: "light-map",
      strata: [
        {
          kind: "static",
          placed: [...placed, ...(layer === ground ? [] : (floorPaints.get(layer) ?? []))],
        },
      ],
      underlay: layer === ground ? [] : (underlays.get(layer) ?? []),
    })),
    // A floor with no deck under it: water sunk in a pit below the ground (#5074), where the legacy renderer draws it.
    ...[...floorPaints]
      .filter(([layer]) => layer !== ground && !deckTops.has(layer))
      .map(([layer, placed]): Plane => ({
        key: `floor-${String(layer)}`,
        item: { kind: "water", layer, part: "surface" },
        light: "light-map",
        strata: [{ kind: "static", placed }],
        underlay: underlays.get(layer) ?? [],
      })),
    ...[...glowPaints].map(([layer, placed]): Plane => ({
      key: `glow-${String(layer)}`,
      item: { kind: "water", layer, part: "glow" },
      light: "self",
      strata: [{ kind: "static", placed }],
      underlay: [],
    })),
    ...[...stairPaints].map(([layer, placed]): Plane => ({
      key: `stair-${String(layer)}`,
      item: { kind: "ramp", upperLayer: layer },
      light: "light-map",
      strata: [{ kind: "static", placed }],
      underlay: [],
    })),
  ];
  const motionSeed = Math.floor(composeRandom(scene, "motion")() * 2 ** 32);
  return { planes, moving, motionSeed, coverWeight, cell, dealing };
}

/** Whether `at` lies in `box`, edges included. */
const inBox = (at: Point, box: Box): boolean =>
  at.x >= box.left && at.x <= box.right && at.y >= box.top && at.y <= box.bottom;

/**
 * The ground cover's density at a point (research.md "The vegetation
 * pass", and the #4924 review: push it harder at the edges and along the
 * ruins, keep the fight's floors clear): one at the ground's edge and
 * along walls and deck faces, a little on open floor, none on water,
 * paving or its transition band, stairs, decks, openings or a fight's floor.
 */
function weightOf(
  scene: EnvironmentScene,
  bands: readonly TransitionBand[],
): (at: Point) => number {
  const clearOf = [
    ...bands.map(({ band }) => ({ outline: band, margin: 4 })),
    ...scene.water.map(({ outline }) => ({ outline, margin: 14 })),
    ...scene.floors
      .filter(({ source }) => source !== "ground")
      .map(({ outline }) => ({ outline, margin: 18 })),
    ...scene.openings.map(({ outline }) => ({ outline, margin: 20 })),
    ...scene.stairs.map(({ area }) => ({
      outline: [
        { x: area.left, y: area.top },
        { x: area.right, y: area.top },
        { x: area.right, y: area.bottom },
        { x: area.left, y: area.bottom },
      ],
      margin: 24,
    })),
  ];
  // Each with the box past which it cannot matter: asked of every point
  // dealt, the weight looks only at what is near (#4932).
  const clear = clearOf.map(({ outline, margin }) => ({
    margin,
    reach: grownBox(boxOfPoints(outline), margin),
    inside: insideOf(outline),
    near: outlineNear(outline, margin),
  }));
  const inMap = insideOf(scene.outline);
  const fromEdge = outlineNear(scene.outline, EDGE_REACH);
  const ruins = [
    ...scene.walls.map(({ footprint }) => footprint),
    ...scene.decks
      .filter(({ layer }) => layer === scene.ground + 1)
      .map(({ footprint }) => footprint),
  ].map((footprint) => ({ footprint, reach: grownBox(boxOfPoints(footprint), RUIN_REACH) }));
  return (at) => {
    if (!inMap(at)) {
      return 0;
    }
    for (const { at: centre, radius } of scene.combat) {
      if (Math.hypot(at.x - centre.x, at.y - centre.y) < radius) {
        return 0;
      }
    }
    for (const { margin, reach, inside, near } of clear) {
      if (inBox(at, reach) && (inside(at) || near(at) < margin)) {
        return 0;
      }
    }
    const edge = Math.max(0, 1 - fromEdge(at) / EDGE_REACH);
    let ruin = 0;
    for (const { footprint, reach } of ruins) {
      if (!inBox(at, reach)) {
        continue;
      }
      const d = distanceToOutline(at, footprint);
      if (d < RUIN_REACH) {
        ruin = Math.max(ruin, 1 - d / RUIN_REACH);
      }
    }
    return Math.min(1, Math.max(OPEN_FLOOR, edge, ruin * 0.9));
  };
}
