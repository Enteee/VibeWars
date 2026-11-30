import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import {
  MAX_TEST_LINES,
  MAX_TOTAL_LINES,
  printFailures,
  readZipEntry,
  traceSummary,
} from "./print-failures.mjs";

/** A one-entry zip, deflated, enough for the reader. */
/**
 * @param {string} name
 * @param {string} text
 */
function zipOf(name, text) {
  const data = deflateRawSync(Buffer.from(text));
  const n = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(data.length, 18);
  local.writeUInt16LE(n.length, 26);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0);
  cen.writeUInt16LE(8, 10);
  cen.writeUInt32LE(data.length, 20);
  cen.writeUInt16LE(n.length, 28);
  cen.writeUInt32LE(0, 42);
  const body = Buffer.concat([local, n, data]);
  const dir = Buffer.concat([cen, n]);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(body.length, 16);
  return Buffer.concat([body, dir, end]);
}

/** @param {number} i */
const before = (i) =>
  JSON.stringify({
    type: "before",
    callId: "c" + String(i),
    apiName: "locator.click",
    startTime: i,
    params: { selector: "#b" + String(i) },
  });

/**
 * @param {number} i
 * @param {number} end
 * @param {string} [error]
 */
const after = (i, end, error) =>
  JSON.stringify({
    type: "after",
    callId: "c" + String(i),
    endTime: end,
    ...(error === undefined ? {} : { error: { message: error } }),
  });

/**
 * @param {Buffer | undefined} trace
 * @param {string} [context]
 */
function fixture(trace, context = '- heading "Hi"') {
  const root = mkdtempSync(join(tmpdir(), "pf-"));
  const dir = join(root, "tutorial-flake");
  mkdirSync(dir);
  writeFileSync(join(dir, "error-context.md"), context);
  if (trace !== undefined) writeFileSync(join(dir, "trace.zip"), trace);
  return root;
}

describe("print-failures", () => {
  it("reads a deflated zip entry", () => {
    expect(readZipEntry(zipOf("0-trace.trace", "abc"), /(^|-)trace\.trace$/).toString()).toBe(
      "abc",
    );
  });

  it("keeps the last 30 actions", () => {
    const text = Array.from({ length: 40 }, (_, i) => before(i)).join("\n");
    const out = traceSummary(text);
    expect(out).toHaveLength(2 + 30);
    expect(out.at(-1)).toMatch(/^\+ +39 +- +locator\.click #b39/);
  });

  it("pairs before and after by callId: relative start and duration", () => {
    const text = [before(1000), after(1000, 1312), before(2000), after(2000, 2100)].join("\n");
    const out = traceSummary(text);
    expect(out[0]).toBe("trace span 1100 ms, 0 actions over 5 s");
    expect(out[2]).toBe("+     0    312  locator.click #b1000");
    expect(out[3]).toBe("+  1000    100  locator.click #b2000");
  });

  it("marks an action with no after as still running and keeps it when old", () => {
    const done = Array.from({ length: 40 }, (_, i) => [before(i + 10), after(i + 10, i + 11)]);
    const out = traceSummary([before(1), ...done.flat()].join("\n"));
    expect(out.join("\n")).toContain("locator.click #b1   (still running at end)");
    expect(out).toHaveLength(2 + 31);
  });

  it("prints the first line of an after error, cut to 200 chars", () => {
    const text = [before(1), after(1, 9000, "x".repeat(300) + "\nsecond")].join("\n");
    const out = traceSummary(text);
    expect(out[0]).toContain("1 actions over 5 s");
    expect(out[2]).toContain("  ERR " + "x".repeat(200));
    expect(out[2]).not.toContain("x".repeat(201));
    expect(out[2]).not.toContain("second");
  });

  it("keeps an old errored action, at most ten of them", () => {
    const errored = Array.from({ length: 12 }, (_, i) => [before(i), after(i, i + 1, "boom")]);
    const rest = Array.from({ length: 40 }, (_, i) => [before(i + 100), after(i + 100, i + 101)]);
    const out = traceSummary([...errored.flat(), ...rest.flat()].join("\n"));
    expect(out.filter((l) => l.includes("ERR boom"))).toHaveLength(10);
    expect(out).toHaveLength(2 + 40);
  });

  it("ignores garbage lines, events without callId and an unpaired after", () => {
    const text = [
      'not json "before"',
      JSON.stringify({ type: "before", startTime: 1, apiName: "x" }),
      after(5, 6),
      before(7),
    ].join("\n");
    const out = traceSummary(text);
    expect(out).toHaveLength(3);
    expect(out[2]).toContain("locator.click #b7");
  });

  it("prints the context and the trace in a group", () => {
    const out = printFailures(fixture(zipOf("trace.trace", before(1)))).join("\n");
    expect(out).toContain("::group::tutorial-flake");
    expect(out).toContain('- heading "Hi"');
    expect(out).toContain("locator.click #b1");
    expect(out).toContain("::endgroup::");
  });

  it("says so for a broken trace and keeps going", () => {
    expect(printFailures(fixture(Buffer.from("junk"))).join("\n")).toContain("trace unreadable");
  });

  it("prints one line where there is nothing", () => {
    expect(printFailures(join(tmpdir(), "pf-missing"))).toHaveLength(1);
  });

  it("caps a test and the whole output", () => {
    const long = Array.from({ length: 900 }, (_, i) => "l" + String(i)).join("\n");
    const one = printFailures(fixture(undefined, long));
    expect(one.length).toBeLessThanOrEqual(MAX_TEST_LINES + 5);
    const root = fixture(undefined, "x");
    for (let i = 0; i < 20; i++) {
      mkdirSync(join(root, "t" + String(i)));
      writeFileSync(join(root, "t" + String(i), "error-context.md"), long);
    }
    const all = printFailures(root);
    expect(all.length).toBeLessThanOrEqual(MAX_TOTAL_LINES + 1);
    expect(all.at(-1)).toMatch(/more failed tests not shown/);
    expect(all.filter((l) => l.startsWith("::group::"))).toHaveLength(
      all.filter((l) => l === "::endgroup::").length,
    );
  });
});

describe("print-failures hardening", () => {
  it("wraps page text in stop-commands, with the group outside", () => {
    const out = printFailures(fixture(undefined, "::error::boom"));
    const stop = out.findIndex((l) => l.startsWith("::stop-commands::"));
    const token = out[stop]?.slice("::stop-commands::".length);
    expect(out[0]).toMatch(/^::group::/);
    expect(stop).toBeGreaterThan(0);
    expect(out.indexOf("::error::boom")).toBeGreaterThan(stop);
    expect(out.indexOf("::" + String(token) + "::")).toBeGreaterThan(out.indexOf("::error::boom"));
    expect(out.at(-1)).toBe("::endgroup::");
  });
});
