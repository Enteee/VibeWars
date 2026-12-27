/**
 * Every workflow job states its own time limit (#6029): without one a hung
 * step holds its runner and its check for GitHub's default six hours. Read as
 * text, like runs-on.test.mjs. Checkout steps state a shorter one of their own
 * (#6042), so a hung one does not use up the job's. A workflow that checks out
 * also has git abort a stalled fetch, so that checkout retries it (#6052).
 * Only the jobs that format the whole repository check out `docs/art` (#6062).
 * A diff that lists names turns rename detection off, which would fetch blobs (#6065).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const WORKFLOWS = path.join(ROOT, ".github", "workflows");

const files = fs.readdirSync(WORKFLOWS).filter((n) => n.endsWith(".yml") || n.endsWith(".yaml"));

/**
 * Each job's block, keyed by job id.
 * @param {string} text
 * @returns {Record<string, string>}
 */
function jobsOf(text) {
  const body = text.slice(text.search(/^jobs:\s*$/m)).replace(/^jobs:\s*\n/, "");
  /** @type {Record<string, string>} */
  const jobs = {};
  const parts = body.split(/^ {2}([\w-]+):\s*$/m);
  for (let i = 1; i < parts.length; i += 2) jobs[String(parts[i])] = String(parts[i + 1]);
  return jobs;
}

/**
 * The job's literal limit, or null when it has none, several, or an expression.
 * @param {string} block
 */
function limit(block) {
  const lines = block.match(/^ {4}timeout-minutes:.*$/gm) ?? [];
  const m = /^ {4}timeout-minutes: (\d+)(?: +#.*)?$/.exec(lines[0] ?? "");
  if (lines.length !== 1 || !m) return null;
  const minutes = Number(m[1]);
  return minutes >= 1 && minutes <= 360 ? minutes : null;
}

/** @param {string} text */
const unlimited = (text) =>
  Object.entries(jobsOf(text)).flatMap(([id, block]) => (limit(block) === null ? [id] : []));

/**
 * The checkout steps without exactly one literal limit of 1 to 30 minutes below
 * their job's, as job#step.
 * @param {string} text
 */
const unboundedCheckouts = (text) =>
  Object.entries(jobsOf(text)).flatMap(([id, block]) =>
    block
      .split(/^ {6}- /m)
      .slice(1)
      .flatMap((step, i) => {
        if (!step.includes("uses: actions/checkout@")) return [];
        const lines = step.match(/^ {8}timeout-minutes:.*$/gm) ?? [];
        const m = /^ {8}timeout-minutes: (\d+)(?: +#.*)?$/.exec(lines[0] ?? "");
        const minutes = lines.length === 1 && m ? Number(m[1]) : 0;
        const ok = minutes >= 1 && minutes <= 30 && minutes < (limit(block) ?? 0);
        return ok ? [] : [id + "#" + String(i + 1)];
      }),
  );

describe("workflow job timeouts", () => {
  it("gives every job a literal timeout-minutes", () => {
    const missing = files.flatMap((file) =>
      unlimited(fs.readFileSync(path.join(WORKFLOWS, file), "utf8")).map((id) => `${file}#${id}`),
    );
    expect(missing).toEqual([]);
  });

  it("catches a missing, computed or step-level limit", () => {
    const fixture = [
      "jobs:",
      "  ok:",
      "    timeout-minutes: 5",
      "  none:",
      "    runs-on: ubuntu-latest",
      "  computed:",
      "    timeout-minutes: ${{ inputs.minutes }}",
      "  step-only:",
      "    steps:",
      "      - run: true",
      "        timeout-minutes: 5",
      "",
    ].join("\n");
    expect(unlimited(fixture)).toEqual(["none", "computed", "step-only"]);
  });

  it.each(["ci", "render-bench", "e2e"])("keeps the %s aggregator short", (id) => {
    const jobs = jobsOf(fs.readFileSync(path.join(WORKFLOWS, "ci.yml"), "utf8"));
    expect(limit(jobs[id] ?? "")).toBeLessThanOrEqual(10);
  });

  it("gives every actions/checkout step a literal timeout-minutes below its job's", () => {
    const unbounded = files.flatMap((file) =>
      unboundedCheckouts(fs.readFileSync(path.join(WORKFLOWS, file), "utf8")).map(
        (step) => file + "#" + step,
      ),
    );
    expect(unbounded).toEqual([]);
  });

  it("catches a checkout without a limit below its job's", () => {
    const uses = "      - uses: actions/checkout@v5";
    const fixture = [
      "jobs:",
      "  a:",
      "    timeout-minutes: 10",
      "    steps:",
      uses,
      "        timeout-minutes: 9",
      uses,
      uses,
      "        timeout-minutes: ${{ inputs.minutes }}",
      "      - name: Code",
      "        uses: actions/checkout@v5",
      "        timeout-minutes: 10",
      "",
    ].join("\n");
    expect(unboundedCheckouts(fixture)).toEqual(["a#2", "a#3", "a#4"]);
  });
});

/**
 * Whether the workflow's top-level env block sets both stall limits.
 * @param {string} text
 */
function abortsStalls(text) {
  const env = /^env:[ \t]*\n((?:(?:[ \t].*)?\n)*)/m.exec(text)?.[1] ?? "";
  return ["GIT_HTTP_LOW_SPEED_LIMIT: 1000", "GIT_HTTP_LOW_SPEED_TIME: 60"].every((line) => {
    const key = line.slice(0, line.indexOf(":") + 1);
    const set = env.split("\n").filter((l) => l.startsWith("  " + key));
    return set.length === 1 && set[0]?.replace(/ +#.*$/, "") === "  " + line;
  });
}

describe("stalled checkout fetches", () => {
  it("are aborted in every workflow that checks out", () => {
    const missing = files.filter((file) => {
      const text = fs.readFileSync(path.join(WORKFLOWS, file), "utf8");
      return text.includes("uses: actions/checkout@") && !abortsStalls(text);
    });
    expect(missing).toEqual([]);
  });

  it("needs both literal limits at the top level", () => {
    const limit = "  GIT_HTTP_LOW_SPEED_LIMIT: 1000 # bytes/s";
    const time = "  GIT_HTTP_LOW_SPEED_TIME: 60";
    const workflow = (/** @type {string[]} */ ...lines) => [...lines, ""].join("\n");
    expect(abortsStalls(workflow("env:", "  # why", limit, time, "", "jobs:"))).toBe(true);
    expect(abortsStalls(workflow("env:", limit, "jobs:", time))).toBe(false);
    expect(abortsStalls(workflow("env:", limit, "  GIT_HTTP_LOW_SPEED_TIME: 600"))).toBe(false);
    expect(abortsStalls(workflow("jobs:", "  a:", "    env:", "    " + limit, "    " + time))).toBe(
      false,
    );
  });
});

/** The only jobs that read `docs/art`, through repo-wide format checks. */
const FULL_TREE = ["ci.yml:hooks", "ci.yml:check"];

const SPARSE = [
  "          sparse-checkout: |",
  "            /*",
  "            !/docs/art/",
  "          sparse-checkout-cone-mode: false",
  "",
].join("\n");

/**
 * The checkout steps, as `job#ordinal`, that neither leave out `docs/art` nor
 * are an allow-listed full-tree step saying why.
 * @param {string} file
 * @param {string} text
 */
function wrongTrees(file, text) {
  return Object.entries(jobsOf(text)).flatMap(([name, job]) =>
    job
      .split(/^(?= {6}- )/m)
      .filter((step) => step.includes("uses: actions/checkout@"))
      .flatMap((step, i) => {
        const ok = FULL_TREE.includes(file + ":" + name)
          ? /^ {8}# full tree:/m.test(step) && !step.includes("sparse-checkout")
          : step.includes(SPARSE) && !/^ {12}(?!\/\*$|!\/docs\/art\/$)/m.test(step);
        return ok ? [] : [name + "#" + String(i + 1)];
      }),
  );
}

describe("sparse checkouts", () => {
  it("leave docs/art out everywhere but the jobs that format it", () => {
    const wrong = files.flatMap((file) =>
      wrongTrees(file, fs.readFileSync(path.join(WORKFLOWS, file), "utf8")).map(
        (step) => file + " " + step,
      ),
    );
    expect(wrong).toEqual([]);
  });

  it("catches a missing block and an unlisted full-tree step", () => {
    const uses = "      - uses: actions/checkout@v5\n";
    const why = "        # full tree: why\n";
    const sparse = "        with:\n" + SPARSE;
    const fixture = [
      "jobs:\n  hooks:\n    steps:\n",
      uses + why,
      "  other:\n    steps:\n",
      uses + sparse,
      uses,
      uses + why,
      uses + sparse.replace("!/docs/art/", "!/docs/"),
    ].join("");
    expect(wrongTrees("ci.yml", fixture)).toEqual(["other#2", "other#3", "other#4"]);
  });
});

/**
 * The lines that list changed names with rename detection left on.
 * @param {string} text
 */
function renamingDiffs(text) {
  return text
    .split("\n")
    .filter((line) => /git diff\b.*--name-only/.test(line) && !line.includes("--no-renames"))
    .map((line) => line.trim());
}

describe("name-only diffs", () => {
  it("turn rename detection off in every workflow", () => {
    const renaming = files.flatMap((file) =>
      renamingDiffs(fs.readFileSync(path.join(WORKFLOWS, file), "utf8")).map(
        (line) => file + ": " + line,
      ),
    );
    expect(renaming).toEqual([]);
  });

  it("catches a diff without --no-renames", () => {
    const fixture = [
      "  git diff --name-only --no-renames A B",
      "  git diff --name-only A B",
      "  git diff --cached --quiet",
    ].join("\n");
    expect(renamingDiffs(fixture)).toEqual(["git diff --name-only A B"]);
  });
});
