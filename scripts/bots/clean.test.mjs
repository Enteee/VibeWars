import { describe, expect, it } from "vitest";

import { cleanPlan, targetKind } from "./clean.mjs";

const DAY = 24 * 3_600_000;
const NOW = 10 * DAY;

/** @param {Partial<import("./clean.mjs").WorktreeFacts>} over */
const wt = (over = {}) => ({
  id: "x",
  bytes: 100,
  dirty: false,
  unpushed: [],
  candidates: [],
  ...over,
});

/** @param {Partial<import("./clean.mjs").Facts>} over */
const facts = (over = {}) => ({
  now: NOW,
  staff: [],
  panes: [],
  between: [],
  worktrees: [],
  looseBytes: 0,
  ...over,
});

describe("targetKind", () => {
  it("names output directories, but not inside node_modules", () => {
    expect(targetKind("dist")).toBe("output");
    expect(targetKind("apps/web/test-results")).toBe("output");
    expect(targetKind("out/promo")).toBe("output");
    expect(targetKind("node_modules/foo/dist")).toBeNull();
    expect(targetKind("src")).toBeNull();
  });

  it("names scratch only at the top level", () => {
    expect(targetKind(".scratch-a")).toBe("scratch");
    expect(targetKind(".shots2")).toBe("scratch");
    expect(targetKind("a/.scratch-a")).toBeNull();
  });
});

describe("cleanPlan: worktrees", () => {
  it("removes a clean worktree of nobody", () => {
    const plan = cleanPlan(facts({ worktrees: [wt()] }));
    expect(plan.remove).toEqual([
      { path: ".bots/wt/x", bytes: 100, why: "employee no longer exists" },
    ]);
  });

  it("keeps a dirty one, and one with an unpushed branch, saying why", () => {
    const plan = cleanPlan(
      facts({
        worktrees: [wt({ id: "a", dirty: true }), wt({ id: "b", unpushed: ["bot/b/foo"] })],
      }),
    );
    expect(plan.remove).toEqual([]);
    expect(plan.keep.map((k) => k.why)).toEqual(["uncommitted changes", "unpushed bot/b/foo"]);
  });

  it("keeps a hired employee's, and one with a pane", () => {
    const plan = cleanPlan(
      facts({ staff: ["x"], worktrees: [wt(), wt({ id: "y" })], panes: ["y"] }),
    );
    expect(plan.remove).toEqual([]);
  });
});

describe("cleanPlan: output", () => {
  const out = { path: "dist", bytes: 5, newestMs: NOW, tracked: false };

  it("removes output while the employee is between turns", () => {
    const plan = cleanPlan(
      facts({ staff: ["x"], panes: ["x"], between: ["x"], worktrees: [wt({ candidates: [out] })] }),
    );
    expect(plan.remove.map((r) => r.path)).toEqual([".bots/wt/x/dist"]);
  });

  it("never touches a worktree mid-turn", () => {
    const plan = cleanPlan(
      facts({ staff: ["x"], panes: ["x"], worktrees: [wt({ candidates: [out] })] }),
    );
    expect(plan.remove).toEqual([]);
    expect(plan.keep[0]?.why).toBe("its employee is mid-turn");
  });

  it("never removes a path git tracks", () => {
    const plan = cleanPlan(
      facts({ staff: ["x"], worktrees: [wt({ candidates: [{ ...out, tracked: true }] })] }),
    );
    expect(plan.remove).toEqual([]);
  });

  it("removes scratch only once it is 3 days old", () => {
    const scratch = (/** @type {number} */ days) => ({
      path: ".shots",
      bytes: 1,
      newestMs: NOW - days * DAY,
      tracked: false,
    });
    const run = (/** @type {number} */ days) =>
      cleanPlan(facts({ staff: ["x"], worktrees: [wt({ candidates: [scratch(days)] })] }));
    expect(run(2).remove).toEqual([]);
    expect(run(4).remove).toHaveLength(1);
  });
});

describe("cleanPlan: repack", () => {
  it("repacks above 1 GiB of loose objects only", () => {
    expect(cleanPlan(facts({ looseBytes: 2 * 1024 ** 3 })).repack).toBe(true);
    expect(cleanPlan(facts({ looseBytes: 1024 ** 3 })).repack).toBe(false);
  });
});
