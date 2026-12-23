/**
 * hubd against a fake `gh`: release branches, and the CI and branches it watches.
 */
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { describe, expect, it } from "vitest";

import {
  BOARD_READ,
  MOVE_8_TO_DONE,
  commit,
  outboxEntries,
  readJson,
  sh,
  sharedHubd,
  startHubd,
  until,
} from "./fixtures/hubd-harness.mjs";
import { obj } from "./protocol.mjs";
import { writeAtomic } from "./staff.mjs";

describe("hubd watching CI for an agent (#736)", () => {
  /** @param {string} name @param {string} conclusion @param {string} status */
  const job = (name, conclusion = "success", status = "completed", id = 1) => ({
    id,
    name,
    status,
    conclusion,
  });
  /**
   * CI on a commit, every workflow the merge gate reads, green unless `e2e`
   * says otherwise.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   * @param {string} sha
   * @param {{ e2e?: Record<string, unknown>, running?: boolean }} [how]
   */
  const ran = (hubd, sha, how = {}) => {
    const run = how.running === true ? { status: "in_progress", conclusion: null } : {};
    hubd.setCi(sha, "ci.yml", {
      id: 100,
      jobs: [job("ci"), how.e2e ?? job("e2e", "success", "completed", 7)],
      run: how.e2e === undefined ? run : { ...run, conclusion: "failure" },
    });
    hubd.setCi(sha, "dependency-review.yml", { id: 200, jobs: [job("dependency-review")] });
    if (how.unfiltered !== true) {
      hubd.setCi(sha, "e2e-repeat.yml", { id: 400, jobs: [job("e2e-repeat (1)")] });
    }
    hubd.setCi(sha, "codeql.yml", { id: 500, jobs: [job("analyze")] });
  };
  /**
   * What the system outbox holds for exactly one employee, in order. Only
   * `direct` entries count: a watch's answer is that employee's alone, and
   * never mirrored to Telegram.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   * @param {string} to
   * @returns {string[]}
   */
  const told = (hubd, to) =>
    outboxEntries(hubd)
      .filter(({ message }) => message.to === to && message.direct === true)
      .map(({ message }) => String(message.text));
  /** @param {Awaited<ReturnType<typeof startHubd>>} hubd */
  const watchesFile = (hubd) => path.join(hubd.hub, "watches.json");

  it("answers at once, then tells the asker once when CI passes, with the note", async () => {
    const hubd = await sharedHubd();
    hubd.expectChecks(["ci"]);
    ran(hubd, "abc1234def", { running: true });

    const answer = await hubd.request("developer", "watch", ["ci", "9", "--note", "then", "QA"]);
    expect(answer.code, String(answer.reason)).toBe(0);
    expect(String(answer.stdout)).toMatch(/^watching #9 @ abc1234 \(w[0-9a-f]{6}\)/);
    const listed = await hubd.request("developer", "watch", ["ls"]);
    expect(String(listed.stdout)).toContain("ci #9 @ abc1234");
    expect(String((await hubd.request("developer@2", "watch", ["ls"])).stdout)).toBe(
      "no watches\n",
    );

    await sleep(1000);
    expect(told(hubd, "developer")).toEqual([]);
    ran(hubd, "abc1234def");
    await hubd.until(() => told(hubd, "developer").length > 0, "the watch to answer");
    await sleep(800);
    expect(told(hubd, "developer")).toEqual(["CI on #9 @ abc1234: PASS.\nyour note: then QA"]);
    expect(JSON.parse(fs.readFileSync(watchesFile(hubd), "utf8"))).toEqual([]);
  }, 30_000);

  it("answers when a path filter left e2e-repeat unstarted", async () => {
    const hubd = await sharedHubd();
    hubd.expectChecks(["ci"]);
    ran(hubd, "abc1234def", { unfiltered: true });

    await hubd.request("developer", "watch", ["ci", "9"]);
    await hubd.until(() => told(hubd, "developer").length > 0, "the watch to answer");
    expect(told(hubd, "developer")).toEqual(["CI on #9 @ abc1234: PASS."]);
  }, 30_000);

  it("names the failing job and the e2e specs its log names", async () => {
    const hubd = await sharedHubd();
    hubd.expectChecks(["ci", "e2e"]);
    ran(hubd, "abc1234def", { e2e: job("e2e", "failure", "completed", 7) });
    fs.writeFileSync(
      path.join(hubd.state, "log-7.txt"),
      [
        "2026-10-26T21:00:00.0000000Z Running 40 tests",
        "2026-10-26T21:05:00.0000000Z   1) [chromium] › e2e/builds.spec.ts:172:1 › the library shows icons ───",
        "2026-10-26T21:05:00.0000000Z     Error: expect(received).toBe(expected)",
      ].join("\n"),
    );

    await hubd.request("developer", "watch", ["ci", "9"]);
    await hubd.until(() => told(hubd, "developer").length > 0, "the watch to answer");

    const [message = ""] = told(hubd, "developer");
    expect(message).toMatch(/^CI on #9 @ abc1234: FAIL\. ci\.yml run 100 ended failure/);
    expect(message).toContain("- e2e (failure)");
    expect(message).toContain("  e2e/builds.spec.ts:172 › the library shows icons");
    expect(message).toContain("Error: expect(received).toBe(expected)");
  }, 30_000);

  it("follows a new push, saying so, and ends when the pull request closes", async () => {
    const hubd = await sharedHubd();
    ran(hubd, "abc1234def", { running: true });
    await hubd.request("developer", "watch", ["ci", "9"]);

    fs.writeFileSync(
      path.join(hubd.state, "pull-9.json"),
      JSON.stringify({ head: { ref: "bot/x", sha: "fedcba9876" } }),
    );
    await hubd.until(() => told(hubd, "developer").length > 0, "the supersede");
    expect(told(hubd, "developer")[0]).toBe(
      "CI on #9 @ abc1234: superseded by fedcba9, watching that.",
    );

    fs.writeFileSync(
      path.join(hubd.state, "pull-9.json"),
      JSON.stringify({ state: "closed", head: { ref: "bot/x", sha: "fedcba9876" } }),
    );
    await hubd.until(() => told(hubd, "developer").length > 1, "the close");
    expect(told(hubd, "developer")[1]).toBe("#9 was closed; stopped watching CI on #9 @ fedcba9.");
  }, 30_000);

  it("reads one head once a poll for two employees watching it", async () => {
    const hubd = await sharedHubd();
    ran(hubd, "abc1234def", { running: true });
    await hubd.request("developer", "watch", ["ci", "9"]);
    await hubd.request("developer@2", "watch", ["ci", "9"]);
    await sleep(1500);
    const polls = hubd.calls("api repos/Enteee/VibeWars/pulls/9");
    expect(polls).toBeGreaterThan(1);
    // Each poll lists ci.yml's runs once, whoever is waiting.
    expect(
      hubd.calls("api repos/Enteee/VibeWars/actions/workflows/ci.yml/runs"),
    ).toBeLessThanOrEqual(polls);
  }, 30_000);

  it("keeps its watches over a restart, and ends one past its cap", async () => {
    const hubd = await startHubd(5000, ({ root }) => {
      fs.mkdirSync(path.join(root, "hub"), { recursive: true });
      fs.writeFileSync(
        path.join(root, "hub", "watches.json"),
        JSON.stringify([
          {
            id: "wabc123",
            employee: "developer",
            kind: "ci",
            pr: 9,
            sha: "abc1234def",
            note: null,
            created: Date.now() - 91 * 60_000,
          },
        ]),
      );
    });
    ran(hubd, "abc1234def", { running: true });
    await hubd.until(() => told(hubd, "developer").length > 0, "the cap");
    expect(told(hubd, "developer")).toEqual([
      "CI on #9 @ abc1234 did not finish within 90 min; stopped watching.",
    ]);
  }, 30_000);

  it("discards a watches file in another shape, and tells whoever it names", async () => {
    const hubd = await startHubd(5000, ({ root }) => {
      fs.mkdirSync(path.join(root, "hub"), { recursive: true });
      fs.writeFileSync(
        path.join(root, "hub", "watches.json"),
        JSON.stringify([{ id: "w1", employee: "developer@2", pr: "9" }]),
      );
    });
    await hubd.until(() => told(hubd, "developer@2").length > 0, "the owner to be told");
    expect(told(hubd, "developer@2")[0]).toMatch(/discarded it; register your watches again/);
    expect(fs.existsSync(watchesFile(hubd))).toBe(false);
  }, 30_000);

  it("refuses bad words, and removes only the asker's own watch", async () => {
    const hubd = await sharedHubd();
    ran(hubd, "abc1234def", { running: true });
    expect((await hubd.request("developer", "watch", ["ci", "nine"])).code).toBe(77);
    expect((await hubd.request("developer", "watch", ["run", "echo"])).code).toBe(77);
    const answer = await hubd.request("developer", "watch", ["ci", "9"]);
    const id = /\((w[0-9a-f]{6})\)/.exec(String(answer.stdout))?.[1] ?? "";
    expect((await hubd.request("developer@2", "watch", ["rm", id])).code).toBe(77);
    expect((await hubd.request("developer", "watch", ["rm", id])).code).toBe(0);
    expect(String((await hubd.request("developer", "watch", ["ls"])).stdout)).toBe("no watches\n");
  }, 30_000);
});

describe("release branches (#2707)", () => {
  /**
   * A remote whose main has two commits, and the shared repository on main.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   */
  function seed(hubd) {
    const { repo, remote } = hubd;
    sh(["init", "--bare", "-q", remote], hubd.root);
    sh(["init", "-q", "-b", "main", repo], hubd.root);
    fs.writeFileSync(path.join(repo, "a.txt"), "a\n");
    sh(["add", "a.txt"], repo);
    commit("a", repo);
    sh(["push", "-q", remote, "main"], repo);
  }

  /**
   * A fix on main, pushed: the commit a release picks.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   * @param {string} text
   * @param {string} [file]
   */
  function fixOnMain(hubd, text, file = "a.txt") {
    const { repo, remote } = hubd;
    sh(["checkout", "-q", "main"], repo);
    fs.writeFileSync(path.join(repo, file), text);
    sh(["add", file], repo);
    commit(`fix ${text.trim()}`, repo);
    sh(["push", "-q", remote, "main"], repo);
    return sh(["rev-parse", "HEAD"], repo).trim();
  }

  /** @param {Awaited<ReturnType<typeof startHubd>>} hubd */
  const remoteHead = (hubd) => sh(["rev-parse", "refs/heads/release/0.1.0"], hubd.remote).trim();

  it("starts from main, then takes cherry-picks of main and nothing else", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    const push = () => hubd.request("release-manager", "push", ["release/0.1.0"]);
    const frozen = await push();
    expect(frozen.code, String(frozen.stderr)).toBe(0);

    const fix = fixOnMain(hubd, "b\n");
    sh(["checkout", "-q", "release/0.1.0"], repo);
    sh(["-c", "user.name=t", "-c", "user.email=t@t", "cherry-pick", "-x", fix], repo);
    const picked = await push();
    expect(picked.code, String(picked.stderr)).toBe(0);
    expect(remoteHead(hubd)).toBe(sh(["rev-parse", "HEAD"], repo).trim());

    // A commit of its own, not from main: refused, and GitHub keeps the pick.
    fs.writeFileSync(path.join(repo, "a.txt"), "sneaked\n");
    sh(["add", "a.txt"], repo);
    commit("sneaked", repo);
    const sneaked = await push();
    expect(sneaked.code).toBe(77);
    expect(String(sneaked.reason)).toContain("cherry-pick -x");
    expect(remoteHead(hubd)).toBe(sh(["rev-parse", "HEAD~1"], repo).trim());

    // A history that does not build on GitHub's head: refused, never forced.
    sh(["reset", "-q", "--hard", "HEAD~2"], repo);
    const rewound = fixOnMain(hubd, "c\n", "c.txt");
    sh(["checkout", "-q", "release/0.1.0"], repo);
    sh(["-c", "user.name=t", "-c", "user.email=t@t", "cherry-pick", "-x", rewound], repo);
    const behind = await push();
    expect(behind.code).toBe(77);
    expect(String(behind.reason)).toContain("only fast-forward");
  }, 30_000);

  it("starts a new branch at the next version, no earlier than the last release did", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    const old = sh(["rev-parse", "HEAD"], repo).trim();
    fixOnMain(hubd, "b\n");
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);

    sh(["checkout", "-q", "-b", "release/0.3.0", "main"], repo);
    const skipped = await hubd.request("release-manager", "push", ["release/0.3.0"]);
    expect(skipped.code).toBe(77);
    expect(String(skipped.reason)).toContain("the next release is 0.2.0");

    // From before the last release's start, say before a security fix.
    sh(["checkout", "-q", "-b", "release/0.2.0", old], repo);
    const early = await hubd.request("release-manager", "push", ["release/0.2.0"]);
    expect(early.code).toBe(77);
    expect(String(early.reason)).toContain("no earlier than the last release");
  }, 30_000);

  it("keeps a release head pushed while CI on another is being read", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    fs.writeFileSync(path.join(hubd.state, "release-hold"), "");
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
    const first = remoteHead(hubd);
    await until(
      () => fs.existsSync(path.join(hubd.state, `release-polled-${first}`)),
      "the poll reading CI on the first head",
    );

    const fix = fixOnMain(hubd, "b\n");
    sh(["checkout", "-q", "release/0.1.0"], repo);
    sh(["-c", "user.name=t", "-c", "user.email=t@t", "cherry-pick", "-x", fix], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
    const second = remoteHead(hubd);
    fs.writeFileSync(
      path.join(hubd.state, `release-runs-${first}.json`),
      JSON.stringify({
        total_count: 1,
        workflow_runs: [{ name: "ci", status: "completed", conclusion: "success" }],
      }),
    );
    fs.rmSync(path.join(hubd.state, "release-hold"));

    await until(
      () => releaseNudges(hubd).some((message) => String(message.text).includes("PASS")),
      "the first head's verdict",
    );
    const state = readJson(path.join(hubd.hub, "release.json"));
    expect(/** @type {{ sha: string }[]} */ (state.ci).map((head) => head.sha)).toEqual([second]);
  }, 30_000);

  it("refuses a release started or published within 48 h of the last one (#2891)", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    const latest = path.join(hubd.state, "release-latest.json");
    const publishedAt = (/** @type {number} */ agoMs) =>
      JSON.stringify({
        tag_name: "v0.6.0",
        published_at: new Date(Date.now() - agoMs).toISOString(),
      });
    const hour = 3_600_000;
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);

    // Inside the gap: a new branch is refused with the opening time, and nothing is pushed.
    fs.writeFileSync(latest, publishedAt(47 * hour));
    const early = await hubd.request("release-manager", "push", ["release/0.1.0"]);
    expect(early.code).toBe(77);
    expect(String(early.reason)).toMatch(
      /v0\.6\.0\) was published at .*; the next may start at \d{4}-/,
    );
    expect(sh(["ls-remote", hubd.remote, "refs/heads/release/*"], repo).trim()).toBe("");

    // GitHub failing, or answering nonsense: refused.
    fs.rmSync(latest);
    fs.writeFileSync(path.join(hubd.state, "release-latest-fails"), "");
    const down = await hubd.request("release-manager", "push", ["release/0.1.0"]);
    expect(down.code).toBe(77);
    expect(String(down.reason)).toContain("could not read the last release");
    fs.rmSync(path.join(hubd.state, "release-latest-fails"));
    fs.writeFileSync(latest, "not json");
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(77);

    // No release yet (404): allowed. Past 48 h: allowed.
    fs.rmSync(latest);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);

    // A branch that exists is not gated, so a frozen release can take its fixes.
    fs.writeFileSync(latest, publishedAt(1 * hour));
    const fix = fixOnMain(hubd, "b\n");
    sh(["checkout", "-q", "release/0.1.0"], repo);
    sh(["-c", "user.name=t", "-c", "user.email=t@t", "cherry-pick", "-x", fix], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);

    // Publishing inside the gap is refused, even signed off.
    const head = remoteHead(hubd);
    const ok = await hubd.request("qa-tester", "release-ok", ["release/0.1.0", "--sha", head]);
    expect(ok.code, String(ok.reason)).toBe(0);
    const create = ["release", "create", "v0.1.0", "--target", "release/0.1.0", "--generate-notes"];
    const refused = await hubd.request("release-manager", "gh", create);
    expect(refused.code).toBe(77);
    expect(String(refused.reason)).toContain("the next may start at");
    fs.writeFileSync(latest, publishedAt(49 * hour));
    const published = await hubd.request("release-manager", "gh", create);
    expect(published.code, String(published.reason)).toBe(0);
  }, 60_000);

  describe("tracking issues (#3125)", () => {
    /**
     * @param {Awaited<ReturnType<typeof startHubd>>} hubd
     * @param {{ number: number, title: string, login: string }[]} issues
     */
    const plantIssues = (hubd, issues) => {
      fs.writeFileSync(
        path.join(hubd.state, "issues.json"),
        JSON.stringify(
          issues.map((i) => ({ number: i.number, title: i.title, user: { login: i.login } })),
        ),
      );
    };
    const company = "vibewars-company";

    /** @param {Awaited<ReturnType<typeof startHubd>>} hubd */
    async function publish(hubd) {
      const { repo } = hubd;
      seed(hubd);
      sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
      expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
      const ok = await hubd.request("qa-tester", "release-ok", [
        "release/0.1.0",
        "--sha",
        remoteHead(hubd),
        "played it",
      ]);
      expect(ok.code, String(ok.reason)).toBe(0);
      const published = await hubd.request("release-manager", "gh", [
        "release",
        "create",
        "v0.1.0",
        "--target",
        "release/0.1.0",
        "--generate-notes",
      ]);
      expect(published.code, String(published.reason)).toBe(0);
      return String(published.stderr);
    }

    it("closes the company's tracking issue when its release is published, and no stranger's", async () => {
      const hubd = await sharedHubd();
      plantIssues(hubd, [
        { number: 40, title: "Release 0.1.0", login: company },
        { number: 41, title: "Release 0.1.0", login: "stranger" },
      ]);
      const said = await publish(hubd);
      expect(said).toContain("closed tracking issue #40");
      const log = hubd.callLog();
      expect(log).toContain("issue close 40 --reason completed");
      expect(log).toContain("issue comment 40 --body Published v0.1.0");
      expect(log).not.toContain("issue close 41");
      expect(log.indexOf("issue close 40")).toBeLessThan(log.indexOf("issue comment 40"));
    }, 30_000);

    it("says so when no tracking issue is open", async () => {
      const hubd = await sharedHubd();
      plantIssues(hubd, [{ number: 41, title: "Release 0.2.0", login: company }]);
      expect(await publish(hubd)).toContain('no open tracking issue "Release 0.1.0"');
      expect(hubd.callLog()).not.toContain("issue close");
    }, 30_000);

    it("sweeps: closes one whose release is published, leaves a draft's", async () => {
      const hubd = await startHubd(5000, undefined, () => ({ HUBD_TRACKING_SWEEP_MS: "300" }));
      fs.writeFileSync(
        path.join(hubd.state, "releases.json"),
        JSON.stringify([
          { tag_name: "v0.1.0", draft: false, prerelease: false, html_url: "u1" },
          { tag_name: "v0.2.0", draft: true, prerelease: false, html_url: "u2" },
        ]),
      );
      plantIssues(hubd, [
        { number: 50, title: "Release 0.1.0", login: company },
        { number: 51, title: "Release 0.2.0", login: company },
      ]);
      await until(() => hubd.callLog().includes("issue close 50"), "the sweep closing #50");
      expect(hubd.callLog()).not.toContain("issue close 51");
    }, 30_000);
  });

  it("refuses a new branch that does not start on main", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    fs.writeFileSync(path.join(repo, "a.txt"), "not main\n");
    sh(["add", "a.txt"], repo);
    commit("not main", repo);
    const answer = await hubd.request("release-manager", "push", ["release/0.1.0"]);
    expect(answer.code).toBe(77);
    expect(String(answer.reason)).toContain("starts at a commit on main");
  }, 30_000);

  it("is published only at the head qa-tester signed off, which hub pins as the target", async () => {
    const hubd = await sharedHubd();
    const { repo } = hubd;
    seed(hubd);
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
    const head = remoteHead(hubd);
    const create = ["release", "create", "v0.1.0", "--target", "release/0.1.0", "--generate-notes"];

    const unsigned = await hubd.request("release-manager", "gh", create);
    expect(unsigned.code).toBe(77);
    expect(String(unsigned.reason)).toContain("has not signed off");

    const wrong = await hubd.request("qa-tester", "release-ok", [
      "release/0.1.0",
      "--sha",
      "0000000",
    ]);
    expect(wrong.code).toBe(77);
    const ok = await hubd.request("qa-tester", "release-ok", [
      "release/0.1.0",
      "--sha",
      head,
      "played it",
    ]);
    expect(ok.code, String(ok.reason)).toBe(0);

    const published = await hubd.request("release-manager", "gh", create);
    expect(published.code, String(published.reason)).toBe(0);
    expect(hubd.callLog()).toContain(`release create v0.1.0 --target ${head} --generate-notes`);
    expect(hubd.callLog()).not.toContain("--target release/0.1.0");

    // A pick after the sign-off needs a new one.
    const fix = fixOnMain(hubd, "b\n");
    sh(["checkout", "-q", "release/0.1.0"], repo);
    sh(["-c", "user.name=t", "-c", "user.email=t@t", "cherry-pick", "-x", fix], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
    const stale = await hubd.request("release-manager", "gh", [
      "release",
      "create",
      "v0.1.0",
      "--target",
      "release/0.1.0",
    ]);
    expect(stale.code).toBe(77);
    expect(String(stale.reason)).toContain("has not signed off");
  }, 30_000);

  it("seeds the release manager's own schedules when one is hired", async () => {
    const hubd = await sharedHubd();
    const cfg = readJson(path.join(hubd.root, "company.json"));
    writeAtomic(hubd.root, "company.json", JSON.stringify({ ...cfg, maxAgents: 20 }));
    const first = {
      hiredAt: 1,
      by: "operator",
      reason: "first boot",
      state: "working",
      readyAt: null,
    };
    writeAtomic(
      hubd.root,
      "staff.json",
      JSON.stringify({ employees: { manager: { role: "manager", ...first } }, recent: [] }),
    );
    const hired = await hubd.request("manager", "staff", ["hire", "release-manager", "test"]);
    expect(hired.code, String(hired.reason)).toBe(0);
    const { schedules } = readJson(path.join(hubd.hub, "schedules.json"));
    expect((Array.isArray(schedules) ? schedules : []).map((own) => String(obj(own).name))).toEqual(
      ["release-cadence", "feature-progress", "qa-status"],
    );
  }, 30_000);

  /**
   * The open tracking issue GitHub's search answers with.
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   * @param {string} author
   * @param {string} body
   */
  const tracking = (hubd, author, body) => {
    fs.writeFileSync(
      path.join(hubd.state, "search.json"),
      JSON.stringify({
        items: [{ number: 40, title: "Release 0.1.0", user: { login: author }, body }],
      }),
    );
  };
  /** @param {Awaited<ReturnType<typeof startHubd>>} hubd */
  const releaseNudges = (hubd) =>
    outboxEntries(hubd)
      .map(({ message }) => message)
      .filter((message) => message.to === "release-manager");

  it("tells the release manager once when a listed issue reaches Done", async () => {
    const hubd = await sharedHubd();
    tracking(hubd, "vibewars-company", "## Features\n- [ ] #8\n");
    await hubd.request("developer", "gh", BOARD_READ);
    await hubd.request("developer", "gh", MOVE_8_TO_DONE);
    await until(() => releaseNudges(hubd).length > 0, "the release manager to be told");
    expect(String(releaseNudges(hubd)[0]?.text)).toContain("#8 is Done; Release 0.1.0 (#40)");
  }, 20_000);

  it("tells nobody of an unlisted issue, or of a tracking issue someone else wrote", async () => {
    for (const [author, body] of [
      ["vibewars-company", "## Features\n- [ ] #9\n"],
      ["stranger", "## Features\n- [ ] #8\n"],
    ]) {
      const hubd = await sharedHubd();
      tracking(hubd, author, body);
      await hubd.request("developer", "gh", BOARD_READ);
      await hubd.request("developer", "gh", MOVE_8_TO_DONE);
      await until(() => hubd.calls("api search/issues") > 0, "the tracking issue to be read");
      await sleep(300);
      expect(releaseNudges(hubd), author).toEqual([]);
    }
  }, 30_000);

  it("lets qa-tester edit an open tracking issue the company wrote, and no other issue", async () => {
    const hubd = await sharedHubd();
    // #8 and #10 are on the board, #7 is the project's own: all visible.
    const plant = (/** @type {number} */ number, /** @type {Record<string, unknown>} */ issue) => {
      fs.writeFileSync(
        path.join(hubd.state, `issues-${String(number)}.json`),
        JSON.stringify({
          number,
          html_url: `https://github.com/Enteee/VibeWars/issues/${String(number)}`,
          title: "Release 0.1.0",
          state: "open",
          user: { login: "vibewars-company" },
          ...issue,
        }),
      );
    };
    plant(8, {});
    plant(10, { user: { login: "stranger" } });
    await hubd.request("developer", "gh", BOARD_READ);
    const edit = (/** @type {number} */ number) =>
      hubd.request("qa-tester", "gh", ["issue", "edit", String(number), "--body", "- [ ] #8"]);

    const ok = await edit(8);
    expect(ok.code, String(ok.reason)).toBe(0);
    plant(8, { state: "closed" });
    for (const number of [7, 8, 10]) {
      const refused = await edit(number);
      expect(refused.allow, String(number)).toBe(false);
      expect(String(refused.reason)).toBe(
        `#${String(number)} is not an open release's tracking issue, the only one you edit`,
      );
    }
  }, 30_000);

  it("tells the release manager of a sign-off once, however often it is recorded", async () => {
    const hubd = await sharedHubd();
    const { repo, remote } = hubd;
    sh(["init", "--bare", "-q", remote], hubd.root);
    sh(["init", "-q", "-b", "main", repo], hubd.root);
    fs.writeFileSync(path.join(repo, "a.txt"), "a\n");
    sh(["add", "a.txt"], repo);
    commit("a", repo);
    sh(["push", "-q", remote, "main"], repo);
    sh(["checkout", "-q", "-b", "release/0.1.0"], repo);
    expect((await hubd.request("release-manager", "push", ["release/0.1.0"])).code).toBe(0);
    const head = sh(["rev-parse", "HEAD"], repo).trim();
    for (let i = 0; i < 2; i += 1) {
      const ok = await hubd.request("qa-tester", "release-ok", ["release/0.1.0", "--sha", head]);
      expect(ok.code, String(ok.reason)).toBe(0);
    }
    expect(releaseNudges(hubd).map((message) => String(message.text))).toEqual([
      `qa-tester signed off release/0.1.0 at ${head.slice(0, 8)}: it may be published.`,
    ]);
  }, 30_000);
});

describe("hubd deleting an approved branch proposal (#4518)", () => {
  // #4518: 89 branches approved in Telegram held every agent and deleted none.
  it("serves agents while it deletes, goes on past a failure, and reports k of n", async () => {
    const hubd = await sharedHubd();
    await hubd.request("developer", "gh", BOARD_READ);
    // Named with letters: a number would read as a card, and the board keeps #8 and #10 in Ready.
    const names = Array.from({ length: 12 }, (_, i) => `feat/old-${String.fromCharCode(97 + i)}`);
    fs.writeFileSync(
      path.join(hubd.state, "branches.json"),
      JSON.stringify(names.map((name) => ({ name, commit: { sha: "s" } }))),
    );
    fs.writeFileSync(path.join(hubd.state, "ref-fails"), "feat/old-h");
    fs.writeFileSync(path.join(hubd.state, "ref-hold"), "");
    const id = "e".repeat(32);
    fs.writeFileSync(
      path.join(hubd.root, "branch-proposal.json"),
      JSON.stringify({
        id,
        by: "cicd-engineer",
        at: Date.now(),
        expiresAt: Date.now() + 3_600_000,
        branches: names.map((name) => ({ name, sha: "s", rule: "idle 30d" })),
      }),
    );
    fs.mkdirSync(path.join(hubd.root, "link"), { recursive: true });
    fs.writeFileSync(
      path.join(hubd.root, "link", "branch-decision.json"),
      JSON.stringify({ id, decision: "approve" }),
    );

    // The run waits on GitHub's first ref read; another agent is served meanwhile.
    await until(() => fs.existsSync(path.join(hubd.state, "ref-held")), "the first ref read");
    const served = await hubd.request("developer", "gh", ["issue", "view", "7"]);
    expect(served.code, String(served.reason)).toBe(0);
    expect(readJson(path.join(hubd.root, "branch-run.json"))).toEqual({ id, deleted: 0 });
    // A real prune would delete beside the run; a dry run only reads.
    const prune = await hubd.request("manager", "branch", ["prune"]);
    expect(prune).toMatchObject({ code: 1, stderr: "a branch deletion is running\n" });

    fs.rmSync(path.join(hubd.state, "ref-hold"));
    await until(
      () =>
        outboxEntries(hubd).some(({ message }) => message.branchClosed === id) &&
        outboxEntries(hubd).some(({ message }) => message.to === "cicd-engineer"),
      "the proposal to close and its proposer told",
    );
    const report = "Deleted 11 of 12\n• feat/old-h: HTTP 500: Server Error";
    expect(outboxEntries(hubd).find(({ message }) => message.branchClosed === id)?.message).toEqual(
      { branchClosed: id, outcome: "approved", note: report },
    );
    expect(
      outboxEntries(hubd).find(({ message }) => message.to === "cicd-engineer")?.message.text,
    ).toBe(`Branch proposal: ${report}`);
    expect(
      fs.readFileSync(path.join(hubd.state, "deleted.log"), "utf8").trim().split("\n"),
    ).toEqual(names.filter((name) => name !== "feat/old-h"));
    expect(fs.existsSync(path.join(hubd.root, "branch-proposal.json"))).toBe(false);
    expect(fs.existsSync(path.join(hubd.root, "branch-run.json"))).toBe(false);
  });

  it("closes a run a restart cut short as interrupted, after how many", async () => {
    const id = "f".repeat(32);
    const hubd = await startHubd(5000, ({ root }) => {
      fs.writeFileSync(
        path.join(root, "branch-proposal.json"),
        JSON.stringify({
          id,
          by: "hub",
          at: Date.now(),
          expiresAt: Date.now() + 3_600_000,
          branches: [
            { name: "feat/a", sha: "s", rule: "idle 30d" },
            { name: "feat/b", sha: "s", rule: "idle 30d" },
          ],
        }),
      );
      fs.writeFileSync(path.join(root, "branch-run.json"), JSON.stringify({ id, deleted: 1 }));
    });
    await until(
      () =>
        outboxEntries(hubd).some(({ message }) => message.branchClosed === id) &&
        outboxEntries(hubd).some(({ message }) => message.to === "manager"),
      "the interrupted proposal to close and its proposer told",
    );
    expect(outboxEntries(hubd).find(({ message }) => message.branchClosed === id)?.message).toEqual(
      { branchClosed: id, outcome: "interrupted", note: "1 of 2" },
    );
    expect(outboxEntries(hubd).find(({ message }) => message.to === "manager")?.message.text).toBe(
      "Branch proposal: interrupted by a hubd restart after 1 of 2",
    );
    expect(fs.existsSync(path.join(hubd.root, "branch-proposal.json"))).toBe(false);
  });
});
