import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

const github = path.join(import.meta.dirname, "..", "..", ".github");
/** @param {string} file */
const read = (file) => fs.readFileSync(path.join(github, file), "utf8");

describe("the Pages deploy builds tsc cold (#5866)", () => {
  const action = read("actions/devenv/action.yml");
  const steps = action.slice(action.indexOf("  steps:")).split(/^(?= {4}(?:# |- ))/m);
  /** @param {string} mark */
  const step = (mark) => steps.find((text) => text.includes(mark)) ?? "";

  it("turns the tsc cache off in pages.yml, and nowhere else", () => {
    expect(read("workflows/pages.yml")).toMatch(
      /uses: \.\/\.github\/actions\/devenv\n {8}with:\n {10}tsc-cache: "false"\n/,
    );
    const others = fs
      .readdirSync(path.join(github, "workflows"))
      .filter((file) => file !== "pages.yml" && read(`workflows/${file}`).includes("tsc-cache"));
    expect(others).toEqual([]);
  });

  it("keeps the tsc cache on unless a workflow says otherwise", () => {
    expect(action).toMatch(/^ {2}tsc-cache:\n(?: {4}.*\n| {6}.*\n)*? {4}default: "true"$/m);
  });

  it.each([
    "name: Hash the source file names",
    "packages/*/dist\n          apps/web/dist-types",
    "name: Touch the sources",
  ])("skips the step with %j when the input is off", (mark) => {
    expect(step(mark)).toContain("if: inputs.tsc-cache == 'true'\n");
  });
});
