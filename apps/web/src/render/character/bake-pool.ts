import { isProfessionId } from "@vibewars/game-core";
import { BUILDS, HEIGHTS } from "@vibewars/game-protocol";

import type { BodyStackLook, CreatureStackLook, PaintedRow, StackLook } from "../stack-atlas.js";
import { CREATURE_DEFINITIONS } from "./registry.js";

/**
 * Character 2.0 bakes off the main thread (#5071): a pool of workers each
 * draws a look's rows on an `OffscreenCanvas` (`bake-worker.ts`) and posts
 * them back as images, several looks at once. The main thread only copies
 * the frames onto the atlas.
 */

/**
 * What the atlas asks a worker for: `look`'s rows, a body's or a
 * creature's (#5191), `key` its `stackLookKey`.
 */
export interface LookMessage {
  readonly kind: "look";
  readonly key: string;
  readonly look: StackLook;
}

/** What a worker posts back: `key`'s rows, drawn, and the ms it took. */
export interface LookBake {
  readonly kind: "look";
  readonly key: string;
  readonly rows: readonly PaintedRow<ImageBitmap>[];
  readonly ms: number;
}

/** Whether `data` is a `LookMessage`: what the worker checks every message against. */
export function isLookMessage(data: unknown): data is LookMessage {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { kind, key, look } = data as Record<string, unknown>;
  return kind === "look" && typeof key === "string" && (isBodyLook(look) || isCreatureLook(look));
}

/** Whether `data` is a creature look a character definition draws (#5191): no other is baked here. */
function isCreatureLook(data: unknown): data is CreatureStackLook {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { kind, look } = data as Record<string, unknown>;
  return kind === "creature" && [...CREATURE_DEFINITIONS.keys()].some((drawn) => drawn === look);
}

function isBodyLook(data: unknown): data is BodyStackLook {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { kind, body, cape, emblemFrame, primary, secondary, physique, armed } = data as Record<
    string,
    unknown
  >;
  return (
    kind === "body" &&
    typeof body === "number" &&
    (cape === undefined || isCape(cape)) &&
    (emblemFrame === undefined || isEmblemFrame(emblemFrame)) &&
    (primary === undefined || isProfessionId(primary)) &&
    (secondary === undefined || isProfessionId(secondary)) &&
    isPhysique(physique) &&
    typeof armed === "boolean"
  );
}

/** A cape as the worker paints it: its colours, and its emblem's grid and palette (#5121). */
function isCape(data: unknown): boolean {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { main, trim, emblem, palette } = data as Record<string, unknown>;
  return (
    typeof main === "number" &&
    typeof trim === "number" &&
    typeof emblem === "string" &&
    Array.isArray(palette) &&
    palette.every((colour) => typeof colour === "number")
  );
}

/** An emblem frame (#3581) as the worker paints it round the emblem (#5121). */
function isEmblemFrame(data: unknown): boolean {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { colour, studs } = data as Record<string, unknown>;
  return (colour === "trim" || typeof colour === "number") && typeof studs === "boolean";
}

function isPhysique(data: unknown): boolean {
  if (typeof data !== "object" || data === null) {
    return false;
  }
  const { height, build } = data as Record<string, unknown>;
  return (
    (HEIGHTS as readonly unknown[]).includes(height) &&
    (BUILDS as readonly unknown[]).includes(build)
  );
}

/** What the pool needs of a `Worker`; a test hands in a fake. */
export interface LookWorker {
  onmessage: ((event: MessageEvent<LookBake>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  postMessage(data: LookMessage): void;
}

function createLookWorker(): LookWorker {
  if (typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined") {
    throw new Error(
      "Character 2.0 figures bake in a Web Worker on an OffscreenCanvas, and this browser has neither",
    );
  }
  return new Worker(new URL("./bake-worker.ts", import.meta.url), { type: "module" });
}

/**
 * How many workers bake at once on a machine with `cores` logical cores:
 * one core left to the main thread, at most four.
 */
export function poolSize(cores: number): number {
  return Math.min(4, Math.max(1, cores - 1));
}

/** Bakes looks' rows in workers, shared by every atlas that asks. */
export interface CharacterBaker {
  /**
   * `look`'s rows, `key` its `stackLookKey`. A look asked for again
   * while it is held shares its bake: each ask holds it once more.
   * Rejects when its worker fails.
   */
  bake(key: string, look: StackLook): Promise<LookBake>;
  /** Let go of one hold on `key`: with none left, its images are closed. */
  release(key: string): void;
}

interface Job {
  readonly message: LookMessage;
  resolve(bake: LookBake): void;
  reject(error: Error): void;
}

interface Held {
  holds: number;
  readonly bake: Promise<LookBake>;
}

/**
 * A pool of `poolSize(cores)` workers, made as they are first needed and
 * kept for the session, each baking one look at a time, the rest queued
 * in the order asked. A worker error is a bug: it rejects that look's
 * bake, and the worker bakes on.
 */
export function characterBaker(
  deps: { createWorker(): LookWorker; readonly cores: number } = {
    createWorker: createLookWorker,
    cores: navigator.hardwareConcurrency,
  },
): CharacterBaker {
  const size = poolSize(deps.cores);
  const idle: LookWorker[] = [];
  const queue: Job[] = [];
  const held = new Map<string, Held>();
  let made = 0;
  const next = (worker: LookWorker): void => {
    const job = queue.shift();
    if (job === undefined) {
      worker.onmessage = null;
      worker.onerror = null;
      idle.push(worker);
    } else {
      run(worker, job);
    }
  };
  const run = (worker: LookWorker, job: Job): void => {
    worker.onmessage = (event) => {
      if (event.data.key === job.message.key) {
        job.resolve(event.data);
      } else {
        job.reject(new Error(`character bake: ${event.data.key} posted for ${job.message.key}`));
      }
      next(worker);
    };
    worker.onerror = (event) => {
      job.reject(new Error(`character bake of ${job.message.key} failed: ${event.message}`));
      next(worker);
    };
    worker.postMessage(job.message);
  };
  const dispatch = (job: Job): void => {
    let worker = idle.pop();
    if (worker === undefined && made < size) {
      worker = deps.createWorker();
      made += 1;
    }
    if (worker === undefined) {
      queue.push(job);
      return;
    }
    run(worker, job);
  };
  return {
    bake(key, look) {
      const holding = held.get(key);
      if (holding !== undefined) {
        holding.holds += 1;
        return holding.bake;
      }
      const bake = new Promise<LookBake>((resolve, reject) => {
        dispatch({ message: { kind: "look", key, look }, resolve, reject });
      });
      const entry: Held = { holds: 1, bake };
      held.set(key, entry);
      // A failed bake is not kept: the next ask bakes it again.
      void bake.catch(() => {
        if (held.get(key) === entry) {
          held.delete(key);
        }
      });
      return bake;
    },
    release(key) {
      const entry = held.get(key);
      if (entry === undefined) {
        return;
      }
      entry.holds -= 1;
      if (entry.holds > 0) {
        return;
      }
      held.delete(key);
      void entry.bake.then(
        (baked) => {
          for (const row of baked.rows) {
            row.image.close();
          }
        },
        () => undefined,
      );
    },
  };
}

let session: CharacterBaker | undefined;

/** The page's one pool (#5071): every atlas of the session bakes through it. */
export function sessionBaker(): CharacterBaker {
  session ??= characterBaker();
  return session;
}
