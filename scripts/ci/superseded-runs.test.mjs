/**
 * Superseded main-push runs of the non-gating workflows are cancelled (#4443).
 * CodeQL and the Pages build stop holding hosted runners when a newer push
 * lands; ci.yml is not in this file because every merge stays verified, and
 * the Pages deploy job stays serial. Read as text, like runs-on.test.mjs.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const WORKFLOWS = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  ".github",
  "workflows",
);
const read = (/** @type {string} */ n) => fs.readFileSync(path.join(WORKFLOWS, n), "utf8");

describe("superseded main pushes", () => {
  it("codeql.yml cancels a scan a newer push or pull request update supersedes", () => {
    const t = read("codeql.yml");
    expect(t).toMatch(
      /cancel-in-progress: \$\{\{ contains\(fromJSON\('\["pull_request","push"\]'\), github\.event_name\) \}\}/,
    );
    expect(t).toMatch(
      /group: .*contains\(fromJSON\('\["pull_request","push"\]'\), github\.event_name\) && github\.ref \|\| github\.run_id/,
    );
  });

  it("pages.yml cancels only the build of an older push, and its deploy stays serial", () => {
    const t = read("pages.yml");
    expect(t).toMatch(
      /group: pages-build-\$\{\{ github\.ref == 'refs\/heads\/main' && github\.event_name == 'push' && github\.ref \|\| github\.run_id \}\}\n\s+cancel-in-progress: \$\{\{ github\.ref == 'refs\/heads\/main' && github\.event_name == 'push' \}\}/,
    );
    expect(t).toMatch(/cancel-in-progress: \$\{\{ needs\.build\.outputs\.target == 'rc' \}\}/);
  });
});
