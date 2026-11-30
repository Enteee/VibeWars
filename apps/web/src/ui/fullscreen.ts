import { t } from "../i18n/index.js";
import { fullscreenIcon } from "./icons.js";
import { toast } from "./kit.js";

/**
 * The ⛶ button (#454), in the top bar and in a match's HUD: the whole app
 * in fullscreen, or back. Not remembered: a browser wants a click for it
 * every time anyway.
 */

/** What the button shows: the window as it is now, not what a click does. */
export function fullscreenButtonState(fullscreen: boolean): {
  readonly label: string;
  readonly pressed: "true" | "false";
  readonly title: string;
  readonly icon: string;
} {
  return {
    label: t("fullscreen.enter"),
    pressed: fullscreen ? "true" : "false",
    title: t(fullscreen ? "fullscreen.leave" : "fullscreen.enter"),
    icon: fullscreenIcon(fullscreen),
  };
}

/** The part of `document` the button needs. */
export interface FullscreenDocument {
  readonly fullscreenEnabled: boolean;
  readonly fullscreenElement: Element | null;
  exitFullscreen(): Promise<void>;
  addEventListener(type: "fullscreenchange", listener: () => void): void;
  removeEventListener(type: "fullscreenchange", listener: () => void): void;
}

/**
 * The part of `navigator.keyboard` (Keyboard Lock) the button needs.
 * Chromium has it; Firefox and Safari do not.
 */
export type FullscreenKeyboard =
  { lock(keys: string[]): Promise<void>; unlock(): void } | undefined;

/**
 * The fullscreen entry the Esc hint was shown for (#4413): once per entry,
 * however many buttons are attached. Cleared when fullscreen is left.
 */
let hinted: Element | null = null;

/**
 * The fullscreen entry Esc was asked for (#4413): once per entry, however
 * many buttons are attached. Chromium aborts a `lock` superseded by a
 * second one, which would read as a refusal. Cleared when fullscreen is left.
 */
let held: Element | null = null;

/** Tell the player, once per entry, that Esc leaves fullscreen here. */
function hintEsc(doc: FullscreenDocument): void {
  const entry = doc.fullscreenElement;
  if (entry === null || entry === hinted) {
    return;
  }
  hinted = entry;
  toast(t("fullscreen.escHint"));
}

/**
 * Make `button` toggle fullscreen on `target`. Its icon follows the
 * window, so leaving with the browser's own Esc updates it too. Hidden
 * where there is no fullscreen to have, as on an iPhone. In fullscreen
 * the game holds Esc with `keyboard` (#4413), so a short press is the
 * game's and a long one leaves; without it, a toast says Esc leaves.
 * Returns the cleanup.
 */
export function attachFullscreenButton(
  button: HTMLButtonElement,
  target: HTMLElement,
  doc: FullscreenDocument = document,
  keyboard: FullscreenKeyboard = (navigator as { readonly keyboard?: FullscreenKeyboard }).keyboard,
): () => void {
  button.hidden = !doc.fullscreenEnabled;
  const paint = (): void => {
    const state = fullscreenButtonState(doc.fullscreenElement !== null);
    const icon = button.querySelector("img");
    if (icon !== null) {
      icon.src = state.icon;
    }
    button.setAttribute("aria-label", state.label);
    button.setAttribute("aria-pressed", state.pressed);
    button.title = state.title;
  };
  const toggle = (): void => {
    // Refused (no gesture, a frame that may not): the icon stays as it is.
    const request =
      doc.fullscreenElement === null ? target.requestFullscreen() : doc.exitFullscreen();
    request.catch((error: unknown) => {
      console.warn("[web] fullscreen refused", error);
    });
  };
  const holdEsc = (): void => {
    if (doc.fullscreenElement === null) {
      hinted = null;
      held = null;
      keyboard?.unlock();
      return;
    }
    if (keyboard === undefined) {
      hintEsc(doc);
      return;
    }
    if (doc.fullscreenElement === held) {
      return;
    }
    held = doc.fullscreenElement;
    // Only Esc: no keys at all would lock every key, system ones too.
    keyboard.lock(["Escape"]).catch((error: unknown) => {
      // A frame without permission, an insecure page: Esc is the browser's.
      console.warn("[web] keyboard lock refused", error);
      hintEsc(doc);
    });
  };
  const change = (): void => {
    paint();
    holdEsc();
  };
  paint();
  // A match's button comes and goes inside one fullscreen: it takes Esc
  // on arrival unless another button already has, and its cleanup never
  // lets go, since the top bar's button stays attached. Leaving fullscreen
  // lets go (#4413).
  if (doc.fullscreenElement !== null) {
    holdEsc();
  }
  button.addEventListener("click", toggle);
  doc.addEventListener("fullscreenchange", change);
  return () => {
    button.removeEventListener("click", toggle);
    doc.removeEventListener("fullscreenchange", change);
  };
}

/**
 * What goes fullscreen: the whole app, top bar or HUD and all. The whole
 * document, not `#app`: tooltips, effect tips and toasts hang off `<body>`,
 * and only the fullscreen element's subtree is drawn (#2012).
 */
export function fullscreenTarget(): HTMLElement {
  return document.documentElement;
}
