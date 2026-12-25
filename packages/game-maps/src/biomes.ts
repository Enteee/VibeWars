/** The acts of the Heroes' Ascent's look, in climbing order (#3589, docs/art/visual-style.md §1b). */
export const ASCENT_ACTS = ["volcanic", "underworld", "heavenly"] as const;

export type AscentAct = (typeof ASCENT_ACTS)[number];

/** The materials a map is drawn in (#3172, docs/art/visual-style.md §1). */
export const BIOMES = [
  "hall",
  "heights",
  "wilds",
  "desert",
  "volcanic",
  "snow",
  "marsh",
  "jungle",
  "coast",
  "cavern",
] as const;
export type Biome = (typeof BIOMES)[number];
