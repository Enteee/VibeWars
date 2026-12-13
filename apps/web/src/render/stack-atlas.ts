import { CREATURE_LOOKS, type CreatureLook, type ProfessionId } from "@vibewars/game-core";
import type { FigureBody } from "@vibewars/game-protocol";

import type { CapeLook } from "./cape-shape.js";
import {
  bakeCharacterBody,
  bakeCharacterCape,
  bakeCharacterLying,
  characterCapeAnchor,
  characterCapeFrame,
  characterLyingFrame,
  characterTones,
  characterWeaponTip,
  unarmedCharacter,
  hangsCharacterCape,
} from "./character/atlas.js";
import type { CharacterDefinition } from "./character/definition.js";
import { sessionBaker, type CharacterBaker, type LookBake } from "./character/bake-pool.js";
import {
  CHARACTER_DEFINITIONS,
  bodyDefinition,
  type CharacterDefinitions,
} from "./character/registry.js";
import type { VectorContext } from "./character/vector-render.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
import { accentOf } from "./character/accents.js";
import {
  CAPE_STATES,
  STACK_BAKED_HEADINGS,
  STACK_EMBLEM_HEADINGS,
  STACK_HEIGHT,
  STACK_OUTLINE,
  STACK_OUTLINE_WIDTH,
  STACK_POSES,
  ATTACK_POSES,
  bakedAttack,
  bakedCape,
  bakedFrame,
  creatureBucket,
  creatureFacing,
  creatureLayers,
  creaturePose,
  creatureSlices,
  creatureStack,
  type AttackPose,
  type CapeState,
  type CreaturePose,
  type StackLayer,
  type StackPose,
} from "./sprite-stack.js";
import {
  capeEmblem,
  emblemKey,
  wearsEmblem,
  type StackEmblemFrame,
} from "./stack-emblem.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * Every stacked figure of a match baked once into one atlas (ADR-0057,
 * #4031): at match start, every look on the roster, its baked headings
 * by its poses (#4060), the rest drawn as their mirror images; a look that turns up later bakes off the frame path, and the
 * body shows its flat disc until it has. A frame then draws one small
 * image per body, tinted by the light at its feet, never the slices.
 * A creature (#4171) is a row of its own look, never its team's: the
 * plate under it carries the team. A body look bakes a second row, its
 * figure lying on its back (#4286), what a knockdown draws.
 */

/**
 * A body's figure: its body colour, the cape it wears and the frame
 * round its emblem (#4308), the professions its outfit and accent follow
 * (#4175), its height and build (#4176), and whether it bakes its weapon
 * in (#4919).
 */
export interface BodyStackLook {
  readonly kind: "body";
  readonly body: number;
  readonly cape: CapeLook | undefined;
  readonly emblemFrame: StackEmblemFrame | undefined;
  readonly primary: ProfessionId | undefined;
  readonly secondary: ProfessionId | undefined;
  readonly physique: FigureBody;
  /**
   * Whether the figure bakes its signature loadout in (#4919, #5035): a
   * look drawn by its character definition, holding exactly the weapon
   * and off-hand its `main-weapon` and `off-hand` components are
   * (`weaponDrawing` is `figure`). Otherwise it bakes without them, and
   * they draw as held items. Always
   * `false` for a look the stacker's slices bake, which hold nothing.
   */
  readonly armed: boolean;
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

const FRAMES_PER_LOOK = STACK_BAKED_HEADINGS.length * STACK_POSES.length;
const ATLAS_WIDTH = STACK_FRAME_WIDTH * FRAMES_PER_LOOK;

/**
 * The longest side of an atlas page, pixels (#5142): what a GPU whose
 * `MAX_TEXTURE_SIZE` is 4096 can upload. A row that would take a page
 * past it goes on a new page.
 */
export const ATLAS_MAX_SIDE = 4096;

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
export interface AtlasSurface<Context extends BakeContext = BakeContext> {
  /** The texture it is, which a frame on it draws from (#5142). */
  readonly key: string;
  readonly context: Context;
  /** Name the region of the canvas a frame is. */
  addFrame(name: string, x: number, y: number, width: number, height: number): void;
  /** Upload what the canvas now holds. */
  refresh(): void;
  /**
   * Upload only this rectangle of the canvas (#4271): rows drawn into
   * space a surface already had, so the rest of it is on the GPU as is.
   */
  refreshRect(x: number, y: number, width: number, height: number): void;
  destroy(): void;
}

/**
 * What the figure atlas draws with: a figure's vector paths, and the
 * frames a bake worker drew (#5071), copied from its image. Its canvas
 * is what a page grown anew copies across (#5088).
 */
export type AtlasContext = VectorContext &
  Pick<CanvasRenderingContext2D, "drawImage"> & { readonly canvas: CanvasImageSource };

/** A surface `width` × `height` pixels, empty. */
export type SurfaceFactory<Context extends BakeContext = BakeContext> = (
  width: number,
  height: number,
) => AtlasSurface<Context>;

const css = (colour: number): string => `#${colour.toString(16).padStart(6, "0")}`;

/**
 * A look's name: a body's colours, its emblem (#4308), professions,
 * physique and whether it bakes its weapon in (#4919), or a creature's
 * look, which is all a bake depends on.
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
  const armed = look.armed ? "+armed" : "";
  return `${css(look.body)}${worn}+${look.primary ?? ""}+${look.secondary ?? ""}+${height}+${build}${armed}`;
}

/**
 * A frame of the atlas, whether it draws mirrored (#4060), its size and
 * where the centre of the feet is in it, pixels, and the radius its
 * figure was baked at, world units: a body of another radius scales it.
 */
export interface StackFrame {
  /** The texture of the atlas page the frame is on (#5142). */
  readonly texture: string;
  readonly name: string;
  readonly flipped: boolean;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
  /**
   * Where the far end of the weapon a look drawn by its character
   * definition holds is (#4920), px from the feet, unflipped; `undefined`
   * for a figure whose weapon is drawn apart from it.
   */
  readonly tip?: Point;
}

/**
 * A frame of a look's cape layer (#4312): where in it, pixels, the cape
 * hangs from, unflipped, which it turns and stretches about.
 */
export interface CapeFrame extends StackFrame {
  readonly anchorX: number;
  readonly anchorY: number;
}

/**
 * The frame a look's figure is in, at a heading bucket and pose, or lying
 * (#4286), or its cape in a cape state (#4312).
 */
export function stackFrameName(
  key: string,
  bucket: number,
  pose: StackPose | AttackPose | CreaturePose | CapeState | "lying",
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
    // A see-through slice's outline is as faint as it is (#4428), so a
    // ghost's mist does not show the dark rings of the slices under it.
    context.globalAlpha = layer.alpha;
    trace(context, x, y, layer.points);
    context.stroke();
  }
  fillLayers(context, x, y, layers);
}

/** The name of a body look's lying row (#4286), beside its standing row's `key`. */
function lyingKey(key: string): string {
  return `${key}:lying`;
}

/** How tall the figure stands over its feet, world units, at radius `r`. */
export function stackRise(r: number): number {
  return STACK_HEIGHT * r;
}

/** Where a row's first frame sits: the atlas page it is on (#5142), and where on it, pixels. */
interface RowPlace extends Point {
  readonly page: number;
}

/**
 * One look's row of the atlas: its frames, all one size, `perLine` of
 * them a line, the rest on lines under it.
 */
export interface StackRow {
  readonly key: string;
  /**
   * A short row (#4286): a body's lying one, or a character cape's emblem
   * headings (#5088), so several share a line of the canvas.
   */
  readonly short: boolean;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
  readonly perLine: number;
  /**
   * Where each of a cape row's frames hangs from, relative to the feet
   * (#4312); in a character definition's body row, where its weapon's
   * far end is (#4920).
   */
  readonly anchors?: ReadonlyMap<string, Point>;
  readonly frames: readonly {
    readonly name: string;
    readonly bake: (context: AtlasContext, x: number, y: number) => void;
  }[];
}

/** `row`'s frame `name`, with its weapon's far end where the row has one (#4920). */
function framed(row: StackRow, texture: string, name: string, flipped: boolean): StackFrame {
  const tip = row.anchors?.get(name);
  return {
    texture,
    name,
    flipped,
    width: row.width,
    height: row.height,
    feetX: row.feetX,
    feetY: row.feetY,
    radius: row.radius,
    ...(tip === undefined ? {} : { tip }),
  };
}

/** How much of the atlas `row` covers, pixels: its lines of frames. */
function rowSpan(row: StackRow): { readonly width: number; readonly height: number } {
  return {
    width: row.width * Math.min(row.frames.length, row.perLine),
    height: row.height * Math.ceil(row.frames.length / row.perLine),
  };
}

/** Where `row`'s frame `i` sits on its page, its row at `place`. */
function frameAt(row: StackRow, place: Point, i: number): Point {
  return {
    x: place.x + (i % row.perLine) * row.width,
    y: place.y + Math.floor(i / row.perLine) * row.height,
  };
}

/** The name of a caped body look's cape row (#4312), beside its standing row's `key`. */
function capeKey(key: string): string {
  return `${key}:cape`;
}

/**
 * The name of a character definition's cape emblem row (#5088): its
 * `STACK_EMBLEM_HEADINGS`, beside its standing row's `key`.
 */
function capeEmblemKey(key: string): string {
  return `${key}:cape-emblem`;
}

/** Whether `look`'s cape draws a row of its own for its emblem headings (#5088). */
function hasCapeEmblemRow(look: BodyStackLook, definition: CharacterDefinition): boolean {
  return hasCapeRow(look, definition) && wearsEmblem(look.cape);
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
    short: false,
    width: Math.ceil(feetX + Math.max(...points.map((p) => p.x)) + pad),
    height: Math.ceil(feetY + Math.max(...points.map((p) => p.y)) + pad),
    feetX,
    feetY,
    radius,
    perLine: frames.length,
    frames: frames.map(({ name, layers }) => ({
      name,
      bake: (context: VectorContext, x: number, y: number) => {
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
  readonly at: ReadonlyMap<string, Point>;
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
    const at = new Map<string, Point>();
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

/** Px per character unit (#4918): a unit is a body radius, baked as the stacker bakes one. */
const CHARACTER_PX = STACK_BAKE_RADIUS * STACK_BAKE_SCALE;

/**
 * How many of a definition's `width`-wide frames a line of the atlas
 * holds (#4918): no wider than an average body's row, so a wider frame
 * wraps onto a second line instead of passing a GPU's texture limit.
 */
function perLineOf(width: number, frames: number): number {
  return Math.max(1, Math.min(frames, Math.floor(ATLAS_WIDTH / width)));
}

/**
 * A body look drawn by its character definition (#4918): its baked
 * headings by its poses and, armed, a swing's two (#4920), in the frame its definition declares, without its cape, each frame
 * with where its weapon's far end is. Unarmed (#4919), it swings nothing
 * of its own: its held item does.
 */
function characterBodyRow(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow {
  const tones = characterTones(definition, look.body, accentOf(look.secondary)?.tone);
  const poses = look.armed ? [...STACK_POSES, ...ATTACK_POSES] : STACK_POSES;
  const anchors = new Map<string, Point>();
  for (const pose of poses) {
    for (const bucket of STACK_BAKED_HEADINGS) {
      const tip = characterWeaponTip(definition, bucket, pose, CHARACTER_PX);
      if (tip !== undefined) {
        anchors.set(stackFrameName(key, bucket, pose), tip);
      }
    }
  }
  const frames: StackRow["frames"] = poses.flatMap((pose) =>
    STACK_BAKED_HEADINGS.map((bucket) => ({
      name: stackFrameName(key, bucket, pose),
      bake: (context: VectorContext, x: number, y: number) => {
        bakeCharacterBody(context, x, y, CHARACTER_PX, definition, bucket, pose, tones);
      },
    })),
  );
  return {
    key,
    anchors,
    short: false,
    ...definition.bounds,
    radius: STACK_BAKE_RADIUS,
    perLine: perLineOf(definition.bounds.width, frames.length),
    frames,
  };
}

/** A body look drawn by its character definition lying on its back (#4918), one frame per baked heading. */
function characterLyingRow(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow {
  const tones = characterTones(definition, look.body, accentOf(look.secondary)?.tone);
  const { height } = look.physique;
  const frame = characterLyingFrame(definition, STACK_BAKED_HEADINGS, height, CHARACTER_PX);
  return {
    key: lyingKey(key),
    short: true,
    ...frame,
    radius: STACK_BAKE_RADIUS,
    perLine: STACK_BAKED_HEADINGS.length,
    frames: STACK_BAKED_HEADINGS.map((bucket) => ({
      name: stackFrameName(key, bucket, "lying"),
      bake: (context: VectorContext, x: number, y: number) => {
        bakeCharacterLying(context, x, y, frame, CHARACTER_PX, height, definition, bucket, tones);
      },
    })),
  };
}

/**
 * A body look drawn by its character definition's cape rows (#4918): its
 * cape in each cape state at each baked heading, in the box round the
 * cape alone (#5088), hung from where its cape's top is. Worn or not: the
 * cape is part of the costume. A worn cape's main colour tints it and its
 * trim runs along the hem; its emblem is on its back facing away, with
 * `STACK_EMBLEM_HEADINGS` baked too, as `capeRow` does, so no mirror
 * reverses it (#5121). Those go on a short row of their own (#5088), beside
 * the lying rows, rather than half a line under the rest.
 */
function characterCapeRows(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow[] {
  const tones = characterTones(
    definition,
    look.cape?.main ?? look.body,
    accentOf(look.secondary)?.tone,
    look.cape?.trim,
  );
  const emblem = capeEmblem(look.cape, look.emblemFrame);
  const row = (rowKey: string, buckets: readonly number[], short: boolean): StackRow => {
    const anchors = new Map<string, Point>();
    for (const bucket of buckets) {
      const anchor = characterCapeAnchor(definition, bucket, CHARACTER_PX);
      for (const state of CAPE_STATES) {
        anchors.set(stackFrameName(capeKey(key), bucket, state), anchor);
      }
    }
    const frame = characterCapeFrame(definition, buckets, CHARACTER_PX);
    const frames = CAPE_STATES.flatMap((state) =>
      buckets.map((bucket) => ({
        name: stackFrameName(capeKey(key), bucket, state),
        bake: (context: VectorContext, x: number, y: number) => {
          bakeCharacterCape(
            context,
            x,
            y,
            frame,
            CHARACTER_PX,
            definition,
            bucket,
            state,
            tones,
            emblem,
          );
        },
      })),
    );
    return {
      key: rowKey,
      anchors,
      short,
      ...frame,
      radius: STACK_BAKE_RADIUS,
      perLine: perLineOf(frame.width, frames.length),
      frames,
    };
  };
  const rows = [row(capeKey(key), STACK_BAKED_HEADINGS, false)];
  return emblem === undefined
    ? rows
    : [...rows, row(capeEmblemKey(key), STACK_EMBLEM_HEADINGS, true)];
}

/** Whether `look` has a cape row: it wears a cape, or its definition's costume has one. */
function hasCapeRow(look: BodyStackLook, definition: CharacterDefinition): boolean {
  return hangsCharacterCape(definition, look.cape !== undefined);
}

/**
 * The rows `look` bakes into: a body's standing row, its lying one
 * (#4286) and, caped, its cape rows (#4312, #5088), all drawn by its
 * character definition out of `definitions` (#4918, #5183), a
 * creature's row, or none for a creature still drawn as a disc.
 */
function stackRows(key: string, look: StackLook, definitions: CharacterDefinitions): StackRow[] {
  if (look.kind === "creature") {
    const row = creatureRowOf(look.look);
    return row === undefined ? [] : [row];
  }
  const definition = lookDefinition(look, definitions);
  const rows = [characterBodyRow(key, look, definition), characterLyingRow(key, look, definition)];
  return hasCapeRow(look, definition) ? [...rows, ...characterCapeRows(key, look, definition)] : rows;
}

/**
 * The definition `look` bakes through out of `definitions`, the
 * Warrior's for a body with no primary (#5183), without its weapon when
 * it is not armed (#4919).
 */
export function lookDefinition(
  look: BodyStackLook,
  definitions: CharacterDefinitions,
): CharacterDefinition {
  const definition = bodyDefinition(definitions, look.primary);
  return look.armed ? definition : unarmedCharacter(definition);
}

/**
 * One of a character look's rows drawn whole by a bake worker (#5071):
 * the row's layout, its frames' names in order, and `image`, its frames
 * laid out from the image's corner as `frameAt` lays them.
 */
export interface PaintedRow<Image> extends Omit<StackRow, "frames"> {
  readonly names: readonly string[];
  readonly image: Image;
}

/** Where a row's frames are laid out from on its own image. */
const ROW_ORIGIN: Point = { x: 0, y: 0 };

/**
 * `look`'s rows, drawn by its definition out of `definitions` (#5071):
 * each on an image `paint` makes as big as the row is on the atlas, and
 * draws on with `draw`. What a bake worker posts.
 */
export function paintCharacterRows<Image>(
  look: BodyStackLook,
  definitions: CharacterDefinitions,
  paint: (width: number, height: number, draw: (context: AtlasContext) => void) => Image,
): PaintedRow<Image>[] {
  return stackRows(stackLookKey(look), look, definitions).map((row) => {
    const { width, height } = rowSpan(row);
    const image = paint(width, height, (context) => {
      row.frames.forEach((frame, i) => {
        const { x, y } = frameAt(row, ROW_ORIGIN, i);
        frame.bake(context, x + row.feetX, y + row.feetY);
      });
    });
    const { frames, ...layout } = row;
    return { ...layout, names: frames.map((frame) => frame.name), image };
  });
}

/** A painted row (#5071) as the atlas's own: each frame copied from its image. */
function blitRow(painted: PaintedRow<ImageBitmap>): StackRow {
  const { names, image, ...layout } = painted;
  const row: StackRow = {
    ...layout,
    frames: names.map((name, i) => ({
      name,
      bake: (context: AtlasContext, x: number, y: number) => {
        const from = frameAt(row, ROW_ORIGIN, i);
        const { width, height, feetX, feetY } = layout;
        context.drawImage(
          image,
          from.x,
          from.y,
          width,
          height,
          x - feetX,
          y - feetY,
          width,
          height,
        );
      },
    })),
  };
  return row;
}

/** The names of the rows `look` bakes into, its `key` first. */
function rowKeys(key: string, look: StackLook, definitions: CharacterDefinitions): string[] {
  if (look.kind === "creature") {
    return [key];
  }
  const definition = lookDefinition(look, definitions);
  if (!hasCapeRow(look, definition)) {
    return [key, lyingKey(key)];
  }
  return hasCapeEmblemRow(look, definition)
    ? [key, lyingKey(key), capeKey(key), capeEmblemKey(key)]
    : [key, lyingKey(key), capeKey(key)];
}

/**
 * The longest one task of `bakeInSteps` draws frames for (#4289), ms: it
 * always draws one, so only a frame slower than this on its own runs over.
 */
export const STACK_BAKE_STEP_MS = 4;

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

/**
 * One page of the atlas (#5142): a surface at most `ATLAS_MAX_SIDE` a
 * side, and how tall and wide it was made.
 */
interface AtlasPage {
  surface: AtlasSurface<AtlasContext>;
  capacity: number;
  width: number;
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
  private readonly create: SurfaceFactory<AtlasContext>;
  private readonly definitions: CharacterDefinitions;
  private readonly baker: CharacterBaker;
  private readonly schedule: (bake: () => void) => void;
  private readonly now: () => number;
  /** Every look the atlas holds, in its row order, and each by its key. */
  private readonly rows: StackRow[] = [];
  private readonly baked = new Map<string, StackRow>();
  private readonly pending = new Set<string>();
  /**
   * Where each row's first frame sits, the page body rows are going on
   * (#5142), and how far down it they reach.
   */
  private readonly places = new Map<string, RowPlace>();
  private page = 0;
  private bodiesBottom = 0;
  /** The line short rows are being put side by side on (#4286), and how far along it they reach. */
  private shortLine: { x: number; readonly y: number; readonly height: number } | undefined;
  /** The rows `bakeInSteps` is drawing, in order, and who waits for them. */
  private readonly steps = new Map<string, RowStep>();
  private stepping = false;
  /** The looks waiting for the creature rows to be laid out, while they are. */
  private laying: StackLook[] | undefined;
  private waiting: (() => void)[] = [];
  /**
   * The character looks the bake workers draw (#5071), by key, each held
   * from the baker until `destroy`: one ask a look, its rows kept for a
   * new surface.
   */
  private readonly painting = new Map<string, Promise<LookBake>>();
  /** Looks a worker failed to draw: their error is out, and nothing asks again. */
  private readonly failed = new Set<string>();
  /** Main-thread ms spent baking and drawing since the atlas was made (#5071). */
  private busy = 0;
  /** Bumped by `destroy`, so a step queued before it draws nothing. */
  private generation = 0;
  /** The atlas's pages (#5142), and how many of the rows are on them. */
  private readonly pages: AtlasPage[] = [];
  private filled = 0;
  private bakes = 0;

  /**
   * `schedule` runs a late look's bake off the frame path, as a
   * `setTimeout` does in a match; `now` is the clock `bakeInSteps`
   * keeps each task under `STACK_BAKE_STEP_MS` by.
   */
  /**
   * `definitions` (#4918): the professions whose bodies bake through the
   * new pipeline: a match's, or a test's or the bench's own. `baker`
   * (#5071) draws those bodies in workers, through the registry's
   * definitions, so `definitions` is some of the registry's.
   */
  public constructor(
    create: SurfaceFactory<AtlasContext>,
    schedule: (bake: () => void) => void,
    now: () => number,
    definitions: CharacterDefinitions = CHARACTER_DEFINITIONS,
    baker: CharacterBaker = sessionBaker(),
  ) {
    this.create = create;
    this.schedule = schedule;
    this.now = now;
    this.definitions = definitions;
    this.baker = baker;
  }

  /** Whether `look` is drawn by the bake workers (#5071): every body is, by its character definition. */
  private painted(look: StackLook): look is BodyStackLook {
    return look.kind === "body";
  }

  /** Main-thread ms spent baking and drawing since the atlas was made (#5071): what the bench reads. */
  public get busyMs(): number {
    return this.busy;
  }

  /** How many figures have been baked: one per look, per frame, per (re)build. */
  public get bakedFigures(): number {
    return this.bakes;
  }

  /** Whether a look is still waiting to be baked, or its rows to be drawn (#4923). */
  public get baking(): boolean {
    return this.pending.size > 0 || this.steps.size > 0 || this.laying !== undefined;
  }

  /**
   * The roster's looks, baked at once: what match start calls. The looks
   * the stacker's slices draw go on now, in one upload; the looks a
   * character definition draws, drawn by the bake workers (#5071), go on
   * together when they come, their frames only copied (#5088). Resolves
   * once they are on, and rejects when a worker fails a look, after
   * putting the others on.
   */
  public bake(looks: Iterable<StackLook>): Promise<void> {
    const wanted = [...looks];
    const painted = wanted.filter(
      (look): look is BodyStackLook => this.painted(look) && !this.baked.has(stackLookKey(look)),
    );
    if (painted.length === 0) {
      this.put(wanted, new Map());
      return Promise.resolve();
    }
    // The slices' looks go on now. Held for the workers, they drew all
    // at once with them, late, a second's frame mid-play (#5088).
    this.put(
      wanted.filter((look) => !this.painted(look)),
      new Map(),
    );
    const generation = this.generation;
    return this.paintAll(painted).then(({ bakes, errors }) => {
      if (generation === this.generation) {
        this.put(painted, bakes);
      }
      if (errors.length > 0) {
        throw errors[0];
      }
    });
  }

  /**
   * Put `looks`' rows on the surface and draw them, one upload: a look a
   * character definition draws from its rows in `bakes`, and none without.
   */
  private put(looks: readonly StackLook[], bakes: ReadonlyMap<string, LookBake>): void {
    const start = this.now();
    let added = false;
    for (const look of looks) {
      const key = stackLookKey(look);
      // A look mid-steps finishes every row of it still being drawn.
      const steps = rowKeys(key, look, this.definitions).flatMap(
        (name) => this.steps.get(name) ?? [],
      );
      for (const step of steps) {
        this.finishStep(step);
      }
      if (steps.length > 0 || this.baked.has(key) || this.places.has(key)) {
        continue;
      }
      const rows = this.painted(look)
        ? (bakes.get(key)?.rows.map(blitRow) ?? [])
        : stackRows(key, look, this.definitions);
      if (rows.length > 0) {
        this.pending.delete(key);
        for (const row of rows) {
          this.add(row);
        }
        added = true;
      }
    }
    if (added) {
      this.build();
    }
    this.busy += this.now() - start;
  }

  /** `looks`' rows from the bake workers (#5071), by key, and why any failed. */
  private paintAll(
    looks: readonly BodyStackLook[],
  ): Promise<{ readonly bakes: Map<string, LookBake>; readonly errors: unknown[] }> {
    return Promise.allSettled(looks.map((look) => this.paint(look))).then((outcomes) => {
      const bakes = new Map<string, LookBake>();
      const errors: unknown[] = [];
      for (const outcome of outcomes) {
        if (outcome.status === "fulfilled") {
          bakes.set(outcome.value.key, outcome.value);
        } else {
          errors.push(outcome.reason);
        }
      }
      return { bakes, errors };
    });
  }

  /**
   * `look`'s rows, drawn by a bake worker (#5071): asked for once, and
   * held until `destroy`. A look that fails is not held, and not asked
   * for again by a frame.
   */
  private paint(look: BodyStackLook): Promise<LookBake> {
    const key = stackLookKey(look);
    this.pending.add(key);
    const painting = this.painting.get(key);
    if (painting !== undefined) {
      return painting;
    }
    const generation = this.generation;
    const asked = this.baker.bake(key, look);
    // Failed, it holds nothing to let go of: the baker kept none of it.
    void asked.catch(() => {
      if (generation === this.generation) {
        this.failed.add(key);
        this.painting.delete(key);
        this.pending.delete(key);
      }
    });
    this.painting.set(key, asked);
    return asked;
  }

  /**
   * The looks not baked yet, drawn a few frames a task (#4289), each task
   * under `STACK_BAKE_STEP_MS`, so the thread stays free for what is on
   * screen: what the menu fight bakes, where nothing is at stake yet. Each
   * row takes its place on the surface first, so nothing moves mid-steps,
   * and shows as a disc until its last frame is drawn. Resolves once
   * every row is. The looks a character definition draws are drawn by
   * the bake workers (#5071) while the creature shelves are laid out,
   * and go on first, together: their frames are only copied.
   */
  public bakeInSteps(looks: Iterable<StackLook>): Promise<void> {
    const wanted = [...looks];
    const painted = wanted.filter(
      (look): look is BodyStackLook => this.painted(look) && !this.baked.has(stackLookKey(look)),
    );
    const sliced = wanted.filter((look) => !this.painted(look));
    if (painted.length === 0) {
      return this.inSteps(sliced);
    }
    const painting = this.paintAll(painted);
    const generation = this.generation;
    return this.inSteps([])
      .then(() => painting)
      .then(({ bakes, errors }) => {
        if (generation !== this.generation) {
          return undefined;
        }
        this.put(painted, bakes);
        return this.inSteps(sliced).then(() => {
          if (errors.length > 0) {
            throw errors[0];
          }
        });
      });
  }

  /** `bakeInSteps` of looks the stacker's slices draw, the creature shelves laid out first. */
  private inSteps(looks: readonly StackLook[]): Promise<void> {
    const done = new Promise<void>((resolve) => {
      this.waiting.push(resolve);
    });
    if (this.laying === undefined && creatureRows.size === CREATURE_LOOKS.length) {
      this.stepRows(looks);
      return done;
    }
    // Every row's place depends on the creature shelves, so they are laid
    // out first, a few rows a task; the looks wait as pending meanwhile.
    for (const look of looks) {
      const key = stackLookKey(look);
      if (!this.baked.has(key) && !this.steps.has(key)) {
        this.pending.add(key);
      }
    }
    if (this.laying !== undefined) {
      this.laying.push(...looks);
      return done;
    }
    this.laying = [...looks];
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
      for (const row of stackRows(key, look, this.definitions)) {
        this.pending.add(key);
        this.add(row);
        this.steps.set(row.key, { row, next: 0 });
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
      const at = (name: string, flipped: boolean): StackFrame =>
        framed(row, this.textureOf(row), name, flipped);
      if (look.kind === "creature") {
        const stack = creatureStack(look.look);
        return stack === undefined
          ? undefined
          : at(
              stackFrameName(key, creatureBucket(stack, bucket), creaturePose(stack, pose)),
              false,
            );
      }
      const baked = bakedFrame(bucket, pose);
      return at(stackFrameName(key, baked.bucket, baked.pose), baked.flipped);
    }
    this.bakeLater([look]);
    return undefined;
  }

  /**
   * The frame `look` draws at heading `bucket` in a swing's `pose`
   * (#4920), mirrored as `frame`'s, or `undefined` for a look whose
   * weapon is drawn apart from its body, or while it is not baked yet:
   * then its bake is scheduled, once.
   */
  public attackFrame(look: StackLook, bucket: number, pose: AttackPose): StackFrame | undefined {
    if (look.kind !== "body" || !look.armed) {
      return undefined;
    }
    const key = stackLookKey(look);
    const row = this.baked.get(key);
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const baked = bakedAttack(bucket, pose);
    return framed(
      row,
      this.textureOf(row),
      stackFrameName(key, baked.bucket, baked.pose),
      baked.flipped,
    );
  }

  /**
   * The frame `look`'s figure lies on its back in at heading `bucket`
   * (#4286), mirrored as a standing figure's is, or `undefined` while its
   * lying row is not baked yet: then its bake is scheduled, once. Its
   * `feetX`, `feetY` are the figure's middle, `LYING_PIVOT` stations
   * behind its feet.
   */
  public lyingFrame(look: BodyStackLook, bucket: number): StackFrame | undefined {
    const key = stackLookKey(look);
    const row = this.baked.get(lyingKey(key));
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const baked = bakedFrame(bucket, "stand");
    return {
      texture: this.textureOf(row),
      name: stackFrameName(key, baked.bucket, "lying"),
      flipped: baked.flipped,
      width: row.width,
      height: row.height,
      feetX: row.feetX,
      feetY: row.feetY,
      radius: row.radius,
    };
  }

  /**
   * The frame `look`'s cape draws at heading `bucket` in `state` (#4312),
   * mirrored as its figure is (`bakedCape`), or `undefined` for a body
   * wearing none or while its cape row is not baked yet: then its bake is
   * scheduled, once.
   */
  public capeFrame(look: BodyStackLook, bucket: number, state: CapeState): CapeFrame | undefined {
    const definition = lookDefinition(look, this.definitions);
    if (!hasCapeRow(look, definition)) {
      return undefined;
    }
    const key = stackLookKey(look);
    const baked = bakedCape(bucket, state, wearsEmblem(look.cape));
    const ownRow =
      hasCapeEmblemRow(look, definition) && STACK_EMBLEM_HEADINGS.includes(baked.bucket);
    const row = this.baked.get(ownRow ? capeEmblemKey(key) : capeKey(key));
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const name = stackFrameName(capeKey(key), baked.bucket, baked.state);
    const anchor = row.anchors?.get(name) ?? { x: 0, y: 0 };
    return {
      texture: this.textureOf(row),
      name,
      flipped: baked.flipped,
      width: row.width,
      height: row.height,
      feetX: row.feetX,
      feetY: row.feetY,
      radius: row.radius,
      anchorX: row.feetX + anchor.x,
      anchorY: row.feetY + anchor.y,
    };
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
        this.failed.has(key) ||
        (look.kind === "creature" && creatureStack(look.look) === undefined)
      ) {
        continue;
      }
      this.pending.add(key);
      this.schedule(() => {
        if (this.pending.has(key)) {
          void this.bake([look]);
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
    for (const page of this.pages) {
      page.surface.destroy();
    }
    this.pages.length = 0;
    this.rows.length = 0;
    this.baked.clear();
    this.pending.clear();
    this.places.clear();
    this.page = 0;
    this.bodiesBottom = 0;
    this.shortLine = undefined;
    this.steps.clear();
    this.stepping = false;
    this.laying = undefined;
    this.generation += 1;
    this.settle();
    // The baker closes what its workers drew, now or when it comes.
    for (const key of this.painting.keys()) {
      this.baker.release(key);
    }
    this.painting.clear();
    this.failed.clear();
    this.filled = 0;
  }

  /** The texture of the page `row` is on (#5142): a baked row's page has its surface. */
  private textureOf(row: StackRow): string {
    const place = this.places.get(row.key);
    return place === undefined ? "" : (this.pages[place.page]?.surface.key ?? "");
  }

  /** The surface of the page `row` is on, if that page is made yet. */
  private surfaceOf(row: StackRow): AtlasSurface<AtlasContext> | undefined {
    const place = this.places.get(row.key);
    return place === undefined ? undefined : this.pages[place.page]?.surface;
  }

  /**
   * Append `row`, at its place: every creature row has its place kept on
   * the shelves at the top of the first page (#4172), which a body row
   * never takes, so a summon's late row bakes alone, never every body's
   * again mid-fight. Body rows stack down a page under them, short rows
   * side by side on lines of their own (#4286), as wide as an average
   * body's row. A row that would take its page past `ATLAS_MAX_SIDE`
   * starts the next page (#5142), whole: a row never splits.
   */
  private add(row: StackRow): void {
    const shelves = creatureShelves();
    this.rows.push(row);
    const shelf = shelves.at.get(row.key);
    if (shelf !== undefined) {
      this.places.set(row.key, { page: 0, ...shelf });
      return;
    }
    const span = rowSpan(row);
    if (span.width > ATLAS_MAX_SIDE || span.height > ATLAS_MAX_SIDE) {
      throw new Error(
        `[stack-atlas] ${row.key}'s row is ${String(span.width)} × ${String(span.height)} px, more than a page's ${String(ATLAS_MAX_SIDE)} a side`,
      );
    }
    const line = this.shortLine;
    if (
      row.short &&
      line !== undefined &&
      line.x + span.width <= ATLAS_WIDTH &&
      span.height <= line.height
    ) {
      this.places.set(row.key, { page: this.page, x: line.x, y: line.y });
      line.x += span.width;
      return;
    }
    const top = (): number => (this.page === 0 ? shelves.height : 0) + this.bodiesBottom;
    if (top() + span.height > ATLAS_MAX_SIDE) {
      this.page += 1;
      this.bodiesBottom = 0;
      this.shortLine = undefined;
    }
    const y = top();
    if (row.short) {
      this.shortLine = { x: span.width, y, height: span.height };
    }
    this.places.set(row.key, { page: this.page, x: 0, y });
    this.bodiesBottom += span.height;
  }

  /**
   * Make room for every row, the ones mid-steps too, without drawing
   * those: a page gets a new surface when its rows no longer fit it, a
   * heavy body's wider row too (#4176), or `fresh`. A page grows by
   * doubling, never past `ATLAS_MAX_SIDE` (#5142), and copies what it
   * held across (#5088). Returns the pages made anew, which lack every
   * row, and the pages grown, which upload whole; the others lack only
   * the rows from `filled` on.
   */
  private room(fresh: boolean): {
    readonly made: ReadonlySet<number>;
    readonly grown: ReadonlySet<number>;
  } {
    const shelves = creatureShelves();
    const extents = Array.from({ length: this.page + 1 }, (_, page) =>
      page === 0 ? { height: shelves.height, across: shelves.width } : { height: 0, across: 0 },
    );
    for (const row of this.rows) {
      const place = this.places.get(row.key);
      const extent = place === undefined ? undefined : extents[place.page];
      if (place !== undefined && extent !== undefined) {
        const span = rowSpan(row);
        extent.height = Math.max(extent.height, place.y + span.height);
        extent.across = Math.max(extent.across, place.x + span.width);
      }
    }
    const made = new Set<number>();
    const grown = new Set<number>();
    extents.forEach(({ height, across }, index) => {
      const page = this.pages[index];
      if (page !== undefined && !fresh && height <= page.capacity && across <= page.width) {
        return;
      }
      const capacity = Math.min(ATLAS_MAX_SIDE, Math.max(height, (page?.capacity ?? 0) * 2));
      const width = Math.max(across, page?.width ?? 0);
      const surface = this.create(width, capacity);
      this.pages[index] = { surface, capacity, width };
      if (page === undefined || fresh) {
        page?.surface.destroy();
        made.add(index);
        return;
      }
      // Drawn again, every row on it held a page's growth up by a second
      // (#5088): its pixels are copied, and only its frames named again.
      surface.context.drawImage(page.surface.context.canvas, 0, 0);
      page.surface.destroy();
      for (const row of this.rows) {
        if (this.places.get(row.key)?.page === index && this.baked.has(row.key)) {
          this.addFrames(row);
        }
      }
      grown.add(index);
    });
    return { made, grown };
  }

  /**
   * Room for rows `bakeInSteps` just added. A page made anew draws again,
   * at once, every row on it already baked, and the steps start over
   * every row on it still being drawn.
   */
  private lay(): void {
    const { made, grown } = this.room(false);
    for (const index of grown) {
      this.pages[index]?.surface.refresh();
    }
    for (const index of made) {
      const surface = this.pages[index]?.surface;
      if (surface === undefined) {
        continue;
      }
      const on = (row: StackRow): boolean => this.places.get(row.key)?.page === index;
      for (const row of this.rows.filter((row) => on(row) && this.baked.has(row.key))) {
        this.draw(row, 0, row.frames.length);
        this.addFrames(row);
      }
      for (const step of this.steps.values()) {
        if (on(step.row)) {
          step.next = 0;
        }
      }
      surface.refresh();
    }
    this.filled = this.rows.length;
  }

  /**
   * Bake the rows not on the pages yet, and every row of a page made anew
   * when they no longer fit it, or of all of them when `fresh`: one
   * upload a page. A row being drawn in steps that this draws is
   * finished, and its steps end. A page made anew uploads whole; rows
   * added to one upload only the rectangle they cover (#4271), not the
   * whole page again: a look's lying row put beside others higher up
   * (#4286) is a rectangle of its own. A page this draws nothing on
   * uploads nothing (#5142).
   */
  private build(fresh = false): void {
    const { made, grown } = this.room(fresh);
    const drawn = new Map<number, Drawn[]>();
    this.rows.forEach((row, i) => {
      const page = this.places.get(row.key)?.page;
      if (page === undefined) {
        return;
      }
      const anew = made.has(page);
      if (!anew && (i < this.filled || this.steps.has(row.key))) {
        return;
      }
      const rects = drawn.get(page) ?? [];
      drawn.set(page, rects);
      const last = rects.at(-1);
      const covered = this.draw(row, 0, row.frames.length);
      if (covered !== undefined) {
        // Rows that meet upload as one rectangle; one apart, as its own.
        if (last !== undefined && covered.top <= last.bottom && covered.bottom >= last.top) {
          rects[rects.length - 1] = cover(
            last,
            covered.left,
            covered.top,
            covered.right - covered.left,
            covered.bottom - covered.top,
          );
        } else {
          rects.push(covered);
        }
      }
      this.finish(row);
    });
    this.filled = this.rows.length;
    this.pages.forEach(({ surface }, page) => {
      if (made.has(page) || grown.has(page)) {
        surface.refresh();
        return;
      }
      for (const rect of drawn.get(page) ?? []) {
        surface.refreshRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top);
      }
    });
  }

  /** Draw `row`'s frames `from` up to `to` at its place on its page, and what that covers. */
  private draw(row: StackRow, from: number, to: number): Drawn | undefined {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    if (place === undefined || surface === undefined || from >= to) {
      return undefined;
    }
    let covered: Drawn | undefined;
    for (let i = from; i < to; i += 1) {
      const { x, y } = frameAt(row, place, i);
      const frame = row.frames[i];
      surface.context.clearRect(x, y, row.width, row.height);
      frame?.bake(surface.context, x + row.feetX, y + row.feetY);
      this.bakes += 1;
      covered = cover(covered, x, y, row.width, row.height);
    }
    return covered;
  }

  private addFrames(row: StackRow): void {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    if (place === undefined || surface === undefined) {
      return;
    }
    row.frames.forEach((frame, i) => {
      const { x, y } = frameAt(row, place, i);
      surface.addFrame(frame.name, x, y, row.width, row.height);
    });
  }

  /** `row` is drawn whole: it shows from now, and any steps of it end. */
  private finish(row: StackRow): void {
    this.addFrames(row);
    this.baked.set(row.key, row);
    this.pending.delete(row.key);
    if (this.steps.delete(row.key) && this.steps.size === 0) {
      this.settle();
    }
  }

  /** Draw what is left of `step`'s row at once, as `bake` of a look mid-steps does. */
  private finishStep(step: RowStep): void {
    if (this.surfaceOf(step.row) === undefined) {
      return;
    }
    this.draw(step.row, step.next, step.row.frames.length);
    this.finishUploaded(step.row);
  }

  /**
   * A row drawn in steps is drawn whole: it shows from now, and its
   * rectangle of its page uploads. Once a row, not once a task: every
   * upload regenerates the whole page's mipmaps, and a row shows only
   * once whole anyway.
   */
  private finishUploaded(row: StackRow): void {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    this.finish(row);
    if (place !== undefined && surface !== undefined) {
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
    if (this.pages.length === 0) {
      return;
    }
    const start = this.now();
    do {
      const step = this.steps.values().next().value;
      if (step === undefined) {
        break;
      }
      this.draw(step.row, step.next, step.next + 1);
      step.next += 1;
      if (step.next >= step.row.frames.length) {
        this.finishUploaded(step.row);
      }
    } while (this.steps.size > 0 && this.now() - start < STACK_BAKE_STEP_MS);
    this.busy += this.now() - start;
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
}/** A baked frame's width, pixels: an atlas line is a look's frames of it. */
const STACK_FRAME_WIDTH = 44;

const FRAMES_PER_LOOK = STACK_BAKED_HEADINGS.length * STACK_POSES.length;
const ATLAS_WIDTH = STACK_FRAME_WIDTH * FRAMES_PER_LOOK;

/**
 * The longest side of an atlas page, pixels (#5142): what a GPU whose
 * `MAX_TEXTURE_SIZE` is 4096 can upload. A row that would take a page
 * past it goes on a new page.
 */
export const ATLAS_MAX_SIDE = 4096;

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
export interface AtlasSurface<Context extends BakeContext = BakeContext> {
  /** The texture it is, which a frame on it draws from (#5142). */
  readonly key: string;
  readonly context: Context;
  /** Name the region of the canvas a frame is. */
  addFrame(name: string, x: number, y: number, width: number, height: number): void;
  /** Upload what the canvas now holds. */
  refresh(): void;
  /**
   * Upload only this rectangle of the canvas (#4271): rows drawn into
   * space a surface already had, so the rest of it is on the GPU as is.
   */
  refreshRect(x: number, y: number, width: number, height: number): void;
  destroy(): void;
}

/**
 * What the figure atlas draws with: a figure's vector paths, and the
 * frames a bake worker drew (#5071), copied from its image. Its canvas
 * is what a page grown anew copies across (#5088).
 */
export type AtlasContext = VectorContext &
  Pick<CanvasRenderingContext2D, "drawImage"> & { readonly canvas: CanvasImageSource };

/** A surface `width` × `height` pixels, empty. */
export type SurfaceFactory<Context extends BakeContext = BakeContext> = (
  width: number,
  height: number,
) => AtlasSurface<Context>;

const css = (colour: number): string => `#${colour.toString(16).padStart(6, "0")}`;

/**
 * A look's name: a body's colours, its emblem (#4308), professions,
 * physique and whether it bakes its weapon in (#4919), or a creature's
 * look, which is all a bake depends on.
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
  const armed = look.armed ? "+armed" : "";
  return `${css(look.body)}${worn}+${look.primary ?? ""}+${look.secondary ?? ""}+${height}+${build}${armed}`;
}

/**
 * A frame of the atlas, whether it draws mirrored (#4060), its size and
 * where the centre of the feet is in it, pixels, and the radius its
 * figure was baked at, world units: a body of another radius scales it.
 */
export interface StackFrame {
  /** The texture of the atlas page the frame is on (#5142). */
  readonly texture: string;
  readonly name: string;
  readonly flipped: boolean;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
  /**
   * Where the far end of the weapon a look drawn by its character
   * definition holds is (#4920), px from the feet, unflipped; `undefined`
   * for a figure whose weapon is drawn apart from it.
   */
  readonly tip?: Point;
}

/**
 * A frame of a look's cape layer (#4312): where in it, pixels, the cape
 * hangs from, unflipped, which it turns and stretches about.
 */
export interface CapeFrame extends StackFrame {
  readonly anchorX: number;
  readonly anchorY: number;
}

/**
 * The frame a look's figure is in, at a heading bucket and pose, or lying
 * (#4286), or its cape in a cape state (#4312).
 */
export function stackFrameName(
  key: string,
  bucket: number,
  pose: StackPose | AttackPose | CreaturePose | CapeState | "lying",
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
    // A see-through slice's outline is as faint as it is (#4428), so a
    // ghost's mist does not show the dark rings of the slices under it.
    context.globalAlpha = layer.alpha;
    trace(context, x, y, layer.points);
    context.stroke();
  }
  fillLayers(context, x, y, layers);
}

/** The name of a body look's lying row (#4286), beside its standing row's `key`. */
function lyingKey(key: string): string {
  return `${key}:lying`;
}

/** How tall the figure stands over its feet, world units, at radius `r`. */
export function stackRise(r: number): number {
  return STACK_HEIGHT * r;
}

/** Where a row's first frame sits: the atlas page it is on (#5142), and where on it, pixels. */
interface RowPlace extends Point {
  readonly page: number;
}

/**
 * One look's row of the atlas: its frames, all one size, `perLine` of
 * them a line, the rest on lines under it.
 */
export interface StackRow {
  readonly key: string;
  /**
   * A short row (#4286): a body's lying one, or a character cape's emblem
   * headings (#5088), so several share a line of the canvas.
   */
  readonly short: boolean;
  readonly width: number;
  readonly height: number;
  readonly feetX: number;
  readonly feetY: number;
  readonly radius: number;
  readonly perLine: number;
  /**
   * Where each of a cape row's frames hangs from, relative to the feet
   * (#4312); in a character definition's body row, where its weapon's
   * far end is (#4920).
   */
  readonly anchors?: ReadonlyMap<string, Point>;
  readonly frames: readonly {
    readonly name: string;
    readonly bake: (context: AtlasContext, x: number, y: number) => void;
  }[];
}

/** `row`'s frame `name`, with its weapon's far end where the row has one (#4920). */
function framed(row: StackRow, texture: string, name: string, flipped: boolean): StackFrame {
  const tip = row.anchors?.get(name);
  return {
    texture,
    name,
    flipped,
    width: row.width,
    height: row.height,
    feetX: row.feetX,
    feetY: row.feetY,
    radius: row.radius,
    ...(tip === undefined ? {} : { tip }),
  };
}

/** How much of the atlas `row` covers, pixels: its lines of frames. */
function rowSpan(row: StackRow): { readonly width: number; readonly height: number } {
  return {
    width: row.width * Math.min(row.frames.length, row.perLine),
    height: row.height * Math.ceil(row.frames.length / row.perLine),
  };
}

/** Where `row`'s frame `i` sits on its page, its row at `place`. */
function frameAt(row: StackRow, place: Point, i: number): Point {
  return {
    x: place.x + (i % row.perLine) * row.width,
    y: place.y + Math.floor(i / row.perLine) * row.height,
  };
}

/** The name of a caped body look's cape row (#4312), beside its standing row's `key`. */
function capeKey(key: string): string {
  return `${key}:cape`;
}

/**
 * The name of a character definition's cape emblem row (#5088): its
 * `STACK_EMBLEM_HEADINGS`, beside its standing row's `key`.
 */
function capeEmblemKey(key: string): string {
  return `${key}:cape-emblem`;
}

/** Whether `look`'s cape draws a row of its own for its emblem headings (#5088). */
function hasCapeEmblemRow(look: BodyStackLook, definition: CharacterDefinition): boolean {
  return hasCapeRow(look, definition) && wearsEmblem(look.cape);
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
    short: false,
    width: Math.ceil(feetX + Math.max(...points.map((p) => p.x)) + pad),
    height: Math.ceil(feetY + Math.max(...points.map((p) => p.y)) + pad),
    feetX,
    feetY,
    radius,
    perLine: frames.length,
    frames: frames.map(({ name, layers }) => ({
      name,
      bake: (context: VectorContext, x: number, y: number) => {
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
  readonly at: ReadonlyMap<string, Point>;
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
    const at = new Map<string, Point>();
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

/** Px per character unit (#4918): a unit is a body radius, baked as the stacker bakes one. */
const CHARACTER_PX = STACK_BAKE_RADIUS * STACK_BAKE_SCALE;

/**
 * How many of a definition's `width`-wide frames a line of the atlas
 * holds (#4918): no wider than an average body's row, so a wider frame
 * wraps onto a second line instead of passing a GPU's texture limit.
 */
function perLineOf(width: number, frames: number): number {
  return Math.max(1, Math.min(frames, Math.floor(ATLAS_WIDTH / width)));
}

/**
 * A body look drawn by its character definition (#4918): its baked
 * headings by its poses and, armed, a swing's two (#4920), in the frame its definition declares, without its cape, each frame
 * with where its weapon's far end is. Unarmed (#4919), it swings nothing
 * of its own: its held item does.
 */
function characterBodyRow(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow {
  const tones = characterTones(definition, look.body, accentOf(look.secondary)?.tone);
  const poses = look.armed ? [...STACK_POSES, ...ATTACK_POSES] : STACK_POSES;
  const anchors = new Map<string, Point>();
  for (const pose of poses) {
    for (const bucket of STACK_BAKED_HEADINGS) {
      const tip = characterWeaponTip(definition, bucket, pose, CHARACTER_PX);
      if (tip !== undefined) {
        anchors.set(stackFrameName(key, bucket, pose), tip);
      }
    }
  }
  const frames: StackRow["frames"] = poses.flatMap((pose) =>
    STACK_BAKED_HEADINGS.map((bucket) => ({
      name: stackFrameName(key, bucket, pose),
      bake: (context: VectorContext, x: number, y: number) => {
        bakeCharacterBody(context, x, y, CHARACTER_PX, definition, bucket, pose, tones);
      },
    })),
  );
  return {
    key,
    anchors,
    short: false,
    ...definition.bounds,
    radius: STACK_BAKE_RADIUS,
    perLine: perLineOf(definition.bounds.width, frames.length),
    frames,
  };
}

/** A body look drawn by its character definition lying on its back (#4918), one frame per baked heading. */
function characterLyingRow(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow {
  const tones = characterTones(definition, look.body, accentOf(look.secondary)?.tone);
  const { height } = look.physique;
  const frame = characterLyingFrame(definition, STACK_BAKED_HEADINGS, height, CHARACTER_PX);
  return {
    key: lyingKey(key),
    short: true,
    ...frame,
    radius: STACK_BAKE_RADIUS,
    perLine: STACK_BAKED_HEADINGS.length,
    frames: STACK_BAKED_HEADINGS.map((bucket) => ({
      name: stackFrameName(key, bucket, "lying"),
      bake: (context: VectorContext, x: number, y: number) => {
        bakeCharacterLying(context, x, y, frame, CHARACTER_PX, height, definition, bucket, tones);
      },
    })),
  };
}

/**
 * A body look drawn by its character definition's cape rows (#4918): its
 * cape in each cape state at each baked heading, in the box round the
 * cape alone (#5088), hung from where its cape's top is. Worn or not: the
 * cape is part of the costume. A worn cape's main colour tints it and its
 * trim runs along the hem; its emblem is on its back facing away, with
 * `STACK_EMBLEM_HEADINGS` baked too, as `capeRow` does, so no mirror
 * reverses it (#5121). Those go on a short row of their own (#5088), beside
 * the lying rows, rather than half a line under the rest.
 */
function characterCapeRows(
  key: string,
  look: BodyStackLook,
  definition: CharacterDefinition,
): StackRow[] {
  const tones = characterTones(
    definition,
    look.cape?.main ?? look.body,
    accentOf(look.secondary)?.tone,
    look.cape?.trim,
  );
  const emblem = capeEmblem(look.cape, look.emblemFrame);
  const row = (rowKey: string, buckets: readonly number[], short: boolean): StackRow => {
    const anchors = new Map<string, Point>();
    for (const bucket of buckets) {
      const anchor = characterCapeAnchor(definition, bucket, CHARACTER_PX);
      for (const state of CAPE_STATES) {
        anchors.set(stackFrameName(capeKey(key), bucket, state), anchor);
      }
    }
    const frame = characterCapeFrame(definition, buckets, CHARACTER_PX);
    const frames = CAPE_STATES.flatMap((state) =>
      buckets.map((bucket) => ({
        name: stackFrameName(capeKey(key), bucket, state),
        bake: (context: VectorContext, x: number, y: number) => {
          bakeCharacterCape(
            context,
            x,
            y,
            frame,
            CHARACTER_PX,
            definition,
            bucket,
            state,
            tones,
            emblem,
          );
        },
      })),
    );
    return {
      key: rowKey,
      anchors,
      short,
      ...frame,
      radius: STACK_BAKE_RADIUS,
      perLine: perLineOf(frame.width, frames.length),
      frames,
    };
  };
  const rows = [row(capeKey(key), STACK_BAKED_HEADINGS, false)];
  return emblem === undefined
    ? rows
    : [...rows, row(capeEmblemKey(key), STACK_EMBLEM_HEADINGS, true)];
}

/** Whether `look` has a cape row: it wears a cape, or its definition's costume has one. */
function hasCapeRow(look: BodyStackLook, definition: CharacterDefinition): boolean {
  return hangsCharacterCape(definition, look.cape !== undefined);
}

/**
 * The rows `look` bakes into: a body's standing row, its lying one
 * (#4286) and, caped, its cape rows (#4312, #5088), all drawn by its
 * character definition out of `definitions` (#4918, #5183), a
 * creature's row, or none for a creature still drawn as a disc.
 */
function stackRows(key: string, look: StackLook, definitions: CharacterDefinitions): StackRow[] {
  if (look.kind === "creature") {
    const row = creatureRowOf(look.look);
    return row === undefined ? [] : [row];
  }
  const definition = lookDefinition(look, definitions);
  const rows = [characterBodyRow(key, look, definition), characterLyingRow(key, look, definition)];
  return hasCapeRow(look, definition) ? [...rows, ...characterCapeRows(key, look, definition)] : rows;
}

/**
 * The definition `look` bakes through out of `definitions`, the
 * Warrior's for a body with no primary (#5183), without its weapon when
 * it is not armed (#4919).
 */
export function lookDefinition(
  look: BodyStackLook,
  definitions: CharacterDefinitions,
): CharacterDefinition {
  const definition = bodyDefinition(definitions, look.primary);
  return look.armed ? definition : unarmedCharacter(definition);
}

/**
 * One of a character look's rows drawn whole by a bake worker (#5071):
 * the row's layout, its frames' names in order, and `image`, its frames
 * laid out from the image's corner as `frameAt` lays them.
 */
export interface PaintedRow<Image> extends Omit<StackRow, "frames"> {
  readonly names: readonly string[];
  readonly image: Image;
}

/** Where a row's frames are laid out from on its own image. */
const ROW_ORIGIN: Point = { x: 0, y: 0 };

/**
 * `look`'s rows, drawn by its definition out of `definitions` (#5071):
 * each on an image `paint` makes as big as the row is on the atlas, and
 * draws on with `draw`. What a bake worker posts.
 */
export function paintCharacterRows<Image>(
  look: BodyStackLook,
  definitions: CharacterDefinitions,
  paint: (width: number, height: number, draw: (context: AtlasContext) => void) => Image,
): PaintedRow<Image>[] {
  return stackRows(stackLookKey(look), look, definitions).map((row) => {
    const { width, height } = rowSpan(row);
    const image = paint(width, height, (context) => {
      row.frames.forEach((frame, i) => {
        const { x, y } = frameAt(row, ROW_ORIGIN, i);
        frame.bake(context, x + row.feetX, y + row.feetY);
      });
    });
    const { frames, ...layout } = row;
    return { ...layout, names: frames.map((frame) => frame.name), image };
  });
}

/** A painted row (#5071) as the atlas's own: each frame copied from its image. */
function blitRow(painted: PaintedRow<ImageBitmap>): StackRow {
  const { names, image, ...layout } = painted;
  const row: StackRow = {
    ...layout,
    frames: names.map((name, i) => ({
      name,
      bake: (context: AtlasContext, x: number, y: number) => {
        const from = frameAt(row, ROW_ORIGIN, i);
        const { width, height, feetX, feetY } = layout;
        context.drawImage(
          image,
          from.x,
          from.y,
          width,
          height,
          x - feetX,
          y - feetY,
          width,
          height,
        );
      },
    })),
  };
  return row;
}

/** The names of the rows `look` bakes into, its `key` first. */
function rowKeys(key: string, look: StackLook, definitions: CharacterDefinitions): string[] {
  if (look.kind === "creature") {
    return [key];
  }
  const definition = lookDefinition(look, definitions);
  if (!hasCapeRow(look, definition)) {
    return [key, lyingKey(key)];
  }
  return hasCapeEmblemRow(look, definition)
    ? [key, lyingKey(key), capeKey(key), capeEmblemKey(key)]
    : [key, lyingKey(key), capeKey(key)];
}

/**
 * The longest one task of `bakeInSteps` draws frames for (#4289), ms: it
 * always draws one, so only a frame slower than this on its own runs over.
 */
export const STACK_BAKE_STEP_MS = 4;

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

/**
 * One page of the atlas (#5142): a surface at most `ATLAS_MAX_SIDE` a
 * side, and how tall and wide it was made.
 */
interface AtlasPage {
  surface: AtlasSurface<AtlasContext>;
  capacity: number;
  width: number;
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
  private readonly create: SurfaceFactory<AtlasContext>;
  private readonly definitions: CharacterDefinitions;
  private readonly baker: CharacterBaker;
  private readonly schedule: (bake: () => void) => void;
  private readonly now: () => number;
  /** Every look the atlas holds, in its row order, and each by its key. */
  private readonly rows: StackRow[] = [];
  private readonly baked = new Map<string, StackRow>();
  private readonly pending = new Set<string>();
  /**
   * Where each row's first frame sits, the page body rows are going on
   * (#5142), and how far down it they reach.
   */
  private readonly places = new Map<string, RowPlace>();
  private page = 0;
  private bodiesBottom = 0;
  /** The line short rows are being put side by side on (#4286), and how far along it they reach. */
  private shortLine: { x: number; readonly y: number; readonly height: number } | undefined;
  /** The rows `bakeInSteps` is drawing, in order, and who waits for them. */
  private readonly steps = new Map<string, RowStep>();
  private stepping = false;
  /** The looks waiting for the creature rows to be laid out, while they are. */
  private laying: StackLook[] | undefined;
  private waiting: (() => void)[] = [];
  /**
   * The character looks the bake workers draw (#5071), by key, each held
   * from the baker until `destroy`: one ask a look, its rows kept for a
   * new surface.
   */
  private readonly painting = new Map<string, Promise<LookBake>>();
  /** Looks a worker failed to draw: their error is out, and nothing asks again. */
  private readonly failed = new Set<string>();
  /** Main-thread ms spent baking and drawing since the atlas was made (#5071). */
  private busy = 0;
  /** Bumped by `destroy`, so a step queued before it draws nothing. */
  private generation = 0;
  /** The atlas's pages (#5142), and how many of the rows are on them. */
  private readonly pages: AtlasPage[] = [];
  private filled = 0;
  private bakes = 0;

  /**
   * `schedule` runs a late look's bake off the frame path, as a
   * `setTimeout` does in a match; `now` is the clock `bakeInSteps`
   * keeps each task under `STACK_BAKE_STEP_MS` by.
   */
  /**
   * `definitions` (#4918): the professions whose bodies bake through the
   * new pipeline: a match's, or a test's or the bench's own. `baker`
   * (#5071) draws those bodies in workers, through the registry's
   * definitions, so `definitions` is some of the registry's.
   */
  public constructor(
    create: SurfaceFactory<AtlasContext>,
    schedule: (bake: () => void) => void,
    now: () => number,
    definitions: CharacterDefinitions = CHARACTER_DEFINITIONS,
    baker: CharacterBaker = sessionBaker(),
  ) {
    this.create = create;
    this.schedule = schedule;
    this.now = now;
    this.definitions = definitions;
    this.baker = baker;
  }

  /** Whether `look` is drawn by the bake workers (#5071): every body is, by its character definition. */
  private painted(look: StackLook): look is BodyStackLook {
    return look.kind === "body";
  }

  /** Main-thread ms spent baking and drawing since the atlas was made (#5071): what the bench reads. */
  public get busyMs(): number {
    return this.busy;
  }

  /** How many figures have been baked: one per look, per frame, per (re)build. */
  public get bakedFigures(): number {
    return this.bakes;
  }

  /** Whether a look is still waiting to be baked, or its rows to be drawn (#4923). */
  public get baking(): boolean {
    return this.pending.size > 0 || this.steps.size > 0 || this.laying !== undefined;
  }

  /**
   * The roster's looks, baked at once: what match start calls. The looks
   * the stacker's slices draw go on now, in one upload; the looks a
   * character definition draws, drawn by the bake workers (#5071), go on
   * together when they come, their frames only copied (#5088). Resolves
   * once they are on, and rejects when a worker fails a look, after
   * putting the others on.
   */
  public bake(looks: Iterable<StackLook>): Promise<void> {
    const wanted = [...looks];
    const painted = wanted.filter(
      (look): look is BodyStackLook => this.painted(look) && !this.baked.has(stackLookKey(look)),
    );
    if (painted.length === 0) {
      this.put(wanted, new Map());
      return Promise.resolve();
    }
    // The slices' looks go on now. Held for the workers, they drew all
    // at once with them, late, a second's frame mid-play (#5088).
    this.put(
      wanted.filter((look) => !this.painted(look)),
      new Map(),
    );
    const generation = this.generation;
    return this.paintAll(painted).then(({ bakes, errors }) => {
      if (generation === this.generation) {
        this.put(painted, bakes);
      }
      if (errors.length > 0) {
        throw errors[0];
      }
    });
  }

  /**
   * Put `looks`' rows on the surface and draw them, one upload: a look a
   * character definition draws from its rows in `bakes`, and none without.
   */
  private put(looks: readonly StackLook[], bakes: ReadonlyMap<string, LookBake>): void {
    const start = this.now();
    let added = false;
    for (const look of looks) {
      const key = stackLookKey(look);
      // A look mid-steps finishes every row of it still being drawn.
      const steps = rowKeys(key, look, this.definitions).flatMap(
        (name) => this.steps.get(name) ?? [],
      );
      for (const step of steps) {
        this.finishStep(step);
      }
      if (steps.length > 0 || this.baked.has(key) || this.places.has(key)) {
        continue;
      }
      const rows = this.painted(look)
        ? (bakes.get(key)?.rows.map(blitRow) ?? [])
        : stackRows(key, look, this.definitions);
      if (rows.length > 0) {
        this.pending.delete(key);
        for (const row of rows) {
          this.add(row);
        }
        added = true;
      }
    }
    if (added) {
      this.build();
    }
    this.busy += this.now() - start;
  }

  /** `looks`' rows from the bake workers (#5071), by key, and why any failed. */
  private paintAll(
    looks: readonly BodyStackLook[],
  ): Promise<{ readonly bakes: Map<string, LookBake>; readonly errors: unknown[] }> {
    return Promise.allSettled(looks.map((look) => this.paint(look))).then((outcomes) => {
      const bakes = new Map<string, LookBake>();
      const errors: unknown[] = [];
      for (const outcome of outcomes) {
        if (outcome.status === "fulfilled") {
          bakes.set(outcome.value.key, outcome.value);
        } else {
          errors.push(outcome.reason);
        }
      }
      return { bakes, errors };
    });
  }

  /**
   * `look`'s rows, drawn by a bake worker (#5071): asked for once, and
   * held until `destroy`. A look that fails is not held, and not asked
   * for again by a frame.
   */
  private paint(look: BodyStackLook): Promise<LookBake> {
    const key = stackLookKey(look);
    this.pending.add(key);
    const painting = this.painting.get(key);
    if (painting !== undefined) {
      return painting;
    }
    const generation = this.generation;
    const asked = this.baker.bake(key, look);
    // Failed, it holds nothing to let go of: the baker kept none of it.
    void asked.catch(() => {
      if (generation === this.generation) {
        this.failed.add(key);
        this.painting.delete(key);
        this.pending.delete(key);
      }
    });
    this.painting.set(key, asked);
    return asked;
  }

  /**
   * The looks not baked yet, drawn a few frames a task (#4289), each task
   * under `STACK_BAKE_STEP_MS`, so the thread stays free for what is on
   * screen: what the menu fight bakes, where nothing is at stake yet. Each
   * row takes its place on the surface first, so nothing moves mid-steps,
   * and shows as a disc until its last frame is drawn. Resolves once
   * every row is. The looks a character definition draws are drawn by
   * the bake workers (#5071) while the creature shelves are laid out,
   * and go on first, together: their frames are only copied.
   */
  public bakeInSteps(looks: Iterable<StackLook>): Promise<void> {
    const wanted = [...looks];
    const painted = wanted.filter(
      (look): look is BodyStackLook => this.painted(look) && !this.baked.has(stackLookKey(look)),
    );
    const sliced = wanted.filter((look) => !this.painted(look));
    if (painted.length === 0) {
      return this.inSteps(sliced);
    }
    const painting = this.paintAll(painted);
    const generation = this.generation;
    return this.inSteps([])
      .then(() => painting)
      .then(({ bakes, errors }) => {
        if (generation !== this.generation) {
          return undefined;
        }
        this.put(painted, bakes);
        return this.inSteps(sliced).then(() => {
          if (errors.length > 0) {
            throw errors[0];
          }
        });
      });
  }

  /** `bakeInSteps` of looks the stacker's slices draw, the creature shelves laid out first. */
  private inSteps(looks: readonly StackLook[]): Promise<void> {
    const done = new Promise<void>((resolve) => {
      this.waiting.push(resolve);
    });
    if (this.laying === undefined && creatureRows.size === CREATURE_LOOKS.length) {
      this.stepRows(looks);
      return done;
    }
    // Every row's place depends on the creature shelves, so they are laid
    // out first, a few rows a task; the looks wait as pending meanwhile.
    for (const look of looks) {
      const key = stackLookKey(look);
      if (!this.baked.has(key) && !this.steps.has(key)) {
        this.pending.add(key);
      }
    }
    if (this.laying !== undefined) {
      this.laying.push(...looks);
      return done;
    }
    this.laying = [...looks];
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
      for (const row of stackRows(key, look, this.definitions)) {
        this.pending.add(key);
        this.add(row);
        this.steps.set(row.key, { row, next: 0 });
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
      const at = (name: string, flipped: boolean): StackFrame =>
        framed(row, this.textureOf(row), name, flipped);
      if (look.kind === "creature") {
        const stack = creatureStack(look.look);
        return stack === undefined
          ? undefined
          : at(
              stackFrameName(key, creatureBucket(stack, bucket), creaturePose(stack, pose)),
              false,
            );
      }
      const baked = bakedFrame(bucket, pose);
      return at(stackFrameName(key, baked.bucket, baked.pose), baked.flipped);
    }
    this.bakeLater([look]);
    return undefined;
  }

  /**
   * The frame `look` draws at heading `bucket` in a swing's `pose`
   * (#4920), mirrored as `frame`'s, or `undefined` for a look whose
   * weapon is drawn apart from its body, or while it is not baked yet:
   * then its bake is scheduled, once.
   */
  public attackFrame(look: StackLook, bucket: number, pose: AttackPose): StackFrame | undefined {
    if (look.kind !== "body" || !look.armed) {
      return undefined;
    }
    const key = stackLookKey(look);
    const row = this.baked.get(key);
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const baked = bakedAttack(bucket, pose);
    return framed(
      row,
      this.textureOf(row),
      stackFrameName(key, baked.bucket, baked.pose),
      baked.flipped,
    );
  }

  /**
   * The frame `look`'s figure lies on its back in at heading `bucket`
   * (#4286), mirrored as a standing figure's is, or `undefined` while its
   * lying row is not baked yet: then its bake is scheduled, once. Its
   * `feetX`, `feetY` are the figure's middle, `LYING_PIVOT` stations
   * behind its feet.
   */
  public lyingFrame(look: BodyStackLook, bucket: number): StackFrame | undefined {
    const key = stackLookKey(look);
    const row = this.baked.get(lyingKey(key));
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const baked = bakedFrame(bucket, "stand");
    return {
      texture: this.textureOf(row),
      name: stackFrameName(key, baked.bucket, "lying"),
      flipped: baked.flipped,
      width: row.width,
      height: row.height,
      feetX: row.feetX,
      feetY: row.feetY,
      radius: row.radius,
    };
  }

  /**
   * The frame `look`'s cape draws at heading `bucket` in `state` (#4312),
   * mirrored as its figure is (`bakedCape`), or `undefined` for a body
   * wearing none or while its cape row is not baked yet: then its bake is
   * scheduled, once.
   */
  public capeFrame(look: BodyStackLook, bucket: number, state: CapeState): CapeFrame | undefined {
    const definition = lookDefinition(look, this.definitions);
    if (!hasCapeRow(look, definition)) {
      return undefined;
    }
    const key = stackLookKey(look);
    const baked = bakedCape(bucket, state, wearsEmblem(look.cape));
    const ownRow =
      hasCapeEmblemRow(look, definition) && STACK_EMBLEM_HEADINGS.includes(baked.bucket);
    const row = this.baked.get(ownRow ? capeEmblemKey(key) : capeKey(key));
    if (row === undefined) {
      this.bakeLater([look]);
      return undefined;
    }
    const name = stackFrameName(capeKey(key), baked.bucket, baked.state);
    const anchor = row.anchors?.get(name) ?? { x: 0, y: 0 };
    return {
      texture: this.textureOf(row),
      name,
      flipped: baked.flipped,
      width: row.width,
      height: row.height,
      feetX: row.feetX,
      feetY: row.feetY,
      radius: row.radius,
      anchorX: row.feetX + anchor.x,
      anchorY: row.feetY + anchor.y,
    };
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
        this.failed.has(key) ||
        (look.kind === "creature" && creatureStack(look.look) === undefined)
      ) {
        continue;
      }
      this.pending.add(key);
      this.schedule(() => {
        if (this.pending.has(key)) {
          void this.bake([look]);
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
    for (const page of this.pages) {
      page.surface.destroy();
    }
    this.pages.length = 0;
    this.rows.length = 0;
    this.baked.clear();
    this.pending.clear();
    this.places.clear();
    this.page = 0;
    this.bodiesBottom = 0;
    this.shortLine = undefined;
    this.steps.clear();
    this.stepping = false;
    this.laying = undefined;
    this.generation += 1;
    this.settle();
    // The baker closes what its workers drew, now or when it comes.
    for (const key of this.painting.keys()) {
      this.baker.release(key);
    }
    this.painting.clear();
    this.failed.clear();
    this.filled = 0;
  }

  /** The texture of the page `row` is on (#5142): a baked row's page has its surface. */
  private textureOf(row: StackRow): string {
    const place = this.places.get(row.key);
    return place === undefined ? "" : (this.pages[place.page]?.surface.key ?? "");
  }

  /** The surface of the page `row` is on, if that page is made yet. */
  private surfaceOf(row: StackRow): AtlasSurface<AtlasContext> | undefined {
    const place = this.places.get(row.key);
    return place === undefined ? undefined : this.pages[place.page]?.surface;
  }

  /**
   * Append `row`, at its place: every creature row has its place kept on
   * the shelves at the top of the first page (#4172), which a body row
   * never takes, so a summon's late row bakes alone, never every body's
   * again mid-fight. Body rows stack down a page under them, short rows
   * side by side on lines of their own (#4286), as wide as an average
   * body's row. A row that would take its page past `ATLAS_MAX_SIDE`
   * starts the next page (#5142), whole: a row never splits.
   */
  private add(row: StackRow): void {
    const shelves = creatureShelves();
    this.rows.push(row);
    const shelf = shelves.at.get(row.key);
    if (shelf !== undefined) {
      this.places.set(row.key, { page: 0, ...shelf });
      return;
    }
    const span = rowSpan(row);
    if (span.width > ATLAS_MAX_SIDE || span.height > ATLAS_MAX_SIDE) {
      throw new Error(
        `[stack-atlas] ${row.key}'s row is ${String(span.width)} × ${String(span.height)} px, more than a page's ${String(ATLAS_MAX_SIDE)} a side`,
      );
    }
    const line = this.shortLine;
    if (
      row.short &&
      line !== undefined &&
      line.x + span.width <= ATLAS_WIDTH &&
      span.height <= line.height
    ) {
      this.places.set(row.key, { page: this.page, x: line.x, y: line.y });
      line.x += span.width;
      return;
    }
    const top = (): number => (this.page === 0 ? shelves.height : 0) + this.bodiesBottom;
    if (top() + span.height > ATLAS_MAX_SIDE) {
      this.page += 1;
      this.bodiesBottom = 0;
      this.shortLine = undefined;
    }
    const y = top();
    if (row.short) {
      this.shortLine = { x: span.width, y, height: span.height };
    }
    this.places.set(row.key, { page: this.page, x: 0, y });
    this.bodiesBottom += span.height;
  }

  /**
   * Make room for every row, the ones mid-steps too, without drawing
   * those: a page gets a new surface when its rows no longer fit it, a
   * heavy body's wider row too (#4176), or `fresh`. A page grows by
   * doubling, never past `ATLAS_MAX_SIDE` (#5142), and copies what it
   * held across (#5088). Returns the pages made anew, which lack every
   * row, and the pages grown, which upload whole; the others lack only
   * the rows from `filled` on.
   */
  private room(fresh: boolean): {
    readonly made: ReadonlySet<number>;
    readonly grown: ReadonlySet<number>;
  } {
    const shelves = creatureShelves();
    const extents = Array.from({ length: this.page + 1 }, (_, page) =>
      page === 0 ? { height: shelves.height, across: shelves.width } : { height: 0, across: 0 },
    );
    for (const row of this.rows) {
      const place = this.places.get(row.key);
      const extent = place === undefined ? undefined : extents[place.page];
      if (place !== undefined && extent !== undefined) {
        const span = rowSpan(row);
        extent.height = Math.max(extent.height, place.y + span.height);
        extent.across = Math.max(extent.across, place.x + span.width);
      }
    }
    const made = new Set<number>();
    const grown = new Set<number>();
    extents.forEach(({ height, across }, index) => {
      const page = this.pages[index];
      if (page !== undefined && !fresh && height <= page.capacity && across <= page.width) {
        return;
      }
      const capacity = Math.min(ATLAS_MAX_SIDE, Math.max(height, (page?.capacity ?? 0) * 2));
      const width = Math.max(across, page?.width ?? 0);
      const surface = this.create(width, capacity);
      this.pages[index] = { surface, capacity, width };
      if (page === undefined || fresh) {
        page?.surface.destroy();
        made.add(index);
        return;
      }
      // Drawn again, every row on it held a page's growth up by a second
      // (#5088): its pixels are copied, and only its frames named again.
      surface.context.drawImage(page.surface.context.canvas, 0, 0);
      page.surface.destroy();
      for (const row of this.rows) {
        if (this.places.get(row.key)?.page === index && this.baked.has(row.key)) {
          this.addFrames(row);
        }
      }
      grown.add(index);
    });
    return { made, grown };
  }

  /**
   * Room for rows `bakeInSteps` just added. A page made anew draws again,
   * at once, every row on it already baked, and the steps start over
   * every row on it still being drawn.
   */
  private lay(): void {
    const { made, grown } = this.room(false);
    for (const index of grown) {
      this.pages[index]?.surface.refresh();
    }
    for (const index of made) {
      const surface = this.pages[index]?.surface;
      if (surface === undefined) {
        continue;
      }
      const on = (row: StackRow): boolean => this.places.get(row.key)?.page === index;
      for (const row of this.rows.filter((row) => on(row) && this.baked.has(row.key))) {
        this.draw(row, 0, row.frames.length);
        this.addFrames(row);
      }
      for (const step of this.steps.values()) {
        if (on(step.row)) {
          step.next = 0;
        }
      }
      surface.refresh();
    }
    this.filled = this.rows.length;
  }

  /**
   * Bake the rows not on the pages yet, and every row of a page made anew
   * when they no longer fit it, or of all of them when `fresh`: one
   * upload a page. A row being drawn in steps that this draws is
   * finished, and its steps end. A page made anew uploads whole; rows
   * added to one upload only the rectangle they cover (#4271), not the
   * whole page again: a look's lying row put beside others higher up
   * (#4286) is a rectangle of its own. A page this draws nothing on
   * uploads nothing (#5142).
   */
  private build(fresh = false): void {
    const { made, grown } = this.room(fresh);
    const drawn = new Map<number, Drawn[]>();
    this.rows.forEach((row, i) => {
      const page = this.places.get(row.key)?.page;
      if (page === undefined) {
        return;
      }
      const anew = made.has(page);
      if (!anew && (i < this.filled || this.steps.has(row.key))) {
        return;
      }
      const rects = drawn.get(page) ?? [];
      drawn.set(page, rects);
      const last = rects.at(-1);
      const covered = this.draw(row, 0, row.frames.length);
      if (covered !== undefined) {
        // Rows that meet upload as one rectangle; one apart, as its own.
        if (last !== undefined && covered.top <= last.bottom && covered.bottom >= last.top) {
          rects[rects.length - 1] = cover(
            last,
            covered.left,
            covered.top,
            covered.right - covered.left,
            covered.bottom - covered.top,
          );
        } else {
          rects.push(covered);
        }
      }
      this.finish(row);
    });
    this.filled = this.rows.length;
    this.pages.forEach(({ surface }, page) => {
      if (made.has(page) || grown.has(page)) {
        surface.refresh();
        return;
      }
      for (const rect of drawn.get(page) ?? []) {
        surface.refreshRect(rect.left, rect.top, rect.right - rect.left, rect.bottom - rect.top);
      }
    });
  }

  /** Draw `row`'s frames `from` up to `to` at its place on its page, and what that covers. */
  private draw(row: StackRow, from: number, to: number): Drawn | undefined {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    if (place === undefined || surface === undefined || from >= to) {
      return undefined;
    }
    let covered: Drawn | undefined;
    for (let i = from; i < to; i += 1) {
      const { x, y } = frameAt(row, place, i);
      const frame = row.frames[i];
      surface.context.clearRect(x, y, row.width, row.height);
      frame?.bake(surface.context, x + row.feetX, y + row.feetY);
      this.bakes += 1;
      covered = cover(covered, x, y, row.width, row.height);
    }
    return covered;
  }

  private addFrames(row: StackRow): void {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    if (place === undefined || surface === undefined) {
      return;
    }
    row.frames.forEach((frame, i) => {
      const { x, y } = frameAt(row, place, i);
      surface.addFrame(frame.name, x, y, row.width, row.height);
    });
  }

  /** `row` is drawn whole: it shows from now, and any steps of it end. */
  private finish(row: StackRow): void {
    this.addFrames(row);
    this.baked.set(row.key, row);
    this.pending.delete(row.key);
    if (this.steps.delete(row.key) && this.steps.size === 0) {
      this.settle();
    }
  }

  /** Draw what is left of `step`'s row at once, as `bake` of a look mid-steps does. */
  private finishStep(step: RowStep): void {
    if (this.surfaceOf(step.row) === undefined) {
      return;
    }
    this.draw(step.row, step.next, step.row.frames.length);
    this.finishUploaded(step.row);
  }

  /**
   * A row drawn in steps is drawn whole: it shows from now, and its
   * rectangle of its page uploads. Once a row, not once a task: every
   * upload regenerates the whole page's mipmaps, and a row shows only
   * once whole anyway.
   */
  private finishUploaded(row: StackRow): void {
    const place = this.places.get(row.key);
    const surface = this.surfaceOf(row);
    this.finish(row);
    if (place !== undefined && surface !== undefined) {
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
    if (this.pages.length === 0) {
      return;
    }
    const start = this.now();
    do {
      const step = this.steps.values().next().value;
      if (step === undefined) {
        break;
      }
      this.draw(step.row, step.next, step.next + 1);
      step.next += 1;
      if (step.next >= step.row.frames.length) {
        this.finishUploaded(step.row);
      }
    } while (this.steps.size > 0 && this.now() - start < STACK_BAKE_STEP_MS);
    this.busy += this.now() - start;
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
