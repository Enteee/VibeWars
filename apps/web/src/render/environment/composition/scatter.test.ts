import arenaCanyon from "@vibewars/game-maps/maps/arena-canyon/map.json" with { type: "json" };
import brazenCauseway from "@vibewars/game-maps/maps/brazen-causeway/map.json" with { type: "json" };
import brokenTower from "@vibewars/game-maps/maps/broken-tower/map.json" with { type: "json" };
import guildHallIsle from "@vibewars/game-maps/maps/guild-hall-isle/map.json" with { type: "json" };
import hallOfHeroesCapture from "@vibewars/game-maps/maps/hall-of-heroes-capture/map.json" with { type: "json" };
import hallOfHeroesKing from "@vibewars/game-maps/maps/hall-of-heroes-king/map.json" with { type: "json" };
import hallOfHeroesRelic from "@vibewars/game-maps/maps/hall-of-heroes-relic/map.json" with { type: "json" };
import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import sandstoneSteps from "@vibewars/game-maps/maps/sandstone-steps/map.json" with { type: "json" };
import trainingHall from "@vibewars/game-maps/training/training-hall/map.json" with { type: "json" };
import trainingHeights from "@vibewars/game-maps/training/training-heights/map.json" with { type: "json" };
import trainingWilds from "@vibewars/game-maps/training/training-wilds/map.json" with { type: "json" };
import tutorialCanyon from "@vibewars/game-maps/tutorial/tutorial-canyon/map.json" with { type: "json" };
import threefoldKeep from "@vibewars/game-maps/maps/threefold-keep/map.json" with { type: "json" };
import wardensGallery from "@vibewars/game-maps/maps/wardens-gallery/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import {
  boxesMeet,
  boxOfPoints,
  grownBox,
  insidePolygon,
  type Box,
  type Point,
} from "../../vector/path.js";
import { restingBox } from "../components/component.js";
import { pebbleDetail } from "../components/details.js";
import { coverBlade, coverClump, coverPatch } from "../components/nature.js";
import { compose } from "./compose.js";
import { interpretMap, type EnvironmentScene } from "./map-interpretation.js";
import { siteOf } from "./placement.js";
import { ACT_SCATTER, SCATTER, scatterCell, scattering, type CellScatter } from "./scatter.js";

const jungle = (): EnvironmentScene => interpretMap(validateMapData(structuredClone(jungleRuins)));

/** The boxes of all a cell scatters: its passes' paints, and what moves at rest. */
const boxesOf = ({ passes, moving }: CellScatter): Box[] => [
  ...passes.flat().map(({ box }) => box),
  ...moving.map(restingBox),
];

/** An outline with its bounding box, so a point far from it is ruled out unwalked. */
interface Outline {
  readonly points: readonly Point[];
  readonly box: Box;
}

const outlineOf = (points: readonly Point[]): Outline => ({ points, box: boxOfPoints(points) });

/**
 * `insidePolygon`, but a point outside the outline's box is out at once: the
 * tutorial's gorges have ~350 points each, and walking them for every corner
 * of every box of the map took most of its row's 30 s (#5224).
 */
const insideOutline = (point: Point, { points, box }: Outline): boolean =>
  point.x >= box.left &&
  point.x <= box.right &&
  point.y >= box.top &&
  point.y <= box.bottom &&
  insidePolygon(point, points);

/**
 * The cells round the west ruin and its spawns (cells 3..5, 9..12), so a
 * test deals walls, fights and open floor without dealing the whole map.
 */
const BOX: [number, number][] = (() => {
  const cells: [number, number][] = [];
  for (let cy = 9; cy <= 12; cy += 1) {
    for (let cx = 3; cx <= 5; cx += 1) {
      cells.push([cx, cy]);
    }
  }
  return cells;
})();

/** What `cells` of `scene` scatter, each as JSON, the cover thick everywhere. */
const dealt = (scene: EnvironmentScene, cells: [number, number][], density = 1): string[] => {
  const scatter = scattering(siteOf(scene, []), () => 1, density);
  return cells.map(([cx, cy]) => JSON.stringify(scatterCell(scatter, cx, cy)));
};

describe("scatter", () => {
  it("deals the same paints per cell for the same scene, density and seed", () => {
    const cells = BOX;
    expect(dealt(jungle(), cells)).toEqual(dealt(jungle(), cells));
  });

  it("deals a cell the same whatever order the cells are dealt in", () => {
    const cells = BOX;
    const backwards = dealt(jungle(), [...cells].reverse()).reverse();
    expect(backwards).toEqual(dealt(jungle(), cells));
  });

  it("scatters an Ascent act's floor by the act's rules, with no ground cover on the underworld (#5104)", () => {
    const cover = [coverPatch, coverClump, coverBlade];
    const rules = (scene: EnvironmentScene) =>
      scattering(siteOf(scene, []), () => 1, 1).rules.map(({ component }) => component);
    const wilds: EnvironmentScene = { ...jungle(), biome: "wilds", ascentAct: null };
    expect(rules(wilds)).toEqual(expect.arrayContaining(cover));
    const underworld = rules({ ...wilds, ascentAct: "underworld" });
    expect(underworld).toHaveLength(ACT_SCATTER.underworld.length);
    expect(underworld.filter((component) => cover.includes(component))).toEqual([]);
  });

  it("deals differently for another map's variant seed", () => {
    const cells = BOX;
    const other = { ...jungle(), mapId: "jungle-ruins-other" };
    expect(dealt(other, cells)).not.toEqual(dealt(jungle(), cells));
  });

  it("deals a composed cell the same twice", () => {
    const [first, second] = [compose(jungle()), compose(jungle())];
    expect(JSON.stringify(first.cell(4, 12))).toEqual(JSON.stringify(second.cell(4, 12)));
  });

  it("deals a cell in steps to the same art as in one go (#4932)", () => {
    const composition = compose(jungle());
    const steps = composition.dealing(4, 12);
    let step = steps.next();
    let count = 1;
    while (step.done !== true) {
      step = steps.next();
      count += 1;
    }
    expect(count).toBeGreaterThan(2);
    expect(JSON.stringify(step.value)).toEqual(JSON.stringify(composition.cell(4, 12)));
  });

  it("scatters about half as much at density 0.5", () => {
    const scene = jungle();
    const count = (density: number): number => {
      const scatter = scattering(siteOf(scene, []), () => 1, density);
      return BOX.reduce((sum, [cx, cy]) => sum + boxesOf(scatterCell(scatter, cx, cy)).length, 0);
    };
    const ratio = count(0.5) / count(1);
    expect(ratio).toBeGreaterThan(0.5 * 0.85);
    expect(ratio).toBeLessThan(0.5 * 1.15);
  });

  it("places structure rules only within reach of an anchor", () => {
    const scene = jungle();
    const site = siteOf(scene, []);
    const near = site.anchors.filter(({ category }) => category !== "water");
    expect(near.length).toBeGreaterThan(0);
    const rules = SCATTER.jungle.filter(({ anchor }) => anchor === "structure");
    expect(rules.length).toBeGreaterThan(0);
    for (const rule of rules) {
      // A pebble marks where each placement lies: a root or a heap spreads further than its footprint.
      const marked = { ...rule, component: pebbleDetail, variants: [] };
      const scatter = { site, rules: [marked], weight: () => 1, density: 1 };
      const boxes = BOX.flatMap(([cx, cy]) => boxesOf(scatterCell(scatter, cx, cy)));
      expect(boxes.length).toBeGreaterThan(0);
      for (const box of boxes) {
        // A placement lies within reach, its pebbles within their size of it.
        const slack = pebbleDetail.dimensions.width * pebbleDetail.scale.max;
        const meets = near.some((anchor) =>
          boxesMeet(grownBox(anchor.box, rule.reach + slack), box),
        );
        expect(meets).toBe(true);
      }
    }
  });

  it("lays nothing past the map's edge, where its edge cells run on (#5204)", () => {
    // 560 x 420: the last column and row of 160-unit cells reach past it.
    const scene = interpretMap(validateMapData(structuredClone(trainingHall)));
    const site = siteOf(scene, []);
    const slack = pebbleDetail.dimensions.width * pebbleDetail.scale.max;
    let laid = 0;
    for (const rule of SCATTER[scene.biome]) {
      // A pebble marks where each placement lies, as above.
      const marked = { ...rule, component: pebbleDetail, variants: [] };
      const scatter = { site, rules: [marked], weight: () => 1, density: 1 };
      for (let cy = 0; cy * 160 < scene.height; cy += 1) {
        for (let cx = 0; cx * 160 < scene.width; cx += 1) {
          for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
            laid += 1;
            // A placement lies on the map, its pebbles within their size of it.
            expect([box.left, box.top].every((edge) => edge >= -slack)).toBe(true);
            expect(box.right).toBeLessThanOrEqual(scene.width + slack);
            expect(box.bottom).toBeLessThanOrEqual(scene.height + slack);
          }
        }
      }
    }
    expect(laid).toBeGreaterThan(0);
  });

  it("scatters only open rules on a map with no walls or tall decor", () => {
    const scene = { ...jungle(), walls: [], decor: [] };
    const site = siteOf(scene, []);
    const rules = SCATTER.jungle.filter(({ anchor }) => anchor === "structure");
    const scatter = { site, rules, weight: () => 1, density: 1 };
    const water = site.anchors.filter(({ category }) => category === "water");
    const reach = Math.max(...rules.map((rule) => rule.reach));
    for (const [cx, cy] of BOX) {
      for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
        // Only water is left to gather round, and water is no anchor for these.
        expect(water.some((anchor) => boxesMeet(grownBox(anchor.box, reach), box))).toBe(false);
      }
    }
  });

  it.each([
    [
      "Broken Tower's stairs, pit mouths, gates, rubble walls or levers (#5158)",
      brokenTower,
      false,
    ],
    [
      "Guild Hall Isle's stairs, pit mouths, gatehouse covers, gates, driftwood walls, levers or shrines (#5165)",
      guildHallIsle,
      true,
    ],
  ])(
    "scatters nothing on %s",
    (_, data, landmarks) => {
      const map = validateMapData(structuredClone(data));
      const scene = interpretMap(map);
      const scatter = scattering(siteOf(scene, []), () => 1, 1);
      const rectBox = (
        area:
          | { kind: "rect"; x: number; y: number; width: number; height: number }
          | { kind: "polygon" },
      ): Box => {
        if (area.kind !== "rect") throw new Error("a rect");
        return {
          left: area.x,
          top: area.y,
          right: area.x + area.width,
          bottom: area.y + area.height,
        };
      };
      const kept = [
        ...map.transitions.map(({ area }) => rectBox(area)),
        ...map.pits.map(({ footprint }) => rectBox(footprint)),
        ...scene.openings.map(({ outline }) => boxOfPoints(outline)),
        ...[...map.gates, ...(map.breakables ?? [])]
          .filter(({ wall }) => wall.layer === map.groundLayer)
          .map(({ wall }) => rectBox(wall)),
        ...(map.switches ?? [])
          .filter(({ layer }) => layer === map.groundLayer)
          .map(({ position: { x, y } }) => ({
            left: x - 16,
            top: y - 16,
            right: x + 16,
            bottom: y + 16,
          })),
        ...(landmarks ? map.tunnels : []).map(({ footprint }) => rectBox(footprint)),
        ...(landmarks ? map.objectives : [])
          .flatMap((objective) =>
            objective.kind === "resurrection-shrine" && objective.layer === map.groundLayer
              ? [objective.position]
              : [],
          )
          .map(({ x, y }) => ({
            left: x - 40,
            top: y - 40,
            right: x + 40,
            bottom: y + 40,
          })),
      ];
      const mouths = map.pits.map(({ footprint }) => rectBox(footprint));
      expect(map.breakables).toHaveLength(2);
      let dealtAny = false;
      const misplaced: Box[] = [];
      for (let cy = 0; cy * 160 < map.height; cy += 1) {
        for (let cx = 0; cx * 160 < map.width; cx += 1) {
          for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
            dealtAny = true;
            const { left, top, right, bottom } = box;
            const x = (left + right) / 2;
            const y = (top + bottom) / 2;
            if (
              kept.some(
                (keep) => x >= keep.left && x <= keep.right && y >= keep.top && y <= keep.bottom,
              ) ||
              // Nothing hangs its body over a drop, either.
              mouths.some(
                (mouth) =>
                  left < mouth.right &&
                  right > mouth.left &&
                  top < mouth.bottom &&
                  bottom > mouth.top,
              )
            ) {
              misplaced.push(box);
            }
          }
        }
      }
      expect(dealtAny).toBe(true);
      expect(misplaced).toEqual([]);
      // Guild Hall Isle is the widest map: about 7 s on a dev box.
    },
    30_000,
  );

  it.each([
    [
      "the Warden's Gallery's stairs, pits, gates, statues, levers or objectives (#5174)",
      wardensGallery,
      2,
    ],
    [
      "Threefold Keep's stairs, pit rims, palisades, levers or ghost spawns (#5175)",
      threefoldKeep,
      3,
    ],
    [
      "Brazen Causeway's stairs, culvert mouths, bronze gates, switches, breakables or shrines (#5200)",
      brazenCauseway,
      2,
    ],
    [
      "the Hall of Heroes' stairs, crypt wells, gates, levers, breakables or shrines (capture, #5202)",
      hallOfHeroesCapture,
      3,
    ],
    [
      "the Hall of Heroes' stairs, crypt wells, gates, levers, breakables, altar or ghost spawns (king, #5202)",
      hallOfHeroesKing,
      3,
    ],
    [
      "the Hall of Heroes' stairs, crypt wells, gates, levers, breakables, altar or relic spawns (relic, #5202)",
      hallOfHeroesRelic,
      3,
    ],
    ["training-heights' stairs or pits (#5204)", trainingHeights, 0],
    ["training-wilds' stairs, pit, gates, levers or breakable (#5204)", trainingWilds, 1],
    ["the tutorial canyon's stair, gorges, gates, lever or breakables (#5204)", tutorialCanyon, 4],
  ])(
    "scatters nothing on %s",
    (_, data, breakables) => {
      const map = validateMapData(structuredClone(data));
      const scene = interpretMap(map);
      const scatter = scattering(siteOf(scene, []), () => 1, 1);
      const rectBox = (
        area:
          | { kind: "rect"; x: number; y: number; width: number; height: number }
          | { kind: "polygon" },
      ): Box => {
        if (area.kind !== "rect") throw new Error("a rect");
        return {
          left: area.x,
          top: area.y,
          right: area.x + area.width,
          bottom: area.y + area.height,
        };
      };
      const corners = ({ left, top, right, bottom }: Box): Point[] => [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ];
      const around = ({ x, y }: { x: number; y: number }, r: number): Box => ({
        left: x - r,
        top: y - r,
        right: x + r,
        bottom: y + r,
      });
      const onGround = <T extends { layer: number }>(items: readonly T[]): T[] =>
        items.filter(({ layer }) => layer === map.groundLayer);
      // Outlines, not boxes: Threefold Keep's palisades stand on a slant.
      const kept: Outline[] = [
        ...map.transitions.map(({ area }) => corners(rectBox(area))),
        ...map.pits.map(({ footprint }) =>
          footprint.kind === "polygon" ? [...footprint.points] : corners(rectBox(footprint)),
        ),
        ...scene.openings.map(({ outline }) => [...outline]),
        ...[...map.gates, ...(map.breakables ?? [])]
          .filter(({ wall }) => wall.layer === map.groundLayer)
          .map(({ wall }) => (wall.kind === "polygon" ? [...wall.points] : corners(rectBox(wall)))),
        ...onGround(map.switches ?? []).map(({ position }) => corners(around(position, 16))),
        // A shrine's ring (arena-snapshot.ts SHRINE_RADIUS) round every objective.
        ...onGround(map.objectives).flatMap((objective) =>
          "position" in objective ? [corners(around(objective.position, 40))] : [],
        ),
      ].map(outlineOf);
      // The tutorial's gorges are polygons: a box with a corner in one is over it.
      const mouths = map.pits.flatMap(({ footprint }) =>
        footprint.kind === "rect" ? [rectBox(footprint)] : [],
      );
      const gorges = map.pits.flatMap(({ footprint }) =>
        footprint.kind === "polygon" ? [outlineOf(footprint.points)] : [],
      );
      expect(map.breakables ?? []).toHaveLength(breakables);
      let dealtAny = false;
      const misplaced: Box[] = [];
      for (let cy = 0; cy * 160 < map.height; cy += 1) {
        for (let cx = 0; cx * 160 < map.width; cx += 1) {
          for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
            dealtAny = true;
            const { left, top, right, bottom } = box;
            const x = (left + right) / 2;
            const y = (top + bottom) / 2;
            if (
              kept.some((keep) => insideOutline({ x, y }, keep)) ||
              mouths.some(
                (mouth) =>
                  left < mouth.right &&
                  right > mouth.left &&
                  top < mouth.bottom &&
                  bottom > mouth.top,
              ) ||
              gorges.some((gorge) => corners(box).some((corner) => insideOutline(corner, gorge)))
            ) {
              misplaced.push(box);
            }
          }
        }
      }
      expect(dealtAny).toBe(true);
      expect(misplaced).toEqual([]);
      // Threefold Keep is 5000x4400: a few seconds on a dev box.
    },
    30_000,
  );

  it.each([
    ["Sandstone Steps' stairs, ladder, ramp or pit mouths (#5140)", sandstoneSteps, false],
    ["Canyon's stairs, ladder, ramps, shaft mouths or gallery covers (#5144)", arenaCanyon, true],
  ])("scatters nothing on %s", (_, data, covers) => {
    const map = validateMapData(structuredClone(data));
    const scene = interpretMap(map);
    const scatter = scattering(siteOf(scene, []), () => 1, 1);
    const kept = [
      ...map.transitions.map(({ area }) => {
        if (area.kind !== "rect") throw new Error("a rect transition");
        return {
          left: area.x,
          top: area.y,
          right: area.x + area.width,
          bottom: area.y + area.height,
        };
      }),
      ...scene.openings.map(({ outline }) => boxOfPoints(outline)),
      ...(covers ? map.tunnels : []).map(({ footprint }) => ({
        left: footprint.x,
        top: footprint.y,
        right: footprint.x + footprint.width,
        bottom: footprint.y + footprint.height,
      })),
    ];
    const centre = ({ left, top, right, bottom }: Box) => ({
      x: (left + right) / 2,
      y: (top + bottom) / 2,
    });
    let dealtAny = false;
    for (let cy = 0; cy * 160 < map.height; cy += 1) {
      for (let cx = 0; cx * 160 < map.width; cx += 1) {
        for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
          dealtAny = true;
          const { x, y } = centre(box);
          for (const keep of kept) {
            expect(x >= keep.left && x <= keep.right && y >= keep.top && y <= keep.bottom).toBe(
              false,
            );
          }
        }
      }
    }
    expect(dealtAny).toBe(true);
  });
});
