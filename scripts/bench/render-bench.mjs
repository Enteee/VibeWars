#!/usr/bin/env node
/**
 * `pnpm bench:render` — how long a frame of a layered map takes to draw,
 * against a fixed synthetic workload on the same run (#3157, #3190).
 *
 * Builds the static client, serves it, and opens the live menu background
 * on each map in headless Chromium at 1280×720, as e2e does: picked as a
 * Hosted Game's map, which the background then fights on. Each map draws
 * for `BENCH_SECONDS` (5) after a second to settle; the time between two
 * animation frames is a frame's cost. Headless Chromium holds every frame
 * to 60 Hz whatever its flags (they stay, harmless), so a frame lighter than
 * 16.7 ms measures as the cap, not its cost; such a map is marked
 * `(cap-bound)` in the table. The ratio is therefore only meaningful for work
 * heavier than the cap, and the script enforces that: the calibration must
 * itself take more than `MIN_CALIBRATION_MS`. The baseline is a calibration run the script owns:
 * the frozen reference map, `packages/game-maps/bench/reference-map.json`, drawn
 * as the maps are, so whatever bounds a runner (fill, geometry, JS) bounds both
 * (#3255), but with no whole-screen pass (the vignette and the like,
 * `apps/web/src/render/whole-screen-passes.ts`): a cost every map pays
 * would land in the yardstick too and the ratio would hide it (#4129). It is measured in windows interleaved with the maps (one
 * before each, one after, after an unmeasured warm-up). Each map is judged against the mean
 * of the two windows around it, and a pair of windows differing by over
 * `MAX_CALIBRATION_SPREAD` is measured again, twice at most, then fails the run as too noisy to judge (exit 75, `verdict.mjs`). Prints p50 and p95 per map
 * and the ratio of each to the calibration's. The percentiles weigh a frame by how long
 * it lasted: what a moment of the run is spent in, so a map that hangs
 * for a second between quick frames does not measure as quick.
 *
 *   BENCH_MAP=a,b      the maps, by id. Default: every map of more
 *                      than one layer.
 *   BENCH_DEADLINE_MS=1050000 re-measures end by this many ms from the start
 *                      of the bench (default 17.5 min); CI's second attempt
 *                      after exit 75 sets it to the job's time left (#5169).
 *   BENCH_MAX_RATIO=2.65 exit 1 when a map's p50 is more than this many
 *                      times the calibration's. CI's regression gate.
 *   --url <url>        measure a client already served there.
 *   --follow           only the follow case (#3240), below.
 *   --crowd            only the crowd case (#4171), below.
 *
 * Then the follow case: on every map measured and `FLAT_BASELINE` (walked first and last, again while they disagree: #4879), a Hosted
 * 1v1 whose body walks `followLoop` while the camera follows it and the
 * pointer hovers the ground, uncapped, and the wheel zooms all the way out
 * and in again and again (#3545). Its rows join the table, outside
 * the calibration's gate: walking costs a frame about twice what standing
 * does. A second table gives the frame's update and render JS, the
 * update's share of the frame, the snapshot cadence, the host's ms per
 * beat (a Hosted game ticks on the page's main thread), which the client
 * measures itself under `?frametiming`, and each map's p50 over the flat
 * baseline's, both walked.
 *   BENCH_FOLLOW_SECONDS=12  how long each map walks, measured.
 *   BENCH_MAX_FOLLOW_RATIO=3  exit 1 when a map walked is more than this
 *                      many times the flat baseline walked.
 *   BENCH_PROFILE=<mapId> record a CPU profile of that map's walk to
 *                      `bench-<mapId>.cpuprofile` and print its 15
 *                      functions of most self time (#3499). Off in CI.
 *   BENCH_RENDERER=env2 each map measured three times, still and walked: by
 *                      the legacy renderer, by Map Rendering 2.0
 *                      (`?renderer=env2`, #4932), then by legacy again
 *                      (#5022). A last table sets env2's p95 ratios, texture
 *                      bytes and load frames beside legacy's, and exit 1 when
 *                      one is over `ENV2_CEILINGS`, or 75 when no two legacy
 *                      runs agree within `MAX_CALIBRATION_SPREAD` (#5097).
 *                      BENCH_RENDERER=legacy: each map once, by the legacy
 *                      renderer (`?renderer=legacy`), even one in
 *                      ENV2_MAPS (#4933). Default `player`: a map as
 *                      players draw it, so one in ENV2_MAPS is measured
 *                      and judged as under `env2`, and every other one
 *                      as under `legacy`. CI's gate on the maps env2
 *                      draws in play, which follows ENV2_MAPS (#4933).
 *
 * The crowd case, on its own (`--crowd`), as no gate judges it: the
 * bench scene `creature-crowd` (`apps/web/src/dev/diagram-scenes.ts`),
 * 16 bodies, 8 spirits and 16 bone minions in a fight, drawn on for
 * `BENCH_SECONDS`, its creatures as baked figures and then, with
 * `?discs`, as the flat discs they replace. A row each and the figures'
 * p50 over the discs': stacked creatures must not draw slower than discs.
 * A third row throws a hit's sparks off one of its bodies every frame
 * (`?sparks`, #4659): the combat particles at a team fight's busiest.
 * Each row also gives the update and render JS of a frame (`?frametiming`),
 * where a cost in JS shows on a runner whose frames are bound by fill.
 *
 * The menu background never draws faster than 30 fps (#3119): a map
 * under that cap measures as the cap. Software GL is far over it.
 *
 * Browser: VIBEWARS_CHROMIUM (as for e2e), else Playwright's own.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";

import { UNHOSTED_MAPS } from "../ci/perf-plan.mjs";
import { serveClient } from "../lib/serve-client.mjs";

import { ENV2_MAPS } from "../../apps/web/src/render/environment/env2-maps.ts";

import { BENCH_CEILINGS, ENV2_CEILINGS } from "./ceilings.mjs";
import {
  closestPair,
  env2Verdict,
  exitCode,
  flatBaseline,
  fitsRetry,
  judgeWithRemeasures,
  mapFailures,
  median,
  percentile,
  settled,
  shardOf,
  verdict,
} from "./verdict.mjs";

/* global document, requestAnimationFrame, window -- in page.evaluate, which runs in the page */

/** A map p50 this close to a frame-rate cap (60 Hz, or the menu's 30 fps limiter) is cap-bound. */
const CAP_TOLERANCE_MS = 0.5;
const CAPS_MS = [1000 / 60, 1000 / 30];
/**
 * The calibration's map (#3255), offered only by the build this script
 * makes. Frozen: an edit to it moves every ratio, so re-derive the gate
 * (`BENCH_MAX_RATIO`, `BENCH_CEILINGS`) in the same change.
 */
const REFERENCE_MAP = "bench-reference";
/** A calibration lighter than two 60 Hz frames is bound by the caps, not by its cost. */
const MIN_CALIBRATION_MS = 2000 / 60 + 0.1;

/** The two calibration windows around a map may differ this much, of their mean. */
const MAX_CALIBRATION_SPREAD = 0.2;
/** A map whose bracket is unstable is measured again this many times at most (#3503). */
const MAX_REMEASURES = 2;
/**
 * A re-measure runs only if it ends by this much of the run, by the measured cost
 * of the round it repeats (#5097). A shard's job times out at 20 min
 * (`render-bench-shard`'s `timeout-minutes` in ci.yml, on the job as well as the
 * step; 40 min since #5169, for two attempts: `scripts/ci/bench-retry.mjs` runs
 * the bench again after exit 75), its steps before the bench take about 90 s,
 * and 1 min is margin: a cancelled job nobody can tell from a hang, so it exits
 * 75 as noisy instead. `BENCH_DEADLINE_MS` replaces the 17.5 min, for the
 * second attempt.
 */
const REMEASURE_DEADLINE_MS = deadlineMs(process.env.BENCH_DEADLINE_MS);

/**
 * `BENCH_DEADLINE_MS` as ms from the bench's start; unset is 17.5 min.
 *
 * @param {string | undefined} raw
 */
function deadlineMs(raw) {
  if (raw === undefined) return 17.5 * 60_000;
  const ms = Number(raw);
  if (!Number.isFinite(ms) || ms <= 0) {
    throw new Error(`BENCH_DEADLINE_MS is a positive number of ms, not ${raw}`);
  }
  return ms;
}

const PORT = 4322;
/** Where the maps it measures live: the arenas, and the tutorial's (#3245). */
const MAP_DIRS = ["maps", "tutorial"].map((dir) =>
  path.join(import.meta.dirname, "..", "..", "packages", "game-maps", dir),
);
/** `FLAT_BASELINE`'s map, beside the reference map rather than in `MAP_DIRS`. */
const FLAT_BASELINE_FILE = path.join(
  import.meta.dirname,
  "..",
  "..",
  "packages",
  "game-maps",
  "bench",
  "flat-map.json",
);
const SETTLE_MS = 1000;
/** The first map is loaded this long, unmeasured, before the warm-up calibration. */
const WARMUP_LOAD_SECONDS = 5;
/** The warm-up lasts at least this long: the runner is slow for the first 20-40 s (#3243). */
const WARMUP_MIN_MS = 45_000;
/** After that, until two windows in a row agree within this much, of their mean. */
const WARMUP_TOLERANCE = 0.05;
/**
 * The warm-up ends here, settled or not; not settled fails the run. 75 s left
 * about four windows past `WARMUP_MIN_MS`, so one noisy window sank the shard
 * with exit 75 on many PRs (#4036). The warm-up is discarded: only time changes.
 */
const WARMUP_CAP_MS = 150_000;
/** After a map page closes, before the next calibration window: its renderer winds down (#3243). */
const CALIBRATION_SETTLE_MS = 1500;
const SECONDS = Number(process.env.BENCH_SECONDS ?? 5);
/**
 * A still window of a map `judgesEnv2` lasts this long instead: 5 s draws about
 * 40 frames, so p95 was the 2nd-slowest frame and one stray frame flipped the
 * legacy spread gate (#5042). 15 s is about 120 frames, p95 the 6th-slowest.
 */
const ENV2_STILL_SECONDS = 15;
const MAX_RATIO =
  process.env.BENCH_MAX_RATIO === undefined ? undefined : Number(process.env.BENCH_MAX_RATIO);
const MAX_FOLLOW_RATIO =
  process.env.BENCH_MAX_FOLLOW_RATIO === undefined
    ? undefined
    : Number(process.env.BENCH_MAX_FOLLOW_RATIO);
const RENDERER = process.env.BENCH_RENDERER ?? "player";
if (RENDERER !== "player" && RENDERER !== "legacy" && RENDERER !== "env2") {
  throw new Error(`BENCH_RENDERER is player, legacy or env2, not ${RENDERER}`);
}
/**
 * Whether `mapId` is drawn by env2 too, and judged against `ENV2_CEILINGS` (#4932, #4933).
 *
 * @param {string} mapId
 */
const judgesEnv2 = (mapId) =>
  RENDERER === "env2" || (RENDERER === "player" && ENV2_MAPS.has(mapId));
/**
 * A shard's weight of an env2-judged map against a legacy one's 1 (#5097):
 * its measured walks, legacy before, env2, legacy after and the warm follow walk.
 */
const ENV2_WEIGHT = 4;
/**
 * The renderers `mapId` is drawn by: env2 beside the legacy one it is judged against (#4932).
 * env2 sits between two legacy runs, so a noisy legacy one is caught rather than raising its bar (#5022).
 *
 * @param {string} mapId
 * @returns {readonly ("legacy" | "env2")[]}
 */
const renderersOf = (mapId) => (judgesEnv2(mapId) ? ["legacy", "env2", "legacy"] : ["legacy"]);
const { values: options } = parseArgs({
  options: {
    url: { type: "string" },
    follow: { type: "boolean" },
    crowd: { type: "boolean" },
  },
});

/**
 * `mapId`'s `map.json`, in whichever of `MAP_DIRS` holds it, or the flat baseline's file.
 *
 * @param {string} mapId
 * @returns {string}
 */
function mapFile(mapId) {
  if (mapId === FLAT_BASELINE) {
    return FLAT_BASELINE_FILE;
  }
  const file = MAP_DIRS.map((dir) => path.join(dir, mapId, "map.json")).find((each) =>
    fs.existsSync(each),
  );
  if (file === undefined) {
    throw new Error(`${mapId}: no map.json`);
  }
  return file;
}

/**
 * Every arena and tutorial map of more than one layer, read from its `map.json`,
 * but one the Hosted lobby never offers (#3446).
 */
function layeredMaps() {
  return MAP_DIRS.flatMap((dir) =>
    fs.readdirSync(dir).filter((id) => fs.existsSync(path.join(dir, id, "map.json"))),
  )
    .filter((id) => !UNHOSTED_MAPS.includes(id))
    .filter(
      (id) => Number(/"layers":\s*(\d+)/.exec(fs.readFileSync(mapFile(id), "utf8"))?.[1] ?? 1) > 1,
    )
    .sort();
}

/**
 * The maps to measure: every one, or this shard's (BENCH_SHARD=i/n, #3509). A
 * shard carries its own warm-up, calibration and flat baseline, as its ratios
 * are taken on the runner that ran it.
 */
function mapsToMeasure() {
  const asked = process.env.BENCH_MAP;
  const ids =
    asked === undefined || asked === ""
      ? layeredMaps()
      : asked
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id !== "");
  return shardOf(ids, process.env.BENCH_SHARD, (id) => (judgesEnv2(id) ? ENV2_WEIGHT : 1));
}

/**
 * Serve the static client, built first, and resolve once it answers.
 *
 * @returns {Promise<{ url: string, stop: () => void }>}
 */
function serve() {
  return serveClient({
    port: PORT,
    name: "render-bench",
    // No splash: the menu, and its background, from load; the reference map
    // in the lobby (#3255), drawn with no whole-screen pass (#4129).
    env: {
      VITE_VIBEWARS_TRANSPORT: "broadcast",
      VITE_VIBEWARS_SPLASH: "off",
      VIBEWARS_BENCH_REFERENCE: "1",
      VIBEWARS_BENCH_BARE_REFERENCE: "1",
    },
    waitSeconds: 300,
    // A profile names its functions: unminified (#3499).
    minify: PROFILE === undefined,
  });
}

/**
 * Open the Hosted Game lobby and pick `mapId` as its map. The lobby offers
 * only the maps of the team size on the rail, so for a map the size shown
 * does not play, like the 1v1 tutorial canyon (#3245), it steps the size,
 * down then up, until the map is offered.
 *
 * The menus this drives are a gate input: a new selector on a file not
 * listed in ci.yml's "Does the render bench apply" step (`drives`) means
 * adding that file there, or its PRs break this silently (#4951).
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} mapId
 */
async function hostedMap(page, mapId) {
  await page
    .locator(".mode-rail")
    .getByRole("button", { name: "Hosted Game", exact: true })
    .click();
  const select = page.locator(".lobby-map select");
  const option = select.locator(`option[value="${mapId}"]`);
  const offered = async () => (await option.count()) > 0;
  const arrows = page.locator('.mode-rail [data-entry="team-size"] .mode-rail-step');
  // The lobby draws its map list a moment after the rail click: reading an
  // empty list at once would end the sweep at the wrong size (#4709).
  await select.waitFor({ state: "visible", timeout: 30_000 });
  // Down, up, down again: a redraw that lands late can step the sweep past
  // the size that offers the map, and the last pass comes back to it.
  for (const arrow of [arrows.first(), arrows.last(), arrows.first()]) {
    while (!(await offered()) && (await arrow.isEnabled())) {
      // The lobby redraws its map part for the new size, so a marker on the
      // old one is gone once it has: a size that does not offer the map
      // ends this wait at the redraw, not at the timeout (#5108).
      await page.evaluate(() =>
        document.querySelector(".lobby-map")?.setAttribute("data-bench-stale", ""),
      );
      await arrow.click();
      await page
        .waitForFunction(
          () => document.querySelector(".lobby-map[data-bench-stale]") === null,
          undefined,
          {
            timeout: 10_000,
          },
        )
        .catch(() => undefined);
    }
  }
  // The reference map is offered only by a build with VIBEWARS_BENCH_REFERENCE (#3255).
  if (!(await offered())) {
    throw new Error(`${mapId}: the lobby does not offer it, so this build cannot measure it`);
  }
  await select.selectOption(mapId);
}

/** Every page's size, and so one screen of texture: w × h × 4 bytes. */
const VIEWPORT = { width: 1280, height: 720 };
const SCREEN_BYTES = VIEWPORT.width * VIEWPORT.height * 4;

/** CI draws on SwiftShader, where the arena would start its lighting flat (#4432): measure it full. */
const FULL_LIGHTING = "?lighting=full";

/** The per-frame passes #3368 times, as `pass-timing.ts` names them. */
const PASSES = [
  "cutAwayTunnels",
  "drawHiddenOutlines",
  "drawMovingDecor",
  "fadeOverhangs",
  "lighting",
];

/**
 * Zero the page's pass timings, or read them and zero them: the mean ms a
 * frame of each pass costs.
 *
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<Record<string, number>>}
 */
function takePasses(page) {
  return page.evaluate(() => {
    /** @type {unknown} */
    const timing = Reflect.get(window, "__passTiming");
    const shown = /** @type {Record<string, { ms: number, calls: number }> | undefined} */ (timing);
    /** @type {Record<string, number>} */
    const means = {};
    for (const [pass, { ms, calls }] of Object.entries(shown ?? {})) {
      means[pass] = calls === 0 ? 0 : ms / calls;
    }
    Reflect.deleteProperty(window, "__passTiming");
    return means;
  });
}

/** The passes of the latest still window, which `measure` leaves for its caller. */
let lastPasses = /** @type {Record<string, number>} */ ({});
/** The map cost of the latest still window, of a map `judgesEnv2`: `measure` leaves it too. */
let lastCost = /** @type {MapCost | undefined} */ (undefined);
/** The five slowest frames of the latest still window, as `ms@index`: `measure` leaves them too. */
let lastSlowest = "";

/**
 * What the drawn map costs its renderer (`MapCost`, apps/web/src/render/frame-timing.ts),
 * which a page under `?frametiming` reports.
 *
 * @typedef {{ composeMs: number, textureBytes: number, peakTextureBytes: number, peakBakeScale: number, peakTiles: number, peakViewTiles: number, peakViewBytes: number, tilesBaked: number, coverTilesCopied: number, firstPaintMs?: number, firstViewMs?: number, loadFrameMs: number, loadFrameP95Ms: number }} EnvironmentCost
 * @typedef {{ renderer: "legacy" | "env2", textureBytes: number, env2?: EnvironmentCost }} MapCost
 * @param {import("@playwright/test").Page} page
 * @returns {Promise<MapCost | undefined>}
 */
function mapCost(page) {
  return page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__frameTiming");
    const stats = /** @type {{ map?: () => MapCost } | undefined} */ (shown);
    return stats?.map?.();
  });
}

/**
 * The query a page of `mapId` drawn by `renderer` opens with: a page of a
 * map `judgesEnv2` measures itself, so each reports its map's cost.
 *
 * @param {string} mapId
 * @param {"legacy" | "env2"} renderer
 */
const pageQuery = (mapId, renderer) =>
  `${FULL_LIGHTING}${judgesEnv2(mapId) ? "&frametiming" : ""}&renderer=${renderer}`;

/**
 * Where a window's wall time goes (#5108): `lapsFor` opens a clock, `lap`
 * closes a stage on it, `lapsDone` prints the one line. No clock open, no-op.
 *
 * @type {{ label: string, at: number, stages: string[] } | undefined}
 */
let laps;

/** @param {string} label */
function lapsFor(label) {
  laps = { label, at: Date.now(), stages: [] };
}

/** @param {string} stage */
function lap(stage) {
  if (laps === undefined) {
    return;
  }
  const now = Date.now();
  laps.stages.push(`${stage} ${((now - laps.at) / 1000).toFixed(1)}`);
  laps.at = now;
}

function lapsDone() {
  if (laps !== undefined) {
    console.log(`[time] ${laps.label}: ${laps.stages.join(", ")} s`);
  }
  laps = undefined;
}

/** How long env2 may take to bake a map's first view on SwiftShader, ms. */
const FIRST_VIEW_MS = 120_000;

/**
 * Waits, on a page that asked for `renderer=env2`, until env2 has drawn
 * everything in view (#4932): the run measures the map drawn, as it does
 * legacy's, and its load is in `firstViewMs` and `loadFrameMs` instead.
 *
 * @param {import("@playwright/test").Page} page
 */
async function env2Drawn(page) {
  if (new URL(page.url()).searchParams.get("renderer") !== "env2") {
    return;
  }
  await page.waitForFunction(
    () => {
      /** @type {unknown} */
      const shown = Reflect.get(window, "__frameTiming");
      const stats = /** @type {{ map?: () => MapCost } | undefined} */ (shown);
      return stats?.map?.().env2?.firstViewMs !== undefined;
    },
    undefined,
    { timeout: FIRST_VIEW_MS, polling: 500 },
  );
}

/**
 * Frame times on `mapId`'s menu background, in ms, sorted.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} mapId
 * @param {number} seconds
 * @returns {Promise<number[]>}
 */
async function measure(page, mapId, seconds) {
  await hostedMap(page, mapId);
  lap("lobby");
  const background = page.locator("#menu-background");
  await page.waitForFunction(
    (id) => {
      const root = document.querySelector("#menu-background");
      return (
        root instanceof HTMLElement && root.dataset.map === id && root.dataset.shown !== undefined
      );
    },
    mapId,
    { timeout: 60_000 },
  );
  if ((await background.locator("canvas").count()) !== 1) {
    throw new Error(`${mapId}: the menu background has no canvas`);
  }
  lap("first-frame");
  await env2Drawn(page);
  lap("bake");
  await sleep(SETTLE_MS);
  lap("settle");
  await takePasses(page);
  const zzBefore = judgesEnv2(mapId) ? await mapCost(page) : undefined;
  const inOrder = await frameIntervals(page, seconds);
  if (zzBefore !== undefined) {
    const zzAfter = await mapCost(page);
    console.log(
      `zz ${mapId}: tilesBaked ${String(zzBefore.env2?.tilesBaked)} -> ${String(zzAfter?.env2?.tilesBaked)}, coverTilesCopied ${String(zzBefore.env2?.coverTilesCopied)} -> ${String(zzAfter?.env2?.coverTilesCopied)}; slowest ${inOrder
        .map((ms, i) => ({ ms, i }))
        .sort((a, b) => b.ms - a.ms)
        .slice(0, 5)
        .map(({ ms, i }) => `${ms.toFixed(0)}@${String(i)}`)
        .join(", ")}`,
    );
  }
  lastSlowest = inOrder
    .map((ms, index) => ({ ms, index }))
    .sort((a, b) => b.ms - a.ms)
    .slice(0, 5)
    .map(({ ms, index }) => `${ms.toFixed(0)}@${String(index)}`)
    .join(", ");
  lap("window");
  const frames = inOrder.sort((a, b) => a - b);
  lastPasses = await takePasses(page);
  lastCost = judgesEnv2(mapId) ? await mapCost(page) : undefined;
  return frames;
}

/**
 * Frame intervals over `seconds` of animation frames, in ms, sorted.
 *
 * @param {import("@playwright/test").Page} page
 * @param {number} [seconds]
 * @returns {Promise<number[]>}
 */
async function frameTimes(page, seconds = SECONDS) {
  return (await frameIntervals(page, seconds)).sort((a, b) => a - b);
}

/**
 * Frame intervals over `seconds` of animation frames, in ms, in the order drawn.
 *
 * @param {import("@playwright/test").Page} page
 * @param {number} [seconds]
 * @returns {Promise<number[]>}
 */
function frameIntervals(page, seconds = SECONDS) {
  return page.evaluate(
    (ms) =>
      new Promise((resolve) => {
        /** @type {number[]} */
        const frames = [];
        let last = performance.now();
        const start = last;
        const end = last + ms;
        /** @param {number} now */
        const step = (now) => {
          frames.push(now - last);
          // A frame over 250 ms, by when it came, for the follow to line up with the lighting stages (#5047).
          if (now - last > 250) {
            console.info(
              `[hitch] ${(now - last).toFixed(0)} ms at ${((now - start) / 1000).toFixed(1)} s`,
            );
          }
          last = now;
          if (now < end) {
            requestAnimationFrame(step);
          } else {
            resolve(frames);
          }
        };
        requestAnimationFrame(step);
      }),
    seconds * 1000,
  );
}

/**
 * `--follow`'s flat baseline beside the layered maps: the frozen
 * `packages/game-maps/bench/flat-map.json` (#3444), offered only by the
 * build this script makes. An edit to it, or any change to how it draws, moves every follow
 * ratio, so re-derive `BENCH_MAX_FOLLOW_RATIO` in the same change.
 */
const FLAT_BASELINE = "bench-flat";
/** How long `--follow` walks its loop, measured. */
const FOLLOW_SECONDS = Number(process.env.BENCH_FOLLOW_SECONDS ?? 12);
/** `--follow`'s map to take a CPU profile of while it walks (#3499), if any. */
const PROFILE = process.env.BENCH_PROFILE;
/** One step of the walk: the pointer moves, and every `CLICK_EVERY`th step it clicks. */
const STEP_MS = 50;
const CLICK_EVERY = 6;
/**
 * Every `ZOOM_EVERY`th step of the walk the wheel turns one notch, these
 * ways in turn: from the default step out to the widest, in to the
 * closest, and back (#3545). Half a second apart, so each ease runs out.
 */
const ZOOM_EVERY = 10;
const ZOOM_NOTCHES = [1, -1, -1, -1, 1, 1];
/** `deltaY` of one wheel notch: past the client's notch threshold. */
const WHEEL_DELTA_Y = 100;
/** A waypoint this close, in world units, is reached. */
const REACHED = 90;
/** Where on the canvas the walk may click, as a share of its size: clear of the HUD. */
const CLICK_BOX = { left: 0.2, right: 0.8, top: 0.2, bottom: 0.7 };
/** A transition's uphill compass letter, as a world direction (y grows south). */
const UPHILL = new Map([
  ["n", [0, -1]],
  ["s", [0, 1]],
  ["e", [1, 0]],
  ["w", [-1, 0]],
]);

/**
 * What `--follow` reads of a `map.json`.
 *
 * @typedef {{ x: number, y: number }} Point
 * @typedef {{ kind: "rect", x: number, y: number, width: number, height: number } | { kind: "polygon", points: Point[] }} Area
 * @typedef {{ width: number, height: number, transitions?: { area: Area, uphill: string }[] }} FollowedMap
 */

/**
 * What `?frametiming` measured in the page (apps/web/src/render/frame-timing.ts).
 *
 * @typedef {{ update: number[], render: number[], snapshots: number[], host: number[] }} FrameTiming
 */

/**
 * The loop `--follow` walks on `mapId`, from `start` (the self's spawn):
 * over the transition nearest it, past its top, then the map's centre,
 * where a map is busiest, and back. A map with no transition walks
 * spawn and centre only.
 *
 * @param {string} mapId
 * @param {Point} start
 * @returns {Point[]}
 */
function followLoop(mapId, start) {
  // The map as written; the walk needs no validation.
  /** @type {unknown} */
  const parsed = JSON.parse(fs.readFileSync(mapFile(mapId), "utf8"));
  const map = /** @type {FollowedMap} */ (parsed);
  const centre = { x: map.width / 2, y: map.height / 2 };
  /** @type {{ x: number, y: number }[]} */
  const ramp = [];
  let nearest = Infinity;
  for (const transition of map.transitions ?? []) {
    const area = transition.area;
    const at =
      area.kind === "rect"
        ? { x: area.x + area.width / 2, y: area.y + area.height / 2 }
        : {
            x: area.points.reduce((sum, p) => sum + p.x, 0) / area.points.length,
            y: area.points.reduce((sum, p) => sum + p.y, 0) / area.points.length,
          };
    const distance = Math.hypot(at.x - start.x, at.y - start.y);
    if (distance < nearest) {
      nearest = distance;
      const [dx = 0, dy = 0] = UPHILL.get(transition.uphill) ?? [];
      ramp.splice(
        0,
        ramp.length,
        { x: at.x - dx * 150, y: at.y - dy * 150 },
        {
          x: at.x + dx * 200,
          y: at.y + dy * 200,
        },
      );
    }
  }
  return [...ramp, centre, ...[...ramp].reverse(), start];
}

/**
 * The world point at the canvas centre and the zoom, from the follow
 * camera's test hooks on `#viewport`.
 *
 * @param {import("@playwright/test").Page} page
 */
async function camera(page) {
  const stage = page.locator("#viewport");
  const [x = 0, y = 0] = ((await stage.getAttribute("data-camera")) ?? "").split(",").map(Number);
  return { x, y, zoom: Number(await stage.getAttribute("data-zoom")) };
}

/**
 * `--follow` on `mapId`: a Hosted 1v1 there, its frames timed while the
 * self walks `followLoop` with left clicks, the camera following, and the
 * pointer crosses the ground every step so hover runs, and the wheel
 * zooms out and in (`ZOOM_NOTCHES`, #3545). The client measures
 * itself through `?frametiming`: the update and render of each frame, and
 * the time between snapshots.
 *
 * @param {import("@playwright/test").Page} page on the client, `?frametiming`
 * @param {string} mapId
 */
async function follow(page, mapId) {
  // The lighting budget's steps down and the hitches (#5047), by when in the walk
  // they came: a step down before the walk, while the match loads, is negative.
  /** @type {{ text: string, at: number | undefined }[]} */
  const stages = [];
  /** @type {(message: import("@playwright/test").ConsoleMessage) => void} */
  const onConsole = (message) => {
    if (message.text().startsWith("[hitch]")) {
      stages.push({ text: message.text(), at: undefined });
    } else if (message.text().startsWith("[lighting]")) {
      stages.push({ text: message.text(), at: Date.now() });
    }
  };
  page.on("console", onConsole);
  await hostedMap(page, mapId);
  lap("lobby");
  await page.getByRole("button", { name: "join team 1" }).click();
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "start match" }).click();
  // A fresh browser has no character of its own: it takes the lobby's.
  // The lobby renders exactly one region at a time; which one says what to do.
  const solo = page.locator(".team-lobby-solo");
  const proposals = page.locator(".team-lobby-proposals");
  await page
    .locator(".team-lobby-solo, .team-lobby-proposals, .team-lobby-seats")
    .first()
    .waitFor({ timeout: 60_000 });
  if ((await solo.count()) > 0) {
    // The same redraw race as the seats below: dispatch the click, do not aim it.
    await solo.locator('.play-card-open[aria-pressed="true"]').dispatchEvent("click");
  } else {
    if ((await proposals.count()) > 0) {
      // No clock runs (#4447): the seats wait for this vote, so take the preset.
      await proposals
        .locator('.play-card-open[aria-label="Random preset team"]')
        .dispatchEvent("click");
    }
    // The Team Lobby redraws its seats faster than a click can settle on one.
    await page.locator(".team-lobby-seat").first().waitFor({ timeout: 60_000 });
    await page.locator(".team-lobby-seat").first().dispatchEvent("click");
  }
  await page.locator("#viewport canvas:not(.compass)").waitFor({ timeout: 60_000 });
  await page.waitForFunction(
    () => document.querySelector("#viewport")?.getAttribute("data-camera") != null,
    undefined,
    { timeout: 60_000 },
  );
  lap("match-start");
  await env2Drawn(page);
  lap("bake");
  await sleep(SETTLE_MS);
  lap("settle");
  const box = await page.locator("#viewport canvas:not(.compass)").boundingBox();
  if (box === null) {
    throw new Error(`${mapId}: the match has no canvas`);
  }
  const loop = followLoop(mapId, await camera(page));
  await page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__frameTiming");
    const stats = /** @type {FrameTiming} */ (shown);
    for (const times of [stats.update, stats.render, stats.snapshots, stats.host]) {
      times.length = 0;
    }
  });
  await takePasses(page);
  const profiler = PROFILE === mapId ? await page.context().newCDPSession(page) : undefined;
  if (profiler !== undefined) {
    await profiler.send("Profiler.enable");
    await profiler.send("Profiler.start");
  }
  const frames = frameTimes(page, FOLLOW_SECONDS);
  const started = Date.now();
  const end = started + FOLLOW_SECONDS * 1000;
  let next = 0;
  for (let step = 0; Date.now() < end; step += 1) {
    if (step % CLICK_EVERY === 0) {
      const seen = await camera(page);
      const target = loop[next % loop.length] ?? seen;
      if (Math.hypot(target.x - seen.x, target.y - seen.y) < REACHED) {
        next += 1;
      }
      const goal = loop[next % loop.length] ?? seen;
      /** @type {(value: number, low: number, high: number) => number} */
      const clamp = (value, low, high) => Math.min(Math.max(value, low), high);
      await page.mouse.click(
        box.x +
          clamp(
            box.width / 2 + (goal.x - seen.x) * seen.zoom,
            box.width * CLICK_BOX.left,
            box.width * CLICK_BOX.right,
          ),
        box.y +
          clamp(
            box.height / 2 + (goal.y - seen.y) * seen.zoom,
            box.height * CLICK_BOX.top,
            box.height * CLICK_BOX.bottom,
          ),
      );
    } else if (step % ZOOM_EVERY === ZOOM_EVERY / 2) {
      const notch = ZOOM_NOTCHES[Math.floor(step / ZOOM_EVERY) % ZOOM_NOTCHES.length] ?? 1;
      await page.mouse.wheel(0, notch * WHEEL_DELTA_Y);
    } else {
      // A fixed sweep over the ground, as a hovering player's pointer.
      await page.mouse.move(
        box.x +
          box.width *
            (CLICK_BOX.left + (CLICK_BOX.right - CLICK_BOX.left) * (((step * 37) % 100) / 100)),
        box.y +
          box.height *
            (CLICK_BOX.top + (CLICK_BOX.bottom - CLICK_BOX.top) * (((step * 53) % 100) / 100)),
      );
    }
    await sleep(STEP_MS);
  }
  const measured = await frames;
  lap("walk");
  page.off("console", onConsole);
  const named = stages.map(({ text, at }) =>
    at === undefined ? text : `${text} at ${((at - started) / 1000).toFixed(1)} s`,
  );
  console.log(
    `${mapId} (follow): ${named.length > 0 ? named.join(", ") : "no stage change or hitch"}; slowest frame ${Math.max(...measured).toFixed(0)} ms`,
  );
  if (profiler !== undefined) {
    const { profile } = await profiler.send("Profiler.stop");
    writeProfile(mapId, /** @type {CpuProfile} */ (profile));
  }
  const passes = await takePasses(page);
  const stats = await page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__frameTiming");
    return /** @type {FrameTiming} */ (shown);
  });
  return { frames: measured, reached: next, passes, ...stats };
}

/**
 * What a CDP `Profiler.stop` returns, as far as `writeProfile` reads it.
 *
 * @typedef {{ id: number, callFrame: { functionName: string, url: string, lineNumber: number } }} ProfileNode
 * @typedef {{ nodes: ProfileNode[], samples?: number[], timeDeltas?: number[] }} CpuProfile
 */

/**
 * Writes `profile` to `bench-<mapId>.cpuprofile` beside the report and
 * prints its 15 functions of most self time, in ms.
 *
 * @param {string} mapId
 * @param {CpuProfile} profile
 */
function writeProfile(mapId, profile) {
  const file = `bench-${mapId}.cpuprofile`;
  fs.writeFileSync(file, JSON.stringify(profile));
  const { samples = [], timeDeltas = [] } = profile;
  /** @type {Map<number, number>} */
  const selfMs = new Map();
  for (const [i, id] of samples.entries()) {
    selfMs.set(id, (selfMs.get(id) ?? 0) + (timeDeltas[i] ?? 0) / 1000);
  }
  /** @type {Map<string, number>} */
  const byFunction = new Map();
  for (const node of profile.nodes) {
    const { functionName, url, lineNumber } = node.callFrame;
    const key = `${functionName === "" ? "(anonymous)" : functionName} ${url.split("/").at(-1) ?? ""}:${String(lineNumber + 1)}`;
    byFunction.set(key, (byFunction.get(key) ?? 0) + (selfMs.get(node.id) ?? 0));
  }
  const total = [...byFunction.values()].reduce((a, b) => a + b, 0);
  console.log();
  console.log(`| ${mapId} self time (${file}) | ms | share |`);
  console.log("|---|---|---|");
  for (const [key, ms] of [...byFunction].sort((a, b) => b[1] - a[1]).slice(0, 15)) {
    console.log(`| ${key} | ${ms.toFixed(0)} | ${((ms / total) * 100).toFixed(1)} % |`);
  }
}

/** `--crowd`'s bench scene (#4171), and how its creatures are drawn in each row. */
const CROWD_SCENE = "creature-crowd";
const CROWD_DRAWS = [
  { label: "figures", query: "" },
  { label: "discs", query: "&discs" },
  { label: "figures, sparks", query: "&sparks" },
];

/**
 * The crowd scene's frames over `BENCH_SECONDS`, drawn as `query` says,
 * and the update and render JS of each, which `?frametiming` measures: on
 * a runner whose frames are bound by fill, a cost in JS shows only there.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} query
 * @returns {Promise<{ frames: number[], update: number[], render: number[] }>}
 */
async function crowd(page, query) {
  await page.goto(`${url}${FULL_LIGHTING}&frametiming&scene=${CROWD_SCENE}${query}`);
  await page.waitForFunction(() => window.__sceneReady === true, null, { timeout: 120_000 });
  await sleep(SETTLE_MS);
  await page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__frameTiming");
    const stats = /** @type {FrameTiming} */ (shown);
    stats.update.length = 0;
    stats.render.length = 0;
  });
  const frames = await frameTimes(page);
  const { update, render } = await page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__frameTiming");
    return /** @type {FrameTiming} */ (shown);
  });
  return { frames, update, render };
}

/**
 * One map's still or walked row, drawn by one renderer.
 *
 * @typedef {{ map: string, renderer: "legacy" | "env2", p95: number, cost: MapCost | undefined }} DrawnRow
 */

/**
 * The env2 table (#4932): each map `judgesEnv2`'s legacy, env2 and legacy
 * runs side by side, judged against `ENV2_CEILINGS` once the flat baseline
 * held still. env2's row gives the spread of the closest legacy pair around
 * it (#5022), and the count of legacy windows when a re-measure added some (#5097).
 *
 * @param {(DrawnRow & { base: number })[]} still the still rows, each with its calibration's p50
 * @param {DrawnRow[]} walked the follow rows
 * @param {number | undefined} flat the flat baseline's walked p50
 * @param {boolean} [print] false judges without printing the table
 * @returns {{ failures: string[], noisy: string[], stalls: string[] }} why env2 fails, why a map was too noisy to judge, and its load-frame stalls
 */
function env2Report(still, walked, flat, print = true) {
  const log = print ? console.log : () => undefined;
  /** @type {string[]} */
  const failures = [];
  /** @type {string[]} */
  const noisy = [];
  /** @type {string[]} */
  const stalls = [];
  /** @type {string[]} */
  const peaks = [];
  /** @type {string[]} */
  const lowest = [];
  log();
  log(
    "| env2 | renderer | still p95 / calibration | follow p95 / flat | legacy spread still / follow | texture MB (env2: peak) | screens | compose ms | first paint / view ms | load frame p95 / max ms | tiles baked | cover tiles copied |",
  );
  log("|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const mapId of new Set(still.map(({ map }) => map))) {
    /** @type {(renderer: "legacy" | "env2", nth: number) => (import("./verdict.mjs").RendererRun & { env2: MapCost["env2"], peak: string }) | undefined} */
    const run = (renderer, nth) => {
      const standing = still.filter((row) => row.map === mapId && row.renderer === renderer)[nth];
      const walking = walked.filter((row) => row.map === mapId && row.renderer === renderer)[nth];
      if (standing === undefined || walking === undefined) {
        return undefined;
      }
      const costs = [standing.cost, walking.cost];
      // env2's peak, not its end: the walk zooms in and back out, and a closer zoom's tiles are dropped by the end.
      const bytes = Math.max(
        ...costs.map((cost) => cost?.env2?.peakTextureBytes ?? cost?.textureBytes ?? 0),
      );
      // Where env2's peak was reached, so a peak over its ceiling can be told apart from a zoom the walk kept (#5037).
      const peak = ["still", "follow"]
        .map((page, nth) => ({ page, drawn: costs[nth]?.env2 }))
        .filter(({ drawn }) => drawn?.peakTextureBytes === bytes)
        .map(
          ({ page, drawn }) =>
            `${page}, bake scale ${String(drawn?.peakBakeScale)}, ${String(drawn?.peakTiles)} tiles, ${String(drawn?.peakViewTiles)} in view (${((drawn?.peakViewBytes ?? 0) / SCREEN_BYTES).toFixed(2)} screens)`,
        )
        .join("; ");
      // The load as the still page drew it: the walked page's camera never lets its tiles settle.
      const env2 = standing.cost?.env2;
      if (renderer === "env2" && costs.some((cost) => cost?.env2 === undefined)) {
        failures.push(`${mapId}: env2 was asked for and never drew the map`);
      }
      return {
        mapId,
        stillRatio: standing.p95 / standing.base,
        followRatio: flat === undefined ? Number.NaN : walking.p95 / flat,
        textureBytes: bytes,
        loadFrameMs: env2?.loadFrameMs ?? 0,
        loadFrameP95Ms: env2?.loadFrameP95Ms ?? 0,
        env2,
        peak,
      };
    };
    const env2 = run("env2", 0);
    // Every legacy window, a re-measure's after the first pair (#5097).
    const legacy = still
      .filter((row) => row.map === mapId && row.renderer === "legacy")
      .map((_, nth) => run("legacy", nth))
      .filter((drawn) => drawn !== undefined);
    /** @type {(ratios: number[]) => string} */
    const spread = (ratios) =>
      `${(closestPair(ratios).spread * 100).toFixed(0)} %${ratios.length > 2 ? ` (${String(ratios.length)})` : ""}`;
    const [first, ...rest] = legacy;
    for (const [renderer, drawn] of /** @type {const} */ ([
      ["legacy", first],
      ["env2", env2],
      ...rest.map((drawn) => /** @type {const} */ (["legacy", drawn])),
    ])) {
      if (drawn === undefined) continue;
      const cost = drawn.env2;
      const pair =
        renderer === "env2" && legacy.length >= 2
          ? `${spread(legacy.map((run) => run.stillRatio))} / ${flat === undefined ? "-" : spread(legacy.map((run) => run.followRatio))}`
          : "-";
      log(
        `| ${mapId} | ${renderer} | ${drawn.stillRatio.toFixed(2)} | ${flat === undefined ? "-" : drawn.followRatio.toFixed(2)} | ${pair} | ${(drawn.textureBytes / 2 ** 20).toFixed(1)} | ${(drawn.textureBytes / SCREEN_BYTES).toFixed(2)} | ${cost?.composeMs.toFixed(0) ?? "-"} | ${cost === undefined ? "-" : `${cost.firstPaintMs?.toFixed(0) ?? "-"} / ${cost.firstViewMs?.toFixed(0) ?? "-"}`} | ${cost === undefined ? "-" : `${cost.loadFrameP95Ms.toFixed(1)} / ${cost.loadFrameMs.toFixed(1)}`} | ${cost === undefined ? "-" : String(cost.tilesBaked)} | ${cost === undefined ? "-" : String(cost.coverTilesCopied)} |`,
      );
    }
    if (env2 !== undefined && env2.peak !== "") {
      peaks.push(
        `peak ${mapId} (env2): ${(env2.textureBytes / SCREEN_BYTES).toFixed(2)} screens, ${env2.peak}`,
      );
    }
    if (env2 !== undefined && flat !== undefined) {
      const judged = env2Verdict({
        legacy,
        env2,
        ceilings: ENV2_CEILINGS,
        screenBytes: SCREEN_BYTES,
        maxSpread: MAX_CALIBRATION_SPREAD,
      });
      failures.push(...judged.failures);
      noisy.push(...judged.noisy);
      stalls.push(...judged.stalls);
      lowest.push(...judged.lowest);
    }
  }
  for (const line of [...peaks, ...lowest]) {
    log(line);
  }
  return { failures, noisy, stalls };
}

const served = options.url === undefined ? await serve() : undefined;
const url = options.url ?? served?.url ?? "";
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
let failed = false;
let noisy = false;
// The warm-up never settled, so nothing was measured: even report-only fails.
let unsettled = false;
try {
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox", "--disable-gpu-vsync", "--disable-frame-rate-limit"],
  });
  /** One map on a page of its own, which is collected and closed before the next calibration. */
  const mapWindow = async (
    /** @type {string} */ mapId,
    /** @type {number} */ seconds,
    /** @type {"legacy" | "env2"} */ renderer = "legacy",
  ) => {
    lapsFor(`${mapId} (${renderer} still)`);
    const page = await browser.newPage({ viewport: VIEWPORT });
    try {
      await page.goto(`${url}${pageQuery(mapId, renderer)}`);
      lap("goto");
      return await measure(page, mapId, seconds);
    } finally {
      const session = await page.context().newCDPSession(page);
      await session.send("HeapProfiler.collectGarbage");
      await page.close();
      lap("close");
      await sleep(CALIBRATION_SETTLE_MS);
      lap("wind-down");
      lapsDone();
    }
  };
  /** One calibration window: the reference map, drawn as a map is, alone (#3255). */
  const calibrationWindow = async () => percentile(await mapWindow(REFERENCE_MAP, SECONDS), 50);
  if (options.crowd === true) {
    console.log(
      "| crowd | frames | p50 ms | p95 ms | p50 / discs | update p50 ms | render p50 ms |",
    );
    console.log("|---|---|---|---|---|---|---|");
    const runs = [];
    for (const draw of CROWD_DRAWS) {
      const page = await browser.newPage({ viewport: VIEWPORT });
      try {
        runs.push({ ...draw, ...(await crowd(page, draw.query)) });
      } finally {
        await page.close();
      }
    }
    const discs = runs.find((run) => run.label === "discs");
    for (const run of runs) {
      const p50 = percentile(run.frames, 50);
      const ratio = discs === undefined ? Number.NaN : p50 / percentile(discs.frames, 50);
      console.log(
        `| ${CROWD_SCENE} (${run.label}) | ${String(run.frames.length)} | ${p50.toFixed(1)} | ${percentile(run.frames, 95).toFixed(1)} | ${ratio.toFixed(2)}${CAPS_MS.some((cap) => Math.abs(p50 - cap) < CAP_TOLERANCE_MS) ? " (cap-bound)" : ""} | ${median(run.update).toFixed(2)} | ${median(run.render).toFixed(2)} |`,
      );
    }
  } else {
    const mapIds = options.follow === true ? [] : mapsToMeasure();
    const runStart = Date.now();
    /** @type {(phase: string, since: number) => void} */
    const timed = (phase, since) => {
      console.log(`phase ${phase} ${((Date.now() - since) / 1000).toFixed(0)} s`);
    };
    // The runner is slow for the first 20-40 s of a run: load the first map, then
    // calibrate until the runner has had that long and two windows in a row agree,
    // and keep none of it (#3243).
    const [warmMap] = mapIds;
    if (warmMap !== undefined) {
      const start = Date.now();
      await mapWindow(warmMap, WARMUP_LOAD_SECONDS);
      const warm = [];
      const times = [];
      let after;
      while (after === undefined && Date.now() - start < WARMUP_CAP_MS) {
        warm.push(await calibrationWindow());
        times.push(Date.now() - start);
        after = settled(warm, times, { minMs: WARMUP_MIN_MS, tol: WARMUP_TOLERANCE });
      }
      const list = warm.map((w) => w.toFixed(1)).join(", ");
      if (after === undefined) {
        console.error(
          `calibration never settled in warm-up (${list}): the runner is too noisy to judge`,
        );
        noisy = true;
        unsettled = true;
      } else {
        console.log(
          `warm-up: map ${warmMap} ${String(WARMUP_LOAD_SECONDS)} s; calibration ${list} ms (settled after ${String(after)} windows, ${((times[after - 1] ?? 0) / 1000).toFixed(0)} s, discarded)`,
        );
      }
    }
    timed("warm-up", runStart);
    const stillStart = Date.now();
    const windows = [await calibrationWindow()];
    /**
     * One still window of `mapId` drawn by `renderer`, bracketed by calibration windows.
     * A bracket the runner moved under is measured again, with the window that
     * closed it opening the next one: a few seconds, not a rerun (#3503).
     *
     * @param {string} mapId
     * @param {"legacy" | "env2"} renderer
     */
    const stillRow = async (mapId, renderer) => {
      const label = renderer === "env2" ? `${mapId} (env2)` : mapId;
      for (let attempt = 1; ; attempt++) {
        const before = windows.at(-1) ?? NaN;
        const frames = await mapWindow(
          mapId,
          judgesEnv2(mapId) ? ENV2_STILL_SECONDS : SECONDS,
          renderer,
        );
        const passes = lastPasses;
        const cost = lastCost;
        if (judgesEnv2(mapId) && renderer === "legacy") {
          console.log(
            `slowest ${label} (legacy, attempt ${String(attempt)}): ${lastSlowest} ms@frame`,
          );
        }
        const after = await calibrationWindow();
        windows.push(after);
        const spread = Math.abs(before - after) / ((before + after) / 2);
        if (spread > MAX_CALIBRATION_SPREAD && attempt <= MAX_REMEASURES) {
          console.log(`re-measure ${label} (spread ${(spread * 100).toFixed(0)} %)`);
          continue;
        }
        return {
          passes,
          mapId: label,
          map: mapId,
          renderer,
          cost,
          frames: frames.length,
          p50: percentile(frames, 50),
          p95: percentile(frames, 95),
          before,
          after,
        };
      }
    };
    /** @type {Awaited<ReturnType<typeof stillRow>>[]} */
    const rows = [];
    /**
     * What each env2-judged map's still and follow rows cost: the round a
     * re-measure repeats, so whether one more fits is measured, not guessed (#5097).
     *
     * @type {Map<string, number>}
     */
    const roundMs = new Map();
    /** @type {(mapId: string, since: number) => void} */
    const spent = (mapId, since) => {
      roundMs.set(mapId, (roundMs.get(mapId) ?? 0) + Date.now() - since);
    };
    /** @type {(what: string, retryMs: number) => boolean} */
    const mayRetry = (what, retryMs) => {
      const elapsed = Date.now() - runStart;
      const fits = fitsRetry(elapsed, retryMs, REMEASURE_DEADLINE_MS);
      if (!fits) {
        console.log(
          `not re-measuring ${what}: ${(elapsed / 60_000).toFixed(1)} min run + ${(retryMs / 60_000).toFixed(1)} min retry > ${String(REMEASURE_DEADLINE_MS / 60_000)} min`,
        );
      }
      return fits;
    };
    for (const [mapId, renderer] of (noisy ? [] : mapIds).flatMap((id) =>
      renderersOf(id).map((drawn) => /** @type {const} */ ([id, drawn])),
    )) {
      // The first legacy window of a map had the high p95, even after a legacy
      // warm window, and the one after env2 never did (#5042): warm with env2,
      // discard it, and open the bracket on a calibration measured after it.
      if (judgesEnv2(mapId) && renderer === "legacy" && !rows.some((row) => row.map === mapId)) {
        await mapWindow(mapId, ENV2_STILL_SECONDS, "env2");
        console.log(`warm ${mapId} (env2, discarded)`);
        windows.push(await calibrationWindow());
      }
      const since = Date.now();
      rows.push(await stillRow(mapId, renderer));
      spent(mapId, since);
    }
    timed("still", stillStart);
    const followStart = Date.now();
    /**
     * One walked follow of `mapId`, drawn by `renderer`.
     *
     * @param {string} mapId
     * @param {"legacy" | "env2"} [renderer]
     */
    const followRow = async (mapId, renderer = "legacy") => {
      lapsFor(`${mapId} (${renderer} follow)`);
      const match = await browser.newPage({ viewport: VIEWPORT });
      try {
        await match.goto(`${url}${FULL_LIGHTING}&frametiming&renderer=${renderer}`);
        lap("goto");
        const run = await follow(match, mapId);
        const cost = judgesEnv2(mapId) ? await mapCost(match) : undefined;
        /** @type {(times: number[]) => number} */
        const sum = (times) => times.reduce((total, time) => total + time, 0);
        /** @type {(times: number[]) => number[]} */
        const sorted = (times) => [...times].sort((a, b) => a - b);
        const mean = sum(run.snapshots) / run.snapshots.length;
        return {
          mapId: `${mapId}${renderer === "env2" ? " (env2)" : ""} (follow)`,
          map: mapId,
          renderer,
          cost,
          frames: run.frames.length,
          p50: percentile(run.frames, 50),
          p95: percentile(run.frames, 95),
          update: percentile(sorted(run.update), 50),
          render: percentile(sorted(run.render), 50),
          share: sum(run.update) / sum(run.frames),
          snapshotP50: percentile(sorted(run.snapshots), 50),
          snapshotP95: percentile(sorted(run.snapshots), 95),
          jitter: Math.sqrt(
            sum(run.snapshots.map((time) => (time - mean) ** 2)) / run.snapshots.length,
          ),
          reached: run.reached,
          hostP50: percentile(sorted(run.host), 50),
          hostP95: percentile(sorted(run.host), 95),
          passes: run.passes,
        };
      } finally {
        await match.close();
        lap("close");
        lapsDone();
      }
    };
    // The flat is walked first and last, and again while the two last ones disagree: one
    // fast or slow sample would skew every ratio of the shard (#4879).
    const maps = noisy ? [] : mapsToMeasure();
    const flats = [];
    /** @type {Awaited<ReturnType<typeof followRow>>[]} */
    const followed = [];
    if (!noisy) {
      flats.push(await followRow(FLAT_BASELINE));
      for (const mapId of maps) {
        // The first legacy walk of an env2 map had a hitch of over 600 ms early on,
        // the one p95 frame of its 12 s, and the later ones did not (#5097): warm
        // with an env2 walk and discard it, as the still windows do (#5042).
        if (judgesEnv2(mapId)) {
          await followRow(mapId, "env2");
          console.log(`warm ${mapId} (env2 follow, discarded)`);
        }
        for (const renderer of renderersOf(mapId)) {
          const since = Date.now();
          followed.push(await followRow(mapId, renderer));
          spent(mapId, since);
        }
      }
      let flatSince = Date.now();
      flats.push(await followRow(FLAT_BASELINE));
      let flatMs = Date.now() - flatSince;
      while (
        flats.length < 2 + MAX_REMEASURES &&
        "noisy" in
          flatBaseline(
            flats.map((row) => row.p50),
            MAX_CALIBRATION_SPREAD,
          ) &&
        mayRetry(FLAT_BASELINE, flatMs)
      ) {
        const last = flats.at(-1)?.p50 ?? NaN;
        const prev = flats.at(-2)?.p50 ?? NaN;
        console.log(
          `re-measure ${FLAT_BASELINE} (spread ${((Math.abs(last - prev) / ((last + prev) / 2)) * 100).toFixed(0)} %)`,
        );
        flatSince = Date.now();
        flats.push(await followRow(FLAT_BASELINE));
        flatMs = Date.now() - flatSince;
      }
    }
    // An env2 map whose legacy windows disagreed, and that nothing else fails, is
    // measured again, its legacy, env2 and legacy runs and their walks, and judged
    // on every legacy window so far: a rerun of the job by hand otherwise (#5072, #5097).
    const settledFlat =
      flats.length < 2
        ? undefined
        : flatBaseline(
            flats.map((row) => row.p50),
            MAX_CALIBRATION_SPREAD,
          );
    if (!noisy && settledFlat !== undefined && "p50" in settledFlat) {
      for (const mapId of maps.filter(judgesEnv2)) {
        let retryMs = roundMs.get(mapId) ?? 0;
        await judgeWithRemeasures(
          async (attempt) => {
            const mine = rows.filter((row) => row.map === mapId);
            const walked = followed.filter((row) => row.map === mapId);
            if (attempt > 1) {
              const since = Date.now();
              // Legacy's windows join the ones before, so a pair that already
              // agreed is kept; env2's row is replaced, it is what is judged (#5097).
              for (const renderer of renderersOf(mapId)) {
                const fresh = await stillRow(mapId, renderer);
                const at = rows.indexOf(mine.find((row) => row.renderer === "env2") ?? fresh);
                if (renderer === "legacy") rows.push(fresh);
                else if (at < 0) throw new Error(`${mapId}: no env2 still row to replace`);
                else rows[at] = fresh;
              }
              for (const renderer of renderersOf(mapId)) {
                const fresh = await followRow(mapId, renderer);
                const at = followed.indexOf(walked.find((row) => row.renderer === "env2") ?? fresh);
                if (renderer === "legacy") followed.push(fresh);
                else if (at < 0) throw new Error(`${mapId}: no env2 walk to replace`);
                else followed[at] = fresh;
              }
              // A retry that cost more than the first round is the better guess at the next.
              retryMs = Math.max(retryMs, Date.now() - since);
            }
            const judged = env2Report(
              rows
                .filter((row) => row.map === mapId)
                .map((row) => ({ ...row, base: (row.before + row.after) / 2 })),
              followed.filter((row) => row.map === mapId),
              settledFlat.p50,
              false,
            );
            const failures = [
              ...judged.failures,
              ...mapFailures({
                maps: rows.filter((row) => row.map === mapId),
                followed: followed.filter((row) => row.map === mapId),
                flatP50: settledFlat.p50,
                maxRatio: MAX_RATIO,
                maxFollowRatio: MAX_FOLLOW_RATIO,
                maxSpread: MAX_CALIBRATION_SPREAD,
                ceilings: BENCH_CEILINGS,
              }),
            ];
            if ((judged.noisy.length > 0 || judged.stalls.length > 0) && failures.length === 0) {
              console.log(
                `re-measure ${mapId} env2 (${[...judged.noisy, ...judged.stalls].join("; ")})`,
              );
            }
            return { failures, noisy: judged.noisy, stalls: judged.stalls };
          },
          MAX_REMEASURES,
          () => mayRetry(mapId, retryMs),
        );
      }
    }
    timed("follow", followStart);
    const wholeRun = (Math.max(...windows) - Math.min(...windows)) / median(windows);
    console.log(
      `calibration windows p50 ms: ${windows.map((w) => w.toFixed(1)).join(", ")} (whole-run spread ${(wholeRun * 100).toFixed(0)} %, not gated)`,
    );
    const verdicts = verdict({
      maps: rows,
      maxRatio: MAX_RATIO,
      maxSpread: MAX_CALIBRATION_SPREAD,
      ceilings: BENCH_CEILINGS,
    });
    console.log("| map | frames | p50 ms | p95 ms | base ms | p50 / calibration |");
    console.log("|---|---|---|---|---|---|");
    for (const [i, row] of rows.entries()) {
      const v = verdicts[i];
      if (v === undefined) continue;
      console.log(
        `| ${row.mapId} | ${String(row.frames)} | ${row.p50.toFixed(1)} | ${row.p95.toFixed(1)} | ${v.base.toFixed(1)} | ${v.ratio.toFixed(2)}${v.ceiling === undefined ? "" : ` (ceiling ${v.ceiling.ratio.toFixed(1)}, #${String(v.ceiling.issue)})`}${CAPS_MS.some((cap) => Math.abs(row.p50 - cap) < CAP_TOLERANCE_MS) ? " (cap-bound)" : ""} |`,
      );
    }
    for (const v of verdicts) {
      if (v.noisy !== undefined) {
        console.error(v.noisy);
        noisy = true;
      }
      for (const failure of v.failures) {
        console.error(failure);
        failed = true;
      }
      if (!(v.base >= MIN_CALIBRATION_MS)) {
        throw new Error(
          `the calibration around ${v.mapId} is under ${String(MIN_CALIBRATION_MS)} ms, so it is bound by the frame-rate cap and the ratio would be meaningless`,
        );
      }
    }
    /** @type {(label: string, mapRows: { mapId: string, p50: number, passes: Record<string, number> }[]) => void} */
    const printPasses = (label, mapRows) => {
      console.log();
      console.log(
        `| ${label} | ${PASSES.map((pass) => `${pass} ms/frame`).join(" | ")} | passes % of p50 |`,
      );
      console.log(`|---|${PASSES.map(() => "---|").join("")}---|`);
      for (const row of mapRows) {
        const costs = PASSES.map((pass) => row.passes[pass] ?? 0);
        const share = costs.reduce((a, b) => a + b, 0) / row.p50;
        console.log(
          `| ${row.mapId} | ${costs.map((cost) => cost.toFixed(2)).join(" | ")} | ${(share * 100).toFixed(0)} % |`,
        );
      }
    };
    if (rows.length > 0) printPasses("passes (still)", rows);
    console.log();
    console.log(
      "| follow | frames | p50 ms | p95 ms | update p50 ms | render p50 ms | update share | snapshot p50 ms | snapshot p95 ms | snapshot jitter ms | host p50 ms | host p95 ms | waypoints | p50 / flat |",
    );
    console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
    const flatSamples = flats.map((row) => row.p50);
    const baseline =
      flats.length < 2 ? undefined : flatBaseline(flatSamples, MAX_CALIBRATION_SPREAD);
    const lastFlat = flats.at(-1);
    const flat =
      baseline !== undefined && "p50" in baseline && lastFlat !== undefined
        ? { ...lastFlat, p50: baseline.p50 }
        : undefined;
    if (baseline !== undefined && "noisy" in baseline) {
      console.error(
        `${FLAT_BASELINE}: the flat follow never held still (${flatSamples.map((p50) => p50.toFixed(1)).join(", ")} ms), so no map is judged against it`,
      );
      noisy = true;
    }
    for (const row of flat === undefined ? followed : [flat, ...followed]) {
      const ratio = flat === undefined ? Number.NaN : row.p50 / flat.p50;
      console.log(
        `| ${row.mapId} | ${String(row.frames)} | ${row.p50.toFixed(1)} | ${row.p95.toFixed(1)} | ${row.update.toFixed(1)} | ${row.render.toFixed(1)} | ${(row.share * 100).toFixed(0)} % | ${row.snapshotP50.toFixed(1)} | ${row.snapshotP95.toFixed(1)} | ${row.jitter.toFixed(1)} | ${row.hostP50.toFixed(1)} | ${row.hostP95.toFixed(1)} | ${String(row.reached)} | ${ratio.toFixed(2)} |`,
      );
      if (flat !== undefined && MAX_FOLLOW_RATIO !== undefined && !(ratio <= MAX_FOLLOW_RATIO)) {
        console.error(
          `${row.mapId}: p50 is ${ratio.toFixed(2)}× the flat baseline's walked, over ${String(MAX_FOLLOW_RATIO)}×`,
        );
        failed = true;
      }
    }
    if (flats.length > 0)
      console.log(`flat samples: ${flatSamples.map((p50) => p50.toFixed(1)).join(", ")} ms`);
    printPasses("passes (follow)", flat === undefined ? followed : [flat, ...followed]);
    if (rows.some((row) => judgesEnv2(row.map))) {
      const report = env2Report(
        rows
          .map((row, i) => ({ ...row, base: verdicts[i]?.base ?? Number.NaN }))
          .filter((row) => judgesEnv2(row.map)),
        followed.filter((row) => judgesEnv2(row.map)),
        flat?.p50,
      );
      for (const failure of [...report.failures, ...report.stalls]) {
        console.error(failure);
        failed = true;
      }
      for (const reason of report.noisy) {
        console.error(reason);
        noisy = true;
      }
    }
  }
} finally {
  await browser?.close();
  served?.stop();
}
// BENCH_REPORT_ONLY (the hosted perf bench, #3368): a ratio breach is printed
// above and does not fail the run, so the table still reaches the report.
// ci.yml, which enforces the ceilings, does not set it. A crash still fails.
// Exit 75 means the runner was too noisy to judge: a rerun is the remedy (#3503).
process.exitCode = exitCode({
  breach: failed,
  noisy,
  unsettled,
  reportOnly: process.env.BENCH_REPORT_ONLY !== undefined,
});
