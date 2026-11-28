import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  assertRan,
  listedBySpec,
  JOB_TIMEOUT_MINUTES,
  MAX_SPEC_SECONDS,
  MAX_JOBS,
  SECONDS_PER_JOB,
  planJobs,
  selectSpecs,
  specSeconds,
} from "./select-e2e-specs.mjs";

describe("selectSpecs", () => {
  /** @type {string} */
  let dir;

  /** @param {...string} args */
  const git = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" });
  /** @type {(file: string, body: string) => void} */
  const write = (file, body) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), body);
  };
  const body = Array.from({ length: 30 }, (_, i) => `line ${String(i)}`).join("\n");

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "select-e2e-"));
    git("init", "-q", "-b", "main");
    git("config", "user.email", "t@example.com");
    git("config", "user.name", "t");
    git("config", "commit.gpgsign", "false");
    write("e2e/modified.spec.ts", body);
    write("e2e/deleted.spec.ts", body);
    write("e2e/renamed-edited.spec.ts", body);
    write("e2e/renamed-pure.spec.ts", `${body}\nmore`);
    write("e2e/helper.ts", "a");
    write("playwright.config.ts", "a");
    git("add", ".");
    git("commit", "-qm", "base");
    git("checkout", "-qb", "pr");
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const commit = () => {
    git("add", "-A");
    git("commit", "-qm", "pr");
    return selectSpecs("main", "HEAD", dir).sort();
  };

  it("selects an added and a modified spec, not a deleted one", () => {
    write("e2e/added.spec.ts", body);
    write("e2e/modified.spec.ts", `${body}\nchanged`);
    fs.rmSync(path.join(dir, "e2e/deleted.spec.ts"));
    expect(commit()).toEqual(["e2e/added.spec.ts", "e2e/modified.spec.ts"]);
  });

  it("selects the new path of a renamed and edited spec (#429)", () => {
    git("mv", "e2e/renamed-edited.spec.ts", "e2e/new-name.spec.ts");
    write("e2e/new-name.spec.ts", `${body}\nedited`);
    expect(commit()).toEqual(["e2e/new-name.spec.ts"]);
  });

  it("selects the new path of a pure rename", () => {
    git("mv", "e2e/renamed-pure.spec.ts", "e2e/pure-new.spec.ts");
    expect(commit()).toEqual(["e2e/pure-new.spec.ts"]);
  });

  it("does not widen the run on a helper or config change", () => {
    write("e2e/helper.ts", "b");
    write("playwright.config.ts", "b");
    expect(commit()).toEqual([]);
  });
});

describe("assertRan", () => {
  it("fails a report with no tests run", () => {
    const report = JSON.stringify({ stats: { expected: 0, unexpected: 0, flaky: 0, skipped: 10 } });
    expect(() => assertRan(report)).toThrow(/ran no tests/);
  });

  it("passes a report that ran a test", () => {
    expect(assertRan(JSON.stringify({ stats: { expected: 10, unexpected: 0, flaky: 0 } }))).toBe(
      10,
    );
  });
});

describe("planJobs", () => {
  /** @param {{ specs: string[], repeat: number }[]} jobs */
  const runsPerSpec = (jobs) => {
    /** @type {Record<string, number>} */
    const runs = {};
    for (const job of jobs) {
      for (const spec of job.specs) runs[spec] = (runs[spec] ?? 0) + job.repeat;
    }
    return runs;
  };

  it("runs a small spec ten times in one job", () => {
    expect(planJobs({ "a.spec.ts": 3 }, 10, 80, 40)).toEqual([
      { specs: ["a.spec.ts"], repeat: 10 },
    ]);
  });

  it("gives every spec exactly ten runs: one big spec and nineteen small ones", () => {
    /** @type {Record<string, number>} */
    const weights = { "builds.spec.ts": 57 };
    for (let i = 0; i < 19; i++) weights[`small-${String(i)}.spec.ts`] = 3;
    const jobs = planJobs(weights, 10, 80, 40);
    expect(Object.values(runsPerSpec(jobs))).toEqual(new Array(20).fill(10));
    for (const job of jobs) {
      const cost = job.specs.reduce((sum, spec) => sum + (weights[spec] ?? 0) * job.repeat, 0);
      expect(cost).toBeLessThanOrEqual(80);
      expect(job.specs.length).toBeGreaterThan(0);
    }
    expect(jobs.length).toBeLessThanOrEqual(40);
  });

  it("never puts a spec twice in one job", () => {
    for (const job of planJobs({ "big.spec.ts": 30, "b.spec.ts": 30 }, 10, 80, 40)) {
      expect(new Set(job.specs).size).toBe(job.specs.length);
    }
  });

  it("refuses a selection over the budget with a clear message", () => {
    /** @type {Record<string, number>} */
    const weights = {};
    for (let i = 0; i < 60; i++) weights[`s-${String(i)}.spec.ts`] = 20;
    expect(() => planJobs(weights, 10, 80, 40)).toThrow(/split the PR/);
  });
});

describe("specSeconds", () => {
  const table = {
    "e2e/a.spec.ts › x": 10,
    "e2e/a.spec.ts › g › y": 5,
    "e2e/b.spec.ts › z": 3,
    "e2e/c.spec.ts › z": 100,
  };

  it("sums a spec's tests from the table", () => {
    expect(specSeconds(["e2e/a.spec.ts"], table)).toEqual({ "e2e/a.spec.ts": 15 });
  });

  it("gives a spec the table lacks the median spec", () => {
    expect(specSeconds(["e2e/new.spec.ts"], table)).toEqual({ "e2e/new.spec.ts": 15 });
  });
});

describe("specSeconds with a listing", () => {
  const table = {
    "e2e/a.spec.ts › x": 10,
    "e2e/a.spec.ts › g › y": 5,
    "e2e/a.spec.ts › gone": 400,
    "e2e/b.spec.ts › z": 3,
  };

  it("weighs a test the table lacks at the median test and drops a deleted one", () => {
    const listed = {
      "e2e/a.spec.ts": ["e2e/a.spec.ts › x", "e2e/a.spec.ts › g › y", "e2e/a.spec.ts › new"],
    };
    // median of [3, 5, 10, 400] is 10
    expect(specSeconds(["e2e/a.spec.ts"], table, listed)).toEqual({ "e2e/a.spec.ts": 25 });
  });

  it("splits a spec that grew into more jobs, each under the budget", () => {
    const keys = Array.from({ length: 21 }, (_, i) => `e2e/p.spec.ts › t${String(i)}`);
    const small = Object.fromEntries(keys.slice(0, 6).map((key) => [key, 16]));
    const weights = specSeconds(["e2e/p.spec.ts"], small, { "e2e/p.spec.ts": keys });
    expect(weights["e2e/p.spec.ts"]).toBe(21 * 16);
    const jobs = planJobs(weights, 10, SECONDS_PER_JOB, MAX_JOBS);
    expect(jobs.length).toBeGreaterThan(1);
    for (const job of jobs) expect(job.repeat * 21 * 16).toBeLessThanOrEqual(SECONDS_PER_JOB);
  });

  it("falls back to the median spec for a spec with no listing", () => {
    expect(specSeconds(["e2e/new.spec.ts"], table, {})).toEqual({ "e2e/new.spec.ts": 415 });
  });
});

describe("listedBySpec", () => {
  it("keys nested and looped tests as shard-e2e does", () => {
    const report = JSON.stringify({
      suites: [
        {
          title: "a.spec.ts",
          specs: [{ title: "top", file: "a.spec.ts", line: 3 }],
          suites: [
            {
              title: "group",
              specs: [
                { title: "on a 360 phone", file: "a.spec.ts", line: 9 },
                { title: "on a 390 phone", file: "a.spec.ts", line: 9 },
              ],
            },
          ],
        },
      ],
    });
    expect(listedBySpec(report)).toEqual({
      "e2e/a.spec.ts": [
        "e2e/a.spec.ts › top",
        "e2e/a.spec.ts › group › on a 360 phone",
        "e2e/a.spec.ts › group › on a 390 phone",
      ],
    });
  });
});

describe("the plan under the real budget", () => {
  it("keeps the four tutorial specs within MAX_JOBS and every job within the budget", () => {
    const weights = {
      "tutorial.spec.ts": 16,
      "tutorial-learn-flat.spec.ts": 597,
      "tutorial-learn-raised.spec.ts": 690,
      "tutorial-menu-quest.spec.ts": 74,
    };
    const plan = planJobs(weights, 10, SECONDS_PER_JOB, MAX_JOBS);
    expect(plan.length).toBeLessThanOrEqual(MAX_JOBS);
    for (const job of plan) {
      const cost = job.specs.reduce((sum, spec) => sum + (weights[spec] ?? 0) * job.repeat, 0);
      expect(cost).toBeLessThanOrEqual(SECONDS_PER_JOB);
    }
  });

  it("derives the spec limit from the job timeout the workflow sets", () => {
    const yml = fs.readFileSync(".github/workflows/e2e-repeat.yml", "utf8");
    const job = yml.slice(yml.indexOf("\n  e2e-repeat:"));
    expect(/timeout-minutes: (\d+)/.exec(job)?.[1]).toBe(String(JOB_TIMEOUT_MINUTES));
    expect(MAX_SPEC_SECONDS).toBe(1200);
  });

  it("refuses a spec too long for one job, naming it", () => {
    expect(() => planJobs({ "huge.spec.ts": 1201 }, 10, SECONDS_PER_JOB, MAX_JOBS)).toThrow(
      /huge\.spec\.ts.*split the spec/,
    );
  });

  it("refuses specs that need more than MAX_JOBS jobs", () => {
    const weights = { "a.spec.ts": 500, "b.spec.ts": 500, "c.spec.ts": 500 };
    expect(() => planJobs(weights, 10, SECONDS_PER_JOB, MAX_JOBS)).toThrow(/split the PR/);
  });

  it("is empty for no specs", () => {
    expect(planJobs({}, 10, SECONDS_PER_JOB, MAX_JOBS)).toEqual([]);
  });
});
