import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import { validateMapData } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { distanceToOutline, insidePolygon, type Box, type Point } from "../../vector/path.js";
import { restingBox } from "../components/component.js";
import { boulderProp } from "../components/nature.js";
import { interpretMap, type EnvironmentScene } from "./map-interpretation.js";
import { allowed, anchorsNear, FIGHT_MARGIN, siteOf, stands } from "./placement.js";
import { SCATTER, scatterCell, scattering, type CellScatter } from "./scatter.js";

const jungle = (): EnvironmentScene => interpretMap(validateMapData(structuredClone(jungleRuins)));

/** The boxes of all a cell scatters: its passes' paints, and what moves at rest. */
const boxesOf = ({ passes, moving }: CellScatter): Box[] => [
  ...passes.flat().map(({ box }) => box),
  ...moving.map(restingBox),
];

/** Points every `step` units over `scene`. */
const sample = (scene: EnvironmentScene, step: number): Point[] => {
  const points: Point[] = [];
  for (let y = step / 2; y < scene.height; y += step) {
    for (let x = step / 2; x < scene.width; x += step) {
      points.push({ x, y });
    }
  }
  return points;
};

describe("placement", () => {
  it("places nothing in a fight's footprint, and no detail or fine mark near one", () => {
    const scene = jungle();
    expect(scene.combat.length).toBeGreaterThan(0);
    const site = siteOf(scene, []);
    for (const { at, radius } of scene.combat) {
      for (const rule of SCATTER.jungle) {
        const margin = rule.level === "form" ? 0 : FIGHT_MARGIN;
        for (let turn = 0; turn < 16; turn += 1) {
          const angle = (turn / 16) * Math.PI * 2;
          const r = (radius + margin) * 0.98;
          const point = { x: at.x + Math.cos(angle) * r, y: at.y + Math.sin(angle) * r };
          expect(allowed(point, rule, rule.component, site)).toBe(false);
        }
        expect(allowed(at, { ...rule, anchor: "open" }, rule.component, site)).toBe(false);
      }
    }
  });

  it("deals no scattered paint wholly inside a fight's footprint", () => {
    const scene = jungle();
    const scatter = scattering(siteOf(scene, []), () => 1, 1);
    const inside: Box[] = [];
    // The cells round the west ruin and its spawns.
    for (let cy = 9; cy <= 12; cy += 1) {
      for (let cx = 3; cx <= 5; cx += 1) {
        for (const box of boxesOf(scatterCell(scatter, cx, cy))) {
          const corners = [
            { x: box.left, y: box.top },
            { x: box.right, y: box.top },
            { x: box.right, y: box.bottom },
            { x: box.left, y: box.bottom },
          ];
          const within = scene.combat.some(({ at, radius }) =>
            corners.every(({ x, y }) => Math.hypot(x - at.x, y - at.y) < radius - 20),
          );
          if (within) {
            inside.push(box);
          }
        }
      }
    }
    expect(inside).toEqual([]);
  });

  it("keeps anything standing off walkable floor unless it touches a wall", () => {
    const scene = jungle();
    expect(stands(boulderProp)).toBe(true);
    const site = siteOf(scene, []);
    const walls = site.anchors.filter(({ category }) => category === "structures");
    const open = { level: "form", anchor: "open", reach: 0 } as const;
    let away = 0;
    let outside = 0;
    for (const point of sample(scene, 47)) {
      const inside = insidePolygon(point, scene.outline);
      const ok = allowed(point, open, boulderProp, site);
      if (inside && anchorsNear(point, 40, walls).length === 0) {
        away += 1;
        expect(ok).toBe(false);
      }
      if (!inside && distanceToOutline(point, scene.outline) > 10 && ok) {
        outside += 1;
      }
    }
    expect(away).toBeGreaterThan(0);
    expect(outside).toBeGreaterThan(0);
  });
});
