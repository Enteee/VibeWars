import { afterEach, describe, expect, it, vi } from "vitest";
import { PROFESSIONS } from "@vibewars/game-core";

import { teamColour } from "../render/arena-snapshot.js";
import type * as stackAtlas from "../render/stack-atlas.js";
import { stackLookKey, type StackLook } from "../render/stack-atlas.js";
import { CHARACTER_DEFINITIONS, type CharacterDefinitions } from "../render/character/registry.js";
import {
  REFERENCE_PIPELINE,
  referenceLooks,
  rosterLooks,
  showCharacterBench,
  type CharacterBench,
} from "./character-bench.js";

/** Every atlas the bench made, by what it was asked to bake, in order. */
const atlases: { readonly definitions: CharacterDefinitions; readonly baked: StackLook[] }[] = [];

vi.mock("../render/stack-atlas.js", async (actual) => {
  const real = await actual<typeof stackAtlas>();
  /** An atlas that bakes nothing: it notes the looks and has a frame for each. */
  class NotingAtlas {
    private readonly noted: { readonly definitions: CharacterDefinitions; baked: StackLook[] };
    public readonly busyMs = 1;
    public constructor(
      _create: unknown,
      _queue: unknown,
      _now: unknown,
      definitions: CharacterDefinitions,
    ) {
      this.noted = { definitions, baked: [] };
      atlases.push(this.noted);
    }
    public bake(looks: readonly StackLook[]): Promise<void> {
      this.noted.baked.push(...looks);
      return Promise.resolve();
    }
    public bakeInSteps(looks: readonly StackLook[]): Promise<void> {
      return this.bake(looks);
    }
    public frame(look: StackLook): object | undefined {
      return this.noted.baked.includes(look) ? {} : undefined;
    }
    public destroy(): void {
      // Nothing held.
    }
  }
  return { ...real, StackAtlas: NotingAtlas };
});

describe("rosterLooks (#5067)", () => {
  it("seats every profession with a character definition, armed, in 16 distinct looks (#5176)", () => {
    const looks = rosterLooks();
    expect(looks).toHaveLength(16);
    expect(new Set(looks.map(stackLookKey)).size).toBe(16);
    for (const profession of CHARACTER_DEFINITIONS.keys()) {
      expect(looks.some((look) => look.primary === profession)).toBe(true);
    }
    for (const look of looks) {
      const defined = look.primary !== undefined && CHARACTER_DEFINITIONS.has(look.primary);
      expect(look.armed, look.primary).toBe(defined);
    }
  });

  it("goes round the professions, the enemy side carrying on where the ally side stopped (#5176)", () => {
    const primaries = rosterLooks().map((look) => look.primary);
    const professions = Object.keys(PROFESSIONS);
    expect(new Set(primaries.slice(0, 8)).size).toBe(8);
    expect(new Set(primaries.slice(8)).size).toBe(8);
    expect(new Set(primaries)).toEqual(new Set(professions));
  });
});

describe("referenceLooks (#5182)", () => {
  it("is 16 unarmed Warriors with no cape, no emblem and the default body, 8 a team", () => {
    const looks = referenceLooks();
    expect(looks).toHaveLength(16);
    for (const look of looks) {
      expect({ ...look, body: 0 }).toEqual({
        kind: "body",
        body: 0,
        cape: undefined,
        emblemFrame: undefined,
        primary: "warrior",
        secondary: undefined,
        physique: { height: "average", build: "average" },
        armed: false,
      });
    }
    expect(looks.filter((look) => look.body === teamColour("ally"))).toHaveLength(8);
    expect(looks.filter((look) => look.body === teamColour("enemy"))).toHaveLength(8);
  });
});

describe("showCharacterBench (#5182)", () => {
  afterEach(() => {
    atlases.length = 0;
    vi.unstubAllGlobals();
  });

  it("bakes a warm-up, then the reference, then the roster, all with Character 2.0, and publishes both", async () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("document", { createElement: () => ({ getContext: () => ({}) }) });
    await showCharacterBench();
    const bench = (globalThis.window as unknown as { __characterBench: CharacterBench })
      .__characterBench;
    expect(bench.pipelines.map(({ pipeline }) => pipeline)).toEqual([
      REFERENCE_PIPELINE,
      "character-2",
    ]);
    const [baseline, current] = bench.pipelines;
    // The reference: two looks, one a team colour, each timed 8 times alone.
    expect([baseline?.looks, baseline?.baked, baseline?.perLookMs.length]).toEqual([2, 2, 16]);
    expect([current?.looks, current?.baked, current?.perLookMs.length]).toEqual([16, 16, 16]);
    for (const made of atlases) {
      expect(made.definitions).toBe(CHARACTER_DEFINITIONS);
    }
    // A warm-up, then each roster's looks alone, whole and in steps.
    const ofReference = new Set(referenceLooks().map(stackLookKey));
    const ofRoster = new Set(rosterLooks().map(stackLookKey));
    const roster = (made: (typeof atlases)[number]) =>
      made.baked.every((look) => ofRoster.has(stackLookKey(look)));
    const reference = (made: (typeof atlases)[number]) =>
      made.baked.every((look) => ofReference.has(stackLookKey(look)));
    expect(atlases).toHaveLength(1 + 18 + 18);
    expect(atlases.slice(0, 19).every(reference)).toBe(true);
    expect(atlases.slice(19).every(roster)).toBe(true);
  });
});
