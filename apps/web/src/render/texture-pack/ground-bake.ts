import { ASCENT_ACTS, BIOMES, type AscentAct, type Biome } from "@vibewars/game-maps/schema";

import {
  bakeCoverMask,
  bakeNatural,
  bakeTile,
  type CoverMask,
  type TilePixels,
} from "./bake-tile.js";
import type { MapLook } from "../arena-palette.js";
import { mapVariant } from "./map-variant.js";
import { COVER, NATURAL, dimmed, material, type Material } from "./materials.js";

/**
 * A map's ground, baked (#4309): its biome's floor tile varied as the map,
 * its two natural covers and where they lie, and the stone its walls,
 * decks and pavings are built of (#4310). What the worker is asked for
 * and what it posts back.
 */

/** The map whose ground to bake. */
export interface GroundRequest {
  readonly mapId: string;
  readonly biome: Biome;
  /** The Heroes' Ascent act whose tones the floor takes (#3618), if any. */
  readonly ascentAct: AscentAct | null;
  readonly width: number;
  readonly height: number;
}

/** The ground of map `mapId`, drawn in `look` over an arena of `size`. */
export function groundRequest(
  mapId: string,
  look: MapLook,
  size: { readonly width: number; readonly height: number },
): GroundRequest {
  return {
    mapId,
    biome: look.biome,
    ascentAct: look.ascentAct,
    width: size.width,
    height: size.height,
  };
}

/** A tile and the world units it covers. */
export interface GroundTile {
  readonly pixels: TilePixels;
  readonly scale: number;
}

export interface GroundBake {
  readonly mapId: string;
  readonly floor: GroundTile;
  /** The biome's first natural cover, and its second (`COVER`). */
  readonly coverA: GroundTile;
  readonly coverB: GroundTile;
  readonly mask: CoverMask;
  /** The biome's built stone (#4310): a wall's top and face, a deck's top, a paving's stones. */
  readonly top: GroundTile;
  readonly face: GroundTile;
  readonly deck: GroundTile;
  readonly paving: GroundTile;
  /** How long the bake took in the worker, ms. */
  readonly ms: number;
}

/** Whether `data` is a `GroundRequest`. */
export function isGroundRequest(data: unknown): data is GroundRequest {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { mapId, biome, ascentAct, width, height } = data as Record<string, unknown>;
  return (
    typeof mapId === "string" &&
    typeof biome === "string" &&
    (BIOMES as readonly string[]).includes(biome) &&
    (ascentAct === null ||
      (typeof ascentAct === "string" && (ASCENT_ACTS as readonly string[]).includes(ascentAct))) &&
    typeof width === "number" &&
    typeof height === "number"
  );
}

/** Tiles baked this session, by their material: a map played again bakes only its mask. */
const tiles = new Map<string, TilePixels>();

function cached(key: string, bake: () => TilePixels): TilePixels {
  let pixels = tiles.get(key);
  if (pixels === undefined) {
    pixels = bake();
    tiles.set(key, pixels);
  }
  return pixels;
}

const tileOf = (m: Material): GroundTile => ({
  pixels: cached(JSON.stringify(m), () => bakeTile(m)),
  scale: m.scale,
});

/** A deck's top and a paving's stones: the wall top at this brightness (study #4291). */
const DECK_LIFT = 0.5;
const PAVING_LIFT = 0.62;
/** How far a deck's seed is moved off the top's, so the two do not line up. */
const DECK_SEED = 3;

/** `request`'s ground. Pure but for the tile cache, so the worker and a test run it alike. */
export function bakeGround(request: GroundRequest): GroundBake {
  const started = performance.now();
  const { biome, ascentAct, mapId } = request;
  const variant = mapVariant(mapId);
  const topM = material(biome, "top", variant, ascentAct);
  const cover = COVER[biome];
  const natural = (kind: keyof typeof NATURAL, seed: number): GroundTile => ({
    pixels: cached(`${kind}:${String(seed)}`, () => bakeNatural(NATURAL[kind], seed)),
    scale: NATURAL[kind].scale,
  });
  const floor = tileOf(material(biome, "floor", variant, ascentAct));
  const coverA = natural(cover.a, variant.seed);
  const coverB = natural(cover.b, variant.seed + 1);
  const mask = bakeCoverMask(biome, variant.seed, request.width, request.height);
  return {
    mapId,
    floor,
    coverA,
    coverB,
    mask,
    top: tileOf(topM),
    face: tileOf(material(biome, "face", variant, ascentAct)),
    deck: tileOf(dimmed(topM, DECK_LIFT, DECK_SEED)),
    paving: tileOf(dimmed(topM, PAVING_LIFT, 0)),
    ms: performance.now() - started,
  };
}

/** What `groundBaker` needs of a `Worker`; a test hands in a fake. */
export interface BakeWorker {
  onmessage: ((event: MessageEvent<GroundBake>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(data: GroundRequest): void;
}

function createBakeWorker(): BakeWorker {
  return new Worker(new URL("./bake-worker.ts", import.meta.url), { type: "module" });
}

/**
 * Bakes grounds in one worker kept for the session, one at a time, in the
 * order asked. A worker error is a bug: it rejects, and there is no flat floor.
 */
export function groundBaker(
  deps: { createWorker(): BakeWorker } = { createWorker: createBakeWorker },
): (request: GroundRequest) => Promise<GroundBake> {
  let worker: BakeWorker | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  return (request) => {
    const next = queue.then(
      () =>
        new Promise<GroundBake>((resolve, reject) => {
          worker ??= deps.createWorker();
          worker.onmessage = (event) => {
            resolve(event.data);
          };
          worker.onerror = (event) => {
            reject(new Error(`ground bake failed: ${event.message}`));
          };
          worker.postMessage(request);
        }),
    );
    queue = next.catch(() => undefined);
    return next;
  };
}
