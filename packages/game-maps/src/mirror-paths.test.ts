import { closestPointOnSegment, MINIMAL_GW_INSPIRED_PVP_V1, type Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { layeredFinder } from "./layered-finder.test-support.js";
import { loadAllMaps } from "./loader.js";

const RULESET = MINIMAL_GW_INSPIRED_PVP_V1;
/** The bench's stuck cell (#3354): a mirror path may stray this far from the path it mirrors. */
const CELL = 64;

interface Stop extends Vec2 {
  readonly layer: number;
}

/**
 * Maps mirrored west to east, each with the points whose routes must
 * mirror: every spawn, plus cells bots were seen stuck in (#4810).
 */
const MIRRORED: readonly { readonly id: string; readonly cells: readonly Stop[] }[] = [
  {
    id: "moss-vale",
    cells: [
      { x: 3456, y: 768, layer: 1 },
      { x: 3648, y: 832, layer: 1 },
    ],
  },
  { id: "arena-crossroads", cells: [] },
];

function length(from: Vec2, path: readonly Vec2[]): number {
  let total = 0;
  let at = from;
  for (const point of path) {
    total += Math.hypot(point.x - at.x, point.y - at.y);
    at = point;
  }
  return total;
}

/** How far the farthest point of `path` is from the walk along `other`. */
function strays(path: readonly Vec2[], other: readonly Vec2[]): number {
  return Math.max(
    0,
    ...path.map((point) =>
      Math.min(
        ...other.slice(1).map((b, at) => {
          const near = closestPointOnSegment(point, { a: other[at] ?? b, b });
          return Math.hypot(point.x - near.x, point.y - near.y);
        }),
      ),
    ),
  );
}

/** Each map takes about 8 s: every stop is routed to every other, twice. */
describe("a mirrored map's routes mirror (#4810)", () => {
  it.each(MIRRORED)(
    "$id: every route and its mirror are the same walk",
    { timeout: 60_000 },
    ({ id, cells }) => {
      const map = loadAllMaps().find((candidate) => candidate.id === id);
      if (map === undefined) throw new Error(`no map ${id}`);
      const mirror = ({ x, y, layer }: Stop): Stop => ({ x: map.width - x, y, layer });
      const finder = layeredFinder(map, RULESET.collision.playerRadius, { harmful: true });
      const stops: Stop[] = [
        ...map.spawnPoints.map(({ position, layer }) => ({ ...position, layer })),
        ...cells,
        ...cells.map(mirror),
      ];
      const spawns = map.spawnPoints.length;
      const differing: string[] = [];
      let compared = 0;
      for (const from of stops) {
        for (const to of stops) {
          if (from === to) continue;
          const path = finder.find(from, from.layer, to, to.layer);
          const twin = finder.find(mirror(from), from.layer, mirror(to), to.layer);
          const label = `${String(from.x)},${String(from.y)}@${String(from.layer)} -> ${String(to.x)},${String(to.y)}@${String(to.layer)}`;
          if (path === undefined || twin === undefined) {
            if (path !== twin) differing.push(`${label}: only one side has a route`);
            else if (stops.indexOf(from) < spawns && stops.indexOf(to) < spawns) {
              differing.push(`${label}: a spawn does not reach a spawn`);
            }
            continue;
          }
          compared += 1;
          const walk = [from, ...path];
          const back = [from, ...twin.map(({ x, y }) => ({ x: map.width - x, y }))];
          const ours = length(from, path);
          const theirs = length(mirror(from), twin);
          if (Math.abs(ours - theirs) > 0.02 * Math.max(ours, theirs)) {
            differing.push(`${label}: ${ours.toFixed(0)} long, its mirror ${theirs.toFixed(0)}`);
          } else if (Math.max(strays(walk, back), strays(back, walk)) > CELL) {
            differing.push(`${label}: its mirror takes another way`);
          }
        }
      }
      expect(differing).toEqual([]);
      expect(compared).toBeGreaterThanOrEqual(spawns * (spawns - 1));
    },
  );
});
