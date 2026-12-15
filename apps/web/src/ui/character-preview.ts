import type { ProfessionId } from "@vibewars/game-core";

import { professionGlyphTint } from "../render/profession-colours.js";
import { professionName, skillName } from "../i18n/game-names.js";
import { t } from "../i18n/index.js";
import { SKILL_BAR_SLOTS } from "../storage/build-validation.js";
import type { TeamCharacter } from "../storage/schema.js";
import { professionIcon, skillIcon } from "./icons.js";

/** "Elementalist / Monk", for the line under the name. */
export function professionLabel(
  primary: ProfessionId,
  secondary: ProfessionId | undefined,
): string {
  const first = professionName(primary);
  return secondary === undefined
    ? first
    : t("character.professions", { primary: first, secondary: professionName(secondary) });
}

/** How many of the eight bar slots are filled. */
export function equippedCount(character: TeamCharacter): number {
  return character.skillBar.filter((id) => id !== null).length;
}

/** `colour`, a Phaser 0xRRGGBB, as CSS. */
export function cssColour(colour: number): string {
  return `#${colour.toString(16).padStart(6, "0")}`;
}

/**
 * A character's professions as one glyph (#4520), where a name or a row
 * shows them: the primary's icon, its SVG as a mask over
 * `professionGlyphTint` of the secondary, as the arena fills a figure's
 * badge. It holds no text; its label is the professions' names.
 */
export function createProfessionGlyph(
  primary: ProfessionId,
  secondary: ProfessionId | undefined,
): HTMLElement {
  const glyph = document.createElement("span");
  glyph.className = "profession-glyph";
  glyph.style.setProperty("mask-image", `url("${professionIcon(primary)}")`);
  glyph.style.setProperty("background-color", cssColour(professionGlyphTint(secondary)));
  const label = professionLabel(primary, secondary);
  glyph.title = label;
  glyph.setAttribute("role", "img");
  glyph.setAttribute("aria-label", label);
  return glyph;
}

/** One cell of a mini skill bar: the skill's icon, or `null` for an empty slot. */
export interface MiniSkillCell {
  readonly name: string;
  /** The bare plate for an id this client does not know (#727). */
  readonly icon: string;
}

/** A character's eight slots as stored (#578); an illegal build still shows what it holds. */
export function miniSkillCells(
  character: Pick<TeamCharacter, "skillBar">,
): (MiniSkillCell | null)[] {
  return Array.from({ length: SKILL_BAR_SLOTS }, (_, slot) => {
    const skillId = character.skillBar[slot] ?? null;
    if (skillId === null) {
      return null;
    }
    return { name: skillName(skillId), icon: skillIcon(skillId, MINI_SKILL_ICON_PX) };
  });
}

/** A mini skill bar's icon size, px (#727). */
const MINI_SKILL_ICON_PX = 16;

/**
 * Eight small cells, each its skill's icon (#578, #727), so a list row
 * says what a character plays without opening it. The names are in the
 * cells' titles and the bar's label.
 */
export function miniSkillBar(character: Pick<TeamCharacter, "skillBar">): HTMLElement {
  const bar = document.createElement("span");
  bar.className = "mini-skill-bar";
  bar.setAttribute("role", "img");
  const cells = miniSkillCells(character);
  bar.setAttribute("aria-label", cells.map((cell) => cell?.name ?? "empty").join(", "));
  for (const cell of cells) {
    const node = document.createElement("span");
    node.className = cell === null ? "mini-skill is-empty" : "mini-skill";
    if (cell !== null) {
      const icon = document.createElement("img");
      icon.className = "skill-icon";
      icon.src = cell.icon;
      icon.alt = "";
      icon.width = MINI_SKILL_ICON_PX;
      icon.height = MINI_SKILL_ICON_PX;
      node.appendChild(icon);
    }
    node.title = cell?.name ?? t("character.emptySlot");
    bar.appendChild(node);
  }
  return bar;
}
