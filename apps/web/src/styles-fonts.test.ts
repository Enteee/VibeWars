import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Bundled fonts (#4862): a rule picks a token, never a family, so the
 * two-font system is changed in one place.
 */

const CSS = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "styles.css"),
  "utf8",
);

describe("styles.css's fonts (#4862)", () => {
  it("names a family only in its @font-face and its tokens", () => {
    const families = [...CSS.matchAll(/(?<![-\w])font-family:\s*([^;]+);/g)]
      .map((match) => match[1] ?? "")
      .filter((value) => !/^(var\(--font-[a-z]+\)|inherit)$/.test(value.trim()));
    expect(families).toEqual([
      '"Alegreya Sans"',
      '"Alegreya Sans"',
      '"Alegreya Sans"',
      '"Cinzel"',
      '"Cinzel Decorative"',
    ]);
  });

  it("loads every face from the bundle, swapping in when it arrives", () => {
    const faces = [...CSS.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((match) => match[1] ?? "");
    expect(faces).toHaveLength(5);
    for (const face of faces) {
      expect(face).toMatch(/src: url\("\.\/assets\/fonts\/[^"]+\.woff2"\) format\("woff2"\);/);
      expect(face).toContain("font-display: swap;");
    }
  });
});
