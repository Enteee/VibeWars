import { afterEach, describe, expect, it, vi } from "vitest";

import {
  attachFullscreenButton,
  fullscreenButtonState,
  fullscreenTarget,
  type FullscreenKeyboard,
} from "./fullscreen.js";

const { toast } = vi.hoisted(() => ({ toast: vi.fn(() => () => undefined) }));
vi.mock("./kit.js", () => ({ toast }));

/** Just enough of a button: its icon, attributes and click listener. */
class FakeButton {
  hidden = false;
  title = "";
  readonly icon = { src: "" };
  readonly attributes = new Map<string, string>();
  click: (() => void) | undefined;

  querySelector(): { src: string } {
    return this.icon;
  }
  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }
  addEventListener(_type: string, listener: () => void): void {
    this.click = listener;
  }
  removeEventListener(): void {
    this.click = undefined;
  }
}

/** What goes fullscreen, the same in every fake document, as \`<html>\` is. */
const ENTRY = {} as Element;

/** A document whose fullscreen the test flips, as the browser would. */
function fakeDocument(enabled: boolean) {
  const listeners = new Set<() => void>();
  const doc = {
    fullscreenEnabled: enabled,
    fullscreenElement: null as Element | null,
    exitFullscreen: vi.fn(() => Promise.resolve()),
    addEventListener: (_type: string, listener: () => void) => {
      listeners.add(listener);
    },
    removeEventListener: (_type: string, listener: () => void) => {
      listeners.delete(listener);
    },
  };
  return {
    doc,
    /** The browser enters or leaves fullscreen, by a click or its own Esc. */
    set(fullscreen: boolean) {
      doc.fullscreenElement = fullscreen ? ENTRY : null;
      for (const listener of [...listeners]) {
        listener();
      }
    },
  };
}

/**
 * Keyboard Lock as Chromium has it: `lock` resolves, or is refused, and a
 * second `lock` before the first settles aborts the first.
 */
function fakeKeyboard(refuse = false) {
  let pending: ((error: Error) => void) | null = null;
  return {
    lock: vi.fn((_keys: string[]) => {
      pending?.(new DOMException("superseded by a subsequent lock()", "AbortError"));
      if (refuse) {
        return Promise.reject(new Error("not allowed"));
      }
      return new Promise<void>((resolve, reject) => {
        pending = reject;
        setTimeout(() => {
          pending = null;
          resolve();
        }, 0);
      });
    }),
    unlock: vi.fn(),
  };
}

/** \`keyboard\` undefined is a browser without Keyboard Lock, as Firefox. */
function attach(enabled = true, ...keyboards: [FullscreenKeyboard?]) {
  const keyboard = keyboards.length === 0 ? fakeKeyboard() : keyboards[0];
  return attachTo(fakeDocument(enabled), keyboard);
}

/** Another button on `page`, as the top bar's and a match's share one. */
function attachTo(page: ReturnType<typeof fakeDocument>, keyboard: FullscreenKeyboard) {
  const button = new FakeButton();
  const target = { requestFullscreen: vi.fn(() => Promise.resolve()) };
  const detach = attachFullscreenButton(
    button as unknown as HTMLButtonElement,
    target as unknown as HTMLElement,
    page.doc,
    keyboard,
  );
  return { button, target, page, detach };
}

/** Let a refused `lock`'s catch run. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe("the fullscreen button (#454)", () => {
  it("shows the window as it is, not what a click does", () => {
    expect(fullscreenButtonState(false).icon).toMatch(/\/ui\/fullscreen\.svg$/);
    expect(fullscreenButtonState(true).icon).toMatch(/\/ui\/fullscreen-exit\.svg$/);
    expect(fullscreenButtonState(true).pressed).toBe("true");
    expect(fullscreenButtonState(false).title).not.toBe(fullscreenButtonState(true).title);
  });

  it("is hidden where there is no fullscreen to have", () => {
    expect(attach(false).button.hidden).toBe(true);
    expect(attach(true).button.hidden).toBe(false);
  });

  it("asks for fullscreen on the app, and leaves it once in", () => {
    const { button, target, page } = attach();
    button.click?.();
    expect(target.requestFullscreen).toHaveBeenCalledOnce();
    page.set(true);
    button.click?.();
    expect(page.doc.exitFullscreen).toHaveBeenCalledOnce();
  });

  it("follows the window when the browser leaves fullscreen itself", () => {
    const { button, page } = attach();
    page.set(true);
    expect(button.icon.src).toMatch(/fullscreen-exit\.svg$/);
    expect(button.attributes.get("aria-pressed")).toBe("true");
    page.set(false);
    expect(button.icon.src).toMatch(/\/fullscreen\.svg$/);
    expect(button.attributes.get("aria-pressed")).toBe("false");
  });

  it("lets go of the page when detached", () => {
    const { button, page, detach } = attach();
    detach();
    expect(button.click).toBeUndefined();
    page.set(true);
    expect(button.icon.src).toMatch(/\/fullscreen\.svg$/);
  });
});

describe("Esc in fullscreen (#4413)", () => {
  afterEach(() => {
    toast.mockClear();
    vi.restoreAllMocks();
  });

  it("holds only Esc while fullscreen, and lets go on leaving", () => {
    const keyboard = fakeKeyboard();
    const { page } = attach(true, keyboard);
    page.set(true);
    expect(keyboard.lock).toHaveBeenCalledOnce();
    expect(keyboard.lock).toHaveBeenCalledWith(["Escape"]);
    expect(keyboard.unlock).not.toHaveBeenCalled();
    page.set(false);
    expect(keyboard.unlock).toHaveBeenCalledOnce();
  });

  it("keeps Esc held when one of two buttons is detached in fullscreen", () => {
    const keyboard = fakeKeyboard();
    const topbar = attach(true, keyboard);
    const match = attachTo(topbar.page, keyboard);
    topbar.page.set(true);
    match.detach();
    expect(keyboard.unlock).not.toHaveBeenCalled();
    topbar.page.set(false);
    expect(keyboard.unlock).toHaveBeenCalledOnce();
  });

  it("holds Esc when attached while already fullscreen, once a button has it", () => {
    const keyboard = fakeKeyboard();
    const page = fakeDocument(true);
    page.doc.fullscreenElement = ENTRY;
    attachTo(page, keyboard);
    expect(keyboard.lock).toHaveBeenCalledOnce();
    expect(keyboard.lock).toHaveBeenLastCalledWith(["Escape"]);
    attachTo(page, keyboard);
    expect(keyboard.lock).toHaveBeenCalledOnce();
    page.set(false);
  });

  it("asks once per entry with two buttons, so Chromium aborts nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const keyboard = fakeKeyboard();
    const topbar = attach(true, keyboard);
    attachTo(topbar.page, keyboard);
    topbar.page.set(true);
    await settle();
    expect(keyboard.lock).toHaveBeenCalledOnce();
    expect(warn).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
    topbar.page.set(false);
    topbar.page.set(true);
    expect(keyboard.lock).toHaveBeenCalledTimes(2);
    topbar.page.set(false);
  });

  it("says Esc leaves where there is no Keyboard Lock", () => {
    const { page } = attach(true, undefined);
    expect(() => page.set(true)).not.toThrow();
    expect(toast).toHaveBeenCalledOnce();
    expect(toast).toHaveBeenCalledWith(expect.stringContaining("⛶"));
    page.set(false);
  });

  it("warns and says Esc leaves when the lock is refused", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { page } = attach(true, fakeKeyboard(true));
    page.set(true);
    await settle();
    expect(warn).toHaveBeenCalledOnce();
    expect(toast).toHaveBeenCalledOnce();
    page.set(false);
  });

  it("says nothing where the lock was taken", async () => {
    const { page } = attach();
    page.set(true);
    await settle();
    expect(toast).not.toHaveBeenCalled();
    page.set(false);
  });

  it("says it once per entry, however many buttons are attached", () => {
    const first = attach(true, undefined);
    const second = attach(true, undefined);
    // One document: both buttons hear the same change.
    first.page.set(true);
    second.page.set(true);
    expect(toast).toHaveBeenCalledTimes(1);
    first.page.set(false);
    second.page.set(false);
    first.page.set(true);
    expect(toast).toHaveBeenCalledTimes(2);
    first.page.set(false);
  });
});

describe("what goes fullscreen (#2012)", () => {
  it("is the whole document, so tooltips on <body> are drawn too", () => {
    const root = {};
    vi.stubGlobal("document", { documentElement: root });
    try {
      expect(fullscreenTarget()).toBe(root);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
