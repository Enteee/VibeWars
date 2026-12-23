/**
 * hubd against a fake `gh`: verdicts, merging, and what a pull request needs
 * before either.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  BOARD_READ,
  MOVE_8_TO_DONE,
  commit,
  printed,
  readJson,
  sh,
  sharedHubd,
  startHubd,
} from "./fixtures/hubd-harness.mjs";
import { parseStaff, writeAtomic } from "./staff.mjs";

describe("hubd and workflows (#116)", () => {
  /** A remote whose main has CI's workflow and its local action. */
  const withCi = async () => {
    const hubd = await sharedHubd();
    const { repo, remote } = hubd;
    sh(["init", "--bare", "-q", remote], hubd.root);
    sh(["init", "-q", "-b", "main", repo], hubd.root);
    for (const file of [".github/workflows/ci.yml", ".github/actions/devenv/action.yml"]) {
      fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
      fs.writeFileSync(path.join(repo, file), "name: x\n");
    }
    sh(["add", "."], repo);
    commit("main", repo);
    sh(["push", "-q", remote, "main"], repo);
    return hubd;
  };
  /**
   * A branch off main with one change, pushed as `role`.
   *
   * @param {Awaited<ReturnType<typeof withCi>>} hubd
   * @param {string} role
   * @param {string} name
   * @param {(repo: string) => void} change
   */
  const pushChange = (hubd, role, name, change) => {
    sh(["checkout", "-q", "-b", `bot/${role}/${name}`, "main"], hubd.repo);
    change(hubd.repo);
    sh(["add", "-A"], hubd.repo);
    commit(name, hubd.repo);
    return hubd.request(role, "push", [`bot/${role}/${name}`]);
  };
  /** @param {string} file */
  const add = (file) => (/** @type {string} */ repo) => {
    fs.writeFileSync(path.join(repo, file), "on: push\npermissions:\n  checks: write\n");
  };

  it("refuses a new workflow from anyone but cicd-engineer", async () => {
    const hubd = await withCi();

    const refused = await pushChange(hubd, "developer", "wf", add(".github/workflows/x.yml"));
    expect(refused.allow).toBe(false);
    expect(String(refused.reason)).toBe(
      "only cicd-engineer changes .github/workflows/ and .github/actions/; ask them on Telegram. This push changes: .github/workflows/x.yml",
    );
    expect(sh(["branch", "--list", "bot/developer/wf"], hubd.remote)).toBe("");

    const allowed = await pushChange(hubd, "cicd-engineer", "wf", add(".github/workflows/x.yml"));
    expect(allowed.code, String(allowed.stderr)).toBe(0);
    expect(fs.readFileSync(path.join(hubd.hub, "audit.jsonl"), "utf8")).toContain(
      '"tag":"gate-change"',
    );
  }, 30_000);

  it("refuses a changed local action, and a workflow moved out", async () => {
    const hubd = await withCi();

    const action = await pushChange(
      hubd,
      "developer@2",
      "action",
      add(".github/actions/devenv/action.yml"),
    );
    expect(action.allow).toBe(false);
    expect(String(action.reason)).toContain(".github/actions/devenv/action.yml");

    const moved = await pushChange(hubd, "perf-sec-qa", "move", (repo) => {
      sh(["mv", ".github/workflows/ci.yml", "ci.yml"], repo);
    });
    expect(moved.allow).toBe(false);
    expect(String(moved.reason)).toContain(".github/workflows/ci.yml");

    // Names git would C-quote without -z.
    for (const [branch, file] of [
      ["umlaut", ".github/workflows/ü.yml"],
      ["quote", '.github/workflows/a"b.yml'],
    ]) {
      const quoted = await pushChange(hubd, "developer", branch, add(file));
      expect(quoted.allow, file).toBe(false);
      expect(String(quoted.reason)).toContain(file);
    }

    const elsewhere = await pushChange(hubd, "developer", "fine", add("README.md"));
    expect(elsewhere.code, String(elsewhere.stderr)).toBe(0);
  }, 30_000);

  it("refuses when main cannot be fetched", async () => {
    const hubd = await sharedHubd();
    sh(["init", "--bare", "-q", hubd.remote], hubd.root);
    sh(["init", "-q", "-b", "bot/developer/y", hubd.repo], hubd.root);
    fs.writeFileSync(path.join(hubd.repo, "README.md"), "x\n");
    sh(["add", "README.md"], hubd.repo);
    commit("only", hubd.repo);

    const answer = await hubd.request("developer", "push", ["bot/developer/y"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/could not compare this branch with main/);
  }, 20_000);
});

/**
 * Pull request #9 as it is on the remote (#1897): main with one file, and a
 * head on `branch` that writes `files`, as GitHub serves it under
 * `refs/pull/9/head`, with both sign-offs and green CI on that head.
 *
 * @param {Awaited<ReturnType<typeof startHubd>>} hubd
 * @param {string} branch
 * @param {string[]} files
 * @param {{ crossRepository?: boolean }} [options]
 * @returns {string} the head commit
 */
const greenPull = (hubd, branch, files, { crossRepository = false } = {}) => {
  const { repo, remote } = hubd;
  sh(["init", "--bare", "-q", remote], hubd.root);
  sh(["init", "-q", "-b", "main", repo], hubd.root);
  fs.writeFileSync(path.join(repo, "README.md"), "x\n");
  sh(["add", "."], repo);
  commit("main", repo);
  sh(["push", "-q", remote, "main"], repo);
  sh(["checkout", "-q", "-b", branch], repo);
  for (const file of files) {
    fs.mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    fs.writeFileSync(path.join(repo, file), "name: x\n");
  }
  sh(["add", "."], repo);
  commit("head", repo);
  sh(["push", "-q", remote, `${branch}:refs/pull/9/head`], repo);
  const sha = sh(["rev-parse", "HEAD"], repo).trim();
  fs.writeFileSync(
    path.join(hubd.state, "pull-9.json"),
    JSON.stringify({
      head: {
        ref: branch,
        sha,
        repo: { full_name: crossRepository ? "stranger/VibeWars" : "Enteee/VibeWars" },
      },
    }),
  );
  for (const [file, id, name] of [
    ["ci.yml", 100, "ci"],
    ["dependency-review.yml", 200, "other"],
    ["e2e-repeat.yml", 400, "e2e-repeat (1)"],
    ["codeql.yml", 500, "analyze"],
  ]) {
    hubd.setCi(sha, file, { id, jobs: [{ name, status: "completed", conclusion: "success" }] });
  }
  hubd.expectChecks(["ci"]);
  for (const role of ["lead-dev", "perf-sec-qa"]) {
    fs.appendFileSync(
      path.join(hubd.hub, "approvals.jsonl"),
      `${JSON.stringify({ pr: 9, role, by: role, verdict: "approve", sha, ts: 1 })}\n`,
    );
  }
  return sha;
};

describe("hubd recording verdicts and merging", () => {
  it("records a verdict only for the commit that was reviewed, if it is still the head", async () => {
    const hubd = await sharedHubd();
    const ledger = path.join(hubd.hub, "approvals.jsonl");

    const stale = await hubd.request("lead-dev", "review", ["approve", "9", "--sha", "def4567"]);
    expect(stale.allow).toBe(false);
    expect(String(stale.reason)).toMatch(/moved to abc1234d since you reviewed def4567; re-review/);
    expect(fs.existsSync(ledger) ? fs.readFileSync(ledger, "utf8") : "").toBe("");

    const current = await hubd.request("lead-dev", "review", [
      "approve",
      "9",
      "--sha",
      "abc1234def",
    ]);
    expect(current.allow, String(current.reason)).toBe(true);
    const recorded = readJson(ledger);
    expect(recorded).toMatchObject({
      pr: 9,
      role: "lead-dev",
      verdict: "approve",
      sha: "abc1234def",
    });
  }, 20_000);

  describe("a borrowed review seat (#3090)", () => {
    /**
     * lead-dev holds the perf-sec-qa hat; perf-sec-qa is hired unless
     * `hired` is false, which removes it from staff.json.
     *
     * @param {boolean} hired
     */
    const lendHat = async (hired) => {
      const hubd = await sharedHubd();
      const cfg = readJson(path.join(hubd.root, "company.json"));
      writeAtomic(
        hubd.root,
        "company.json",
        JSON.stringify({ ...cfg, acting: { "lead-dev": ["perf-sec-qa"] } }),
      );
      if (!hired) {
        const staff = parseStaff(fs.readFileSync(path.join(hubd.root, "staff.json"), "utf8"));
        delete staff.employees["perf-sec-qa"];
        writeAtomic(hubd.root, "staff.json", JSON.stringify(staff));
      }
      return hubd;
    };

    it("is refused while that role is hired, for both verdicts", async () => {
      const hubd = await lendHat(true);
      const ledger = path.join(hubd.hub, "approvals.jsonl");

      for (const verb of ["approve", "request-changes"]) {
        const answer = await hubd.request("lead-dev", "review", [
          verb,
          "9",
          "--sha",
          "abc1234def",
          "--as",
          "perf-sec-qa",
        ]);
        expect(answer.allow, verb).toBe(false);
        expect(String(answer.reason), verb).toContain(
          "perf-sec-qa is hired (perf-sec-qa): ask it to review. A borrowed seat is only for a role nobody holds.",
        );
      }
      expect(fs.existsSync(ledger) ? fs.readFileSync(ledger, "utf8") : "").toBe("");
      expect(hubd.calls("pr comment")).toBe(0);
    }, 20_000);

    it("is recorded for a role nobody holds", async () => {
      const hubd = await lendHat(false);

      const answer = await hubd.request("lead-dev", "review", [
        "approve",
        "9",
        "--sha",
        "abc1234def",
        "--as",
        "perf-sec-qa",
      ]);

      expect(answer.allow, String(answer.reason)).toBe(true);
      expect(readJson(path.join(hubd.hub, "approvals.jsonl"))).toMatchObject({
        role: "perf-sec-qa",
        by: "lead-dev",
      });
    }, 20_000);

    it("leaves lead-dev's own verdict alone while perf-sec-qa is hired", async () => {
      const hubd = await lendHat(true);

      const answer = await hubd.request("lead-dev", "review", [
        "approve",
        "9",
        "--sha",
        "abc1234def",
      ]);

      expect(answer.allow, String(answer.reason)).toBe(true);
      expect(readJson(path.join(hubd.hub, "approvals.jsonl"))).toMatchObject({ role: "lead-dev" });
    }, 20_000);
  });

  it("merges exactly the pull request the guards checked, squashed, pinned to its head", async () => {
    const hubd = await sharedHubd();
    // Both sign-offs on the current head and CI green on it, so the gate is open.
    const sha = greenPull(hubd, "bot/developer/x", ["src/a.ts"]);

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.code, String(answer.reason)).toBe(0);
    expect(hubd.calls(`pr merge 9 --squash --match-head-commit ${sha}`)).toBe(1);
  }, 20_000);

  describe("closing moves the card to Done (#3126)", () => {
    const DONE_7 =
      "--id PVTI_7 --project-id PVT_2 --field-id F_status --single-select-option-id o_done";

    it("moves the card of a closed pull request, once, and says so", async () => {
      const hubd = await sharedHubd();
      fs.writeFileSync(path.join(hubd.state, "no-status-9"), "");
      await hubd.request("developer", "board", ["ls"]);
      fs.writeFileSync(path.join(hubd.state, "pull-9"), "");
      await hubd.request("manager", "gh", [
        "project",
        "item-add",
        "2",
        "--url",
        "https://github.com/Enteee/VibeWars/pull/9",
      ]);
      const before = hubd.calls("project item-edit");

      const answer = await hubd.request("manager", "gh", ["pr", "close", "9"]);

      expect(answer.code, String(answer.reason)).toBe(0);
      expect(hubd.calls("project item-edit")).toBe(before + 1);
      expect(hubd.callLog()).toContain(
        "--id PVTI_9 --project-id PVT_2 --field-id F_status --single-select-option-id o_done",
      );
      expect(String(answer.stderr)).toContain("#9 moved to Done");
    }, 20_000);

    it("moves a closed issue's card out of Blocked and forgets where it came from", async () => {
      const hubd = await sharedHubd();
      await hubd.request("developer", "board", ["ls"]);
      await hubd.request("manager", "gh", [
        "project",
        "item-add",
        "2",
        "--url",
        "https://github.com/Enteee/VibeWars/issues/7",
      ]);
      await hubd.request("manager", "gh", [
        "project",
        "item-edit",
        "--id",
        "PVTI_7",
        "--project-id",
        "PVT_2",
        "--field-id",
        "F_status",
        "--single-select-option-id",
        "o_blocked",
      ]);
      expect(readJson(path.join(hubd.hub, "blocked.json"))).toEqual({ PVTI_7: "Backlog" });

      const answer = await hubd.request("manager", "gh", ["issue", "close", "7"]);

      expect(answer.code, String(answer.reason)).toBe(0);
      expect(hubd.callLog()).toContain(DONE_7);
      expect(String(answer.stderr)).toContain("#7 moved to Done");
      expect(readJson(path.join(hubd.hub, "blocked.json"))).toEqual({});
      expect(printed(await hubd.request("developer", "board", ["show", "7"])).card).toMatchObject({
        status: "Done",
      });
    }, 20_000);

    it("still closes when the move fails, and says the sweep will move it", async () => {
      const hubd = await sharedHubd();
      await hubd.request("developer", "board", ["ls"]);
      await hubd.request("manager", "gh", [
        "project",
        "item-add",
        "2",
        "--url",
        "https://github.com/Enteee/VibeWars/issues/7",
      ]);
      fs.writeFileSync(path.join(hubd.state, "edit-fails"), "");

      const answer = await hubd.request("manager", "gh", ["issue", "close", "7"]);

      expect(answer.code, String(answer.reason)).toBe(0);
      expect(String(answer.stderr)).toContain("card not moved: edit boom; the sweep will");
    }, 20_000);

    it("does not move a card that is already in Done, or one that is not on the board", async () => {
      const hubd = await sharedHubd();
      await hubd.request("developer", "board", ["ls"]);
      await hubd.request("manager", "gh", [
        "project",
        "item-add",
        "2",
        "--url",
        "https://github.com/Enteee/VibeWars/issues/7",
      ]);
      await hubd.request("manager", "gh", [
        ...MOVE_8_TO_DONE.slice(0, 3),
        "PVTI_7",
        ...MOVE_8_TO_DONE.slice(4),
      ]);
      const before = hubd.calls("project item-edit");

      await hubd.request("manager", "gh", ["issue", "close", "7"]);
      await hubd.request("manager", "gh", ["issue", "close", "99"]);

      expect(hubd.calls("project item-edit")).toBe(before);
    }, 20_000);
  });

  it("refuses a pull request into a release branch, which would skip the pick check (#2707)", async () => {
    const hubd = await sharedHubd();
    const sha = greenPull(hubd, "bot/developer/x", ["src/a.ts"]);
    const pull = readJson(path.join(hubd.state, "pull-9.json"));
    fs.writeFileSync(
      path.join(hubd.state, "pull-9.json"),
      JSON.stringify({
        ...pull,
        base: { ref: "release/0.3.0", repo: { full_name: "Enteee/VibeWars" } },
      }),
    );

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toContain("#9 targets release/0.3.0");
    expect(hubd.calls(`pr merge 9 --squash --match-head-commit ${sha}`)).toBe(0);
  }, 20_000);

  it("merges a workflow change only from a cicd-engineer branch of this repository (#1897)", async () => {
    const owned = await sharedHubd();
    const sha = greenPull(owned, "bot/cicd-engineer@2/ci", [".github/workflows/ci.yml"]);
    await owned.employ("cicd-engineer@2");

    const merged = await owned.request("qa-tester", "gh", ["pr", "merge", "9"]);
    expect(merged.code, String(merged.reason)).toBe(0);
    expect(owned.calls(`pr merge 9 --squash --match-head-commit ${sha}`)).toBe(1);

    const developer = await sharedHubd();
    greenPull(developer, "bot/developer/x", ["src/a.ts", ".github/actions/devenv/action.yml"]);

    const refused = await developer.request("qa-tester", "gh", ["pr", "merge", "9"]);
    expect(refused.allow).toBe(false);
    expect(String(refused.reason)).toBe(
      "#9 changes .github/actions/devenv/action.yml, pushed from bot/developer/x; only the operator merges workflow changes not pushed by cicd-engineer",
    );
    expect(developer.calls("pr merge")).toBe(0);

    const fork = await sharedHubd();
    greenPull(fork, "bot/cicd-engineer/ci", [".github/workflows/ci.yml"], {
      crossRepository: true,
    });

    const stranger = await fork.request("qa-tester", "gh", ["pr", "merge", "9"]);
    expect(stranger.allow).toBe(false);
    expect(String(stranger.reason)).toContain("pushed from another repository");
    expect(fork.calls("pr merge")).toBe(0);
  }, 40_000);

  it("refuses a merge whose changes it cannot list (#1897)", async () => {
    const hubd = await sharedHubd();
    greenPull(hubd, "bot/developer/x", ["src/a.ts"]);
    fs.rmSync(hubd.remote, { recursive: true });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toBe("could not list this pull request's changes; try again");
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  /**
   * This daemon with #9 carrying both sign-offs, so only the checks decide.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   */
  const approved = (hubd) => {
    for (const role of ["lead-dev", "perf-sec-qa"]) {
      fs.appendFileSync(
        path.join(hubd.hub, "approvals.jsonl"),
        `${JSON.stringify({ pr: 9, role, by: role, verdict: "approve", sha: "abc1234def", ts: 1 })}\n`,
      );
    }
    hubd.expectChecks(["ci", "legacy"]);
    return hubd;
  };
  /** @param {string} name @param {string} conclusion @param {string} status */
  const job = (name, conclusion = "success", status = "completed") => ({
    name,
    status,
    conclusion,
  });
  /**
   * CI as it ran on a commit: `ci` in ci.yml, `legacy` in the other file.
   *
   * @param {ReturnType<typeof approved>} hubd
   * @param {string} sha
   * @param {Record<string, unknown>[]} ciJobs
   */
  const ran = (hubd, sha, ciJobs = [job("ci")]) => {
    hubd.setCi(sha, "ci.yml", { id: 100, jobs: ciJobs });
    hubd.setCi(sha, "dependency-review.yml", { id: 200, jobs: [job("legacy")] });
    hubd.setCi(sha, "e2e-repeat.yml", {
      id: 400,
      jobs: [job("e2e-repeat (1)"), job("e2e-repeat (2)")],
    });
    hubd.setCi(sha, "codeql.yml", { id: 500, jobs: [job("analyze")] });
  };

  it("reads the jobs of the commit it pinned, from REST, never gh pr checks", async () => {
    const hubd = await sharedHubd();
    greenPull(hubd, "bot/developer/x", ["src/a.ts"]);
    // Whatever a newer head says must not matter: only the pinned SHA is read.
    hubd.setCi("fffffff000", "ci.yml", { id: 300, jobs: [job("ci", "failure")] });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.code, String(answer.reason)).toBe(0);
    expect(hubd.calls("api repos/Enteee/VibeWars/actions/workflows/ci.yml/runs")).toBe(1);
    expect(hubd.calls("api repos/Enteee/VibeWars/commits/")).toBe(0);
    expect(hubd.calls("pr checks")).toBe(0);
  }, 20_000);

  it("refuses when CI has not run, whatever check runs or statuses claim", async () => {
    const hubd = approved(await sharedHubd());

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/ci\.yml has not run on this commit yet/);
    expect(hubd.calls("api repos/Enteee/VibeWars/commits/")).toBe(0);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("ignores a run from a push, or from another workflow file", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def");
    hubd.setCi("abc1234def", "ci.yml", { id: 100, jobs: [job("ci")], run: { event: "push" } });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(String(answer.reason)).toMatch(/ci\.yml has not run on this commit yet/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("refuses a run still going", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def");
    hubd.setCi("abc1234def", "ci.yml", {
      id: 100,
      jobs: [job("ci", null, "in_progress")],
      run: { status: "in_progress" },
    });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/ci\.yml is still running/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("refuses a failed or skipped job, naming it and its conclusion", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def", [job("ci", "skipped")]);

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/failing: ci \(skipped\)/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("refuses a second pull request's green run of the same commit beside a red real one", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def", [job("ci", "failure")]);
    // The same head opened against a base the attacker chose, tests removed.
    hubd.addRun("abc1234def", "ci.yml", { id: 101, jobs: [job("ci")] });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/failing: ci \(failure\)/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("merges after a close and reopen made a second green run of the commit", async () => {
    const hubd = await sharedHubd();
    const sha = greenPull(hubd, "bot/developer/x", ["src/a.ts"]);
    hubd.addRun(sha, "ci.yml", { id: 101, jobs: [job("ci")] });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.code, String(answer.reason)).toBe(0);
  }, 20_000);

  it("refuses a real run cancelled while queued, beside a second PR's green run", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def", []);
    hubd.setCi("abc1234def", "ci.yml", { id: 100, jobs: [], run: { conclusion: "cancelled" } });
    hubd.addRun("abc1234def", "ci.yml", { id: 101, jobs: [job("ci")] });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/ci\.yml run 100 ended cancelled/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("keeps blocking on a red e2e-repeat job, though no expected name mentions it", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def");
    hubd.setCi("abc1234def", "e2e-repeat.yml", {
      id: 400,
      jobs: [job("e2e-repeat (1)"), job("e2e-repeat (2)", "failure")],
      run: { conclusion: "failure" },
    });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toMatch(/e2e-repeat\.yml run 400 ended failure/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("keeps blocking on a failed e2e-repeat job even when the run says success", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def");
    hubd.setCi("abc1234def", "e2e-repeat.yml", {
      id: 400,
      jobs: [job("e2e-repeat (2)", "failure")],
    });

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(String(answer.reason)).toMatch(/failing: e2e-repeat \(2\) \(failure\)/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("refuses while e2e-repeat or CodeQL has not run yet", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def");
    fs.rmSync(path.join(hubd.state, "runs-codeql.yml-abc1234def.json"));

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(String(answer.reason)).toMatch(/codeql\.yml has not run on this commit yet/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("refuses a job two jobs share a name with, and a missing one", async () => {
    const hubd = approved(await sharedHubd());
    ran(hubd, "abc1234def", [job("ci"), job("ci", "failure")]);

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(String(answer.reason)).toMatch(/carried by more than one job: ci/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("says GitHub is rate-limited, and until when, rather than that checks are missing", async () => {
    // The budget was fine when the merge was let through, and ran out
    // while the guard read the checks: the case pre-flight cannot catch.
    const hubd = approved(await startHubd(5000));
    hubd.failRest();
    hubd.setRemaining(0);

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.code).toBe(75);
    expect(String(answer.stderr)).toMatch(/rate-limited until \d\d:\d\d/);
    expect(String(answer.stderr)).not.toMatch(/missing/);
    expect(hubd.calls("pr merge")).toBe(0);
  }, 20_000);

  it("says it could not read the checks when GitHub fails for another reason", async () => {
    const hubd = approved(await sharedHubd());
    hubd.failRest();

    const answer = await hubd.request("qa-tester", "gh", ["pr", "merge", "9"]);

    expect(answer.allow).toBe(false);
    expect(String(answer.reason)).toBe(
      "could not read CI jobs for #9 at abc1234: HTTP 500: Server Error",
    );
  }, 20_000);
});

describe("hubd and the In Review gate (#736)", () => {
  const TO_REVIEW = [
    "project",
    "item-edit",
    "--id",
    "PVTI_8",
    "--project-id",
    "PVT_2",
    "--field-id",
    "F_status",
    "--single-select-option-id",
    "o_review",
  ];
  /** @param {Awaited<ReturnType<typeof startHubd>>} hubd @param {string} conclusion @param {string} status */
  const ran = (hubd, conclusion, status = "completed") => {
    for (const [file, id, name] of /** @type {const} */ ([
      ["ci.yml", 100, "ci"],
      ["dependency-review.yml", 200, "dependency-review"],
      ["e2e-repeat.yml", 400, "e2e-repeat (1)"],
      ["codeql.yml", 500, "analyze"],
    ])) {
      hubd.setCi("abc1234def", file, {
        id,
        jobs: [{ name, status, conclusion: name === "ci" ? conclusion : "success" }],
      });
    }
  };
  /**
   * An open pull request as REST lists it.
   *
   * @param {number} number
   * @param {string} body
   * @param {string} sha
   * @param {string} login
   */
  const pull = (number, body, sha, login) => ({
    number,
    body,
    head: { sha },
    html_url: `https://github.com/Enteee/VibeWars/pull/${String(number)}`,
    user: { login },
  });
  /** @param {Awaited<ReturnType<typeof startHubd>>} hubd */
  const openPull = (hubd) => {
    fs.writeFileSync(
      path.join(hubd.state, "pulls.json"),
      JSON.stringify([
        pull(9, "Polish.\n\nCloses #8\n", "abc1234def", "Enteee"),
        pull(12, "Closes #80", "0000000000", "Enteee"),
      ]),
    );
  };

  it("refuses a card no open pull request of the company's closes", async () => {
    const hubd = await sharedHubd();
    // An outsider's PR that says it closes #8 does not count: it could
    // otherwise hold any card out of In Review.
    fs.writeFileSync(
      path.join(hubd.state, "pulls.json"),
      JSON.stringify([pull(13, "Closes #8", "abc1234def", "drive-by")]),
    );
    await hubd.request("developer", "gh", BOARD_READ);
    const refused = await hubd.request("developer", "gh", TO_REVIEW);
    expect(refused.code).toBe(77);
    expect(String(refused.reason)).toContain(
      'no open PR closes #8: open one whose body says "Closes #8"',
    );
  }, 20_000);

  it("refuses while CI is red or running, naming hub watch ci, and moves it once green", async () => {
    const hubd = await sharedHubd();
    // The board stays known: only the expected checks change.
    const config = path.join(hubd.root, "company.json");
    fs.writeFileSync(config, JSON.stringify({ ...readJson(config), expectedChecks: ["ci"] }));
    openPull(hubd);
    await hubd.request("developer", "gh", BOARD_READ);

    ran(hubd, "failure");
    const red = await hubd.request("developer", "gh", TO_REVIEW);
    expect(red.code).toBe(77);
    expect(String(red.reason)).toContain("In Review needs green CI on PR #9");
    expect(String(red.reason)).toContain("failing: ci (failure)");
    expect(String(red.reason)).toContain("hub watch ci 9");

    ran(hubd, "", "in_progress");
    const pending = await hubd.request("developer", "gh", TO_REVIEW);
    expect(pending.code).toBe(77);
    expect(String(pending.reason)).toContain("hub watch ci 9");

    ran(hubd, "success");
    expect((await hubd.request("developer", "gh", TO_REVIEW)).code).toBe(0);
    expect(printed(await hubd.request("developer", "board", ["show", "8"])).card).toMatchObject({
      status: "In Review",
    });
  }, 30_000);
});
