import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { pointInPolygon } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { RIPPLE_SHORE_CLEARANCE, shoreDistance, waterShapeOf } from "../../water-shape.js";

import { placed, stroke, type Placed } from "../../vector/display-list.js";
import { path, pathPoints, seededRandom, type Box, type Point } from "../../vector/path.js";
import {
  asIs,
  nothingBuilt,
  place,
  sheared,
  type Motion,
  type Moving,
} from "../components/component.js";
import { coverClump, fernProp, reedsProp } from "../components/nature.js";
import { compose, type CellArt, type Composition } from "../composition/compose.js";
import { interpretMap } from "../composition/map-interpretation.js";
import { envLight } from "../lighting/light.js";
import { MATERIALS, SHARED } from "../materials/library.js";
import {
  frameAt,
  frameShear,
  MAX_SWAY_RAD,
  phaseOf,
  pick,
  poseAt,
  SWAY_FRAMES,
  type MovingRef,
} from "./motion.js";

const jungle = (): Composition =>
  compose(interpretMap(validateMapData(structuredClone(jungleRuins))));

/** Jungle Ruins' ground cells south of the west ruin, thick with swaying clumps. */
function jungleCells(composition: Composition): CellArt[] {
  const cells: CellArt[] = [];
  for (let cy = 11; cy <= 12; cy += 1) {
    for (let cx = 2; cx <= 4; cx += 1) {
      cells.push(composition.cell(cx, cy));
    }
  }
  return cells;
}

const SWAY: Motion = { kind: "sway", amplitude: 0.05, periodS: 3.5, movesFrom: "fine" };

describe("poseAt", () => {
  it("holds still under reduced motion, at any time", () => {
    for (const seconds of [0, 0.4, 1.7, 12.25, 3600]) {
      expect(poseAt(SWAY, 0.3, seconds, true)).toBe(0);
    }
  });

  it("never turns further than its amplitude, and does turn", () => {
    const turns = Array.from({ length: 2000 }, (_, i) => poseAt(SWAY, 0.7, i * 0.013, false));
    expect(Math.max(...turns.map(Math.abs))).toBeLessThanOrEqual(SWAY.amplitude);
    expect(Math.max(...turns)).toBeGreaterThan(SWAY.amplitude / 2);
  });
});

describe("frames", () => {
  it("rest is the middle frame, unsheared; the ends lean the amplitude either way", () => {
    const rest = (SWAY_FRAMES - 1) / 2;
    expect(frameAt(0, SWAY.amplitude)).toBe(rest);
    expect(frameShear(rest, SWAY.amplitude)).toBe(0);
    expect(frameAt(SWAY.amplitude, SWAY.amplitude)).toBe(SWAY_FRAMES - 1);
    expect(frameAt(-SWAY.amplitude * 2, SWAY.amplitude)).toBe(0);
    expect(frameShear(SWAY_FRAMES - 1, SWAY.amplitude)).toBeCloseTo(Math.tan(SWAY.amplitude));
  });

  it("leans a stem and leaves its foot where it stands", () => {
    const stem = [placed(stroke(path().move(0, 0).line(0, -20).done(), SHARED.plant, 1))];
    const [leant] = sheared(stem, 0.05);
    expect(leant?.box.bottom).toBe(stem[0]?.box.bottom);
    expect(pathPoints(leant?.paint.path ?? [])).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: -20 },
    ]);
  });
});

describe("phaseOf", () => {
  it("is deterministic, in 0 to 1, and differs for neighbouring pivots", () => {
    const at = { x: 412, y: 1033 };
    expect(phaseOf(7, at)).toBe(phaseOf(7, { ...at }));
    const phases = [at, { x: 413, y: 1033 }, { x: 412, y: 1034 }].map((p) => phaseOf(7, p));
    expect(new Set(phases).size).toBe(3);
    for (const phase of phases) {
      expect(phase).toBeGreaterThanOrEqual(0);
      expect(phase).toBeLessThan(1);
    }
  });
});

describe("pick", () => {
  const refs: MovingRef[] = Array.from({ length: 40 }, (_, i) => ({
    id: `e${String(i)}`,
    pivot: { x: (i * 37) % 300, y: (i * 53) % 200 },
  }));
  const centre = { x: 150, y: 100 };

  it("picks at most the budget, nearest the centre first", () => {
    const picked = pick(refs, centre, 10);
    expect(picked).toHaveLength(10);
    const far = ({ pivot }: MovingRef): number =>
      Math.hypot(pivot.x - centre.x, pivot.y - centre.y);
    const furthestPicked = Math.max(...picked.map(far));
    for (const left of refs.filter((ref) => !picked.includes(ref))) {
      expect(far(left)).toBeGreaterThanOrEqual(furthestPicked);
    }
  });

  it("picks the same set in any order, ties by id", () => {
    const tied = [
      { id: "b", pivot: { x: 1, y: 0 } },
      { id: "a", pivot: { x: -1, y: 0 } },
      { id: "c", pivot: { x: 0, y: 1 } },
    ];
    const ids = (list: readonly MovingRef[]): string[] =>
      pick(list, { x: 0, y: 0 }, 2).map(({ id }) => id);
    expect(ids(tied)).toEqual(["a", "b"]);
    expect(ids([...tied].reverse())).toEqual(["a", "b"]);
    const shuffled = [...refs].sort((a, b) => phaseOf(1, a.pivot) - phaseOf(1, b.pivot));
    expect(pick(shuffled, centre, 10)).toEqual(pick(refs, centre, 10));
  });

  it("picks nothing that was not offered", () => {
    expect(pick([], centre, 10)).toEqual([]);
    const some = refs.slice(0, 5);
    expect(pick(some, centre, 10)).toEqual(some);
  });
});

const LIGHT = envLight(undefined);

describe("moving art", () => {
  it("keeps what sways out of the static planes", () => {
    for (const component of [fernProp, reedsProp]) {
      const built = nothingBuilt();
      place(
        built,
        component,
        { biome: "wilds", ascentAct: null },
        asIs(component, { x: 40, y: 60 }),
        seededRandom("sway"),
        LIGHT,
      );
      expect(built.floor).toEqual([]);
      expect(built.moving).toHaveLength(1);
      expect(built.moving[0]?.pivot).toEqual({ x: 40, y: 60 });
      expect(built.moving[0]?.parts.length).toBeGreaterThan(0);
    }
    const rosette = nothingBuilt();
    place(
      rosette,
      coverClump,
      MATERIALS.meadow,
      { ...asIs(coverClump), variant: "rosette" },
      seededRandom("r"),
      LIGHT,
    );
    expect(rosette.moving).toEqual([]);
    expect(rosette.floor.length).toBeGreaterThan(0);
  });

  it("draws the same parts for every element of a look", () => {
    const parts = new Map<string, readonly Placed[]>();
    for (let i = 0; i < 40; i += 1) {
      const built = nothingBuilt();
      place(
        built,
        fernProp,
        { biome: "wilds", ascentAct: null },
        asIs(fernProp, { x: i * 10, y: 0 }),
        seededRandom(`f${String(i)}`),
        LIGHT,
      );
      for (const { look, parts: drawn } of built.moving) {
        expect(drawn).toEqual(parts.get(look) ?? drawn);
        parts.set(look, drawn);
      }
    }
    expect(parts.size).toBeGreaterThan(1);
  });

  it("composes Jungle Ruins with swaying plants, none past MAX_SWAY_RAD, none baked", () => {
    const composition = jungle();
    const cells = jungleCells(composition);
    const decorMoving = composition.moving.map(({ moving: one }) => one);
    const moving = [...decorMoving, ...cells.flatMap((cell) => cell.moving)];
    expect(moving.length).toBeGreaterThan(0);
    for (const { motion } of moving) {
      expect(motion.amplitude).toBeLessThanOrEqual(MAX_SWAY_RAD);
    }
    // Baked as well, a moving part would also lie in the static paints
    // where it stands: the same box, put at its pivot and scale.
    const key = ({ left, top, right, bottom }: Box): string =>
      [left, top, right, bottom].map((v) => v.toFixed(2)).join(",");
    const where = (all: readonly Moving[]): Set<string> =>
      new Set(
        all.flatMap(({ pivot, scale, parts }) =>
          parts.map(({ box }) =>
            key({
              left: pivot.x + box.left * scale,
              top: pivot.y + box.top * scale,
              right: pivot.x + box.right * scale,
              bottom: pivot.y + box.bottom * scale,
            }),
          ),
        ),
      );
    const decor = where(decorMoving);
    for (const plane of composition.planes) {
      for (const stratum of plane.strata) {
        if (stratum.kind === "static") {
          expect(stratum.placed.filter((p) => decor.has(key(p.box)))).toEqual([]);
        }
      }
    }
    for (const cell of cells) {
      const scattered = where(cell.moving);
      expect(cell.passes.flat().filter((p) => scattered.has(key(p.box)))).toEqual([]);
    }
  });
});

/** Whether `a` and `b` are the same ring of corners, from any start, either way round. */
function sameRing(a: readonly Point[], b: readonly Point[]): boolean {
  const first = a[0];
  const start = b.findIndex(({ x, y }) => x === first?.x && y === first.y);
  const along = (step: number): boolean =>
    a.every(({ x, y }, i) => {
      const p = b[(((start + step * i) % b.length) + b.length) % b.length];
      return p?.x === x && p.y === y;
    });
  return a.length === b.length && start >= 0 && (along(1) || along(-1));
}

describe("legacy ripples over env2 water", () => {
  it("lie in the outline env2 draws Jungle Ruins' water in, clear of its shore", () => {
    const map = validateMapData(structuredClone(jungleRuins));
    const scene = interpretMap(map);
    const bodies = map.water ?? [];
    expect(bodies.length).toBeGreaterThan(0);
    expect(scene.water).toHaveLength(bodies.length);
    let ripples = 0;
    bodies.forEach((body, i) => {
      const legacy = waterShapeOf({ layer: body.layer, depth: body.depth, area: body.area });
      const outline = scene.water[i]?.outline ?? [];
      expect(sameRing(legacy.outline, outline)).toBe(true);
      ripples += legacy.ripples.length;
      for (const { at } of legacy.ripples) {
        expect(pointInPolygon(at, outline)).toBe(true);
        expect(shoreDistance(at, outline)).toBeGreaterThanOrEqual(RIPPLE_SHORE_CLEARANCE);
      }
    });
    expect(ripples).toBeGreaterThan(0);
  });
});
