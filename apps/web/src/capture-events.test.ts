import { afterEach, describe, expect, it, vi } from "vitest";

import { captureTarget, capturing, exposeCaptureState, ownEvent } from "./capture-events.js";

describe("capturing (#3811)", () => {
  it("records only when the page asks", () => {
    expect(capturing("?capture")).toBe(true);
    expect(capturing("?splash&capture=1")).toBe(true);
    expect(capturing("")).toBe(false);
    expect(capturing("?captured")).toBe(false);
  });
});

describe("exposeCaptureState (#3982)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is on the window only with ?capture, and reads what it is given", () => {
    const page = {};
    vi.stubGlobal("window", page);
    const read = () => ({
      position: { x: 1, y: 2 },
      layer: 2,
      gatesOpen: [true],
      target: null,
    });
    exposeCaptureState("", read);
    expect(Reflect.get(page, "__captureState")).toBeUndefined();
    exposeCaptureState("?capture", read);
    const exposed = Reflect.get(page, "__captureState") as typeof read;
    expect(exposed()).toEqual(read());
  });
});

describe("ownEvent (#6118)", () => {
  it("does not count damage the local seat takes, though the wire names it the caster", () => {
    expect(ownEvent("me", "me", { kind: "damage", targetId: "me" })).toBe(false);
    expect(ownEvent("me", "me", { kind: "damage", targetId: "foe" })).toBe(true);
  });

  it("counts a self-heal, and nothing another seat caused", () => {
    expect(ownEvent("me", "me", { kind: "heal", targetId: "me" })).toBe(true);
    expect(ownEvent("me", "foe", { kind: "damage", targetId: "me" })).toBe(false);
  });
});

describe("captureTarget (#6118)", () => {
  const player = (sessionId: string, team: number, x: number, target?: string) => ({
    sessionId,
    team,
    x,
    y: 0,
    dead: false,
    targetSessionId: target,
  });

  it("says how far the target is and whether it is a living foe", () => {
    const players = [player("me", 0, 0, "foe"), player("foe", 1, 30)];
    expect(captureTarget(players, "me")).toEqual({ alive: true, foe: true, distance: 30 });
    expect(captureTarget([player("me", 0, 0, "me")], "me")?.foe).toBe(false);
    expect(captureTarget([player("me", 0, 0)], "me")).toBeNull();
  });
});
