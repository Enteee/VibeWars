import { ASCENT_ACTS, BIOMES, type AscentAct, type Biome } from "@vibewars/game-maps/biomes";

import { bakeBoards, bakeNatural, bakeTile, turned, type TilePixels } from "./bake-tile.js";
import { bakeZoneMaterial, type ZoneBake, type ZoneMaterialArt } from "../zone-material.js";
import { mapVariant } from "./map-variant.js";
import { tonesOf } from "../arena-palette.js";
import {
  BOARDS,
  deckBody,
  stoneDeckBody,
  deckNatural,
  dimmed,
  material,
  retoned,
  type BoardMaterial,
  type DeckTile,
  type Material,
} from "./materials.js";

/**
 * A map's ground, baked (#4309): the stone its walls, decks and pavings
 * are built of (#4310), varied as the map; then its zones' materials
 * (#4311), which take longer and so never hold the stone up. What the
 * worker is asked for and what it posts back. env2 lays the floor.
 */

/** The map whose ground to bake. */
export interface GroundRequest {
  readonly mapId: string;
  readonly biome: Biome;
  /** The Heroes' Ascent act whose tones the stone takes (#3618), if any. */
  readonly ascentAct: AscentAct | null;
  /** Its zones' materials, in the map's order, then its shallow waters' banks. */
  readonly zones: readonly ZoneMaterialArt[];
}

/** A tile and the world units it covers. */
export interface GroundTile {
  readonly pixels: TilePixels;
  readonly scale: number;
}

export interface GroundBake {
  readonly kind: "stone";
  readonly mapId: string;
  /** The biome's built stone (#4310): a wall's top and face, a paving's stones. */
  readonly top: GroundTile;
  readonly face: GroundTile;
  readonly paving: GroundTile;
  /** Each deck top's (#4713): the built stone's, and boards, logs, tiles, earth and snow in the map's tones. */
  readonly decks: Record<DeckTile, GroundTile>;
  /** How long the bake took in the worker, ms. */
  readonly ms: number;
}

/** Each of a request's zones' materials, in its order. */
export interface ZonesBake {
  readonly kind: "zones";
  readonly zones: readonly ZoneBake[];
  /** How long the bake took in the worker, ms. */
  readonly ms: number;
}

/** What the worker is asked: a map's stone, or its zones' materials. */
export type BakeMessage =
  | { readonly kind: "stone"; readonly request: GroundRequest }
  | { readonly kind: "zones"; readonly zones: readonly ZoneMaterialArt[] };

/** Whether `data` is a `BakeMessage`. */
export function isBakeMessage(data: unknown): data is BakeMessage {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { kind, request, zones } = data as Record<string, unknown>;
  return kind === "stone" ? isGroundRequest(request) : kind === "zones" && Array.isArray(zones);
}

function isGroundRequest(data: unknown): data is GroundRequest {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { mapId, biome, ascentAct, zones } = data as Record<string, unknown>;
  return (
    typeof mapId === "string" &&
    typeof biome === "string" &&
    (BIOMES as readonly string[]).includes(biome) &&
    (ascentAct === null ||
      (typeof ascentAct === "string" && (ASCENT_ACTS as readonly string[]).includes(ascentAct))) &&
    Array.isArray(zones)
  );
}

/** Tiles baked this session, by their material: a map played again bakes none. */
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

/** A paving's stones: the wall top at this brightness (study #4291). */
const PAVING_LIFT = 0.62;
/** How far a deck's seed is moved off the top's, so the two do not line up. */
const DECK_SEED = 3;

/** How far each deck material's seed is moved off the map's, so no two line up. */
const BOARD_SEED: Record<BoardMaterial, number> = { plank: 11, log: 13, "roof-tile": 17 };

/** `request`'s stone. Pure but for the tile cache, so the worker and a test run it alike. */
export function bakeGround(request: GroundRequest): GroundBake {
  const started = performance.now();
  const { biome, ascentAct, mapId } = request;
  const variant = mapVariant(mapId);
  const topM = material(biome, "top", variant, ascentAct);
  const tones = tonesOf(biome, ascentAct);
  const boards = (kind: BoardMaterial): GroundTile => {
    const body = deckBody(kind, tones);
    const seed = variant.seed + BOARD_SEED[kind];
    return {
      pixels: cached(`${kind}:${String(body)}:${String(seed)}`, () => bakeBoards(kind, body, seed)),
      scale: BOARDS[kind].scale,
    };
  };
  const deckGround = (kind: "earth" | "snow", seed: number): GroundTile => {
    const shape = deckNatural(kind, tones);
    return {
      pixels: cached(`deck-${JSON.stringify(shape)}:${String(seed)}`, () =>
        bakeNatural(shape, seed),
      ),
      scale: shape.scale,
    };
  };
  const plank = boards("plank");
  const log = boards("log");
  return {
    kind: "stone",
    mapId,
    top: tileOf(topM),
    face: tileOf(material(biome, "face", variant, ascentAct)),
    paving: tileOf(dimmed(topM, PAVING_LIFT, 0)),
    decks: {
      stone: tileOf(retoned(topM, stoneDeckBody(biome, ascentAct), DECK_SEED)),
      plank,
      "plank-turned": { pixels: turned(plank.pixels), scale: plank.scale },
      log,
      "log-turned": { pixels: turned(log.pixels), scale: log.scale },
      "roof-tile": boards("roof-tile"),
      earth: deckGround("earth", variant.seed + 19),
      snow: deckGround("snow", variant.seed + 23),
    },
    ms: performance.now() - started,
  };
}

/** `zones`' materials, in their order. */
export function bakeZones(zones: readonly ZoneMaterialArt[]): ZonesBake {
  const started = performance.now();
  return { kind: "zones", zones: zones.map(bakeZoneMaterial), ms: performance.now() - started };
}

/** What `groundBaker` needs of a `Worker`; a test hands in a fake. */
export interface BakeWorker {
  onmessage: ((event: MessageEvent<GroundBake | ZonesBake>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(data: BakeMessage): void;
}

function createBakeWorker(): BakeWorker {
  return new Worker(new URL("./bake-worker.ts", import.meta.url), { type: "module" });
}

/** What `groundBaker` bakes: a map's stone, and its zones' materials. */
export interface GroundBaker {
  stone(request: GroundRequest): Promise<GroundBake>;
  zones(zones: readonly ZoneMaterialArt[]): Promise<ZonesBake>;
}

/**
 * Bakes grounds in one worker kept for the session, one at a time, in the
 * order asked. A worker error is a bug: it rejects, and the map does not load.
 */
export function groundBaker(
  deps: { createWorker(): BakeWorker } = { createWorker: createBakeWorker },
): GroundBaker {
  let worker: BakeWorker | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  const bake = <T extends GroundBake | ZonesBake>(
    message: BakeMessage,
    posted: (data: GroundBake | ZonesBake) => data is T,
  ): Promise<T> => {
    const next = queue.then(
      () =>
        new Promise<T>((resolve, reject) => {
          worker ??= deps.createWorker();
          worker.onmessage = (event) => {
            if (posted(event.data)) {
              resolve(event.data);
            } else {
              reject(new Error(`ground bake: ${event.data.kind} posted for ${message.kind}`));
            }
          };
          worker.onerror = (event) => {
            reject(new Error(`ground bake failed: ${event.message}`));
          };
          worker.postMessage(message);
        }),
    );
    queue = next.catch(() => undefined);
    return next;
  };
  return {
    stone: (request) =>
      bake({ kind: "stone", request }, (data): data is GroundBake => data.kind === "stone"),
    zones: (zones) =>
      bake({ kind: "zones", zones }, (data): data is ZonesBake => data.kind === "zones"),
  };
}
