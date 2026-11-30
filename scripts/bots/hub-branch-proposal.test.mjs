import { describe, expect, it } from "vitest";
import {
  formatBranchProposal,
  parseBranchDecision,
  parseBranchNotice,
  parseBranchProposal,
} from "./hub-branch-proposal.mjs";

const ID = "a".repeat(32);
const proposal = {
  id: ID,
  by: "hub",
  at: 1,
  expiresAt: 2,
  branches: [{ name: "feat/old", sha: "abc", rule: "idle 9d" }],
};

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
