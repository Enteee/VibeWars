import { capeOver } from "../render/cape-motion.js";
import {
  bakeCharacterBody,
  bakeCharacterCape,
  bakeCharacterWhole,
  characterTones,
} from "../render/character/atlas.js";
import { DERVISH } from "../render/character/definitions/dervish.js";
import { STACK_BAKED_HEADINGS, bucketFacing } from "../render/sprite-stack.js";
import { STACK_BAKE_RADIUS, STACK_BAKE_SCALE } from "../render/stack-atlas.js";

/**
 * `?character-split` (#4918): the Dervish standing at each baked heading,
 * its body and cape baked as the atlas bakes them, each on its own canvas,
 * then laid together in the scene's order. Compared, pixel by pixel, with
 * the figure drawn in one piece. `e2e/character-split.spec.ts` reads
 * `window.__characterSplit`. Dev and bench builds only (main.ts).
 */

/** One heading's comparison. */
export interface SplitResult {
  readonly bucket: number;
  /** Pixels either drawing paints. */
  readonly figure: number;
  /** Of those, the ones whose colour or alpha the other drawing has nowhere within `REACH`. */
  readonly differing: number;
}

/** How far a channel may differ, of 255, before a pixel counts: antialiasing alone stays under it. */
const TOLERANCE = 24;
/**
 * How far, px, a pixel may find its match in the other drawing. Two layers
 * laid together blend an edge's antialiasing in another order than one
 * drawing does, so a seam pixel may take its neighbour's colour; a line
 * one drawing has and the other has not still differs.
 */
const REACH = 1;
/** The atlas's px a character unit. */
const PX = STACK_BAKE_RADIUS * STACK_BAKE_SCALE;
const SIZE = 160;
/** Where the feet stand on each canvas. */
const FEET = { x: SIZE / 2, y: SIZE * 0.8 };

function canvas(): { canvas: HTMLCanvasElement; context: CanvasRenderingContext2D } {
  const made = document.createElement("canvas");
  made.width = SIZE;
  made.height = SIZE;
  const context = made.getContext("2d", { willReadFrequently: true });
  if (context === null) {
    throw new Error("character-split: no 2d context");
  }
  return { canvas: made, context };
}

/** Whether pixel `i` (a byte offset) of `a` has its colour, within `TOLERANCE`, in `b` within `REACH` of it. */
function matchedNear(a: Uint8ClampedArray, i: number, b: Uint8ClampedArray): boolean {
  const x = (i / 4) % SIZE;
  const y = Math.floor(i / 4 / SIZE);
  for (let dy = -REACH; dy <= REACH; dy += 1) {
    for (let dx = -REACH; dx <= REACH; dx += 1) {
      if (x + dx < 0 || x + dx >= SIZE || y + dy < 0 || y + dy >= SIZE) {
        continue;
      }
      const j = i + 4 * (dy * SIZE + dx);
      let same = true;
      for (let c = 0; c < 4; c += 1) {
        same &&= Math.abs((a[i + c] ?? 0) - (b[j + c] ?? 0)) <= TOLERANCE;
      }
      if (same) {
        return true;
      }
    }
  }
  return false;
}

function compare(bucket: number, parent: HTMLElement): SplitResult {
  const tones = characterTones(DERVISH, 0x59c2ff);
  const body = canvas();
  bakeCharacterBody(body.context, FEET.x, FEET.y, PX, DERVISH, bucket, "stand", tones);
  const cape = canvas();
  bakeCharacterCape(
    cape.context,
    FEET.x,
    FEET.y,
    DERVISH.bounds,
    PX,
    DERVISH,
    bucket,
    "hang",
    tones,
  );
  const laid = canvas();
  const order = capeOver(bucketFacing(bucket)) ? [body, cape] : [cape, body];
  for (const layer of order) {
    laid.context.drawImage(layer.canvas, 0, 0);
  }
  const whole = canvas();
  bakeCharacterWhole(whole.context, FEET.x, FEET.y, PX, DERVISH, bucket, "hang", tones);
  const a = laid.context.getImageData(0, 0, SIZE, SIZE).data;
  const b = whole.context.getImageData(0, 0, SIZE, SIZE).data;
  const diff = canvas();
  const marked = diff.context.createImageData(SIZE, SIZE);
  let figure = 0;
  let differing = 0;
  for (let i = 0; i < a.length; i += 4) {
    if ((a[i + 3] ?? 0) === 0 && (b[i + 3] ?? 0) === 0) {
      continue;
    }
    figure += 1;
    if (!matchedNear(a, i, b) || !matchedNear(b, i, a)) {
      differing += 1;
      marked.data[i] = 255;
      marked.data[i + 3] = 255;
    }
  }
  diff.context.putImageData(marked, 0, 0);
  const row = document.createElement("div");
  row.append(laid.canvas, whole.canvas, diff.canvas, body.canvas, cape.canvas);
  parent.append(row);
  return { bucket, figure, differing };
}

/** Compare every baked heading, a row each in `parent`: laid together, in one piece, the pixels that differ in red. Publish the results. */
export function showCharacterSplit(parent: HTMLElement): void {
  const results: readonly SplitResult[] = STACK_BAKED_HEADINGS.map((bucket) =>
    compare(bucket, parent),
  );
  Object.assign(window, { __characterSplit: results });
}
