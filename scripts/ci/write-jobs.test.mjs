/**
 * What keeps a write token and the toolchain out of a side branch's reach
 * (#5803). Read as text, like runs-on.test.mjs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { split } from "./workflow-split.mjs";

const GITHUB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", ".github");
const WORKFLOWS = path.join(GITHUB, "workflows");

const workflows = fs
  .readdirSync(WORKFLOWS)
  .filter((n) => n.endsWith(".yml") || n.endsWith(".yaml"))
  .map((name) => ({ name, text: fs.readFileSync(path.join(WORKFLOWS, name), "utf8") }));

describe("checkouts", () => {
  it.each(workflows)("$name keeps no git credential", ({ text }) => {
    const checkouts = text.split(/^(?= *- )/m).filter((step) => step.includes("actions/checkout@"));
    for (const step of checkouts) expect(step).toMatch(/persist-credentials: false$/m);
  });
});

describe("jobs with contents: write", () => {
  const writers = workflows.flatMap(({ name, text }) =>
    Object.entries(split(text).jobs)
      .filter(([, job]) => /^ +contents: write$/m.test(job))
      .map(([id, job]) => ({ id: `${name} ${id}`, job })),
  );

  it("finds them", () => {
    expect(writers.map((w) => w.id)).toContain("ranking.yml deploy");
  });

  it.each(writers)("$id is behind an environment and runs no repository code", ({ job }) => {
    expect(job).toMatch(/^ {4}environment:/m);
    expect(job).not.toContain("actions/checkout@");
    expect(job).not.toContain("./.github/actions/devenv");
  });
});

describe("the Nix archive", () => {
  const action = fs.readFileSync(path.join(GITHUB, "actions", "devenv", "action.yml"), "utf8");

  it("is checked against a pinned hash per system", () => {
    expect(action.match(/sha256=[0-9a-f]{64}\b/g)).toHaveLength(2);
    expect(action).toContain("sha256sum -c -");
  });
});
