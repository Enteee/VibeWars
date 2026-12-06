import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { mcpLines, renderTable } from "./doctor.mjs";

const SECRET = "value-that-must-never-be-printed";

describe("renderTable", () => {
  it("shows what is not set up and whose each credential is", () => {
    const out = renderTable([
      {
        name: "claude",
        identity: { state: "not set up", who: null, expiry: null, scopes: null },
        stored: "/c/claude",
        operators: null,
      },
      {
        name: "github api",
        identity: { state: "ok", who: "bot", expiry: null, scopes: "repo" },
        stored: "/c/gh",
        operators: true,
      },
      {
        name: "telegram",
        identity: { state: "ok", who: "@vw", expiry: null, scopes: null },
        stored: "/c/t",
        operators: null,
        applicable: false,
      },
      {
        name: "telegram group",
        identity: { state: "error", who: null, expiry: null, scopes: null, note: "not a forum" },
        stored: "/c/g",
        operators: null,
        applicable: false,
      },
    ]);
    const lines = out.split("\n");
    expect(lines[0]).toMatch(/^credential\s+identity\s+expiry\s+scopes\s+stored\s+operator's$/);
    expect(lines[1]).toMatch(/claude\s+not set up\s.*\s-$/);
    expect(lines[2]).toMatch(/github api\s+bot\s.*YES$/);
    expect(lines[3]).toMatch(/telegram\s+@vw\s.*no$/);
    expect(lines[4]).toMatch(/telegram group\s+error: not a forum\s/);
  });

  it("says why a credential is not wanted, but shows one that is there (#2765)", () => {
    const runners = (/** @type {import("./creds.mjs").Identity} */ identity) =>
      renderTable([
        { name: "github runners", identity, stored: "/c/r", operators: null, off: "runners off" },
      ]).split("\n")[1];
    expect(runners({ state: "not set up", who: null, expiry: null, scopes: null })).toMatch(
      /github runners\s+runners off\s/,
    );
    expect(runners({ state: "ok", who: "co", expiry: null, scopes: null })).toMatch(
      /github runners\s+co\s/,
    );
  });

  it("says can't tell when an identity is unknown", () => {
    const out = renderTable([
      {
        name: "claude",
        identity: { state: "ok", who: "x", expiry: null, scopes: null },
        stored: "/c",
        operators: null,
      },
    ]);
    expect(out).toContain("can't tell");
  });

  it("prints an error's short note and nothing else of it", () => {
    const out = renderTable([
      {
        name: "claude",
        identity: { state: "error", who: null, expiry: null, scopes: null, note: "unreadable" },
        stored: "/c",
        operators: null,
      },
    ]);
    expect(out).toContain("error: unreadable");
    expect(out).not.toContain(SECRET);
  });
});

describe("mcpLines", () => {
  it("says whether each server's key is there, never the key", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "doctor-mcp-"));
    try {
      expect(mcpLines(root)).toEqual(["pixellab key: missing"]);
      fs.mkdirSync(path.join(root, "mcp"));
      fs.writeFileSync(path.join(root, "mcp", "pixellab.key"), "SECRET-VALUE\n");
      expect(mcpLines(root)).toEqual(["pixellab key: present"]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
