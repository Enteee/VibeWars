import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { t } from "../i18n/index.js";
import { FakeElement } from "./fake-dom.test-support.js";
import { createReplayBar, type ReplayBarOptions } from "./replay-bar.js";

function setUp(options: Partial<ReplayBarOptions> = {}) {
  const onPlaying = vi.fn();
  const onSpeed = vi.fn();
  const bar = createReplayBar({
    totalSeconds: 125,
    cutShort: false,
    onPlaying,
    onSpeed,
    ...options,
  });
  const element = bar.element as unknown as FakeElement;
  const all = (name: string, under = element): FakeElement[] =>
    under.children.flatMap((child) => [
      ...(child.classList.contains(name) ? [child] : []),
      ...all(name, child),
    ]);
  const press = (pressed: FakeElement | undefined): void => {
    for (const listener of pressed?.listeners.get("click") ?? []) {
      (listener as unknown as (event: { detail: number }) => void)({ detail: 0 });
    }
  };
  return { bar, all, press, onPlaying, onSpeed };
}

describe("createReplayBar (#6133)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts playing at 1x; its button and Space pause and play", () => {
    const { bar, all, press, onPlaying } = setUp();
    const [play] = all("replay-play");
    expect(play?.textContent).toBe(t("replay.pause"));
    press(play);
    expect(play?.textContent).toBe(t("replay.play"));
    bar.toggle();
    expect(play?.textContent).toBe(t("replay.pause"));
    expect(onPlaying.mock.calls).toEqual([[false], [true]]);
  });

  it("marks the one speed chosen", () => {
    const { all, press, onSpeed } = setUp();
    const speeds = all("replay-speed");
    const marked = (): (string | null)[] =>
      speeds.map((speed) => speed.getAttribute("aria-pressed"));
    expect(speeds.map((speed) => speed.textContent)).toEqual(
      [0.5, 1, 2, 4].map((speed) => t("replay.speed", { speed })),
    );
    expect(marked()).toEqual(["false", "true", "false", "false"]);
    press(speeds[3]);
    expect(marked()).toEqual(["false", "false", "false", "true"]);
    expect(onSpeed.mock.calls).toEqual([[4]]);
  });

  it("tells how far it is, and from the start that a recording stops early", () => {
    const { bar, all } = setUp();
    expect(all("replay-time")[0]?.textContent).toBe("0:00 / 2:05");
    bar.update(61.4);
    expect(all("replay-time")[0]?.textContent).toBe("1:01 / 2:05");
    expect(all("replay-cut-short")).toEqual([]);
    expect(setUp({ cutShort: true }).all("replay-cut-short")[0]?.textContent).toBe(
      t("replay.cutShort"),
    );
  });

  it("has nothing left to press at the end, by Space either", () => {
    const { bar, all, onPlaying } = setUp();
    bar.over();
    expect([...all("replay-play"), ...all("replay-speed")].every((node) => node.disabled)).toBe(
      true,
    );
    bar.toggle();
    expect(onPlaying).not.toHaveBeenCalled();
  });
});
