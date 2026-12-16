import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE_NAMESPACE } from "../storage/namespace.js";
import { displaySection, loadEliteMoments } from "./display-section.js";
import { FakeElement } from "./fake-dom.test-support.js";

describe("Options > Display (#5274)", () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    stored.clear();
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** Options opened afresh, as after a reload: its Elite moments box. */
  const open = (): FakeElement & { checked?: boolean } => {
    const container = new FakeElement();
    displaySection.mount(container as unknown as HTMLElement);
    const [box] = container.all("elite-moments-box");
    if (box === undefined) {
      throw new Error("no Elite moments box");
    }
    return box;
  };

  it("is on by default", () => {
    expect(loadEliteMoments()).toBe(true);
    expect(open().checked).toBe(true);
  });

  it("keeps the box unticked across a reload, and ticked again", () => {
    const box = open();
    box.checked = false;
    box.fire("change");
    expect(loadEliteMoments()).toBe(false);
    expect(open().checked).toBe(false);
    const again = open();
    again.checked = true;
    again.fire("change");
    expect(open().checked).toBe(true);
  });

  it("reads a malformed value as on", () => {
    stored.set(`${STORAGE_NAMESPACE}.elite-moments`, "maybe");
    expect(loadEliteMoments()).toBe(true);
  });
});
