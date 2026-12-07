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
import { POC_FRAME, pocPose, pocView } from "./poc-frames.js";
import { drawCharacter, tint, type VectorContext } from "./vector-render.js";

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
  public clearRect(): void {
    this.calls.push("clear");
  }
  public rect(): void {
    this.calls.push("rect");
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
  drawCharacter(recorder, groups, TONES, { feetX: 0, feetY: 0, scale }, shadow);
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
    "%s %s closes every filled path and stands on its feet",
    (view, pose) => {
      const groups = assemble(DERVISH_POC, view, pose);
      expect(() => {
        assertClosed(groups);
      }).not.toThrow();
      const b = groupsBounds(groups);
      expect(b.minY).toBeLessThan(0.1);
      expect(b.maxY).toBeGreaterThan(2);
    },
  );
});

describe("drawCharacter", () => {
  const groups = assemble(DERVISH_POC, "front", "cast");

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

  it("lights a cloth shape with a three-stop gradient and metal with a held band", () => {
    const { calls } = render(groups, 21);
    const stops = new Map<string, number>();
    for (const call of calls.filter((each) => each.startsWith("stop"))) {
      const id = call.split(" ")[1] ?? "";
      stops.set(id, (stops.get(id) ?? 0) + 1);
    }
    expect(new Set(stops.values())).toEqual(new Set([3, 4]));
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

describe("pocView and pocPose", () => {
  const headings = 16;

  it("shows the front towards the camera, the rear away, the side east, mirrored west", () => {
    // The world's y runs down the screen: a quarter turn faces the camera.
    expect(pocView(4, headings)).toEqual({ view: "front", flipped: false });
    expect(pocView(12, headings)).toEqual({ view: "rear", flipped: false });
    expect(pocView(0, headings)).toEqual({ view: "side", flipped: false });
    expect(pocView(8, headings)).toEqual({ view: "side", flipped: true });
    // Three-quarters on is the front or the rear, mirrored when it faces west.
    expect(pocView(2, headings)).toEqual({ view: "front", flipped: false });
    expect(pocView(6, headings)).toEqual({ view: "front", flipped: true });
    expect(pocView(10, headings)).toEqual({ view: "rear", flipped: true });
  });

  it("strides on the contacts and stands upright on the passes", () => {
    expect(pocPose("contact-a")).toBe("walk-a");
    expect(pocPose("contact-b")).toBe("walk-b");
    expect(pocPose("pass-a")).toBe("stand");
    expect(pocPose("breath-b")).toBe("stand");
    expect(pocPose("cast")).toBe("cast");
  });

  it("fits every view and pose in its frame at the bake's 21 px a radius", () => {
    for (const view of POC_VIEWS) {
      for (const pose of POC_POSES) {
        const b = groupsBounds(assemble(DERVISH_POC, view, pose));
        // The outline's 1 px rim outside the paths.
        expect(POC_FRAME.feetX + b.minX * 21 - 1).toBeGreaterThanOrEqual(0);
        expect(POC_FRAME.feetX + b.maxX * 21 + 1).toBeLessThanOrEqual(POC_FRAME.width);
        expect(POC_FRAME.feetY - b.maxY * 21 - 1).toBeGreaterThanOrEqual(0);
        expect(POC_FRAME.feetY - b.minY * 21 + 1).toBeLessThanOrEqual(POC_FRAME.height);
      }
    }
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
