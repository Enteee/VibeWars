/** The init's MCP key step (#4865). */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { hasKey, keyFile, setUpMcpKeys, verifyKey } from "./mcp-keys.mjs";

/** @type {string[]} */
const dirs = [];
afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/** @returns {string} */
function home() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mcp-keys-"));
  dirs.push(dir);
  return dir;
}

/**
 * @param {string[]} answers
 * @param {Array<"ok" | "rejected" | "unverified">} [verdicts]
 */
function run(answers, verdicts = []) {
  const credentials = home();
  /** @type {string[]} */
  const asked = [];
  /** @type {string[]} */
  const said = [];
  return {
    credentials,
    asked,
    said,
    /** @param {string | null} [replace] */
    go: (replace = null) =>
      setUpMcpKeys({
        credentials,
        replace,
        ask: (question) => {
          asked.push(question);
          return Promise.resolve(answers.shift() ?? "");
        },
        verify: () => Promise.resolve(verdicts.shift() ?? "ok"),
        say: (line) => said.push(line),
      }),
  };
}

describe("setUpMcpKeys", () => {
  it("stores a key 0600 in mcp/ (0700), and returns the server", async () => {
    const r = run(["  the-key \n"]);
    expect(await r.go()).toEqual(["pixellab"]);
    const file = keyFile(r.credentials, "pixellab");
    expect(fs.readFileSync(file, "utf8")).toBe("the-key\n");
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(fs.statSync(path.dirname(file)).mode & 0o777).toBe(0o700);
    expect(r.said.join("\n")).not.toContain("the-key");
  });

  it("skips on an empty answer: not set up, and says what that costs", async () => {
    const r = run([""]);
    expect(await r.go()).toEqual([]);
    expect(hasKey(r.credentials, "pixellab")).toBe(false);
    expect(r.said.join("\n")).toContain("asset-designer has no pixellab tools");
  });

  it("does not ask again for a key that is present", async () => {
    const r = run(["first"]);
    await r.go();
    r.asked.length = 0;
    expect(await r.go()).toEqual(["pixellab"]);
    expect(r.asked).toEqual([]);
  });

  it("asks again after a 401 or 403", async () => {
    const r = run(["bad", "good"], ["rejected", "ok"]);
    expect(await r.go()).toEqual(["pixellab"]);
    expect(r.asked).toHaveLength(2);
    expect(fs.readFileSync(keyFile(r.credentials, "pixellab"), "utf8")).toBe("good\n");
  });

  it("stores a key it could not verify, and says so", async () => {
    const r = run(["k"], ["unverified"]);
    expect(await r.go()).toEqual(["pixellab"]);
    expect(r.said.join("\n")).toContain("(unverified)");
  });

  it("--mcp-key replaces a present key, and an empty answer then keeps it", async () => {
    const r = run(["old", "new"]);
    await r.go();
    await r.go("pixellab");
    expect(fs.readFileSync(keyFile(r.credentials, "pixellab"), "utf8")).toBe("new\n");
    const kept = run(["old", ""]);
    await kept.go();
    expect(await kept.go("pixellab")).toEqual(["pixellab"]);
    expect(fs.readFileSync(keyFile(kept.credentials, "pixellab"), "utf8")).toBe("old\n");
  });
});

describe("verifyKey", () => {
  it("rejects on 401 and 403, takes any other answer, and is unverified without one", async () => {
    /** @param {number} status */
    const answer = (status) => () => Promise.resolve(new Response(null, { status }));
    expect(await verifyKey("https://x.example/mcp", "k", answer(401))).toBe("rejected");
    expect(await verifyKey("https://x.example/mcp", "k", answer(403))).toBe("rejected");
    expect(await verifyKey("https://x.example/mcp", "k", answer(200))).toBe("ok");
    expect(
      await verifyKey("https://x.example/mcp", "k", () => Promise.reject(new Error("down"))),
    ).toBe("unverified");
  });
});
