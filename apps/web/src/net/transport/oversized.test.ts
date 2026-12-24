import { MAX_MESSAGE_BYTES } from "@vibewars/game-session";
import { afterEach, describe, expect, it, vi } from "vitest";

import { inbound } from "./oversized.js";

afterEach(() => {
  vi.restoreAllMocks();
});

/** The JSON text of a string, `bytes` long: its characters plus two quotes. */
function textOf(bytes: number): string {
  return JSON.stringify("x".repeat(bytes - 2));
}

describe("inbound (#403, #5792)", () => {
  it("parses the text of a message, null included", () => {
    const receive = inbound("test");
    expect(receive('{"tick":1}', "a")).toEqual({ tick: 1 });
    expect(receive("null", "a")).toBeNull();
  });

  it("drops a message over the limit and passes one at it", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const receive = inbound("test");
    expect(receive(textOf(MAX_MESSAGE_BYTES), "a")).toBe("x".repeat(MAX_MESSAGE_BYTES - 2));
    expect(receive(textOf(MAX_MESSAGE_BYTES + 1), "a")).toBeUndefined();
  });

  it("drops what is no string, and a string that is no JSON", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const receive = inbound("test");
    expect(receive({ tick: 1 }, "a")).toBeUndefined();
    expect(receive("{", "b")).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("warns once per peer, however many it drops", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const receive = inbound("test");
    const big = textOf(MAX_MESSAGE_BYTES + 1);
    receive(big, "a");
    receive(big, "a");
    receive(big, "b");
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
