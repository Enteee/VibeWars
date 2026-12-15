import Phaser from "phaser";

import { convexFan } from "./convex-fan.js";

/**
 * Phaser's `FillPath` render node, with convex paths cut as a fan instead
 * of by earcut (#5244). Every `Graphics` fill runs this every frame it
 * draws, changed or not, and most of ours are convex: circles, ellipses,
 * a body's parts, weather. Earcut was 1.7 % of the main thread walking
 * Hall of Heroes. A concave path, a lit one, or one tinted per corner,
 * whose colours follow the triangles, goes to Phaser's own `run`. The points are taken
 * exactly as Phaser 4.2.1's `run` takes them, so the fill is the same.
 */
class ConvexFillPath extends Phaser.Renderer.WebGL.RenderNodes.FillPath {
  public override run(
    drawingContext: Phaser.Renderer.WebGL.DrawingContext,
    currentMatrix: Phaser.GameObjects.Components.TransformMatrix,
    submitterNode: Phaser.Renderer.WebGL.RenderNodes.BatchHandlerTriFlat,
    path: Phaser.Types.GameObjects.Graphics.WidePoint[],
    tintTL: number,
    tintTR: number,
    tintBL: number,
    detail: number,
    lighting: boolean,
  ): void {
    if (lighting || tintTL !== tintTR || tintTL !== tintBL) {
      super.run(
        drawingContext,
        currentMatrix,
        submitterNode,
        path,
        tintTL,
        tintTR,
        tintBL,
        detail,
        lighting,
      );
      return;
    }
    const polygon: number[] = [];
    const last = path.length - 1;
    for (let index = 0; index <= last; index += 1) {
      const point = path[index] ?? {};
      const x = currentMatrix.getX(point.x ?? 0, point.y ?? 0);
      const y = currentMatrix.getY(point.x ?? 0, point.y ?? 0);
      // Phaser's simplification: a point as near the one before as
      // `detail` is dropped, the first and last kept.
      if (
        index > 0 &&
        index < last &&
        Math.abs(x - (polygon[polygon.length - 2] ?? 0)) <= detail &&
        Math.abs(y - (polygon[polygon.length - 1] ?? 0)) <= detail
      ) {
        continue;
      }
      polygon.push(x, y);
    }
    const triangles = convexFan(polygon);
    if (triangles === undefined) {
      super.run(
        drawingContext,
        currentMatrix,
        submitterNode,
        path,
        tintTL,
        tintTR,
        tintBL,
        detail,
        lighting,
      );
      return;
    }
    this.onRunBegin(drawingContext);
    const colors = new Array<number>(polygon.length >> 1).fill(tintTL);
    submitterNode.batch(drawingContext, triangles, polygon, colors, false);
    this.onRunEnd(drawingContext);
  }
}

/**
 * Makes every `Graphics` of `renderer` fill through `ConvexFillPath`. A
 * `Graphics` takes its node when it is made, so this runs before the first
 * is: Phaser's own node, once made, cannot be replaced, and this throws.
 */
export function installConvexFillPath(renderer: Phaser.Renderer.WebGL.WebGLRenderer): void {
  const nodes = renderer.renderNodes;
  if (nodes.hasNode("FillPath", true)) {
    if (nodes.getNode("FillPath") instanceof ConvexFillPath) {
      return;
    }
    throw new Error("FillPath was made before installConvexFillPath");
  }
  nodes.addNode("FillPath", new ConvexFillPath(nodes));
}
