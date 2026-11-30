/**
 * Every workflow job runs on GitHub's hosted runner (#4433). The company
 * runners are off, so no job may name a self-hosted label or an expression
 * that could route to one. Read as text, like workflow-permissions.test.mjs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const WORKFLOWS = path.join(ROOT, ".github", "workflows");

const files = fs.readdirSync(WORKFLOWS).filter((n) => n.endsWith(".yml") || n.endsWith(".yaml"));

/** The text before `jobs:` and each job's block, keyed by job id. */
/**
 * @param {string} text
 * @returns {{ head: string, jobs: Record<string, string> }}
 */
function split(text) {
  const at = text.search(/^jobs:\s*$/m);
  const head = text.slice(0, at);
  const body = text.slice(at).replace(/^jobs:\s*\n/, "");
  /** @type {Record<string, string>} */
  const jobs = {};
  const parts = body.split(/^ {2}([\w-]+):\s*$/m);
  for (let i = 1; i < parts.length; i += 2) jobs[String(parts[i])] = String(parts[i + 1]);
  return { head, jobs };
}

/**
 * Where a job runs: the one hosted label, or anything else, which this test
 * refuses.
 * @param {string} block
 * @returns {"hosted" | "other"}
 */
function runnerOf(block) {
  const lines = block.split("\n").filter((l) => /^\s*runs-on:/.test(l));
  const line = lines.length === 1 ? (lines[0] ?? "").trim() : "";
  return line === "runs-on: ubuntu-latest" ? "hosted" : "other";
}

const workflows = Object.fromEntries(
  files.map((name) => [name, split(fs.readFileSync(path.join(WORKFLOWS, name), "utf8"))]),
);

describe("runner selection", () => {
  it.each(files)("%s: every job runs on ubuntu-latest", (name) => {
    const jobs = Object.entries(workflows[name]?.jobs ?? {});
    expect(jobs.length).toBeGreaterThan(0);
    for (const [id, block] of jobs) {
      expect(runnerOf(block), `${name}:${id}`).toBe("hosted");
    }
  });

  it.each(files)("%s names no company runner", (name) => {
    const text = fs.readFileSync(path.join(WORKFLOWS, name), "utf8");
    expect(text).not.toMatch(/vibewars-company|self-hosted|COMPANY_RUNNERS/);
  });

  it.each([
    ["a bare self-hosted label", "    runs-on: self-hosted\n"],
    ["a label list", "    runs-on: [self-hosted, linux]\n"],
    ["an inline company label", "    runs-on: [self-hosted, vibewars-company]\n"],
    ["a matrix expression", "    runs-on: ${{ matrix.os }}\n"],
    ["no runs-on", "    steps: []\n"],
    ["two runs-on lines", "    runs-on: ubuntu-latest\n    runs-on: ubuntu-latest\n"],
  ])("refuses %s", (_label, block) => {
    expect(runnerOf(block)).toBe("other");
  });

  it("accepts the hosted label", () => {
    expect(runnerOf("    runs-on: ubuntu-latest\n")).toBe("hosted");
  });
});

describe("codeql.yml upload job", () => {
  it("the job with security-events: write is hosted and runs nothing", () => {
    const jobs = Object.entries(workflows["codeql.yml"]?.jobs ?? {});
    const writers = jobs.filter(([, b]) => /security-events:\s*write/.test(b));
    expect(writers.map(([id]) => id)).toEqual(["upload"]);
    for (const [, block] of writers) {
      expect(runnerOf(block)).toBe("hosted");
      expect(block).not.toMatch(/actions\/checkout/);
      expect(block).not.toMatch(/^\s+(- )?run:/m);
      const uses = [...block.matchAll(/^\s+(?:- )?uses:\s+(\S+)/gm)].map((m) => m[1] ?? "");
      expect(uses.length).toBeGreaterThan(0);
      for (const u of uses) expect(u, u).toMatch(/@[0-9a-f]{40}$/);
      expect(block).not.toMatch(/run-id|github-token|checkout_path/);
    }
    const analyze = jobs.find(([id]) => id === "analyze")?.[1] ?? "";
    expect(runnerOf(analyze)).toBe("hosted");
    expect(analyze).not.toMatch(/security-events/);
  });
});
