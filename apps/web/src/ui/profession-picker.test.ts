import type { ProfessionId } from "@vibewars/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeElement } from "./fake-dom.test-support.js";
import {
  gridShift,
  mountProfessionPicker,
  type ProfessionPickerOptions,
} from "./profession-picker.js";

describe("the profession picker (#4325)", () => {
  let picks: (readonly [ProfessionId, ProfessionId | undefined])[];

  beforeEach(() => {
    picks = [];
    vi.stubGlobal("Node", FakeElement);
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      documentElement: { clientWidth: 390, dir: "ltr" },
    });
    vi.stubGlobal("window", {
      scrollX: 0,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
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
});

describe("gridShift (#4342)", () => {
  it("leaves a grid that fits where it is", () => {
    expect(gridShift(20, 300, 390, 8)).toBe(0);
  });

  it("moves one past the right edge left, to the margin", () => {
    expect(gridShift(200, 300, 390, 8)).toBe(-118);
  });

  it("moves one past the left edge right, to the margin", () => {
    expect(gridShift(-40, 300, 390, 8)).toBe(48);
  });

  it("keeps one wider than the room to the start margin", () => {
    expect(gridShift(200, 380, 390, 8)).toBe(-192);
  });
});
