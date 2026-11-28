import { CREATURE_LOOKS, type CreatureLook, type ProfessionId } from "@vibewars/game-core";
import type { FigureBody } from "@vibewars/game-protocol";

import type { CapeLook } from "./cape-shape.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
import { accentOf, outfitOf } from "./profession-outfits.js";
import {
  STACK_BAKED_HEADINGS,
  STACK_EMBLEM_HEADINGS,
  STACK_HEIGHT,
  STACK_OUTLINE,
  STACK_OUTLINE_WIDTH,
  STACK_POSES,
  bakedFrame,
  bucketFacing,
  creatureBucket,
  creatureFacing,
  creatureLayers,
  creaturePose,
  creatureSlices,
  creatureStack,
  stackEmblemLayers,
  stackLayers,
  stackSlices,
  stackTones,
  type CreaturePose,
  type StackLayer,
  type StackPose,
} from "./sprite-stack.js";
import {
  emblemKey,
  stackEmblem,
  wearsEmblem,
  type StackEmblem,
  type StackEmblemFrame,
} from "./stack-emblem.js";

/**
 * Every stacked figure of a match baked once into one atlas (ADR-0057,
 * #4031): at match start, every look on the roster, its baked headings
 * by its poses (#4060), the rest drawn as their mirror images; a look that turns up later bakes off the frame path, and the
 * body shows its flat disc until it has. A frame then draws one small
 * image per body, tinted by the light at its feet, never the slices.
 * A creature (#4171) is a row of its own look, never its team's: the
 * plate under it carries the team.
 */

/**
 * A body's figure: its body colour, the cape it wears and the frame
 * round its emblem (#4308), the professions its outfit and accent follow
 * (#4175), and its height and build (#4176).
 */
export interface BodyStackLook {
  readonly kind: "body";
  readonly body: number;
  readonly cape: CapeLook | undefined;
  readonly emblemFrame: StackEmblemFrame | undefined;
  readonly primary: ProfessionId | undefined;
  readonly secondary: ProfessionId | undefined;
  readonly physique: FigureBody;
}

/** A creature's figure: its look alone (#4171). */
export interface CreatureStackLook {
  readonly kind: "creature";
  readonly look: CreatureLook;
}

/** What a figure is painted as. */
export type StackLook = BodyStackLook | CreatureStackLook;

/** The body radius the bake draws at; a body of another radius scales its image. */
export const STACK_BAKE_RADIUS = 14;
/** Pixels per world unit in the bake, so the figure stays crisp at match zoom. */
export const STACK_BAKE_SCALE = 1.5;
/**
 * One frame, pixels (#4060): wide enough for a swaying cape and a cast's
 * reach, and tall enough for a breath's lift over the crest and a stride's
 * arm under the feet, the outline round all of it. The shadow is no part
 * of it: `paintFigureGround` lays it on the ground.
 */
export const STACK_FRAME_WIDTH = 44;
export const STACK_FRAME_HEIGHT = 75;
/** Where the centre of the feet sits in a frame, pixels from its top-left. */
export const STACK_FRAME_FEET_X = STACK_FRAME_WIDTH / 2;
export const STACK_FRAME_FEET_Y = 63;

/**
 * The frame a body of `physique` bakes into (#4176): the average body's,
 * stretched up for a tall one's crest and out for a heavy one's
 * shoulders, so a short or lean figure keeps the average frame.
 */
export function stackFrameSize(physique: FigureBody): {
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
} {
  const heavy = physique.build === "heavy";
  const width = heavy ? 54 : STACK_FRAME_WIDTH;
  const above = (physique.height === "tall" ? 67 : STACK_FRAME_FEET_Y) + (heavy ? 2 : 0);
  const below = heavy ? 13 : STACK_FRAME_HEIGHT - STACK_FRAME_FEET_Y;
  return { width, height: above + below, feetX: width / 2, feetY: above };
}

const FRAMES_PER_LOOK = STACK_BAKED_HEADINGS.length * STACK_POSES.length;
const ATLAS_WIDTH = STACK_FRAME_WIDTH * FRAMES_PER_LOOK;

/** The 2D canvas calls a bake needs. */
export type BakeContext = Pick<
  CanvasRenderingContext2D,
  | "fillStyle"
  | "strokeStyle"
  | "lineWidth"
  | "lineJoin"
  | "globalAlpha"
  | "beginPath"
  | "moveTo"
  | "lineTo"
  | "closePath"
  | "fill"
  | "stroke"
  | "clearRect"
  | "save"
  | "restore"
  | "rect"
  | "clip"
>;

/** Where an atlas lives: a canvas texture, in a match Phaser's. */
export interface AtlasSurface {
  readonly context: BakeContext;
  /** Name the region of the canvas a frame is. */
  addFrame(name: string, x: number, y: number, width: number, height: number): void;
  /** Upload what the canvas now holds. */
  refresh(): void;
  /**
   * Upload only this rectangle of the canvas (#4271): rows drawn into
   * space a surface already had, so the rest of it is on the GPU as is.
   */
  refreshRect(x: number, y: number, width: number, height: number): void;
  /**
   * Draw the `width` × `height` of the canvas at `fromX`, `fromY` at
   * `toX`, `toY`, mirrored left to right (#4308).
   */
  mirrorRect(
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    width: number,
    height: number,
  ): void;
  destroy(): void;
}

/** A surface `width` × `height` pixels, empty. */
export type SurfaceFactory = (width: number, height: number) => AtlasSurface;

const css = (colour: number): string => `#${colour.toString(16).padStart(6, "0")}`;

/**
 * A look's name: a body's colours, its emblem (#4308), professions and
 * physique, or a creature's look, which is all a bake depends on.
 */
export function stackLookKey(look: StackLook): string {
  if (look.kind === "creature") {
    return `creature:${look.look}`;
  }
  const { cape } = look;
  const worn =
    cape === undefined
      ? ""
      : `/${css(cape.main)}${css(cape.trim)}${emblemKey(cape, look.emblemFrame)}`;
  const { height, build } = look.physique;
  return `${css(look.body)}${worn}+${look.primary ?? ""}+${look.secondary ?? ""}+${height}+${build}`;
}

/**
 * A frame of the atlas, whether it draws mirrored (#4060), its size and
 * where the centre of the feet is in it, pixels, and the radius its
 * figure was baked at, world units: a body of another radius scales it.
 */
export interface StackFrame {
  readonly name: string;
  readonly flipped: boolean;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
}

/** The frame a look's figure is in, at a heading bucket and pose. */
export function stackFrameName(
  key: string,
  bucket: number,
  pose: StackPose | CreaturePose,
): string {
  return `${key}:${String(bucket)}:${pose}`;
}

/** `points`, offset by `x`, `y`, as `context`'s path. */
function trace(
  context: BakeContext,
  x: number,
  y: number,
  points: readonly { readonly x: number; readonly y: number }[],
): void {
  context.beginPath();
  points.forEach((p, i) => {
    if (i === 0) {
      context.moveTo(x + p.x, y + p.y);
    } else {
      context.lineTo(x + p.x, y + p.y);
    }
  });
  context.closePath();
}

/** Every one of `layers` filled into `context`, the centre of the feet at `x`, `y`. */
function fillLayers(
  context: BakeContext,
  x: number,
  y: number,
  layers: readonly StackLayer[],
): void {
  for (const layer of layers) {
    context.fillStyle = css(layer.colour);
    context.globalAlpha = layer.alpha;
    trace(context, x, y, layer.points);
    context.fill();
  }
  context.globalAlpha = 1;
}

/**
 * `layers` into `context` with the centre of the feet at `x`, `y`: every
 * layer's outline, then every layer, so the outline shows only round the
 * silhouette.
 */
function bakeLayers(
  context: BakeContext,
  x: number,
  y: number,
  layers: readonly StackLayer[],
): void {
  context.strokeStyle = css(STACK_OUTLINE);
  context.lineWidth = STACK_OUTLINE_WIDTH * 2 * STACK_BAKE_SCALE;
  context.lineJoin = "round";
  for (const layer of layers) {
    trace(context, x, y, layer.points);
    context.stroke();
  }
  fillLayers(context, x, y, layers);
}

/** One body's figure into `context` with the centre of its feet at `x`, `y`. */
export function bakeFigure(
  context: BakeContext,
  x: number,
  y: number,
  look: BodyStackLook,
  bucket: number,
  pose: StackPose,
): void {
  const r = STACK_BAKE_RADIUS * STACK_BAKE_SCALE;
  const outfit = outfitOf(look.primary);
  const accent = accentOf(look.secondary);
  bakeLayers(
    context,
    x,
    y,
    stackLayers(
      stackSlices(pose, outfit, accent, look.physique),
      bucketFacing(bucket),
      r,
      stackTones(look.body, look.cape, outfit, accent),
      look.physique.height,
      stackEmblem(look.cape, look.emblemFrame),
    ),
  );
}

/**
 * The emblem `look` wears at `bucket` in `pose` filled into `context`
 * over its figure's mirror, already there flipped, with the centre of its
 * feet at `x`, `y` (#4308): the layers in the box round the emblem.
 */
function bakeEmblem(
  context: BakeContext,
  x: number,
  y: number,
  look: BodyStackLook,
  emblem: StackEmblem,
  bucket: number,
  pose: StackPose,
): void {
  const outfit = outfitOf(look.primary);
  const accent = accentOf(look.secondary);
  const mirror = bakedFrame(bucket, pose, false);
  const shown = stackEmblemLayers(
    stackSlices(pose, outfit, accent, look.physique),
    bucketFacing(bucket),
    STACK_BAKE_RADIUS * STACK_BAKE_SCALE,
    stackTones(look.body, look.cape, outfit, accent),
    look.physique.height,
    emblem,
    {
      slices: stackSlices(mirror.pose, outfit, accent, look.physique),
      facing: bucketFacing(mirror.bucket),
    },
  );
  if (shown === undefined) {
    return;
  }
  // Clipped to whole pixels round the emblem, so its box leaves no seam.
  const left = Math.floor(x + shown.left);
  const top = Math.floor(y + shown.top);
  context.save();
  context.beginPath();
  context.rect(left, top, Math.ceil(x + shown.right) - left, Math.ceil(y + shown.bottom) - top);
  context.clip();
  fillLayers(context, x, y, shown.layers);
  context.restore();
}
/** How tall the figure stands over its feet, world units, at radius `r`. */
export function stackRise(r: number): number {
  return STACK_HEIGHT * r;
}

/** Where a row's first frame sits on the atlas, pixels. */
interface RowPlace {
  readonly x: number;
  readonly y: number;
}

/**
 * One look's row of the atlas: its frames, all one size, `perLine` of
 * them a line, the rest on lines under it. A frame with a `mirror` is
 * that frame of the row flipped, `bake` drawing over it (#4308).
 */
interface StackRow {
  readonly key: string;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
  readonly perLine: number;
  readonly frames: readonly {
    readonly name: string;
    readonly mirror: number | undefined;
    readonly bake: (context: BakeContext, x: number, y: number) => void;
  }[];
}

/** How much of the atlas `row` covers, pixels: its lines of frames. */
function rowSpan(row: StackRow): { readonly width: number; readonly height: number } {
  return {
    width: row.width * Math.min(row.frames.length, row.perLine),
    height: row.height * Math.ceil(row.frames.length / row.perLine),
  };
}

/** Where `row`'s frame `i` sits on the atlas, its row at `place`. */
function frameAt(row: StackRow, place: RowPlace, i: number): RowPlace {
  return {
    x: place.x + (i % row.perLine) * row.width,
    y: place.y + Math.floor(i / row.perLine) * row.height,
  };
}

/**
 * A body look's row: its baked headings by its poses, in its physique's
 * frame; with an emblem (#4308), its emblem headings by its poses on a
 * second line, so a heavy body's row stays narrower than a GPU's texture.
 * An emblem heading is its mirror flipped, its emblem filled over it the
 * right way round, a fraction of a whole bake.
 */
function bodyRow(key: string, look: BodyStackLook): StackRow {
  const baked: StackRow["frames"] = STACK_POSES.flatMap((pose) =>
    STACK_BAKED_HEADINGS.map((bucket) => ({
      name: stackFrameName(key, bucket, pose),
      mirror: undefined,
      bake: (context: BakeContext, x: number, y: number) => {
        bakeFigure(context, x, y, look, bucket, pose);
      },
    })),
  );
  const emblem = stackEmblem(look.cape, look.emblemFrame);
  const worn: StackRow["frames"] =
    emblem === undefined
      ? []
      : STACK_POSES.flatMap((pose) =>
          STACK_EMBLEM_HEADINGS.map((bucket) => {
            const mirrored = bakedFrame(bucket, pose, false);
            const name = stackFrameName(key, mirrored.bucket, mirrored.pose);
            return {
              name: stackFrameName(key, bucket, pose),
              mirror: baked.findIndex((frame) => frame.name === name),
              bake: (context: BakeContext, x: number, y: number) => {
                bakeEmblem(context, x, y, look, emblem, bucket, pose);
              },
            };
          }),
        );
  return {
    key,
    ...stackFrameSize(look.physique),
    radius: STACK_BAKE_RADIUS,
    perLine: baked.length,
    frames: [...baked, ...worn],
  };
}

/**
 * A creature look's row (#4171): its headings by its poses, baked at its
 * drawn radius, so a small creature bakes small, each frame cropped to
 * what every one of them covers, outline and all. `undefined` for a look
 * still drawn as a disc.
 */
function creatureRow(key: string, look: CreatureLook): StackRow | undefined {
  const stack = creatureStack(look);
  if (stack === undefined) {
    return undefined;
  }
  const radius = CREATURE_DRAWN_RADIUS[look];
  const r = radius * STACK_BAKE_SCALE;
  const frames = stack.poses.flatMap((pose) =>
    Array.from({ length: stack.headings }, (_, bucket) => ({
      name: stackFrameName(key, bucket, pose),
      layers: creatureLayers(creatureSlices(look, pose) ?? [], creatureFacing(stack, bucket), r),
    })),
  );
  const points = frames.flatMap((frame) => frame.layers.flatMap((layer) => layer.points));
  const pad = STACK_OUTLINE_WIDTH * STACK_BAKE_SCALE + 1;
  const feetX = Math.ceil(pad - Math.min(...points.map((p) => p.x)));
  const feetY = Math.ceil(pad - Math.min(...points.map((p) => p.y)));
  return {
    key,
    width: Math.ceil(feetX + Math.max(...points.map((p) => p.x)) + pad),
    height: Math.ceil(feetY + Math.max(...points.map((p) => p.y)) + pad),
    feetX,
    feetY,
    radius,
    perLine: frames.length,
    frames: frames.map(({ name, layers }) => ({
      name,
      mirror: undefined,
      bake: (context: BakeContext, x: number, y: number) => {
        bakeLayers(context, x, y, layers);
      },
    })),
  };
}

/**
 * Every creature look's place on the atlas (#4172): their rows packed on
 * shelves across its top, tallest first, the same in every match, so a
 * summon's late row bakes into its own place and moves nothing.
 */
interface CreatureShelves {
  readonly at: ReadonlyMap<string, RowPlace>;
  readonly width: number;
  readonly height: number;
}

let creatureShelvesOnce: CreatureShelves | undefined;

/**
 * Each creature look's row, laid out once (#4289): its layers are what
 * costs, over a second for every look on a loaded runner, so the shelves
 * and the bake share them, and `bakeInSteps` lays them out a few a task.
 */
const creatureRows = new Map<CreatureLook, StackRow | undefined>();

function creatureRowOf(look: CreatureLook): StackRow | undefined {
  if (!creatureRows.has(look)) {
    creatureRows.set(look, creatureRow(stackLookKey({ kind: "creature", look }), look));
  }
  return creatureRows.get(look);
}

/** Lay out creature rows not laid out yet until `spent()`; whether every one is. */
function layCreatureRows(spent: () => boolean): boolean {
  for (const look of CREATURE_LOOKS) {
    if (!creatureRows.has(look)) {
      creatureRowOf(look);
      if (spent()) {
        break;
      }
    }
  }
  return creatureRows.size === CREATURE_LOOKS.length;
}

function creatureShelves(): CreatureShelves {
  if (creatureShelvesOnce === undefined) {
    const rows = CREATURE_LOOKS.flatMap((look) => creatureRowOf(look) ?? []).sort(
      (a, b) => b.height - a.height,
    );
    const span = (row: StackRow): number => row.width * row.frames.length;
    const width = Math.max(ATLAS_WIDTH, ...rows.map(span));
    const at = new Map<string, RowPlace>();
    let x = 0;
    let y = 0;
    let shelf = 0;
    for (const row of rows) {
      if (x + span(row) > width) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      at.set(row.key, { x, y });
      x += span(row);
      shelf = Math.max(shelf, row.height);
    }
    creatureShelvesOnce = { at, width, height: y + shelf };
  }
  return creatureShelvesOnce;
}

/** The row `look` bakes into, or `undefined` for a creature still drawn as a disc. */
function stackRow(key: string, look: StackLook): StackRow | undefined {
  return look.kind === "body" ? bodyRow(key, look) : creatureRowOf(look.look);
}

/**
 * The longest one task of `bakeInSteps` draws frames for (#4289), ms: it
 * always draws one, so only a frame slower than this on its own runs over.
 */
export const STACK_BAKE_STEP_MS = 4;

/** How a scene bakes its roster: at once, as a match does, or in steps (#4289). */
export type FigureBake = "now" | "steps";

/** A row `bakeInSteps` is drawing: placed on the surface, `next` its first frame not drawn. */
interface RowStep {
  readonly row: StackRow;
  next: number;
}

/** A rectangle of the surface drawn on since its last upload. */
interface Drawn {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** `drawn` grown to cover the `width` × `height` rectangle at `x`, `y`. */
function cover(
  drawn: Drawn | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
): Drawn {
  return {
    left: Math.min(drawn?.left ?? x, x),
    top: Math.min(drawn?.top ?? y, y),
    right: Math.max(drawn?.right ?? x + width, x + width),
    bottom: Math.max(drawn?.bottom ?? y + height, y + height),
  };
}

/** The atlas of one match's figures. */
export class StackAtlas {
  private readonly create: SurfaceFactory;
  private readonly schedule: (bake: () => void) => void;
  private readonly now: () => number;
  /** Every look the atlas holds, in its row order, and each by its key. */
  private readonly rows: StackRow[] = [];
  private readonly baked = new Map<string, StackRow>();
  private readonly pending = new Set<string>();
  /** Where each row's first frame sits, and how far down the body rows reach. */
  private readonly places = new Map<string, RowPlace>();
  private bodiesBottom = 0;
  /** The rows `bakeInSteps` is drawing, in order, and who waits for them. */
  private readonly steps = new Map<string, RowStep>();
  private stepping = false;
  /** The looks waiting for the creature rows to be laid out, while they are. */
  private laying: StackLook[] | undefined;
  private waiting: (() => void)[] = [];
  /** Bumped by `destroy`, so a step queued before it draws nothing. */
  private generation = 0;
  private surface: AtlasSurface | undefined;
  /** The surface's height, pixels, and how many of the rows are on it. */
  private capacity = 0;
  private width = 0;
  private filled = 0;
  private bakes = 0;

  /**
   * `schedule` runs a late look's bake off the frame path, as a
   * `setTimeout` does in a match; `now` is the clock `bakeInSteps`
   * keeps each task under `STACK_BAKE_STEP_MS` by.
   */
  public constructor(
    create: SurfaceFactory,
    schedule: (bake: () => void) => void,
    now: () => number,
  ) {
    this.create = create;
    this.schedule = schedule;
    this.now = now;
  }

  /** How many figures have been baked: one per look, per frame, per (re)build. */
  public get bakedFigures(): number {
    return this.bakes;
  }

  /** The roster's looks, baked at once: what match start calls. */
  public bake(looks: Iterable<StackLook>): void {
    let added = false;
    for (const look of looks) {
      const key = stackLookKey(look);
      if (this.baked.has(key)) {
        continue;
      }
      const step = this.steps.get(key);
      if (step !== undefined) {
        this.finishStep(step);
        continue;
      }
      if (this.places.has(key)) {
        continue;
      }
      const row = stackRow(key, look);
      if (row !== undefined) {
        this.pending.delete(key);
        this.add(row);
        added = true;
      }
    }
    if (added) {
      this.build();
    }
  }

  /**
   * The looks not baked yet, drawn a few frames a task (#4289), each task
   * under `STACK_BAKE_STEP_MS`, so the thread stays free for what is on
   * screen: what the menu fight bakes, where nothing is at stake yet. Each
   * row takes its place on the surface first, so nothing moves mid-steps,
   * and shows as a disc until its last frame is drawn. Resolves once
   * every row is.
   */
  public bakeInSteps(looks: Iterable<StackLook>): Promise<void> {
    const done = new Promise<void>((resolve) => {
      this.waiting.push(resolve);
    });
    if (this.laying === undefined && creatureRows.size === CREATURE_LOOKS.length) {
      this.stepRows(looks);
      return done;
    }
    // Every row's place depends on the creature shelves, so they are laid
    // out first, a few rows a task; the looks wait as pending meanwhile.
    const wanted = [...looks];
    for (const look of wanted) {
      const key = stackLookKey(look);
      if (!this.baked.has(key) && !this.steps.has(key)) {
        this.pending.add(key);
      }
    }
    if (this.laying !== undefined) {
      this.laying.push(...wanted);
      return done;
    }
    this.laying = wanted;
    const generation = this.generation;
    const lay = (): void => {
      if (generation !== this.generation) {
        return;
      }
      const start = this.now();
      if (layCreatureRows(() => this.now() - start >= STACK_BAKE_STEP_MS)) {
        const laid = this.laying ?? [];
        this.laying = undefined;
        this.stepRows(laid);
      } else {
        this.schedule(lay);
      }
    };
    this.schedule(lay);
    return done;
  }

  /** Place `looks`' rows not baked yet and draw them in steps, or settle if there are none. */
  private stepRows(looks: Iterable<StackLook>): void {
    const fresh: StackRow[] = [];
    for (const look of looks) {
      const key = stackLookKey(look);
      if (this.baked.has(key) || this.steps.has(key)) {
        continue;
      }
      const row = stackRow(key, look);
      if (row !== undefined) {
        this.pending.add(key);
        this.add(row);
        this.steps.set(key, { row, next: 0 });
        fresh.push(row);
      }
    }
    if (fresh.length > 0) {
      this.lay();
    }
    if (this.steps.size === 0) {
      this.settle();
      return;
    }
    this.queueStep();
  }

  /**
   * The frame `look` draws at heading `bucket` in `pose`, and whether it
   * draws flipped (`bakedFrame`), or `undefined` while it is not baked
   * yet: then its bake is scheduled, once. A creature turns in its own
   * headings and strides in its own poses, and one still drawn as a disc
   * never has a frame.
   */
  public frame(look: StackLook, bucket: number, pose: StackPose): StackFrame | undefined {
    const key = stackLookKey(look);
    const row = this.baked.get(key);
    if (row !== undefined) {
      const at = (name: string, flipped: boolean): StackFrame => ({
        name,
        flipped,
        width: row.width,
        height: row.height,
        feetX: row.feetX,
        feetY: row.feetY,
        radius: row.radius,
      });
      if (look.kind === "creature") {
        const stack = creatureStack(look.look);
        return stack === undefined
          ? undefined
          : at(
              stackFrameName(key, creatureBucket(stack, bucket), creaturePose(stack, pose)),
              false,
            );
      }
      const baked = bakedFrame(bucket, pose, wearsEmblem(look.cape));
      return at(stackFrameName(key, baked.bucket, baked.pose), baked.flipped);
    }
    this.bakeLater([look]);
    return undefined;
  }

  /**
   * Bake each of `looks` not baked yet alone, off the frame path, each
   * once (#4172): a look a match may bring on, warmed before it does.
   */
  public bakeLater(looks: Iterable<StackLook>): void {
    for (const look of looks) {
      const key = stackLookKey(look);
      if (
        this.baked.has(key) ||
        this.pending.has(key) ||
        (look.kind === "creature" && creatureStack(look.look) === undefined)
      ) {
        continue;
      }
      this.pending.add(key);
      this.schedule(() => {
        if (this.pending.has(key)) {
          this.bake([look]);
        }
      });
    }
  }

  /** Bake every look again, as after a lost WebGL context: rows mid-steps too, at once. */
  public rebuild(): void {
    if (this.rows.length > 0) {
      this.build(true);
    }
  }

  /** Drop the atlas: the match is over, or the menu fight stopped mid-steps. */
  public destroy(): void {
    this.surface?.destroy();
    this.surface = undefined;
    this.rows.length = 0;
    this.baked.clear();
    this.pending.clear();
    this.places.clear();
    this.bodiesBottom = 0;
    this.steps.clear();
    this.stepping = false;
    this.laying = undefined;
    this.generation += 1;
    this.settle();
    this.capacity = 0;
    this.width = 0;
    this.filled = 0;
  }

  /**
   * Append `row`, at its place: every creature row has its place kept on
   * the shelves at the top (#4172), which a body row never takes, so a
   * summon's late row bakes alone, never every body's again mid-fight.
   * Body rows stack down the canvas under them.
   */
  private add(row: StackRow): void {
    const shelves = creatureShelves();
    this.rows.push(row);
    const shelf = shelves.at.get(row.key);
    if (shelf === undefined) {
      this.places.set(row.key, { x: 0, y: shelves.height + this.bodiesBottom });
      this.bodiesBottom += rowSpan(row).height;
    } else {
      this.places.set(row.key, shelf);
    }
  }

  /**
   * Make room for every row, the ones mid-steps too, without drawing
   * those: a new surface when they no longer fit, a heavy body's wider
   * row too (#4176), or `fresh`. Returns the index of the first row the
   * surface lacks: 0 on a new one.
   */
  private room(fresh: boolean): number {
    const shelves = creatureShelves();
    const height = shelves.height + this.bodiesBottom;
    const across = Math.max(shelves.width, ...this.rows.map((row) => rowSpan(row).width));
    if (this.surface === undefined || fresh || height > this.capacity || across > this.width) {
      this.surface?.destroy();
      this.capacity = Math.max(height, this.capacity * 2);
      this.width = across;
      this.surface = this.create(across, this.capacity);
      return 0;
    }
    return this.filled;
  }

  /**
   * Room for rows `bakeInSteps` just added. A new surface draws again,
   * at once, every row already baked, and the steps start over every row
   * still being drawn.
   */
  private lay(): void {
    const from = this.room(false);
    const surface = this.surface;
    if (from === 0 && surface !== undefined) {
      const finished = this.rows.filter((row) => this.baked.has(row.key));
      for (const row of finished) {
        this.draw(surface, row, 0, row.frames.length);
        this.addFrames(surface, row);
      }
      for (const step of this.steps.values()) {
        step.next = 0;
      }
      surface.refresh();
    }
    this.filled = this.rows.length;
  }

  /**
   * Bake the rows not on the surface yet, or all of them on a new one when
   * they no longer fit, or `fresh`: one canvas, one upload. A row being
   * drawn in steps that this draws is finished, and its steps end. A new
   * surface uploads whole; rows added to one upload only the rectangle
   * they cover (#4271), not the whole 17.8 MB again.
   */
  private build(fresh = false): void {
    const from = this.room(fresh);
    const surface = this.surface;
    if (surface === undefined) {
      return;
    }
    let drawn: Drawn | undefined;
    this.rows.slice(from).forEach((row) => {
      if (from > 0 && this.steps.has(row.key)) {
        return;
      }
      drawn = this.draw(surface, row, 0, row.frames.length, drawn);
      this.finish(surface, row);
    });
    this.filled = this.rows.length;
    if (from === 0 || drawn === undefined) {
      surface.refresh();
    } else {
      surface.refreshRect(
        drawn.left,
        drawn.top,
        drawn.right - drawn.left,
        drawn.bottom - drawn.top,
      );
    }
  }

  /** Draw `row`'s frames `from` up to `to` at its place, and what that covers with `drawn`. */
  private draw(
    surface: AtlasSurface,
    row: StackRow,
    from: number,
    to: number,
    drawn?: Drawn,
  ): Drawn | undefined {
    const place = this.places.get(row.key);
    if (place === undefined || from >= to) {
      return drawn;
    }
    let covered = drawn;
    for (let i = from; i < to; i += 1) {
      const { x, y } = frameAt(row, place, i);
      const frame = row.frames[i];
      surface.context.clearRect(x, y, row.width, row.height);
      if (frame?.mirror !== undefined) {
        // Its mirror is a frame before it, so already drawn on this surface.
        const mirror = frameAt(row, place, frame.mirror);
        surface.mirrorRect(mirror.x, mirror.y, x, y, row.width, row.height);
      }
      frame?.bake(surface.context, x + row.feetX, y + row.feetY);
      this.bakes += 1;
      covered = cover(covered, x, y, row.width, row.height);
    }
    return covered;
  }

  private addFrames(surface: AtlasSurface, row: StackRow): void {
    const place = this.places.get(row.key);
    if (place === undefined) {
      return;
    }
    row.frames.forEach((frame, i) => {
      const { x, y } = frameAt(row, place, i);
      surface.addFrame(frame.name, x, y, row.width, row.height);
    });
  }

  /** `row` is drawn whole: it shows from now, and any steps of it end. */
  private finish(surface: AtlasSurface, row: StackRow): void {
    this.addFrames(surface, row);
    this.baked.set(row.key, row);
    this.pending.delete(row.key);
    if (this.steps.delete(row.key) && this.steps.size === 0) {
      this.settle();
    }
  }

  /** Draw what is left of `step`'s row at once, as `bake` of a look mid-steps does. */
  private finishStep(step: RowStep): void {
    const surface = this.surface;
    if (surface === undefined) {
      return;
    }
    this.draw(surface, step.row, step.next, step.row.frames.length);
    this.finishUploaded(surface, step.row);
  }

  /**
   * A row drawn in steps is drawn whole: it shows from now, and its
   * rectangle uploads. Once a row, not once a task: every upload
   * regenerates the whole atlas's mipmaps, and a row shows only once
   * whole anyway.
   */
  private finishUploaded(surface: AtlasSurface, row: StackRow): void {
    const place = this.places.get(row.key);
    this.finish(surface, row);
    if (place !== undefined) {
      const { width, height } = rowSpan(row);
      surface.refreshRect(place.x, place.y, width, height);
    }
  }

  private queueStep(): void {
    if (this.stepping) {
      return;
    }
    this.stepping = true;
    const generation = this.generation;
    this.schedule(() => {
      if (generation === this.generation) {
        this.stepping = false;
        this.step();
      }
    });
  }

  /** One task of `bakeInSteps`: frames until the budget is spent. */
  private step(): void {
    const surface = this.surface;
    if (surface === undefined) {
      return;
    }
    const start = this.now();
    do {
      const step = this.steps.values().next().value;
      if (step === undefined) {
        break;
      }
      this.draw(surface, step.row, step.next, step.next + 1);
      step.next += 1;
      if (step.next >= step.row.frames.length) {
        this.finishUploaded(surface, step.row);
      }
    } while (this.steps.size > 0 && this.now() - start < STACK_BAKE_STEP_MS);
    if (this.steps.size > 0) {
      this.queueStep();
    }
  }

  private settle(): void {
    const waiting = this.waiting;
    this.waiting = [];
    for (const resolve of waiting) {
      resolve();
    }
  }
}
