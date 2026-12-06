/** The key step of claude-llc-init (#4865). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { setUpMcpKeys } from "./mcp-key.mjs";

/** @type {string[]} */
const dirs = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

function home() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-key-test-"));
  dirs.push(dir);
  return dir;
}

/**
 * @param {string[]} answers
 * @param {Array<"ok" | "rejected" | "unverified">} verdicts
 */
function deps(answers, verdicts = []) {
  /** @type {string[]} */
  const asked = [];
  /** @type {string[]} */
  const said = [];
  return {
    asked,
    said,
    ask: (/** @type {string} */ question) => {
      asked.push(question);
      return Promise.resolve(answers.shift() ?? "");
    },
    verify: () => Promise.resolve(verdicts.shift() ?? "ok"),
    say: (/** @type {string} */ line) => {
      said.push(line);
    },
  };
}

describe("setUpMcpKeys", () => {
  it("stores a verified key at 0600 in a 0700 directory, and names the server", async () => {
    const credentials = home();
    const d = deps(["  secret-key  "]);

    const set = await setUpMcpKeys({ credentials, rotate: [], ...d });

    const file = path.join(credentials, "mcp", "pixellab.key");
    expect(set).toEqual(["pixellab"]);
    expect(fs.readFileSync(file, "utf8")).toBe("secret-key\n");
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(fs.statSync(path.dirname(file)).mode & 0o777).toBe(0o700);
    expect(d.said.join("\n")).not.toContain("secret-key");
  });

  it("does not ask when the key is there", async () => {
    const credentials = home();
    fs.mkdirSync(path.join(credentials, "mcp"));
    fs.writeFileSync(path.join(credentials, "mcp", "pixellab.key"), "old\n");
    const d = deps([]);

    expect(await setUpMcpKeys({ credentials, rotate: [], ...d })).toEqual(["pixellab"]);
    expect(d.asked).toEqual([]);
    expect(d.said).toEqual(["  pixellab key: present"]);
  });

  it("skips on an empty answer and leaves the server off", async () => {
    const credentials = home();

    expect(await setUpMcpKeys({ credentials, rotate: [], ...deps([""]) })).toEqual([]);
    expect(fs.existsSync(path.join(credentials, "mcp", "pixellab.key"))).toBe(false);
  });

  it("asks again after a 401 or 403", async () => {
    const credentials = home();
    const d = deps(["bad", "good"], ["rejected", "ok"]);

    await setUpMcpKeys({ credentials, rotate: [], ...d });

    expect(d.asked).toHaveLength(2);
    expect(fs.readFileSync(path.join(credentials, "mcp", "pixellab.key"), "utf8")).toBe("good\n");
  });

  it("stores a key it could not verify, and says so", async () => {
    const credentials = home();
    const d = deps(["k"], ["unverified"]);

    expect(await setUpMcpKeys({ credentials, rotate: [], ...d })).toEqual(["pixellab"]);
    expect(d.said.join("\n")).toContain("unverified");
  });

  it("replaces a key it is told to rotate", async () => {
    const credentials = home();
    fs.mkdirSync(path.join(credentials, "mcp"));
    fs.writeFileSync(path.join(credentials, "mcp", "pixellab.key"), "old\n");

    await setUpMcpKeys({ credentials, rotate: ["pixellab"], ...deps(["new"]) });

    expect(fs.readFileSync(path.join(credentials, "mcp", "pixellab.key"), "utf8")).toBe("new\n");
  });
});
