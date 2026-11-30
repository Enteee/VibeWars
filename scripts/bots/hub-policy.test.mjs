/**
 * Every test here is a way the company could damage itself.
 *
 * `hub-policy.mjs` is the only enforcement of the kanban rules that depends
 * on nothing but code: GitHub rulesets cover the mechanical invariants (no
 * direct push to main, checks must pass) but cannot tell our nine agents
 * apart, because they share one GitHub identity. So "only QA merges" and
 * "two reviewers must sign off" are enforced here or not at all, and they are
 * worth asserting one by one rather than trusting a reading of the table.
 */
import { describe, expect, it } from "vitest";

import {
  ROLES,
  authorize,
  mayReadAlerts,
  parseMerge,
  parseReview,
  parseRunnerLogsArgv,
  touchesGate,
} from "./hub-policy.mjs";

/** A reviewed commit, as `--sha` names it. */
const SHA = "b02a5cc7";
const FULL = "b02a5cc7".repeat(5);

/**
 * @param {string} role
 * @param {string[]} argv
 */
const gh = (role, argv) => authorize(role, { kind: "gh", argv });
/**
 * @param {string} role
 * @param {string[]} argv
 * @param {string} [employee] the role's bare seat unless named
 */
const push = (role, argv, employee = role) => authorize(role, { kind: "push", argv }, { employee });
/**
 * @param {string} role
 * @param {string[]} argv
 */
const review = (role, argv) => authorize(role, { kind: "review", argv });

describe("the roster", () => {
  it("is the ten roles, and nothing else is a role", () => {
    expect(ROLES).toHaveLength(10);
    expect(gh("developer-1", ["issue", "list"])).toMatchObject({ allow: false });
    expect(gh("intern", ["issue", "list"])).toMatchObject({ allow: false });
    expect(gh("", ["issue", "list"])).toMatchObject({ allow: false });
  });
});

describe("merging", () => {
  it("is allowed for qa-tester, behind four guards", () => {
    const verdict = gh("qa-tester", ["pr", "merge", "22", "--squash"]);

    expect(verdict.allow).toBe(true);
    expect(verdict.guards).toStrictEqual([
      "checks-green",
      "approved-by:lead-dev",
      "approved-by:perf-sec-qa",
      "workflow-author:cicd-engineer",
    ]);
  });

  it("is refused for every other role", () => {
    for (const role of ROLES.filter((r) => r !== "qa-tester")) {
      expect(gh(role, ["pr", "merge", "22"]), role).toMatchObject({ allow: false });
    }
  });

  it("is refused for the reviewers specifically, who are the plausible mistake", () => {
    // A lead-dev that has just approved a PR is one step from merging it, and
    // the whole point of the QA gate is that approval is not permission.
    expect(gh("lead-dev", ["pr", "merge", "22"])).toMatchObject({ allow: false });
    expect(gh("perf-sec-qa", ["pr", "merge", "22"])).toMatchObject({ allow: false });
  });

  it("cannot be reached by a developer dressing it up with flags", () => {
    expect(gh("developer", ["pr", "merge", "22", "--admin", "--squash"])).toMatchObject({
      allow: false,
    });
  });

  it("names exactly one pull request, by number, so the guard and gh agree on it", () => {
    for (const argv of [
      ["pr", "merge", "https://github.com/Enteee/VibeWars/pull/22"],
      ["pr", "merge", "bot/developer/issue-1"],
      ["pr", "merge", "22", "23"],
      ["pr", "merge"],
    ]) {
      expect(gh("qa-tester", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
  });

  it("refuses flags that merge later, bypass the ruleset, or are not a squash", () => {
    for (const flag of [
      "--auto",
      "--admin",
      "--merge",
      "--rebase",
      "--delete-branch",
      "--match-head-commit",
    ]) {
      expect(gh("qa-tester", ["pr", "merge", "22", flag]), flag).toMatchObject({ allow: false });
    }
    expect(
      gh("qa-tester", ["pr", "merge", "22", "--squash", "--subject", "x", "--body=y"]),
    ).toMatchObject({
      allow: true,
    });
  });

  it("parses into the pull request and the flags hubd passes on", () => {
    expect(parseMerge(["pr", "merge", "22", "-s", "-t", "Subject"])).toEqual({
      pr: 22,
      flags: ["--squash", "--subject", "Subject"],
    });
  });
});

describe("reading host files through gh", () => {
  it("is refused in every spelling, since gh runs on the host", () => {
    for (const argv of [
      ["issue", "comment", "1", "--body-file", "/etc/passwd"],
      ["issue", "comment", "1", "--body-file=/etc/passwd"],
      ["issue", "comment", "1", "-F", "x"],
      ["issue", "comment", "1", "-Fx"],
      ["pr", "create", "--body-file", "x"],
      ["pr", "create", "--template", "x"],
      ["pr", "create", "-T", "x"],
      ["pr", "create", "--recover", "x"],
      ["pr", "edit", "1", "-F", "x"],
      // Boolean short flags clustered in front, as gh's parser reads them.
      ["issue", "comment", "5", "-eF/etc/passwd"],
      ["issue", "comment", "5", "-eF", "/etc/passwd"],
      ["issue", "comment", "5", "-eF=/etc/passwd"],
      ["pr", "create", "-dF", "~/.ssh/id_ed25519"],
      ["pr", "create", "-dT", "x"],
      ["pr", "comment", "5", "-wF", "x"],
    ]) {
      expect(gh("developer", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
    expect(gh("manager", ["issue", "create", "--body-file", "x"])).toMatchObject({ allow: false });
    const target = ["--target", "release/0.1.0"];
    expect(
      gh("release-manager", ["release", "create", "v0.1.0", ...target, "--notes-file", "x"]),
    ).toMatchObject({ allow: false });
    expect(
      gh("release-manager", ["release", "create", "v0.1.0", ...target, "dist.tgz"]),
    ).toMatchObject({ allow: false });
  });

  it("refuses @file field values and --input on the raw API", () => {
    const env = "repos/{owner}/{repo}/environments/x";
    for (const argv of [
      ["api", env, "-F", "k=@/etc/passwd"],
      ["api", env, "-Fk=@/etc/passwd"],
      ["api", env, "--field", "k=@x"],
      ["api", env, "--field=k=@x"],
      ["api", env, "--input", "x"],
      ["api", env, "-iFpayload=@~/.ssh/id_ed25519"],
      ["api", env, "-iF", "payload=@x"],
    ]) {
      expect(gh("cicd-engineer", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
    expect(gh("cicd-engineer", ["api", env, "-F", "k=v"])).toMatchObject({ allow: true });
    expect(gh("cicd-engineer", ["api", env, "-iFk=v"])).toMatchObject({ allow: true });
  });

  it("refuses @file field values on workflow run, which reads them the same way", () => {
    for (const argv of [
      ["workflow", "run", "ci.yml", "-F", "x=@/etc/passwd"],
      ["workflow", "run", "ci.yml", "-Fx=@/etc/passwd"],
      ["workflow", "run", "ci.yml", "--field", "x=@x"],
      ["workflow", "run", "ci.yml", "--field=x=@x"],
    ]) {
      expect(gh("cicd-engineer", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
    expect(gh("cicd-engineer", ["workflow", "run", "ci.yml", "-F", "x=v"])).toMatchObject({
      allow: true,
    });
  });

  it("still allows --body, which is what hub turns --body-file into", () => {
    expect(gh("developer", ["issue", "comment", "1", "--body", "hello"])).toMatchObject({
      allow: true,
    });
  });
});

describe("retargeting and parser tricks", () => {
  it("refuses the repository flag in every spelling, and a bare --", () => {
    for (const argv of [
      ["issue", "list", "--repo=other/repo"],
      ["issue", "list", "-Rother/repo"],
      ["issue", "list", "-R", "other/repo"],
      ["pr", "create", "-dRother/repo"],
      ["pr", "create", "-dR", "other/repo"],
      ["project", "item-list", "2", "--owner", "someone-else"],
      ["project", "item-list", "2", "--owner=someone-else"],
      ["issue", "comment", "1", "--", "--body-file", "x"],
    ]) {
      expect(gh("developer", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
  });

  it("refuses an API path that climbs out of its allowed prefix", () => {
    for (const path of [
      "repos/{owner}/{repo}/environments/../merges",
      "repos/{owner}/{repo}/environments/%2e%2e/merges",
      "repos/{owner}/{repo}/environments/%2E%2E/merges",
    ]) {
      expect(gh("cicd-engineer", ["api", path]), path).toMatchObject({ allow: false });
    }
  });
});

describe("parseReview", () => {
  it("separates the verdict, the commit, the seat and the note", () => {
    expect(
      parseReview(["approve", "22", "--sha", SHA, "--as", "perf-sec-qa", "looks", "good"]),
    ).toEqual({
      verb: "approve",
      pr: "22",
      sha: SHA,
      seat: "perf-sec-qa",
      note: ["looks", "good"],
    });
  });
});

describe("review verdicts", () => {
  it("are recorded by the two reviewers", () => {
    expect(review("lead-dev", ["approve", "22", "--sha", SHA])).toMatchObject({ allow: true });
    expect(review("perf-sec-qa", ["approve", "22", "--sha", SHA])).toMatchObject({ allow: true });
    expect(review("lead-dev", ["request-changes", "22", "--sha", SHA, "fix", "it"])).toMatchObject({
      allow: true,
    });
  });

  it("must name the commit that was reviewed", () => {
    // Otherwise a commit pushed between reading and approving is approved
    // unseen (#26, item 6). hubd then checks it is still the head.
    expect(review("lead-dev", ["approve", "22"])).toMatchObject({ allow: false });
    expect(review("lead-dev", ["approve", "22", "--sha", "not-a-sha"])).toMatchObject({
      allow: false,
    });
    expect(review("lead-dev", ["approve", "22", "--sha=" + SHA])).toMatchObject({ allow: true });
  });

  it("can only be cast for a seat the role holds", () => {
    const covering = { acting: ["perf-sec-qa", "qa-tester"] };
    const as = (/** @type {string} */ role, /** @type {string} */ seat, acting = { acting: [] }) =>
      authorize(
        role,
        { kind: "review", argv: ["approve", "22", "--sha", SHA, "--as", seat] },
        acting,
      );

    expect(as("perf-sec-qa", "lead-dev")).toMatchObject({ allow: false });
    expect(as("lead-dev", "perf-sec-qa")).toMatchObject({ allow: false });
    expect(as("lead-dev", "perf-sec-qa", covering)).toMatchObject({ allow: true });
    // qa-tester is a seat lead-dev covers, but not a reviewer's seat.
    expect(as("lead-dev", "qa-tester", covering)).toMatchObject({ allow: false });
    expect(as("lead-dev", "lead-dev")).toMatchObject({ allow: true });
  });

  it("cannot be recorded by the role that merges", () => {
    // Otherwise qa-tester could manufacture the approvals that unlock its own
    // merge button, and the three gates collapse into one.
    expect(review("qa-tester", ["approve", "22", "--sha", SHA])).toMatchObject({ allow: false });
  });

  it("cannot be recorded by the author roles", () => {
    expect(review("developer", ["approve", "22", "--sha", SHA])).toMatchObject({ allow: false });
    expect(review("manager", ["approve", "22", "--sha", SHA])).toMatchObject({ allow: false });
  });

  it("reject a malformed verdict or pull request number", () => {
    expect(review("lead-dev", ["lgtm", "22"])).toMatchObject({ allow: false });
    expect(review("lead-dev", ["approve", "../../etc"])).toMatchObject({ allow: false });
    expect(review("lead-dev", ["approve"])).toMatchObject({ allow: false });
  });

  it("do not go through gh pr review, which one shared identity cannot use", () => {
    for (const role of ROLES) {
      expect(gh(role, ["pr", "review", "22", "--approve"]), role).toMatchObject({ allow: false });
    }
  });
});

describe("pushing", () => {
  it("lets an implementer push its own namespace", () => {
    expect(push("developer", ["bot/developer/issue-14"])).toMatchObject({ allow: true });
    expect(push("asset-designer", ["bot/asset-designer/sprites"])).toMatchObject({ allow: true });
  });

  it("keeps every role but cicd-engineer out of workflows and actions (#116)", () => {
    const guard = "paths-outside:.github/workflows/,.github/actions/";
    for (const role of ["developer", "asset-designer", "perf-sec-qa"]) {
      expect(push(role, [`bot/${role}/x`]), role).toEqual({ allow: true, guards: [guard] });
    }
    expect(push("cicd-engineer", ["bot/cicd-engineer/x"])).toEqual({ allow: true });
  });

  it("refuses main for everyone, including the role that merges", () => {
    for (const role of ROLES) {
      expect(push(role, ["main"]), role).toMatchObject({ allow: false });
    }
    expect(push("developer", ["refs/heads/main"])).toMatchObject({ allow: false });
    expect(push("developer", ["HEAD"])).toMatchObject({ allow: false });
  });

  it("refuses another role's namespace", () => {
    expect(push("developer", ["bot/asset-designer/issue-14"])).toMatchObject({ allow: false });
    expect(push("developer", ["bot/architect/whatever"])).toMatchObject({ allow: false });
  });

  it("puts each employee under its own prefix, not its role's (#62)", () => {
    expect(push("developer", ["bot/developer@2/x"], "developer@2")).toMatchObject({
      allow: true,
    });
    expect(push("developer", ["bot/developer/x"], "developer@2")).toStrictEqual({
      allow: false,
      reason: "developer@2 may only push branches under bot/developer@2/",
    });
    // The bare seat's prefix is a prefix of nothing else's: the slash ends it.
    expect(push("developer", ["bot/developer@2/x"])).toMatchObject({ allow: false });
  });

  it("refuses a push that does not say who is pushing", () => {
    expect(authorize("developer", { kind: "push", argv: ["bot/developer/x"] })).toStrictEqual({
      allow: false,
      reason: "a push needs the pusher's employee id",
    });
  });

  it("refuses a refspec, which would sidestep the branch check entirely", () => {
    // `git push origin bot/developer/x:main` ends up on main while passing
    // a naive prefix test.
    expect(push("developer", ["bot/developer/x:main"])).toMatchObject({ allow: false });
  });

  it("refuses force, delete, mirror and prune", () => {
    for (const flag of [
      "-f",
      "--force",
      "--force-with-lease",
      "--delete",
      "-d",
      "--mirror",
      "--prune",
    ]) {
      expect(push("developer", ["bot/developer/x", flag]), flag).toMatchObject({
        allow: false,
      });
    }
  });

  it("refuses roles that have no business pushing", () => {
    for (const role of ["architect", "lead-dev", "qa-tester"]) {
      expect(push(role, [`bot/${role}/x`]), role).toMatchObject({ allow: false });
    }
  });

  it("lets the manager push its own branches, only ever with the skills guard", () => {
    // The skills guard alone already keeps it out of workflows; the
    // second guard is the same rule every other role gets.
    expect(push("manager", ["bot/manager/skill-x"])).toEqual({
      allow: true,
      guards: [
        "paths-within:.claude/bots/skills/",
        "paths-outside:.github/workflows/,.github/actions/",
      ],
    });
    expect(push("manager", ["bot/developer/x"])).toMatchObject({ allow: false });
    expect(push("manager", ["main"])).toMatchObject({ allow: false });
    expect(push("manager", ["bot/manager/x", "--force"])).toMatchObject({ allow: false });
  });

  it("lets the manager open pull requests for its own branches only", () => {
    const create = (/** @type {string[]} */ rest) =>
      authorize("manager", { kind: "gh", argv: ["pr", "create", ...rest] });
    expect(create(["--head", "bot/manager/skill-x", "--title", "t", "--body", "b"])).toEqual({
      allow: true,
    });
    expect(create(["--head=bot/manager/skill-x"]).allow).toBe(true);
    expect(create(["-Hbot/manager/skill-x"]).allow).toBe(true);
    expect(create(["-H=bot/manager/skill-x", "-t", "t", "-d", "-l", "skills"]).allow).toBe(true);
    expect(create(["--head", "bot/developer/x"])).toMatchObject({ allow: false });
    expect(create(["--title", "no head"])).toMatchObject({ allow: false });
  });

  it("reads a scoped role's --head the way gh does, and refuses what it cannot", () => {
    const create = (/** @type {string[]} */ rest) =>
      authorize("manager", { kind: "gh", argv: ["pr", "create", ...rest] }).allow;
    // gh takes the last of several, so any second --head is refused.
    expect(create(["--head", "bot/manager/x", "--head", "bot/developer/x"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "-H", "bot/manager/y"])).toBe(false);
    expect(create(["-Hbot/manager/x", "--head=bot/developer/x"])).toBe(false);
    // A value is consumed whatever it looks like: this title names no head.
    expect(create(["--title", "--head=bot/manager/x"])).toBe(false);
    expect(create(["--title", "--head=bot/manager/x", "-dH", "bot/developer/x"])).toBe(false);
    // Clusters, unknown flags, positionals and a missing value are refused.
    expect(create(["--head", "bot/manager/x", "-dH", "bot/developer/x"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "--repo", "evil/repo"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "stray"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "--", "-H", "x"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "--title"])).toBe(false);
    expect(create(["--head", "bot/manager/x", "--draft=false"])).toBe(false);
    // Developers are not scoped, as before.
    expect(
      authorize("developer", { kind: "gh", argv: ["pr", "create", "--title", "t"] }).allow,
    ).toBe(true);
  });

  it("treats the briefings and skills as gate code", () => {
    expect(touchesGate([".claude/bots/skills/fresh-branch/SKILL.md"])).toBe(true);
    expect(touchesGate([".claude/bots/_protocol.md"])).toBe(true);
  });

  it("refuses an empty branch", () => {
    expect(push("developer", [])).toMatchObject({ allow: false });
    expect(push("developer", [""])).toMatchObject({ allow: false });
  });
});

describe("the raw API, which is a hole through every other rule", () => {
  it("is refused for everyone but the CI/CD engineer", () => {
    for (const role of ROLES.filter((r) => r !== "cicd-engineer")) {
      expect(gh(role, ["api", "repos/{owner}/{repo}/merges"]), role).toMatchObject({
        allow: false,
      });
    }
  });

  it("is limited to environments and deployments even for the CI/CD engineer", () => {
    expect(gh("cicd-engineer", ["api", "repos/{owner}/{repo}/environments/prod"])).toMatchObject({
      allow: true,
    });
    expect(gh("cicd-engineer", ["api", "repos/{owner}/{repo}/deployments"])).toMatchObject({
      allow: true,
    });
    // The interesting refusals: a merge, and rewriting the protection that
    // backs up this very policy.
    expect(gh("cicd-engineer", ["api", "repos/{owner}/{repo}/merges"])).toMatchObject({
      allow: false,
    });
    expect(gh("cicd-engineer", ["api", "repos/{owner}/{repo}/rulesets"])).toMatchObject({
      allow: false,
    });
    expect(gh("cicd-engineer", ["api", "user"])).toMatchObject({ allow: false });
  });
});

describe("deny by default", () => {
  it("refuses anything not written down, for every role", () => {
    // These are the commands that would end the experiment: an alias runs
    // arbitrary shell, an extension installs arbitrary code, and the rest
    // destroy things.
    const dangerous = [
      ["alias", "set", "x", "!rm -rf /"],
      ["extension", "install", "someone/evil"],
      ["repo", "delete"],
      ["repo", "edit", "--visibility", "private"],
      ["auth", "token"],
      ["secret", "set", "TOKEN"],
      ["ssh-key", "add"],
      ["gpg-key", "add"],
      ["release", "delete", "v1"],
      ["issue", "delete", "1"],
      ["project", "delete", "2"],
    ];
    for (const role of ROLES) {
      for (const argv of dangerous) {
        expect(gh(role, argv), `${role}: ${argv.join(" ")}`).toMatchObject({ allow: false });
      }
    }
  });

  it("refuses an empty command and an unknown request kind", () => {
    expect(gh("manager", [])).toMatchObject({ allow: false });
    expect(authorize("manager", { kind: "exec", argv: ["sh"] })).toMatchObject({ allow: false });
  });

  it("refuses --repo, so nobody can act on a repository nobody is watching", () => {
    expect(gh("manager", ["issue", "list", "--repo", "someone/else"])).toMatchObject({
      allow: false,
    });
    expect(gh("manager", ["issue", "list", "-R", "someone/else"])).toMatchObject({ allow: false });
  });
});

describe("reading", () => {
  it("is open to every role, because an agent cannot act on what it cannot see", () => {
    for (const role of ROLES) {
      for (const argv of [
        ["issue", "list"],
        ["pr", "view", "22"],
        ["pr", "checks", "22"],
        ["project", "item-list", "2"],
        ["run", "view", "123"],
      ]) {
        expect(gh(role, argv), `${role}: ${argv.join(" ")}`).toMatchObject({ allow: true });
      }
    }
  });

  it("does not leak write access through a longer read prefix", () => {
    // `pr view` is open to all; `pr merge` must not inherit that.
    expect(gh("developer", ["pr", "view", "22"])).toMatchObject({ allow: true });
    expect(gh("developer", ["pr", "merge", "22"])).toMatchObject({ allow: false });
  });
});

describe("the board", () => {
  it("is restructured only by the manager", () => {
    expect(gh("manager", ["project", "field-create", "2"])).toMatchObject({ allow: true });
    expect(gh("manager", ["project", "item-add", "2"])).toMatchObject({ allow: true });
    expect(gh("developer", ["project", "item-add", "2"])).toMatchObject({ allow: false });
    expect(gh("architect", ["project", "field-create", "2"])).toMatchObject({ allow: false });
  });

  it("lets the workflow roles move their own cards", () => {
    // Each hand-off is a column change, so this has to be broader than the
    // rest of the board permissions.
    for (const role of [
      "developer",
      "lead-dev",
      "perf-sec-qa",
      "qa-tester",
      "manager",
      "architect",
    ]) {
      expect(gh(role, ["project", "item-edit"]), role).toMatchObject({ allow: true });
    }
  });
});

describe("the pipeline", () => {
  it("is operated only by the CI/CD engineer", () => {
    expect(gh("cicd-engineer", ["workflow", "run", "ci.yml"])).toMatchObject({ allow: true });
    expect(gh("cicd-engineer", ["run", "rerun", "123"])).toMatchObject({ allow: true });
    expect(gh("developer", ["workflow", "disable", "ci.yml"])).toMatchObject({ allow: false });
    expect(gh("developer", ["run", "rerun", "123"])).toMatchObject({ allow: false });
    expect(gh("qa-tester", ["workflow", "disable", "ci.yml"])).toMatchObject({ allow: false });
  });

  it("lets the CI/CD engineer read a failing run and file the bug, and nothing more of issues", () => {
    // #164: watching main is its job, so the log and the bug report are too.
    expect(gh("cicd-engineer", ["run", "view", "123", "--log-failed"])).toMatchObject({
      allow: true,
    });
    expect(
      gh("cicd-engineer", ["issue", "create", "--title", "Bug: main CI red", "--body", "x"]),
    ).toMatchObject({ allow: true });
    expect(gh("cicd-engineer", ["issue", "comment", "170", "--body", "again"])).toMatchObject({
      allow: true,
    });
    expect(gh("cicd-engineer", ["issue", "edit", "170"])).toMatchObject({ allow: false });
    expect(gh("cicd-engineer", ["issue", "close", "170"])).toMatchObject({ allow: false });
    expect(gh("developer", ["issue", "create", "--title", "x"])).toMatchObject({ allow: false });
  });
});

describe("touchesGate", () => {
  it("flags changes to the definitions of the quality gates", () => {
    expect(touchesGate([".github/workflows/ci.yml"])).toBe(true);
    expect(touchesGate(["eslint.config.mjs"])).toBe(true);
    expect(touchesGate(["devenv.nix"])).toBe(true);
    // The policy protecting the company counts as a gate.
    expect(touchesGate(["scripts/bots/hub-policy.mjs"])).toBe(true);
  });

  it("does not flag ordinary work", () => {
    expect(touchesGate(["packages/game-core/src/skills/catalog.ts"])).toBe(false);
    expect(touchesGate(["apps/web/src/main.ts", "README.md"])).toBe(false);
    expect(touchesGate([])).toBe(false);
  });
});

describe("borrowed hats", () => {
  const acting = { acting: ["perf-sec-qa", "qa-tester"] };

  it("lets a covering role do the absent role's job", () => {
    // The company is short of bots, so one agent holds several gates.
    expect(
      authorize("lead-dev", { kind: "gh", argv: ["pr", "merge", "22"] }, acting),
    ).toMatchObject({ allow: true, as: "qa-tester" });
    // A borrowed hat lends the right to push, never another prefix (#62).
    const pushing = { ...acting, employee: "lead-dev" };
    expect(
      authorize("lead-dev", { kind: "push", argv: ["bot/lead-dev/x"] }, pushing),
    ).toMatchObject({ allow: true, as: "perf-sec-qa" });
    expect(
      authorize("lead-dev", { kind: "push", argv: ["bot/perf-sec-qa/x"] }, pushing),
    ).toMatchObject({ allow: false });
  });

  it("names which hat it allowed, so the audit log can record it", () => {
    const verdict = authorize("lead-dev", { kind: "gh", argv: ["pr", "merge", "22"] }, acting);

    // Without `as`, a merge by lead-dev would be indistinguishable from a
    // policy bug that let the wrong role merge.
    expect(verdict.as).toBe("qa-tester");
  });

  it("still carries the merge guards when merging under a borrowed hat", () => {
    // The gates are not what is being relaxed — only who may stand at them.
    const verdict = authorize("lead-dev", { kind: "gh", argv: ["pr", "merge", "22"] }, acting);

    expect(verdict.guards).toStrictEqual([
      "checks-green",
      "approved-by:lead-dev",
      "approved-by:perf-sec-qa",
      "workflow-author:cicd-engineer",
    ]);
  });

  it("grants nothing when no hat permits it either", () => {
    expect(
      authorize("lead-dev", { kind: "gh", argv: ["workflow", "disable", "ci.yml"] }, acting),
    ).toMatchObject({ allow: false });
    expect(authorize("lead-dev", { kind: "gh", argv: ["repo", "delete"] }, acting)).toMatchObject({
      allow: false,
    });
  });

  it("changes nothing for a role that has been given no hats", () => {
    // hubd looks `acting` up by role in company.json, so a role with no entry
    // is called with an empty list and must be unaffected. Handing
    // developer lead-dev's hats WOULD let it merge — that is the whole
    // mechanism, and it is exactly why the list comes from configuration on
    // the host and never from the request.
    expect(
      authorize("developer", { kind: "gh", argv: ["pr", "merge", "22"] }, { acting: [] }),
    ).toMatchObject({ allow: false });
    expect(authorize("lead-dev", { kind: "gh", argv: ["pr", "merge", "22"] })).toMatchObject({
      allow: false,
    });
  });

  it("does not let a hat be invented by the requester", () => {
    // `acting` comes from company.json via hubd, never from the agent. This
    // asserts the shape that matters: an unknown hat grants nothing.
    expect(
      authorize("developer", { kind: "gh", argv: ["pr", "merge", "22"] }, { acting: ["nonsense"] }),
    ).toMatchObject({ allow: false });
  });
});

describe("company reboot", () => {
  /**
   * @param {string} role
   * @param {string[]} argv
   */
  const reboot = (role, argv) => authorize(role, { kind: "reboot", argv });

  it("is requested and aborted by the manager only", () => {
    expect(reboot("manager", ["request", "load #21"])).toMatchObject({ allow: true });
    expect(reboot("manager", ["abort"])).toMatchObject({ allow: true });
    expect(reboot("manager", ["workday"])).toMatchObject({ allow: true });
    for (const role of ROLES.filter((r) => r !== "manager")) {
      expect(reboot(role, ["workday"]), role).toMatchObject({ allow: false });
      expect(reboot(role, ["request", "x"]), role).toMatchObject({ allow: false });
      expect(reboot(role, ["abort"]), role).toMatchObject({ allow: false });
    }
  });

  it("lets every role say it is ready, and nothing more", () => {
    for (const role of ROLES) {
      expect(reboot(role, ["ready"]), role).toMatchObject({ allow: true });
      expect(reboot(role, ["ready", "x"]), role).toMatchObject({ allow: false });
    }
  });

  it("needs a reason, and nothing else", () => {
    for (const argv of [
      ["request"],
      ["request", " "],
      ["request", "a", "b"],
      ["abort", "x"],
      ["workday", "x"],
      [],
    ]) {
      expect(reboot("manager", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
  });
});

describe("company hire and fire", () => {
  /**
   * @param {string} role
   * @param {string[]} argv
   * @param {string[]} [acting]
   */
  const staff = (role, argv, acting = []) => authorize(role, { kind: "staff", argv }, { acting });

  it("is the manager's only, and no hat lends it", () => {
    expect(staff("manager", ["hire", "qa-tester", "QA column at 4"])).toMatchObject({
      allow: true,
    });
    expect(staff("manager", ["fire", "qa-tester@2", "no QA work"])).toMatchObject({ allow: true });
    for (const role of ROLES.filter((r) => r !== "manager")) {
      expect(staff(role, ["hire", "qa-tester", "x"]), role).toMatchObject({ allow: false });
      expect(staff(role, ["fire", "qa-tester", "x"]), role).toMatchObject({ allow: false });
    }
    expect(staff("lead-dev", ["hire", "qa-tester", "x"], ["manager"])).toMatchObject({
      allow: false,
    });
  });

  it("needs a verb, a who and a reason, and nothing else", () => {
    for (const argv of [
      ["hire", "qa-tester"],
      ["hire", "qa-tester", " "],
      ["fire", "", "x"],
      ["promote", "qa-tester", "x"],
      ["hire", "qa-tester", "a", "b"],
      [],
    ]) {
      expect(staff("manager", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
  });
});

describe("company load (#747)", () => {
  it("is the manager's and the business-analyst's only, takes no words, and no hat lends it", () => {
    expect(authorize("manager", { kind: "load", argv: [] })).toEqual({ allow: true });
    expect(authorize("business-analyst", { kind: "load", argv: [] })).toEqual({ allow: true });
    expect(authorize("manager", { kind: "load", argv: ["x"] })).toMatchObject({ allow: false });
    for (const role of ROLES.filter((r) => r !== "manager" && r !== "business-analyst")) {
      expect(authorize(role, { kind: "load", argv: [] }), role).toMatchObject({ allow: false });
    }
    expect(
      authorize("lead-dev", { kind: "load", argv: [] }, { acting: ["manager"] }),
    ).toMatchObject({ allow: false });
  });
});

describe("company runners (#1890)", () => {
  it("only the manager sets n, and no hat lends it", () => {
    expect(authorize("manager", { kind: "runners", argv: ["2"] })).toEqual({ allow: true });
    expect(authorize("manager", { kind: "runners", argv: ["0"] })).toEqual({ allow: true });
    for (const role of ROLES.filter((r) => r !== "manager")) {
      expect(authorize(role, { kind: "runners", argv: ["1"] }), role).toMatchObject({
        allow: false,
      });
    }
    expect(
      authorize("lead-dev", { kind: "runners", argv: ["1"] }, { acting: ["manager"] }),
    ).toMatchObject({ allow: false });
  });

  it("the manager, the business-analyst and the cicd-engineer read it", () => {
    expect(authorize("manager", { kind: "runners", argv: [] })).toEqual({ allow: true });
    expect(authorize("business-analyst", { kind: "runners", argv: [] })).toEqual({ allow: true });
    expect(authorize("cicd-engineer", { kind: "runners", argv: [] })).toEqual({ allow: true });
    expect(authorize("developer", { kind: "runners", argv: [] })).toMatchObject({ allow: false });
  });

  it("refuses anything but one whole number", () => {
    for (const argv of [["x"], ["-1"], ["1.5"], ["1", "2"], ["99999"]]) {
      expect(authorize("manager", { kind: "runners", argv }), argv.join(" ")).toMatchObject({
        allow: false,
        reason: "usage: company runners [<n>]",
      });
    }
  });
});

describe("company runners logs (#2729)", () => {
  const readers = ["manager", "business-analyst", "cicd-engineer"];

  it("the three readers may read them, and the cicd-engineer still may not scale", () => {
    for (const role of readers) {
      for (const argv of [[], ["vibewars-box-a-1"], ["--lines", "400"], ["r-1", "--lines", "1"]]) {
        expect(authorize(role, { kind: "runner-logs", argv }), `${role} ${argv.join(" ")}`).toEqual(
          {
            allow: true,
          },
        );
      }
    }
    expect(authorize("cicd-engineer", { kind: "runners", argv: ["2"] })).toMatchObject({
      allow: false,
    });
  });

  it("other roles may not, and no hat lends it", () => {
    for (const role of ROLES.filter((r) => !readers.includes(r))) {
      expect(authorize(role, { kind: "runner-logs", argv: [] }), role).toMatchObject({
        allow: false,
      });
    }
    expect(
      authorize("developer", { kind: "runner-logs", argv: [] }, { acting: ["manager"] }),
    ).toMatchObject({ allow: false });
  });

  it("refuses a path for a runner, and lines outside 1 to 400", () => {
    for (const argv of [
      ["../x"],
      ["a/b"],
      ["R-1"],
      ["x".repeat(65)],
      ["a", "b"],
      ["--lines"],
      ["--lines", "0"],
      ["--lines", "401"],
      ["--lines", "-5"],
      ["--follow"],
    ]) {
      expect(
        authorize("cicd-engineer", { kind: "runner-logs", argv }),
        argv.join(" "),
      ).toMatchObject({ allow: false });
    }
  });

  it("parses the runner and the lines", () => {
    expect(parseRunnerLogsArgv([])).toEqual({ runner: null, lines: 80 });
    expect(parseRunnerLogsArgv(["--lines", "5", "r-1"])).toEqual({ runner: "r-1", lines: 5 });
  });
});

describe("closing and reopening", () => {
  /**
   * The reason a refused command gives; fails if it was allowed.
   *
   * @param {string} role
   * @param {string[]} argv
   * @returns {string}
   */
  const refusal = (role, argv) => {
    const verdict = gh(role, argv);
    expect(verdict.allow, `${role} ${argv.join(" ")}`).toBe(false);
    return verdict.reason ?? "";
  };

  it("is the manager's, for pull requests and issues, with a comment or a reason", () => {
    for (const argv of [
      ["pr", "close", "81"],
      ["pr", "close", "81", "--comment", "superseded by #80"],
      ["pr", "close", "81", "-c", "superseded by #80"],
      ["pr", "reopen", "81"],
      ["issue", "close", "70", "--reason", "not planned"],
      ["issue", "reopen", "70"],
    ]) {
      expect(gh("manager", argv), argv.join(" ")).toStrictEqual({ allow: true });
    }
  });

  it("never watches: a watch would hold up the hub for everyone (#496)", () => {
    for (const role of ROLES) {
      for (const argv of [
        ["pr", "checks", "471", "--watch"],
        ["pr", "checks", "471", "--watch=true"],
        ["pr", "checks", "471", "--watch", "--fail-fast", "-i", "5"],
        ["run", "watch", "123"],
      ]) {
        expect(refusal(role, argv), `${role} ${argv.join(" ")}`).toContain("poll");
      }
      expect(gh(role, ["pr", "checks", "471"]).allow).toBe(true);
    }
  });

  it("never deletes the branch, in any spelling", () => {
    for (const argv of [
      ["pr", "close", "81", "--delete-branch"],
      ["pr", "close", "81", "--delete-branch=true"],
      ["pr", "close", "81", "-d"],
      ["pr", "close", "81", "-cd", "x"],
    ]) {
      expect(refusal("manager", argv)).toContain("--delete-branch");
    }
  });

  it("is refused for every other role, which is told to ask the manager", () => {
    for (const role of ROLES.filter((r) => r !== "manager")) {
      for (const argv of [
        ["pr", "close", "1"],
        ["pr", "reopen", "1"],
        ["issue", "close", "1"],
      ]) {
        expect(refusal(role, argv)).toContain("ask the manager");
      }
    }
  });

  it("does not let the manager merge", () => {
    expect(refusal("manager", ["pr", "merge", "81", "--squash"])).toContain("ask the qa-tester");
  });

  it("names nobody when nobody may", () => {
    expect(refusal("manager", ["pr", "status"])).toContain("no role may");
  });
});

describe("board reads", () => {
  it("lets every role read hubd's copy of the board, and nothing else through it", () => {
    for (const role of ROLES) {
      for (const argv of [["ls"], ["ls", "In Review"], ["show", "14"], ["changes"]]) {
        expect(authorize(role, { kind: "board", argv }).allow, `${role} ${argv.join(" ")}`).toBe(
          true,
        );
      }
    }
    expect(authorize("developer", { kind: "board", argv: ["move", "14", "Done"] }).allow).toBe(
      false,
    );
  });

  it("lets only the manager rank the board (#351)", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "rank", argv: ["14", "top"] }).allow, role).toBe(
        role === "manager",
      );
    }
  });

  it("lets every role ask what branch pruning would delete, and only the manager run it (#3533)", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "branch", argv: ["prune", "--dry-run"] }).allow, role).toBe(
        true,
      );
      expect(authorize(role, { kind: "branch", argv: ["prune"] }).allow, role).toBe(
        role === "manager",
      );
      expect(authorize(role, { kind: "branch", argv: ["delete", "x"] }).allow, role).toBe(
        role === "cicd-engineer",
      );
    }
  });

  it("takes only plain branch names after delete, and at least one (#4507)", () => {
    const ask = (/** @type {string[]} */ argv) =>
      authorize("cicd-engineer", { kind: "branch", argv }).allow;
    expect(ask(["delete", "--dry-run", "bot/a/b", "feat/x"])).toBe(true);
    expect(ask(["delete"])).toBe(false);
    expect(ask(["delete", "--dry-run"])).toBe(false);
    expect(ask(["delete", "--force"])).toBe(false);
    expect(ask(["delete", "a b"])).toBe(false);
    expect(ask(["nuke"])).toBe(false);
  });

  it("lets every role but the business-analyst and the release manager read code-scanning alerts (#184, #893, #2707)", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "alerts", argv: ["--pr", "183"] }).allow, role).toBe(
        role !== "business-analyst" && role !== "release-manager",
      );
    }
  });

  it("lets every role watch CI on a pull request (#736)", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "watch", argv: ["ci", "736"] }).allow, role).toBe(true);
    }
  });

  it("lets every role read the GW1 wiki (#1380)", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "wiki", argv: ["get", "Fireball"] }).allow, role).toBe(true);
    }
  });

  it("names its alert readers: a role added to ROLES later reads none (#184)", () => {
    expect(mayReadAlerts("support")).toBe(false);
    // The first role added since: it advises on flow and needs no open vulnerabilities.
    expect(mayReadAlerts("business-analyst")).toBe(false);
    // Nor the release manager (#2707): it ships what main has, and fixes none.
    expect(ROLES.filter((role) => !mayReadAlerts(role))).toEqual([
      "business-analyst",
      "release-manager",
    ]);
  });
});

describe("releases (#2707)", () => {
  const target = ["--target", "release/0.3.0"];

  it("are published by the release manager alone, from release/<version>", () => {
    const create = ["release", "create", "v0.3.0", ...target, "--generate-notes"];
    expect(gh("release-manager", create)).toMatchObject({ allow: true });
    expect(
      gh("release-manager", ["release", "create", "v0.3.0", ...target, "--title", "Dunes"]),
    ).toMatchObject({ allow: true });
    for (const role of ["cicd-engineer", "manager", "qa-tester", "lead-dev"]) {
      expect(gh(role, create), role).toMatchObject({ allow: false });
    }
  });

  it("take only the tag, one --target, --title and --generate-notes", () => {
    for (const argv of [
      ["release", "create", "v0.3.0"],
      ["release", "create", "v0.3.0", "--target", "main"],
      ["release", "create", "v0.3.0", "--target", "release/0.4.0"],
      ["release", "create", "v0.3.0", ...target, ...target],
      ["release", "create", "v0.3.0", "--target=release/0.3.0"],
      ["release", "create", "v0.3.0", ...target, "--notes", "x"],
      ["release", "create", "v0.3.0", ...target, "--draft"],
      ["release", "create", "v0.3.0", ...target, "--prerelease"],
      ["release", "create", "v0.3.0", ...target, "-t", "x"],
      ["release", "create", "v0.3.0", ...target, "--notes-file", "x"],
      ["release", "create", "v0.3.0", ...target, "dist.tgz"],
      ["release", "create", "v1.0.0", "--target", "release/1.0.0"],
      ["release", "create", "v0.03.0", "--target", "release/0.03.0"],
      ["release", "upload", "v0.3.0", "dist.tgz"],
      ["release", "delete", "v0.3.0"],
    ]) {
      expect(gh("release-manager", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
  });

  it("are edited in their words only", () => {
    expect(
      gh("release-manager", ["release", "edit", "v0.3.0", "--title", "t", "--notes", "n"]),
    ).toMatchObject({ allow: true });
    for (const flags of [
      ["--target", "main"],
      ["--tag", "v0.4.0"],
      ["--draft"],
      ["--draft=false"],
      ["--prerelease"],
      ["--latest"],
      ["--notes-file", "x"],
      ["--notes=x"],
    ]) {
      expect(
        gh("release-manager", ["release", "edit", "v0.3.0", ...flags]),
        flags.join(" "),
      ).toMatchObject({ allow: false });
    }
    expect(gh("cicd-engineer", ["release", "edit", "v0.3.0", "--title", "t"])).toMatchObject({
      allow: false,
    });
  });

  it("are pushed as release/0.N.0 by the release manager only, never anything else", () => {
    expect(push("release-manager", ["release/0.1.0"])).toMatchObject({
      allow: true,
      guards: ["release-branch"],
    });
    expect(push("release-manager", ["release/0.12.0"])).toMatchObject({ allow: true });
    for (const argv of [
      ["main"],
      ["bot/release-manager/x"],
      ["release/foo"],
      ["release/1.0.0"],
      ["release/0.1.1"],
      ["release/0.01.0"],
      ["+release/0.1.0"],
      ["release/0.1.0:release/0.1.0"],
      [":release/0.1.0"],
      ["refs/heads/release/0.1.0"],
      ["refs/tags/v0.1.0"],
      ["HEAD:refs/tags/v0.1.0"],
      ["release/0.1.0", "--force"],
      ["release/0.1.0", "--delete"],
    ]) {
      expect(push("release-manager", argv), argv.join(" ")).toMatchObject({ allow: false });
    }
    for (const role of ["developer", "lead-dev", "cicd-engineer", "qa-tester", "manager"]) {
      expect(push(role, ["release/0.1.0"]), role).toMatchObject({ allow: false });
    }
  });

  it("let release-manager and qa-tester edit only an issue body, the tracking issue hubd checks", () => {
    for (const role of ["release-manager", "qa-tester"]) {
      expect(gh(role, ["issue", "edit", "41", "--body", "## Fixes"]), role).toMatchObject({
        allow: true,
      });
      for (const argv of [
        ["issue", "edit", "41", "--add-project", "VibeWars"],
        ["issue", "edit", "41", "--title", "Release 0.2.0"],
        ["issue", "edit", "41", "--body", "x", "--add-label", "bug"],
        ["issue", "edit", "41", "42", "--body", "x"],
        ["issue", "edit", "41", "--body=x"],
      ]) {
        expect(gh(role, argv), argv.join(" ")).toMatchObject({ allow: false });
      }
    }
    expect(gh("manager", ["issue", "edit", "41", "--add-label", "bug"])).toMatchObject({
      allow: true,
    });
  });

  it("are signed off by qa-tester alone, and no hat lends it", () => {
    const ok = (/** @type {string} */ role, /** @type {string[]} */ acting = []) =>
      authorize(role, { kind: "release-ok", argv: ["release/0.1.0", "--sha", FULL] }, { acting });
    expect(ok("qa-tester")).toMatchObject({ allow: true });
    for (const role of ["release-manager", "lead-dev", "manager", "developer"]) {
      expect(ok(role), role).toMatchObject({ allow: false });
    }
    expect(ok("lead-dev", ["qa-tester"])).toMatchObject({ allow: false });
    expect(ok("release-manager", ["qa-tester"])).toMatchObject({ allow: false });
    expect(
      authorize("qa-tester", { kind: "release-ok", argv: ["release/0.1.0", SHA] }),
    ).toMatchObject({ allow: false });
    expect(
      authorize("qa-tester", { kind: "release-ok", argv: ["main", "--sha", FULL] }),
    ).toMatchObject({ allow: false });
    // A prefix could name a commit nobody tested once another shares it.
    expect(
      authorize("qa-tester", { kind: "release-ok", argv: ["release/0.1.0", "--sha", SHA] }),
    ).toMatchObject({ allow: false });
  });

  it("are no hat's: a borrowed release-manager seat pushes and publishes nothing", () => {
    expect(
      authorize(
        "developer",
        { kind: "push", argv: ["release/0.1.0"] },
        {
          acting: ["release-manager"],
          employee: "developer",
        },
      ),
    ).toMatchObject({ allow: false });
    expect(
      authorize(
        "manager",
        { kind: "gh", argv: ["release", "create", "v0.3.0", ...target] },
        { acting: ["release-manager"] },
      ),
    ).toMatchObject({ allow: false });
  });

  it("point every pull request at main, so a retarget cannot outrun the merge guard (#2747)", () => {
    const head = ["--head", "bot/developer/x"];
    for (const command of [
      ["pr", "create", ...head],
      ["pr", "edit", "7"],
    ]) {
      for (const base of [[], ["--base", "main"], ["--base=main"], ["-B", "main"], ["-Bmain"]]) {
        const argv = [...command, ...base];
        expect(gh("developer", argv), argv.join(" ")).toMatchObject({ allow: true });
      }
      for (const base of [
        ["--base", "release/0.1.0"],
        ["--base=release/0.1.0"],
        ["-B", "release/0.1.0"],
        ["-Brelease/0.1.0"],
        ["-B=release/0.1.0"],
        ["-dB", "release/0.1.0"],
        ["-dB", "main"],
        ["--base", "main", "--base", "x"],
        ["--base", "Main"],
        ["--title", "--base=x"],
        ["-B"],
        ["--", "--base", "x"],
      ]) {
        const argv = [...command, ...base];
        for (const role of ["developer", "release-manager"]) {
          expect(gh(role, argv), `${role}: ${argv.join(" ")}`).toMatchObject({ allow: false });
        }
      }
    }
    expect(gh("developer", ["pr", "create", ...head, "--base", "release/0.1.0"]).reason).toContain(
      "pull requests target main only",
    );
  });

  it("give the release manager its tracking issue, and QA the edit to add its bugs", () => {
    expect(gh("release-manager", ["issue", "create", "--title", "Release 0.1.0"])).toMatchObject({
      allow: true,
    });
    expect(gh("release-manager", ["issue", "edit", "9", "--body", "x"])).toMatchObject({
      allow: true,
    });
    expect(gh("release-manager", ["issue", "comment", "9", "--body", "x"])).toMatchObject({
      allow: true,
    });
    expect(gh("qa-tester", ["issue", "edit", "9", "--body", "x"])).toMatchObject({ allow: true });
    expect(gh("release-manager", ["issue", "close", "9"])).toMatchObject({ allow: false });
    expect(gh("release-manager", ["pr", "create"])).toMatchObject({ allow: false });
    expect(gh("release-manager", ["project", "item-edit"])).toMatchObject({ allow: false });
    expect(gh("release-manager", ["pr", "merge", "1", "--squash"])).toMatchObject({ allow: false });
  });
});

describe("hub schedule (#678)", () => {
  /**
   * @param {string} role
   * @param {string[]} [acting]
   */
  const schedule = (role, acting = []) =>
    authorize(role, { kind: "schedule", argv: ["ls"] }, { acting });

  it("is kept by the manager, the architect, the lead-dev and the release manager", () => {
    for (const role of ["manager", "architect", "lead-dev", "release-manager"]) {
      expect(schedule(role), role).toMatchObject({ allow: true });
    }
  });

  it("is refused to every other role, and no hat lends it", () => {
    for (const role of ["developer", "qa-tester", "cicd-engineer"]) {
      expect(schedule(role), role).toMatchObject({
        allow: false,
        reason: "schedule: only manager, architect, lead-dev and release-manager keep schedules",
      });
    }
    expect(schedule("qa-tester", ["manager"])).toMatchObject({ allow: false });
  });
});

describe("hub heavy (#3362)", () => {
  it("is open to every role", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "heavy", argv: ["status"] }), role).toMatchObject({
        allow: true,
      });
    }
  });
});

describe("hub note (#3129)", () => {
  it("is kept by every role, and only the manager reads another's with --role", () => {
    for (const role of ROLES) {
      expect(authorize(role, { kind: "note", argv: ["ls"] }), role).toMatchObject({ allow: true });
    }
    expect(
      authorize("manager", { kind: "note", argv: ["ls", "--role", "developer"] }),
    ).toMatchObject({ allow: true });
    expect(
      authorize("developer", { kind: "note", argv: ["read", "n1", "--role", "manager"] }),
    ).toMatchObject({
      allow: false,
      reason: "note: only the manager reads another role's notes (--role)",
    });
  });

  it("is not lent by a hat", () => {
    expect(
      authorize(
        "lead-dev",
        { kind: "note", argv: ["ls", "--role", "developer"] },
        { acting: ["manager"] },
      ),
    ).toMatchObject({ allow: false });
  });
});

describe("the business-analyst (#893)", () => {
  const ba = "business-analyst";

  it("reads GitHub and the board", () => {
    for (const argv of [
      ["issue", "view", "1"],
      ["pr", "view", "2"],
      ["pr", "checks", "2"],
      ["project", "item-list"],
      ["run", "list"],
    ]) {
      expect(gh(ba, argv), argv.join(" ")).toMatchObject({ allow: true });
    }
    expect(authorize(ba, { kind: "board", argv: ["ls"] })).toMatchObject({ allow: true });
  });

  it("writes nothing: no push, card move, issue, comment, review, merge or schedule", () => {
    expect(push(ba, ["bot/business-analyst/x"])).toMatchObject({ allow: false });
    for (const argv of [
      ["project", "item-edit"],
      ["issue", "create", "--title", "x", "--body", "y"],
      ["issue", "comment", "1", "--body", "x"],
      ["pr", "comment", "2", "--body", "x"],
      ["pr", "create", "--title", "x"],
      ["pr", "merge", "2"],
    ]) {
      expect(gh(ba, argv), argv.join(" ")).toMatchObject({ allow: false });
    }
    expect(review(ba, ["approve", "2", "--sha", SHA])).toMatchObject({ allow: false });
    expect(authorize(ba, { kind: "schedule", argv: ["ls"] })).toMatchObject({ allow: false });
  });

  it("leaves commenting to every other role", () => {
    for (const role of ROLES.filter((r) => r !== ba)) {
      expect(gh(role, ["issue", "comment", "1", "--body", "x"]), role).toMatchObject({
        allow: true,
      });
    }
  });
});
