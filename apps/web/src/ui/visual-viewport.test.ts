import { describe, expect, it } from "vitest";

import { settlePage, watchVisualViewport, type SettlingPage } from "./visual-viewport.js";

/** A window whose keyboard can be brought up and put away (#4488). */
function fakePage(options: { visual?: boolean } = {}) {
  const visual = new EventTarget() as EventTarget & { scale: number };
  visual.scale = 1;
  const scrolling = { scrollTop: 0 };
  let focused: string | null = null;
  const page = {
    document: {
      get activeElement() {
        const tag = focused;
        return tag === null ? null : { matches: (selectors: string) => selectors.includes(tag) };
      },
      scrollingElement: scrolling,
    },
    visualViewport: options.visual === false ? null : visual,
    scrollY: 0,
    scrollTo(_x: number, y: number) {
      this.scrollY = y;
    },
  } satisfies SettlingPage & { scrollY: number };
  return {
    page,
    scrolling,
    focus(tag: string | null) {
      focused = tag;
    },
    /** The keyboard up for a field near the bottom: the page scrolled to show it. */
    keyboardUp() {
      page.scrollY = 300;
      scrolling.scrollTop = 300;
      visual.dispatchEvent(new Event("resize"));
    },
    keyboardDown() {
      visual.dispatchEvent(new Event("resize"));
    },
    visual,
  };
}

describe("settlePage", () => {
  it("puts a scrolled page back at its top", () => {
    const fake = fakePage();
    fake.page.scrollY = 200;
    fake.scrolling.scrollTop = 200;
    settlePage(fake.page);
    expect(fake.page.scrollY).toBe(0);
    expect(fake.scrolling.scrollTop).toBe(0);
  });

  it("leaves a page alone while a field is typed into", () => {
    const fake = fakePage();
    fake.focus("input");
    fake.page.scrollY = 200;
    settlePage(fake.page);
    expect(fake.page.scrollY).toBe(200);
  });
});

describe("watchVisualViewport", () => {
  it("settles the page and re-measures once the keyboard is gone, every time", () => {
    const fake = fakePage();
    let measured = 0;
    watchVisualViewport(fake.page, () => {
      measured += 1;
    });
    for (let round = 0; round < 2; round += 1) {
      fake.focus("input");
      fake.keyboardUp();
      expect(fake.page.scrollY).toBe(300);
      expect(measured).toBe(round);
      fake.focus(null);
      fake.keyboardDown();
      expect(fake.page.scrollY).toBe(0);
      expect(fake.scrolling.scrollTop).toBe(0);
      expect(measured).toBe(round + 1);
    }
  });

  it("leaves a player zoomed in where they looked", () => {
    const fake = fakePage();
    let measured = 0;
    watchVisualViewport(fake.page, () => {
      measured += 1;
    });
    fake.page.scrollY = 120;
    fake.visual.scale = 2;
    fake.keyboardDown();
    expect(fake.page.scrollY).toBe(120);
    expect(measured).toBe(0);
  });

  it("stops when asked, and is nothing where there is no visualViewport", () => {
    const fake = fakePage();
    let measured = 0;
    const stop = watchVisualViewport(fake.page, () => {
      measured += 1;
    });
    stop();
    fake.keyboardDown();
    expect(measured).toBe(0);

    const bare = fakePage({ visual: false });
    expect(() => {
      watchVisualViewport(bare.page, () => undefined)();
    }).not.toThrow();
  });
});
