/**
 * Which e2e specs a pull request repeats ten times, and the guard that a
 * repeat which selected specs actually ran tests (#430).
 *
 * A spec counts if it exists at the head and the pull request added it,
 * modified it or renamed it, with or without edits. A deleted spec is left
 * out. A helper under e2e/ or playwright.config.ts does not widen the run.
 *
 * Usage:
 *   node scripts/ci/select-e2e-specs.mjs <base> [head]     prints the specs, space-separated
 *   node scripts/ci/select-e2e-specs.mjs --plan <spec>...    prints the job matrix as JSON
 *   node scripts/ci/select-e2e-specs.mjs --assert-ran <playwright-json>
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { listTests } from "./shard-e2e.mjs";

/**
 * With rename detection `--name-only` prints the new path of a rename.
 * @param {string} base
 * @param {string} [head]
 * @param {string} [cwd]
 * @returns {string[]}
 */
export const selectSpecs = (base, head = "HEAD", cwd = process.cwd()) =>
  execFileSync(
    "git",
    [
      "diff",
      "--name-only",
      "--find-renames",
      "--diff-filter=AMR",
      `${base}...${head}`,
      "--",
      "e2e/*.spec.ts",
    ],
    { cwd, encoding: "utf8" },
  )
    .split("\n")
    .filter((path) => path !== "");

/**
 * Seconds one run of a spec takes: the sum of its tests as listed on the pull
 * request, each at its seconds in the table `shard-e2e.mjs` keeps (#1883). A
 * test the table lacks (new or renamed) weighs the median test, and a table
 * entry for a test the listing lacks counts for nothing (#4347). A spec with
 * no listing (the list failed) gets the median spec. Playwright's own
 * `--shard` splits by test count and can leave a shard empty (#1566), and a
 * test count mis-sizes a job anyway (builds.spec.ts has 67 tests and takes
 * over ten minutes), so the planner packs whole specs by time.
 * @param {string[]} specs
 * @param {Record<string, number>} durations seconds by "spec › test" key
 * @param {Record<string, string[]>} [listed] test keys by spec, from `playwright test --list`
 * @returns {Record<string, number>}
 */
export const specSeconds = (specs, durations, listed = {}) => {
  /** @type {Record<string, number>} */
  const totals = {};
  for (const [key, seconds] of Object.entries(durations)) {
    const spec = key.split(" › ")[0] ?? key;
    totals[spec] = (totals[spec] ?? 0) + seconds;
  }
  const median = (/** @type {number[]} */ values) =>
    [...values].sort((x, y) => x - y)[Math.floor(values.length / 2)] ?? 1;
  const medianSpec = median(Object.values(totals));
  const medianTest = median(Object.values(durations));
  return Object.fromEntries(
    specs.map((spec) => {
      const keys = listed[spec] ?? [];
      if (keys.length === 0) return [spec, totals[spec] ?? medianSpec];
      return [spec, keys.reduce((sum, key) => sum + (durations[key] ?? medianTest), 0)];
    }),
  );
};

/**
 * The test keys of each spec in a `playwright test --list --reporter=json`
 * report, in the shape the durations table uses.
 * @param {string} reportJson
 * @returns {Record<string, string[]>}
 */
export const listedBySpec = (reportJson) => {
  /** @type {Record<string, string[]>} */
  const bySpec = {};
  for (const { file, key } of listTests(reportJson)) (bySpec[file] ??= []).push(key);
  return bySpec;
};

/**
 * Split `repeats` runs of every spec over jobs. A job runs its specs with one
 * `--repeat-each`, and holds about `budget` seconds of runs. Every spec gets exactly
 * `repeats` runs in total across its jobs.
 * @param {Record<string, number>} weights spec -> seconds one run takes
 * @param {number} repeats
 * @param {number} budget seconds of runs per job
 * @param {number} maxJobs
 * @returns {{ specs: string[], repeat: number }[]}
 */
export const planJobs = (weights, repeats, budget, maxJobs) => {
  /** @type {{ spec: string, repeat: number, cost: number }[]} */
  const chunks = [];
  for (const [spec, weight] of Object.entries(weights)) {
    if (weight > MAX_SPEC_SECONDS) {
      throw new Error(
        `e2e-repeat: ${spec} records ${String(Math.round(weight))} s a run, over the ${String(MAX_SPEC_SECONDS)} s a job can hold; split the spec.`,
      );
    }
    const per = Math.max(1, Math.min(repeats, Math.floor(budget / weight)));
    for (let left = repeats; left > 0; left -= per) {
      const repeat = Math.min(per, left);
      chunks.push({ spec, repeat, cost: weight * repeat });
    }
  }
  chunks.sort((a, b) => b.cost - a.cost || a.spec.localeCompare(b.spec));
  /** @type {{ specs: string[], repeat: number, cost: number }[]} */
  const jobs = [];
  for (const chunk of chunks) {
    const job = jobs.find(
      (j) =>
        j.repeat === chunk.repeat && j.cost + chunk.cost <= budget && !j.specs.includes(chunk.spec),
    );
    if (job === undefined) {
      jobs.push({ specs: [chunk.spec], repeat: chunk.repeat, cost: chunk.cost });
    } else {
      job.specs.push(chunk.spec);
      job.cost += chunk.cost;
    }
  }
  if (jobs.length > maxJobs) {
    throw new Error(
      `e2e-repeat: ${String(Object.keys(weights).length)} specs x ${String(repeats)} runs need ${String(jobs.length)} jobs, over the budget of ${String(maxJobs)}; split the PR.`,
    );
  }
  return jobs.map(({ specs, repeat }) => ({ specs, repeat }));
};

/** Recorded seconds (e2e-durations.json, hosted CI shard times) of test runs per job: 800 s, so a job's tests take about 23 min at 1.75x and a run ends near 28 min with setup; a spec over the budget still gets one run per job. MAX_JOBS fits ten repeats of the four tutorial specs at once (learn-raised 690 s and learn-flat 597 s a job per run, menu-quest and the rest two more: 22 jobs), as a PR to their shared helper runs them, and of the two largest (gameplay 826 s, learn-raised 690 s: 20). */
export const SECONDS_PER_JOB = 800;
export const MAX_JOBS = 22;
/** The e2e-repeat matrix job's timeout-minutes; a test holds it equal to the workflow's. */
export const JOB_TIMEOUT_MINUTES = 40;
/** devenv/cache setup and build per job, in seconds. */
export const SETUP_SECONDS = 300;
/** How much slower an e2e-repeat run is than the recorded seconds, which come from hosted CI shards (gameplay.spec: 15 min a repeat run against 663 s recorded, 1.4x; tutorial.spec: over 35 min of tests against 1377 s recorded, run 45190000387, #3874: 1.75 covers the worse of the two). */
export const HOSTED_SLOWDOWN = 1.75;
/** Recorded seconds one run of a spec may take and still finish in the job timeout (#3313). */
export const MAX_SPEC_SECONDS = Math.floor(
  (JOB_TIMEOUT_MINUTES * 60 - SETUP_SECONDS) / HOSTED_SLOWDOWN,
);
export const REPEATS = 10;
/**
 * Throws unless the Playwright JSON report ran at least one test. Skipped
 * tests do not count: a spec whose tests are all skipped repeated nothing.
 * @param {string} reportJson
 */
export const assertRan = (reportJson) => {
  /** @type {unknown} */
  const parsed = JSON.parse(reportJson);
  const { stats } = /** @type {{ stats?: Record<string, number> }} */ (parsed);
  const ran = (stats?.expected ?? 0) + (stats?.unexpected ?? 0) + (stats?.flaky ?? 0);
  if (ran === 0) throw new Error("the repeat selected specs but ran no tests");
  return ran;
};

/**
 * Lists the tests of `specs` with Playwright, as it runs them.
 * @param {string[]} specs
 */
const listSpecs = (specs) => {
  const listing = spawnSync(
    "pnpm",
    ["exec", "playwright", "test", "--list", "--reporter=json", ...specs],
    {
      encoding: "utf8",
      maxBuffer: 1 << 26,
    },
  );
  if (listing.status !== 0) {
    console.error(`::warning::playwright --list failed: ${listing.stderr}`);
    return {};
  }
  return listedBySpec(listing.stdout);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [first, second] = process.argv.slice(2);
  if (first === "--assert-ran" && second) {
    try {
      console.log(`${String(assertRan(fs.readFileSync(second, "utf8")))} test run(s)`);
    } catch (error) {
      console.error(`::error::${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  } else if (first === "--plan") {
    try {
      /** @type {unknown} */
      const parsed = JSON.parse(
        fs.readFileSync(new URL("./e2e-durations.json", import.meta.url), "utf8"),
      );
      const table = /** @type {Record<string, number>} */ (parsed);
      const specs = process.argv.slice(3);
      const listed = specs.length === 0 ? {} : listSpecs(specs);
      for (const spec of specs) {
        if (listed[spec] === undefined) {
          console.error(`::warning::${spec} was not listed; weighed as the median spec`);
        }
      }
      const weights = specSeconds(specs, table, listed);
      // No spec selected: an empty matrix, which the workflow skips.
      const matrix = planJobs(weights, REPEATS, SECONDS_PER_JOB, MAX_JOBS).map((job, i) => ({
        job: i + 1,
        specs: job.specs.join(" "),
        repeat: job.repeat,
      }));
      console.log(JSON.stringify(matrix));
    } catch (error) {
      console.error(`::error::${error instanceof Error ? error.message : String(error)}`);
      process.exit(1);
    }
  } else if (first) {
    console.log(selectSpecs(first, second).join(" "));
  } else {
    console.error("usage: select-e2e-specs.mjs <base> [head] | --assert-ran <json>");
    process.exit(2);
  }
}
