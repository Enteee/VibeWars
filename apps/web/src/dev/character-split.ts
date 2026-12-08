import { capeOver } from "../render/cape-motion.js";
import {
  bakeCharacterBody,
  bakeCharacterCape,
  bakeCharacterWhole,
  characterTones,
} from "../render/character/atlas.js";
import { DERVISH_POC } from "../render/character/poc-dervish.js";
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
  /** Of those, the ones whose colour or alpha differs by more than `TOLERANCE`. */
  readonly differing: number;
}

/** How far a channel may differ, of 255, before a pixel counts: antialiasing alone stays under it. */
const TOLERANCE = 24;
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

function compare(bucket: number): SplitResult {
  const tones = characterTones(DERVISH_POC, 0x59c2ff);
  const body = canvas();
  bakeCharacterBody(body.context, FEET.x, FEET.y, PX, DERVISH_POC, bucket, "stand", tones);
  const cape = canvas();
  bakeCharacterCape(cape.context, FEET.x, FEET.y, PX, DERVISH_POC, bucket, "hang", tones);
  const laid = canvas();
  const order = capeOver(bucketFacing(bucket)) ? [body, cape] : [cape, body];
  for (const layer of order) {
    laid.context.drawImage(layer.canvas, 0, 0);
  }
  const whole = canvas();
  bakeCharacterWhole(whole.context, FEET.x, FEET.y, PX, DERVISH_POC, bucket, "hang", tones);
  const a = laid.context.getImageData(0, 0, SIZE, SIZE).data;
  const b = whole.context.getImageData(0, 0, SIZE, SIZE).data;
  let figure = 0;
  let differing = 0;
  for (let i = 0; i < a.length; i += 4) {
    if ((a[i + 3] ?? 0) === 0 && (b[i + 3] ?? 0) === 0) {
      continue;
    }
    figure += 1;
    for (let c = 0; c < 4; c += 1) {
      if (Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)) > TOLERANCE) {
        differing += 1;
        break;
      }
    }
  }
  return { bucket, figure, differing };
}

/** Compare every baked heading, and publish the results. */
export function showCharacterSplit(): void {
  const results: readonly SplitResult[] = STACK_BAKED_HEADINGS.map(compare);
  Object.assign(window, { __characterSplit: results });
}
