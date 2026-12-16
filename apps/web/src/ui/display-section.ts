import { t } from "../i18n/index.js";
import { STORAGE_NAMESPACE } from "../storage/namespace.js";
import { h } from "./kit.js";
import type { OptionsSection } from "./options-sections.js";

/**
 * Display (#5274): how the arena moves for you. Its one box is Elite
 * moments: your own elite's camera punch and gold screen edge. The sigil
 * under an elite's caster stays whatever it says, because it is
 * information, and reduced motion turns the punch and edge off anyway.
 */
export const displaySection: OptionsSection = {
  id: "display",
  get title() {
    return t("options.display");
  },
  mount: mountDisplay,
};

const ELITE_MOMENTS_KEY = `${STORAGE_NAMESPACE}.elite-moments`;

/** Whether your elites punch the camera and warm its edges: on unless unticked. */
export function loadEliteMoments(): boolean {
  try {
    return localStorage.getItem(ELITE_MOMENTS_KEY) !== "off";
  } catch {
    return true;
  }
}

export function saveEliteMoments(on: boolean): void {
  try {
    if (on) {
      localStorage.removeItem(ELITE_MOMENTS_KEY);
    } else {
      localStorage.setItem(ELITE_MOMENTS_KEY, "off");
    }
  } catch {
    // Not remembered: the box is ticked again next visit.
  }
}

function mountDisplay(container: HTMLElement): () => void {
  const panel = h("div", "display-section");
  const field = document.createElement("label");
  field.className = "sound-toggle elite-moments";
  const box = document.createElement("input");
  box.className = "elite-moments-box";
  box.type = "checkbox";
  box.checked = loadEliteMoments();
  field.append(box, h("span", undefined, t("options.eliteMoments")));
  box.addEventListener("change", () => {
    saveEliteMoments(box.checked);
  });
  panel.append(field, h("div", "screen-info elite-moments-hint", t("options.eliteMomentsHint")));
  container.appendChild(panel);
  return () => {
    panel.remove();
  };
}
