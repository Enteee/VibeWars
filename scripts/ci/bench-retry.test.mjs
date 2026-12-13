import { describe, expect, it } from "vitest";

import { benchWithRetry, FULL_ATTEMPT_MS, JOB_MS, MARGIN_MS, SETUP_MS } from "./bench-retry.mjs";

/**
 * A fake bench: each attempt takes `durations[i]` ms and exits `codes[i]`.
 *
 * @param {number[]} codes
 * @param {number[]} durations
 */
function fake(codes, durations) {
  let clock = 0;
  /** @type {Record<string, string>[]} */
  const envs = [];
  /** @type {string[]} */
  const lines = [];
  /** @param {Record<string, string>} env */
  const run = (env) => {
    const i = envs.length;
    envs.push(env);
    clock += durations[i] ?? 0;
    return Promise.resolve(codes[i] ?? 0);
  };
  /** @param {string} line */
  const log = (line) => {
    lines.push(line);
  };
  return { envs, lines, io: { run, now: () => clock, log } };
}

const MIN = 60_000;

describe("benchWithRetry", () => {
  it("passes without a retry", async () => {
    const f = fake([0], [14 * MIN]);
    expect(await benchWithRetry(f.io)).toBe(0);
    expect(f.envs).toHaveLength(1);
  });

  it("never retries a breach or a crash", async () => {
    const f = fake([1], [14 * MIN]);
    expect(await benchWithRetry(f.io)).toBe(1);
    expect(f.envs).toHaveLength(1);
  });

  it("retries noise once, and the second code is the result", async () => {
    const f = fake([75, 0], [14 * MIN, 14 * MIN]);
    expect(await benchWithRetry(f.io)).toBe(0);
    expect(f.envs).toHaveLength(2);
    expect(f.envs[0]).toEqual({});
    expect(f.envs[1].BENCH_DEADLINE_MS).toBe(String(JOB_MS - SETUP_MS - MARGIN_MS - 14 * MIN));
    expect(f.lines.some((l) => l.startsWith("::warning::"))).toBe(true);
  });

  it("counts a breach on the second attempt", async () => {
    const f = fake([75, 1], [14 * MIN, 14 * MIN]);
    expect(await benchWithRetry(f.io)).toBe(1);
  });

  it("is red when both attempts are noisy", async () => {
    const f = fake([75, 75, 0], [14 * MIN, 14 * MIN, 0]);
    expect(await benchWithRetry(f.io)).toBe(75);
    expect(f.envs).toHaveLength(2);
  });

  it("does not retry without time for a full attempt", async () => {
    const slow = JOB_MS - SETUP_MS - MARGIN_MS - FULL_ATTEMPT_MS + 1;
    const f = fake([75, 0], [slow, 0]);
    expect(await benchWithRetry(f.io)).toBe(75);
    expect(f.envs).toHaveLength(1);
    expect(f.lines.join("\n")).toContain("no time left to retry: rerun the failed job");
  });

  it("retries when the time is exactly enough", async () => {
    const f = fake([75, 0], [JOB_MS - SETUP_MS - MARGIN_MS - FULL_ATTEMPT_MS, 0]);
    expect(await benchWithRetry(f.io)).toBe(0);
    expect(f.envs).toHaveLength(2);
  });
});
