/**
 * A proposal to delete branches, which the operator confirms in Telegram
 * (#4507). Pure: hubd holds `branch-proposal.json`, the sidecar posts it with
 * Approve and Reject buttons and writes the tap to `link/branch-decision.json`,
 * hubd reads that, and only then deletes. Keyed by kind (`b`) so another
 * kind of proposal can sit beside it without sharing a file.
 */

import { keepReason } from "./hub-branches.mjs";

/** A proposal nobody answers lapses after this long. */
export const BRANCH_PROPOSAL_MS = 24 * 60 * 60_000;

/** At most this many branches are listed in the message. */
const LISTED = 25;

/**
 * @typedef {object} BranchProposal
 * @property {string} id 32 hex
 * @property {string} by `hub` for the sweep, else the employee who asked
 * @property {number} at ms since the epoch
 * @property {number} expiresAt ms since the epoch
 * @property {{ name: string, sha: string, rule: string }[]} branches each with the tip the rules saw
 */

/**
 * @param {unknown} value
 * @returns {value is string}
 */
export function isBranchProposalId(value) {
  return typeof value === "string" && /^[0-9a-f]{32}$/.test(value);
}

/**
 * `branch-proposal.json`, or `null` if it is not one.
 *
 * @param {unknown} value
 * @returns {BranchProposal | null}
 */
export function parseBranchProposal(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { id, by, at, expiresAt, branches } = /** @type {Record<string, unknown>} */ (value);
  if (
    !isBranchProposalId(id) ||
    typeof by !== "string" ||
    typeof at !== "number" ||
    typeof expiresAt !== "number" ||
    !Array.isArray(branches) ||
    branches.length === 0
  ) {
    return null;
  }
  /** @type {BranchProposal["branches"]} */
  const parsed = [];
  for (const entry of /** @type {unknown[]} */ (branches)) {
    const { name, sha, rule } = /** @type {Record<string, unknown>} */ (entry ?? {});
    if (typeof name !== "string" || typeof sha !== "string" || typeof rule !== "string") {
      return null;
    }
    parsed.push({ name, sha, rule });
  }
  return { id, by, at, expiresAt, branches: parsed };
}

/**
 * `link/branch-decision.json`, or `null` if it is not one.
 *
 * @param {unknown} value
 * @returns {{ id: string, decision: "approve" | "reject" } | null}
 */
export function parseBranchDecision(value) {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const { id, decision } = /** @type {Record<string, unknown>} */ (value);
  return isBranchProposalId(id) && (decision === "approve" || decision === "reject")
    ? { id, decision }
    : null;
}

/**
 * The proposal's branches the keep rules still allow to go, on a fresh read,
 * and those a rule now keeps, with why (#4518): one kept name does not refuse
 * the rest. A branch the fresh read does not list is not deleted on a
 * guess: it is reported, not listed on re-check.
 *
 * @param {BranchProposal} proposal
 * @param {readonly import("./hub-branches.mjs").BranchRow[]} rows
 * @param {import("./hub-branches.mjs").ActiveCards} active
 * @returns {{ allowed: BranchProposal["branches"], kept: { name: string, reason: string }[] }}
 */
export function approvedBranches(proposal, rows, active) {
  const byName = new Map(rows.map((row) => [row.name, row]));
  /** @type {BranchProposal["branches"]} */
  const allowed = [];
  /** @type {{ name: string, reason: string }[]} */
  const kept = [];
  for (const entry of proposal.branches) {
    const row = byName.get(entry.name);
    if (row === undefined) {
      kept.push({ name: entry.name, reason: "not listed on re-check" });
      continue;
    }
    const reason = keepReason(row, active);
    if (reason === null) {
      allowed.push(entry);
    } else {
      kept.push({ name: entry.name, reason: `kept: ${reason}` });
    }
  }
  return { allowed, kept };
}

/** At most this many failed branches are listed in the closed message. */
const FAILED_LISTED = 10;

/**
 * How an approved deletion ended (#4518), for the proposal's message and the
 * employee who proposed it: how many of the proposal's went, and each that
 * did not, with why.
 *
 * @param {{ deleted: number, failed: readonly { name: string, reason: string }[], rateLimited: boolean }} done
 * @param {number} total the proposal's branches
 * @returns {string}
 */
export function deletionReport({ deleted, failed, rateLimited }, total) {
  const counted = `${String(deleted)} of ${String(total)}`;
  const head = rateLimited ? `Stopped: GitHub rate limit, ${counted} done` : `Deleted ${counted}`;
  const listed = failed.slice(0, FAILED_LISTED).map(({ name, reason }) => `• ${name}: ${reason}`);
  const more = failed.length - listed.length;
  return [head, ...listed, ...(more > 0 ? [`and ${String(more)} more`] : [])].join("\n");
}

/**
 * What to do with the open proposal, given the operator's decision file.
 * A decision for another proposal is ignored.
 *
 * @param {BranchProposal} proposal
 * @param {{ id: string, decision: "approve" | "reject" } | null} decision
 * @param {number} now ms since the epoch
 * @returns {"approve" | "reject" | "expire" | "wait"}
 */
export function settleAction(proposal, decision, now) {
  if (decision?.id === proposal.id) {
    return decision.decision;
  }
  return now > proposal.expiresAt ? "expire" : "wait";
}

/**
 * @typedef {{ outcome: "approved" | "rejected" | "expired" | "void" | "interrupted", note: string, at: number }} BranchClosed
 */

/**
 * What an approved proposal says while hubd deletes it (#4518).
 *
 * @param {BranchProposal} proposal
 * @returns {string}
 */
export function deletingLine(proposal) {
  const n = proposal.branches.length;
  return `Deleting ${String(n)} branch${n === 1 ? "" : "es"}…`;
}

/**
 * The proposal as posted in the Operator topic, or edited once tapped or
 * closed, which takes its buttons away: `"deleting"` while an approved run
 * goes (#4518), then how it closed. Plain text, no entities: branch names are
 * not ours.
 *
 * @param {BranchProposal} proposal
 * @param {BranchClosed | "deleting" | null} [closed]
 * @returns {{ text: string, entities: never[], replyMarkup?: { inline_keyboard: { text: string, callback_data: string }[][] } }}
 */
export function formatBranchProposal(proposal, closed = null) {
  const listed = proposal.branches.slice(0, LISTED).map(({ name, rule }) => `• ${name} (${rule})`);
  const more = proposal.branches.length - listed.length;
  const head = `🗑 ${proposal.by} proposes deleting ${String(proposal.branches.length)} branch${proposal.branches.length === 1 ? "" : "es"}`;
  const body = [head, ...listed, ...(more > 0 ? [`+${String(more)} more`] : [])];
  if (closed !== null) {
    const footer =
      closed === "deleting"
        ? `⏳ ${deletingLine(proposal)}`
        : closed.outcome === "approved"
          ? `✅ ${closed.note}`
          : closed.outcome === "rejected"
            ? "❌ Rejected"
            : closed.outcome === "expired"
              ? "⌛ Lapsed unanswered"
              : closed.outcome === "interrupted"
                ? `⚠️ Interrupted after ${closed.note}`
                : `⚠️ No longer applies: ${closed.note}`;
    return { text: [...body, footer].join("\n"), entities: [] };
  }
  return {
    text: body.join("\n"),
    entities: [],
    replyMarkup: {
      inline_keyboard: [
        [{ text: "Delete them", callback_data: `b:${proposal.id}:approve` }],
        [{ text: "Keep them", callback_data: `b:${proposal.id}:reject` }],
      ],
    },
  };
}

/**
 * A system outbox entry about a branch proposal, or `null` if it is not one:
 * `{ branchProposal }` to post it, `{ branchClosed, outcome, note }` to edit it.
 *
 * @param {unknown} raw
 * @returns {{ branchProposal: string }
 *   | { branchClosed: string, outcome: BranchClosed["outcome"], note: string }
 *   | null}
 */
export function parseBranchNotice(raw) {
  const entry =
    typeof raw === "object" && raw !== null ? /** @type {Record<string, unknown>} */ (raw) : {};
  if ("branchProposal" in entry) {
    return Object.keys(entry).length === 1 && isBranchProposalId(entry.branchProposal)
      ? { branchProposal: entry.branchProposal }
      : null;
  }
  const { branchClosed, outcome, note } = entry;
  return isBranchProposalId(branchClosed) &&
    (outcome === "approved" ||
      outcome === "rejected" ||
      outcome === "expired" ||
      outcome === "void" ||
      outcome === "interrupted") &&
    typeof note === "string"
    ? { branchClosed, outcome, note }
    : null;
}
