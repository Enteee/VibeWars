#!/usr/bin/env node
/**
 * `node scripts/assets/map-shot.mjs <map-id> <out-dir>`: a whole map as
 * the player sees it in game (#4664), for the per-map playthroughs of
 * #3975. Not part of CI: a developer tool. Wrap it in `company heavy`.
 *
 * Builds the static client (the render bench's build, whose `?map-shot=`
 * hook draws a map with nobody on it), serves it, and opens the map in
 * Chromium at 1280×720, with full lighting, every layer and its decor.
 * Time is stepped and starts at 0, so two runs draw the same moment and a
 * shot before a fix compares with one after. Each file is named for its
 * camera step, <zoom>: close (460 world units tall), near (640, where a
 * match starts) or wide (860), the camera's own steps and its limits. It
 * writes, at each zoom:
 *
 *   <map-id>-<zoom>-grid-<r>-<c>.png  the camera's view, tiled over the whole
 *                              map in camera-sized cells overlapping by 10%
 *   <map-id>-<zoom>-overview.png  the same cells, shot again without the
 *                              screen vignette so no seam shows, stitched,
 *                              at most 1600 px wide or tall
 *
 *   --at <x>,<y>  instead, one shot centred on that world point:
 *                 <map-id>-<zoom>-at-<x>-<y>.png
 *   --zoom <list> the camera steps to shoot, comma separated, or all;
 *                 near without it
 *   --combat      instead, the shot during a fight (#4923): a bot match on
 *                 the map, its own rules and objectives, a warrior, ranger,
 *                 elementalist and monk a side on starter builds, seeded
 *                 by the map, played from --tick to the first tick whose
 *                 fight has a shot in the air, a telegraph (a ward or a
 *                 cast) and an objective within the close camera's view,
 *                 and shot centred on its two closest foes, or on --at:
 *                 <map-id>-combat-<zoom>.png. It stops with an error when
 *                 the match ends, or two minutes pass, with none. The same
 *                 tick draws the same frame; the point, the tick and what
 *                 is in frame are printed, for a --at shot of the same
 *                 place without the fight
 *   --tick <n>    the fight's earliest sim tick, 20 a second; 400 (20 s)
 *                 without it
 *   --renderer legacy|env2  which map renderer draws; legacy without it.
 *                 env2 is Map Rendering 2.0's (#4925), and fails until it exists
 *   --compare     each shot by both renderers, side by side, legacy left,
 *                 at most 1600 px wide: <map-id>[-combat]-compare-<zoom>.png
 *                 (the overview's, without --at or --combat)
 *   --reduced-motion  shot as a player who asks the system for reduced
 *                 motion sees it; every file name gains -still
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
import { DEFAULT_ZOOM, compareLayout, zoomList } from "./map-shot-lib.mjs";

/* global document, Image, window -- in page.evaluate, which runs in the page */

/**
 * What the client's `?map-shot=` puts on `window.__mapShot`
 * (`apps/web/src/dev/scene.ts`), and `?capture=step`'s frame step.
 * @typedef {{ name: string, zoom: number }} Zoom
 * @typedef {{ x: number, y: number }} Point
 * @typedef {Point & { tick: number, projectiles: number, telegraphs: number, objective: string | undefined }} Fight
 * @typedef {{ width: number, height: number, zooms: Zoom[], lead: number, lookAt: (x: number, y: number, zoom: number) => void, setScreenVignette: (shown: boolean) => void, baking: () => boolean, fight: () => Fight | undefined }} MapShotHook
 * @typedef {(frames: number) => Promise<void>} CaptureStep
 */

const PORT = 4323;
const VIEWPORT = { width: 1280, height: 720 };
/** Of a cell, what the next one repeats. */
const OVERLAP = 0.1;
/** The overview's, and a comparison's, longer side, px. */
const OVERVIEW_MAX = 1600;
/** Frames drawn after the camera moves, before the shot: the draw reaches the canvas. */
const SETTLE_FRAMES = 4;
/** The fight search's first tick without `--tick`: 20 s in, as the teams meet. */
const DEFAULT_TICK = 400;
const RENDERERS = ["legacy", "env2"];

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    at: { type: "string" },
    url: { type: "string" },
    zoom: { type: "string", default: DEFAULT_ZOOM },
    combat: { type: "boolean", default: false },
    tick: { type: "string", default: String(DEFAULT_TICK) },
    renderer: { type: "string", default: "legacy" },
    compare: { type: "boolean", default: false },
    "reduced-motion": { type: "boolean", default: false },
  },
});
const [mapArg, outArg] = positionals;
if (mapArg === undefined || outArg === undefined || positionals.length > 2) {
  console.error(
    "usage: node scripts/assets/map-shot.mjs <map-id> <out-dir> [--at x,y] [--zoom close,near,wide|all]" +
      " [--combat [--tick n]] [--renderer legacy|env2] [--compare] [--reduced-motion] [--url url]",
  );
  process.exit(2);
}
const mapId = mapArg;
const outDir = outArg;
/** @type {Point | undefined} */
const at = options.at === undefined ? undefined : point(options.at);
const zooms = attempt(() => zoomList(options.zoom));
const tick = Number(options.tick);
if (!Number.isInteger(tick) || tick < 0) {
  console.error(`--tick wants a sim tick, a whole number, not ${options.tick}`);
  process.exit(2);
}
if (!RENDERERS.includes(options.renderer)) {
  console.error(`--renderer wants ${RENDERERS.join(" or ")}, not ${options.renderer}`);
  process.exit(2);
}
/** @type {string[]} */
const renderers = options.compare ? RENDERERS : [options.renderer];
if (renderers.includes("env2")) {
  // Map Rendering 2.0's renderer (#4925): the client has only the legacy one yet.
  console.error(
    "--renderer env2 and --compare need Map Rendering 2.0's renderer (#4925), not built yet",
  );
  process.exit(2);
}
/** Every file name ends so: `-still` for a reduced-motion shot. */
const still = options["reduced-motion"] ? "-still" : "";

/**
 * `run`'s result; its error's message ends the run.
 *
 * @template T
 * @param {() => T} run
 * @returns {T}
 */
function attempt(run) {
  try {
    return run();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(2);
  }
}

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
 * Point the camera at `x`, `y` at `zoom`, draw, and shoot the canvas, to
 * `file` if given. `vignette` false leaves the screen vignette off: an
 * overview's cell, which would otherwise darken along every seam.
 *
 * @param {import("@playwright/test").Page} page
 * @param {{ x: number, y: number, zoom: number, vignette: boolean }} view
 * @param {string} [file]
 * @returns {Promise<Buffer>}
 */
async function shoot(page, view, file) {
  await page.evaluate(
    async ({ x, y, zoom, vignette, frames }) => {
      /** @type {unknown} */
      const hook = Reflect.get(window, "__mapShot");
      /** @type {unknown} */
      const step = Reflect.get(window, "__captureStep");
      /** @type {MapShotHook} */ (hook).setScreenVignette(vignette);
      /** @type {MapShotHook} */ (hook).lookAt(x, y, zoom);
      await /** @type {CaptureStep} */ (step)(frames);
    },
    { ...view, frames: SETTLE_FRAMES },
  );
  return page.screenshot(file === undefined ? {} : { path: file });
}

/**
 * The tiles drawn onto one canvas `size` px, each `cell` px at its `left`,
 * `top`; returns the PNG. Drawn in a blank page: Chromium has the decoder.
 *
 * @param {import("@playwright/test").BrowserContext} context
 * @param {{ png: Buffer, left: number, top: number }[]} tiles
 * @param {{ width: number, height: number }} size
 * @param {{ width: number, height: number }} cell
 * @returns {Promise<Buffer>}
 */
async function stitch(context, tiles, size, cell) {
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
    { all: sources, width: size.width, height: size.height, cell },
  );
  await page.close();
  return Buffer.from(data, "base64");
}

/**
 * Opens map `mapId` drawn by `renderer`, a fight on it played to `fightTick`
 * if given, and waits for its hook; returns the map's size and zooms.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} renderer
 * @param {number} [fightTick]
 * @returns {Promise<{ width: number, height: number, zooms: Zoom[], lead: number }>}
 */
async function open(page, renderer, fightTick) {
  /** @type {Error | undefined} */
  let failed;
  const onError = (/** @type {Error} */ error) => {
    failed = error;
  };
  page.on("pageerror", onError);
  const query = new URLSearchParams({
    "map-shot": mapId,
    renderer,
    capture: "step",
    "capture-at": "0",
    lighting: "full",
    ...(fightTick === undefined ? {} : { combat: String(fightTick) }),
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
  page.off("pageerror", onError);
  await baked(page);
  return page.evaluate(() => {
    /** @type {unknown} */
    const shown = Reflect.get(window, "__mapShot");
    const hook = /** @type {MapShotHook} */ (shown);
    return { width: hook.width, height: hook.height, zooms: hook.zooms, lead: hook.lead };
  });
}

/**
 * Waits for the opened map's figures and held items to bake: they bake in
 * timer tasks, so a frame stepped before they are done would show a
 * weapon on one run and not on the next.
 *
 * @param {import("@playwright/test").Page} page
 */
async function baked(page) {
  for (let waited = 0; ; waited += 100) {
    const baking = await page.evaluate(() => {
      /** @type {unknown} */
      const hook = Reflect.get(window, "__mapShot");
      return /** @type {MapShotHook} */ (hook).baking();
    });
    if (!baking) {
      return;
    }
    if (waited > 60_000) {
      throw new Error(`map ${mapId}'s figures did not bake in 60 s`);
    }
    await page.waitForTimeout(100);
  }
}

/**
 * The camera step `name` names on the opened map.
 *
 * @param {{ zooms: Zoom[] }} map
 * @param {string} name
 */
function zoomNamed(map, name) {
  const found = map.zooms.find((each) => each.name === name);
  if (found === undefined) {
    throw new Error(`the client has no ${name} zoom`);
  }
  return found.zoom;
}

/**
 * The fight at `tick` at zoom `name`, centred on `at` or on its two
 * closest foes: one PNG.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} renderer
 * @param {string} name
 * @returns {Promise<Buffer>}
 */
async function fightShot(page, renderer, name) {
  // Loaded afresh for every zoom: each shot is the same frame of the fight.
  const map = await open(page, renderer, tick);
  await page.evaluate(async (frames) => {
    /** @type {unknown} */
    const step = Reflect.get(window, "__captureStep");
    await /** @type {CaptureStep} */ (step)(frames);
  }, map.lead);
  const fight = await page.evaluate(() => {
    /** @type {unknown} */
    const hook = Reflect.get(window, "__mapShot");
    return /** @type {MapShotHook} */ (hook).fight();
  });
  if (fight === undefined) {
    throw new Error(`nobody fights on ${mapId} at tick ${String(tick)}: try another --tick`);
  }
  const holds = `${String(fight.projectiles)} in the air, ${String(fight.telegraphs)} telegraphs, objective ${fight.objective ?? "none"}`;
  const full = fight.projectiles > 0 && fight.telegraphs > 0 && fight.objective !== undefined;
  if (full || at !== undefined) {
    console.log(
      `fight at ${String(Math.round(fight.x))},${String(Math.round(fight.y))}, tick ${String(fight.tick)}: ${holds}`,
    );
  } else {
    throw new Error(
      `no fight on ${mapId} from tick ${String(tick)} has a shot in the air, a telegraph and an objective in frame (at tick ${String(fight.tick)}: ${holds}): try another --tick, or --at`,
    );
  }
  const shot = await shoot(page, { ...(at ?? fight), zoom: zoomNamed(map, name), vignette: true });
  const late = await page.evaluate(() => {
    /** @type {unknown} */
    const hook = Reflect.get(window, "__mapShot");
    return /** @type {MapShotHook} */ (hook).baking();
  });
  if (late) {
    console.warn(`a figure was still baking at the ${name} shot: it may differ run to run`);
  }
  return shot;
}

/**
 * The map at zoom `name` from `renderer`: one shot at `at`, or the grid's
 * cells and their stitched overview. Writes the files; returns the shot,
 * or the overview, for a comparison.
 *
 * @param {import("@playwright/test").Page} page
 * @param {import("@playwright/test").BrowserContext} context
 * @param {string} renderer
 * @param {string} name
 * @returns {Promise<Buffer>}
 */
async function mapShot(page, context, renderer, name) {
  const map = await open(page, renderer);
  const zoom = zoomNamed(map, name);
  const prefix = path.join(outDir, `${mapId}-${name}`);
  if (at !== undefined) {
    const file = `${prefix}-at-${String(at.x)}-${String(at.y)}${still}.png`;
    const png = await shoot(page, { ...at, zoom, vignette: true }, file);
    console.log(file);
    return png;
  }
  const view = { width: VIEWPORT.width / zoom, height: VIEWPORT.height / zoom };
  const columns = centres(map.width, view.width);
  const rows = centres(map.height, view.height);
  const scale = Math.min(1, OVERVIEW_MAX / Math.max(map.width * zoom, map.height * zoom));
  const tiles = [];
  for (const [r, y] of rows.entries()) {
    for (const [c, x] of columns.entries()) {
      const file = `${prefix}-grid-${String(r)}-${String(c)}${still}.png`;
      await shoot(page, { x, y, zoom, vignette: true }, file);
      const png = await shoot(page, { x, y, zoom, vignette: false });
      tiles.push({ png, x: x - view.width / 2, y: y - view.height / 2 });
      console.log(file);
    }
  }
  // A map narrower than the view puts its one column left of 0.
  const left = Math.min(0, ...tiles.map((tile) => tile.x));
  const top = Math.min(0, ...tiles.map((tile) => tile.y));
  const px = zoom * scale;
  const size = {
    width: Math.round(
      (Math.max(map.width, ...tiles.map((tile) => tile.x + view.width)) - left) * px,
    ),
    height: Math.round(
      (Math.max(map.height, ...tiles.map((tile) => tile.y + view.height)) - top) * px,
    ),
  };
  const placed = tiles.map((tile) => ({
    png: tile.png,
    left: (tile.x - left) * px,
    top: (tile.y - top) * px,
  }));
  const cell = { width: VIEWPORT.width * scale, height: VIEWPORT.height * scale };
  const overview = `${prefix}-overview${still}.png`;
  const png = await stitch(context, placed, size, cell);
  fs.writeFileSync(overview, png);
  console.log(overview);
  return png;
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
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: options["reduced-motion"] ? "reduce" : "no-preference",
  });
  const page = await context.newPage();
  for (const name of zooms) {
    /** @type {Buffer[]} */
    const shots = [];
    for (const renderer of renderers) {
      if (options.combat) {
        const png = await fightShot(page, renderer, name);
        if (!options.compare) {
          const file = path.join(outDir, `${mapId}-combat-${name}${still}.png`);
          fs.writeFileSync(file, png);
          console.log(file);
        }
        shots.push(png);
      } else {
        shots.push(await mapShot(page, context, renderer, name));
      }
    }
    if (options.compare) {
      const [first] = shots;
      if (first === undefined) {
        throw new Error("no shot to compare");
      }
      const { width, height } = await page.evaluate(
        async (source) => {
          const image = new Image();
          image.src = source;
          await image.decode();
          return { width: image.naturalWidth, height: image.naturalHeight };
        },
        `data:image/png;base64,${first.toString("base64")}`,
      );
      const layout = compareLayout(width, height, OVERVIEW_MAX);
      const tiles = shots.map((png, side) => ({ png, left: layout.lefts[side] ?? 0, top: 0 }));
      const file = path.join(
        outDir,
        `${mapId}${options.combat ? "-combat" : ""}-compare-${name}${still}.png`,
      );
      fs.writeFileSync(file, await stitch(context, tiles, layout, layout.cell));
      console.log(file);
    }
  }
} finally {
  await browser?.close();
  served?.stop();
}
