import {
  STACK_BAKE_RADIUS,
  STACK_BAKE_STEP_MS,
  type AtlasSurface,
  type BakeContext,
  type SurfaceFactory,
} from "./stack-atlas.js";
import type { HeldItems, HeldPart, HeldTone } from "./held-item-geometry.js";
import {
  STACK_HEADINGS,
  STACK_OUTLINE,
  STACK_OUTLINE_WIDTH,
  bucketFacing,
  stackShade,
} from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";

/**
 * The held atlas (#4348, docs/art/weapon-stack-study.md option B): every
 * item the roster holds, baked at every key frame and all 16 headings,
 * none mirrored, so a sword stays in the right hand at every heading. It
 * is a texture of its own, drawn at the hand anchor each frame; the
 * figure atlas knows nothing of it. Baked lazily: only the items asked
 * for, a frame a task off the frame path, as `StackAtlas.bakeInSteps`
 * does, and nothing is drawn for an item until it is baked, never a flat
 * mark.
 */

/** Held items bake at 1 px per unit (the figure bakes at 1.5): they are small, and 16 items in two accents must fit. */
/** Pixels per body radius in the bake. */
const HELD_SCALE = 1;
const R = STACK_BAKE_RADIUS * HELD_SCALE;
/** The atlas surface, pixels: one square texture, shelf-packed. */
export const HELD_ATLAS_SIZE = 2048;
/** Its height: every item in three accents plus 24 arm looks (a three-team 8v8 map, perf-sec #4349) need 2432-2560 px: 21 MB. */
export const HELD_ATLAS_HEIGHT = 2560;
/** How dark an item's lowest slice is, and its top: the ramp over its own height. */
const BASE_LIGHT = 0.6;
const TOP_LIGHT = 1;
/** An unlit gem: the cast's glow colours it. */
const GEM = 0x7d8a99;

/** The class an arm stands in at rest: baked before any other. */
const ARM_IDLE = "carry";

/** What an arm's sleeve and hand are when the look names none. */
const ARM_GREY = 0x808080;

const TONES: Readonly<Record<Exclude<HeldTone, "accent" | "sleeve" | "hand">, number>> = {
  metal: 0xc3cbd6,
  wood: 0x6a4c34,
  leather: 0x4a3626,
  gem: GEM,
  string: 0xd8d0bc,
  bone: 0xd9d2bd,
};

const css = (colour: number): string => `#${colour.toString(16).padStart(6, "0")}`;

/** What a held sprite is a frame of: an item in its team's accent. */
export interface HeldLook {
  readonly item: string;
  /** The body's team colour: the grip wrap, the shield's stripe. */
  readonly accent: number;
  /** An arm's sleeve and hand colours (#4349). */
  readonly sleeve?: number;
  readonly hand?: number;
}

/** One baked frame: where the grip sits, pixels from its top-left. */
export interface HeldFrame {
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly pivotX: number;
  readonly pivotY: number;
  /** Pixels per body radius in this frame. */
  readonly radius: number;
}

/** The name of a frame: a look, key frame, hand and heading. */
export function heldFrameName(
  look: HeldLook,
  key: string,
  hand: "r" | "l",
  bucket: number,
): string {
  return `${lookKey(look)}:${key}:${hand}:${String(bucket)}`;
}

const lookKey = (look: HeldLook): string =>
  `${look.item}:${look.accent.toString(16)}:${(look.sleeve ?? 0).toString(16)}:${(look.hand ?? 0).toString(16)}`;

/** What one bake spent: tasks, and ms painting and uploading. */
interface BakeSpent {
  tasks: number;
  paint: number;
  upload: number;
}

/** How long a bake took, and what in (#4400): what a regression shows in. No console output. */
function measureBake(start: number, end: number, spent: BakeSpent): void {
  performance.measure("held-bake", { start, end, detail: spent });
}

/** A frame laid out on the surface, and whether it is drawn yet. */
interface Placed {
  readonly frame: HeldFrame;
  readonly x: number;
  readonly y: number;
  ready: boolean;
}

/** What a frame covers round the grip: its size and where the grip is, pixels. */
interface Extent {
  readonly width: number;
  readonly height: number;
  readonly pivotX: number;
  readonly pivotY: number;
}

/** The box `part` fills turned to `bucket`, the outline round it, with the grip in it. */
function heldExtent(part: HeldPart, bucket: number): Extent {
  const facing = bucketFacing(bucket);
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  let [left, top, right, bottom] = [0, 0, 0, 0];
  for (const slice of part.slices) {
    for (const [u, v] of slice.poly) {
      const x = (u * cos - v * sin) * R;
      const y = ((u * sin + v * cos) * VIEW_SQUASH - slice.z) * R;
      [left, top, right, bottom] = [
        Math.min(left, x),
        Math.min(top, y),
        Math.max(right, x),
        Math.max(bottom, y),
      ];
    }
  }
  const pad = Math.ceil(STACK_OUTLINE_WIDTH * HELD_SCALE) + 1;
  const pivotX = Math.ceil(-left) + pad;
  const pivotY = Math.ceil(-top) + pad;
  return {
    width: pivotX + Math.ceil(right) + pad,
    height: pivotY + Math.ceil(bottom) + pad,
    pivotX,
    pivotY,
  };
}

/** The atlas of one match's held items. */
export class HeldAtlas {
  private readonly items: HeldItems;
  private readonly create: SurfaceFactory;
  private readonly schedule: (task: () => void) => void;
  private readonly now: () => number;
  private surface: AtlasSurface | undefined;
  private readonly placed = new Map<string, Placed>();
  /** Every look asked for and the key frames of it, so a rebuild bakes them again. */
  private readonly looks = new Map<string, { look: HeldLook; keys: Set<string> }>();
  private queue: (() => void)[] = [];
  private pumping = false;
  /** Bumped by `rebuild` and `destroy`, so a task queued before it draws nothing. */
  private generation = 0;
  /** The shelf frames are packed on: where the next one goes, and how tall the row is. */
  private cursorX = 0;
  private cursorY = 0;
  private rowHeight = 0;
  /** What was drawn since the last upload. */
  private dirty: { left: number; top: number; right: number; bottom: number } | undefined;
  private bakes = 0;

  public constructor(
    items: HeldItems,
    create: SurfaceFactory,
    schedule: (task: () => void) => void,
    now: () => number,
  ) {
    this.items = items;
    this.create = create;
    this.schedule = schedule;
    this.now = now;
  }

  /** How many frames have been drawn: one per item, key frame, hand and heading. */
  public get bakedFrames(): number {
    return this.bakes;
  }

  /** Whether frames are still queued to be baked (#4923). */
  public get baking(): boolean {
    return this.queue.length > 0;
  }

  /**
   * Bake every key frame of `looks` not baked yet, a frame a task. The
   * roster's items in the menu fight's warmup, so the splash never stalls.
   */
  public bake(looks: Iterable<HeldLook>): void {
    this.wantRoster(looks);
    this.pump();
  }

  /** Queue the other reach classes of the arm `looks`, behind whatever is queued; a two-hander's shaft is `bakeKeys`' to ask for. */
  public bakeReaches(looks: Iterable<HeldLook>): void {
    for (const look of looks) {
      this.want(
        look,
        this.items.keysOf(look.item).filter((key) => !key.startsWith("s:")),
      );
    }
    this.pump();
  }

  /** Bake `keys` of `look` too: an arm's shaft classes, for the weapon its wielder holds. */
  public bakeKeys(look: HeldLook, keys: readonly string[]): void {
    this.want(look, keys);
    this.pump();
  }

  /**
   * Bake every key frame of `looks` not baked yet in this task, and upload
   * them once: the roster's items at match start (#4400). Every item shows
   * from the first frame, where a bake in steps left them bare for seconds
   * on a slow machine, a timer task per 4 ms of painting. An
   * arm's other reach classes are still `bakeReaches`', in steps.
   */
  public bakeNow(looks: Iterable<HeldLook>): void {
    this.wantRoster(looks);
    this.drain();
  }

  /**
   * The frame `look` draws at `key` in `hand`, heading `bucket`, or
   * `undefined` while it is not baked: then its bake is queued, once.
   */
  public frame(
    look: HeldLook,
    key: string,
    hand: "r" | "l",
    bucket: number,
  ): HeldFrame | undefined {
    const placed = this.placed.get(heldFrameName(look, key, hand, bucket));
    if (placed?.ready === true) {
      return placed.frame;
    }
    if (placed === undefined && this.looks.get(lookKey(look))?.keys.has(key) !== true) {
      this.want(look, this.armOrAll(look, key));
      this.pump();
    }
    return undefined;
  }

  /** An arm is asked for a class at a time; any other item's key frames come all together. */
  private armOrAll(look: HeldLook, key: string): readonly string[] {
    return look.item.startsWith("arm:") ? [key] : this.items.keysOf(look.item);
  }

  /** Bake every look asked for again, at once: the WebGL context was restored. */
  public rebuild(): void {
    const asked = [...this.looks.values()];
    this.reset();
    for (const { look, keys } of asked) {
      this.want(look, [...keys]);
    }
    this.drain();
  }

  public destroy(): void {
    this.reset();
  }

  private reset(): void {
    this.generation += 1;
    this.queue = [];
    this.pumping = false;
    this.surface?.destroy();
    this.surface = undefined;
    this.placed.clear();
    this.looks.clear();
    this.cursorX = 0;
    this.cursorY = 0;
    this.rowHeight = 0;
    this.dirty = undefined;
  }

  /** Lay out and queue the frames of `look`'s key frames `keys` not laid out yet. */
  private want(look: HeldLook, keys: readonly string[]): void {
    const id = lookKey(look);
    const entry = this.looks.get(id) ?? { look, keys: new Set<string>() };
    this.looks.set(id, entry);
    for (const key of keys) {
      if (entry.keys.has(key)) {
        continue;
      }
      entry.keys.add(key);
      for (const part of this.items.partsOf(look.item, key)) {
        for (let bucket = 0; bucket < STACK_HEADINGS; bucket++) {
          const placed = this.place(
            heldFrameName(look, key, part.hand, bucket),
            heldExtent(part, bucket),
          );
          if (placed === undefined) {
            return;
          }
          this.queue.push(() => {
            this.draw(placed, look, part, bucket);
          });
        }
      }
    }
  }

  /** A frame of `extent` on the next free spot of the shelf, or `undefined` when the atlas is full. */
  private place(name: string, extent: Extent): Placed | undefined {
    const { width, height } = extent;
    if (this.cursorX + width > HELD_ATLAS_SIZE) {
      this.cursorX = 0;
      this.cursorY += this.rowHeight;
      this.rowHeight = 0;
    }
    if (this.cursorY + height > HELD_ATLAS_HEIGHT) {
      return undefined;
    }
    this.surface ??= this.create(HELD_ATLAS_SIZE, HELD_ATLAS_HEIGHT);
    const placed: Placed = {
      frame: {
        name,
        width,
        height,
        pivotX: extent.pivotX,
        pivotY: extent.pivotY,
        radius: R,
      },
      x: this.cursorX,
      y: this.cursorY,
      ready: false,
    };
    this.cursorX += width;
    this.rowHeight = Math.max(this.rowHeight, height);
    this.surface.addFrame(name, placed.x, placed.y, width, height);
    this.placed.set(name, placed);
    return placed;
  }

  /** Lay out and queue the roster's `looks`: every item whole, an arm its idle class first (#4349), `bakeReaches` queuing the rest. */
  private wantRoster(looks: Iterable<HeldLook>): void {
    for (const look of looks) {
      this.want(look, look.item.startsWith("arm:") ? [ARM_IDLE] : this.items.keysOf(look.item));
    }
  }

  /** Run every queued frame in this task, and upload them once. */
  private drain(): void {
    if (this.queue.length === 0) {
      return;
    }
    const began = this.now();
    const queue = this.queue;
    this.queue = [];
    for (const task of queue) {
      task();
    }
    const painted = this.now();
    this.upload();
    measureBake(began, this.now(), {
      tasks: 1,
      paint: painted - began,
      upload: this.now() - painted,
    });
  }

  /** Run queued frames until a task has taken `STACK_BAKE_STEP_MS`, then upload and go on later. */
  private pump(): void {
    if (this.pumping || this.queue.length === 0) {
      return;
    }
    this.pumping = true;
    const generation = this.generation;
    const began = this.now();
    const spent = { tasks: 0, paint: 0, upload: 0 };
    const step = (): void => {
      if (generation !== this.generation) {
        return;
      }
      const start = this.now();
      do {
        this.queue.shift()?.();
      } while (this.queue.length > 0 && this.now() - start < STACK_BAKE_STEP_MS);
      const painted = this.now();
      this.upload();
      spent.tasks += 1;
      spent.paint += painted - start;
      spent.upload += this.now() - painted;
      if (this.queue.length > 0) {
        this.schedule(step);
      } else {
        this.pumping = false;
        measureBake(began, this.now(), spent);
      }
    };
    this.schedule(step);
  }

  private upload(): void {
    const drawn = this.dirty;
    if (drawn !== undefined) {
      this.surface?.refreshRect(
        drawn.left,
        drawn.top,
        drawn.right - drawn.left,
        drawn.bottom - drawn.top,
      );
      this.dirty = undefined;
    }
  }

  /** One part at one heading into its place. */
  private draw(placed: Placed, look: HeldLook, part: HeldPart, bucket: number): void {
    const context = this.surface?.context;
    if (context === undefined) {
      return;
    }
    context.save();
    context.beginPath();
    context.rect(placed.x, placed.y, placed.frame.width, placed.frame.height);
    context.clip();
    paintHeldPart(
      context,
      placed.x + placed.frame.pivotX,
      placed.y + placed.frame.pivotY,
      look.accent,
      part,
      bucketFacing(bucket),
      R,
      { sleeve: look.sleeve ?? ARM_GREY, hand: look.hand ?? ARM_GREY },
    );
    context.restore();
    placed.ready = true;
    this.bakes += 1;
    const right = placed.x + placed.frame.width;
    const bottom = placed.y + placed.frame.height;
    this.dirty = {
      left: Math.min(this.dirty?.left ?? placed.x, placed.x),
      top: Math.min(this.dirty?.top ?? placed.y, placed.y),
      right: Math.max(this.dirty?.right ?? right, right),
      bottom: Math.max(this.dirty?.bottom ?? bottom, bottom),
    };
  }
}

/**
 * `part` into `context`, its grip at `cx`, `cy`, turned to `facing`, `px`
 * pixels to a body radius: one `#08080a` outline under every slice, then
 * the slices from the lowest up, each lit from a dark base to a lit top
 * over the part's own height (ADR-0057).
 */
export function paintHeldPart(
  context: BakeContext,
  cx: number,
  cy: number,
  accent: number,
  part: HeldPart,
  facing: number,
  px: number,
  arm: { readonly sleeve: number; readonly hand: number } = { sleeve: ARM_GREY, hand: ARM_GREY },
): void {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  const zs = part.slices.map((s) => s.z);
  const low = Math.min(...zs);
  const span = Math.max(...zs) - low || 1;
  const ordered = [...part.slices].sort((a, b) => a.z - b.z);
  const trace = (poly: readonly (readonly [number, number])[], z: number): void => {
    context.beginPath();
    poly.forEach(([u, v], i) => {
      const x = cx + (u * cos - v * sin) * px;
      const y = cy + ((u * sin + v * cos) * VIEW_SQUASH - z) * px;
      if (i === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });
    context.closePath();
  };
  context.strokeStyle = css(STACK_OUTLINE);
  context.lineWidth = STACK_OUTLINE_WIDTH * 2 * (px / STACK_BAKE_RADIUS);
  context.lineJoin = "round";
  for (const slice of ordered) {
    trace(slice.poly, slice.z);
    context.stroke();
  }
  for (const slice of ordered) {
    const base =
      slice.tone === "accent"
        ? accent
        : slice.tone === "sleeve"
          ? arm.sleeve
          : slice.tone === "hand"
            ? arm.hand
            : TONES[slice.tone];
    const light = BASE_LIGHT + (TOP_LIGHT - BASE_LIGHT) * ((slice.z - low) / span);
    context.fillStyle = css(stackShade(base, light));
    trace(slice.poly, slice.z);
    context.fill();
    if (slice.tone === "metal") {
      // A light edge on steel, so a blade reads against a dark floor (#4348).
      context.strokeStyle = css(stackShade(TONES.metal, 1.25));
      context.lineWidth = STACK_OUTLINE_WIDTH * (px / STACK_BAKE_RADIUS);
      context.stroke();
    }
  }
}
