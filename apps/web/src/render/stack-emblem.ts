import { EMBLEM_GRID, MAX_EMBLEM_COLOURS, unpackEmblem } from "@vibewars/game-protocol";

import type { EmblemFrameLook } from "./body-painter.js";
import { EMBLEM_FRAME_CELLS, emblemRects, type CapeLook } from "./cape-shape.js";
import type { CapeEmblem } from "./character/atlas.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * The guild emblem on the back of a stacked figure's cape (#4308): its
 * grid sampled, nearest, onto the backs of the cape's slices, a row a
 * slice, so it stands upright on the cape's back and sways with it.
 */

/**
 * An emblem as a stacked cape wears it: its grid's pixels row by row, 0
 * for none or `i` for `palette[i - 1]`, and the frame round it (#3581) in
 * its colour, or `undefined` for none.
 */
export interface StackEmblem {
  readonly pixels: readonly number[];
  readonly palette: readonly number[];
  readonly frame: { readonly colour: number; readonly studs: boolean } | undefined;
}

/** The frame round an emblem (#3581), as much of its cosmetic as a bake reads. */
export type StackEmblemFrame = Pick<EmblemFrameLook, "colour" | "studs">;

/** Whether `cape` wears an emblem: a grid with a pixel set. */
export function wearsEmblem(cape: CapeLook | undefined): cape is CapeLook {
  return cape !== undefined && emblemRects(cape.emblem).length > 0;
}

/**
 * The emblem `cape` wears, `frame` round it in the cape's trim or its
 * metal, never a team colour; `undefined` for a cape without one, or none.
 */
export function stackEmblem(
  cape: CapeLook | undefined,
  frame: StackEmblemFrame | undefined,
): StackEmblem | undefined {
  if (!wearsEmblem(cape)) {
    return undefined;
  }
  return {
    pixels: unpackEmblem(cape.emblem, MAX_EMBLEM_COLOURS) ?? [],
    palette: cape.palette,
    frame:
      frame === undefined
        ? undefined
        : { colour: frame.colour === "trim" ? cape.trim : frame.colour, studs: frame.studs },
  };
}

/** The emblem `cape` wears as a Character 2.0 cape paints it (#5121), or `undefined` for none. */
export function capeEmblem(
  cape: CapeLook | undefined,
  frame: StackEmblemFrame | undefined,
): CapeEmblem | undefined {
  const worn = stackEmblem(cape, frame);
  return worn === undefined || cape === undefined
    ? undefined
    : { emblem: cape.emblem, palette: cape.palette, frame: worn.frame };
}

/**
 * A short name for the emblem `cape` wears and its `frame`, for a look's
 * key: two players of one guild share it, two guilds do not. Empty for a
 * cape without an emblem, so its key is what it was.
 */
export function emblemKey(cape: CapeLook | undefined, frame: StackEmblemFrame | undefined): string {
  if (!wearsEmblem(cape)) {
    return "";
  }
  const framed = frame === undefined ? "" : `${String(frame.colour)}${frame.studs ? "s" : ""}`;
  const text = `${cape.emblem}/${cape.palette.join(",")}/${framed}`;
  // FNV-1a, 32 bits.
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return `~${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

/** How wide the emblem is, of the narrowest cape slice it lies on. */
const EMBLEM_SPAN = 0.6;

/**
 * How deep into its slice from the back a cell reaches: past the rim the
 * slice over it leaves showing at every heading facing away, so the top
 * slice, which none covers, shows no more than that rim either.
 */
const EMBLEM_DEPTH = 0.2;

/** One polygon of the emblem or its frame on a cape slice, in the slice's coordinates, unlit. */
export interface EmblemCell {
  readonly points: readonly Point[];
  readonly colour: number;
}

/** What of convex `polygon` lies where `side` is not negative, `side` linear. */
function clip(polygon: readonly Point[], side: (p: Point) => number): Point[] {
  const kept: Point[] = [];
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    const sa = side(a);
    const sb = side(b);
    if (sa >= 0) {
      kept.push(a);
    }
    if (sa >= 0 !== sb >= 0) {
      const t = sa / (sa - sb);
      kept.push({ x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) });
    }
  });
  return kept;
}

const mean = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * The cells `emblem` paints on each of `capes`, the cape's slices hem
 * first: its rows from the third slice to the one under the top, the
 * top row highest, each on the back of its slice (`EMBLEM_DEPTH`), which
 * the slice over it covers but for the rim the camera sees; its frame's sides
 * beside them, and its top and bottom on the slices over and under them.
 * Centred on each slice, it sways with the cape; sized to the cape, it
 * fits every height and build.
 */
export function emblemCells(
  capes: readonly (readonly Point[])[],
  emblem: StackEmblem,
): readonly (readonly EmblemCell[])[] {
  const top = capes.length - 1;
  const rows = top - 2;
  if (rows < 1) {
    return capes.map(() => []);
  }
  const across = (part: readonly Point[]): number =>
    Math.max(...part.map((p) => p.y)) - Math.min(...part.map((p) => p.y));
  const half = (EMBLEM_SPAN * Math.min(...capes.slice(2, top).map(across))) / 2;
  const cell = (2 * half) / EMBLEM_GRID;
  const { frame, pixels, palette } = emblem;
  const w = EMBLEM_FRAME_CELLS;
  return capes.map((part, k) => {
    const cx = mean(part.map((p) => p.x));
    const cy = mean(part.map((p) => p.y));
    const band = (from: number, to: number, colour: number): EmblemCell[] => {
      const left = cy - half + from * cell;
      const right = cy - half + to * cell;
      const strip = clip(
        clip(part, (p) => p.y - left),
        (p) => right - p.y,
      );
      const back = Math.min(cx, Math.min(...strip.map((p) => p.x)) + EMBLEM_DEPTH);
      const points = clip(strip, (p) => back - p.x);
      return points.length < 3 ? [] : [{ points, colour }];
    };
    const cells: EmblemCell[] = [];
    if (frame !== undefined && (k === 1 || k === top)) {
      const out = frame.studs ? 2 * w : w;
      cells.push(...band(-out, EMBLEM_GRID + out, frame.colour));
    }
    if (k < 2 || k === top) {
      return cells;
    }
    if (frame !== undefined) {
      cells.push(...band(-w, 0, frame.colour), ...band(EMBLEM_GRID, EMBLEM_GRID + w, frame.colour));
    }
    const row = Math.floor(((top - 1 - k + 0.5) * EMBLEM_GRID) / rows);
    const at = (column: number): number => pixels[row * EMBLEM_GRID + column] ?? 0;
    for (let column = 0; column < EMBLEM_GRID;) {
      const pixel = at(column);
      let end = column + 1;
      while (end < EMBLEM_GRID && at(end) === pixel) {
        end += 1;
      }
      const colour = palette[pixel - 1];
      if (pixel !== 0 && colour !== undefined) {
        cells.push(...band(column, end, colour));
      }
      column = end;
    }
    return cells;
  });
}
