import type { ProfessionId } from "@vibewars/game-core";

/**
 * Each profession's colour, the colour of its icon
 * (`public/icons/profession/*.svg`, drawn by scripts/assets/icon-kit.mjs):
 * the paper doll's figure takes its primary's, and a player's badge in a
 * match its secondary's (#4506).
 */
export const PROFESSION_COLOUR: Readonly<Record<ProfessionId, number>> = {
  warrior: 0xe3b341,
  ranger: 0x8fd36b,
  monk: 0x9ecbff,
  necromancer: 0x3fb68b,
  mesmer: 0xe87fd0,
  elementalist: 0xff6e5a,
  assassin: 0xc0405e,
  ritualist: 0xa9e5e0,
  paragon: 0xf0883e,
  dervish: 0xc9a27e,
};
