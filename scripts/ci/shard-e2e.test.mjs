import fs from "node:fs";

import { describe, expect, it } from "vitest";

import {
  MAIN_ONLY_SPECS,
  assertSelects,
  listTests,
  shardFilters,
  tableFromListOutput,
  testsFor,
} from "./shard-e2e.mjs";

const report = JSON.stringify({
  suites: [
    {
      file: "a.spec.ts",
      specs: [{ title: "top", file: "a.spec.ts", line: 3 }],
      suites: [{ title: "group", specs: [{ title: "inner", file: "a.spec.ts", line: 9 }] }],
    },
    {
      file: "b.spec.ts",
      specs: [
        { title: "loop", file: "b.spec.ts", line: 5 },
        { title: "loop", file: "b.spec.ts", line: 5 },
      ],
    },
  ],
});

describe("listTests", () => {
  it("keys a test by file, describes and title", () => {
    expect(listTests(report).map((t) => t.key)).toEqual([
      "e2e/a.spec.ts › top",
      "e2e/a.spec.ts › group › inner",
      "e2e/b.spec.ts › loop",
      "e2e/b.spec.ts › loop",
    ]);
  });
});

describe("testsFor", () => {
  const spec = (/** @type {string} */ file) => ({ file, filter: file, key: `${file} › t` });
  const tests = [...MAIN_ONLY_SPECS, "e2e/a.spec.ts"].map(spec);

  it("leaves the main-only specs out of a pull request, and out of nothing else", () => {
    expect(testsFor(tests, "pull_request").map((t) => t.file)).toEqual(["e2e/a.spec.ts"]);
    for (const event of ["push", "schedule", "workflow_dispatch", undefined]) {
      expect(testsFor(tests, event)).toEqual(tests);
    }
  });

  it("names specs that exist", () => {
    for (const file of MAIN_ONLY_SPECS) {
      expect(fs.existsSync(new URL(`../../${file}`, import.meta.url)), file).toBe(true);
    }
  });
});

describe("shardFilters", () => {
  const tests = listTests(report);
  const durations = { "e2e/a.spec.ts › top": 50, "e2e/a.spec.ts › group › inner": 20 };

  it("puts every test group in exactly one shard", () => {
    const all = [1, 2, 3].flatMap((s) => shardFilters(tests, durations, s, 3));
    expect(all.sort()).toEqual(["e2e/a.spec.ts:3", "e2e/a.spec.ts:9", "e2e/b.spec.ts:5"]);
  });

  it("keeps tests that share a line together", () => {
    const shards = [1, 2].map((s) => shardFilters(tests, durations, s, 2));
    expect(shards.filter((f) => f.includes("e2e/b.spec.ts:5"))).toHaveLength(1);
  });

  it("packs the heaviest group first, alone", () => {
    expect(shardFilters(tests, durations, 1, 2)).toEqual(["e2e/b.spec.ts:5"]);
  });

  it("refuses an empty shard rather than run everything", () => {
    expect(() => shardFilters(tests, durations, 4, 4)).toThrow("has no tests");
  });

  it("refuses a shard outside 1..total", () => {
    expect(() => shardFilters(tests, durations, 0, 2)).toThrow("not a shard");
    expect(() => shardFilters(tests, durations, 3, 2)).toThrow("not a shard");
  });
});

const helperReport = JSON.stringify({
  suites: [
    {
      file: "c.spec.ts",
      specs: [
        { title: "own", file: "c.spec.ts", line: 4 },
        { title: "shared", file: "helpers/h.ts", line: 7 },
      ],
    },
  ],
});

describe("a test defined in a helper", () => {
  const tests = listTests(helperReport);

  it("lands in exactly one shard, filtered by its spec file", () => {
    expect(tests.map((t) => t.key)).toEqual(["e2e/c.spec.ts › own", "e2e/c.spec.ts › shared"]);
    const all = [...tests, ...listTests(report)];
    const shards = [1, 2].flatMap((s) => shardFilters(all, {}, s, 2));
    expect(shards.filter((f) => f.startsWith("e2e/c."))).toEqual(["e2e/c.spec.ts"]);
  });

  it("is timed under its spec", () => {
    const out = "  ✓   1 [chromium] › e2e/helpers/h.ts:7:3 › shared (2s)";
    expect(tableFromListOutput(out, tests)).toEqual({ "e2e/c.spec.ts › shared": 2 });
    expect(() => tableFromListOutput(out)).toThrow("no spec lists");
  });
});

describe("assertSelects", () => {
  const tests = listTests(helperReport);

  it("passes when Playwright selects what the shard holds", () => {
    expect(() => {
      assertSelects(tests, ["e2e/c.spec.ts"], tests);
    }).not.toThrow();
  });

  it("fails when a filter selects too little", () => {
    expect(() => {
      assertSelects(tests, ["e2e/c.spec.ts"], tests.slice(0, 1));
    }).toThrow("missing: e2e/c.spec.ts › shared");
  });
});

describe("tableFromListOutput", () => {
  it("reads seconds, milliseconds and minutes", () => {
    const out = [
      "  ✓   1 [chromium] › e2e/a.spec.ts:3:1 › top (1.5s)",
      "  ✓   2 [chromium] › e2e/a.spec.ts:9:1 › group › inner (250ms)",
      "  ✓   3 [chromium] › e2e/b.spec.ts:5:1 › long (1.5m)",
      "noise",
    ].join("\n");
    expect(tableFromListOutput(out)).toEqual({
      "e2e/a.spec.ts › group › inner": 0.3,
      "e2e/a.spec.ts › top": 1.5,
      "e2e/b.spec.ts › long": 90,
    });
  });
});
