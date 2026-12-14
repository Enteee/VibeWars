#!/usr/bin/env node
/**
 * `node scripts/assets/character-sheet.mjs <look>[,<look>] <out-dir>`: the
 * comparison images Character Rendering 2.0 judges a look by (#4911, epic
 * #4910 §11), from the game's own renderer. Not part of CI: a developer
 * tool. Wrap it in `company heavy`.
 *
 * A look id is `<primary>[/<secondary>]`, then any of `+<height>`
 * (short, average, tall), `+<build>` (lean, average, heavy), `+cape`, `+emblem`
 * (a guild emblem and a trim frame on that cape, #5121),
 * and a weapon id and an off-hand (`+sword+shield`, #4919) held instead
 * of the starter build's: `dervish`, `warrior/monk+tall+heavy+cape`,
 * `dervish+sword+shield`. Unnamed, the body is average
 * and wears no cape. A bare humanoid creature look id (`guard`, `guild-lord`,
 * `priest`, `ghostly-hero`, #5220) is that creature as a match draws it, with
 * no tag or secondary. The body colour is always the team's: every shot has
 * both. It is what `stackLookKey` takes, and `parseLookId` reads it
 * (`apps/web/src/dev/character-sheet.ts`).
 *
 * Builds the static client (the render bench's build, whose
 * `?character-sheet=` hook stands looks on a map and pins their poses),
 * serves it, and shoots it in Chromium at 1280×720 with full lighting.
 * Time is stepped from 0, so two runs draw the same frames. Every figure
 * is a body of the match renderer: its atlas frame, mirrored where the
 * game mirrors it, its cape, what it holds, the light at its feet. For
 * each look, in `<out-dir>/<look-id>/` (`/` and `+` as `-`):
 *
 *   sheet.png        all 16 headings (rows) by stand, contact-a, pass-a and
 *                    cast (columns), ally then foe, at game zoom
 *   four.png         front, three-quarter, side and back, ally and foe, at 3×
 *   silhouette.png   the same four, flat black, ally (§8 "silhouette first")
 *   zoom-light.png   at game zoom beside today's Warrior, ally and foe,
 *   zoom-dark.png    walking, then casting, on a light and a dark floor
 *
 * and with two or three looks, `<out-dir>/compare.png`: their `four` side
 * by side.
 * Every image is at most 800 px a side.
 *
 *   --light <map>  the light floor, default frozen-crossing
 *   --dark <map>   the dark floor, default hollow-deep
 *   --url <url>    shoot a client already served there, built with
 *                  VIBEWARS_BENCH_REFERENCE=1 and VITE_VIBEWARS_SPLASH=off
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
 * What the client's `?character-sheet=` puts on `window.__characterSheet`
 * (`apps/web/src/dev/scene.ts`), and `?capture=step`'s frame step.
 *
 * @typedef {"stand" | "contact-a" | "pass-a" | "cast"} SheetPose
 * @typedef {{ look: string, team: "ally" | "enemy", dx: number, dy: number, bucket: number, pose: SheetPose }} SheetFigure
 * @typedef {{ row: number, column: number, bucket: number, pose: SheetPose, team: "ally" | "enemy" }} SheetCell
 * @typedef {{ cell: { width: number, height: number, feetY: number }, rows: number, columns: number, cells: SheetCell[] }} SheetLayout
 * @typedef {{ zoom: number, four: readonly { name: string, bucket: number }[], layout: (ids: string[]) => SheetLayout, stage: (figures: SheetFigure[], zoom: number, walk: number | undefined) => void, setFill: (colour: number | undefined) => void, setScreenVignette: (shown: boolean) => void, baking: () => boolean }} CharacterSheetHook
 * @typedef {(frames: number) => Promise<void>} CaptureStep
 * @typedef {{ x: number, y: number, width: number, height: number }} Clip
 */

const PORT = 4324;
const VIEWPORT = { width: 1280, height: 720 };
/** The longest side of any image written, px. */
const MAX_SIDE = 800;
/** Frames drawn after a stage, before the shot: the draw reaches the canvas. */
const SETTLE_FRAMES = 4;
/** Frames a stage may step while its tiles and figures bake, before it gives up. */
const BAKE_FRAMES = 600;
/** Frames a walking stage strides before its shot: a third of a second. */
const WALK_FRAMES = 20;
/** `four`'s and `silhouette`'s zoom, times the game's. */
const CLOSE_UP = 3;
/** The heading a walking stage walks: towards the camera, three-quarters on. */
const WALK_BUCKET = 2;
/** Pixels round every cell of a composed image, and the room a label takes. */
const GAP = 4;
const LABEL = 16;

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    light: { type: "string", default: "frozen-crossing" },
    dark: { type: "string", default: "hollow-deep" },
    url: { type: "string" },
  },
});
const [lookList, outDir] = positionals;
if (lookList === undefined || outDir === undefined || positionals.length > 2) {
  console.error(
    "usage: node scripts/assets/character-sheet.mjs <look>[,<look>[,<look>]] <out-dir> [--light map] [--dark map] [--url url]",
  );
  process.exit(2);
}
const looks = lookList.split(",").filter((id) => id !== "");
if (looks.length === 0 || looks.length > 3) {
  console.error("one look, or two or three to compare");
  process.exit(2);
}

/**
 * `id` as a directory name.
 *
 * @param {string} id
 */
function slug(id) {
  return id.replaceAll(/[/+]/g, "-");
}

/**
 * Stand `figures` and shoot `clip` of the canvas round the stage's centre,
 * `clip` in px from it. A walking stage strides first.
 *
 * @param {import("@playwright/test").Page} page
 * @param {{ figures: SheetFigure[], zoom: number, walk?: number, fill?: number }} stage
 * @param {Clip} clip
 * @returns {Promise<Buffer>}
 */
async function shoot(page, stage, clip) {
  await page.evaluate(
    async ({ figures, zoom, walk, fill, settle, frames, most }) => {
      /** @type {unknown} */
      const hook = Reflect.get(window, "__characterSheet");
      /** @type {unknown} */
      const captureStep = Reflect.get(window, "__captureStep");
      const sheet = /** @type {CharacterSheetHook} */ (hook);
      const step = /** @type {CaptureStep} */ (captureStep);
      // Map 2.0 tiles bake a few a frame and figures in timer tasks: a shot
      // before they are done is black ground, or a body missing.
      const baked = async () => {
        for (let stepped = 0; sheet.baking(); stepped += 1) {
          if (stepped > most) {
            throw new Error(`the stage still baked after ${String(most)} frames`);
          }
          await new Promise((resolve) => setTimeout(resolve, 10));
          await step(1);
        }
      };
      sheet.setScreenVignette(false);
      sheet.setFill(fill);
      // Baked standing first, so a walk strides the same frames every run.
      sheet.stage(figures, zoom, undefined);
      await step(settle);
      await baked();
      if (walk !== undefined) {
        sheet.stage(figures, zoom, walk);
        await step(frames);
        await baked();
      }
    },
    {
      figures: stage.figures,
      zoom: stage.zoom,
      walk: stage.walk,
      fill: stage.fill,
      settle: SETTLE_FRAMES,
      frames: WALK_FRAMES,
      most: BAKE_FRAMES,
    },
  );
  return page.screenshot({
    clip: {
      x: Math.round(VIEWPORT.width / 2 + clip.x),
      y: Math.round(VIEWPORT.height / 2 + clip.y),
      width: Math.round(clip.width),
      height: Math.round(clip.height),
    },
  });
}

/**
 * `rows` of shots, each row's label on its left and each column's over
 * the first, onto one canvas scaled to at most `MAX_SIDE`; returns the
 * PNG. Drawn in a blank page: Chromium has the decoder.
 *
 * @param {import("@playwright/test").BrowserContext} context
 * @param {{ label: string, shots: Buffer[] }[]} rows  every shot of a row as tall, every column as wide
 * @param {string[]} columns
 * @param {{ width: number, height: number }} cell  a shot's size, px
 * @returns {Promise<Buffer>}
 */
async function compose(context, rows, columns, cell) {
  const page = await context.newPage();
  const data = await page.evaluate(
    async ({ all, heads, size, gap, label, max }) => {
      const left = 7 * label;
      const width = left + heads.length * (size.width + gap) + gap;
      const height = label + all.length * (size.height + gap) + gap;
      const scale = Math.min(1, max / Math.max(width, height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const draw = canvas.getContext("2d");
      if (draw === null) {
        throw new Error("no 2d canvas");
      }
      draw.scale(scale, scale);
      draw.imageSmoothingQuality = "high";
      draw.fillStyle = "#1b1b1f";
      draw.fillRect(0, 0, width, height);
      draw.fillStyle = "#e6e6e6";
      draw.font = `${String(label - 4)}px sans-serif`;
      draw.textBaseline = "middle";
      heads.forEach((head, c) => {
        draw.fillText(head, left + gap + c * (size.width + gap), label / 2, size.width);
      });
      for (const [r, row] of all.entries()) {
        const top = label + gap + r * (size.height + gap);
        draw.fillText(row.label, gap, top + size.height / 2, left - 2 * gap);
        for (const [c, url] of row.urls.entries()) {
          const image = new Image();
          image.src = url;
          await image.decode();
          draw.drawImage(image, left + gap + c * (size.width + gap), top, size.width, size.height);
        }
      }
      return canvas.toDataURL("image/png").slice("data:image/png;base64,".length);
    },
    {
      all: rows.map((row) => ({
        label: row.label,
        urls: row.shots.map((png) => `data:image/png;base64,${png.toString("base64")}`),
      })),
      heads: columns,
      size: cell,
      gap: GAP,
      label: LABEL,
      max: MAX_SIDE,
    },
  );
  await page.close();
  return Buffer.from(data, "base64");
}

/**
 * Open the stage on map `mapId` and wait for its hook.
 *
 * @param {import("@playwright/test").BrowserContext} context
 * @param {string} url
 * @param {string} mapId
 * @returns {Promise<{ page: import("@playwright/test").Page, zoom: number, four: { name: string, bucket: number }[], layout: SheetLayout }>}
 */
async function open(context, url, mapId) {
  const page = await context.newPage();
  /** @type {Error | undefined} */
  let failed;
  page.on("pageerror", (error) => {
    failed = error;
  });
  const query = new URLSearchParams({
    "character-sheet": mapId,
    looks: looks.join(","),
    capture: "step",
    "capture-at": "0",
    lighting: "full",
  });
  await page.goto(`${url}?${query.toString()}`);
  for (let waited = 0; ; waited += 250) {
    if (failed !== undefined) {
      throw new Error(`the stage on ${mapId} did not draw: ${failed.message}`);
    }
    if (await page.evaluate(() => Reflect.get(window, "__characterSheet") !== undefined)) {
      break;
    }
    if (waited > 120_000) {
      throw new Error(`the stage on ${mapId} did not draw in 120 s`);
    }
    await page.waitForTimeout(250);
  }
  const shown = await page.evaluate((ids) => {
    /** @type {unknown} */
    const hook = Reflect.get(window, "__characterSheet");
    const sheet = /** @type {CharacterSheetHook} */ (hook);
    return { zoom: sheet.zoom, four: [...sheet.four], layout: sheet.layout(ids) };
  }, looks);
  return { page, ...shown };
}

/**
 * A row of `count` cells `width` apart, centred on the stage: each one's
 * offset from its centre, world units.
 *
 * @param {number} count
 * @param {number} width
 */
function across(count, width) {
  return Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * width);
}

/**
 * The clip round a row of `count` cells of `cell`, at `zoom`, px from
 * the canvas centre, which is the feet of the row.
 *
 * @param {number} count
 * @param {SheetLayout["cell"]} cell
 * @param {number} zoom
 * @returns {Clip}
 */
function rowClip(count, cell, zoom) {
  return {
    x: (-count * cell.width * zoom) / 2,
    y: -cell.feetY * zoom,
    width: count * cell.width * zoom,
    height: cell.height * zoom,
  };
}

const TEAM_NAMES = { ally: "ally", enemy: "foe" };

const served =
  options.url === undefined
    ? await serveClient({
        port: PORT,
        name: "character-sheet",
        // The bench's build carries the `?character-sheet=` hook; no splash in the way.
        env: { VIBEWARS_BENCH_REFERENCE: "1", VITE_VIBEWARS_SPLASH: "off" },
        waitSeconds: 300,
      })
    : undefined;
const url = String(options.url ?? served?.url);
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
try {
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  /** @type {Map<string, { four: Buffer[][], cell: { width: number, height: number } }>} */
  const fours = new Map();
  const light = await open(context, url, options.light);
  const { zoom, four, layout } = light;
  const { cell } = layout;
  const width = cell.width * zoom;
  const height = cell.height * zoom;
  for (const look of looks) {
    const dir = path.join(outDir, slug(look));
    fs.mkdirSync(dir, { recursive: true });

    // The full sheet: a heading a row, shot one row at a time at game zoom.
    const sheetRows = [];
    const offsets = across(layout.columns, cell.width);
    for (let row = 0; row < layout.rows; row += 1) {
      const cells = layout.cells.filter((each) => each.row === row);
      const figures = cells.map((each) => ({
        look,
        team: each.team,
        dx: offsets[each.column] ?? 0,
        dy: 0,
        bucket: each.bucket,
        pose: each.pose,
      }));
      const png = await shoot(light.page, { figures, zoom }, rowClip(cells.length, cell, zoom));
      sheetRows.push({ label: `h${String(row)}`, shots: [png] });
    }
    const heads = layout.cells
      .filter((each) => each.row === 0)
      .map((each) => `${TEAM_NAMES[each.team]} ${each.pose}`);
    // One shot a row: its columns labelled as one.
    const sheet = await compose(context, sheetRows, [heads.join(" · ")], {
      width: layout.columns * width,
      height,
    });
    fs.writeFileSync(path.join(dir, "sheet.png"), sheet);
    console.log(path.join(dir, "sheet.png"));

    // Four headings close up, a row a team; and the ally's, flat black.
    const close = zoom * CLOSE_UP;
    const fourOffsets = across(four.length, cell.width);
    /** @type {Buffer[][]} */
    const fourRows = [];
    for (const team of /** @type {const} */ (["ally", "enemy"])) {
      const figures = four.map((heading, i) => ({
        look,
        team,
        dx: fourOffsets[i] ?? 0,
        dy: 0,
        bucket: heading.bucket,
        pose: /** @type {SheetPose} */ ("stand"),
      }));
      const png = await shoot(
        light.page,
        { figures, zoom: close },
        rowClip(four.length, cell, close),
      );
      fourRows.push([png]);
    }
    const fourCell = { width: four.length * cell.width * close, height: cell.height * close };
    const fourHeads = [four.map((heading) => heading.name).join(" · ")];
    fs.writeFileSync(
      path.join(dir, "four.png"),
      await compose(
        context,
        fourRows.map((shots, i) => ({ label: i === 0 ? "ally" : "foe", shots })),
        fourHeads,
        fourCell,
      ),
    );
    fours.set(look, { four: fourRows, cell: fourCell });
    const black = await shoot(
      light.page,
      {
        figures: four.map((heading, i) => ({
          look,
          team: "ally",
          dx: fourOffsets[i] ?? 0,
          dy: 0,
          bucket: heading.bucket,
          pose: "stand",
        })),
        zoom: close,
        fill: 0x000000,
      },
      rowClip(four.length, cell, close),
    );
    fs.writeFileSync(
      path.join(dir, "silhouette.png"),
      await compose(context, [{ label: "ally", shots: [black] }], fourHeads, fourCell),
    );
    for (const name of ["four", "silhouette"]) {
      console.log(path.join(dir, `${name}.png`));
    }
  }
  await light.page.close();

  // At game zoom beside today's Warrior, ally and foe, on both floors.
  for (const [name, mapId] of /** @type {const} */ ([
    ["zoom-light", options.light],
    ["zoom-dark", options.dark],
  ])) {
    const floor = await open(context, url, mapId);
    for (const look of looks) {
      const lineup = /** @type {const} */ ([
        ["warrior", "ally"],
        [look, "ally"],
        [look, "enemy"],
        ["warrior", "enemy"],
      ]);
      // Two cells apart, room for a stride and a cast's reach.
      const offsets = across(lineup.length, 2 * cell.width);
      /** @param {SheetPose} pose */
      const figures = (pose) =>
        lineup.map(([id, team], i) => ({
          look: id,
          team,
          dx: offsets[i] ?? 0,
          dy: 0,
          bucket: four[0]?.bucket ?? 4,
          pose,
        }));
      const clip = rowClip(2 * lineup.length, cell, floor.zoom);
      const walking = await shoot(
        floor.page,
        { figures: figures("stand"), zoom: floor.zoom, walk: WALK_BUCKET },
        clip,
      );
      const casting = await shoot(floor.page, { figures: figures("cast"), zoom: floor.zoom }, clip);
      const file = path.join(outDir, slug(look), `${name}.png`);
      fs.writeFileSync(
        file,
        await compose(
          context,
          [
            { label: "walk", shots: [walking] },
            { label: "cast", shots: [casting] },
          ],
          ["Warrior ally · look ally · look foe · Warrior foe"],
          { width: clip.width, height: clip.height },
        ),
      );
      console.log(file);
    }
    await floor.page.close();
  }

  // Two or three looks: their four headings side by side, the first on the left.
  const runs = looks.flatMap((look) => fours.get(look) ?? []);
  const [first] = runs;
  if (first !== undefined && runs.length > 1) {
    const file = path.join(outDir, "compare.png");
    fs.writeFileSync(
      file,
      await compose(
        context,
        first.four.map((_, i) => ({
          label: i === 0 ? "ally" : "foe",
          shots: runs.flatMap((run) => run.four[i] ?? []),
        })),
        looks,
        first.cell,
      ),
    );
    console.log(file);
  }
} finally {
  await browser?.close();
  served?.stop();
}
