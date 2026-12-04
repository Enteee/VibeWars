/**
 * GW1's effect marks on another unit's health bar (#4629): one mark per
 * kind of effect it carries, never a count, at the bar's right end. A
 * yellow upward triangle for an enchantment, a purple downward one for a
 * hex, a brown downward one for a condition, and a small sword for a
 * weapon spell, in that order ("Party window", GW1 wiki).
 */
import { getStatusDefinition, type StatusId } from "@vibewars/game-core";
import { t, type MessageKey } from "../i18n/index.js";
import { attackingIcon } from "./icons.js";

export type EffectMark = "enchantment" | "hex" | "condition" | "weapon-spell";

/** The marks' order on the bar, left to right. */
const MARK_ORDER: readonly EffectMark[] = ["enchantment", "hex", "condition", "weapon-spell"];

const MARK_TITLE: Readonly<Record<EffectMark, MessageKey>> = {
  enchantment: "hud.markEnchanted",
  hex: "hud.markHexed",
  condition: "hud.markConditioned",
  "weapon-spell": "hud.markWeaponSpell",
};

/** The marks `statuses` earn, in bar order, each at most once. */
export function effectMarks(statuses: readonly { readonly id: StatusId }[]): EffectMark[] {
  const categories = new Set<string>(
    statuses.map((status) => getStatusDefinition(status.id).category),
  );
  return MARK_ORDER.filter((mark) => categories.has(mark));
}

/** The element a bar's marks go in; `renderEffectMarks` fills it. */
export function effectMarksElement(): HTMLElement {
  const element = document.createElement("span");
  element.className = "effect-marks";
  return element;
}

/** Show `marks` in `element`; the DOM is touched only when the set changes. */
export function renderEffectMarks(element: HTMLElement, marks: readonly EffectMark[]): void {
  const key = marks.join(" ");
  if (element.dataset.marks === key) {
    return;
  }
  element.dataset.marks = key;
  element.replaceChildren(...marks.map(markElement));
}

function markElement(mark: EffectMark): HTMLElement {
  const title = t(MARK_TITLE[mark]);
  const node = document.createElement("span");
  node.className = `effect-mark is-${mark}`;
  node.title = title;
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", title);
  if (mark === "weapon-spell") {
    const sword = node.appendChild(document.createElement("img"));
    sword.src = attackingIcon();
    sword.alt = "";
  }
  return node;
}
