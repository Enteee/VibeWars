/**
 * Splits the e2e suite over CI shards by recorded duration (#1883).
 *
 * Playwright's own `--shard` splits by test count. The suite is
 * `fullyParallel` with one worker, and its tests range from one second to
 * a minute, so the shards ran from 210 s to 550 s. This lists the tests,
 * weighs each by the committed `e2e-durations.json`, packs them longest
 * first into the lightest shard, and runs only this shard's tests, each as
 * a `file:line` filter (a whole spec file when its tests are defined in a
 * helper), and checks with Playwright that the filters select those tests (#5860).
 * The listing is current by construction; only the
 * weights can go stale, and a stale weight makes a shard slower, never a
 * test missing: every test lands in exactly one shard, but for the specs a
 * pull request leaves to main (MAIN_ONLY_SPECS).
 *
 * Usage:
 *   node scripts/ci/shard-e2e.mjs <shard> <total> [playwright args...]   runs the shard
 *   node scripts/ci/shard-e2e.mjs --table < list-reporter-output         prints a durations table
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const DURATIONS_URL = new URL("./e2e-durations.json", import.meta.url);

/**
 * Specs a pull request does not run (#5821): main's pushes and the nightly
 * e2e-soak do. `tutorial-learn-flat` plays the same lesson as
 * `tutorial-learn-raised`, which every pull request runs; only the terrain
 * differs.
 */
export const MAIN_ONLY_SPECS = ["e2e/tutorial-learn-flat.spec.ts"];

/**
 * @typedef {{ file: string, filter: string, key: string }} Test
 * @typedef {{ title: string, file: string, line: number }} Spec
 * @typedef {{ title?: string, file?: string, specs?: Spec[], suites?: Suite[] }} Suite
 */

/**
 * Flatten Playwright's `--list --reporter=json` into tests, each under its spec
 * file. Tests with one filter form one unit: a loop of `test()` calls shares a
 * line. A test defined in a helper reports the helper's location, which as a
 * filter matches no test file, so every test of such a spec filters on the file.
 * @param {string} reportJson
 * @param {string} [testDir]
 * @returns {Test[]}
 */
export const listTests = (reportJson, testDir = "e2e") => {
  /** @type {unknown} */
  const parsed = JSON.parse(reportJson);
  const report = /** @type {{ suites?: Suite[] }} */ (parsed);
  /** @type {Test[]} */
  const tests = [];
  for (const fileSuite of report.suites ?? []) {
    /** @type {{ spec: Spec, path: string[] }[]} */
    const found = [];
    /**
     * @param {Suite} suite
     * @param {string[]} path
     */
    const walk = (suite, path) => {
      for (const spec of suite.specs ?? []) found.push({ spec, path });
      for (const child of suite.suites ?? []) walk(child, [...path, child.title ?? ""]);
    };
    walk(fileSuite, []);
    const file = `${testDir}/${String(fileSuite.file)}`;
    const wholeFile = found.some(({ spec }) => spec.file !== fileSuite.file);
    for (const { spec, path } of found) {
      tests.push({
        file,
        filter: wholeFile ? file : `${file}:${String(spec.line)}`,
        key: [file, ...path, spec.title].join(" › "),
      });
    }
  }
  return tests;
};

/**
 * The tests a run of `event`, GitHub's event name, spreads over its shards.
 * @param {Test[]} tests
 * @param {string | undefined} event
 */
export const testsFor = (tests, event) =>
  event === "pull_request" ? tests.filter((t) => !MAIN_ONLY_SPECS.includes(t.file)) : tests;

/**
 * Pack units longest first into the lightest shard. Returns the filters
 * of one shard, 1-based.
 * @param {Test[]} tests
 * @param {Record<string, number>} durations seconds by test key
 * @param {number} shard
 * @param {number} total
 */
export const shardFilters = (tests, durations, shard, total) => {
  if (
    !Number.isInteger(total) ||
    total < 1 ||
    !Number.isInteger(shard) ||
    shard < 1 ||
    shard > total
  ) {
    throw new Error(`shard ${String(shard)}/${String(total)} is not a shard`);
  }
  const known = Object.values(durations).sort((a, b) => a - b);
  const median = known.length === 0 ? 1 : (known[Math.floor(known.length / 2)] ?? 1);
  /** @type {Map<string, { filter: string, weight: number }>} */
  const units = new Map();
  for (const test of tests) {
    const unit = units.get(test.filter) ?? { filter: test.filter, weight: 0 };
    unit.weight += durations[test.key] ?? median;
    units.set(test.filter, unit);
  }
  const sorted = [...units.values()].sort(
    (a, b) => b.weight - a.weight || a.filter.localeCompare(b.filter),
  );
  const shards = Array.from({ length: total }, () => ({
    load: 0,
    filters: /** @type {string[]} */ ([]),
  }));
  for (const unit of sorted) {
    const lightest = shards.reduce((a, b) => (b.load < a.load ? b : a));
    lightest.load += unit.weight;
    lightest.filters.push(unit.filter);
  }
  const { filters } = /** @type {{ load: number, filters: string[] }} */ (shards[shard - 1]);
  // An empty list would make `playwright test` run the whole suite.
  if (filters.length === 0) {
    throw new Error(`shard ${String(shard)}/${String(total)} has no tests`);
  }
  return filters;
};

/**
 * Throws unless `selected`, what Playwright lists for a shard's filters, is
 * exactly the tests packed into that shard. A filter that matches nothing is
 * no error to Playwright, so the tests would not run and nothing would fail.
 * @param {Test[]} tests
 * @param {string[]} filters
 * @param {Test[]} selected
 */
export const assertSelects = (tests, filters, selected) => {
  const planned = tests.filter((t) => filters.includes(t.filter)).map((t) => t.key);
  const got = selected.map((t) => t.key);
  if (JSON.stringify(planned.sort()) !== JSON.stringify(got.sort())) {
    const missing = planned.filter((key) => !got.includes(key));
    throw new Error(
      `the shard's filters select ${String(got.length)} tests, not its ${String(planned.length)}; missing: ${missing.join("; ")}`,
    );
  }
};

/**
 * A durations table from Playwright's `list` reporter output: the lines
 * `✓  1 [chromium] › e2e/a.spec.ts:12:1 › title (3.2s)`. A test defined in a
 * helper prints the helper's path; `tests` says which spec it belongs to.
 * @param {string} listOutput
 * @param {Test[]} [tests]
 * @returns {Record<string, number>}
 */
export const tableFromListOutput = (listOutput, tests = []) => {
  const byTitle = new Map(tests.map((t) => [t.key.slice(t.file.length), t.key]));
  /** @type {Record<string, number>} */
  const table = {};
  for (const line of listOutput.split("\n")) {
    const m = /\[chromium\] › (e2e\/[^:]+\.ts):\d+:\d+ › (.*) \((\d+(?:\.\d+)?)(ms|s|m)\)$/.exec(
      line,
    );
    if (m === null) continue;
    const seconds = Number(m[3]) * { ms: 0.001, s: 1, m: 60 }[/** @type {"ms"|"s"|"m"} */ (m[4])];
    const title = ` › ${String(m[2])}`;
    const key = String(m[1]).endsWith(".spec.ts") ? `${String(m[1])}${title}` : byTitle.get(title);
    if (key === undefined) throw new Error(`no spec lists the test on: ${line}`);
    table[key] = Math.round(((table[key] ?? 0) + seconds) * 10) / 10;
  }
  return Object.fromEntries(Object.entries(table).sort(([a], [b]) => a.localeCompare(b)));
};

/** @param {string[]} filters */
const listing = (filters) => {
  const run = spawnSync(
    "pnpm",
    ["exec", "playwright", "test", "--list", "--reporter=json", ...filters],
    { encoding: "utf8", maxBuffer: 1 << 26 },
  );
  if (run.status !== 0) throw new Error(`playwright --list failed: ${run.stderr}`);
  return listTests(run.stdout);
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [first, second, ...rest] = process.argv.slice(2);
  if (first === "--table") {
    process.stdout.write(
      `${JSON.stringify(tableFromListOutput(fs.readFileSync(0, "utf8"), listing([])), null, 2)}\n`,
    );
  } else {
    const tests = testsFor(listing([]), process.env.GITHUB_EVENT_NAME);
    /** @type {unknown} */
    const table = JSON.parse(fs.readFileSync(DURATIONS_URL, "utf8"));
    const durations = /** @type {Record<string, number>} */ (table);
    const filters = shardFilters(tests, durations, Number(first), Number(second));
    assertSelects(tests, filters, listing(filters));
    console.log(`shard ${String(first)}/${String(second)}: ${String(filters.length)} test groups`);
    const run = spawnSync("pnpm", ["exec", "playwright", "test", ...filters, ...rest], {
      stdio: "inherit",
    });
    process.exit(run.status ?? 1);
  }
}
