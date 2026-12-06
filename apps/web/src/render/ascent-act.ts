import type { AscentAct, Biome } from "@vibewars/game-maps/schema";

import { FOG_COLOUR, FOG_CROWN, type FogTint } from "./atmosphere.js";

/**
 * The Heroes' Ascent's three-act look (#3589, docs/art/visual-style.md §1b).
 * The act sets its ground, its walls and its fog's tint: everything else,
 * light, particles and shafts, is the map's own `lighting` and
 * `atmosphere`, authored to the act.
 */
const ACT_FOG: Record<AscentAct, FogTint> = {
  /** Ash haze over the basalt, warm grey. */
  volcanic: { body: 0x6b5f58, crown: 0x8f7f74 },
  /** Cold blue-green banks in the dark. */
  underworld: { body: 0x3d5560, crown: 0x5f7c88 },
  /** Thin gold haze in the light. */
  heavenly: { body: 0xf3e2b0, crown: 0xfff4d6 },
};

/**
 * A biome whose ground is paler than the plain cool grey (#4859): there the
 * grey laid over it reads as a dark smudge, so its fog is near-white mist.
 */
const BIOME_FOG: Partial<Record<Biome, FogTint>> = {
  /** Cold mist over the snow, a breath of blue in it. */
  snow: { body: 0xeef3f8, crown: 0xffffff },
};

/**
 * The fog tint of a map of `act` in `biome`: the act's when it has one, else
 * the biome's, else the plain cool grey.
 */
export function fogTintOf(act: AscentAct | null, biome: Biome): FogTint {
  if (act !== null) return ACT_FOG[act];
  return BIOME_FOG[biome] ?? { body: FOG_COLOUR, crown: FOG_CROWN };
}
