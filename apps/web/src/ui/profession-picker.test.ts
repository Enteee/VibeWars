import type { ProfessionId } from "@vibewars/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeElement } from "./fake-dom.test-support.js";
import {
  gridShift,
  mountProfessionPicker,
  type ProfessionPickerOptions,
} from "./profession-picker.js";

describe("an open grid's shift into the window (#4342)", () => {
  it("does not move a grid that fits", () => {
    expect(gridShift(20, 300, 390, 8)).toBe(0);
  });

  it("moves one off the right edge back in", () => {
    expect(gridShift(200, 374, 390, 8)).toBe(-192);
  });

  it("moves one off the left edge back in", () => {
    expect(gridShift(-30, 300, 390, 8)).toBe(38);
  });

  it("keeps the start margin when the grid is wider than the window allows", () => {
    expect(gridShift(200, 400, 390, 8)).toBe(-192);
    expect(gridShift(-30, 400, 390, 8)).toBe(38);
  });
});

describe("the profession picker (#4325)", () => {
  let picks: (readonly [ProfessionId, ProfessionId | undefined])[];

  beforeEach(() => {
    picks = [];
    vi.stubGlobal("Node", FakeElement);
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      documentElement: { clientWidth: 1280 },
    });
    vi.stubGlobal("window", {
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
    vi.stubGlobal("scrollX", 0);
    vi.stubGlobal("getComputedStyle", () => ({ direction: "ltr" }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mounted(options: Partial<ProfessionPickerOptions> = {}): FakeElement {
    const host = new FakeElement();
    mountProfessionPicker(host as unknown as HTMLElement, {
      primary: "warrior",
      secondary: "monk",
      secondaries: "none-allowed",
      onPick: (primary, secondary) => picks.push([primary, secondary]),
      ...options,
    });
    return host;
  }
  const open = (host: FakeElement, which: "primary" | "secondary"): FakeElement[] => {
    host
      .all("editor-profession")
      .find((each) => each.dataset.which === which)
      ?.click();
    return host.all("profession-cell");
  };

  it("calls onPick with the pair a cell makes, and not for the current one", () => {
    const host = mounted();
    open(host, "secondary")
      .find((cell) => cell.dataset.profession === "ranger")
      ?.click();
    expect(picks).toEqual([["warrior", "ranger"]]);
    open(host, "primary")
      .find((cell) => cell.dataset.profession === "warrior")
      ?.click();
    expect(picks).toHaveLength(1);
  });

  it("shows the note under each cell when given, and none when not", () => {
    const noted = mounted({
      note: (primary, secondary) => ({ text: `${primary}/${String(secondary)}`, loss: false }),
    });
    const cells = open(noted, "secondary");
    const ranger = cells.find((cell) => cell.dataset.profession === "ranger");
    expect(ranger?.all("profession-cell-keeps")[0]?.textContent).toBe("warrior/ranger");
    expect(
      open(mounted(), "secondary").some((cell) => cell.all("profession-cell-keeps").length > 0),
    ).toBe(false);
  });

  it("offers (none) only when a secondary is not required", () => {
    const offered = (host: FakeElement) =>
      open(host, "secondary").map((cell) => cell.dataset.profession);
    expect(offered(mounted())[0]).toBe("none");
    const required = offered(mounted({ secondaries: "required" }));
    expect(required).not.toContain("none");
    expect(required).not.toContain("warrior");
  });

  it("shows what set says, telling no one", () => {
    const host = mounted();
    const picker = mountProfessionPicker(host as unknown as HTMLElement, {
      primary: "warrior",
      secondary: undefined,
      secondaries: "none-allowed",
      onPick: (primary, secondary) => picks.push([primary, secondary]),
    });
    picker.set("ranger", "mesmer");
    const values = host.all("editor-profession").map((each) => each.dataset.value);
    expect(values.slice(-2)).toEqual(["ranger", "mesmer"]);
    expect(picks).toEqual([]);
  });

  it("stays open when only the height changes, and closes when the width does", () => {
    const page = { clientWidth: 390 };
    const onResize: (() => void)[] = [];
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      documentElement: page,
    });
    vi.stubGlobal("window", {
      addEventListener: (type: string, listener: () => void) => {
        if (type === "resize") {
          onResize.push(listener);
        }
      },
      removeEventListener: () => undefined,
    });
    const host = mounted();
    open(host, "primary");
    const grid = host.all("profession-grid")[0];
    // The URL bar sliding away on scroll: same width, taller window.
    onResize.forEach((listener) => {
      listener();
    });
    expect(grid?.hidden).toBe(false);
    page.clientWidth = 844;
    onResize.forEach((listener) => {
      listener();
    });
    expect(grid?.hidden).toBe(true);
  });
});
