/**
 * A window that drops from a top-bar or HUD button (#2385): the music
 * selector's, the Lobby's and Options (#2386). A click on the button opens it and another
 * shuts it, as do Esc inside it and a click outside it; focus goes back to
 * the button. One is open at a time on the page: opening one shuts the other.
 */

/** What a popover shows while it is open. */
export interface PopoverContent {
  readonly element: HTMLElement;
  /** Where focus goes once it is in the page. */
  readonly focus: HTMLElement;
  /** Whether a click outside leaves it open for now: Options while a key is rebound (#2386). */
  readonly holdsOpen?: () => boolean;
  /** Stop listening; the popover takes the element out itself. */
  dispose(): void;
}

/** The popover open now, page-wide, and how to shut it without stealing focus. */
let shutOpen: (() => void) | undefined;

/** Who takes focus back from a popover in place of its trigger, by trigger (#3923). */
const standIns = new WeakMap<HTMLElement, () => HTMLElement>();

/**
 * When a popover from `trigger` shuts, focus goes to `standIn()` rather
 * than to `trigger`: a match's ☰ (#3923), when `trigger` is folded away in
 * its shut menu and could not hold it.
 */
export function refocusVia(trigger: HTMLElement, standIn: () => HTMLElement): void {
  standIns.set(trigger, standIn);
}

/** Shut whichever popover is open (#2385): Help opens over it, a match takes the page. */
export function closeTopbarPopover(): void {
  shutOpen?.();
}

/** Whether a popover is open: the page is in use, so no reload under it (#2386). */
export function isTopbarPopoverOpen(): boolean {
  return shutOpen !== undefined;
}

/**
 * Hang a popover off `trigger`, in `parent`: `build` makes its content each
 * time it opens, handed the popover's own close, and the content is disposed
 * of each time it shuts. The popover keeps no state of its own. `open`
 * opens it as a press on `trigger` would, and leaves it be if it is open.
 * `ready`, asked at each opening, may give what `build` has to wait for; it
 * never rejects. Whatever would shut the popover calls off one still waiting.
 */
export function attachTopbarPopover(
  trigger: HTMLButtonElement,
  parent: HTMLElement,
  build: (close: () => void) => PopoverContent,
  ready?: () => Promise<void> | undefined,
): { readonly open: () => void; dispose(): void } {
  let open: PopoverContent | undefined;
  /** What the opening under way waits for. */
  let waiting: Promise<void> | undefined;
  const onKeydown = (event: KeyboardEvent): void => {
    // Esc here is this popover's, never an overlay's under it.
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };
  const shut = (refocus: boolean): void => {
    waiting = undefined;
    if (shutOpen === quiet) {
      shutOpen = undefined;
    }
    if (open === undefined) {
      return;
    }
    const closing = open;
    open = undefined;
    closing.element.removeEventListener("keydown", onKeydown);
    closing.dispose();
    closing.element.remove();
    trigger.setAttribute("aria-expanded", "false");
    if (refocus) {
      (standIns.get(trigger)?.() ?? trigger).focus();
    }
  };
  const close = (): void => {
    shut(true);
  };
  const quiet = (): void => {
    shut(false);
  };
  const show = (): void => {
    if (open !== undefined || waiting !== undefined) {
      return;
    }
    closeTopbarPopover();
    const wait = ready?.();
    if (wait === undefined) {
      showNow();
      return;
    }
    waiting = wait;
    shutOpen = quiet;
    void wait.then(() => {
      if (waiting === wait) {
        waiting = undefined;
        showNow();
      }
    });
  };
  const showNow = (): void => {
    open = build(close);
    open.element.setAttribute("role", "dialog");
    open.element.addEventListener("keydown", onKeydown);
    parent.appendChild(open.element);
    shutOpen = quiet;
    trigger.setAttribute("aria-expanded", "true");
    open.focus.focus();
  };
  const toggle = (): void => {
    if (open !== undefined) {
      close();
    } else {
      show();
    }
  };
  const onOutside = (event: PointerEvent): void => {
    const target = event.target;
    if (waiting !== undefined && target instanceof Node && !trigger.contains(target)) {
      quiet();
    } else if (
      open !== undefined &&
      target instanceof Node &&
      !open.element.contains(target) &&
      !trigger.contains(target) &&
      open.holdsOpen?.() !== true
    ) {
      close();
    }
  };
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  trigger.addEventListener("click", toggle);
  document.addEventListener("pointerdown", onOutside);
  return {
    open: show,
    dispose() {
      trigger.removeEventListener("click", toggle);
      document.removeEventListener("pointerdown", onOutside);
      shut(false);
    },
  };
}
