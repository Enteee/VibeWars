import blackwaterFord from "@vibewars/game-maps/maps/blackwater-ford/map.json" with { type: "json" };
import crossroads from "@vibewars/game-maps/maps/arena-crossroads/map.json" with { type: "json" };
import jungleRuins from "@vibewars/game-maps/maps/jungle-ruins/map.json" with { type: "json" };
import { ASCENT_ACTS, BIOMES, type Biome } from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import { relativeLuminance } from "../../luminance.test-support.js";
import { material } from "../../texture-pack/materials.js";
import type { Placed } from "../../vector/display-list.js";
import { seededRandom, type Point } from "../../vector/path.js";
import { ZONE_LOOK } from "../../zone-look.js";
import { surface } from "../components/surface.js";
import { envLight } from "../lighting/light.js";
import {
  ACT_DEFINITIONS,
  BIOME_DEFINITIONS,
  deckMaterial,
  groundMaterial,
  pavingMaterial,
  stairMaterial,
  wallMaterial,
} from "./biomes.js";
import { LAVA_STREAM, MATERIALS, type MaterialId } from "./library.js";
import { transitionRule } from "./transitions.js";
import type { Material } from "./material.js";

const IDS = Object.keys(MATERIALS) as MaterialId[];
const SQUARE: readonly Point[] = [
  { x: 0, y: 0 },
  { x: 160, y: 0 },
  { x: 160, y: 160 },
  { x: 0, y: 160 },
];

/** `m` laid over the same square from the same seed, as text. */
function swatch(m: Material): string {
  const out: Placed[] = [];
  surface(out, SQUARE, m, seededRandom("swatch"), false, envLight(undefined));
  return JSON.stringify(out);
}

/** The contrast between `tones`' lightest and darkest, as WCAG has it. */
function spread(tones: readonly number[]): number {
  const lum = tones.map(relativeLuminance);
  return (Math.max(...lum) + 0.05) / (Math.min(...lum) + 0.05);
}

/**
 * How far `m`'s lit tones rise over its base (#5037): the WCAG contrast
 * of the lightest of its highlight and secondary tones against its base.
 */
function lightSpread(m: Material): number {
  const lightest = Math.max(...[m.highlight, ...m.secondary].map(relativeLuminance));
  return (lightest + 0.05) / (relativeLuminance(m.base) + 0.05);
}

/**
 * The most a material's body may spread (§9): under the 3:1 a signal
 * needs, so nothing under a character reads as one.
 */
const SPREAD_CEILING = 2;

/** Surfaces that are a signal themselves: molten lava's glow is the hazard's danger orange. */
const SIGNALS: ReadonlySet<MaterialId> = new Set<MaterialId>(["molten-lava"]);

describe("the material library (#4927)", () => {
  it("has the first set: stone, dirt, grass, water, lava, wood and snow", () => {
    const families = new Set(IDS.map((id) => MATERIALS[id].family));
    expect([...families].sort()).toEqual(
      ["dirt", "grass", "lava", "snow", "stone", "water", "wood"].sort(),
    );
  });

  it("draws every material differently from every other", () => {
    const drawn = IDS.map((id) => swatch(MATERIALS[id]));
    expect(drawn.every((one) => one.length > 2)).toBe(true);
    expect(new Set(drawn).size).toBe(IDS.length);
  });

  it("draws the same material the same from the same seed", () => {
    for (const id of IDS) {
      expect(swatch(MATERIALS[id]), id).toBe(swatch(MATERIALS[id]));
    }
  });

  it("draws differently when only one property changes", () => {
    const stone = MATERIALS["limestone-slabs"];
    const variants: readonly Material[] = [
      { ...stone, pattern: "patches" },
      { ...stone, roughness: 0.2 },
      { ...stone, edge: { ...stone.edge, lit: 0.5 } },
      { ...stone, wear: { ...stone.wear, cracks: 0.9 } },
      { ...stone, wear: { ...stone.wear, chips: 0 } },
      { ...stone, detailScale: 2 },
      { ...stone, lighting: { ...stone.lighting, sheen: 0.9 } },
      { ...stone, seam: 0x202020 },
    ];
    const plain = swatch(stone);
    for (const variant of variants) {
      expect(swatch(variant)).not.toBe(plain);
    }
  });

  it("keeps each material's body within the spread ceiling (§9)", () => {
    for (const id of IDS.filter((id) => !SIGNALS.has(id))) {
      const { base, secondary } = MATERIALS[id];
      expect(spread([base, ...secondary]), id).toBeLessThanOrEqual(SPREAD_CEILING);
    }
  });

  it("lights Frozen Crossing's snow and ice no harder than Jungle Ruins' ground (#5037)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    expect(jungleRuins.ascentAct).toBeNull();
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of ["packed-snow", "river-ice"] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("lays Frozen Crossing's river as ice plates, not paving (#5052)", () => {
    expect(MATERIALS["river-ice"].pattern).toBe("plates");
  });

  it("banks the snow biome's ground-like decks in snow; built decks stay stone (#5052)", () => {
    const snow = { biome: "snow", ascentAct: null } as const;
    for (const look of ["platform", "terrace", "ledge"] as const) {
      expect(deckMaterial(snow, look), look).toBe("packed-snow");
    }
    for (const look of [
      "tower",
      "wall-walk",
      "gallery",
      "arch",
      "plinth",
      "bridge-stone",
      "ruin",
    ] as const) {
      expect(deckMaterial(snow, look), look).toBe("frosted-deck-stone");
    }
  });

  it("drifts the fight snow onto the ice at a deck's foot (#5052)", () => {
    const rule = transitionRule("river-ice", "deck-foot");
    expect(rule?.edge).toBe("drift");
    expect(rule?.of).toBe("packed-snow");
  });

  it("lights Arena Long Hall's meadow and flagstones no harder than Jungle Ruins' ground (#5051)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of ["meadow", "hall-flagstone"] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("lights Ember Pits' crust and ash tracks no harder than Jungle Ruins' ground (#5064)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of ["lava-crust", "cinder-earth"] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("wrecks Scarred Earth's hulks: the volcanic ruin look is its own broken stone, between crust and deck (#5125)", () => {
    const volcanic = { biome: "volcanic", ascentAct: null } as const;
    expect(deckMaterial(volcanic, "ruin")).toBe("basalt-ruin");
    expect(deckMaterial(volcanic, "platform")).toBe("basalt-deck");
    const lum = (c: number) =>
      ((c >> 16) & 255) * 0.299 + ((c >> 8) & 255) * 0.587 + (c & 255) * 0.114;
    const ruin = MATERIALS["basalt-ruin"];
    expect(lum(ruin.base)).toBeGreaterThan(lum(MATERIALS["lava-crust"].base));
    expect(lum(ruin.base)).toBeLessThan(lum(MATERIALS["basalt-deck"].base));
    expect(ruin.wear.cracks).toBeGreaterThan(MATERIALS["basalt-deck"].wear.cracks * 2);
    expect(ruin.wear.moss).toBe(0);
    expect(ruin.edge.lip).toBe("front");
    expect(ruin.detailScale).toBeLessThan(MATERIALS["basalt-deck"].detailScale * 0.65);
    expect(ruin.secondary.length).toBeGreaterThan(MATERIALS["basalt-deck"].secondary.length);
  });

  it("breaks Ember Pits' crust into heat cracks along the ash tracks (#5064)", () => {
    expect(transitionRule("lava-crust", "cinder-earth")?.edge).toBe("crack");
  });

  it("lights Moss Vale's meadow, tracks and cobbles no harder than Jungle Ruins' ground (#5074)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of ["meadow", "hall-earth", "cobblestone"] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("breaks the cobbles into the meadow in a narrow band of broken setts (#5074)", () => {
    const rule = transitionRule("meadow", "cobblestone");
    expect(rule?.edge).toBe("broken-slab");
    expect(rule?.width).toBeLessThan(transitionRule("meadow", "hall-flagstone")?.width ?? 0);
  });

  it("lights Elonian Plateau's sand no harder than Jungle Ruins' ground, and its mesa tops no harder than the hall deck (#5093)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    expect(lightSpread(MATERIALS["desert-sand"])).toBeLessThanOrEqual(jungle);
    expect(lightSpread(MATERIALS["sandstone-deck"])).toBeLessThanOrEqual(
      lightSpread(MATERIALS["hall-deck-stone"]),
    );
    expect(relativeLuminance(MATERIALS["sandstone-deck"].base)).toBeLessThanOrEqual(
      relativeLuminance(MATERIALS["hall-deck-stone"].base),
    );
  });

  it("drifts the sand against the mesas' feet and stones the seep's shore (#5093)", () => {
    const foot = transitionRule("desert-sand", "deck-foot");
    expect(foot?.edge).toBe("drift");
    expect(foot?.of).toBe("desert-sand");
    const shore = transitionRule("desert-sand", "shore");
    expect(shore?.edge).toBe("rocky");
    expect(shore?.decor?.some(({ kind }) => kind === "reeds")).toBe(true);
  });

  it("buries a desert town's dirt track in drifted sand and breaks its cobbled street out in loose setts, no grass (#5140)", () => {
    const dirt = transitionRule("desert-sand", "desert-earth");
    expect(dirt?.edge).toBe("drift");
    expect(dirt?.of).toBe("desert-sand");
    expect(dirt?.details).toEqual([]);
    const cobbles = transitionRule("desert-sand", "cobblestone");
    expect(cobbles?.edge).toBe("broken-slab");
    expect(cobbles?.width).toBeLessThan(
      transitionRule("desert-sand", "sandstone-ashlar")?.width ?? 0,
    );
    expect(cobbles?.details.map(({ kind }) => kind)).toEqual(["pebble"]);
  });

  it("lets a dirt track reach over a stone deck in a narrow ragged band of earth (#5091)", () => {
    const rule = transitionRule("hall-deck-stone", "hall-earth");
    expect(rule?.edge).toBe("ragged");
    expect(rule?.width).toBeLessThan(transitionRule("meadow", "hall-earth")?.width ?? 0);
    expect(rule?.details.map(({ kind }) => kind)).toContain("pebble");
  });

  it("sets flagstones into a stone deck in a narrow band of broken slabs, no grass (#5091)", () => {
    const rule = transitionRule("hall-deck-stone", "hall-flagstone");
    expect(rule?.edge).toBe("broken-slab");
    expect(rule?.width).toBeLessThan(transitionRule("meadow", "hall-flagstone")?.width ?? 0);
    expect(rule?.details.map(({ kind }) => kind)).not.toContain("tuft");
  });

  // The rule is about what lies under a character (#5037, §9). A wall is
  // not: its highlight is its cap and lit edge, and every wall in the
  // library spreads 2.2-2.9, so `hall-ashlar` is not held to it.
  it("lights Sunken Bastion's flags and roofs, the walkable stone, no harder than Jungle Ruins' ground (#5095)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of ["hall-flagstone", "roof-slate"] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("lights Barrow Field's slate and its mounds, the walkable stone, no harder than Jungle Ruins' ground (#5104)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    for (const id of [
      "underworld-slate",
      "underworld-deck",
      "underworld-cairn",
      "underworld-earth",
      "underworld-flags",
      "underworld-cobbles",
    ] as const) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("lights Blackwater Ford's pavings, decks and stairs, all walked on, no harder than Jungle Ruins' ground (#5120)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    const look = { biome: "marsh" as const, ascentAct: "underworld" as const };
    expect(blackwaterFord.biome).toBe(look.biome);
    expect(blackwaterFord.ascentAct).toBe(look.ascentAct);
    const walked = new Set<MaterialId>([
      groundMaterial(look),
      pavingMaterial(look, "dirt"),
      pavingMaterial(look, "flagstones"),
      deckMaterial(look, "pier"),
      deckMaterial(look, "platform"),
      deckMaterial(look, "bridge-stone"),
      stairMaterial(look, "stairs"),
      stairMaterial(look, "rough-steps"),
    ]);
    expect([...walked].sort()).toEqual([
      "bog-plank",
      "underworld-deck",
      "underworld-earth",
      "underworld-flags",
      "underworld-slate",
    ]);
    for (const id of walked) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("lights Crossroads' meadow, pavings and roofs, the floor a fight stands on, no harder than Jungle Ruins' ground (#5146)", () => {
    const biome = BIOMES.find((one) => one === jungleRuins.biome);
    if (biome === undefined) throw new Error(`no biome "${jungleRuins.biome}"`);
    const jungle = lightSpread(MATERIALS[groundMaterial({ biome, ascentAct: null })]);
    const look = { biome: "wilds" as const, ascentAct: null };
    expect(crossroads.biome).toBe(look.biome);
    expect(crossroads.ascentAct).toBe(look.ascentAct);
    // Its bridges, belfry and stairs are Moss Vale's deck stone and oak as they are (#5074): ways across and up, not the floor.
    const walked = new Set<MaterialId>([
      groundMaterial(look),
      pavingMaterial(look, "cobbles"),
      pavingMaterial(look, "flagstones"),
      pavingMaterial(look, "dirt"),
      deckMaterial(look, "rooftop"),
      deckMaterial(look, "gatehouse-roof"),
    ]);
    expect([...walked].sort()).toEqual([
      "cobblestone",
      "hall-earth",
      "hall-flagstone",
      "meadow",
      "roof-slate",
    ]);
    for (const id of walked) {
      expect(lightSpread(MATERIALS[id]), id).toBeLessThanOrEqual(jungle);
    }
  });

  it("edges the courtyard's flags at the cobbles and the water, no reeds (#5095)", () => {
    const cobbles = transitionRule("hall-flagstone", "cobblestone");
    expect(cobbles?.edge).toBe("broken-slab");
    expect(cobbles?.details.map(({ kind }) => kind)).not.toContain("tuft");
    const shore = transitionRule("hall-flagstone", "shore");
    expect(shore?.edge).toBe("rocky");
    expect(shore?.decor ?? []).toEqual([]);
  });

  it("breaks the underworld's slate into its roads, its pools and its barrows' feet, nothing green (#5104)", () => {
    const road = transitionRule("underworld-slate", "underworld-earth");
    expect(road?.edge).toBe("broken-slab");
    const pool = transitionRule("underworld-slate", "shore");
    expect(pool?.edge).toBe("rocky");
    expect(pool?.decor ?? []).toEqual([]);
    const foot = transitionRule("underworld-slate", "deck-foot");
    expect(foot?.edge).toBe("ragged");
    expect(foot?.details.map(({ kind }) => kind)).toContain("rubble");
    for (const rule of [road, pool, foot]) {
      expect(rule?.details.map(({ kind }) => kind)).not.toContain("tuft");
    }
  });
});

describe("biomes as combinations (#4927)", () => {
  const off = (biome: Biome) => ({ biome, ascentAct: null });

  it("resolves each biome to the materials it lists", () => {
    for (const biome of BIOMES) {
      const definition = BIOME_DEFINITIONS[biome];
      expect(groundMaterial(off(biome))).toBe(definition.ground);
      expect(wallMaterial(off(biome))).toBe(definition.wall);
      for (const [look, id] of Object.entries(definition.paving)) {
        expect(pavingMaterial(off(biome), look as keyof typeof definition.paving)).toBe(id);
      }
      for (const [look, id] of Object.entries(definition.deck)) {
        expect(deckMaterial(off(biome), look as keyof typeof definition.deck)).toBe(id);
      }
      for (const [look, id] of Object.entries(definition.stair)) {
        expect(stairMaterial(off(biome), look as keyof typeof definition.stair)).toBe(id);
      }
    }
  });

  it("lays cobbles as cobblestone in every biome (#5074)", () => {
    for (const biome of BIOMES) {
      expect(pavingMaterial(off(biome), "cobbles"), biome).toBe("cobblestone");
    }
  });

  it("lists only materials the library has", () => {
    const listed = [
      ...BIOMES.flatMap((biome) => {
        const { ground, wall, paving, deck, stair } = BIOME_DEFINITIONS[biome];
        return [
          ground,
          wall,
          ...Object.values(paving),
          ...Object.values(deck),
          ...Object.values(stair),
        ];
      }),
      ...ASCENT_ACTS.flatMap((act) => [
        ACT_DEFINITIONS[act].ground,
        ACT_DEFINITIONS[act].wall,
        ACT_DEFINITIONS[act].deck,
      ]),
    ];
    for (const id of listed) {
      expect(Object.hasOwn(MATERIALS, id), id).toBe(true);
    }
  });

  it("lays an Ascent act's ground and walls over its biome's", () => {
    for (const act of ASCENT_ACTS) {
      const look = { biome: "hall" as const, ascentAct: act };
      expect(groundMaterial(look)).toBe(ACT_DEFINITIONS[act].ground);
      expect(wallMaterial(look)).toBe(ACT_DEFINITIONS[act].wall);
    }
  });

  it("lays an Ascent act's deck over its biome's stone decks, never its timber", () => {
    for (const act of ASCENT_ACTS) {
      const look = { biome: "jungle" as const, ascentAct: act };
      expect(deckMaterial(look, "terrace")).toBe(ACT_DEFINITIONS[act].deck);
      expect(deckMaterial(look, "bridge-plank")).toBe(
        BIOME_DEFINITIONS.jungle.deck["bridge-plank"],
      );
      expect(deckMaterial(look, "drift")).toBe(BIOME_DEFINITIONS.jungle.deck.drift);
    }
  });

  it("roofs every biome in slate (#5095) but the desert, whose flat roofs are its own stone (#5140)", () => {
    for (const biome of BIOMES) {
      const roof = biome === "desert" ? "sandstone-deck" : "roof-slate";
      expect(deckMaterial(off(biome), "rooftop"), biome).toBe(roof);
      expect(deckMaterial(off(biome), "gatehouse-roof"), biome).toBe("roof-slate");
    }
  });

  it("lays an Ascent act's deck over its biome's stone stairs, never its ladders (#5104)", () => {
    for (const act of ASCENT_ACTS) {
      const look = { biome: "wilds" as const, ascentAct: act };
      expect(stairMaterial(look, "stairs")).toBe(ACT_DEFINITIONS[act].deck);
      expect(stairMaterial(look, "rough-steps")).toBe(ACT_DEFINITIONS[act].deck);
      expect(stairMaterial(look, "ladder")).toBe(BIOME_DEFINITIONS.wilds.stair.ladder);
    }
    expect(stairMaterial(off("wilds"), "stairs")).toBe("hall-deck-stone");
  });

  it("piles the underworld's ruin decks as cairn stone and keeps the dressed deck for the rest (#5129)", () => {
    const look = { biome: "wilds" as const, ascentAct: "underworld" as const };
    expect(deckMaterial(look, "ruin")).toBe("underworld-cairn");
    expect(deckMaterial(look, "terrace")).toBe("underworld-deck");
    expect(deckMaterial(look, "ledge")).toBe("underworld-deck");
    expect(deckMaterial(off("wilds"), "ruin")).toBe(BIOME_DEFINITIONS.wilds.deck.ruin);
    expect(deckMaterial({ ...look, ascentAct: "volcanic" }, "ruin")).toBe(
      ACT_DEFINITIONS.volcanic.deck,
    );
    expect(MATERIALS["underworld-cairn"].detailScale).toBeLessThan(
      MATERIALS["underworld-deck"].detailScale / 2,
    );
  });

  it("lays the underworld's own earth for a dirt paving (#5104)", () => {
    const look = { biome: "wilds" as const, ascentAct: "underworld" as const };
    expect(pavingMaterial(look, "dirt")).toBe("underworld-earth");
    expect(pavingMaterial(off("wilds"), "dirt")).toBe("hall-earth");
  });

  it("lays an Ascent act's own stone pavings, else its deck, over its biome's; never its earth or lava (#5120)", () => {
    const underworld = { biome: "marsh" as const, ascentAct: "underworld" as const };
    expect(pavingMaterial(underworld, "flagstones")).toBe("underworld-flags");
    expect(pavingMaterial(underworld, "cobbles")).toBe("underworld-cobbles");
    for (const act of ASCENT_ACTS) {
      const look = { biome: "marsh" as const, ascentAct: act };
      const { deck, paving } = ACT_DEFINITIONS[act];
      expect(pavingMaterial(look, "flagstones")).toBe(paving?.flagstones ?? deck);
      expect(pavingMaterial(look, "cobbles")).toBe(paving?.cobbles ?? deck);
      expect(pavingMaterial(look, "lava")).toBe("lava-crust");
      expect(MATERIALS[pavingMaterial(look, "dirt")].family, act).toBe("dirt");
    }
    expect(pavingMaterial(off("marsh"), "flagstones")).toBe("hall-deck-stone");
    expect(pavingMaterial(off("marsh"), "cobbles")).toBe("cobblestone");
  });

  it("lays the heavenly act's deck for a hall's flagstones: no flags of its own (#5174)", () => {
    const look = { biome: "hall" as const, ascentAct: "heavenly" as const };
    expect(ACT_DEFINITIONS.heavenly.paving?.flagstones).toBeUndefined();
    expect(pavingMaterial(look, "flagstones")).toBe("heavenly-deck");
    expect(groundMaterial(look)).toBe("heavenly-marble");
  });

  it("lays the heavenly act's deck for a hall's plinth, dais and stairs, under the summit's courts (#5202)", () => {
    const look = { biome: "hall" as const, ascentAct: "heavenly" as const };
    expect(pavingMaterial(look, "flagstones")).toBe("heavenly-deck");
    for (const deck of ["terrace", "platform"] as const) {
      expect(deckMaterial(look, deck), deck).toBe("heavenly-deck");
    }
    expect(stairMaterial(look, "stairs")).toBe("heavenly-deck");
  });

  it("breaks the heavenly deck's flags into the marble as split slabs, nothing green (#5174)", () => {
    const rule = transitionRule("heavenly-marble", "heavenly-deck");
    expect(rule?.edge).toBe("broken-slab");
    expect(rule?.details.map(({ kind }) => kind)).not.toContain("tuft");
    expect(transitionRule("heavenly-marble", "shore")?.decor ?? []).toEqual([]);
  });

  it("lays the heavenly act's deck for a height's cobbles, flags, wall-walks, hill and tower (#5175)", () => {
    const look = { biome: "heights" as const, ascentAct: "heavenly" as const };
    expect(pavingMaterial(look, "cobbles")).toBe("heavenly-deck");
    expect(pavingMaterial(look, "flagstones")).toBe("heavenly-deck");
    for (const deck of ["wall-walk", "terrace", "platform"] as const) {
      expect(deckMaterial(look, deck), deck).toBe("heavenly-deck");
    }
    expect(stairMaterial(look, "stairs")).toBe("heavenly-deck");
    expect(groundMaterial(look)).toBe("heavenly-marble");
  });

  it("lays the heavenly act's earth for a marsh's dirt, its deck for the causeway, stairs and camps, bog plank for the piers and slate for the roofs (#5200)", () => {
    const look = { biome: "marsh" as const, ascentAct: "heavenly" as const };
    expect(pavingMaterial(look, "dirt")).toBe("heavenly-earth");
    expect(pavingMaterial(look, "flagstones")).toBe("heavenly-deck");
    expect(deckMaterial(look, "bridge-stone")).toBe("heavenly-deck");
    expect(deckMaterial(look, "pier")).toBe("bog-plank");
    expect(deckMaterial(look, "gatehouse-roof")).toBe("roof-slate");
    expect(stairMaterial(look, "stairs")).toBe("heavenly-deck");
    expect(groundMaterial(look)).toBe("heavenly-marble");
    expect(MATERIALS["heavenly-earth"].family).toBe("dirt");
  });

  it("frays the marble into the heavenly earth as grit, nothing green (#5200)", () => {
    const rule = transitionRule("heavenly-marble", "heavenly-earth");
    expect(rule?.edge).toBe("ragged");
    expect(rule?.details.map(({ kind }) => kind)).toEqual(["pebble"]);
  });

  it("lays the heavenly earth well below the marble, so a track reads as a track and not a stain (#5200)", () => {
    const mean = ({ base, secondary }: Material) =>
      [base, ...secondary].map(relativeLuminance).reduce((a, b) => a + b) / (secondary.length + 1);
    expect(
      mean(MATERIALS["heavenly-marble"]) - mean(MATERIALS["heavenly-earth"]),
    ).toBeGreaterThanOrEqual(0.05);
    expect(MATERIALS["heavenly-earth"].wear.moss).toBe(0);
  });

  it("lays the volcanic act's own crust and cinder earth for its pavings, its deck for cobbles (#5164)", () => {
    const look = { biome: "hall" as const, ascentAct: "volcanic" as const };
    expect(pavingMaterial(look, "flagstones")).toBe("basalt-crust");
    expect(pavingMaterial(look, "dirt")).toBe("cinder-earth");
    expect(pavingMaterial(look, "cobbles")).toBe("act-basalt-deck");
    expect(pavingMaterial(off("hall"), "flagstones")).toBe("hall-flagstone");
  });

  it("breaks the volcanic act's crust paving into its basalt floor as split plates, nothing green (#5164)", () => {
    const rule = transitionRule("act-basalt-floor", "basalt-crust");
    expect(rule?.edge).toBe("broken-slab");
    expect(rule?.details.map(({ kind }) => kind)).not.toContain("tuft");
  });

  it("throws for a look it lists no material for", () => {
    expect(() => stairMaterial(off("hall"), "lift")).toThrow(/no material for transition "lift"/);
  });

  it("bakes the legacy floor tile from the biome's bake slots", () => {
    const variant = { seed: 7, scaleK: 1, wearK: 1 };
    for (const biome of BIOMES) {
      const { bake } = BIOME_DEFINITIONS[biome];
      for (const slot of ["floor", "top", "face"] as const) {
        const baked = material(biome, slot, variant, null);
        expect(baked.pattern, `${biome} ${slot}`).toEqual(bake[slot].pattern);
        expect(baked.scale, `${biome} ${slot}`).toBe(bake[slot].scale);
        expect(baked.mortar, `${biome} ${slot}`).toBe(bake[slot].mortar);
      }
    }
  });
});

describe("a lava stream's molten sheet (#5211)", () => {
  const green = (colour: number): number => (colour >> 8) & 0xff;
  const molten = ZONE_LOOK.molten;

  it("is brighter than its crust banks", () => {
    for (const tone of [LAVA_STREAM.heart, LAVA_STREAM.crack]) {
      expect(relativeLuminance(tone)).toBeGreaterThan(
        relativeLuminance(MATERIALS["lava-crust"].base),
      );
    }
  });

  it("stays below a molten zone: darker than its fill, and redder", () => {
    for (const tone of [LAVA_STREAM.heart, LAVA_STREAM.crack]) {
      expect(relativeLuminance(tone), `#${tone.toString(16)}`).toBeLessThan(
        relativeLuminance(molten.fill),
      );
      expect(green(tone), `#${tone.toString(16)}`).toBeLessThan(green(molten.fill));
    }
  });
});
