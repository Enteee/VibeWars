import { distancePointToSegment, pointInPolygon, type Vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { shapesOverlap, shapeVertices } from "./geometry.js";
import { loadAllMaps } from "./loader.js";
import {
  followShore,
  looksRoughened,
  polygonIsSimple,
  ROUGHEN,
  ROUGHEN_KEEP_OUT,
  roughenPolygon,
  type Roughened,
  type RoughenOptions,
  type Symmetry,
} from "./roughen.js";
import { MAX_OUTLINE_POINTS, type MapData } from "./schema.js";
import { alreadyRoughened, edgeSegment } from "./tools/roughen-map.js";

const square = (x: number, y: number, size: number): Vec2[] => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

const POND = square(400, 400, 400);

/** Every map, loaded once: validating them all takes longer than one test may. */
const MAPS = new Map(loadAllMaps().map((map) => [map.id, map]));
const ROUGHENED = [
  "arena-canyon",
  "arena-crossroads",
  "arena-long-hall",
  "ashen-courtyard",
  "barrow-field",
  "blackwater-ford",
  "brazen-causeway",
  "broken-tower",
  "canthan-terraces",
  "cinder-sanctum",
  "elite-zaishen-battle",
  "elonian-plateau",
  "ember-pits",
  "frozen-crossing",
  "guild-hall-isle",
  "hall-of-heroes-capture",
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
  "hollow-deep",
  "jungle-ruins",
  "moss-vale",
  "mosslit-cairns",
  "sandstone-steps",
  "scarred-earth",
  "shiverpeak-pass",
  "sunken-bastion",
  "threefold-keep",
  "wardens-gallery",
];

function loadMap(id: string): MapData {
  const map = MAPS.get(id);
  if (map === undefined) throw new Error(`no ${id}`);
  return map;
}

const options = (extra: Partial<RoughenOptions> = {}): RoughenOptions => ({
  mapId: "test-map",
  elementId: "pond",
  kind: "deep-water",
  keepOut: [],
  pinned: [],
  siblings: [],
  within: { width: 1200, height: 1200 },
  ...extra,
});

/** How far `point` is from the outline of `polygon`. */
function offOutline(point: Vec2, polygon: readonly Vec2[]): number {
  return Math.min(
    ...polygon.map((a, at) =>
      distancePointToSegment(point, { a, b: polygon[(at + 1) % polygon.length] ?? a }),
    ),
  );
}

describe("roughenPolygon (#4303)", () => {
  it("gives the same integer polygon every time, and another for another map", () => {
    const first = roughenPolygon(POND, options());
    const again = roughenPolygon(POND, options());
    const other = roughenPolygon(POND, options({ mapId: "other-map" }));
    expect(first).toBeDefined();
    expect(again).toEqual(first);
    expect(other?.points).not.toEqual(first?.points);
    expect(first?.points.every(({ x, y }) => Number.isInteger(x) && Number.isInteger(y))).toBe(
      true,
    );
    expect(polygonIsSimple(first?.points ?? [])).toBe(true);
    expect(first?.points.some((point) => offOutline(point, POND) > 10)).toBe(true);
  });

  it("moves nothing within 60 units of a keep-out point", () => {
    const spawn = { x: 600, y: 400 };
    const out = roughenPolygon(POND, options({ keepOut: [spawn] }));
    const near = (out?.points ?? []).filter(
      (point) => Math.hypot(point.x - spawn.x, point.y - spawn.y) < ROUGHEN_KEEP_OUT,
    );
    expect(near.length).toBeGreaterThan(0);
    for (const point of near) {
      expect(offOutline(point, POND)).toBeLessThanOrEqual(0.5);
    }
  });

  it("keeps a shallow inside the roughened deep water it lay in", () => {
    const deep = roughenPolygon(POND, options());
    if (deep === undefined) throw new Error("the pond stayed authored");
    const shallow = roughenPolygon(
      square(480, 480, 240),
      options({ elementId: "ford", kind: "shallow-water", inside: deep.points }),
    );
    expect(shallow).toBeDefined();
    expect(shallow?.points.every((point) => pointInPolygon(point, deep.points))).toBe(true);
  });

  it("gives up, undefined, when no amplitude fits", () => {
    expect(roughenPolygon(POND, options({ inside: square(0, 0, 100) }))).toBeUndefined();
  });

  it("keeps a zone that touches the edge inside it, whatever the element (#4369)", () => {
    const edge = square(100, 100, 1000);
    // A spring against the edge's west side, sharing it.
    const zone = square(100, 500, 200);
    for (const elementId of ["outline", "rim", "edge-2", "x"]) {
      const out = roughenPolygon(
        edge,
        options({ elementId, kind: "map-edge", contains: [zone], pinned: [zone] }),
      );
      expect(out, elementId).toBeDefined();
      for (const point of zone) {
        const inside =
          pointInPolygon(point, out?.points ?? []) || offOutline(point, out?.points ?? []) < 2;
        expect(inside, `${elementId} ${JSON.stringify(point)}`).toBe(true);
      }
    }
  });

  it("grows no water over what it keeps apart from (#4369)", () => {
    const ramp = square(820, 500, 120);
    for (const elementId of ["pond", "lake", "ford-2"]) {
      const out = roughenPolygon(POND, options({ elementId, apart: [ramp] }));
      expect(out, elementId).toBeDefined();
      expect(
        shapesOverlap(
          { kind: "polygon", points: out?.points ?? [] },
          { kind: "polygon", points: ramp },
        ),
        elementId,
      ).toBe(false);
    }
  });

  it("cuts a long edge into no more corners than the schema allows (#4369)", () => {
    const edge = square(0, 0, 9000);
    const table = roughenPolygon(
      edge,
      options({ kind: "map-edge", within: { width: 9000, height: 9000 } }),
    );
    // At the table's L the edge overflows; at the tool's segment it fits.
    expect(table?.points.length ?? 0).toBeGreaterThan(MAX_OUTLINE_POINTS);
    const capped = roughenPolygon(
      edge,
      options({
        kind: "map-edge",
        within: { width: 9000, height: 9000 },
        segment: edgeSegment(edge),
      }),
    );
    expect(capped).toBeDefined();
    expect(capped?.points.length ?? Infinity).toBeLessThanOrEqual(MAX_OUTLINE_POINTS);
  });

  it("gives a shape its map's symmetry takes onto itself the same edge at every image (#4369)", () => {
    const centre = { x: 600, y: 600 };
    const turn =
      (angle: number): Symmetry =>
      ({ x, y }) => ({
        x: centre.x + (x - centre.x) * Math.cos(angle) - (y - centre.y) * Math.sin(angle),
        y: centre.y + (x - centre.x) * Math.sin(angle) + (y - centre.y) * Math.cos(angle),
      });
    const symmetry = [0, 1, 2].map((k) => turn((2 * Math.PI * k) / 3));
    const dodecagon = Array.from({ length: 12 }, (_, k) =>
      turn((Math.PI * k) / 6)({ x: 600, y: 100 }),
    );
    const out = roughenPolygon(dodecagon, options({ kind: "map-edge", symmetry }));
    if (out === undefined) throw new Error("the edge stayed authored");
    expect(out.points.some((point) => offOutline(point, dodecagon) > 5)).toBe(true);
    for (const image of symmetry) {
      for (const point of out.points) {
        const moved = image(point);
        const nearest = Math.min(
          ...out.points.map((other) => Math.hypot(other.x - moved.x, other.y - moved.y)),
        );
        expect(nearest).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it("wrote the study's point counts into its three maps", () => {
    const counted = (id: string) => {
      const map = loadMap(id);
      const sum = (shapes: readonly { area: Parameters<typeof shapeVertices>[0] }[] = []) =>
        shapes.reduce((total, { area }) => total + shapeVertices(area).length, 0);
      return {
        water: sum(map.water),
        zones: sum(map.zones),
        edge: map.bounds.kind === "outline" ? map.bounds.outline.length : 4,
      };
    };
    expect(counted("blackwater-ford")).toEqual({ water: 327, zones: 96, edge: 428 });
    expect(counted("ember-pits")).toEqual({ water: 0, zones: 266, edge: 309 });
    // Moss Vale's falls pool and pit pools stay as authored, below ground.
    expect(counted("moss-vale")).toEqual({ water: 302, zones: 96, edge: 435 });
  });

  it("leaves a pit's floor as authored, so nothing it holds reaches under the lip", () => {
    for (const id of ROUGHENED) {
      const map = loadMap(id);
      const below = [...(map.water ?? []), ...(map.zones ?? [])].filter(
        ({ layer }) => layer < map.groundLayer,
      );
      for (const { area } of below) {
        expect(looksRoughened(shapeVertices(area), "zone"), id).toBe(false);
      }
    }
    const mossVale = loadMap("moss-vale");
    expect(mossVale.water?.some(({ layer }) => layer < mossVale.groundLayer)).toBe(true);
  });

  it("knows a roughened map, so the tool refuses to roughen it twice", () => {
    for (const id of ROUGHENED) {
      expect(alreadyRoughened(loadMap(id)), id).toBe(true);
    }
    for (const map of MAPS.values()) {
      if (!ROUGHENED.includes(map.id)) {
        expect(alreadyRoughened(map), map.id).toBe(false);
      }
    }
  });
});

describe("shores that follow (#4381)", () => {
  const west = square(200, 400, 400);
  const east = square(600, 400, 400);
  const seam = (): { lead: Roughened; follower: Roughened | undefined } => {
    const lead = roughenPolygon(west, options({ elementId: "west", followers: [east] }));
    if (lead === undefined) throw new Error("the west pool stayed authored");
    const follower = roughenPolygon(
      east,
      options({ elementId: "east", kind: "shallow-water", follow: [lead.lead] }),
    );
    return { lead, follower };
  };

  it("gives two touching pools one wavy seam, the same every time", () => {
    const { lead, follower } = seam();
    expect(follower).toBeDefined();
    // The west pool's corners on the shared side, where they went.
    const shared = lead.lead.to.filter((_, at) => lead.lead.from[at]?.x === 600);
    expect(shared.length).toBeGreaterThan(3);
    expect(shared.some(({ x }) => Math.abs(x - 600) > 2)).toBe(true);
    const corners = new Set(
      (follower?.points ?? []).map(({ x, y }) => `${String(x)},${String(y)}`),
    );
    for (const { x, y } of shared) {
      expect(corners).toContain(`${String(x)},${String(y)}`);
    }
    expect(seam()).toEqual({ lead, follower });
  });

  it("moves a bank along a shore with it, its width kept", () => {
    const { lead } = seam();
    const bank = [
      { x: 600, y: 420 },
      { x: 620, y: 420 },
      { x: 620, y: 780 },
      { x: 600, y: 780 },
    ];
    const out = followShore(bank, {
      follow: [lead.lead],
      segment: ROUGHEN["shallow-water"].L,
      siblings: [],
      apart: [],
      within: { width: 1200, height: 1200 },
    });
    expect(out).toBeDefined();
    expect(out?.some((point) => offOutline(point, bank) > 2)).toBe(true);
    // As wide everywhere, within 1 u: its area is the authored 20 × 360, give or take 360.
    expect(Math.abs(area(out ?? []) - 20 * 360)).toBeLessThanOrEqual(360);
  });
});

/** The area `points` enclose. */
function area(points: readonly Vec2[]): number {
  return Math.abs(
    points.reduce((sum, p, k) => {
      const q = points[(k + 1) % points.length] ?? p;
      return sum + p.x * q.y - q.x * p.y;
    }, 0) / 2,
  );
}
