import { t } from "../i18n/index.js";

/**
 * What the player reads where the arena would be, in the Training Ground
 * and in a match alike, when the browser has no WebGL (#655). Without it
 * the arena just isn't there, which reads as a broken game.
 */
export function noWebGlNotice(): HTMLElement {
  const notice = document.createElement("p");
  notice.className = "arena-notice";
  notice.setAttribute("role", "status");
  notice.textContent = t("arenaNotice.noWebGl");
  return notice;
}

/**
 * Where the arena would be when its ground failed to bake (#4309): a bug,
 * but said, so the stage does not just sit there empty.
 */
export function groundFailedNotice(): HTMLElement {
  const notice = document.createElement("p");
  notice.className = "arena-notice";
  notice.setAttribute("role", "alert");
  notice.textContent = t("arenaNotice.groundFailed");
  return notice;
}

/** Where the arena will be while a watcher's delay fills (#480). */
export function watchingNotice(delaySeconds: number): HTMLElement {
  const notice = document.createElement("p");
  notice.className = "arena-notice";
  notice.setAttribute("role", "status");
  notice.textContent = t("arenaNotice.watching", { seconds: delaySeconds });
  return notice;
}

/** Where the arena will be while a replay's match is set up (#6133). */
export function replayLoadingNotice(): HTMLElement {
  const notice = document.createElement("p");
  notice.className = "arena-notice";
  notice.setAttribute("role", "status");
  notice.textContent = t("replay.loading");
  return notice;
}
