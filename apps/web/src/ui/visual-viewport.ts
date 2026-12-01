/**
 * A phone's on-screen keyboard and the page under it (#4488).
 *
 * A text field that takes focus brings up the keyboard, and the browser
 * scrolls the page or shrinks it to keep the field in sight. When the
 * field lets go, nothing in the game asked for that back: the page could
 * stay scrolled, the arena sized for half a screen, and the bottom of the
 * HUD sat over black. The page is never meant to scroll (every panel
 * scrolls inside itself), so once no field is typed into, it is put back
 * at the top and whoever sizes to it measures again.
 */

/** What `settlePage` reads of the window: `window` itself, or a test's fake. */
export interface SettlingPage {
  readonly document: {
    readonly activeElement: { matches(selectors: string): boolean } | null;
    readonly scrollingElement: { scrollTop: number } | null;
  };
  readonly visualViewport: (EventTarget & { readonly scale: number }) | null;
  scrollTo(x: number, y: number): void;
}

/** A field the keyboard is up for while it has focus. */
const TYPED_INTO = "input, textarea, select, [contenteditable]";

/** Whether something is being typed into, so the keyboard is up on purpose. */
function typing(page: SettlingPage): boolean {
  return page.document.activeElement?.matches(TYPED_INTO) ?? false;
}

/** The page back at its top, unless a field is typed into. */
export function settlePage(page: SettlingPage): void {
  if (typing(page)) {
    return;
  }
  page.scrollTo(0, 0);
  const scrolling = page.document.scrollingElement;
  if (scrolling !== null && scrolling.scrollTop !== 0) {
    scrolling.scrollTop = 0;
  }
}

/**
 * Settle the page whenever the visible part of it resizes with no field
 * typed into, as the keyboard goes away, and then `onSettled`, for the
 * arena to measure its parent again. A player who pinched to zoom in is
 * left where they looked. Nothing where the browser has no
 * `visualViewport`. Returns what stops it.
 */
export function watchVisualViewport(page: SettlingPage, onSettled: () => void): () => void {
  const visual = page.visualViewport;
  if (visual === null) {
    return () => undefined;
  }
  const settle = (): void => {
    if (typing(page) || visual.scale > 1) {
      return;
    }
    settlePage(page);
    onSettled();
  };
  visual.addEventListener("resize", settle);
  return () => {
    visual.removeEventListener("resize", settle);
  };
}
