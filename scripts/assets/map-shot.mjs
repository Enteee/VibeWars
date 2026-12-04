#!/usr/bin/env node
/**
 * `node scripts/assets/map-shot.mjs <map-id> <out-dir>`: a whole map as
 * the player sees it in game (#4664), for the per-map playthroughs of
 * #3975. Not part of CI: a developer tool. Wrap it in `company heavy`.
 *
 * Builds the static client (the render bench's build, whose `?map-shot=`
 * hook draws a map with nobody on it), serves it, and opens the map in
 * Chromium at 1280×720 at the default camera (640), with full lighting,
 * every layer and its decor. Time is stepped and starts at 0, so two runs
 * draw the same moment and a shot before a fix compares with one after.
 * It writes:
 *
 *   <map-id>-grid-<r>-<c>.png  the camera's view, tiled over the whole map
 *                              in camera-sized cells overlapping by 10%
 *   <map-id>-overview.png      the same cells, shot again without the screen
 *                              vignette so no seam shows, stitched, at most
 *                              1600 px wide or tall
 *
 *   --at <x>,<y>  instead, one shot centred on that world point:
 *                 <map-id>-at-<x>-<y>.png
 *   --url <url>   shoot a client already served there, built with
 *                 VIBEWARS_BENCH_REFERENCE=1 and VITE_VIBEWARS_SPLASH=off
 *
 * Browser: VIBEWARS_CHROMIUM (as for e2e), else Playwright's own.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";

import { serveClient } from "../lib/serve-client.mjs";

/* global document, Image, window -- in page.evaluate, which runs in the page */

/**
 * What the client's `?map-shot=` puts on `window.__mapShot`
 * (`apps/web/src/dev/scene.ts`), and `?capture=step`'s frame step.
 *
 * @typedef {{ width: number, height: number, zoom: number, lookAt: (x: number, y: number) => void, setScreenVignette: (shown: boolean) => void }} MapShotHook
 * @typedef {(frames: number) => Promise<void>} CaptureStep
 */

const PORT = 4323;
const VIEWPORT = { width: 1280, height: 720 };
/** Of a cell, what the next one repeats. */
const OVERLAP = 0.1;
/** The overview's longer side, px. */
const OVERVIEW_MAX = 1600;
/** Frames drawn after the camera moves, before the shot: the draw reaches the canvas. */
const SETTLE_FRAMES = 4;

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: { at: { type: "string" }, url: { type: "string" } },
});
const [mapId, outDir] = positionals;
if (mapId === undefined || outDir === undefined || positionals.length > 2) {
  console.error(
    "usage: node scripts/assets/map-shot.mjs <map-id> <out-dir> [--at x,y] [--url url]",
  );
  process.exit(2);
}
/** @type {{ x: number, y: number } | undefined} */
const at = options.at === undefined ? undefined : point(options.at);

/**
 * `x,y` as a world point; anything else ends the run.
 *
 * @param {string} text
 */
function point(text) {
  const [x, y, ...rest] = text.split(",").map(Number);
  if (
    x === undefined ||
    y === undefined ||
    rest.length > 0 ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    console.error(`--at wants x,y in world units, not ${text}`);
    process.exit(2);
  }
  return { x, y };
}

/**
 * The centres of `count` cells `view` long along a side `length` long, the
 * first and last flush with its ends; one centred cell if the view covers it.
 *
 * @param {number} length
 * @param {number} view
 * @returns {number[]}
 */
function centres(length, view) {
  if (length <= view) {
    return [length / 2];
  }
  const step = view * (1 - OVERLAP);
  const count = Math.ceil((length - view) / step) + 1;
  return Array.from({ length: count }, (_, i) => Math.min(view / 2 + i * step, length - view / 2));
}

/**
 * Point the camera at `x`, `y`, draw, and shoot the canvas, to `file` if
 * given. `vignette` false leaves the screen vignette off: an overview's
 * cell, which would otherwise darken along every seam.
 *
 * @param {import("@playwright/test").Page} page
 * @param {{ x: number, y: number, vignette: boolean }} view
 * @param {string} [file]
 * @returns {Promise<Buffer>}
 */
async function shoot(page, view, file) {
  await page.evaluate(
    async ({ x, y, vignette, frames }) => {
      /** @type {unknown} */
      const hook = Reflect.get(window, "__mapShot");
      /** @type {unknown} */
      const step = Reflect.get(window, "__captureStep");
      /** @type {MapShotHook} */ (hook).setScreenVignette(vignette);
      /** @type {MapShotHook} */ (hook).lookAt(x, y);
      await /** @type {CaptureStep} */ (step)(frames);
    },
    { ...view, frames: SETTLE_FRAMES },
  );
  return page.screenshot(file === undefined ? {} : { path: file });
}

/**
 * The tiles drawn onto one canvas, each where its camera looked, scaled to
 * `scale`; returns the PNG. Drawn in a blank page: Chromium has the decoder.
 *
 * @param {import("@playwright/test").BrowserContext} context
 * @param {{ png: Buffer, left: number, top: number }[]} tiles  `left`, `top` in px on the canvas
 * @param {{ width: number, height: number, scale: number }} size  the stitched canvas, px, and its scale
 * @returns {Promise<Buffer>}
 */
async function stitch(context, tiles, size) {
  const page = await context.newPage();
  const sources = tiles.map((tile) => ({
    url: `data:image/png;base64,${tile.png.toString("base64")}`,
    left: tile.left,
    top: tile.top,
  }));
  const data = await page.evaluate(
    /** @param {{ all: { url: string, left: number, top: number }[], width: number, height: number, cell: { width: number, height: number } }} input */
    async ({ all, width, height, cell }) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const draw = canvas.getContext("2d");
      if (draw === null) {
        throw new Error("no 2d canvas");
      }
      draw.imageSmoothingQuality = "high";
      for (const source of all) {
        const image = new Image();
        image.src = source.url;
        await image.decode();
        draw.drawImage(image, source.left, source.top, cell.width, cell.height);
      }
      return canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
    },
    {
      all: sources,
      width: size.width,
      height: size.height,
      cell: { width: VIEWPORT.width * size.scale, height: VIEWPORT.height * size.scale },
    },
  );
  await page.close();
  return Buffer.from(data, "base64");
}

const served =
  options.url === undefined
    ? await serveClient({
        port: PORT,
        name: "map-shot",
        // The bench's build carries the `?map-shot=` hook; no splash in the way.
        env: { VIBEWARS_BENCH_REFERENCE: "1", VITE_VIBEWARS_SPLASH: "off" },
        waitSeconds: 300,
      })
    : undefined;
const url = options.url ?? served?.url;
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
try {
  fs.mkdirSync(outDir, { recursive: true });
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  const page = await context.newPage();
  /** @type {Error | undefined} */
  let failed;
  page.on("pageerror", (error) => {
    failed = error;
  });
  const query = new URLSearchParams({
    "map-shot": mapId,
    capture: "step",
    "capture-at": "0",
    lighting: "full",
  });
  await page.goto(`${String(url)}?${query.toString()}`);
  for (let waited = 0; ; waited += 250) {
    if (failed !== undefined) {
      throw new Error(`map ${mapId} did not draw (is it a map id?): ${failed.message}`);
    }
    if (await page.evaluate(() => Reflect.get(window, "__mapShot") !== undefined)) {
      break;
    }
    if (waited > 120_000) {
      throw new Error(`map ${mapId} did not draw in 120 s`);
    }
    await page.waitForTimeout(250);
  }
  const map = await page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__mapShot");
    const hook = /** @type {MapShotHook} */ (shown);
    return { width: hook.width, height: hook.height, zoom: hook.zoom };
  });
  if (at !== undefined) {
    const file = path.join(outDir, `${mapId}-at-${String(at.x)}-${String(at.y)}.png`);
    await shoot(page, { ...at, vignette: true }, file);
    console.log(file);
  } else {
    const view = { width: VIEWPORT.width / map.zoom, height: VIEWPORT.height / map.zoom };
    const columns = centres(map.width, view.width);
    const rows = centres(map.height, view.height);
    const scale = Math.min(1, OVERVIEW_MAX / Math.max(map.width * map.zoom, map.height * map.zoom));
    const tiles = [];
    for (const [r, y] of rows.entries()) {
      for (const [c, x] of columns.entries()) {
        const file = path.join(outDir, `${mapId}-grid-${String(r)}-${String(c)}.png`);
        await shoot(page, { x, y, vignette: true }, file);
        const png = await shoot(page, { x, y, vignette: false });
        tiles.push({ png, x: x - view.width / 2, y: y - view.height / 2 });
        console.log(file);
      }
    }
    // A map narrower than the view puts its one column left of 0.
    const left = Math.min(0, ...tiles.map((tile) => tile.x));
    const top = Math.min(0, ...tiles.map((tile) => tile.y));
    const px = map.zoom * scale;
    const size = {
      width: Math.round(
        (Math.max(map.width, ...tiles.map((tile) => tile.x + view.width)) - left) * px,
      ),
      height: Math.round(
        (Math.max(map.height, ...tiles.map((tile) => tile.y + view.height)) - top) * px,
      ),
      scale,
    };
    const placed = tiles.map((tile) => ({
      png: tile.png,
      left: (tile.x - left) * px,
      top: (tile.y - top) * px,
    }));
    const overview = path.join(outDir, `${mapId}-overview.png`);
    fs.writeFileSync(overview, await stitch(context, placed, size));
    console.log(overview);
  }
} finally {
  await browser?.close();
  served?.stop();
}
