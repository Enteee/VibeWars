import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { employeeStatus, PRESENCE_STALE_MS, readHired, readRoster } from "./presence.mjs";

describe("readRoster (#363)", () => {
  const now = 1_792_931_449_969;
  const roles = ["manager", "developer", "lead-dev"];
  /** @type {string} */
  let dir;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "presence-"));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  /**
   * @param {string} name
   * @param {string} text
   */
  const write = (name, text) => {
    fs.writeFileSync(path.join(dir, name), text);
  };

  it("reads an entry's heartbeat and state", () => {
    write("manager.json", JSON.stringify({ pid: 1, lastSeen: now - 1_000, state: "turn" }));
    write("developer.json", JSON.stringify({ lastSeen: now, state: "idle" }));
    expect(readRoster(dir, roles)).toEqual(
      new Map([
        ["manager", { lastSeen: now - 1_000, state: "turn" }],
        ["developer", { lastSeen: now, state: "idle" }],
      ]),
    );
  });

  it("drops an entry without a state, malformed JSON and roles it was not asked about", () => {
    write("manager.json", "{not json");
    write("lead-dev.json", JSON.stringify({ lastSeen: now }));
    write("developer.json", JSON.stringify({ lastSeen: now, state: "asleep" }));
    write("stranger.json", JSON.stringify({ lastSeen: now, state: "turn" }));
    expect(readRoster(dir, roles)).toEqual(new Map());
  });

  it("is empty when there is no roster directory yet", () => {
    expect(readRoster(path.join(dir, "missing"), roles)).toEqual(new Map());
  });
});

describe("employeeStatus (#4293)", () => {
  const now = 1_792_931_449_969;

  it("is working, with its age, in a turn with a fresh heartbeat", () => {
    expect(employeeStatus({ lastSeen: now - 12_000, state: "turn" }, now)).toEqual({
      kind: "working",
      ageMs: 12_000,
    });
  });

  it("is idle while an idle heartbeat is fresh", () => {
    expect(employeeStatus({ lastSeen: now - 14_000, state: "idle" }, now)).toEqual({
      kind: "idle",
    });
  });

  it("is down once the heartbeat is exactly PRESENCE_STALE_MS old, in either state", () => {
    const lastSeen = now - PRESENCE_STALE_MS;
    expect(employeeStatus({ lastSeen, state: "turn" }, now)).toEqual({
      kind: "down",
      since: lastSeen,
    });
    expect(employeeStatus({ lastSeen, state: "idle" }, now)).toEqual({
      kind: "down",
      since: lastSeen,
    });
  });

  it("is down, since never, with no entry", () => {
    expect(employeeStatus(undefined, now)).toEqual({ kind: "down", since: null });
  });
});

describe("readHired (#4293)", () => {
  /** @type {string} */
  let dir;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "hired-"));
  });
  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("reads who is hired, and is empty without the projection", () => {
    expect(readHired(dir)).toEqual(new Map());
    fs.writeFileSync(
      path.join(dir, "staff.json"),
      JSON.stringify({
        employees: [
          { employee: "developer@2", role: "developer" },
          { employee: 3, role: "developer" },
        ],
      }),
    );
    expect(readHired(dir)).toEqual(new Map([["developer@2", "developer"]]));
  });
});
