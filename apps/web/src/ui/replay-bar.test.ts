import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { t } from "../i18n/index.js";
import { FakeElement } from "./fake-dom.test-support.js";
import {
  createReplayBar,
  timeAt,
  trackShare,
  type ReplayBarOptions,
  type ReplayKey,
} from "./replay-bar.js";

function setUp(options: Partial<ReplayBarOptions> = {}) {
  const onPlaying = vi.fn();
  const onSpeed = vi.fn();
  const onSeek = vi.fn();
  const onFreeCamera = vi.fn();
  const bar = createReplayBar({
    totalSeconds: 125,
    cutShort: false,
    onPlaying,
    onSpeed,
    onSeek,
    onFreeCamera,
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
  /** Presses a key on the page. */
  const key = (code: string, held: Partial<ReplayKey> = {}): boolean =>
    bar.press({ code, ...NO_MODIFIER, ...held });
  /** A pointer on the timeline, whose track is 200 px wide from 100. */
  const [track] = all("replay-track");
  const point = (type: string, clientX: number, over = track, pointerType = "mouse"): void => {
    for (const listener of track?.listeners.get(type) ?? []) {
      (listener as unknown as (event: object) => void)({
        ...{ button: 0, pointerId: 1, pointerType, clientX, target: over },
        preventDefault: () => undefined,
      });
    }
  };
  Object.assign(track ?? {}, {
    getBoundingClientRect: () => ({ left: 100, width: 200 }),
    setPointerCapture: () => undefined,
  });
  return { bar, all, press, key, point, onPlaying, onSpeed, onSeek, onFreeCamera };
}

const NO_MODIFIER = {
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  repeat: false,
};

describe("createReplayBar (#6133)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      documentElement: { clientWidth: 800 },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts playing at 1x; its button and Space pause and play", () => {
    const { all, press, key, onPlaying } = setUp();
    const [play] = all("replay-play");
    expect(play?.textContent).toBe(t("replay.pause"));
    press(play);
    expect(play?.textContent).toBe(t("replay.play"));
    expect(key("Space")).toBe(true);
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
    const { bar, all, key, onPlaying, onSpeed } = setUp();
    bar.over();
    expect([...all("replay-play"), ...all("replay-speed")].every((node) => node.disabled)).toBe(
      true,
    );
    key("Space");
    key("BracketRight");
    expect(onPlaying).not.toHaveBeenCalled();
    expect(onSpeed).not.toHaveBeenCalled();
  });
});

describe("whom the camera follows (#6135)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      documentElement: { clientWidth: 800 },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("names them, and frees the camera by V or its button until told otherwise", () => {
    const { bar, all, press, key, onFreeCamera } = setUp();
    const [label] = all("replay-following");
    const [free] = all("replay-free");
    expect(label?.textContent).toBe("");
    bar.following("Ann");
    expect(label?.textContent).toBe(t("replay.following", { name: "Ann" }));
    expect(key("KeyV")).toBe(true);
    expect(key("KeyV", { repeat: true })).toBe(true);
    expect(onFreeCamera.mock.calls).toEqual([[true]]);
    expect(label?.textContent).toBe(t("replay.freeCamera"));
    expect(free?.getAttribute("aria-pressed")).toBe("true");
    press(free);
    expect(onFreeCamera).toHaveBeenLastCalledWith(false);
    expect(label?.textContent).toBe(t("replay.following", { name: "Ann" }));
    bar.freeCamera(true);
    expect(label?.textContent).toBe(t("replay.freeCamera"));
    bar.freeCamera(false);
    expect(free?.getAttribute("aria-pressed")).toBe("false");
    expect(onFreeCamera).toHaveBeenCalledTimes(2);
  });
});

describe("the timeline (#6134)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      documentElement: { clientWidth: 800 },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps a pointer to a time and a time to a place, at any width, within its ends", () => {
    for (const width of [200, 731, 1600]) {
      const track = { left: 40, width };
      expect(timeAt(40 + width / 4, track, 300)).toBeCloseTo(75);
      expect(timeAt(0, track, 300)).toBe(0);
      expect(timeAt(40 + width + 9, track, 300)).toBe(300);
      expect(timeAt(40 + trackShare(123, 300) * width, track, 300)).toBeCloseTo(123);
    }
    expect(timeAt(50, { left: 0, width: 0 }, 300)).toBe(0);
    expect([trackShare(400, 300), trackShare(-1, 300), trackShare(0, 0)]).toEqual([1, 0, 0]);
  });

  it("seeks once for a drag, where it is let go, its time shown meanwhile", () => {
    const { bar, all, point, onSeek } = setUp({ totalSeconds: 100 });
    point("pointermove", 150);
    point("pointerdown", 150);
    point("pointermove", 180);
    bar.update(3);
    expect(all("replay-time")[0]?.textContent).toBe("0:40 / 1:40");
    expect(onSeek).not.toHaveBeenCalled();
    point("pointermove", 250);
    point("pointerup", 250);
    expect(onSeek.mock.calls).toEqual([[75]]);
    // It stays there until the seek lands, whatever the replay still shows.
    bar.update(3);
    bar.seeking(0.426);
    expect(all("replay-time")[0]?.textContent).toBe("1:15 / 1:40");
    expect(all("replay-seeking")[0]?.textContent).toBe(t("replay.seeking", { percent: 42 }));
    bar.landed();
    bar.update(75);
    expect(all("replay-seeking")[0]?.textContent).toBe("");
    expect(all("replay-handle")[0]?.style.left).toBe("75.00%");
  });

  it("goes nowhere for a drag taken away", () => {
    const { all, point, onSeek } = setUp();
    point("pointerdown", 250);
    point("pointercancel", 250);
    point("pointerup", 250);
    expect(onSeek).not.toHaveBeenCalled();
    expect(all("replay-time")[0]?.textContent).toBe("0:00 / 2:05");
  });

  it("marks each death by its side, and says whose under the pointer", () => {
    const { bar, all, point } = setUp({ totalSeconds: 100 });
    bar.mark([
      { seconds: 25, name: "Ann", own: true },
      { seconds: 50, name: "Bo", own: false },
      { seconds: 50, name: "Cy", own: false },
    ]);
    const marks = all("replay-death");
    expect(marks.map(({ classList }) => classList.contains("is-own"))).toEqual([
      true,
      false,
      false,
    ]);
    expect(new Set(marks.map(({ style }) => style.left)).size).toBe(3);
    const [hover] = all("replay-hover");
    point("pointermove", 150, marks[0]);
    expect(hover?.textContent).toBe(t("replay.diedAt", { name: "Ann", time: "0:25" }));
    point("pointermove", 160);
    expect(hover?.textContent).toBe("0:30");
    point("pointerleave", 160);
    expect(hover?.hidden).toBe(true);
    bar.mark([]);
    expect(all("replay-death")).toEqual([]);
  });

  it.each([800, 360])("says it inside a window %i px wide, at either end (#6135)", (room) => {
    vi.stubGlobal("document", {
      createElement: () => new FakeElement(),
      documentElement: { clientWidth: room },
    });
    const { all, point } = setUp({ totalSeconds: 100 });
    const [track] = all("replay-track");
    const [hover] = all("replay-hover");
    const width = room - 40;
    Object.assign(track ?? {}, { getBoundingClientRect: () => ({ left: 20, width }) });
    Object.assign(hover ?? {}, { getBoundingClientRect: () => ({ width: 150 }) });
    const leftEdge = (clientX: number): number => {
      point("pointermove", clientX);
      return 20 + (Number.parseFloat(hover?.style.left ?? "") / 100) * width - 75;
    };
    expect(leftEdge(20 + width * 0.005)).toBeCloseTo(4, 0);
    expect(leftEdge(room / 2)).toBeCloseTo(room / 2 - 75, 0);
    expect(leftEdge(room - 20) + 150).toBeCloseTo(room - 4, 0);
  });

  it("jumps by the arrows, further with Shift, and to the start by Home", () => {
    const { bar, key, onSeek } = setUp();
    bar.update(60);
    key("ArrowRight");
    // From where the last goes, not from what is still shown.
    key("ArrowRight", { repeat: true });
    key("ArrowLeft", { shiftKey: true });
    key("ArrowRight", { shiftKey: true });
    key("ArrowRight", { shiftKey: true });
    key("ArrowRight", { shiftKey: true });
    key("Home");
    key("ArrowLeft");
    expect(onSeek.mock.calls.flat()).toEqual([65, 70, 40, 70, 100, 125, 0, 0]);
  });

  it("steps the speed by the brackets, no further than the last", () => {
    const { key, onSpeed } = setUp();
    for (const code of ["BracketRight", "BracketRight", "BracketRight", "BracketLeft"]) {
      key(code);
    }
    expect(onSpeed.mock.calls.flat()).toEqual([2, 4, 2]);
  });

  it("leaves the browser's own keys and every other alone", () => {
    const { key, onSeek } = setUp();
    expect(key("ArrowLeft", { altKey: true })).toBe(false);
    expect(key("BracketLeft", { metaKey: true })).toBe(false);
    expect(key("Home", { ctrlKey: true })).toBe(false);
    expect(key("KeyA")).toBe(false);
    expect(onSeek).not.toHaveBeenCalled();
  });

  it("can be played again after its end once a seek back lands", () => {
    const { bar, all, key, onPlaying } = setUp();
    bar.over();
    key("ArrowLeft");
    bar.landed();
    expect(all("replay-play")[0]?.disabled).toBe(false);
    key("Space");
    expect(onPlaying.mock.calls).toEqual([[false]]);
  });
});
