import { describe, expect, it } from "vitest";

import { equalSecrets } from "./constant-time.js";

describe("equalSecrets (#5804)", () => {
  it("is true for the same text alone", () => {
    expect(equalSecrets("0f".repeat(16), "0f".repeat(16))).toBe(true);
    expect(equalSecrets("", "")).toBe(true);
  });

  it("is false for one character off, wherever it is", () => {
    expect(equalSecrets("abcd", "xbcd")).toBe(false);
    expect(equalSecrets("abcd", "abcx")).toBe(false);
  });

  it("is false for another length, a NUL at the end included", () => {
    expect(equalSecrets("abcd", "abc")).toBe(false);
    expect(equalSecrets("abc", "abcd")).toBe(false);
    expect(equalSecrets("abc", "abc\u0000")).toBe(false);
    expect(equalSecrets("", "a")).toBe(false);
  });
});
