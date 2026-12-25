import type Phaser from "phaser";

import { renderOrder, type RenderItem } from "../render-order.js";
import { boxesMeet, evenOddStrips, pathRings, polygonPath, type Box } from "../vector/path.js";
import {
  detailAt,
  draws,
  fill,
  paintBoxFrom,
  placed,
  type DetailLevel,
  type Placed,
} from "../vector/display-list.js";
import { MotionLayer } from "./animation/motion-layer.js";
import {
  CELL,
  CELL_REACH,
  CELL_PASSES,
  GROUND_FLOOR,
  type CellArt,
  type Composition,
  type Plane,
} from "./composition/compose.js";

/** A tile's side, world units. */
export const TILE = 256;
/**
 * The scales a tile bakes at, px per world unit: the smallest that is at
 * least the camera's, so a tile is never magnified. Each gives a whole
 * number of px per tile.
 */
export const BAKE_SCALES = [0.75, 0.875, 1, 1.25, 1.5, 1.75, 2] as const;
/** Px a tile overlaps its east and south neighbours, so no seam shows between them. */
const OVERLAP_PX = 2;
/** How long a frame may spend baking, ms, by default: the rest waits for the next frame. */
export const BAKE_BUDGET_MS = 12;
/**
 * How long at least a frame may spend while the player sees the map before
 * its first view is baked, ms (#5945): a visible hole is worth more of a
 * frame than a bake no one waits for.
 */
export const HOLE_BUDGET_MS = 48;
/**
 * The part of a frame's budget a stale tile's rebake may spend: one shown
 * already, at another scale or level, can wait where a hole cannot, so a
 * walk past wheel notches is not baking every frame (#5157).
 */
export const STALE_SHARE = 1 / 3;
/**
 * Bytes of tiles kept baked beyond those in view, the least recently seen
 * dropped first: three screens of a 1280 × 720 view. A budget of bytes, not
 * of tiles, as a tile baked zoomed in holds up to 4× a tile at scale 1 (#5037).
 */
export const KEPT_BYTES = 3 * 1280 * 720 * 4;
/**
 * Screens of the current view's bytes the tiles may hold in all: those
 * beyond the view are dropped to fit it, those in view never (#5037).
 */
export const TEXTURE_BUDGET = 10;
/**
 * The share of `TEXTURE_BUDGET` the tiles in view may hold when some are
 * baked finer than the layer's scale, kept from a zoom out (#5181): the
 * rest is for the looks that move, which a growing view adds to, and the
 * stand-ins shown while the finest rebake.
 */
export const FINER_SHARE = 3 / 4;
/** Ground cells kept dealt. */
const KEPT_CELLS = 512;
/** Ground cells kept part dealt: those the camera left mid-deal are dropped. */
const KEPT_DEALING = 16;
/** World units past the camera's view baked ahead. */
const VIEW_MARGIN = 96;
/** How near its target, as a part of it, an eased zoom counts as there: too near to see (#5096). */
const SETTLED = 0.001;

/** The finer of levels `a` and `b`. */
const finer = (a: DetailLevel, b: DetailLevel): DetailLevel => (draws(a, b) ? b : a);

/** The bake scale for a camera at `zoom` CSS px per unit on a `ratio` px display. */
export function bakeScale(zoom: number, ratio: number): number {
  const wanted = zoom * ratio;
  return BAKE_SCALES.find((scale) => scale >= wanted) ?? BAKE_SCALES[BAKE_SCALES.length - 1] ?? 2;
}

/**
 * The part of `box` that `lists` paint at levels up to `finest`, grown
 * to whole px at `scale`: what a tile's texture need hold, so a plane
 * that reaches a tile by a corner costs that corner (#4932). Undefined
 * when nothing reaches it.
 */
export function trimmed(
  box: Box,
  lists: readonly (readonly Placed[])[],
  scale: number,
  finest: DetailLevel,
): Box | undefined {
  let [left, top, right, bottom] = [box.right, box.bottom, box.left, box.top];
  for (const list of lists) {
    for (const { box: reach, level } of list) {
      if (draws(level, finest) && boxesMeet(reach, box)) {
        left = Math.min(left, reach.left);
        top = Math.min(top, reach.top);
        right = Math.max(right, reach.right);
        bottom = Math.max(bottom, reach.bottom);
      }
    }
  }
  if (left >= right || top >= bottom) {
    return undefined;
  }
  const snap = (at: number, from: number, round: (px: number) => number) =>
    from + round((at - from) * scale) / scale;
  return {
    left: Math.max(box.left, snap(left, box.left, Math.floor)),
    top: Math.max(box.top, snap(top, box.top, Math.floor)),
    right: Math.min(box.right, snap(right, box.left, Math.ceil)),
    bottom: Math.min(box.bottom, snap(bottom, box.top, Math.ceil)),
  };
}

/** The tiles, by column and row, that `box` reaches. */
export function tilesOver(box: Box): readonly { readonly tx: number; readonly ty: number }[] {
  const tiles: { tx: number; ty: number }[] = [];
  for (let ty = Math.floor(box.top / TILE); ty * TILE < box.bottom; ty += 1) {
    for (let tx = Math.floor(box.left / TILE); tx * TILE < box.right; tx += 1) {
      tiles.push({ tx, ty });
    }
  }
  return tiles;
}

/**
 * Tile `tx`, `ty` as one number, which a frame looks up without making
 * a string: a map is far fewer than `TILE_SPAN` tiles a side.
 */
const TILE_SPAN = 1 << 12;
const tileKey = (tx: number, ty: number): number =>
  (ty + TILE_SPAN / 2) * TILE_SPAN + tx + TILE_SPAN / 2;

/** Textures made by every layer so far: the texture manager is the game's, not a layer's. */
let texturesMade = 0;

/** The `p`th fraction of `values`, by count: 0 for none. */
function percentile(values: readonly number[], p: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil(sorted.length * p) - 1)] ?? 0;
}

/** What the layer has cost, for the render bench (#4932). */
export interface EnvironmentCost {
  /** How long `compose` took, ms. */
  readonly composeMs: number;
  /** The live tile and motion textures, w × h × 4. */
  readonly textureBytes: number;
  /** The most `textureBytes` has been, at the end of a bake or a frame's looks. */
  readonly peakTextureBytes: number;
  /** The bake scale its tiles had when `peakTextureBytes` was reached, 0 before. */
  readonly peakBakeScale: number;
  /** How many tiles were live then. */
  readonly peakTiles: number;
  /** How many of them were in view, */
  readonly peakViewTiles: number;
  /** and their textures' bytes. */
  readonly peakViewBytes: number;
  /** Tiles baked since the layer was made. */
  readonly tilesBaked: number;
  /** Of them, covers' tiles copied from the ground's tile under them, not painted (#5128). */
  readonly coverTilesCopied: number;
  /**
   * From the map's load until no tile in view is left without a texture, ms;
   * a stale tile standing in for its rebake counts as painted (#5114).
   * `undefined` until then.
   */
  readonly firstPaintMs: number | undefined;
  /**
   * From the map's load until every tile in view is baked at the settled
   * scale and level, and no moving look waits, ms: the view is sharp.
   * `undefined` until then.
   */
  readonly firstViewMs: number | undefined;
  /** The most one frame of that spent in the layer, compose included, ms. */
  readonly loadFrameMs: number;
  /** The 95th percentile of those frames, by count, ms. */
  readonly loadFrameP95Ms: number;
}

/**
 * The ground again over what is below it (#5094): a tunnel's cover, round
 * the holes its shafts go down by, or a pit's near lip, over the strip of
 * its floor south of its rim. What is under it stays hidden under env2's
 * ground, not the legacy ground's look.
 */
export interface GroundCover {
  /** Where it draws: a tunnel's cover, or the ground's deck for a lip. */
  readonly item: RenderItem;
  readonly pieces: readonly Box[];
  /** The tunnel, by index, whose cut-away fades it; undefined for a lip, which never fades. */
  readonly tunnel: number | undefined;
}

/** A plane's fixed paints, by the tile they reach, in paint order. */
interface PlaneIndex {
  readonly plane: Plane;
  readonly depth: number;
  /** For a cover: the tunnel that fades it, if one does, and the pieces its ground is clipped to. */
  readonly cover: Pick<GroundCover, "tunnel" | "pieces"> | undefined;
  /** Per stratum: for a static one, its paints by tile; for a cell pass, its pass. */
  readonly strata: readonly (
    | { readonly kind: "static"; readonly tiles: ReadonlyMap<number, readonly Placed[]> }
    | { readonly kind: "cells"; readonly pass: number }
  )[];
  /** Whether any of it reaches a tile: a tile none reaches is never baked. */
  reaches(tx: number, ty: number): boolean;
}

function indexPlane(
  plane: Plane,
  cellBox: Box | undefined,
  cover?: PlaneIndex["cover"],
): PlaneIndex {
  const reached = new Set<number>();
  const strata = plane.strata.map((stratum) => {
    if (stratum.kind === "cells") {
      return stratum;
    }
    const tiles = new Map<number, Placed[]>();
    for (const one of stratum.placed) {
      for (const { tx, ty } of tilesOver(one.box)) {
        const key = tileKey(tx, ty);
        const list = tiles.get(key) ?? [];
        list.push(one);
        tiles.set(key, list);
        reached.add(key);
      }
    }
    return { kind: "static" as const, tiles };
  });
  const cells = plane.strata.some(({ kind }) => kind === "cells");
  return {
    plane,
    depth: renderOrder(plane.item),
    cover,
    reaches: (tx, ty) => {
      const tile = {
        left: tx * TILE,
        top: ty * TILE,
        right: (tx + 1) * TILE,
        bottom: (ty + 1) * TILE,
      };
      return (
        (cover === undefined || cover.pieces.some((piece) => boxesMeet(piece, tile))) &&
        (reached.has(tileKey(tx, ty)) ||
          (cells && cellBox !== undefined && boxesMeet(cellBox, tile)))
      );
    },
    strata,
  };
}

/**
 * What of `box`, a tile's trimmed box, `pieces` reach, as one box grown
 * to whole px at `scale` from `box`'s corner, so it lies on the plane's
 * own px; undefined when they miss it.
 */
export function clippedTo(box: Box, pieces: readonly Box[], scale: number): Box | undefined {
  let [left, top, right, bottom] = [box.right, box.bottom, box.left, box.top];
  for (const piece of pieces) {
    if (boxesMeet(piece, box)) {
      left = Math.min(left, piece.left);
      top = Math.min(top, piece.top);
      right = Math.max(right, piece.right);
      bottom = Math.max(bottom, piece.bottom);
    }
  }
  if (left >= right || top >= bottom) {
    return undefined;
  }
  const snap = (at: number, from: number, round: (px: number) => number) =>
    from + round((at - from) * scale) / scale;
  return {
    left: Math.max(box.left, snap(left, box.left, Math.floor)),
    top: Math.max(box.top, snap(top, box.top, Math.floor)),
    right: Math.min(box.right, snap(right, box.left, Math.ceil)),
    bottom: Math.min(box.bottom, snap(bottom, box.top, Math.ceil)),
  };
}

/** `box` filled flat with `colour`. */
function boxFill({ left, top, right, bottom }: Box, colour: number): Placed {
  return placed(
    fill(
      polygonPath([
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ]),
      colour,
    ),
  );
}

/**
 * A plane's underlay as vector shapes at `depth`: no texture, so no bytes
 * and no bake. Only floors have one, and floors are lit by the light map,
 * as the shapes are at their depth.
 */
function underlay(
  scene: Phaser.Scene,
  fills: readonly Placed[],
  depth: number,
): Phaser.GameObjects.Graphics {
  const shapes = scene.add.graphics().setDepth(depth);
  for (const { paint } of fills) {
    if (paint.kind !== "fill") {
      throw new Error(`env2: an underlay is flat fills, not a ${paint.kind}`);
    }
    shapes.fillStyle(paint.colour, paint.alpha);
    for (const [a, b, c, d] of evenOddStrips(pathRings(paint.path))) {
      shapes.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
      shapes.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
    }
  }
  return shapes;
}

interface BakedTile {
  readonly index: PlaneIndex;
  readonly image: Phaser.GameObjects.Image;
  /** Its texture's canvas, and the world point its top left px starts at. */
  readonly canvas: HTMLCanvasElement;
  readonly left: number;
  readonly top: number;
  /** Its texture's w × h × 4. */
  readonly bytes: number;
  /** The scale and level it was baked at: stale once the layer's differ (#5096). */
  readonly scale: number;
  readonly finest: DetailLevel;
  seen: number;
}

/** Clips `context`, showing `box` at `scale`, to a cover's `pieces`: restored by the caller. */
function clipToPieces(
  context: CanvasRenderingContext2D,
  pieces: readonly Box[],
  box: Box,
  scale: number,
): void {
  context.setTransform(scale, 0, 0, scale, -box.left * scale, -box.top * scale);
  context.beginPath();
  for (const piece of pieces) {
    context.rect(piece.left, piece.top, piece.right - piece.left, piece.bottom - piece.top);
  }
  context.clip();
}

/**
 * A tile's bake a deadline cut short, its texture not shown yet: taken up
 * again where it stopped, the next frame the tile is still missing (#5161).
 */
interface Painting {
  readonly key: string;
  readonly texture: Phaser.Textures.CanvasTexture;
  readonly box: Box;
  /** Its texture's w × h × 4. */
  readonly bytes: number;
  readonly lists: readonly (readonly Placed[])[];
  readonly scale: number;
  readonly finest: DetailLevel;
  /** The list it stopped in, and the paint in that list. */
  list: number;
  item: number;
}

/**
 * Map 2.0 on screen: its scene composed a step at a time, for at most a
 * frame's budget a frame, so a map's load never stalls one (#4932), then
 * drawn in tiles.
 */
export class EnvironmentLayer {
  private steps: Iterator<void, Composition> | undefined;
  private drawn: TileLayer | undefined;
  /** The world in the ground's floor colour, while the map is shown still composing (#5945). */
  private bed: Phaser.GameObjects.Graphics | undefined;
  private tint = 0xffffff;
  private composeMs = 0;
  /** Each frame of the load: composing, then baking until the first view. */
  private readonly loadFrames: number[] = [];
  private readonly loadedAt = performance.now();
  /** By tunnel: its cover's alpha, the cut-away's, kept from before the tiles are made. */
  private readonly coverAlpha = new Map<number, number>();

  private readonly scene: Phaser.Scene;
  private readonly bedColour: number;
  private readonly world: Box;
  private readonly covers: readonly GroundCover[];
  /** How long a frame may spend composing or baking, ms, but while the player sees holes. */
  private readonly budget: number;

  public constructor(
    scene: Phaser.Scene,
    steps: Iterator<void, Composition>,
    bedColour: number,
    world: Box,
    covers: readonly GroundCover[],
    budget: number,
  ) {
    this.scene = scene;
    this.steps = steps;
    this.bedColour = bedColour;
    this.world = world;
    this.covers = covers;
    this.budget = budget;
  }

  /** Fades the ground over tunnel `at`, by its index, to `alpha`, as the cut-away fades its cover. */
  public fadeTunnel(at: number, alpha: number): void {
    this.coverAlpha.set(at, alpha);
    this.drawn?.fadeTunnel(at, alpha);
  }

  /** The tint planes the light map does not reach take. */
  public setTint(tint: number): void {
    this.tint = tint;
    this.drawn?.setTint(tint);
  }

  /** Whether the scene is still composing, or tiles or moving looks in view wait to bake. */
  public baking(): boolean {
    return this.drawn?.baking() ?? true;
  }

  /** Whether every tile and moving look of the first view is baked (#4933): the map is shown from then. */
  public viewBaked(): boolean {
    return this.drawn?.viewBaked() ?? false;
  }

  /** What the layer has cost so far. */
  public cost(): EnvironmentCost {
    const drawn = this.drawn?.cost();
    return {
      composeMs: this.composeMs,
      textureBytes: drawn?.textureBytes ?? 0,
      peakTextureBytes: drawn?.peakTextureBytes ?? 0,
      peakBakeScale: drawn?.peakBakeScale ?? 0,
      peakTiles: drawn?.peakTiles ?? 0,
      peakViewTiles: drawn?.peakViewTiles ?? 0,
      peakViewBytes: drawn?.peakViewBytes ?? 0,
      tilesBaked: drawn?.tilesBaked ?? 0,
      coverTilesCopied: drawn?.coverTilesCopied ?? 0,
      firstPaintMs: drawn?.firstPaintMs,
      firstViewMs: drawn?.firstViewMs,
      loadFrameMs: Math.max(0, ...this.loadFrames),
      loadFrameP95Ms: percentile(this.loadFrames, 0.95),
    };
  }

  /**
   * Composes on, or once composed shows the tiles in `view` at a camera
   * of `zoom` easing toward `targetZoom` on a `ratio` px display, baking
   * what is missing, and what moves in it posed at `seconds`, or at rest
   * under `reducedMotion`. `shown` is whether the player sees the map:
   * until its first view is baked, a frame then spends more, and the
   * ground's floor colour stands in for what is not composed (#5945).
   */
  public update(
    view: Box,
    zoom: number,
    targetZoom: number,
    ratio: number,
    seconds: number,
    reducedMotion: boolean,
    shown: boolean,
  ): void {
    const budget = shown && !this.viewBaked() ? Math.max(HOLE_BUDGET_MS, this.budget) : this.budget;
    if (this.drawn !== undefined) {
      this.drawn.update(view, zoom, targetZoom, ratio, seconds, reducedMotion, budget);
      return;
    }
    const steps = this.steps;
    if (steps === undefined) {
      return;
    }
    const started = performance.now();
    // At least one step a frame, however long the last one took.
    do {
      const step = steps.next();
      if (step.done === true) {
        this.steps = undefined;
        this.drawn = new TileLayer(
          this.scene,
          step.value,
          this.world,
          this.covers,
          this.coverAlpha,
          this.loadedAt,
          this.loadFrames,
        );
        this.drawn.setTint(this.tint);
        break;
      }
    } while (performance.now() - started <= budget);
    if (this.drawn !== undefined) {
      this.dropBed();
    } else if (shown) {
      this.bed ??= underlay(
        this.scene,
        [boxFill(this.world, this.bedColour)],
        renderOrder(GROUND_FLOOR),
      );
    }
    const spent = performance.now() - started;
    this.composeMs += spent;
    this.loadFrames.push(spent);
  }

  public destroy(): void {
    this.steps = undefined;
    this.dropBed();
    this.drawn?.destroy();
  }

  private dropBed(): void {
    this.bed?.destroy();
    this.bed = undefined;
  }
}

/**
 * Map 2.0's planes on screen (#4925): each plane cut in tiles, a tile
 * baked onto a canvas when the camera first nears it, at the scale the
 * camera wants, and shown as an image at its plane's depth. Planes the
 * scene's light map does not reach take the map's outdoor light as a
 * tint. Baked once per tile, scale and detail level: a still camera
 * draws nothing new. The scale follows zoom × pixel ratio, the level the
 * zoom alone, so a sharper display draws the same marks sharper. A frame
 * makes no strings or lists unless it bakes (#4932). Under each plane's
 * tiles its underlay, flat vector shapes, is shown while a tile of that
 * plane in view is not baked yet, so it shows its floor's colour (#5060);
 * the nearest the view's centre bake first, topmost plane first. A baked
 * view hides it: it would overdraw the screen every frame for nothing.
 * A new scale or level leaves each tile in place, stale, until its
 * rebake replaces it, so a zoom never shows a hole; and a wheel notch
 * rebakes once, at the scale it ends on (#5096).
 */
class TileLayer {
  private readonly planes: readonly PlaneIndex[];
  /** The ground plane's place in `planes`: what a cover's tiles copy. */
  private readonly groundPlace: number;
  /** By plane: its underlay, made before any tile so it draws under its plane's tiles. */
  private readonly underlays: readonly (Phaser.GameObjects.Graphics | undefined)[];
  /** By plane: whether a tile of it in view is left unbaked this frame. */
  private readonly unbaked: boolean[];
  /** By plane and tile: the plane's place × `TILE_SPAN`² plus `tileKey`. */
  private readonly tiles = new Map<number, BakedTile>();
  /** By the same key: the bakes left part painted. */
  private readonly paintings = new Map<number, Painting>();
  private readonly cells = new Map<number, CellArt>();
  /** Cells part dealt, a deadline having come first, oldest first. */
  private readonly dealing = new Map<number, Generator<void, CellArt>>();
  private readonly motion: MotionLayer;
  private scale = 1;
  private finest: DetailLevel = "form";
  private frame = 0;
  /** Until its first frame, nothing in view is shown. */
  private pending = true;
  private tint = 0xffffff;
  private bytes = 0;
  private peakBytes = 0;
  private peakScale = 0;
  private peakTiles = 0;
  private peakViewTiles = 0;
  private peakViewBytes = 0;
  private tilesBaked = 0;
  private coverTilesCopied = 0;
  private firstPaintMs: number | undefined;
  private firstViewMs: number | undefined;

  private readonly scene: Phaser.Scene;
  private readonly composition: Composition;
  /** The world's box: cells outside it are never dealt. */
  private readonly world: Box;
  /** By tunnel: its cover's alpha, shared with the layer that composed. */
  private readonly coverAlpha: ReadonlyMap<number, number>;

  /** When the map began to load, a `performance.now()`. */
  private readonly loadedAt: number;
  /** The load's frames, ms, shared with the layer that composed: pushed to until the first view. */
  private readonly loadFrames: number[];

  public constructor(
    scene: Phaser.Scene,
    composition: Composition,
    world: Box,
    covers: readonly GroundCover[],
    coverAlpha: ReadonlyMap<number, number>,
    loadedAt: number,
    loadFrames: number[],
  ) {
    this.scene = scene;
    this.composition = composition;
    this.world = world;
    this.coverAlpha = coverAlpha;
    this.loadedAt = loadedAt;
    this.loadFrames = loadFrames;
    this.groundPlace = composition.planes.findIndex(({ key }) => key === "ground");
    const ground = composition.planes[this.groundPlace];
    if (ground === undefined) {
      throw new Error("env2: a composition with no ground plane");
    }
    const [base] = ground.underlay;
    if (base?.paint.kind !== "fill") {
      throw new Error("env2: a ground plane with no base fill");
    }
    const floor = base.paint.colour;
    // Each cover is the ground's plane again, clipped to its pieces, at its depth;
    // until its tiles bake, its pieces in the ground's floor colour hide what is under it (#5060).
    this.planes = [
      ...composition.planes.map((plane) => indexPlane(plane, world)),
      ...covers.map(({ item, pieces, tunnel }, at) =>
        indexPlane(
          {
            ...ground,
            key: `cover-${String(at)}`,
            item,
            underlay: pieces.map((piece) => boxFill(piece, floor)),
          },
          world,
          { tunnel, pieces },
        ),
      ),
    ];
    this.underlays = this.planes.map(({ plane, depth, cover }) =>
      plane.underlay.length === 0
        ? undefined
        : underlay(scene, plane.underlay, depth).setAlpha(this.alphaOf(cover)),
    );
    this.unbaked = this.planes.map(() => false);
    this.motion = new MotionLayer(
      scene,
      composition,
      (cx, cy, deadline) => this.dealt(cx, cy, deadline),
      world,
    );
  }

  /** The tint planes the light map does not reach take. */
  public setTint(tint: number): void {
    if (tint === this.tint) {
      return;
    }
    this.tint = tint;
    for (const tile of this.tiles.values()) {
      if (tile.index.plane.light === "tint") {
        tile.image.setTint(tint);
      }
    }
  }

  /** Whether tiles or moving looks in view are still waiting to bake. */
  public baking(): boolean {
    return this.pending;
  }

  /** A plane's alpha: a tunnel's cover's is the cut-away's, every other plane's whole. */
  private alphaOf(cover: PlaneIndex["cover"]): number {
    return cover?.tunnel === undefined ? 1 : (this.coverAlpha.get(cover.tunnel) ?? 1);
  }

  /** Fades the tiles of tunnel `at`'s cover to `alpha`. */
  public fadeTunnel(at: number, alpha: number): void {
    for (const { index, image } of this.tiles.values()) {
      if (index.cover?.tunnel === at) {
        image.setAlpha(alpha);
      }
    }
    this.planes.forEach(({ cover }, place) => {
      if (cover?.tunnel === at) {
        this.underlays[place]?.setAlpha(alpha);
      }
    });
  }

  public viewBaked(): boolean {
    return this.firstViewMs !== undefined;
  }

  /** What the layer has cost so far, but for composing. */
  public cost(): Omit<EnvironmentCost, "composeMs" | "loadFrameMs" | "loadFrameP95Ms"> {
    return {
      textureBytes: this.liveBytes(),
      peakTextureBytes: this.peakBytes,
      peakBakeScale: this.peakScale,
      peakTiles: this.peakTiles,
      peakViewTiles: this.peakViewTiles,
      peakViewBytes: this.peakViewBytes,
      tilesBaked: this.tilesBaked,
      coverTilesCopied: this.coverTilesCopied,
      firstPaintMs: this.firstPaintMs,
      firstViewMs: this.firstViewMs,
    };
  }

  /**
   * Shows the tiles in `view` at a camera of `zoom` easing toward
   * `targetZoom` on a `ratio` px display, baking what is missing, and
   * what moves in it posed at `seconds`, or at rest under `reducedMotion`.
   * It bakes for at most `budget` ms.
   */
  public update(
    view: Box,
    zoom: number,
    targetZoom: number,
    ratio: number,
    seconds: number,
    reducedMotion: boolean,
    budget: number,
  ): void {
    const started = performance.now();
    this.frame += 1;
    const left = Math.floor((view.left - VIEW_MARGIN) / TILE);
    const top = Math.floor((view.top - VIEW_MARGIN) / TILE);
    const right = view.right + VIEW_MARGIN;
    const bottom = view.bottom + VIEW_MARGIN;
    let pending = false;
    const screen = (view.right - view.left) * (view.bottom - view.top) * (zoom * ratio) ** 2 * 4;
    // The tiles in view; of them, how many are not baked, and the baked ones' bytes per scale squared.
    const shown: { index: PlaneIndex; place: number; key: number; tx: number; ty: number }[] = [];
    let unbaked = 0;
    let bakedPerScale = 0;
    for (let place = 0; place < this.planes.length; place += 1) {
      const index = this.planes[place];
      if (index === undefined) {
        continue;
      }
      for (let ty = top; ty * TILE < bottom; ty += 1) {
        for (let tx = left; tx * TILE < right; tx += 1) {
          if (!index.reaches(tx, ty)) {
            continue;
          }
          const key = place * TILE_SPAN * TILE_SPAN + tileKey(tx, ty);
          const baked = this.tiles.get(key);
          if (baked !== undefined) {
            baked.seen = this.frame;
          }
          if (baked === undefined) {
            unbaked += 1;
          } else {
            bakedPerScale += baked.bytes / baked.scale ** 2;
          }
          shown.push({ index, place, key, tx, ty });
        }
      }
    }
    // The bytes the tiles in view would hold all baked at `at`.
    const held = (at: number): number =>
      unbaked * (TILE * at + OVERLAP_PX) ** 2 * 4 + bakedPerScale * at ** 2;
    this.follow(zoom, targetZoom, ratio, held, TEXTURE_BUDGET * screen);
    const { scale, finest } = this;
    /**
     * The tiles in view not baked yet: the nearest the view's centre first,
     * and at one tile the topmost plane first, as it hides those under it.
     * A bake can take a frame, so a jump fills from where the player looks
     * out, never plane by plane under a deck still flat (#5060). A stale
     * tile is missing too, but shown until its rebake replaces it (#5096).
     */
    const missing: {
      index: PlaneIndex;
      place: number;
      far: number;
      key: number;
      tx: number;
      ty: number;
      stale: boolean;
    }[] = [];
    const [midX, midY] = [(view.left + view.right) / 2, (view.top + view.bottom) / 2];
    const farOf = (tx: number, ty: number): number =>
      Math.hypot((tx + 0.5) * TILE - midX, (ty + 0.5) * TILE - midY);
    const over = this.overBudget(shown, farOf, screen);
    for (const { index, place, key, tx, ty } of shown) {
      const baked = this.tiles.get(key);
      if (baked === undefined || this.stale(baked) || over.has(key)) {
        missing.push({
          index,
          place,
          far: farOf(tx, ty),
          key,
          tx,
          ty,
          stale: baked !== undefined,
        });
      }
    }
    // A cover sorts as the ground, just after it, so it finds the ground's tile to copy (#5128).
    const ground = this.planes[this.groundPlace]?.depth ?? 0;
    const order = ({ index }: (typeof missing)[number]): number =>
      index.cover === undefined ? index.depth : ground;
    // A bake part painted goes on first, so only one is ever part painted: they would pile up in the peak.
    const going = ({ key }: (typeof missing)[number]): boolean => {
      const painting = this.paintings.get(key);
      return painting?.scale === scale && painting.finest === finest;
    };
    const magnified = ({ key }: (typeof missing)[number]): boolean =>
      (this.tiles.get(key)?.scale ?? scale) < scale;
    /**
     * A stale tile can wait where a hole cannot (#5157): its rebake goes
     * after the holes, for at most `STALE_SHARE` of the budget. One baked
     * finer rebaked to fit the budget goes with the holes: its rebake frees
     * bytes, and the holes baked before it would pile up over the budget.
     */
    const late = (tile: (typeof missing)[number]): boolean => tile.stale && !over.has(tile.key);
    missing.sort(
      (a, b) =>
        Number(late(a)) - Number(late(b)) ||
        Number(going(b)) - Number(going(a)) ||
        // Of the stale, those shown magnified, so blurred, before those shown minified.
        Number(magnified(b)) - Number(magnified(a)) ||
        a.far - b.far ||
        order(b) - order(a) ||
        Number(a.index.cover !== undefined) - Number(b.index.cover !== undefined),
    );
    // Before the bake, so the tiles left behind never add to a new view's peak.
    this.dropUnseen(screen);
    this.unbaked.fill(false);
    let lateDeadline: number | undefined;
    for (const tile of missing) {
      const { index, place, key, tx, ty, stale } = tile;
      if (late(tile)) {
        lateDeadline ??= Math.min(started + budget, performance.now() + budget * STALE_SHARE);
      }
      const deadline = lateDeadline ?? started + budget;
      // Checked again once its cells are dealt: a bake waits rather than run past the budget on a deal.
      if (
        performance.now() > deadline ||
        !this.cellsDealt(index, tx, ty, deadline) ||
        performance.now() > deadline
      ) {
        pending = true;
        // A stale tile stands in: its plane's floor colour would only cover it.
        if (!stale) {
          this.unbaked[place] = true;
        }
        continue;
      }
      const baked = this.bake(index, key, tx, ty, deadline);
      if (baked === undefined) {
        pending = true;
        if (!stale) {
          this.unbaked[place] = true;
          // Still one bake part painted: a hole's goes on, a stale tile's starts again later.
          for (const other of [...this.paintings.keys()]) {
            if (other !== key) {
              this.dropPainting(other);
            }
          }
        }
        continue;
      }
      // Replaced in the same frame it is baked: never a frame with neither.
      this.dropTile(key);
      this.tiles.set(key, baked);
      this.dropUnseen(screen);
      this.notePeak();
    }
    // A bake part painted for a tile no longer missing, or at another scale or level, is let go.
    const wanted = new Set(missing.map(({ key }) => key));
    for (const [key, { scale: at, finest: level }] of [...this.paintings]) {
      if (!wanted.has(key) || at !== scale || level !== finest) {
        this.dropPainting(key);
      }
    }
    // Room made for what is left part painted, as for a tile baked.
    this.dropUnseen(screen);
    for (const tile of this.tiles.values()) {
      tile.image.setVisible(tile.seen === this.frame);
    }
    for (let place = 0; place < this.underlays.length; place += 1) {
      this.underlays[place]?.setVisible(this.unbaked[place] === true);
    }
    const moving = this.motion.update(
      view,
      scale,
      finest,
      seconds,
      reducedMotion,
      started + budget,
    );
    this.notePeak();
    this.pending = pending || moving;
    if (this.firstViewMs === undefined) {
      const now = performance.now();
      this.loadFrames.push(now - started);
      if (this.firstPaintMs === undefined && !this.unbaked.includes(true)) {
        this.firstPaintMs = now - this.loadedAt;
      }
      if (!this.pending) {
        this.firstViewMs = now - this.loadedAt;
      }
    }
  }

  public destroy(): void {
    this.motion.destroy();
    for (const shapes of this.underlays) {
      shapes?.destroy();
    }
    this.dropTiles(() => true);
    for (const key of [...this.paintings.keys()]) {
      this.dropPainting(key);
    }
    this.cells.clear();
  }

  /**
   * Drops the tiles not in view, the least recently seen first, until those
   * left fit `KEPT_BYTES`, and the view's `TEXTURE_BUDGET` of `screen`
   * bytes with the tiles in view and those part painted.
   */
  private dropUnseen(screen: number): void {
    const spare = Math.min(KEPT_BYTES, TEXTURE_BUDGET * screen - this.viewBytes());
    // Kept first: the tiles at the layer's scale and level, then those baked
    // finer, dearer (#5181), then the stale (#5096), each the most recently seen first.
    const rank = (tile: BakedTile): number => (this.stale(tile) ? 2 : Number(this.finer(tile)));
    const unseen = [...this.tiles.entries()]
      .filter(([, { seen }]) => seen !== this.frame)
      .sort(([, a], [, b]) => rank(a) - rank(b) || b.seen - a.seen);
    let kept = 0;
    const gone = new Set<number>();
    for (const [key, { bytes }] of unseen) {
      kept += bytes;
      if (kept > spare) {
        gone.add(key);
      }
    }
    this.dropTiles((key) => gone.has(key));
  }

  /** The bytes of the tiles in view, and of the bakes part painted: they are for the view too. */
  private viewBytes(): number {
    let bytes = this.paintingBytes();
    for (const tile of this.tiles.values()) {
      if (tile.seen === this.frame) {
        bytes += tile.bytes;
      }
    }
    return bytes;
  }

  /** The bytes of the bakes part painted. */
  private paintingBytes(): number {
    let bytes = 0;
    for (const painting of this.paintings.values()) {
      bytes += painting.bytes;
    }
    return bytes;
  }

  /** The bytes of every live texture: the baked tiles', the part painted ones' and the motion's. */
  private liveBytes(): number {
    return this.bytes + this.paintingBytes() + this.motion.textureBytes();
  }

  /** Keeps the peak of the live textures, and the bake scale and tiles, all and in view, it was reached with. */
  private notePeak(): void {
    const bytes = this.liveBytes();
    if (bytes <= this.peakBytes) {
      return;
    }
    this.peakBytes = bytes;
    this.peakScale = this.scale;
    this.peakTiles = this.tiles.size;
    this.peakViewTiles = 0;
    this.peakViewBytes = 0;
    for (const tile of this.tiles.values()) {
      if (tile.seen === this.frame) {
        this.peakViewTiles += 1;
        this.peakViewBytes += tile.bytes;
      }
    }
  }

  /**
   * Takes the scale and level a camera at `zoom` easing toward
   * `targetZoom` wants, rebaking once per wheel notch (#5096): zooming
   * in, straight to the notch's final ones once the tiles in view, `held`
   * at both the old scale, as stand-ins, and the new, fit the `budget`,
   * shown magnified until then; zooming out, the zoom's own, never
   * magnified: the tiles baked at a finer scale stay, not stale, so the ones
   * the view grows by bake no finer than they need and none twice (#5181),
   * and the level only once the zoom is there, so a zoom across two
   * rebakes the view once, not once per level crossed. A zoom
   * within `SETTLED` of its target counts as there: an eased zoom stops
   * just short of it, and a target may lie on or just past a threshold.
   */
  private follow(
    zoom: number,
    targetZoom: number,
    ratio: number,
    held: (scale: number) => number,
    budget: number,
  ): void {
    const at = Math.abs(zoom - targetZoom) <= SETTLED * targetZoom ? targetZoom : zoom;
    const scale = bakeScale(at, ratio);
    const finest = detailAt(at);
    if (scale > this.scale || !draws(finest, this.finest)) {
      // Both at once: a scale and a level crossed a few frames apart would rebake twice.
      const raised = Math.max(this.scale, scale, bakeScale(targetZoom, ratio));
      // On the way in the view shrinks until both fit: wait for that rather than bake twice.
      if (at < targetZoom && held(this.scale) + held(raised) > budget) {
        return;
      }
      this.scale = raised;
      this.finest = finer(finer(this.finest, finest), detailAt(targetZoom));
    } else if (targetZoom <= at) {
      this.scale = scale;
      // The level once there: each one crossed on the way would rebake the whole view.
      if (at === targetZoom) {
        this.finest = finest;
      }
    }
  }

  /**
   * Whether `tile` was baked coarser than the layer's scale, so is shown
   * magnified, or at another level: a distant zoom draws simpler, not
   * smaller (#4996). One baked at a finer scale looks right shown smaller,
   * and rebaking it would spend an upload on a worse picture (#5181).
   */
  private stale(tile: BakedTile): boolean {
    return tile.scale < this.scale || tile.finest !== this.finest;
  }

  /** Whether `tile`, not stale, was baked at a finer scale than the layer's. */
  private finer(tile: BakedTile): boolean {
    return tile.scale !== this.scale;
  }

  /**
   * Of the tiles in view, those baked finer to rebake at the layer's scale
   * and level, so the view's tiles, those still to bake at it included,
   * with the bakes part painted and the looks that move, fit `FINER_SHARE`
   * of its `TEXTURE_BUDGET` of `screen` bytes: the finest first, then the
   * farthest from the view's centre by `farOf`. A view already over it at
   * the layer's scale keeps none finer (#5181).
   */
  private overBudget(
    shown: readonly { key: number; tx: number; ty: number }[],
    farOf: (tx: number, ty: number) => number,
    screen: number,
  ): Set<number> {
    const over = new Set<number>();
    let bytes = this.paintingBytes() + this.motion.textureBytes();
    const dear: { key: number; far: number; tile: BakedTile }[] = [];
    for (const { key, tx, ty } of shown) {
      const tile = this.tiles.get(key);
      if (tile === undefined) {
        // To bake at the layer's scale, at most a whole tile: as `held` counts it.
        bytes += (TILE * this.scale + OVERLAP_PX) ** 2 * 4;
        continue;
      }
      bytes += tile.bytes;
      if (tile.scale > this.scale) {
        dear.push({ key, far: farOf(tx, ty), tile });
      }
    }
    dear.sort((a, b) => b.tile.scale - a.tile.scale || b.far - a.far);
    for (const { key, tile } of dear) {
      if (bytes <= TEXTURE_BUDGET * FINER_SHARE * screen) {
        break;
      }
      over.add(key);
      bytes -= tile.bytes * (1 - (this.scale / tile.scale) ** 2);
    }
    return over;
  }

  private dropTiles(which: (key: number) => boolean): void {
    for (const key of [...this.tiles.keys()]) {
      if (which(key)) {
        this.dropTile(key);
      }
    }
  }

  private dropTile(key: number): void {
    const tile = this.tiles.get(key);
    if (tile === undefined) {
      return;
    }
    const texture = tile.image.texture.key;
    tile.image.destroy();
    this.scene.textures.remove(texture);
    this.bytes -= tile.bytes;
    this.tiles.delete(key);
  }

  private dropPainting(key: number): void {
    const painting = this.paintings.get(key);
    if (painting !== undefined) {
      this.scene.textures.remove(painting.key);
      this.paintings.delete(key);
    }
  }

  /**
   * Whether the cells whose art tile `tx`, `ty` of `index` paints are
   * dealt, dealing them only until `deadline`, a `performance.now()`: a
   * cell's dealing is the dearest part of a bake, so a map's first tiles
   * spread it over frames (#4932).
   */
  private cellsDealt(index: PlaneIndex, tx: number, ty: number, deadline: number): boolean {
    if (!index.strata.some((stratum) => stratum.kind !== "static" && stratum.pass < CELL_PASSES)) {
      return true;
    }
    for (const [cx, cy] of this.cellsNear(this.tileBox(tx, ty))) {
      if (this.dealt(cx, cy, deadline) === undefined) {
        return false;
      }
    }
    return true;
  }

  /**
   * Cell `cx`, `cy`'s art, if dealt already or there is time to finish
   * dealing it before `deadline`; else it waits, part dealt, for a later frame.
   */
  private dealt(cx: number, cy: number, deadline: number): CellArt | undefined {
    const key = tileKey(cx, cy);
    if (this.cells.has(key)) {
      return this.cell(cx, cy);
    }
    if (performance.now() > deadline) {
      return undefined;
    }
    const steps = this.dealing.get(key) ?? this.composition.dealing(cx, cy);
    this.dealing.delete(key);
    for (;;) {
      const step = steps.next();
      if (step.done === true) {
        this.keep(key, step.value);
        return step.value;
      }
      if (performance.now() > deadline) {
        this.dealing.set(key, steps);
        if (this.dealing.size > KEPT_DEALING) {
          const oldest = this.dealing.keys().next().value;
          if (oldest !== undefined) {
            this.dealing.delete(oldest);
          }
        }
        return undefined;
      }
    }
  }

  /** Tile `tx`, `ty`'s box in the world, its overlap included. */
  private tileBox(tx: number, ty: number): Box {
    const size = (TILE * this.scale + OVERLAP_PX) / this.scale;
    return { left: tx * TILE, top: ty * TILE, right: tx * TILE + size, bottom: ty * TILE + size };
  }

  /** The cells in the world whose art may reach `box`. */
  private *cellsNear(box: Box): Generator<readonly [number, number]> {
    const near: Box = {
      left: box.left - CELL_REACH,
      top: box.top - CELL_REACH,
      right: box.right + CELL_REACH,
      bottom: box.bottom + CELL_REACH,
    };
    for (let cy = Math.floor(near.top / CELL); cy * CELL < near.bottom; cy += 1) {
      for (let cx = Math.floor(near.left / CELL); cx * CELL < near.right; cx += 1) {
        const cell = {
          left: cx * CELL,
          top: cy * CELL,
          right: (cx + 1) * CELL,
          bottom: (cy + 1) * CELL,
        };
        if (boxesMeet(this.world, cell)) {
          yield [cx, cy];
        }
      }
    }
  }

  /** Cell `cx`, `cy`'s art, dealt once and kept a while. */
  private cell(cx: number, cy: number): CellArt {
    const key = tileKey(cx, cy);
    const known = this.cells.get(key);
    if (known !== undefined) {
      // Most recently used last.
      this.cells.delete(key);
      this.cells.set(key, known);
      return known;
    }
    const dealt = this.composition.cell(cx, cy);
    this.dealing.delete(key);
    this.keep(key, dealt);
    return dealt;
  }

  /** Keeps cell `key`'s art, letting go of the least recently used past `KEPT_CELLS`. */
  private keep(key: number, dealt: CellArt): void {
    this.cells.set(key, dealt);
    if (this.cells.size > KEPT_CELLS) {
      const oldest = this.cells.keys().next().value;
      if (oldest !== undefined) {
        this.cells.delete(oldest);
      }
    }
  }

  /**
   * Tile `tx`, `ty` of `index`, keyed `key`, baked at the layer's scale
   * and level, painting until `deadline`, a `performance.now()`; nothing
   * yet if the deadline comes first, its painting kept to go on with (#5161).
   */
  private bake(
    index: PlaneIndex,
    key: number,
    tx: number,
    ty: number,
    deadline: number,
  ): BakedTile | undefined {
    const known = this.paintings.get(key);
    // One part painted at a scale or level since left behind is let go first: its texture with it.
    if (known !== undefined && (known.scale !== this.scale || known.finest !== this.finest)) {
      this.dropPainting(key);
    }
    const painting =
      known?.scale === this.scale && known.finest === this.finest
        ? known
        : this.startPainting(index, tx, ty);
    const { texture, box, lists, scale, finest } = painting;
    const { context } = texture;
    if (painting.list < lists.length) {
      // A cover's clip, set again on each frame's part: the context is restored between.
      if (index.cover !== undefined) {
        context.save();
        clipToPieces(context, index.cover.pieces, box, scale);
      }
      for (let list = lists[painting.list]; list !== undefined; list = lists[painting.list]) {
        painting.item = paintBoxFrom(context, list, box, scale, finest, painting.item, deadline);
        if (painting.item < list.length) {
          break;
        }
        painting.list += 1;
        painting.item = 0;
      }
      if (index.cover !== undefined) {
        context.restore();
      }
    }
    if (painting.list < lists.length) {
      this.paintings.set(key, painting);
      return undefined;
    }
    this.paintings.delete(key);
    texture.refresh();
    const image = this.scene.add
      .image(box.left, box.top, painting.key)
      .setOrigin(0, 0)
      .setScale(1 / scale)
      .setDepth(index.depth);
    if (index.plane.light === "tint") {
      image.setTint(this.tint);
    }
    image.setAlpha(this.alphaOf(index.cover));
    this.bytes += painting.bytes;
    this.tilesBaked += 1;
    return {
      index,
      image,
      canvas: texture.canvas,
      left: box.left,
      top: box.top,
      bytes: painting.bytes,
      scale,
      finest,
      seen: this.frame,
    };
  }

  /**
   * A painting of tile `tx`, `ty` of `index` at the layer's scale and
   * level, its texture made and nothing on it yet; or, for a cover whose
   * ground's tile is baked at them, its texture copied from that already.
   */
  private startPainting(index: PlaneIndex, tx: number, ty: number): Painting {
    const scale = this.scale;
    const tile = this.tileBox(tx, ty);
    const cells = [...this.cellsNear(tile)];
    const lists = index.strata.flatMap((stratum) =>
      stratum.kind === "static"
        ? [stratum.tiles.get(tileKey(tx, ty)) ?? []]
        : stratum.pass >= CELL_PASSES
          ? []
          : cells.map(([cx, cy]) => this.cell(cx, cy).passes[stratum.pass] ?? []),
    );
    const trim = trimmed(tile, lists, scale, this.finest);
    // A tunnel's cover holds only what of the ground is over the tunnel.
    const reach =
      trim === undefined || index.cover === undefined
        ? trim
        : clippedTo(trim, index.cover.pieces, scale);
    // A tile its plane reaches but paints nothing on, at this detail, still holds a px.
    const box = reach ?? {
      ...tile,
      right: tile.left + 1 / scale,
      bottom: tile.top + 1 / scale,
    };
    const [width, height] = [
      Math.round((box.right - box.left) * scale),
      Math.round((box.bottom - box.top) * scale),
    ];
    const key = `env2-${String(texturesMade)}`;
    texturesMade += 1;
    const texture = this.scene.textures.createCanvas(key, width, height);
    if (texture === null) {
      throw new Error("env2: could not create a tile's texture");
    }
    const painting = {
      key,
      texture,
      box,
      bytes: width * height * 4,
      lists,
      scale,
      finest: this.finest,
      list: 0,
      item: 0,
    };
    // A cover is the ground under it, px for px: copied from the ground's
    // tile when that is baked at this scale and level, painted when not (#5128).
    const ground =
      index.cover === undefined
        ? undefined
        : this.tiles.get(this.groundPlace * TILE_SPAN * TILE_SPAN + tileKey(tx, ty));
    if (index.cover !== undefined && ground?.scale === scale && ground.finest === this.finest) {
      const { context } = texture;
      context.save();
      clipToPieces(context, index.cover.pieces, box, scale);
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.drawImage(
        ground.canvas,
        Math.round((ground.left - box.left) * scale),
        Math.round((ground.top - box.top) * scale),
      );
      context.restore();
      this.coverTilesCopied += 1;
      painting.list = lists.length;
    }
    return painting;
  }
}
