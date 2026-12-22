import { describe, expect, it } from "vitest";
import { budgetOutNotice } from "./budget-notice.mjs";

const RESET = Date.UTC(2026, 11, 25, 6, 30) / 1000;
const NOW = Date.UTC(2026, 11, 22, 12, 0);
const base = {
  utilization: 1,
  resetsAt: RESET,
  projectedAt: null,
  refused: false,
  now: NOW,
  told: null,
};

describe("budgetOutNotice (#5724)", () => {
  it("speaks once the 7-day budget is exhausted", () => {
    expect(budgetOutNotice(base)).toEqual({
      text: "7-day token budget exhausted; a reset is needed. Window resets 2026-12-25 06:30 UTC.",
      window: "2026-12-25 06:30 UTC",
    });
  });

  it("is silent for the window it already told, restart or not", () => {
    expect(budgetOutNotice({ ...base, told: "2026-12-25 06:30 UTC" })).toBeNull();
  });

  it("speaks again in the next window", () => {
    expect(budgetOutNotice({ ...base, told: "2026-12-18 06:30 UTC" })).not.toBeNull();
  });

  it("is silent under 100% with no refusal, and when the reading is missing", () => {
    expect(budgetOutNotice({ ...base, utilization: 0.4 })).toBeNull();
    expect(budgetOutNotice({ ...base, utilization: null })).toBeNull();
  });

  it("is silent when the window already reset below 100%", () => {
    expect(
      budgetOutNotice({ ...base, utilization: 0.02, told: "2026-12-18 06:30 UTC" }),
    ).toBeNull();
  });

  it("names the projected run-out on a refusal for the budget", () => {
    const projectedAt = Date.UTC(2026, 11, 24, 3, 15) / 1000;
    expect(budgetOutNotice({ ...base, utilization: 0.8, projectedAt, refused: true })?.text).toBe(
      "7-day token budget projected to run out at 03:15 UTC; a reset is needed. Window resets 2026-12-25 06:30 UTC.",
    );
  });

  it("keys on the UTC date when the reading has no reset", () => {
    const sent = budgetOutNotice({ ...base, resetsAt: null });
    expect(sent).toEqual({
      text: "7-day token budget exhausted; a reset is needed.",
      window: "2026-12-22",
    });
    expect(budgetOutNotice({ ...base, resetsAt: null, told: "2026-12-22" })).toBeNull();
  });
});
