/**
 * What a creature looks like (#1162): the glyph on its plate. The wire mirrors it as `CREATURE_LOOKS`, a test holding the two.
 */
export const CREATURE_LOOKS = [
  "beast",
  "bone-minion",
  "bone-horror",
  "bone-fiend",
  "vampiric-horror",
  "flesh-golem",
  "shambling-horror",
  "jagged-horror",
  "binding-spirit",
  "nature-spirit",
  "priest",
  "guild-lord",
  "guard",
  "ghostly-hero",
  "rat",
] as const;
export type CreatureLook = (typeof CREATURE_LOOKS)[number];
