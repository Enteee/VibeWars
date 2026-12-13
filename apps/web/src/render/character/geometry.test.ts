import { describe, expect, it } from "vitest";

import { VIEW_SQUASH } from "../camera.js";
import { path, pathBounds, type PathCommand } from "../vector/path.js";
import { assertClosed, groupsBounds, type ShapeGroup } from "./geometry.js";
import { assemble } from "./assemble.js";
import { DERVISH_MEASURE, DERVISH, DERVISH_TONES } from "./definitions/dervish.js";
import { RIG_POSES, RIG_VIEWS } from "./components/rig.js";
import { CHARACTER_DEFINITIONS } from "./registry.js";
import { CAPE_STATES } from "../sprite-stack.js";
import { GLOW, drawCharacter, tint } from "./vector-render.js";
import { Recorder } from "./recorder.test-support.js";

const TONES = { ...DERVISH_TONES, team: "#59c2ff", trim: "#59c2ff" };

function render(groups: readonly ShapeGroup[], scale: number, shadow = false): Recorder {
  const recorder = new Recorder();
  drawCharacter(
    recorder,
    groups,
    TONES,
    { feetX: 0, feetY: 0, scale, frame: { x: -1000, y: -1000, width: 2000, height: 2000 } },
    shadow,
  );
  return recorder;
}

describe("pathBounds", () => {
  it("counts a cubic's bulge past its end points", () => {
    const arch = path().move(0, 0).cubic(0, 1, 1, 1, 1, 0).close().done();
    const b = pathBounds(arch);
    expect(b.minX).toBeCloseTo(0);
    expect(b.maxX).toBeCloseTo(1);
    expect(b.minY).toBeCloseTo(0);
    // A symmetric cubic peaks at t = 1/2: 3/4 of its control height.
    expect(b.maxY).toBeCloseTo(0.75, 3);
  });
});

describe("the PoC Dervish (#4912)", () => {
  it.each(RIG_VIEWS.flatMap((view) => RIG_POSES.map((pose) => [view, pose] as const)))(
    "%s %s closes every filled path, and stands on its feet unless lying",
    (view, pose) => {
      const groups = assemble(DERVISH, view, pose);
      expect(() => {
        assertClosed(groups);
      }).not.toThrow();
      if (pose === "lying") return;
      const b = groupsBounds(groups);
      expect(b.minY).toBeLessThan(0.1);
      expect(b.maxY).toBeGreaterThan(2);
    },
  );
});

describe("the PoC Dervish lying down (#5013)", () => {
  const bounds = (groups: readonly ShapeGroup[], id: string) =>
    groupsBounds(groups.filter((g) => g.id === id));
  const centreX = (b: { minX: number; maxX: number }): number => (b.minX + b.maxX) / 2;

  it.each(RIG_VIEWS)("%s lies across the screen, at least 1.6× as wide as tall", (view) => {
    const b = groupsBounds(assemble(DERVISH, view, "lying"));
    expect(b.maxX - b.minX).toBeGreaterThanOrEqual(1.6 * (b.maxY - b.minY));
  });

  it.each(RIG_VIEWS)("%s lies with its head on the screen's left of its legs", (view) => {
    const groups = assemble(DERVISH, view, "lying");
    expect(centreX(bounds(groups, "hood"))).toBeLessThan(centreX(bounds(groups, "robe")));
  });

  it("keeps the cape inside the body's outline in every cape state and view", () => {
    for (const view of RIG_VIEWS) {
      for (const state of CAPE_STATES) {
        const groups = assemble(DERVISH, view, "lying", state);
        const cape = bounds(groups, "cape");
        const rest = groupsBounds(groups.filter((g) => g.id !== "cape"));
        expect(cape.minY, `${state} ${view}`).toBeGreaterThanOrEqual(rest.minY);
        expect(cape.maxY, `${state} ${view}`).toBeLessThanOrEqual(rest.maxY);
      }
    }
  });

  it("moves its anchors per direction only lying: the other poses share one set", () => {
    for (const pose of DERVISH.poses) {
      expect(pose.directionalAnchors !== undefined).toBe(pose.id === "lying");
    }
    const lying = DERVISH.poses.find((p) => p.id === "lying");
    expect(Object.keys(lying?.directionalAnchors ?? {})).toEqual([...RIG_VIEWS]);
    expect(lying?.anchors).toBeUndefined();
  });
});

describe("drawCharacter", () => {
  const groups = assemble(DERVISH, "h000", "cast");

  it("draws the same calls twice: deterministic", () => {
    expect(render(groups, 21).calls).toEqual(render(groups, 21).calls);
  });

  it("at 2× draws exactly twice the bounds: resolution independent", () => {
    const one = render(groups, 21).bounds();
    const two = render(groups, 42).bounds();
    expect(two.minX).toBeCloseTo(one.minX * 2, 9);
    expect(two.maxX).toBeCloseTo(one.maxX * 2, 9);
    expect(two.minY).toBeCloseTo(one.minY * 2, 9);
    expect(two.maxY).toBeCloseTo(one.maxY * 2, 9);
  });

  it("draws the outline first, in ink, 2 px under every fill", () => {
    const { calls } = render(groups, 21);
    const firstFill = calls.findIndex((call) => call.startsWith("fill"));
    expect(calls[firstFill]).toBe(`fill ${DERVISH_TONES.ink} 1`);
    expect(calls[firstFill + 1]).toBe("stroke 2 1");
  });

  it("lays every gradient lit end first: a surface over 16 stops, a rim over 2", () => {
    const { calls } = render(groups, 21);
    const stops = new Map<string, number[]>();
    for (const call of calls.filter((each) => each.startsWith("stop"))) {
      const [, id = "", offset = ""] = call.split(" ");
      stops.set(id, [...(stops.get(id) ?? []), Number(offset)]);
    }
    expect(stops.size).toBeGreaterThan(10);
    for (const offsets of stops.values()) {
      expect(offsets[0]).toBe(0);
      expect([16, 2]).toContain(offsets.length);
      expect(offsets.at(-1)).toBe(offsets.length === 16 ? 1 : 0.5);
      expect([...offsets].sort((a, b) => a - b)).toEqual(offsets);
    }
  });

  it("clips everything it draws to the frame first", () => {
    const { calls } = render(groups, 21);
    expect(calls.slice(1, 4)).toEqual(["begin", "rect -1000 -1000 2000 2000", "clip"]);
  });

  it("lays its contact shadow first, when asked", () => {
    const { calls } = render(groups, 21, true);
    expect(calls.find((call) => call.startsWith("fill"))).toBe(`fill ${DERVISH_TONES.ink} 0.28`);
  });

  it("throws on a filled path left open: an authoring error", () => {
    const open: ShapeGroup = {
      id: "open",
      depth: 0,
      shapes: [
        {
          id: "flap",
          depth: 0,
          path: path().move(0, 0).line(1, 0).line(1, 1).done(),
          fill: { material: "cloth", tone: "team" },
          normal: "flat",
        },
      ],
    };
    expect(() => render([open], 21)).toThrow(/open\/flap/);
  });
});

describe("tint", () => {
  it("darkens towards black below 1 and lightens towards white above", () => {
    expect(tint("#804020", 0.5)).toBe("#402010");
    expect(tint("#804020", 2)).toBe("#ffffff");
    expect(tint("#804020", 1)).toBe("#804020");
  });
});

describe("the PoC's frame", () => {
  it.each([...Object.values(CHARACTER_DEFINITIONS)])(
    "fits $id's every view in every standing pose in its frame at the bake's 21 px a radius (#5050)",
    (definition) => {
      const { bounds } = definition;
      // Lying is drawn across the screen and bakes into its own row (#5013).
      for (const view of RIG_VIEWS) {
        for (const pose of RIG_POSES.filter((p) => p !== "lying")) {
          const b = groupsBounds(assemble(definition, view, pose));
          const at = `${view} ${pose}`;
          // The outline's 1 px rim outside the paths.
          expect(bounds.feetX + b.minX * 21 - 1, at).toBeGreaterThanOrEqual(0);
          expect(bounds.feetX + b.maxX * 21 + 1, at).toBeLessThanOrEqual(bounds.width);
          expect(bounds.feetY - b.maxY * 21 - 1, at).toBeGreaterThanOrEqual(0);
          expect(bounds.feetY - b.minY * 21 + 1, at).toBeLessThanOrEqual(bounds.height);
        }
      }
    },
  );

  it("clips the magic's halo to the frame: drawn after the clip", () => {
    const { calls } = render(assemble(DERVISH, "h000", "cast"), 21);
    const halo = (2 * GLOW.reach * 21 * GLOW.rings) / GLOW.rings;
    const clip = calls.indexOf("clip");
    expect(clip).toBeGreaterThan(-1);
    expect(clip).toBeLessThan(calls.findIndex((call) => call.startsWith(`stroke ${String(halo)}`)));
  });
});

/** Points along a path, its curves sampled: where it actually runs, not its control points. */
function sampled(p: readonly PathCommand[]): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  let [px, py] = [0, 0];
  for (const c of p) {
    if (c.op === "move" || c.op === "line") {
      out.push({ x: c.x, y: c.y });
      [px, py] = [c.x, c.y];
    } else if (c.op === "cubic") {
      for (let i = 1; i <= 32; i++) {
        const t = i / 32;
        const u = 1 - t;
        out.push({
          x: u * u * u * px + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x,
          y: u * u * u * py + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y,
        });
      }
      [px, py] = [c.x, c.y];
    } else if (c.op === "quad") {
      out.push({ x: c.x, y: c.y });
      [px, py] = [c.x, c.y];
    }
  }
  return out;
}

describe("the PoC's camera (#4971)", () => {
  it("sees the hem from above in every view: its front dips hem × VIEW_SQUASH below its sides", () => {
    for (const view of RIG_VIEWS) {
      const skirt = assemble(DERVISH, view, "stand").find((g) => g.id === "robe");
      const bell = skirt?.shapes.find((s) => s.id === "bell");
      expect(bell, view).toBeDefined();
      const points = sampled(bell?.path ?? []);
      const lowest = Math.min(...points.map((p) => p.y));
      const leftmost = points.reduce((a, b) => (b.x < a.x ? b : a));
      expect(
        Math.abs(leftmost.y - lowest - DERVISH_MEASURE.hem * VIEW_SQUASH),
        view,
      ).toBeLessThanOrEqual(0.05);
    }
  });
});
