import type Phaser from "phaser";

import { renderOrder } from "../render-order.js";
import { boxesMeet, type Box } from "../vector/path.js";
import { detailAt, paintBoxOf, type DetailLevel, type Placed } from "../vector/display-list.js";
import { MotionLayer } from "./animation/motion-layer.js";
import {
  CELL,
  CELL_REACH,
  CELL_PASSES,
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
export const BAKE_SCALES = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;
/** Px a tile overlaps its east and south neighbours, so no seam shows between them. */
const OVERLAP_PX = 2;
/** How long a frame may spend baking, ms, by default: the rest waits for the next frame. */
export const BAKE_BUDGET_MS = 12;
/** Tiles kept baked beyond those in view, the least recently seen dropped first. */
export const KEPT_TILES = 160;
/** Ground cells kept dealt. */
const KEPT_CELLS = 512;
/** World units past the camera's view baked ahead. */
const VIEW_MARGIN = 96;

/** The bake scale for a camera at `zoom` CSS px per unit on a `ratio` px display. */
export function bakeScale(zoom: number, ratio: number): number {
  const wanted = zoom * ratio;
  return BAKE_SCALES.find((scale) => scale >= wanted) ?? BAKE_SCALES[BAKE_SCALES.length - 1] ?? 2;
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

/** What the layer has cost, for the render bench (#4932). */
export interface EnvironmentCost {
  /** How long `compose` took, ms. */
  readonly composeMs: number;
  /** The live tile and motion textures, w × h × 4. */
  readonly textureBytes: number;
  /** Tiles baked since the layer was made. */
  readonly tilesBaked: number;
  /** From the map's load until no tile in view waited to bake, ms; `undefined` until then. */
  readonly firstViewMs: number | undefined;
  /** The most one frame of that spent in the layer, compose included, ms. */
  readonly loadFrameMs: number;
}

/** A plane's fixed paints, by the tile they reach, in paint order. */
interface PlaneIndex {
  readonly plane: Plane;
  readonly depth: number;
  /** Per stratum: for a static one, its paints by tile; for a cell pass, its pass. */
  readonly strata: readonly (
    | { readonly kind: "static"; readonly tiles: ReadonlyMap<number, readonly Placed[]> }
    | { readonly kind: "cells"; readonly pass: number }
  )[];
  /** Whether any of it reaches a tile: a tile none reaches is never baked. */
  reaches(tx: number, ty: number): boolean;
}

function indexPlane(plane: Plane, cellBox: Box | undefined): PlaneIndex {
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
    strata,
    reaches: (tx, ty) =>
      reached.has(tileKey(tx, ty)) ||
      (cells &&
        cellBox !== undefined &&
        boxesMeet(cellBox, {
          left: tx * TILE,
          top: ty * TILE,
          right: (tx + 1) * TILE,
          bottom: (ty + 1) * TILE,
        })),
  };
}

interface BakedTile {
  readonly index: PlaneIndex;
  readonly image: Phaser.GameObjects.Image;
  /** Its texture's w × h × 4. */
  readonly bytes: number;
  seen: number;
}

/**
 * Map 2.0's planes on screen (#4925): each plane cut in tiles, a tile
 * baked onto a canvas when the camera first nears it, at the scale the
 * camera wants, and shown as an image at its plane's depth. Planes the
 * scene's light map does not reach take the map's outdoor light as a
 * tint. Baked once per tile, scale and detail level: a still camera
 * draws nothing new. The scale follows zoom × pixel ratio, the level the
 * zoom alone, so a sharper display draws the same marks sharper. A frame
 * makes no strings or lists unless it bakes (#4932).
 */
export class EnvironmentLayer {
  private readonly planes: readonly PlaneIndex[];
  /** By plane and tile: the plane's place × `TILE_SPAN`² plus `tileKey`. */
  private readonly tiles = new Map<number, BakedTile>();
  private readonly cells = new Map<number, CellArt>();
  private readonly motion: MotionLayer;
  private scale = 1;
  private finest: DetailLevel = "form";
  private frame = 0;
  private pending = false;
  private tint = 0xffffff;
  private bytes = 0;
  private tilesBaked = 0;
  private firstViewMs: number | undefined;
  private loadFrameMs = 0;

  private readonly scene: Phaser.Scene;
  private readonly composition: Composition;
  /** The world's box: cells outside it are never dealt. */
  private readonly world: Box;

  /** How long a frame may spend baking, ms. */
  private readonly budget: number;
  /** How long `composition` took to compose, ms, and when that began. */
  private readonly composeMs: number;
  private readonly loadedAt: number;

  public constructor(
    scene: Phaser.Scene,
    composition: Composition,
    world: Box,
    budget: number,
    composeMs = 0,
  ) {
    this.scene = scene;
    this.budget = budget;
    this.composition = composition;
    this.world = world;
    this.composeMs = composeMs;
    this.loadedAt = performance.now() - composeMs;
    this.planes = composition.planes.map((plane) => indexPlane(plane, world));
    this.motion = new MotionLayer(scene, composition, (cx, cy) => this.cell(cx, cy), world);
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

  /** Whether tiles in view are still waiting to bake. */
  public baking(): boolean {
    return this.pending;
  }

  /** What the layer has cost so far. */
  public cost(): EnvironmentCost {
    return {
      composeMs: this.composeMs,
      textureBytes: this.bytes + this.motion.textureBytes(),
      tilesBaked: this.tilesBaked,
      firstViewMs: this.firstViewMs,
      loadFrameMs: this.loadFrameMs,
    };
  }

  /**
   * Shows the tiles in `view` at a camera of `zoom` on a `ratio` px
   * display, baking what is missing, and what moves in it posed at
   * `seconds`, or at rest under `reducedMotion`.
   */
  public update(
    view: Box,
    zoom: number,
    ratio: number,
    seconds: number,
    reducedMotion: boolean,
  ): void {
    const started = performance.now();
    this.frame += 1;
    const scale = bakeScale(zoom, ratio);
    const finest = detailAt(zoom);
    if (scale !== this.scale || finest !== this.finest) {
      this.dropTiles(() => true);
      this.scale = scale;
      this.finest = finest;
    }
    const left = Math.floor((view.left - VIEW_MARGIN) / TILE);
    const top = Math.floor((view.top - VIEW_MARGIN) / TILE);
    const right = view.right + VIEW_MARGIN;
    const bottom = view.bottom + VIEW_MARGIN;
    let wanted = 0;
    let pending = false;
    for (let place = 0; place < this.planes.length; place += 1) {
      const index = this.planes[place];
      if (index === undefined) {
        continue;
      }
      for (let ty = top; ty * TILE < bottom; ty += 1) {
        for (let tx = left; tx * TILE < right; tx += 1) {
          wanted += 1;
          if (!index.reaches(tx, ty)) {
            continue;
          }
          const key = place * TILE_SPAN * TILE_SPAN + tileKey(tx, ty);
          const baked = this.tiles.get(key);
          if (baked !== undefined) {
            baked.seen = this.frame;
            continue;
          }
          if (performance.now() - started > this.budget) {
            pending = true;
            continue;
          }
          this.tiles.set(key, this.bake(index, tx, ty));
        }
      }
    }
    this.pending = pending;
    for (const tile of this.tiles.values()) {
      tile.image.setVisible(tile.seen === this.frame);
    }
    if (this.tiles.size > KEPT_TILES + wanted) {
      const old = [...this.tiles.entries()]
        .filter(([, { seen }]) => seen !== this.frame)
        .sort(([, a], [, b]) => a.seen - b.seen)
        .slice(0, this.tiles.size - KEPT_TILES);
      const gone = new Set(old.map(([key]) => key));
      this.dropTiles((key) => gone.has(key));
    }
    this.motion.update(view, scale, finest, seconds, reducedMotion);
    if (this.firstViewMs === undefined) {
      const now = performance.now();
      this.loadFrameMs = Math.max(
        this.loadFrameMs,
        now - started + (this.frame === 1 ? this.composeMs : 0),
      );
      if (!pending) {
        this.firstViewMs = now - this.loadedAt;
      }
    }
  }

  public destroy(): void {
    this.motion.destroy();
    this.dropTiles(() => true);
    this.cells.clear();
  }

  private dropTiles(which: (key: number) => boolean): void {
    for (const [key, tile] of this.tiles) {
      if (!which(key)) {
        continue;
      }
      const texture = tile.image.texture.key;
      tile.image.destroy();
      this.scene.textures.remove(texture);
      this.bytes -= tile.bytes;
      this.tiles.delete(key);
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
    this.cells.set(key, dealt);
    if (this.cells.size > KEPT_CELLS) {
      const oldest = this.cells.keys().next().value;
      if (oldest !== undefined) {
        this.cells.delete(oldest);
      }
    }
    return dealt;
  }

  private bake(index: PlaneIndex, tx: number, ty: number): BakedTile {
    const scale = this.scale;
    const size = TILE * scale + OVERLAP_PX;
    const box: Box = {
      left: tx * TILE,
      top: ty * TILE,
      right: tx * TILE + size / scale,
      bottom: ty * TILE + size / scale,
    };
    const key = `env2-${String(texturesMade)}`;
    texturesMade += 1;
    const texture = this.scene.textures.createCanvas(key, size, size);
    if (texture === null) {
      throw new Error("env2: could not create a tile's texture");
    }
    const context = texture.context;
    const near: Box = {
      left: box.left - CELL_REACH,
      top: box.top - CELL_REACH,
      right: box.right + CELL_REACH,
      bottom: box.bottom + CELL_REACH,
    };
    for (const stratum of index.strata) {
      if (stratum.kind === "static") {
        paintBoxOf(context, stratum.tiles.get(tileKey(tx, ty)) ?? [], box, scale, this.finest);
        continue;
      }
      if (stratum.pass >= CELL_PASSES) {
        continue;
      }
      for (let cy = Math.floor(near.top / CELL); cy * CELL < near.bottom; cy += 1) {
        for (let cx = Math.floor(near.left / CELL); cx * CELL < near.right; cx += 1) {
          if (
            !boxesMeet(this.world, {
              left: cx * CELL,
              top: cy * CELL,
              right: (cx + 1) * CELL,
              bottom: (cy + 1) * CELL,
            })
          ) {
            continue;
          }
          paintBoxOf(
            context,
            this.cell(cx, cy).passes[stratum.pass] ?? [],
            box,
            scale,
            this.finest,
          );
        }
      }
    }
    texture.refresh();
    const image = this.scene.add
      .image(box.left, box.top, key)
      .setOrigin(0, 0)
      .setScale(1 / scale)
      .setDepth(index.depth);
    if (index.plane.light === "tint") {
      image.setTint(this.tint);
    }
    const bytes = size * size * 4;
    this.bytes += bytes;
    this.tilesBaked += 1;
    return { index, image, bytes, seen: this.frame };
  }
}
