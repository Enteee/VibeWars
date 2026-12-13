import type { VectorContext } from "./vector-render.js";

/** A canvas that writes down every call a vector figure makes, and draws nothing. */
export class Recorder implements VectorContext {
  public readonly calls: string[] = [];
  public fillStyle: string | CanvasGradient | CanvasPattern = "";
  public strokeStyle: string | CanvasGradient | CanvasPattern = "";
  public lineWidth = 1;
  public lineJoin: CanvasLineJoin = "miter";
  public globalAlpha = 1;
  public globalCompositeOperation: GlobalCompositeOperation = "source-over";
  private gradients = 0;
  private readonly saved: GlobalCompositeOperation[] = [];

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
    const erase =
      this.globalCompositeOperation === "destination-out"
        ? " erase"
        : this.globalCompositeOperation === "destination-in"
          ? " keep"
          : "";
    this.calls.push(`fill ${style} ${String(this.globalAlpha)}${erase}`);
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
  public translate(x: number, y: number): void {
    this.calls.push(`translate ${String(x)} ${String(y)}`);
  }
  public scale(x: number, y: number): void {
    this.calls.push(`scale ${String(x)} ${String(y)}`);
  }
  public save(): void {
    this.calls.push("save");
    this.saved.push(this.globalCompositeOperation);
  }
  public restore(): void {
    this.calls.push("restore");
    this.globalCompositeOperation = this.saved.pop() ?? "source-over";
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
