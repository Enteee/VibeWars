import { describe, expect, it } from "vitest";

import { pathBounds, type PathCommand, type Point } from "../vector/path.js";
import { assemble } from "./assemble.js";
import type { CharacterComponent, GeometryShape } from "./definition.js";
import { FAR_ARM_HEADING, FAR_ARM_LAYER, armLayer } from "./layers.js";
import { RIG_POSES, RIG_VIEWS } from "./components/rig.js";
import { DERVISH } from "./definitions/dervish.js";
import { flatten, revolve, widthAt, type Revolve } from "./revolve.js";

const HEADINGS = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180];

/** The PoC's round component `id`. */
function round(id: string): CharacterComponent & { readonly revolve: Revolve } {
  const c = DERVISH.components.find((k) => k.id === id);
  if (c?.revolve === undefined) throw new Error(`no round component "${id}"`);
  return { ...c, revolve: c.revolve };
}

const frontOf = (c: CharacterComponent): readonly GeometryShape[] => c.geometry.h000 ?? [];

/** Every point a path names, control points included, in order. */
function points(path: readonly PathCommand[]): { x: number; y: number }[] {
  return path.flatMap((c) => {
    switch (c.op) {
      case "move":
      case "line":
        return [{ x: c.x, y: c.y }];
      case "quad":
        return [
          { x: c.cx, y: c.cy },
          { x: c.x, y: c.y },
        ];
      case "cubic":
        return [
          { x: c.c1x, y: c.c1y },
          { x: c.c2x, y: c.c2y },
          { x: c.x, y: c.y },
        ];
      case "close":
        return [];
    }
  });
}

function width(shapes: readonly GeometryShape[]): number {
  const b = shapes.map((s) => pathBounds(s.path));
  return Math.max(...b.map((k) => k.maxX)) - Math.min(...b.map((k) => k.minX));
}

/** The furthest any point of one set lies from the other, both ways round. */
function hausdorff(a: readonly Point[], b: readonly Point[]): number {
  const one = (from: readonly Point[], to: readonly Point[]): number =>
    Math.max(...from.map((p) => Math.min(...to.map((q) => Math.hypot(p.x - q.x, p.y - q.y)))));
  return Math.max(one(a, b), one(b, a));
}

/** How far a shape's outline moves between two headings, the most over shapes drawn at both. */
function step(c: CharacterComponent & { readonly revolve: Revolve }, from: number, to: number) {
  const a = new Map(revolve(frontOf(c), c.revolve, from).map((s) => [s.id, s]));
  let most = 0;
  for (const s of revolve(frontOf(c), c.revolve, to)) {
    const before = a.get(s.id);
    if (before === undefined) continue;
    most = Math.max(most, hausdorff(flatten(before.path).flat(), flatten(s.path).flat()));
  }
  return most;
}

/**
 * k: the most an outline may move for one 22.5° step, as a share of
 * the component's front width. Measured on the PoC: torso 0.10, robe
 * 0.20, hood 0.28, and 0.40 for the forearm sliding onto the sleeve's
 * rim at 135° just before it turns out of sight.
 */
const K = 0.45;

describe("revolve", () => {
  for (const id of ["hood", "torso", "robe", "arm-r"]) {
    it(`gives the authored ${id} back at heading 0`, () => {
      const c = round(id);
      const turned = revolve(frontOf(c), c.revolve, 0);
      expect(turned.map((s) => s.id)).toEqual(frontOf(c).map((s) => s.id));
      turned.forEach((s, i) => {
        const authored = points(frontOf(c)[i]?.path ?? []);
        points(s.path).forEach((p, j) => {
          expect(p.x).toBeCloseTo(authored[j]?.x ?? NaN, 9);
          expect(p.y).toBeCloseTo(authored[j]?.y ?? NaN, 9);
        });
      });
    });

    it(`keeps each 22.5° step of the ${id} within k × its width`, () => {
      const c = round(id);
      const bound = K * width(frontOf(c));
      for (let i = 1; i < HEADINGS.length; i++) {
        expect(step(c, HEADINGS[i - 1] ?? 0, HEADINGS[i] ?? 0)).toBeLessThanOrEqual(bound);
      }
    });
  }

  it("turns the torso's outline to a mirror of its front about the axis at 180", () => {
    const c = round("torso");
    const body = frontOf(c).find((s) => s.id === "body");
    const back = revolve(frontOf(c), c.revolve, 180).find((s) => s.id === "body");
    if (body === undefined || back === undefined) throw new Error("torso has no body");
    const a = points(body.path);
    points(back.path).forEach((p, i) => {
      expect(p.x).toBeCloseTo(2 * c.revolve.axisX - (a[i]?.x ?? NaN), 9);
      expect(p.y).toBeCloseTo(a[i]?.y ?? NaN, 9);
    });
    expect(back.path.at(-1)?.op).toBe("close");
  });

  it("narrows the torso steadily from front to side", () => {
    const c = round("torso");
    const widths = [0, 22.5, 45, 67.5, 90].map((h) =>
      width(revolve(frontOf(c), c.revolve, h).filter((s) => s.id === "body")),
    );
    for (let i = 1; i < widths.length; i++) {
      expect(widths[i]).toBeLessThan(widths[i - 1] ?? 0);
    }
    expect(widthAt(c.revolve, 90)).toBeCloseTo(c.revolve.depth, 9);
  });

  it("shows the hood's opening narrower turned to the side than from the front", () => {
    const c = round("hood");
    const opening = (h: number): number =>
      width(revolve(frontOf(c), c.revolve, h).filter((s) => s.id === "opening"));
    expect(opening(90)).toBeLessThan(0.5 * opening(0));
    expect(opening(45)).toBeLessThan(opening(0));
  });

  it("drops the face once the head has turned away", () => {
    const c = round("hood");
    const ids = (h: number): string[] => revolve(frontOf(c), c.revolve, h).map((s) => s.id);
    expect(ids(0)).toContain("face");
    expect(ids(180)).not.toContain("face");
  });

  it("gives the same shapes for the same front and heading", () => {
    const c = round("hood");
    for (const h of HEADINGS) {
      expect(revolve(frontOf(c), c.revolve, h)).toEqual(revolve(frontOf(c), c.revolve, h));
    }
  });
});

describe("far arm", () => {
  it("goes behind the torso from 67.5° on, by sector", () => {
    expect(armLayer("arms", 45, -0.5)).toBe("arms");
    expect(armLayer("arms", FAR_ARM_HEADING, -0.5)).toBe(FAR_ARM_LAYER);
    expect(armLayer("arms", 180, -0.5)).toBe(FAR_ARM_LAYER);
    expect(armLayer("arms", 90, 0.5)).toBe("arms");
    expect(armLayer("arms", 180, 0)).toBe(FAR_ARM_LAYER);
    expect(armLayer("arms", 45, 0)).toBe("arms");
    expect(armLayer("head", 90, -0.5)).toBe("head");
  });

  it("draws the Dervish's far arm under its torso from 67.5°, and both from behind", () => {
    for (const view of RIG_VIEWS) {
      const heading = DERVISH.directions.find((d) => d.id === view)?.heading ?? 0;
      const list = assemble(DERVISH, view, "stand").map((g) => g.id);
      const torso = list.indexOf("torso");
      const under = ["arm-r", "arm-l"].filter((a) => {
        const at = list.indexOf(a);
        return at >= 0 && at < torso;
      });
      const far = heading >= 180 ? 2 : heading >= FAR_ARM_HEADING ? 1 : 0;
      expect(under, view).toHaveLength(far);
    }
  });

  it("assembles every view and pose the same way twice", () => {
    for (const view of RIG_VIEWS) {
      for (const pose of RIG_POSES) {
        expect(assemble(DERVISH, view, pose)).toEqual(assemble(DERVISH, view, pose));
      }
    }
  });
});
