/**
 * What each hired employee is doing, as the roster says (#363, #4293). Hired
 * is `staff.json`'s say; this file says only whether a hired employee is
 * working, idle or down. Each agent's `link presence` sidecar heartbeats
 * `<bus>/roster/<employee>.json` with `state: "turn"` while a turn runs, and
 * `agent-loop idle` heartbeats it with `"idle"` while the agent sleeps
 * between turns. The entry is removed only when the loop ends for good; an
 * agent killed hard leaves it behind, going stale. This is the one rule for
 * reading it, shared by `link`, `tg roster` and the dashboard. No side
 * effects at import: the dashboard reads it.
 */

import fs from "node:fs";
import path from "node:path";

import { obj } from "./protocol.mjs";

/** A roster entry older than this belongs to an agent that is gone. */
export const PRESENCE_STALE_MS = 60_000;

/**
 * @typedef {object} RosterEntry
 * @property {number} lastSeen epoch ms of the last heartbeat
 * @property {"turn" | "idle"} state in a turn, or asleep between turns
 */

/**
 * @typedef {{ kind: "working", ageMs: number }
 *   | { kind: "idle" }
 *   | { kind: "down", since: number | null }} EmployeeStatus
 */

/**
 * Each named roster entry, read from `<rosterDir>/<employee>.json` (#62).
 *
 * @param {string} rosterDir
 * @param {readonly string[]} employees
 * @returns {Map<string, RosterEntry>} employees with no, unreadable or malformed entry (no `state`) are absent
 */
export function readRoster(rosterDir, employees) {
  /** @type {Map<string, RosterEntry>} */
  const entries = new Map();
  for (const employee of employees) {
    /** @type {unknown} */
    let entry;
    try {
      entry = JSON.parse(fs.readFileSync(path.join(rosterDir, `${employee}.json`), "utf8"));
    } catch {
      continue;
    }
    const { lastSeen, state } = obj(entry);
    if (typeof lastSeen === "number" && (state === "turn" || state === "idle")) {
      entries.set(employee, { lastSeen, state });
    }
  }
  return entries;
}

/**
 * What a hired employee is doing. A missing or stale entry is down.
 *
 * @param {RosterEntry | undefined} entry
 * @param {number} now epoch milliseconds
 * @returns {EmployeeStatus} `since` is the last heartbeat, null when there never was one
 */
export function employeeStatus(entry, now) {
  if (entry === undefined) {
    return { kind: "down", since: null };
  }
  if (now - entry.lastSeen >= PRESENCE_STALE_MS) {
    return { kind: "down", since: entry.lastSeen };
  }
  return entry.state === "idle"
    ? { kind: "idle" }
    : { kind: "working", ageMs: now - entry.lastSeen };
}

/**
 * Who is hired, from the projection of `staff.json` that `writeStaff` keeps
 * at `<bus>/staff.json` for readers in the jail (#4293).
 *
 * @param {string} bus
 * @returns {Map<string, string> | null} employee id to role; null without a readable projection
 */
export function readHired(bus) {
  try {
    /** @type {Map<string, string>} */
    const hired = new Map();
    const { employees } = obj(JSON.parse(fs.readFileSync(path.join(bus, "staff.json"), "utf8")));
    for (const item of Array.isArray(employees) ? employees : []) {
      const { employee, role } = obj(item);
      if (typeof employee === "string" && typeof role === "string") {
        hired.set(employee, role);
      }
    }
    return hired;
  } catch {
    // No projection: this reader cannot tell who is hired.
    return null;
  }
}
