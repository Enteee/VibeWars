import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { attachHelpWindow, isHelpOpen, openHelp, type HelpWindowOptions } from "./help-screen.js";
import { setLocale } from "../i18n/index.js";
import { en } from "../i18n/en.js";
import { loadPlayerDocs } from "./player-docs.js";
import { attachTopbarPopover, closeTopbarPopover } from "./topbar-popover.js";

vi.mock("./player-docs.js", { spy: true });

/** Loaded, as they are soon after the menu (#5798): Help opens at once. */
const { pages: DOC_PAGES } = await loadPlayerDocs("en");

type Listener = (event: FakeEvent) => void;

interface FakeEvent {
  key?: string;
  target?: FakeElement;
  stopPropagation?: () => void;
  preventDefault?: () => void;
}

/** Every element focus went to in the fake page, the last one holding it. */
const focusLog: FakeElement[] = [];
const focused = (): FakeElement | undefined => focusLog.at(-1);

/** Just enough DOM for Help's window; the unit tests run in Node. */
class FakeElement {
  className = "";
  textContent = "";
  hidden = false;
  title = "";
  type = "";
  tabIndex = 0;
  value = "";
  scrollTop = 0;
  readonly dataset: Record<string, string> = {};
  readonly style = { setProperty: (): void => undefined };
  parent: FakeElement | undefined;
  readonly tagName: string;
  children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  readonly listeners = new Map<string, Listener[]>();
  readonly classList = {
    add: (name: string): void => {
      this.classList.toggle(name, true);
    },
    remove: (name: string): void => {
      this.classList.toggle(name, false);
    },
    contains: (name: string): boolean => this.className.split(" ").includes(name),
    toggle: (name: string, on: boolean): void => {
      const names = this.className.split(" ").filter((other) => other !== "" && other !== name);
      this.className = (on ? [...names, name] : names).join(" ");
    },
  };

  constructor(tagName: string) {
    this.tagName = tagName;
  }

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
    if (name.startsWith("data-")) {
      this.dataset[name.slice("data-".length)] = value;
    }
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name: string): void {
    this.attributes.delete(name);
  }

  addEventListener(type: string, listener: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.listeners.set(
      type,
      (this.listeners.get(type) ?? []).filter((other) => other !== listener),
    );
  }

  appendChild(child: FakeElement): FakeElement {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  append(...children: FakeElement[]): void {
    for (const child of children) {
      this.appendChild(child);
    }
  }

  replaceChildren(...children: FakeElement[]): void {
    this.children = [];
    this.append(...children);
  }

  remove(): void {
    if (this.parent !== undefined) {
      this.parent.children = this.parent.children.filter((child) => child !== this);
      this.parent = undefined;
    }
  }

  contains(node: FakeElement): boolean {
    return node === this || this.children.some((child) => child.contains(node));
  }

  /** Only the one selector Help asks for: a link to another page. */
  closest(selector: string): FakeElement | null {
    expect(selector).toBe("a[data-page]");
    if (this.tagName === "a" && this.dataset.page !== undefined) {
      return this;
    }
    return this.parent?.closest(selector) ?? null;
  }

  getBoundingClientRect(): { bottom: number } {
    return { bottom: 40 };
  }

  focus(): void {
    focusLog.push(this);
  }

  fire(type: string, event: FakeEvent = {}): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener({ stopPropagation: () => undefined, preventDefault: () => undefined, ...event });
    }
  }

  /** Every element under this one, depth first. */
  all(): FakeElement[] {
    return this.children.flatMap((child) => [child, ...child.all()]);
  }

  find(className: string): FakeElement | undefined {
    return this.all().find((node) => node.className.split(" ").includes(className));
  }
}

const page = new FakeElement("document");
const body = new FakeElement("body");

beforeEach(() => {
  focusLog.length = 0;
  page.listeners.clear();
  body.children = [];
  vi.stubGlobal("Node", FakeElement);
  vi.stubGlobal("Element", FakeElement);
  vi.stubGlobal("__VIBEWARS_RELEASE__", "0.0.0");
  vi.stubGlobal("__VIBEWARS_BUILD__", "test");
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("document", {
    body,
    documentElement: {},
    createElement: (tag: string) => new FakeElement(tag),
    createTextNode: (text: string) =>
      Object.assign(new FakeElement("#text"), { textContent: text }),
    addEventListener: (type: string, listener: Listener) => {
      page.addEventListener(type, listener);
    },
    removeEventListener: (type: string, listener: Listener) => {
      page.removeEventListener(type, listener);
    },
  });
});

afterEach(() => {
  closeTopbarPopover();
  vi.unstubAllGlobals();
});

/** A [?] with Help attached, and the window while it is open. */
function helpButton(options?: HelpWindowOptions): {
  trigger: FakeElement;
  window: () => FakeElement | undefined;
} {
  const trigger = new FakeElement("button");
  attachHelpWindow(trigger as unknown as HTMLButtonElement, options);
  return { trigger, window: () => body.find("help-window") };
}

const shownPage = (window: FakeElement | undefined): string | undefined =>
  window?.find("help-page")?.dataset.page;

const entry = (window: FakeElement | undefined, id: string): FakeElement | undefined =>
  window?.all().find((node) => node.className === "flyout-rail-entry" && node.dataset.id === id);

describe("Help as a window from [?] (#3552)", () => {
  const first = DOC_PAGES[0]?.id;

  it("opens on the first page, a dialog that leaves the screen under it usable", () => {
    const { trigger, window } = helpButton();
    trigger.fire("click");
    expect(isHelpOpen()).toBe(true);
    expect(window()?.getAttribute("role")).toBe("dialog");
    expect(window()?.getAttribute("aria-modal")).toBe("false");
    expect(shownPage(window())).toBe(first);
    // The open page's rail entry has the focus, so the keyboard can choose a page.
    expect(focused()).toBe(entry(window(), first ?? ""));
  });

  it("shuts on a second press, Esc and a press outside, and gives focus back to [?]", () => {
    const { trigger, window } = helpButton();
    trigger.fire("click");
    trigger.fire("click");
    expect(window()).toBeUndefined();
    expect(isHelpOpen()).toBe(false);
    expect(focused()).toBe(trigger);

    trigger.fire("click");
    window()?.fire("keydown", { key: "Escape" });
    expect(window()).toBeUndefined();
    expect(focused()).toBe(trigger);

    trigger.fire("click");
    page.fire("pointerdown", { target: new FakeElement("canvas") });
    expect(window()).toBeUndefined();
    expect(focused()).toBe(trigger);
  });

  it("lists every page in the rail, the trailer and licences last", () => {
    const { trigger, window } = helpButton();
    trigger.fire("click");
    const ids = window()
      ?.all()
      .filter((node) => node.className === "flyout-rail-entry")
      .map((node) => node.dataset.id);
    expect(ids).toEqual([...DOC_PAGES.map((doc) => doc.id), "trailer", "licences"]);
    expect(ids).toHaveLength(14);
  });

  it("switches page from the rail, and on a link to another page", () => {
    const { trigger, window } = helpButton();
    trigger.fire("click");
    entry(window(), "controls")?.fire("click");
    expect(shownPage(window())).toBe("controls");

    const link = new FakeElement("a");
    link.setAttribute("data-page", "glossary");
    window()?.find("help-page")?.appendChild(link);
    window()?.find("help-page")?.fire("click", { target: link });
    expect(shownPage(window())).toBe("glossary");
    expect(entry(window(), "glossary")?.getAttribute("aria-current")).toBe("page");
    expect(entry(window(), "controls")?.getAttribute("aria-current")).toBeNull();
  });

  it("shuts when another popover opens, one window at a time", () => {
    const { trigger, window } = helpButton();
    const other = new FakeElement("button");
    attachTopbarPopover(
      other as unknown as HTMLButtonElement,
      body as unknown as HTMLElement,
      () => {
        const element = new FakeElement("div");
        return {
          element: element as unknown as HTMLElement,
          focus: element as unknown as HTMLElement,
          dispose: () => undefined,
        };
      },
    );
    trigger.fire("click");
    other.fire("click");
    expect(window()).toBeUndefined();
    expect(isHelpOpen()).toBe(false);
  });

  it("opens on a given page from the [?] attached last", () => {
    const { window } = helpButton();
    openHelp("controls");
    expect(shownPage(window())).toBe("controls");
    // Open already: it moves to the page asked for.
    openHelp("glossary");
    expect(shownPage(window())).toBe("glossary");
  });

  it("waits for docs that are not loaded, once, and not past a press outside (#5798)", async () => {
    setLocale("fr", en);
    try {
      const { trigger, window } = helpButton();
      trigger.fire("click");
      expect(window()).toBeUndefined();
      page.fire("pointerdown", { target: new FakeElement("canvas") });
      openHelp("controls");
      await loadPlayerDocs("fr");
      await vi.waitFor(() => {
        expect(shownPage(window())).toBe("controls");
      });
      expect(body.children).toHaveLength(1);
    } finally {
      setLocale("en", en);
    }
  });

  it("says the guide did not load, and still opens on the rest (#5848)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const lost = new TypeError("Failed to fetch dynamically imported module: docs.js");
    vi.mocked(loadPlayerDocs).mockRejectedValueOnce(lost);
    const onDocsFailed = vi.fn();
    setLocale("de", en);
    try {
      helpButton({ onDocsFailed });
      // The HUD's [?] gives none of its own: the top bar's hears it.
      const { trigger, window } = helpButton();
      trigger.fire("click");
      await vi.waitFor(() => {
        expect(window()).toBeDefined();
      });
      expect(window()?.find("flyout-rail-note")?.textContent).toBe(
        "The guide did not load. Reload the page to try again.",
      );
      expect(entry(window(), "licences")).toBeDefined();
      expect(shownPage(window())).toBe("trailer");
      expect(onDocsFailed.mock.calls).toEqual([[lost]]);
    } finally {
      setLocale("en", en);
      warn.mockRestore();
    }
  });
});

describe("Restart tutorial in Help (#4333)", () => {
  const restart = (window: FakeElement | undefined): FakeElement | undefined =>
    window?.all().find((node) => node.dataset.id === "restart-tutorial");

  it("sits under the doc pages, above the trailer, as an action", () => {
    const { trigger, window } = helpButton();
    trigger.fire("click");
    const ids = window()
      ?.all()
      .filter((node) => node.classList.contains("flyout-rail-entry"))
      .map((node) => node.dataset.id);
    expect(ids?.slice(-3)).toEqual(["restart-tutorial", "trailer", "licences"]);
    expect(restart(window())?.classList.contains("flyout-rail-action")).toBe(true);
    expect(restart(window())?.textContent).toBe("Restart tutorial");
  });

  it("on the menu, closes Help and restarts the tutorial", () => {
    const onRestartTutorial = vi.fn();
    const { trigger, window } = helpButton({
      restartTutorial: { canRestartTutorial: () => true, onRestartTutorial },
    });
    trigger.fire("click");
    const page = shownPage(window());
    expect(restart(window())?.getAttribute("aria-disabled")).toBeNull();
    restart(window())?.fire("click");
    expect(onRestartTutorial).toHaveBeenCalledTimes(1);
    expect(isHelpOpen()).toBe(false);
    // It is no page: the one shown stayed until Help shut.
    expect(page).toBe(DOC_PAGES[0]?.id);
  });

  it("is disabled, saying why, off the menu and in a match's HUD, and does nothing", () => {
    let can = false;
    const onRestartTutorial = vi.fn();
    const { trigger, window } = helpButton({
      restartTutorial: { canRestartTutorial: () => can, onRestartTutorial },
    });
    trigger.fire("click");
    expect(restart(window())?.getAttribute("aria-disabled")).toBe("true");
    expect(restart(window())?.title).toBe("Leave the match or queue first");
    restart(window())?.fire("click");
    expect(onRestartTutorial).not.toHaveBeenCalled();
    expect(isHelpOpen()).toBe(true);
    // Asked again each time Help opens.
    trigger.fire("click");
    can = true;
    trigger.fire("click");
    expect(restart(window())?.getAttribute("aria-disabled")).toBeNull();
    closeTopbarPopover();

    const hud = helpButton();
    hud.trigger.fire("click");
    expect(restart(hud.window())?.getAttribute("aria-disabled")).toBe("true");
  });
});
