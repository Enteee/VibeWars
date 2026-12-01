import { describe, expect, it } from "vitest";

import {
  branchesToPrune,
  deleteBranches,
  formatPrune,
  formatSummary,
  keepReason,
  refPath,
} from "./hub-branches.mjs";

const DAY = 24 * 60 * 60_000;
const NOW = Date.UTC(2026, 10, 17);

/**
 * @param {Partial<import("./hub-branches.mjs").BranchRow>} over
 * @returns {import("./hub-branches.mjs").BranchRow}
 */
function row(over) {
  return {
    name: "bot/dev/x",
    sha: "a".repeat(40),
    committedAt: NOW - DAY,
    inMain: false,
    prs: [],
    ...over,
  };
}

/** @param {Partial<import("./hub-branches.mjs").BranchPr>} over */
function pr(over) {
  return {
    number: 7,
    state: /** @type {const} */ ("OPEN"),
    closedAt: null,
    role: /** @type {const} */ ("head"),
    closes: /** @type {number[]} */ ([]),
    ...over,
  };
}

/**
 * @param {Partial<import("./hub-branches.mjs").BranchRow>} over
 * @param {[number, string][]} [cards] active cards, issue number and column
 */
const rules = (over, cards = []) =>
  branchesToPrune([row(over)], NOW, new Map(cards)).remove.map((p) => p.rule);

describe("branchesToPrune", () => {
  it("deletes the head of a merged PR", () => {
    expect(rules({ prs: [pr({ state: "MERGED", closedAt: NOW })] })).toEqual(["merged #7"]);
  });

  it("keeps a PR closed unmerged 6 days ago, deletes it at 8", () => {
    expect(rules({ prs: [pr({ state: "CLOSED", closedAt: NOW - 6 * DAY })] })).toEqual([]);
    expect(rules({ prs: [pr({ state: "CLOSED", closedAt: NOW - 8 * DAY })] })).toEqual([
      "closed #7 8d",
    ]);
  });

  it("deletes a bot branch with no PR whose tip is in main", () => {
    expect(rules({ inMain: true })).toEqual(["in main"]);
  });

  it("keeps a bot branch with no PR idle 6 days, deletes it at 8", () => {
    expect(rules({ committedAt: NOW - 6 * DAY })).toEqual([]);
    expect(rules({ committedAt: NOW - 8 * DAY })).toEqual(["idle 8d"]);
  });

  it("keeps an idle branch whose PR closed 6 days ago", () => {
    expect(
      rules({
        committedAt: NOW - 30 * DAY,
        prs: [pr({ state: "CLOSED", closedAt: NOW - 6 * DAY })],
      }),
    ).toEqual([]);
  });

  it("proposes, never removes, a non-bot branch the rules select", () => {
    const sweep = branchesToPrune(
      [row({ name: "operator/x", committedAt: NOW - 90 * DAY, inMain: true })],
      NOW,
      new Map(),
    );
    expect(sweep.remove).toEqual([]);
    expect(sweep.propose.map((p) => p.rule)).toEqual(["in main"]);
  });

  it("keeps main, gh-pages and release branches, merged PR or not", () => {
    for (const name of ["main", "gh-pages", "release/0.1.0"]) {
      expect(rules({ name, inMain: true, committedAt: 0 })).toEqual([]);
      expect(rules({ name, prs: [pr({ state: "MERGED", closedAt: NOW })] })).toEqual([]);
    }
  });

  it("keeps the head and the base of an open PR", () => {
    expect(rules({ committedAt: 0, prs: [pr({})] })).toEqual([]);
    expect(rules({ name: "bot/dev/base", committedAt: 0, prs: [pr({ role: "base" })] })).toEqual(
      [],
    );
  });

  it("keeps a branch with an open and a merged PR", () => {
    expect(
      rules({ prs: [pr({ state: "MERGED", number: 5, closedAt: NOW }), pr({ number: 9 })] }),
    ).toEqual([]);
  });

  it("does not delete a branch because it was the base of a merged PR", () => {
    expect(rules({ prs: [pr({ state: "MERGED", role: "base", closedAt: NOW })] })).toEqual([]);
  });

  it("keeps the closed PR head of a card still in a working column", () => {
    const closed = [pr({ state: "CLOSED", closedAt: NOW - 8 * DAY, closes: [44] })];
    for (const column of ["Ready", "In Progress", "In Review", "QA", "Blocked"]) {
      expect(rules({ prs: closed }, [[44, column]])).toEqual([]);
    }
    expect(rules({ prs: closed })).toEqual(["closed #7 8d"]);
  });

  it("keeps a branch named after a card in a working column, as a whole number", () => {
    const old = { name: "bot/developer@2/issue-4387", committedAt: NOW - 30 * DAY };
    expect(rules(old, [[4387, "In Progress"]])).toEqual([]);
    expect(rules(old, [[438, "In Progress"]])).toEqual(["idle 30d"]);
    expect(rules(old, [[43870, "In Progress"]])).toEqual(["idle 30d"]);
  });
});

describe("keepReason", () => {
  it("says why a branch stays", () => {
    const none = new Map();
    expect(keepReason(row({ name: "release/0.1.0" }), none)).toBe("a long-lived branch");
    expect(keepReason(row({ prs: [pr({ number: 4501 })] }), none)).toBe("open PR 4501");
    expect(keepReason(row({ name: "bot/x/issue-9" }), new Map([[9, "QA"]]))).toBe(
      "card #9 is in QA",
    );
    expect(keepReason(row({}), none)).toBeNull();
  });
});

describe("formatting", () => {
  const rows = [
    { name: "bot/a/b", sha: "1", rule: "merged #3" },
    { name: "bot/c/d", sha: "2", rule: "idle 20d" },
  ];

  it("prints a line per branch, then the count", () => {
    expect(formatPrune(rows)).toBe(
      "bot/a/b  merged #3\nbot/c/d  idle 20d\n2 branches would be pruned",
    );
  });

  it("summarises a sweep", () => {
    expect(formatSummary({ deleted: rows, kept: 4 })).toBe(
      "pruned 2 branches (1 merged, 1 idle); kept 4",
    );
  });
});

describe("deleteBranches", () => {
  const chosen = [
    { name: "bot/a/one", sha: "1", rule: "merged #1" },
    { name: "bot/a/two", sha: "2", rule: "idle 20d" },
  ];
  const failure = { error: "HTTP 500", rateLimited: false };
  const limited = { error: "HTTP 403: API rate limit exceeded", rateLimited: true };

  /**
   * @param {Record<string, { sha: string } | "gone" | import("./hub-branches.mjs").GithubError>} refs
   * @param {Record<string, "deleted" | import("./hub-branches.mjs").GithubError>} removes
   */
  function github(refs, removes = {}) {
    /** @type {string[]} */
    const removed = [];
    return {
      removed,
      readRef: (/** @type {string} */ name) => Promise.resolve(refs[name] ?? failure),
      remove: (/** @type {string} */ name) => {
        removed.push(name);
        return Promise.resolve(removes[name] ?? "deleted");
      },
    };
  }

  it("deletes a branch whose tip is where the sweep saw it", async () => {
    const gh = github({ "bot/a/one": { sha: "1" }, "bot/a/two": { sha: "2" } });
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual(["bot/a/one", "bot/a/two"]);
    expect(out.deleted).toHaveLength(2);
  });

  it("records each branch before it removes it", async () => {
    const gh = github({ "bot/a/one": { sha: "1" }, "bot/a/two": { sha: "2" } });
    /** @type {string[]} */
    const order = [];
    await deleteBranches(chosen, {
      ...gh,
      record: (row) => order.push(`record ${row.name}`),
      remove: (name) => {
        order.push(`remove ${name}`);
        return gh.remove(name);
      },
    });
    expect(order).toEqual([
      "record bot/a/one",
      "remove bot/a/one",
      "record bot/a/two",
      "remove bot/a/two",
    ]);
  });

  it("keeps a branch pushed to since, and says so", async () => {
    const gh = github({ "bot/a/one": { sha: "9" }, "bot/a/two": { sha: "2" } });
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual(["bot/a/two"]);
    expect(out.failed).toEqual([{ name: "bot/a/one", reason: "kept: pushed to since" }]);
  });

  it("counts a ref that is already gone without deleting it", async () => {
    const gh = github({ "bot/a/one": "gone", "bot/a/two": { sha: "2" } });
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual(["bot/a/two"]);
    expect(out.deleted).toHaveLength(2);
  });

  it("does not delete a branch whose re-read fails, and goes on", async () => {
    const gh = github({ "bot/a/one": failure, "bot/a/two": { sha: "2" } });
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual(["bot/a/two"]);
    expect(out.failed).toEqual([{ name: "bot/a/one", reason: "HTTP 500" }]);
    expect(out.stoppedAt).toBeNull();
  });

  // #4518: one GitHub error among 89 deleted none of them.
  it("goes on past a delete that fails in the middle, and lists it", async () => {
    const three = [...chosen, { name: "bot/a/three", sha: "3", rule: "idle 20d" }];
    const gh = github(
      { "bot/a/one": { sha: "1" }, "bot/a/two": { sha: "2" }, "bot/a/three": { sha: "3" } },
      { "bot/a/two": failure },
    );
    const out = await deleteBranches(three, gh);
    expect(gh.removed).toEqual(["bot/a/one", "bot/a/two", "bot/a/three"]);
    expect(out.deleted.map((row) => row.name)).toEqual(["bot/a/one", "bot/a/three"]);
    expect(out.failed).toEqual([{ name: "bot/a/two", reason: "HTTP 500" }]);
    expect(out.stoppedAt).toBeNull();
  });

  it("stops at a rate limit and says where", async () => {
    const gh = github(
      { "bot/a/one": { sha: "1" }, "bot/a/two": { sha: "2" } },
      { "bot/a/one": limited },
    );
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual(["bot/a/one"]);
    expect(out.deleted).toEqual([]);
    expect(out.stoppedAt).toBe("bot/a/one");
  });

  it("stops at a rate limit on the re-read", async () => {
    const gh = github({ "bot/a/one": limited, "bot/a/two": { sha: "2" } });
    const out = await deleteBranches(chosen, gh);
    expect(gh.removed).toEqual([]);
    expect(out.stoppedAt).toBe("bot/a/one");
  });
});

describe("refPath", () => {
  it("encodes each segment and keeps the slashes", () => {
    expect(refPath("bot/a/x#1%")).toBe("bot/a/x%231%25");
  });
});
