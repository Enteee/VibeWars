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
/** World units past the view an element is shown ahead, so a walking camera shows anew only every so often. */
const SHOWN_MARGIN = 96;
/** Looks baked by every layer so far: the texture manager is the game's, not a layer's. */
let texturesMade = 0;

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
  /** Its texture's w × h × 4. */
  readonly bytes: number;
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
  /**
   * Images of an older scale or level standing in, by element, until
   * their element's rebake shows; and their looks, let go once the view
   * has every look rebaked (#5096).
   */
  private readonly standIns = new Map<string, Phaser.GameObjects.Image>();
  private readonly staleLooks: Baked[] = [];
  private scale = 0;
  private finest: DetailLevel = "form";
  private bytes = 0;
  private still = false;
  /** The box last shown, the view grown by `SHOWN_MARGIN`, and the elements in it that move. */
  private seen: Box | undefined;
  private animated: readonly Element[] = [];

  private readonly scene: Phaser.Scene;
  /** A cell's art, if dealt or there is time to deal it before the deadline. */
  private readonly cell: (cx: number, cy: number, deadline: number) => CellArt | undefined;
  private readonly world: Box;
  private readonly seed: number;
  private readonly budget: number;

  public constructor(
    scene: Phaser.Scene,
    composition: Composition,
    cell: (cx: number, cy: number, deadline: number) => CellArt | undefined,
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

  /**
   * Shows what moves in `view`, baked at `scale` up to `finest`, posed
   * at `seconds`, baking new looks only until `deadline`, a
   * `performance.now()`. Whether a look in view is still to bake.
   */
  public update(
    view: Box,
    scale: number,
    finest: DetailLevel,
    seconds: number,
    reducedMotion: boolean,
    deadline: number,
  ): boolean {
    if (scale !== this.scale || finest !== this.finest) {
      this.standIn();
      this.scale = scale;
      this.finest = finest;
    }
    // A view inside the box last shown shows nothing new: a walking
    // camera's frame makes nothing (#4932).
    if (this.seen === undefined || !holds(this.seen, view)) {
      this.show(grownBox(view, SHOWN_MARGIN), deadline);
    }
    const pending = this.seen === undefined;
    if (reducedMotion) {
      if (!this.still) {
        for (const image of this.images.values()) {
          pose(image, REST);
        }
        this.still = true;
      }
      return pending;
    }
    this.still = false;
    for (const one of this.animated) {
      const image = this.images.get(one.id);
      if (image !== undefined) {
        const { motion } = one.moving;
        pose(image, frameAt(poseAt(motion, one.phase, seconds, false), motion.amplitude));
      }
    }
    return pending;
  }

  public destroy(): void {
    this.letGo();
  }

  /** The live textures of the looks baked, w × h × 4. */
  public textureBytes(): number {
    return this.bytes;
  }

  /**
   * Makes an image at rest for each element in `view`, lets go of those
   * of elements no longer in it, and picks the ones that move. A look not
   * yet baked by `deadline` waits for a later frame, which shows again.
   */
  private show(view: Box, deadline: number): void {
    const { elements: inView, complete: dealt } = this.shownElements(view, deadline);
    const wanted = new Set(inView.map(({ id }) => id));
    for (const images of [this.images, this.standIns]) {
      for (const [id, image] of images) {
        if (!wanted.has(id)) {
          image.destroy();
          images.delete(id);
        }
      }
    }
    let complete = dealt;
    for (const one of inView) {
      if (this.images.has(one.id)) {
        continue;
      }
      if (!this.baked.has(one.moving.look) && performance.now() > deadline) {
        complete = false;
        continue;
      }
      const look = this.bakedLook(one.moving);
      // Its rebake shows from this frame on, so its stand-in goes.
      this.standIns.get(one.id)?.destroy();
      this.standIns.delete(one.id);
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
    this.seen = complete ? view : undefined;
    if (complete) {
      this.dropStandIns();
    }
    this.animated = pick(
      inView.filter(
        ({ id, moving }) => this.images.has(id) && draws(moving.motion.movesFrom, this.finest),
      ),
      centreOf(view),
      this.budget,
    );
  }

  /**
   * The elements whose art at rest reaches `view`, of the cells dealt by
   * `deadline`: whether none is missing.
   */
  private shownElements(view: Box, deadline: number): { elements: Element[]; complete: boolean } {
    const elements = this.standing.filter((one) => boxesMeet(one.box, view));
    let complete = true;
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
        const art = this.cell(cx, cy, deadline);
        if (art === undefined) {
          complete = false;
          continue;
        }
        for (const one of this.cellElements(art, cx, cy)) {
          if (boxesMeet(one.box, view)) {
            elements.push(one);
          }
        }
      }
    }
    return { elements, complete };
  }

  private cellElements(art: CellArt, cx: number, cy: number): readonly Element[] {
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
    const key = `env2-motion-${String(texturesMade)}`;
    texturesMade += 1;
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
    const bytes = width * SWAY_FRAMES * height * 4;
    this.bytes += bytes;
    const baked = {
      key,
      bytes,
      origin: { x: (-reach.left * scale) / width, y: (-reach.top * scale) / height },
    };
    this.baked.set(look, baked);
    return baked;
  }

  /**
   * Makes the images shown stand in, at rest, until their elements'
   * looks rebake at a new scale or level (#5096). An element already
   * standing in keeps its older stand-in: it holds one at most.
   */
  private standIn(): void {
    for (const [id, image] of this.images) {
      if (this.standIns.has(id)) {
        image.destroy();
      } else {
        pose(image, REST);
        this.standIns.set(id, image);
      }
    }
    this.images.clear();
    for (const look of this.baked.values()) {
      if (look !== null) {
        this.staleLooks.push(look);
      }
    }
    this.baked.clear();
    this.seen = undefined;
    this.animated = [];
  }

  /** Lets go of the stand-ins and their looks. */
  private dropStandIns(): void {
    for (const image of this.standIns.values()) {
      image.destroy();
    }
    this.standIns.clear();
    for (const look of this.staleLooks.splice(0)) {
      this.scene.textures.remove(look.key);
      this.bytes -= look.bytes;
    }
  }

  /** Lets go of every image and baked look. */
  private letGo(): void {
    this.standIn();
    this.dropStandIns();
  }
}

/** A look's frame at rest. */
const REST = (SWAY_FRAMES - 1) / 2;

/** Each frame's name, made once rather than every frame. */
const FRAME_NAMES = Array.from({ length: SWAY_FRAMES }, (_, frame) => String(frame));

/** Shows `image` at its look's `frame`. */
function pose(image: Phaser.GameObjects.Image, frame: number): void {
  const name = FRAME_NAMES[frame] ?? String(frame);
  if (image.frame.name !== name) {
    image.setFrame(name, false, false);
  }
}

const centreOf = (box: Box): Point => ({
  x: (box.left + box.right) / 2,
  y: (box.top + box.bottom) / 2,
});

/** Whether `outer` holds all of `inner`. */
const holds = (outer: Box, inner: Box): boolean =>
  outer.left <= inner.left &&
  outer.top <= inner.top &&
  outer.right >= inner.right &&
  outer.bottom >= inner.bottom;
