/**
 * Every workflow job states its own time limit (#6029): without one a hung
 * step holds its runner and its check for GitHub's default six hours. Read as
 * text, like runs-on.test.mjs.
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
});
