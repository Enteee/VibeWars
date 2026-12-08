import type Phaser from "phaser";

import { renderOrder } from "../../render-order.js";
import { draws, paintBoxOf, type DetailLevel } from "../../vector/display-list.js";
import { boxesMeet, grownBox, type Box, type Point } from "../../vector/path.js";
import { reachOf, restingBox, sheared, type Moving } from "../components/component.js";
import { CELL, GROUND_FLOOR, type CellArt, type Composition } from "../composition/compose.js";
import {
  frameAt,
  frameShear,
  MOTION_BUDGET,
  phaseOf,
  pick,
  poseAt,
  SWAY_FRAMES,
} from "./motion.js";

/** How much finer than the tiles a look bakes: a moving element may be drawn up to this much larger. */
const OVERSAMPLE = 1.5;
/** Shown just over the plane an element stands on, so the plane's tiles, baked later, never cover it. */
const OVER_PLANE = 0.001;

/** A moving element where the layer can find it. */
interface Element {
  readonly id: string;
  readonly pivot: Point;
  readonly moving: Moving;
  readonly depth: number;
  readonly phase: number;
  readonly box: Box;
}

/** A look baked at the layer's scale and level: its texture, and where its pivot falls in it. */
interface Baked {
  readonly key: string;
  readonly origin: Point;
}

/**
 * Map 2.0's moving art on screen (#4931): each look baked once onto a
 * strip at the tiles' scale, one frame for each lean from fully one way
 * to fully the other, and each element in view shown as an image of its
 * look, at the frame of its lean every frame. Of those that move at the
 * camera's level, the `budget` nearest its centre move; the rest stand at
 * rest. Under reduced motion all of them do, and a still camera costs
 * nothing. What leaves the view is let go.
 */
export class MotionLayer {
  private readonly standing: readonly Element[];
  private readonly ofCell = new WeakMap<CellArt, readonly Element[]>();
  private readonly images = new Map<string, Phaser.GameObjects.Image>();
  /** Looks baked at the current scale and level; null for one with nothing at that level. */
  private readonly baked = new Map<string, Baked | null>();
  private scale = 0;
  private finest: DetailLevel = "form";
  private textures = 0;
  private still = false;
  /** The view last shown, and the elements in it that move. */
  private seen: Box | undefined;
  private animated: readonly Element[] = [];

  private readonly scene: Phaser.Scene;
  private readonly cell: (cx: number, cy: number) => CellArt;
  private readonly world: Box;
  private readonly seed: number;
  private readonly budget: number;

  public constructor(
    scene: Phaser.Scene,
    composition: Composition,
    cell: (cx: number, cy: number) => CellArt,
    world: Box,
    budget = MOTION_BUDGET,
  ) {
    this.scene = scene;
    this.cell = cell;
    this.world = world;
    this.seed = composition.motionSeed;
    this.budget = budget;
    this.standing = composition.moving.map(({ item, moving }, index) =>
      this.element(`s${String(index)}`, moving, renderOrder(item)),
    );
  }

  /** Shows what moves in `view`, baked at `scale` up to `finest`, posed at `seconds`. */
  public update(
    view: Box,
    scale: number,
    finest: DetailLevel,
    seconds: number,
    reducedMotion: boolean,
  ): void {
    if (scale !== this.scale || finest !== this.finest) {
      this.letGo();
      this.scale = scale;
      this.finest = finest;
    }
    const moved = this.seen === undefined || !sameBox(this.seen, view);
    if (moved) {
      this.show(view);
    }
    if (reducedMotion) {
      if (!this.still) {
        for (const image of this.images.values()) {
          pose(image, REST);
        }
        this.still = true;
      }
      return;
    }
    this.still = false;
    for (const one of this.animated) {
      const image = this.images.get(one.id);
      if (image !== undefined) {
        const { motion } = one.moving;
        pose(image, frameAt(poseAt(motion, one.phase, seconds, false), motion.amplitude));
      }
    }
  }

  public destroy(): void {
    this.letGo();
  }

  /**
   * Makes an image at rest for each element in `view`, lets go of those
   * of elements no longer in it, and picks the ones that move.
   */
  private show(view: Box): void {
    const inView = [...this.shownElements(view)];
    const wanted = new Set(inView.map(({ id }) => id));
    for (const [id, image] of this.images) {
      if (!wanted.has(id)) {
        image.destroy();
        this.images.delete(id);
      }
    }
    for (const one of inView) {
      if (this.images.has(one.id)) {
        continue;
      }
      const look = this.bakedLook(one.moving);
      if (look === null) {
        continue;
      }
      this.images.set(
        one.id,
        this.scene.add
          .image(one.pivot.x, one.pivot.y, look.key, String(REST))
          .setOrigin(look.origin.x, look.origin.y)
          .setScale(one.moving.scale / (this.scale * OVERSAMPLE))
          .setDepth(one.depth + OVER_PLANE),
      );
    }
    for (const one of this.animated) {
      const image = this.images.get(one.id);
      if (image !== undefined) {
        pose(image, REST);
      }
    }
    this.seen = view;
    this.animated = pick(
      inView.filter(
        ({ id, moving }) => this.images.has(id) && draws(moving.motion.movesFrom, this.finest),
      ),
      centreOf(view),
      this.budget,
    );
  }

  /** The elements whose art at rest reaches `view`. */
  private *shownElements(view: Box): Generator<Element> {
    for (const one of this.standing) {
      if (boxesMeet(one.box, view)) {
        yield one;
      }
    }
    // A cell's elements reach no further past it than its other art does.
    const near = grownBox(view, CELL / 2);
    for (let cy = Math.floor(near.top / CELL); cy * CELL < near.bottom; cy += 1) {
      for (let cx = Math.floor(near.left / CELL); cx * CELL < near.right; cx += 1) {
        const box = {
          left: cx * CELL,
          top: cy * CELL,
          right: (cx + 1) * CELL,
          bottom: (cy + 1) * CELL,
        };
        if (!boxesMeet(this.world, box)) {
          continue;
        }
        for (const one of this.cellElements(cx, cy)) {
          if (boxesMeet(one.box, view)) {
            yield one;
          }
        }
      }
    }
  }

  private cellElements(cx: number, cy: number): readonly Element[] {
    const art = this.cell(cx, cy);
    const known = this.ofCell.get(art);
    if (known !== undefined) {
      return known;
    }
    const depth = renderOrder(GROUND_FLOOR);
    const made = art.moving.map((moving, index) =>
      this.element(`${String(cx)},${String(cy)}:${String(index)}`, moving, depth),
    );
    this.ofCell.set(art, made);
    return made;
  }

  private element(id: string, moving: Moving, depth: number): Element {
    return {
      id,
      pivot: moving.pivot,
      moving,
      depth,
      phase: phaseOf(this.seed, moving.pivot),
      box: restingBox(moving),
    };
  }

  /** `moving`'s look baked at the layer's scale and level, the first time it is asked for. */
  private bakedLook({ look, parts, motion }: Moving): Baked | null {
    const known = this.baked.get(look);
    if (known !== undefined) {
      return known;
    }
    if (!parts.some(({ level }) => draws(level, this.finest))) {
      this.baked.set(look, null);
      return null;
    }
    const scale = this.scale * OVERSAMPLE;
    const frames = Array.from({ length: SWAY_FRAMES }, (_, frame) =>
      sheared(parts, frameShear(frame, motion.amplitude)),
    );
    const reach = grownBox(reachOf(frames.flat()), 1);
    const [width, height] = [
      Math.ceil((reach.right - reach.left) * scale),
      Math.ceil((reach.bottom - reach.top) * scale),
    ];
    const key = `env2-motion-${String(this.textures)}`;
    this.textures += 1;
    const texture = this.scene.textures.createCanvas(key, width * SWAY_FRAMES, height);
    if (texture === null) {
      throw new Error("env2: could not create a moving look's texture");
    }
    frames.forEach((drawn, frame) => {
      const left = reach.left - (frame * width) / scale;
      paintBoxOf(texture.context, drawn, { ...reach, left }, scale, this.finest);
      texture.add(String(frame), 0, frame * width, 0, width, height);
    });
    texture.refresh();
    const baked = {
      key,
      origin: { x: (-reach.left * scale) / width, y: (-reach.top * scale) / height },
    };
    this.baked.set(look, baked);
    return baked;
  }

  /** Lets go of every image and baked look. */
  private letGo(): void {
    for (const image of this.images.values()) {
      image.destroy();
    }
    this.images.clear();
    for (const look of this.baked.values()) {
      if (look !== null) {
        this.scene.textures.remove(look.key);
      }
    }
    this.baked.clear();
    this.seen = undefined;
    this.animated = [];
  }
}

/** A look's frame at rest. */
const REST = (SWAY_FRAMES - 1) / 2;

/** Shows `image` at its look's `frame`. */
function pose(image: Phaser.GameObjects.Image, frame: number): void {
  const name = String(frame);
  if (image.frame.name !== name) {
    image.setFrame(name, false, false);
  }
}

const centreOf = (box: Box): Point => ({
  x: (box.left + box.right) / 2,
  y: (box.top + box.bottom) / 2,
});

const sameBox = (a: Box, b: Box): boolean =>
  a.left === b.left && a.top === b.top && a.right === b.right && a.bottom === b.bottom;
