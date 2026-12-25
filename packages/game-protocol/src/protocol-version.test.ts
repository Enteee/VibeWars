import { describe, expect, it } from "vitest";

import { fingerprint } from "./protocol-version.js";

/** FNV-1a 64 as it is written down, one BigInt per character: what the limbs must equal. */
function reference(text: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash ^ BigInt(text.charCodeAt(index))) * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0").slice(0, 12);
}

/** A seeded draw in [0, 1): the same strings on every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

describe("fingerprint", () => {
  it("is 12 lowercase hex digits", () => {
    expect(fingerprint("")).toMatch(/^[0-9a-f]{12}$/);
    expect(fingerprint("any text, with ünïcode ✓")).toMatch(/^[0-9a-f]{12}$/);
  });

  it("differs when one character does", () => {
    expect(fingerprint("wire-a")).not.toBe(fingerprint("wire-b"));
  });

  it("equals the BigInt FNV-1a 64 on 200 strings of any code unit (#5799)", () => {
    const random = seeded(5799);
    for (let n = 0; n < 200; n += 1) {
      const text = Array.from({ length: Math.floor(random() * 120) }, () =>
        String.fromCharCode(Math.floor(random() * 0x10000)),
      ).join("");
      expect(fingerprint(text), JSON.stringify(text)).toBe(reference(text));
    }
  });

  it("is FNV-1a 64: the empty string is the offset basis, 'a' a known value", () => {
    expect(fingerprint("")).toBe("cbf29ce48422");
    expect(fingerprint("a")).toBe("af63dc4c8601");
  });
});
