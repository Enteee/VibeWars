import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import { describe, expect, it } from "vitest";

import { CAPTURE_AT_MS, determinismScript, mulberry32, seedOf } from "./determinism.mjs";

/** @typedef {{ Math: { random(): number }, crypto: { getRandomValues(a: Uint8Array): Uint8Array, randomUUID(): string }, performance: { now?: () => number }, Date: { now?: () => number }, __captureNow?: () => number }} Page */

/**
 * Runs the init script in a fake page and hands back the globals it set up.
 *
 * @param {string} seed
 * @param {{ stepped: boolean }} options
 */
function page(seed, options) {
  const sandbox = {
    Math: { random: () => 0, imul: Math.imul, floor: Math.floor },
    crypto: {},
    performance: {},
    Date: {},
  };
  Object.assign(sandbox, { globalThis: sandbox });
  vm.runInNewContext(determinismScript(seed, options), sandbox);
  return /** @type {Page} */ (sandbox);
}

describe("the seeded generator", () => {
  it("gives the same sequence for the same seed", () => {
    const a = mulberry32(seedOf("fight:0"));
    const b = mulberry32(seedOf("fight:0"));
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("gives another sequence for another seed, in [0, 1)", () => {
    const a = mulberry32(seedOf("fight:0"));
    const b = mulberry32(seedOf("fight:1"));
    const first = a();
    expect(first).not.toBe(b());
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThan(1);
  });
});

describe("the init script", () => {
  it("makes Math.random, getRandomValues and randomUUID one seeded sequence", () => {
    const one = page("act-cast:0", { stepped: true });
    const two = page("act-cast:0", { stepped: true });
    const bytes = (/** @type {Page} */ p) =>
      Array.from(p.crypto.getRandomValues(new Uint8Array(8)));
    expect([one.Math.random(), bytes(one), one.crypto.randomUUID()]).toEqual([
      two.Math.random(),
      bytes(two),
      two.crypto.randomUUID(),
    ]);
    const other = page("act-cast:1", { stepped: true });
    expect(other.Math.random()).not.toBe(page("act-cast:0", { stepped: true }).Math.random());
  });

  it("makes randomUUID a version 4 UUID", () => {
    const { crypto } = page("fight:0", { stepped: false });
    expect(crypto.randomUUID()).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it("reads the capture clock in a stepped scene, the fixed start before it exists", () => {
    const p = page("fight:0", { stepped: true });
    expect(p.Date.now()).toBe(CAPTURE_AT_MS);
    expect(p.performance.now()).toBe(CAPTURE_AT_MS);
    p.__captureNow = () => CAPTURE_AT_MS + 250;
    expect(p.Date.now()).toBe(CAPTURE_AT_MS + 250);
  });

  it("leaves the clocks alone when the scene is not stepped", () => {
    const p = page("song-1:0", { stepped: false });
    expect(p.Date.now).toBeUndefined();
  });
});

describe("the capture scripts", () => {
  const read = (/** @type {string} */ file) =>
    fs.readFileSync(path.join(import.meta.dirname, file), "utf8");

  it("has no wall clock in the step waits", () => {
    expect(read("actions.mjs")).not.toMatch(/Date\.now|performance\.now|waitForTimeout|setTimeout/);
  });

  it("has no retry machinery, but the song's", () => {
    const capture = read("capture.mjs");
    expect(capture).not.toMatch(/waitForTimeout|sceneBudget|SCENE_TRIES|FIGHT_TRIES|BAR_DRAWS/);
    expect(capture.match(/\b[A-Z_]+_TRIES\b/g)?.every((name) => name === "SONG_TRIES")).toBe(true);
  });
});
