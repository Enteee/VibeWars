import type { ProfessionId } from "@vibewars/game-core";

/**
 * Each profession's colour, the colour of its icon
 * (`public/icons/profession/*.svg`, drawn by scripts/assets/icon-kit.mjs):
 * a character's profession glyph is filled in its secondary's (#4506, #4520).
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

/** A profession glyph's fill with no secondary profession: pale, as on the figure's dark badge (ADR-0057). */
export const STACK_GLYPH_TINT = 0xf4ead0;

/**
 * What a character's profession glyph is filled in, wherever it is shown
 * (#4506, #4520): the shape says the primary, this the secondary, pale
 * when there is none.
 */
export function professionGlyphTint(secondary: ProfessionId | undefined): number {
  return secondary === undefined ? STACK_GLYPH_TINT : PROFESSION_COLOUR[secondary];
}
