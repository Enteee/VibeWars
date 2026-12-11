#!/usr/bin/env node
/**
 * `pnpm bench:character` — what the character atlas costs for a full match
 * roster: 16 players, 8 professions a side, both team colours, emblems on,
 * a tall heavy and a short lean body among them (#4917, epic #4910 §9).
 * It measures the stacker's slices as the baseline, the Dervish's seat a
 * Ritualist since the stacker has no Dervish (#4919), and the atlas a match
 * bakes, the Dervish through its character definition, against it.
 *
 * Builds the static client as the render bench does and, in headless
 * Chromium, reads three things:
 * - the bake, from `?character-bench` (`apps/web/src/dev/character-bench.ts`):
 *   the atlas pages and their dimensions, each at most 4096 px a side
 *   (#5142), texture memory, bake time per look and for the whole roster,
 *   and the length of each step of a bake in steps;
 * - loading: navigation to the 16-body match scene being on screen;
 * - drawing: that scene (`creature-crowd`, 16 bodies and 24 creatures
 *   fighting) for `BENCH_SECONDS`: frame time, and the texture binds and
 *   draw calls a frame makes, counted by wrapping the WebGL calls.
 *
 * Each pipeline the page reports is judged against the legacy one by
 * `characterVerdict` (`ceilings.mjs`); with only the legacy atlas there is
 * nothing to judge and the run prints the baseline. `BENCH_REPORT_ONLY=1`
 * prints a breach and exits 0.
 *
 * Browser: VIBEWARS_CHROMIUM (as for e2e), else Playwright's own.
 */
/* global window, requestAnimationFrame -- in page code, which runs in the page */
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium } from "@playwright/test";

import { serveClient } from "../lib/serve-client.mjs";

import { CHARACTER_CEILINGS } from "./ceilings.mjs";
import { characterVerdict, median, percentile } from "./verdict.mjs";

const SECONDS = Number(process.env.BENCH_SECONDS ?? 8);
const SETTLE_MS = 2000;
const SCENE = "creature-crowd";
const PORT = 4323;

/** @typedef {{ binds: number, draws: number }} GlCounts */
/**
 * @typedef {object} PipelineResult as `apps/web/src/dev/character-bench.ts` reports it
 * @property {string} pipeline
 * @property {number} looks
 * @property {number} baked
 * @property {number} pages
 * @property {[number, number][]} dimensions
 * @property {number} textureBytes
 * @property {number[]} perLookMs
 * @property {number | null} perLookMs2
 * @property {number | null} perLookMsLegacy
 * @property {number} frames
 * @property {number} rosterMs
 * @property {number} rosterMainMs
 * @property {number[]} stepMs
 * @property {number} stepBoundMs
 */

/** Counts every texture bind and draw call the page makes. */
const COUNT_GL = () => {
  /** @type {GlCounts} */
  const counts = { binds: 0, draws: 0 };
  Object.assign(window, { __glCounts: counts });
  /** @type {[string, keyof GlCounts][]} */
  const calls = [
    ["bindTexture", "binds"],
    ["drawElements", "draws"],
    ["drawArrays", "draws"],
  ];
  /** @type {unknown[]} */
  const contexts = [
    Reflect.get(window, "WebGLRenderingContext"),
    Reflect.get(window, "WebGL2RenderingContext"),
  ];
  for (const context of contexts) {
    /** @type {unknown} */
    const found = Reflect.get(Object(context), "prototype");
    const proto = /** @type {Record<string, unknown> | undefined} */ (found);
    if (proto === undefined) {
      continue;
    }
    for (const [method, field] of calls) {
      const original = Reflect.get(proto, method);
      if (typeof original !== "function") {
        continue;
      }
      proto[method] = function (/** @type {unknown[]} */ ...args) {
        counts[field] += 1;
        /** @type {unknown} */
        const result = Reflect.apply(original, this, args);
        return result;
      };
    }
  }
};

const served = await serveClient({
  port: PORT,
  name: "character-bench",
  env: {
    VITE_VIBEWARS_TRANSPORT: "broadcast",
    VITE_VIBEWARS_SPLASH: "off",
    VIBEWARS_BENCH_REFERENCE: "1",
    VIBEWARS_BENCH_BARE_REFERENCE: "1",
  },
  waitSeconds: 300,
  minify: true,
});
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
let failed = false;
try {
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox", "--disable-gpu-vsync", "--disable-frame-rate-limit"],
  });
  const viewport = { width: 1280, height: 720 };

  const bakePage = await browser.newPage({ viewport });
  await bakePage.goto(`${served.url}?character-bench`);
  await bakePage.waitForFunction(() => Reflect.has(window, "__characterBench"), null, {
    timeout: 120_000,
  });
  /** @type {{ pipelines: PipelineResult[] }} */
  const bench = /** @type {{ pipelines: PipelineResult[] }} */ (
    await bakePage.evaluate(() => /** @type {unknown} */ (Reflect.get(window, "__characterBench")))
  );
  await bakePage.close();

  const page = await browser.newPage({ viewport });
  await page.addInitScript(COUNT_GL);
  const began = Date.now();
  await page.goto(`${served.url}?lighting=full&frametiming&scene=${SCENE}`);
  await page.waitForFunction(() => Reflect.get(window, "__sceneReady") === true, null, {
    timeout: 120_000,
  });
  const loadMs = Date.now() - began;
  await sleep(SETTLE_MS);
  /** @type {{ frames: number[], binds: number, draws: number }} */
  const drawn = await page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        /** @type {unknown} */
        const raw = Reflect.get(window, "__glCounts");
        const counts = /** @type {GlCounts} */ (raw);
        /** @type {number[]} */
        const frames = [];
        const start = { ...counts };
        let last = performance.now();
        const end = last + ms;
        /** @param {number} now */
        const step = (now) => {
          frames.push(now - last);
          last = now;
          if (now < end) {
            requestAnimationFrame(step);
          } else {
            resolve({
              frames: frames.sort((a, b) => a - b),
              binds: counts.binds - start.binds,
              draws: counts.draws - start.draws,
            });
          }
        };
        requestAnimationFrame(step);
      }),
    SECONDS * 1000,
  );
  await page.close();

  const count = drawn.frames.length;
  const frameP50 = percentile(drawn.frames, 50);
  const frameP95 = percentile(drawn.frames, 95);
  const textureSwitches = drawn.binds / count;
  const drawCalls = drawn.draws / count;

  console.log(
    "| pipeline | looks | frames | pages | dimensions | texture MB | main-thread bake ms / look (p50) | 2.0 / legacy look ms (p50) | roster ms (main / wall) | max step ms |",
  );
  console.log("|---|---|---|---|---|---|---|---|---|---|");
  /** @type {Map<string, import("./verdict.mjs").CharacterNumbers>} */
  const numbers = new Map();
  for (const run of bench.pipelines) {
    if (run.baked !== run.looks) {
      throw new Error(`${run.pipeline}: baked ${String(run.baked)} of ${String(run.looks)} looks`);
    }
    // A GPU whose MAX_TEXTURE_SIZE is 4096 uploads no page larger (#5142).
    if (run.dimensions.some(([w, h]) => w > 4096 || h > 4096)) {
      throw new Error(
        `${run.pipeline}: an atlas page is over 4096 px a side: ${run.dimensions.map(([w, h]) => `${String(w)}×${String(h)}`).join(", ")}`,
      );
    }
    const maxStepMs = Math.max(0, ...run.stepMs);
    numbers.set(run.pipeline, {
      textureBytes: run.textureBytes,
      perLookMs: median(run.perLookMs),
      perLookMs2: run.perLookMs2,
      perLookMsLegacy: run.perLookMsLegacy,
      maxStepMs,
      stepBoundMs: run.stepBoundMs,
      frameP50,
      textureSwitches,
    });
    console.log(
      `| ${run.pipeline} | ${String(run.looks)} | ${String(run.frames)} | ${String(run.pages)} | ${run.dimensions.map(([w, h]) => `${String(w)}×${String(h)}`).join(", ")} | ${(run.textureBytes / 2 ** 20).toFixed(2)} | ${median(run.perLookMs).toFixed(1)} | ${run.perLookMs2?.toFixed(1) ?? "–"} / ${run.perLookMsLegacy?.toFixed(1) ?? "–"} | ${run.rosterMainMs.toFixed(0)} / ${run.rosterMs.toFixed(0)} | ${maxStepMs.toFixed(1)} (bound ${String(run.stepBoundMs)}) |`,
    );
  }
  console.log("");
  console.log("| 16-body match scene | value |");
  console.log("|---|---|");
  console.log(`| load (navigation to first frame) ms | ${String(loadMs)} |`);
  console.log(`| frame p50 / p95 ms | ${frameP50.toFixed(1)} / ${frameP95.toFixed(1)} |`);
  console.log(`| texture switches per frame | ${textureSwitches.toFixed(1)} |`);
  console.log(`| draw calls per frame | ${drawCalls.toFixed(1)} |`);

  // The new pipeline bakes into the same atlas texture, its frames named
  // as the legacy ones (#4918): a frame draws the same images with the same
  // binds, so both share the frame and switch numbers above.
  const baseline = numbers.get("stack-atlas");
  for (const [pipeline, current] of numbers) {
    if (baseline === undefined || pipeline === "stack-atlas") {
      continue;
    }
    for (const failure of characterVerdict({ baseline, current, ceilings: CHARACTER_CEILINGS })) {
      console.error(`${pipeline}: ${failure}`);
      failed = true;
    }
  }
} finally {
  await browser?.close();
  served.stop();
}
process.exit(failed && process.env.BENCH_REPORT_ONLY !== "1" ? 1 : 0);
