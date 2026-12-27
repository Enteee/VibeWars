import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { endLineSetter, type EndLine } from "./end-line.js";
import { FakeElement } from "./fake-dom.test-support.js";

describe("endLineSetter", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("offers Watch once there is a replay, on the line that is up (#6133)", () => {
    const end = new FakeElement();
    const set = endLineSetter(end as unknown as HTMLElement);
    const watched = vi.fn();
    const line: EndLine = {
      text: "Back to lobby in 9 s",
      button: "Now",
      onPress: () => undefined,
      stop: undefined,
      watch: undefined,
    };
    set(line);
    const [root] = end.children;
    const watch = root?.children.at(-1);
    expect(watch?.hidden).toBe(true);
    set({ ...line, watch: { button: "Watch", onPress: watched } });
    expect(end.children).toEqual([root]);
    expect(watch?.hidden).toBe(false);
    expect(watch?.textContent).toBe("Watch");
    for (const listener of watch?.listeners.get("click") ?? []) {
      (listener as () => void)();
    }
    expect(watched).toHaveBeenCalledOnce();
  });
});
