import { describe, expect, it } from "vitest";
import {
  formatBranchProposal,
  parseBranchDecision,
  parseBranchNotice,
  parseBranchProposal,
  approvedBranches,
  deletionReport,
  settleAction,
} from "./hub-branch-proposal.mjs";

const ID = "a".repeat(32);
const proposal = {
  id: ID,
  by: "hub",
  at: 1,
  expiresAt: 2,
  branches: [{ name: "feat/old", sha: "abc", rule: "idle 9d" }],
};

const row = (/** @type {string} */ name) => ({
  name,
  sha: "abc",
  committedAt: 0,
  inMain: false,
  prs: /** @type {never[]} */ ([]),
});

describe("settling a branch proposal (#4507)", () => {
  it("acts only on a decision for this proposal", () => {
    expect(settleAction(proposal, { id: ID, decision: "approve" }, 0)).toBe("approve");
    expect(settleAction(proposal, { id: ID, decision: "reject" }, 0)).toBe("reject");
    expect(settleAction(proposal, { id: "b".repeat(32), decision: "approve" }, 0)).toBe("wait");
    expect(settleAction(proposal, null, 1)).toBe("wait");
  });

  it("lets an unanswered proposal lapse, and a late decision still count", () => {
    expect(settleAction(proposal, null, 3)).toBe("expire");
    expect(settleAction(proposal, { id: ID, decision: "reject" }, 3)).toBe("reject");
  });

  it("re-checks the keep rules on approval: a branch now held is kept, with why", () => {
    const wide = {
      ...proposal,
      branches: [
        { name: "feat/old", sha: "abc", rule: "idle" },
        { name: "feat/card-7", sha: "abc", rule: "idle" },
        { name: "feat/gone", sha: "abc", rule: "idle" },
      ],
    };
    const rows = [row("feat/old"), row("feat/card-7")];
    // A branch the re-check does not list is never deleted on a guess (#4518).
    const unlisted = { name: "feat/gone", reason: "not listed on re-check" };
    expect(approvedBranches(wide, rows, new Map())).toEqual({
      allowed: [wide.branches[0], wide.branches[1]],
      kept: [unlisted],
    });
    expect(approvedBranches(wide, rows, new Map([[7, "Blocked"]]))).toEqual({
      allowed: [wide.branches[0]],
      kept: [{ name: "feat/card-7", reason: "kept: card #7 is in Blocked" }, unlisted],
    });
  });
});

describe("branch proposal (#4507)", () => {
  it("parses what it wrote and nothing else", () => {
    expect(parseBranchProposal(proposal)).toEqual(proposal);
    expect(parseBranchProposal({ ...proposal, branches: [] })).toBeNull();
    expect(parseBranchProposal({ ...proposal, id: "x" })).toBeNull();
    expect(parseBranchProposal({ ...proposal, branches: [{ name: "a" }] })).toBeNull();
    expect(parseBranchProposal(null)).toBeNull();
  });

  it("parses a decision only with a 32-hex id and approve or reject", () => {
    expect(parseBranchDecision({ id: ID, decision: "approve" })).toEqual({
      id: ID,
      decision: "approve",
    });
    expect(parseBranchDecision({ id: ID, decision: "maybe" })).toBeNull();
    expect(parseBranchDecision({ id: "no", decision: "reject" })).toBeNull();
  });

  it("parses the two notices", () => {
    expect(parseBranchNotice({ branchProposal: ID })).toEqual({ branchProposal: ID });
    expect(parseBranchNotice({ branchProposal: ID, x: 1 })).toBeNull();
    expect(parseBranchNotice({ branchClosed: ID, outcome: "approved", note: "" })).toEqual({
      branchClosed: ID,
      outcome: "approved",
      note: "",
    });
    expect(parseBranchNotice({ branchClosed: ID, outcome: "interrupted", note: "3 of 9" })).toEqual(
      { branchClosed: ID, outcome: "interrupted", note: "3 of 9" },
    );
    expect(parseBranchNotice({ branchClosed: ID, outcome: "bad", note: "" })).toBeNull();
  });

  it("posts two buttons keyed by the id, and drops them once closed", () => {
    const open = formatBranchProposal(proposal);
    expect(open.text).toContain("feat/old (idle 9d)");
    expect(open.replyMarkup?.inline_keyboard.flat().map((b) => b.callback_data)).toEqual([
      `b:${ID}:approve`,
      `b:${ID}:reject`,
    ]);
    const closed = formatBranchProposal(proposal, { outcome: "rejected", note: "", at: 0 });
    expect(closed.replyMarkup).toBeUndefined();
    expect(closed.text).toContain("Rejected");
  });

  it("lists at most 25 branches and counts the rest", () => {
    const many = {
      ...proposal,
      branches: Array.from({ length: 30 }, (_, i) => ({
        name: `b${String(i)}`,
        sha: "s",
        rule: "r",
      })),
    };
    expect(formatBranchProposal(many).text).toContain("+5 more");
  });
});

describe("an approved deletion's end (#4518)", () => {
  it("says it is deleting, without buttons, the moment it is tapped", () => {
    const deleting = formatBranchProposal(proposal, "deleting");
    expect(deleting.replyMarkup).toBeUndefined();
    expect(deleting.text).toContain("⏳ Deleting 1 branch…");
  });

  it("closes with k of n and each failure with why", () => {
    const note = deletionReport(
      {
        deleted: 87,
        failed: [
          { name: "feat/a", reason: "HTTP 500" },
          { name: "feat/b", reason: "kept: open PR 12" },
        ],
        rateLimited: false,
      },
      89,
    );
    const closed = formatBranchProposal(proposal, { outcome: "approved", note, at: 0 });
    expect(closed.replyMarkup).toBeUndefined();
    expect(closed.text).toContain("✅ Deleted 87 of 89");
    expect(closed.text).toContain("• feat/a: HTTP 500");
    expect(closed.text).toContain("• feat/b: kept: open PR 12");
  });

  it("lists ten failures and counts the rest", () => {
    const failed = Array.from({ length: 13 }, (_, i) => ({ name: `f${String(i)}`, reason: "x" }));
    const note = deletionReport({ deleted: 0, failed, rateLimited: false }, 13);
    expect(note.split("\n")).toHaveLength(12);
    expect(note).toContain("• f9: x");
    expect(note).not.toContain("• f10: x");
    expect(note).toContain("and 3 more");
  });

  it("says a rate limit stopped it, and how far it got", () => {
    expect(deletionReport({ deleted: 40, failed: [], rateLimited: true }, 89)).toBe(
      "Stopped: GitHub rate limit, 40 of 89 done",
    );
  });

  it("says where a restart interrupted it", () => {
    const closed = formatBranchProposal(proposal, {
      outcome: "interrupted",
      note: "3 of 9",
      at: 0,
    });
    expect(closed.text).toContain("⚠️ Interrupted after 3 of 9");
  });
});
