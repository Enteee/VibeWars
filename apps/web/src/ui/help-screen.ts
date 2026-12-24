import { versionLine } from "../build-info.js";
import { locale, t } from "../i18n/index.js";
import { SOURCE_URL } from "../source.js";
import { mountFlyoutRail, type FlyoutRailEntry } from "./flyout-rail.js";
import { h, overlayClose } from "./kit.js";
import { mountLicences } from "./licences-section.js";
import { loadedPlayerDocs, loadPlayerDocs, type DocNode } from "./player-docs.js";
import { attachTopbarPopover, closeTopbarPopover, type PopoverContent } from "./topbar-popover.js";
import { mountTrailer } from "./trailer-section.js";

/**
 * Help (#1257): the player docs of `docs/player/`, as a window that drops
 * from the top bar's [?] or the HUD's (#3552), like Options. A second
 * press on [?], Esc, a click outside or its × puts it away, and the screen
 * or match under it goes on as it was: a match is never paused. A rail of
 * pages beside the page chooses it (#4216); a link to another page
 * switches page in place.
 *
 * After the docs, the trailer (#3835) and the third-party licences (#2559)
 * have pages of their own, drawn by code rather than from markdown.
 */

/** The trailer page, first after the docs: not a doc page either. */
const TRAILER_PAGE = {
  id: "trailer",
  get title() {
    return t("help.trailer");
  },
};

/** The licences page, after the docs: not a doc page, so not among the player docs. */
const LICENCES_PAGE = {
  id: "licences",
  get title() {
    return t("help.licences");
  },
};

/** Restarting the tutorial from Help (#4333): the top bar's, on the menu only. */
export interface HelpRestartTutorial {
  /** Whether it may start now; asked each time Help opens. */
  readonly canRestartTutorial: () => boolean;
  readonly onRestartTutorial: () => void;
}

export interface HelpWindowOptions {
  readonly onClose?: (() => void) | undefined;
  /** None, as in a match's HUD: the action shows, disabled. */
  readonly restartTutorial?: HelpRestartTutorial | undefined;
  /**
   * The player docs did not load as Help opened (#5848), from any [?]: the
   * top bar gives it for the HUD's too.
   */
  readonly onDocsFailed?: ((error: unknown) => void) | undefined;
}

/** The [?]s that open Help, the latest attached last: `openHelp` uses it. */
const openers: ((pageId?: string) => void)[] = [];

/** Who hears that the docs did not load: the latest `onDocsFailed` given. */
let docsFailed: ((error: unknown) => void) | undefined;

/** The page `openHelp` asks the next opening for; the first page when none. */
let nextPage: string | undefined;

/** The page the opening under way shows, once the docs are there. */
let openingPage: string | undefined;

/**
 * Before Help opens: nothing to wait for once the player docs are loaded, as
 * they are soon after the menu (#5798). Without them, it says so and opens
 * on the pages that are not docs.
 */
function docsReady(): Promise<void> | undefined {
  openingPage = nextPage;
  nextPage = undefined;
  if (loadedPlayerDocs(locale()) !== undefined) {
    return undefined;
  }
  return loadPlayerDocs(locale()).then(
    () => undefined,
    (error: unknown) => {
      console.warn("[web] could not load the player docs", error);
      docsFailed?.(error);
    },
  );
}

/** Whether Help is open, page-wide. */
let helpOpen = false;

/**
 * Help as a window from `trigger`, the top bar's or the HUD's [?]. It
 * hangs just under the button, over the tutorial's dim (#3552): Help is
 * the latest thing the player opened. `onClose` hears every way it closes.
 */
export function attachHelpWindow(
  trigger: HTMLButtonElement,
  { onClose, restartTutorial, onDocsFailed }: HelpWindowOptions = {},
): { dispose(): void } {
  docsFailed = onDocsFailed ?? docsFailed;
  const build = (close: () => void): PopoverContent => {
    const help = helpPanel(close, openingPage, restartTutorial);
    help.panel.style.setProperty(
      "--help-top",
      `${String(trigger.getBoundingClientRect().bottom)}px`,
    );
    helpOpen = true;
    return {
      element: help.panel,
      focus: help.focus,
      dispose() {
        helpOpen = false;
        onClose?.();
      },
    };
  };
  const popover = attachTopbarPopover(trigger, document.body, build, docsReady);
  const open = (pageId?: string): void => {
    // Open on another page: shut first, so the window is built anew on it.
    closeTopbarPopover();
    nextPage = pageId;
    popover.open();
  };
  openers.push(open);
  return {
    dispose() {
      openers.splice(openers.indexOf(open), 1);
      popover.dispose();
    },
  };
}

/** Open Help on `pageId`, or the first page, from the [?] attached last. */
export function openHelp(pageId?: string): void {
  openers.at(-1)?.(pageId);
}

/** Whether Help is open, for whoever routes keys around it. */
export function isHelpOpen(): boolean {
  return helpOpen;
}

/** The window: its ×, the rail of pages beside the page, then the source and version. */
function helpPanel(
  close: () => void,
  pageId: string | undefined,
  restartTutorial: HelpRestartTutorial | undefined,
): { readonly panel: HTMLElement; readonly focus: HTMLElement } {
  const panel = h("div", "screen help-screen help-window");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-label", t("help.label"));
  // A press inside keeps the focus, and so Esc, in the window.
  panel.tabIndex = -1;
  panel.appendChild(overlayClose(close));

  const docs = loadedPlayerDocs(locale());
  const pages = docs?.pages ?? [];
  const pane = h("article", "help-page");
  const footer = h("div", "help-footer");
  // The AGPL's network clause: whoever plays it is offered the source (#1442).
  const source = h("a", "help-source", t("help.source"));
  source.setAttribute("href", SOURCE_URL);
  // A new tab, so reading the source never leaves the game.
  source.setAttribute("target", "_blank");
  source.setAttribute("rel", "noopener");
  // Selectable, for a bug report (#2798).
  footer.append(
    source,
    h("p", "help-version", versionLine(__VIBEWARS_RELEASE__, __VIBEWARS_BUILD__)),
  );

  // The section a link asked for, scrolled to once its page is drawn.
  let anchor: string | undefined;
  const show = (id: string): void => {
    if (id === TRAILER_PAGE.id) {
      pane.dataset.page = TRAILER_PAGE.id;
      pane.replaceChildren();
      mountTrailer(pane);
    } else if (id === LICENCES_PAGE.id) {
      pane.dataset.page = LICENCES_PAGE.id;
      pane.replaceChildren();
      mountLicences(pane);
    } else {
      const page = pages.find((candidate) => candidate.id === id);
      if (docs === undefined || page === undefined) {
        return;
      }
      pane.dataset.page = page.id;
      pane.replaceChildren(...docs.render(page).map(toDom));
    }
    pane.scrollTop = 0;
    // A link to a section opens at its heading (#3812). Looked up in the
    // pane: an id is not unique across the app.
    if (anchor !== undefined) {
      const section = [...pane.querySelectorAll("[id]")].find((node) => node.id === anchor);
      section?.scrollIntoView({ block: "start" });
    }
  };
  const rail = mountFlyoutRail({
    label: t("help.pages"),
    note: docs === undefined ? t("help.docsFailed") : undefined,
    entries: [...pages, restartEntry(close, restartTutorial), TRAILER_PAGE, LICENCES_PAGE],
    pane,
    show,
    initial: pageId,
    drilled: pageId !== undefined,
  });
  // A link to another page stays in the window.
  pane.addEventListener("click", (event) => {
    const target = event.target;
    const link = target instanceof Element ? target.closest<HTMLElement>("a[data-page]") : null;
    if (link?.dataset.page !== undefined) {
      event.preventDefault();
      anchor = link.dataset.anchor;
      rail.select(link.dataset.page);
      anchor = undefined;
    }
  });

  panel.append(rail.element, footer);
  return { panel, focus: rail.focusTarget() };
}

/**
 * Restart tutorial, in the rail under the doc pages (#4333): it closes
 * Help and starts the tutorial from its first station. Disabled, saying
 * why, off the menu or while anything else is under way.
 */
function restartEntry(
  close: () => void,
  restart: HelpRestartTutorial | undefined,
): FlyoutRailEntry {
  return {
    id: "restart-tutorial",
    title: t("help.restartTutorial"),
    run: () => {
      close();
      restart?.onRestartTutorial();
    },
    unavailable: restart?.canRestartTutorial() === true ? undefined : t("help.restartTutorialBusy"),
  };
}

/** A sanitised node as DOM: only `DocTag`s, attributes set one by one, text as text. */
function toDom(node: DocNode): Node {
  if (node.kind === "text") {
    return document.createTextNode(node.text);
  }
  const element = document.createElement(node.tag);
  for (const [name, value] of Object.entries(node.attrs)) {
    element.setAttribute(name, value);
  }
  element.append(...node.children.map(toDom));
  return element;
}
