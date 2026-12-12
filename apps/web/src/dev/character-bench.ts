import { PROFESSIONS, type ProfessionId } from "@vibewars/game-core";
import { packEmblem } from "@vibewars/game-protocol";

import { presetEmblem, EMBLEM_PRESET_NAMES } from "../render/cape-shape.js";
import { teamColour } from "../render/arena-snapshot.js";
import {
  STACK_BAKE_STEP_MS,
  StackAtlas,
  stackLookKey,
  type AtlasContext,
  type SurfaceFactory,
  type BodyStackLook,
  type StackLook,
} from "../render/stack-atlas.js";
import { CHARACTER_DEFINITIONS, type CharacterDefinitions } from "../render/character/registry.js";

/**
 * `?character-bench` (#4917): the character atlas bake of a full match
 * roster, timed in a real browser with plain canvases standing in for
 * Phaser's textures. `scripts/bench/character-bench.mjs` reads
 * `window.__characterBench`. Dev and bench builds only (main.ts).
 */

/** A pipeline's numbers for the roster. */
export interface PipelineResult {
  readonly pipeline: string;
  /** Distinct looks in the roster, and how many the bake produced a frame for. */
  readonly looks: number;
  readonly baked: number;
  /** The atlas pages (#5142): how many, and each one's `[width, height]`. */
  readonly pages: number;
  readonly dimensions: readonly (readonly [number, number])[];
  /** RGBA bytes over every page. */
  readonly textureBytes: number;
  /**
   * One look baked alone into a fresh atlas, ms on the main thread, in
   * roster order: a character definition's look is drawn in a bake
   * worker (#5071), and only copied onto the atlas here.
   */
  readonly perLookMs: readonly number[];
  /** The median of `perLookMs` over the looks drawn by a character definition, `null` with none. */
  readonly perLookMs2: number | null;
  /** The median of `perLookMs` over the looks drawn by the stacker's slices, `null` with none. */
  readonly perLookMsLegacy: number | null;
  /** Frames the whole roster baked. */
  readonly frames: number;
  /** The whole roster at match start, ms, wall clock: until every look is on the atlas. */
  readonly rosterMs: number;
  /** The whole roster at match start, ms on the main thread (#5071). */
  readonly rosterMainMs: number;
  /** The roster in steps: every task's own duration, ms. */
  readonly stepMs: readonly number[];
  /** The step bound the bake promises, ms. */
  readonly stepBoundMs: number;
}

/** What the page puts on `window.__characterBench`. */
export interface CharacterBench {
  readonly pipelines: readonly PipelineResult[];
}

/**
 * 8 professions a side, in both team colours, emblems on; one tall heavy
 * body each side. The 16 seats go round the professions with a character
 * definition first, then the others, in `PROFESSIONS` order (#5067):
 * the enemy side carries on where the ally side stopped, so every
 * definition is seated, armed with its signature loadout (#4919, #5035),
 * even when there are more than 8 (#5176). The legacy pipeline bakes it
 * as `slicesOf` has it.
 */
export function rosterLooks(): readonly BodyStackLook[] {
  const professions = Object.keys(PROFESSIONS) as ProfessionId[];
  const order = [
    ...professions.filter((p) => CHARACTER_DEFINITIONS.has(p)),
    ...professions.filter((p) => !CHARACTER_DEFINITIONS.has(p)),
  ];
  // Twice round: 10 professions cover the 16 seats.
  const seats = [...order, ...order];
  return (["ally", "enemy"] as const).flatMap((team, side) =>
    seats.slice(side * 8, side * 8 + 8).map((primary, index): BodyStackLook => {
      const emblem = EMBLEM_PRESET_NAMES[index % EMBLEM_PRESET_NAMES.length] ?? "cross";
      return {
        kind: "body",
        body: teamColour(team),
        cape: {
          main: team === "ally" ? 0x203050 : 0x502030,
          trim: 0xc0a060,
          emblem: packEmblem(presetEmblem(emblem)),
          palette: [0xe0d080],
        },
        emblemFrame: { colour: "trim", studs: false },
        primary,
        secondary: professions[(index + 1) % professions.length],
        physique:
          index === 0
            ? { height: "tall", build: "heavy" }
            : index === 1
              ? { height: "short", build: "lean" }
              : { height: "average", build: "average" },
        // A definition's signature loadout is baked into its figure (#4919, #5035).
        armed: CHARACTER_DEFINITIONS.has(primary),
      };
    }),
  );
}

interface Counting {
  readonly create: SurfaceFactory<AtlasContext>;
  /** The surfaces made and not destroyed: the atlas's pages (#5142), by key. */
  readonly pages: Map<string, readonly [number, number]>;
  /** Frames added to every surface made. */
  readonly frames: () => number;
}

/** A surface factory over plain canvases, counting what it makes. */
function canvases(): Counting {
  const pages = new Map<string, readonly [number, number]>();
  let made = 0;
  let frames = 0;
  return {
    pages,
    frames: () => frames,
    create: (width, height) => {
      made += 1;
      const key = `bench-${String(made)}`;
      pages.set(key, [width, height]);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("character-bench: no 2d context");
      }
      const bake: AtlasContext = context;
      return {
        key,
        context: bake,
        addFrame: () => {
          frames += 1;
        },
        refresh: () => undefined,
        refreshRect: () => undefined,
        destroy: () => {
          pages.delete(key);
        },
      };
    },
  };
}

/**
 * The figure atlas (`StackAtlas`) measured on `looks` as `pipeline`,
 * baking through `definitions`: the stacker's slices alone, or the
 * hook's character definitions where they have one (#4918).
 */
async function stackAtlas(
  pipeline: string,
  definitions: CharacterDefinitions,
  looks: readonly StackLook[],
): Promise<PipelineResult> {
  const keys = new Set(looks.map(stackLookKey));
  if (keys.size !== looks.length) {
    throw new Error(
      `character-bench: ${String(keys.size)} distinct looks in ${String(looks.length)}`,
    );
  }
  const perLookMs: number[] = [];
  for (const look of looks) {
    const alone = new StackAtlas(
      canvases().create,
      (task) => {
        task();
      },
      () => performance.now(),
      definitions,
    );
    await alone.bake([look]);
    perLookMs.push(alone.busyMs);
    // Its images closed, so the roster's bake draws it anew.
    alone.destroy();
  }
  const surfaces = canvases();
  const atlas = new StackAtlas(
    surfaces.create,
    (task) => {
      task();
    },
    () => performance.now(),
    definitions,
  );
  const start = performance.now();
  await atlas.bake(looks);
  const rosterMs = performance.now() - start;
  const rosterMainMs = atlas.busyMs;

  const stepped = canvases();
  const stepMs: number[] = [];
  const steps = new StackAtlas(
    stepped.create,
    (task) => {
      setTimeout(() => {
        const began = performance.now();
        task();
        stepMs.push(performance.now() - began);
      }, 0);
    },
    () => performance.now(),
    definitions,
  );
  await steps.bakeInSteps(looks);
  const drawnBy2 = looks.map(
    (look) => look.kind === "body" && look.primary !== undefined && definitions.has(look.primary),
  );
  return {
    pipeline,
    looks: keys.size,
    baked: looks.filter((look) => atlas.frame(look, 0, "stand") !== undefined).length,
    pages: surfaces.pages.size,
    dimensions: [...surfaces.pages.values()],
    textureBytes: [...surfaces.pages.values()].reduce(
      (sum, [width, height]) => sum + width * height * 4,
      0,
    ),
    perLookMs,
    perLookMs2: median(perLookMs.filter((_, index) => drawnBy2[index] === true)),
    perLookMsLegacy: median(perLookMs.filter((_, index) => drawnBy2[index] === false)),
    frames: surfaces.frames(),
    rosterMs,
    rosterMainMs,
    stepMs,
    stepBoundMs: STACK_BAKE_STEP_MS,
  };
}

/**
 * `looks` as the stacker's slices can draw them (#5067): a primary with a
 * character definition has no outfit of slices, so its seat wears the
 * stacker's default one. Seats, teams, physiques and `armed` stay.
 */
export function slicesOf(looks: readonly BodyStackLook[]): readonly BodyStackLook[] {
  return looks.map((look) =>
    look.primary !== undefined && CHARACTER_DEFINITIONS.has(look.primary)
      ? { ...look, primary: undefined }
      : look,
  );
}

/** The median of `values`, `null` when there are none. */
function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

/** Bake the roster with every pipeline, and publish the numbers. */
export async function showCharacterBench(): Promise<void> {
  const looks = rosterLooks();
  const pipelines = [
    await stackAtlas("stack-atlas", new Map(), slicesOf(looks)),
    await stackAtlas("character-2", CHARACTER_DEFINITIONS, looks),
  ];
  const result: CharacterBench = { pipelines };
  Object.assign(window, { __characterBench: result });
}
