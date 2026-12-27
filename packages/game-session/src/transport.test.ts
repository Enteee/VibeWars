import { afterEach, describe, expect, it, vi } from "vitest";

import { MAX_MESSAGE_BYTES, messageBytes, oversizedSend, textBytes } from "./transport.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("textBytes", () => {
  it.each([
    "",
    "ascii {}",
    "é ß ж",
    "€ 剣 \uffff",
    "😀 a 🗡",
    "\ud800 x",
    "x \udc00",
    "\ud800\ud800",
  ])("is what TextEncoder says of %j", (text) => {
    expect(textBytes(text)).toBe(new TextEncoder().encode(text).length);
  });
});

describe("messageBytes", () => {
  it("counts UTF-8 bytes of the JSON, not characters", () => {
    // `"é"` is 3 characters of JSON, and 4 bytes: é is two.
    expect(messageBytes("é")).toBe(4);
  });
});

describe("oversizedSend (#403)", () => {
  it("says once per channel when a message is over the limit", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const check = oversizedSend();
    check("snapshot", MAX_MESSAGE_BYTES);
    expect(error).not.toHaveBeenCalled();
    check("snapshot", MAX_MESSAGE_BYTES + 1);
    check("snapshot", MAX_MESSAGE_BYTES + 1);
    check("combat", MAX_MESSAGE_BYTES + 1);
    expect(error).toHaveBeenCalledTimes(2);
    expect(error.mock.calls[0]?.[0]).toMatch(/a snapshot message is \d+ bytes/);
    expect(error.mock.calls[1]?.[0]).toMatch(/a combat message is \d+ bytes/);
  });
});
