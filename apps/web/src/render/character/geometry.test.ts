import { describe, expect, it } from "vitest";

import { VIEW_SQUASH } from "../camera.js";
import { path, pathBounds, type PathCommand } from "../vector/path.js";
import { assertClosed, groupsBounds, type ShapeGroup } from "./geometry.js";
import { assemble } from "./assemble.js";
import {
  DERVISH_MEASURE,
  DERVISH_POC,
  DERVISH_TONES,
  POC_POSES,
  POC_VIEWS,
} from "./poc-dervish.js";
import { CAPE_STATES, STACK_POSES } from "../sprite-stack.js";
import { POC_FRAME, pocView } from "./poc-frames.js";
import { GLOW, drawCharacter, tint, type VectorContext } from "./vector-render.js";

/** A canvas that writes down every call a vector figure makes, and draws nothing. */
class Recorder implements VectorContext {
  public readonly calls: string[] = [];
  public fillStyle: string | CanvasGradient | CanvasPattern = "";
  public strokeStyle: string | CanvasGradient | CanvasPattern = "";
  public lineWidth = 1;
  public lineJoin: CanvasLineJoin = "miter";
  public globalAlpha = 1;
  private gradients = 0;

  public beginPath(): void {
    this.calls.push("begin");
  }
  public moveTo(x: number, y: number): void {
    this.calls.push(`M ${String(x)} ${String(y)}`);
  }
  public lineTo(x: number, y: number): void {
    this.calls.push(`L ${String(x)} ${String(y)}`);
  }
  public quadraticCurveTo(cx: number, cy: number, x: number, y: number): void {
    this.calls.push(`Q ${[cx, cy, x, y].join(" ")}`);
  }
  public bezierCurveTo(
    c1x: number,
    c1y: number,
    c2x: number,
    c2y: number,
    x: number,
    y: number,
  ): void {
    this.calls.push(`C ${[c1x, c1y, c2x, c2y, x, y].join(" ")}`);
  }
  public closePath(): void {
    this.calls.push("Z");
  }
  public fill(): void {
    const style = typeof this.fillStyle === "string" ? this.fillStyle : "gradient";
    this.calls.push(`fill ${style} ${String(this.globalAlpha)}`);
  }
  public stroke(): void {
    this.calls.push(`stroke ${String(this.lineWidth)} ${String(this.globalAlpha)}`);
  }
  public createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient {
    const id = this.gradients;
    this.gradients += 1;
    this.calls.push(`gradient ${String(id)} ${[x0, y0, x1, y1].join(" ")}`);
    return {
      addColorStop: (offset: number, colour: string) => {
        this.calls.push(`stop ${String(id)} ${String(offset)} ${colour}`);
      },
    };
  }
  public createRadialGradient(
    x0: number,
    y0: number,
    r0: number,
    x1: number,
    y1: number,
    r1: number,
  ): CanvasGradient {
    const id = this.gradients;
    this.gradients += 1;
    this.calls.push(`radial ${String(id)} ${[x0, y0, r0, x1, y1, r1].join(" ")}`);
    return {
      addColorStop: (offset: number, colour: string) => {
        this.calls.push(`stop ${String(id)} ${String(offset)} ${colour}`);
      },
    };
  }
  public clearRect(): void {
    this.calls.push("clear");
  }
  public rect(x: number, y: number, width: number, height: number): void {
    this.calls.push(`rect ${[x, y, width, height].join(" ")}`);
  }
  public clip(): void {
    this.calls.push("clip");
  }
  public save(): void {
    this.calls.push("save");
  }
  public restore(): void {
    this.calls.push("restore");
  }

  /** Every point the figure's paths pass through or pull towards, px. */
  public bounds(): { minX: number; minY: number; maxX: number; maxY: number } {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const call of this.calls) {
      const [op, ...rest] = call.split(" ");
      if (op === "M" || op === "L" || op === "Q" || op === "C") {
        const values = rest.map(Number);
        values.forEach((v, i) => (i % 2 === 0 ? xs : ys).push(v));
      }
    }
    return {
      minX: Math.min(...xs),
      minY: Math.min(...ys),
      maxX: Math.max(...xs),
      maxY: Math.max(...ys),
    };
  }
}

const TONES = { ...DERVISH_TONES, team: "#59c2ff" };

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
  it.each(POC_VIEWS.flatMap((view) => POC_POSES.map((pose) => [view, pose] as const)))(
    "%s %s closes every filled path, and stands on its feet unless lying",
    (view, pose) => {
      const groups = assemble(DERVISH_POC, view, pose);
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

  it.each(POC_VIEWS)("%s lies across the screen, at least 1.6× as wide as tall", (view) => {
    const b = groupsBounds(assemble(DERVISH_POC, view, "lying"));
    expect(b.maxX - b.minX).toBeGreaterThanOrEqual(1.6 * (b.maxY - b.minY));
  });

  it.each(POC_VIEWS)("%s lies with its head on the screen's left of its legs", (view) => {
    const groups = assemble(DERVISH_POC, view, "lying");
    expect(centreX(bounds(groups, "hood"))).toBeLessThan(centreX(bounds(groups, "robe")));
  });

  it("keeps the cape inside the body's outline in every cape state and view", () => {
    for (const view of POC_VIEWS) {
      for (const state of CAPE_STATES) {
        const groups = assemble(DERVISH_POC, view, "lying", state);
        const cape = bounds(groups, "cape");
        const rest = groupsBounds(groups.filter((g) => g.id !== "cape"));
        expect(cape.minY, `${state} ${view}`).toBeGreaterThanOrEqual(rest.minY);
        expect(cape.maxY, `${state} ${view}`).toBeLessThanOrEqual(rest.maxY);
      }
    }
  });

  it("moves its anchors per direction only lying: the other poses share one set", () => {
    for (const pose of DERVISH_POC.poses) {
      expect(pose.directionalAnchors !== undefined).toBe(pose.id === "lying");
    }
    const lying = DERVISH_POC.poses.find((p) => p.id === "lying");
    expect(Object.keys(lying?.directionalAnchors ?? {})).toEqual([...POC_VIEWS]);
    expect(lying?.anchors).toBeUndefined();
  });
});

describe("drawCharacter", () => {
  const groups = assemble(DERVISH_POC, "h000", "cast");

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

describe("pocView", () => {
  const headings = 16;

  it("shows the front towards the camera, the rear away, the side east, mirrored west", () => {
    // The world's y runs down the screen: a quarter turn faces the camera.
    expect(pocView(4, headings)).toEqual({ direction: "h000", flipped: false });
    expect(pocView(12, headings)).toEqual({ direction: "h180", flipped: false });
    expect(pocView(0, headings)).toEqual({ direction: "h090", flipped: false });
    expect(pocView(8, headings)).toEqual({ direction: "h090", flipped: true });
    expect(pocView(2, headings)).toEqual({ direction: "h045", flipped: false });
    expect(pocView(6, headings)).toEqual({ direction: "h045", flipped: true });
    expect(pocView(10, headings)).toEqual({ direction: "h135", flipped: true });
  });

  it("maps the 16 buckets onto the 9 directions, b and 8 - b the same one mirrored", () => {
    const ids = new Set<string>();
    for (let b = 0; b < headings; b++) {
      const one = pocView(b, headings);
      const other = pocView((((8 - b) % headings) + headings) % headings, headings);
      ids.add(one.direction);
      expect(other.direction).toBe(one.direction);
      if (b !== 4 && b !== 12) expect(other.flipped).toBe(!one.flipped);
    }
    expect([...ids].sort()).toEqual([...POC_VIEWS].sort());
  });

  it("fits every view in every stacker pose in its frame at the bake's 21 px a radius", () => {
    for (const view of POC_VIEWS) {
      for (const pose of STACK_POSES) {
        const b = groupsBounds(assemble(DERVISH_POC, view, pose));
        // The outline's 1 px rim outside the paths.
        expect(POC_FRAME.feetX + b.minX * 21 - 1).toBeGreaterThanOrEqual(0);
        expect(POC_FRAME.feetX + b.maxX * 21 + 1).toBeLessThanOrEqual(POC_FRAME.width);
        expect(POC_FRAME.feetY - b.maxY * 21 - 1).toBeGreaterThanOrEqual(0);
        expect(POC_FRAME.feetY - b.minY * 21 + 1).toBeLessThanOrEqual(POC_FRAME.height);
      }
    }
  });

  it("clips the magic's halo to the frame: drawn after the clip", () => {
    const { calls } = render(assemble(DERVISH_POC, "h000", "cast"), 21);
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
    for (const view of POC_VIEWS) {
      const skirt = assemble(DERVISH_POC, view, "stand").find((g) => g.id === "robe");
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
