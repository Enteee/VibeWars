/**
 * Authored vector geometry for characters (#4912, epic #4910 Stage 1).
 *
 * A character is a list of shape groups, each a list of closed vector
 * shapes, in **character units**: the feet stand at the origin, `x` runs
 * to the figure's screen right, `y` runs **up**, and 1 unit is the body
 * radius. Nothing here is a pixel: a renderer multiplies by its own
 * scale, so the same definition bakes at 1× and 2× with exactly scaled
 * bounds. The camera is the game's high-angle view: heights are drawn
 * 1:1, a round cross-section is an ellipse `STACK_SQUASH` as tall as it
 * is wide.
 *
 * Pure TS: no DOM, no Phaser, so tests, Node scripts and a future 3D
 * backend can read the same definitions.
 */

/** One drawing command. A filled path must end in `close`. */
export type PathCommand =
  | { readonly op: "move"; readonly x: number; readonly y: number }
  | { readonly op: "line"; readonly x: number; readonly y: number }
  | {
      readonly op: "quad";
      readonly cx: number;
      readonly cy: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly op: "cubic";
      readonly c1x: number;
      readonly c1y: number;
      readonly c2x: number;
      readonly c2y: number;
      readonly x: number;
      readonly y: number;
    }
  | { readonly op: "close" };

/**
 * A named colour of the character. `team` is the side's colour; the rest
 * are the figure's own, resolved by the renderer's palette.
 */
export type ToneId =
  "team" | "cloth" | "lining" | "accent" | "skin" | "steel" | "wood" | "leather" | "ink" | "light";

/**
 * How a surface takes the light. The renderer turns a material into a
 * gradient along the light direction: cloth is soft, metal is hard and
 * bright, `flat` is a plain fill (for folds, shadows and highlights that
 * are authored as their own paths).
 */
export type MaterialKind = "cloth" | "leather" | "metal" | "skin" | "wood" | "flat";

export interface MaterialRef {
  readonly material: MaterialKind;
  readonly tone: ToneId;
  /** Multiplies the tone's lightness: a fold is below 1, a ridge above. */
  readonly shade?: number;
  /** Opacity, 1 when absent. Folds and highlights are translucent. */
  readonly alpha?: number;
}

export interface StrokeDefinition {
  readonly tone: ToneId;
  /** Line width in character units. */
  readonly width: number;
  readonly alpha?: number;
}

export interface VectorShape {
  readonly id: string;
  readonly path: readonly PathCommand[];
  readonly fill?: MaterialRef;
  readonly stroke?: StrokeDefinition;
  /** Draw order inside the group: lower is drawn first. */
  readonly depth: number;
  /** A named point another component attaches to. */
  readonly anchor?: string;
}

export interface ShapeGroup {
  readonly id: string;
  readonly shapes: readonly VectorShape[];
  /** Draw order of the group: lower is drawn first (further from the camera). */
  readonly depth: number;
  /** Part of the character's silhouette; a group that is not (a cast glow) draws no outline. */
  readonly outlined?: boolean;
}

/** Where the light comes from, as a screen angle: 315° is the upper left (visual-style.md §2). */
export const LIGHT_AZIMUTH_DEG = 315;

/**
 * How much a round cross-section is squashed on screen, the stacker's
 * `STACK_SQUASH`: the same camera, so a vector figure stands beside a
 * stacked one.
 */
export const VIEW_SQUASH = 0.82;

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

/** Points along a cubic, enough that the bounds are within 1/1000 unit. */
const CURVE_STEPS = 24;

/**
 * The bounds of a path, the curves included: sampled, so a cubic's bulge
 * past its end points counts.
 */
export function pathBounds(path: readonly PathCommand[]): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const take = (x: number, y: number): void => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  let px = 0;
  let py = 0;
  for (const c of path) {
    switch (c.op) {
      case "move":
      case "line":
        take(c.x, c.y);
        px = c.x;
        py = c.y;
        break;
      case "quad":
        for (let i = 1; i <= CURVE_STEPS; i++) {
          const t = i / CURVE_STEPS;
          const u = 1 - t;
          take(
            u * u * px + 2 * u * t * c.cx + t * t * c.x,
            u * u * py + 2 * u * t * c.cy + t * t * c.y,
          );
        }
        px = c.x;
        py = c.y;
        break;
      case "cubic":
        for (let i = 1; i <= CURVE_STEPS; i++) {
          const t = i / CURVE_STEPS;
          const u = 1 - t;
          take(
            u * u * u * px + 3 * u * u * t * c.c1x + 3 * u * t * t * c.c2x + t * t * t * c.x,
            u * u * u * py + 3 * u * u * t * c.c1y + 3 * u * t * t * c.c2y + t * t * t * c.y,
          );
        }
        px = c.x;
        py = c.y;
        break;
      case "close":
        break;
    }
  }
  return { minX, minY, maxX, maxY };
}

/** The bounds of every shape of every group together. */
export function groupsBounds(groups: readonly ShapeGroup[]): Bounds {
  let b: Bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  for (const g of groups) {
    for (const s of g.shapes) {
      const sb = pathBounds(s.path);
      b = {
        minX: Math.min(b.minX, sb.minX),
        minY: Math.min(b.minY, sb.minY),
        maxX: Math.max(b.maxX, sb.maxX),
        maxY: Math.max(b.maxY, sb.maxY),
      };
    }
  }
  return b;
}

/** True when a filled path is closed: an open filled path is an authoring error. */
export function isClosed(path: readonly PathCommand[]): boolean {
  return path.length > 1 && path[path.length - 1]?.op === "close";
}

/** Throws on the first filled shape whose path is not closed. */
export function assertClosed(groups: readonly ShapeGroup[]): void {
  for (const g of groups) {
    for (const s of g.shapes) {
      if (s.fill !== undefined && !isClosed(s.path)) {
        throw new Error(`character shape ${g.id}/${s.id} is filled but its path is not closed`);
      }
    }
  }
}

/** Apply an affine map to every point of a path. */
export function mapPath(
  path: readonly PathCommand[],
  f: (x: number, y: number) => readonly [number, number],
): PathCommand[] {
  return path.map((c): PathCommand => {
    switch (c.op) {
      case "move":
      case "line": {
        const [x, y] = f(c.x, c.y);
        return { op: c.op, x, y };
      }
      case "quad": {
        const [cx, cy] = f(c.cx, c.cy);
        const [x, y] = f(c.x, c.y);
        return { op: "quad", cx, cy, x, y };
      }
      case "cubic": {
        const [c1x, c1y] = f(c.c1x, c.c1y);
        const [c2x, c2y] = f(c.c2x, c.c2y);
        const [x, y] = f(c.x, c.y);
        return { op: "cubic", c1x, c1y, c2x, c2y, x, y };
      }
      case "close":
        return c;
    }
  });
}

/** The path mirrored about the vertical axis. */
export function mirrorX(path: readonly PathCommand[]): PathCommand[] {
  return mapPath(path, (x, y) => [-x, y]);
}

export function translatePath(path: readonly PathCommand[], dx: number, dy: number): PathCommand[] {
  return mapPath(path, (x, y) => [x + dx, y + dy]);
}

/** The path turned `deg` degrees counter-clockwise about (ox, oy). */
export function rotatePath(
  path: readonly PathCommand[],
  deg: number,
  ox: number,
  oy: number,
): PathCommand[] {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return mapPath(path, (x, y) => {
    const dx = x - ox;
    const dy = y - oy;
    return [ox + dx * cos - dy * sin, oy + dx * sin + dy * cos];
  });
}

/** Scale about (ox, oy), separately per axis. */
export function scalePath(
  path: readonly PathCommand[],
  sx: number,
  sy: number,
  ox = 0,
  oy = 0,
): PathCommand[] {
  return mapPath(path, (x, y) => [ox + (x - ox) * sx, oy + (y - oy) * sy]);
}

/** The same transform on every shape of a group. */
export function mapGroup(
  group: ShapeGroup,
  f: (path: readonly PathCommand[]) => PathCommand[],
): ShapeGroup {
  return { ...group, shapes: group.shapes.map((s) => ({ ...s, path: f(s.path) })) };
}

/**
 * A small path builder, so a definition reads as drawing instructions.
 * Every method returns the builder; `done()` returns the commands.
 */
export class PathBuilder {
  private readonly commands: PathCommand[] = [];

  move(x: number, y: number): this {
    this.commands.push({ op: "move", x, y });
    return this;
  }

  line(x: number, y: number): this {
    this.commands.push({ op: "line", x, y });
    return this;
  }

  quad(cx: number, cy: number, x: number, y: number): this {
    this.commands.push({ op: "quad", cx, cy, x, y });
    return this;
  }

  cubic(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): this {
    this.commands.push({ op: "cubic", c1x, c1y, c2x, c2y, x, y });
    return this;
  }

  close(): this {
    this.commands.push({ op: "close" });
    return this;
  }

  done(): PathCommand[] {
    return this.commands.slice();
  }
}

export function path(): PathBuilder {
  return new PathBuilder();
}

/** Four cubics round an ellipse: the magic 0.5523 puts a Bézier on a circle. */
const KAPPA = 0.5523;

/** A closed ellipse centred on (cx, cy), `rx` wide and `ry` tall, as cubics. */
export function ellipsePath(cx: number, cy: number, rx: number, ry: number): PathCommand[] {
  const kx = rx * KAPPA;
  const ky = ry * KAPPA;
  return path()
    .move(cx + rx, cy)
    .cubic(cx + rx, cy + ky, cx + kx, cy + ry, cx, cy + ry)
    .cubic(cx - kx, cy + ry, cx - rx, cy + ky, cx - rx, cy)
    .cubic(cx - rx, cy - ky, cx - kx, cy - ry, cx, cy - ry)
    .cubic(cx + kx, cy - ry, cx + rx, cy - ky, cx + rx, cy)
    .close()
    .done();
}

/**
 * A round cross-section as the camera sees it: an ellipse `r` wide and
 * `r * VIEW_SQUASH` tall.
 */
export function discPath(cx: number, cy: number, r: number): PathCommand[] {
  return ellipsePath(cx, cy, r, r * VIEW_SQUASH);
}

/**
 * How each material turns into a gradient along the light: `lit` and
 * `dark` multiply the tone's lightness at the lit and the shaded end.
 * Metal is hard: a bright band near the lit end, then a quick fall to
 * dark. `flat` is a plain fill. The PoC's stylised model; the material
 * system proper is #4914.
 */
export const MATERIAL_SHADING: Readonly<
  Record<MaterialKind, { readonly lit: number; readonly dark: number; readonly hard: boolean }>
> = {
  cloth: { lit: 1.14, dark: 0.78, hard: false },
  leather: { lit: 1.08, dark: 0.74, hard: false },
  metal: { lit: 1.5, dark: 0.6, hard: true },
  skin: { lit: 1.1, dark: 0.84, hard: false },
  wood: { lit: 1.1, dark: 0.72, hard: false },
  flat: { lit: 1, dark: 1, hard: false },
};
