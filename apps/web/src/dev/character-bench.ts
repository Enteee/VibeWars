import { PROFESSIONS, type ProfessionId } from "@vibewars/game-core";
import { packEmblem } from "@vibewars/game-protocol";

import { presetEmblem, EMBLEM_PRESET_NAMES } from "../render/cape-shape.js";
import { teamColour } from "../render/arena-snapshot.js";
import {
  STACK_BAKE_STEP_MS,
  StackAtlas,
  stackLookKey,
  type SurfaceFactory,
  type BodyStackLook,
  type StackLook,
} from "../render/stack-atlas.js";
import type { VectorContext } from "../render/character/vector-render.js";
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
  readonly textures: number;
  /** Per texture, `[width, height]`. */
  readonly dimensions: readonly (readonly [number, number])[];
  /** RGBA bytes over every texture. */
  readonly textureBytes: number;
  /** One look baked alone into a fresh atlas, ms, in roster order. */
  readonly perLookMs: readonly number[];
  /** The whole roster at match start, ms. */
  readonly rosterMs: number;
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
 * body each side. The seats are the first seven professions and the
 * Dervish, the Warrior and the Dervish drawn by their character
 * definitions (#4919, #5035). For the legacy atlas, `slicesOnly`, which
 * draws neither, the first eight professions without a definition, so
 * both bake as many looks.
 */
export function rosterLooks(slicesOnly = false): readonly BodyStackLook[] {
  const professions = Object.keys(PROFESSIONS) as ProfessionId[];
  const seated: ProfessionId[] = slicesOnly
    ? professions.filter((p) => !CHARACTER_DEFINITIONS.has(p)).slice(0, 8)
    : [...professions.slice(0, 7), "dervish"];
  return (["ally", "enemy"] as const).flatMap((team) =>
    seated.map((primary, index): BodyStackLook => {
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
        armed: !slicesOnly && CHARACTER_DEFINITIONS.has(primary),
      };
    }),
  );
}

interface Counting {
  readonly create: SurfaceFactory<VectorContext>;
  readonly sizes: [number, number][];
}

/** A surface factory over plain canvases, counting what it makes. */
function canvases(): Counting {
  const sizes: [number, number][] = [];
  return {
    sizes,
    create: (width, height) => {
      sizes.push([width, height]);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context === null) {
        throw new Error("character-bench: no 2d context");
      }
      const bake: VectorContext = context;
      return {
        context: bake,
        addFrame: () => undefined,
        refresh: () => undefined,
        refreshRect: () => undefined,
        destroy: () => undefined,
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
  const perLookMs = looks.map((look) => {
    const alone = new StackAtlas(
      canvases().create,
      (task) => {
        task();
      },
      () => performance.now(),
      definitions,
    );
    const start = performance.now();
    alone.bake([look]);
    return performance.now() - start;
  });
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
  atlas.bake(looks);
  const rosterMs = performance.now() - start;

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
  return {
    pipeline,
    looks: keys.size,
    baked: looks.filter((look) => atlas.frame(look, 0, "stand") !== undefined).length,
    textures: surfaces.sizes.length,
    dimensions: surfaces.sizes,
    textureBytes: surfaces.sizes.reduce((sum, [width, height]) => sum + width * height * 4, 0),
    perLookMs,
    rosterMs,
    stepMs,
    stepBoundMs: STACK_BAKE_STEP_MS,
  };
}

/** Bake the roster with every pipeline, and publish the numbers. */
export async function showCharacterBench(): Promise<void> {
  const looks = rosterLooks();
  const pipelines = [
    await stackAtlas("stack-atlas", new Map(), rosterLooks(true)),
    await stackAtlas("character-2", CHARACTER_DEFINITIONS, looks),
  ];
  const result: CharacterBench = { pipelines };
  Object.assign(window, { __characterBench: result });
}
