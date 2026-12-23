#!/usr/bin/env node
/**
 * `pnpm bench:startup` — how long the page takes to reach the menu, and how
 * much JavaScript it fetches on the way (#5798).
 *
 * Builds the static client, serves it, and opens it `BENCH_LOADS` (10) times
 * in headless Chromium, each load in a context of its own, so with nothing
 * cached. Per load: when the client marked `vibewars:menu`, its first menu
 * drawn, and the bytes of every script that arrived before it, as sent.
 * Prints each load and the medians. Not a gate: the times are one machine's.
 *
 *   --url <url>   measure a client already served there.
 */
import process from "node:process";
import { parseArgs } from "node:util";

import { chromium } from "@playwright/test";

import { serveClient } from "../lib/serve-client.mjs";

import { median } from "./verdict.mjs";

/* global performance -- in page.evaluate, which runs in the page */

const PORT = 4190;
const LOADS = Number(process.env.BENCH_LOADS ?? "10");
const VIEWPORT = { width: 1280, height: 720 };
/** `main.ts` marks it once the first menu is drawn. */
const MENU_MARK = "vibewars:menu";
const MENU_TIMEOUT_MS = 60_000;

const { values: options } = parseArgs({ options: { url: { type: "string" } } });

/**
 * One cold load, to the menu.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function load(browser, url) {
  const page = await browser.newPage({ viewport: VIEWPORT });
  try {
    await page.goto(url);
    await page.waitForFunction((mark) => performance.getEntriesByName(mark).length > 0, MENU_MARK, {
      timeout: MENU_TIMEOUT_MS,
    });
    return await page.evaluate((mark) => {
      const menuMs = performance.getEntriesByName(mark)[0]?.startTime ?? NaN;
      const scripts = /** @type {PerformanceResourceTiming[]} */ (
        performance.getEntriesByType("resource")
      ).filter(
        ({ name, responseEnd }) => new URL(name).pathname.endsWith(".js") && responseEnd <= menuMs,
      );
      return {
        menuMs,
        scripts: scripts.length,
        bytes: scripts.reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0),
      };
    }, MENU_MARK);
  } finally {
    await page.close();
  }
}

const served =
  options.url === undefined
    ? await serveClient({
        port: PORT,
        name: "startup-bench",
        // No splash: the menu from load.
        env: { VITE_VIBEWARS_TRANSPORT: "broadcast", VITE_VIBEWARS_SPLASH: "off" },
        waitSeconds: 300,
      })
    : undefined;
const url = options.url ?? served?.url ?? "";
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
try {
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox"],
  });
  // Unmeasured: the browser's own first start.
  await load(browser, url);
  const loads = [];
  for (let at = 0; at < LOADS; at += 1) {
    loads.push(await load(browser, url));
  }
  console.log("| load | menu ms | scripts | script KB (sent) |");
  console.log("| --- | --- | --- | --- |");
  const row = (/** @type {string} */ name, /** @type {typeof loads[number]} */ each) => {
    console.log(
      `| ${name} | ${each.menuMs.toFixed(0)} | ${String(each.scripts)} | ${(each.bytes / 1000).toFixed(1)} |`,
    );
  };
  for (const [at, each] of loads.entries()) {
    row(String(at + 1), each);
  }
  row("median", {
    menuMs: median(loads.map(({ menuMs }) => menuMs)),
    scripts: median(loads.map(({ scripts }) => scripts)),
    bytes: median(loads.map(({ bytes }) => bytes)),
  });
} finally {
  await browser?.close();
  served?.stop();
}
