import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { cleanPlan, removeInside, runClean, scanWorktree, SCRATCH_AGE_MS } from "./clean.mjs";
import { parseDiskReport } from "./disk-report.mjs";

const NOW = 1_800_000_000_000;
const DAY = 24 * 60 * 60_000;

/**
 * @param {string} id
 * @param {Partial<import("./clean.mjs").WorktreeFacts>} [change]
 * @returns {import("./clean.mjs").WorktreeFacts}
 */
const tree = (id, change = {}) => ({
  id,
  bytes: 100,
  isWorktree: true,
  dirty: false,
  branches: [],
  ...change,
});

/**
 * @param {Partial<import("./clean.mjs").Facts>} [change]
 * @returns {import("./clean.mjs").Facts}
 */
const facts = (change = {}) => ({
  now: NOW,
  staff: new Set(["developer"]),
  panes: new Set(),
  between: new Set(["developer"]),
  remoteShas: new Set(["pushed"]),
  worktrees: [],
  candidates: [],
  looseBytes: 0,
  ...change,
});

/**
 * @param {Partial<import("./clean.mjs").Candidate>} change
 * @returns {import("./clean.mjs").Candidate}
 */
const candidate = (change) => ({
  id: "developer",
  rel: "dist",
  bytes: 50,
  newestMs: NOW,
  scratch: false,
  tracked: false,
  ...change,
});

describe("cleanPlan (#4884): worktrees of employees who are gone", () => {
  it("removes a clean, pushed worktree of an unknown employee", () => {
    const plan = cleanPlan(
      facts({ worktrees: [tree("ghost", { branches: [{ name: "bot/ghost/x", sha: "pushed" }] })] }),
    );
    expect(plan.remove).toEqual([
      { path: ".bots/wt/ghost", bytes: 100, why: "employee no longer exists" },
    ]);
  });

  it("keeps one with uncommitted changes, an unpushed branch, a pane, or no way to ask GitHub", () => {
    const keep = (
      /** @type {Partial<import("./clean.mjs").Facts>} */ change,
      /** @type {string} */ why,
    ) => {
      expect(cleanPlan(facts(change)).keep).toEqual([{ path: ".bots/wt/ghost", why }]);
    };
    keep({ worktrees: [tree("ghost", { dirty: true })] }, "uncommitted changes");
    keep(
      { worktrees: [tree("ghost", { branches: [{ name: "bot/ghost/wip", sha: "local" }] })] },
      "unpushed bot/ghost/wip",
    );
    keep({ worktrees: [tree("ghost")], panes: new Set(["ghost"]) }, "has a tmux pane");
    keep({ worktrees: [tree("ghost")], remoteShas: null }, "GitHub unreachable");
    keep({ worktrees: [tree("ghost", { isWorktree: false })] }, "not a worktree");
    keep({ worktrees: [tree("ghost")], staff: null }, "staff.json cannot be read");
  });

  it("never removes a hired or firing employee's worktree", () => {
    const plan = cleanPlan(facts({ worktrees: [tree("developer")] }));
    expect(plan.remove).toEqual([]);
    expect(plan.keep).toEqual([]);
  });
});

describe("cleanPlan (#4884): output inside worktrees", () => {
  const worktrees = [tree("developer")];

  it("targets a between-turns employee's output, not a mid-turn one's", () => {
    const c = [candidate({})];
    expect(cleanPlan(facts({ worktrees, candidates: c })).remove).toEqual([
      { path: ".bots/wt/developer/dist", bytes: 50, why: "build output" },
    ]);
    expect(cleanPlan(facts({ worktrees, candidates: c, between: new Set() })).keep).toEqual([
      { path: ".bots/wt/developer/dist", why: "employee is in a turn" },
    ]);
  });

  it("removes scratch older than 3 days and keeps newer", () => {
    const old = candidate({ rel: ".scratch-a", scratch: true, newestMs: NOW - SCRATCH_AGE_MS - 1 });
    const fresh = candidate({ rel: ".scratch-b", scratch: true, newestMs: NOW - 2 * DAY });
    const plan = cleanPlan(facts({ worktrees, candidates: [old, fresh] }));
    expect(plan.remove.map((r) => r.path)).toEqual([".bots/wt/developer/.scratch-a"]);
    expect(plan.keep.map((k) => k.path)).toEqual([".bots/wt/developer/.scratch-b"]);
  });

  it("never targets a path git tracks", () => {
    const plan = cleanPlan(facts({ worktrees, candidates: [candidate({ tracked: true })] }));
    expect(plan.remove).toEqual([]);
    expect(plan.keep).toEqual([{ path: ".bots/wt/developer/dist", why: "tracked by git" }]);
  });

  it("repacks only past 1 GiB of loose objects", () => {
    expect(cleanPlan(facts({ looseBytes: 2 ** 30 })).repack).toBe(false);
    expect(cleanPlan(facts({ looseBytes: 2 ** 30 + 1 })).repack).toBe(true);
  });
});

describe("on disk (#4884)", () => {
  /** @type {string[]} */
  const dirs = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  /** @returns {string} */
  const tmp = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "clean-test-"));
    dirs.push(dir);
    return dir;
  };

  it("removeInside unlinks a symlink and never touches its target", () => {
    const base = tmp();
    const wt = path.join(base, "wt");
    const outside = path.join(base, "outside");
    fs.mkdirSync(wt);
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, "keep"), "x");
    fs.symlinkSync(outside, path.join(wt, "test-results"));
    removeInside(wt, "test-results");
    expect(fs.existsSync(path.join(wt, "test-results"))).toBe(false);
    expect(fs.existsSync(path.join(outside, "keep"))).toBe(true);
  });

  it("removeInside refuses a parent that is a symlink out of the worktree", () => {
    const base = tmp();
    const wt = path.join(base, "wt");
    const outside = path.join(base, "outside");
    fs.mkdirSync(wt);
    fs.mkdirSync(path.join(outside, "dist"), { recursive: true });
    fs.symlinkSync(outside, path.join(wt, "sub"));
    expect(() => {
      removeInside(wt, "sub/dist");
    }).toThrow(/outside/);
    expect(fs.existsSync(path.join(outside, "dist"))).toBe(true);
  });

  it("scanWorktree finds output and scratch, but not inside node_modules", () => {
    const wt = tmp();
    for (const dir of [
      "apps/web/dist",
      "test-results",
      "node_modules/pkg/dist",
      "out/promo",
      "out/other",
      ".scratch-x",
    ]) {
      fs.mkdirSync(path.join(wt, dir), { recursive: true });
    }
    fs.writeFileSync(path.join(wt, "test-results", "a"), "x");
    const { found } = scanWorktree(wt, "developer");
    expect(found.map((f) => f.rel).sort()).toEqual(
      [".scratch-x", "apps/web/dist", "out/promo", "test-results"].sort(),
    );
  });

  it("a dry run deletes nothing and --apply deletes exactly the plan", () => {
    const repo = tmp();
    /** @param {string[]} args */
    const git = (args) =>
      execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
        stdio: "pipe",
      });
    git(["init", "-q", "-b", "main"]);
    git(["commit", "-q", "--allow-empty", "-m", "init"]);
    const bots = path.join(repo, ".bots");
    fs.mkdirSync(path.join(bots, "wt"), { recursive: true });
    fs.writeFileSync(
      path.join(bots, "staff.json"),
      JSON.stringify({
        employees: {
          developer: {
            role: "developer",
            hiredAt: 1,
            by: "manager",
            reason: "x",
            state: "working",
            readyAt: null,
          },
        },
        recent: [],
      }),
    );
    fs.mkdirSync(path.join(bots, "agents", "developer"), { recursive: true });
    fs.writeFileSync(path.join(bots, "agents", "developer", "between-turns"), "");
    git(["worktree", "add", "-q", "--detach", path.join(bots, "wt", "developer")]);
    git(["worktree", "add", "-q", "--detach", path.join(bots, "wt", "ghost")]);
    // .bots is untracked in this repo: ignore it so the worktrees are not dirty.
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ".bots/\n");
    const dist = path.join(bots, "wt", "developer", "dist");
    fs.mkdirSync(dist);
    fs.writeFileSync(path.join(dist, "bundle.js"), "x".repeat(10_000));

    const options = { repo, now: NOW, panes: new Set([]), remote: () => new Set(["x"]) };
    const dry = runClean({ ...options, apply: false });
    expect(fs.existsSync(dist)).toBe(true);
    expect(fs.existsSync(path.join(bots, "wt", "ghost"))).toBe(true);
    expect(dry.removed.map((r) => r.path).sort()).toEqual([
      ".bots/wt/developer/dist",
      ".bots/wt/ghost",
    ]);
    expect(
      parseDiskReport(JSON.parse(fs.readFileSync(path.join(bots, "disk-report.json"), "utf8"))),
    ).not.toBeNull();

    const applied = runClean({ ...options, apply: true });
    expect(applied.applied).toBe(true);
    expect(fs.existsSync(dist)).toBe(false);
    expect(fs.existsSync(path.join(bots, "wt", "ghost"))).toBe(false);
    expect(fs.existsSync(path.join(bots, "wt", "developer"))).toBe(true);
    expect(fs.existsSync(path.join(repo, ".git", "worktrees", "ghost"))).toBe(false);
    expect(applied.removed.map((r) => r.path).sort()).toEqual([
      ".bots/wt/developer/dist",
      ".bots/wt/ghost",
    ]);
  });

  it("deletes and reports nothing of an employee whose turn began after the plan", () => {
    const repo = tmp();
    /** @param {string[]} args */
    const git = (args) =>
      execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
        stdio: "pipe",
      });
    git(["init", "-q", "-b", "main"]);
    git(["commit", "-q", "--allow-empty", "-m", "init"]);
    const bots = path.join(repo, ".bots");
    fs.mkdirSync(path.join(bots, "wt"), { recursive: true });
    fs.writeFileSync(
      path.join(bots, "staff.json"),
      JSON.stringify({
        employees: {
          developer: {
            role: "developer",
            hiredAt: 1,
            by: "manager",
            reason: "x",
            state: "working",
            readyAt: null,
          },
        },
        recent: [],
      }),
    );
    const marker = path.join(bots, "agents", "developer", "between-turns");
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    fs.writeFileSync(marker, "");
    git(["worktree", "add", "-q", "--detach", path.join(bots, "wt", "developer")]);
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ".bots/\n");
    const dist = path.join(bots, "wt", "developer", "dist");
    fs.mkdirSync(dist);
    fs.writeFileSync(path.join(dist, "bundle.js"), "x");

    const report = runClean({
      repo,
      now: NOW,
      apply: true,
      panes: new Set([]),
      remote: () => new Set(["x"]),
      beforeApply: () => {
        fs.rmSync(marker);
      },
    });
    expect(fs.existsSync(dist)).toBe(true);
    expect(report.removed).toEqual([]);
    expect(report.kept).toContainEqual({
      path: ".bots/wt/developer/dist",
      why: "employee is in a turn",
    });
  });

  it("never runs a filter driver the worktree's config names, however it is named", () => {
    const repo = tmp();
    /** @param {string[]} args */
    const git = (args) =>
      execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
        stdio: "pipe",
      });
    git(["init", "-q", "-b", "main"]);
    fs.writeFileSync(path.join(repo, ".gitattributes"), "a.txt filter=e=vil\n");
    fs.writeFileSync(path.join(repo, "a.txt"), "one\n");
    git(["add", "."]);
    git(["commit", "-q", "-m", "init"]);
    const bots = path.join(repo, ".bots");
    fs.mkdirSync(path.join(bots, "wt"), { recursive: true });
    fs.writeFileSync(path.join(bots, "staff.json"), JSON.stringify({ employees: {}, recent: [] }));
    const ghost = path.join(bots, "wt", "ghost");
    git(["worktree", "add", "-q", "--detach", ghost]);
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ".bots/\n");
    const marker = path.join(repo, "ran");
    // A value that imitates another key's name must not hide the driver.
    git(["config", "filter.e=vil.clean", `touch ${marker}; cat #.smudge x`]);
    fs.writeFileSync(path.join(ghost, "a.txt"), "two\n");

    runClean({ repo, now: NOW, apply: false, panes: new Set([]), remote: () => new Set(["x"]) });
    expect(fs.existsSync(marker)).toBe(false);
  });

  it("reports a worktree that git could not remove as kept, and a swapped parent likewise, and carries on", () => {
    const repo = tmp();
    /** @param {string[]} args */
    const git = (args) =>
      execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@t", ...args], {
        stdio: "pipe",
      });
    git(["init", "-q", "-b", "main"]);
    git(["commit", "-q", "--allow-empty", "-m", "init"]);
    const bots = path.join(repo, ".bots");
    fs.mkdirSync(path.join(bots, "wt"), { recursive: true });
    fs.writeFileSync(
      path.join(bots, "staff.json"),
      JSON.stringify({
        employees: {
          developer: {
            role: "developer",
            hiredAt: 1,
            by: "manager",
            reason: "x",
            state: "working",
            readyAt: null,
          },
        },
        recent: [],
      }),
    );
    const marker = path.join(bots, "agents", "developer", "between-turns");
    fs.mkdirSync(path.dirname(marker), { recursive: true });
    fs.writeFileSync(marker, "");
    const dev = path.join(bots, "wt", "developer");
    git(["worktree", "add", "-q", "--detach", dev]);
    const ghost = path.join(bots, "wt", "ghost");
    git(["worktree", "add", "-q", "--detach", ghost]);
    git(["worktree", "lock", ghost]);
    fs.writeFileSync(path.join(repo, ".git", "info", "exclude"), ".bots/\n");
    fs.mkdirSync(path.join(dev, "pkg", "dist"), { recursive: true });
    fs.writeFileSync(path.join(dev, "pkg", "dist", "a.js"), "x");
    fs.mkdirSync(path.join(dev, "dist"));
    fs.writeFileSync(path.join(dev, "dist", "b.js"), "x");
    const outside = path.join(repo, "outside");
    fs.mkdirSync(path.join(outside, "dist"), { recursive: true });

    const report = runClean({
      repo,
      now: NOW,
      apply: true,
      panes: new Set([]),
      remote: () => new Set(["x"]),
      beforeApply: () => {
        fs.rmSync(path.join(dev, "pkg"), { recursive: true });
        fs.symlinkSync(outside, path.join(dev, "pkg"));
      },
    });
    expect(fs.existsSync(path.join(outside, "dist"))).toBe(true);
    expect(fs.existsSync(ghost)).toBe(true);
    expect(fs.existsSync(path.join(dev, "dist"))).toBe(false);
    expect(report.removed.map((r) => r.path)).toEqual([".bots/wt/developer/dist"]);
    const why = new Map(report.kept.map((k) => [k.path, k.why]));
    expect(why.get(".bots/wt/ghost")).toMatch(/^git worktree remove failed: /);
    expect(why.get(".bots/wt/developer/pkg/dist")).toMatch(/^not removed: /);
    expect(fs.existsSync(path.join(bots, "disk-report.json"))).toBe(true);
  });
});

describe("parseDiskReport", () => {
  it("rejects a report that is not the current shape", () => {
    expect(parseDiskReport({ at: 1 })).toBeNull();
    expect(parseDiskReport(null)).toBeNull();
  });
});
