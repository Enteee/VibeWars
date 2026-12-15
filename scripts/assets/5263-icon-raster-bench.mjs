// #5263: does the browser re-rasterize a skill icon `<img>` every frame
// while the recharge wipe over it changes?
//
// A grid of HUD-like slots: the icon as `<img>` (as `skillIconHtml` makes
// it), the real `.recharge-overlay` conic gradient over it, `--recharge`
// stepped every animation frame as `paintRecharge` does. Chrome's timeline
// is traced and Paint / RasterTask summed. Conditions:
//
//   set      old   the icons before D2 (the commit before #5257, by git)
//            d2    `apps/web/public/icons/skill` (#5257)
//            small `apps/web/public/icons/skill-small` (#5258)
//   overlay  static  the wipe never changes
//            wipe    the wipe steps every frame, as in a match
//            layer   as wipe, the overlay on its own compositing layer
//                    (`will-change: transform`): what main does since
//                    #5264; wipe is the pre-#5264 baseline
//   slots    8 (one skill bar) and 64 (a stress grid)
//
// SwiftShader, so absolute numbers are inflated; read the ratios. The old
// set comes out of git history (`git show`), so a shallow clone fails here.
//
//   node scripts/assets/5263-icon-raster-bench.mjs  (FRAMES, REPEATS env)
//
// Prints one JSON line per condition, then a markdown table; writes
// out/5263/results.json.

import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const outDir = join(root, "out", "5263");
mkdirSync(outDir, { recursive: true });

/** The commit before #5257 merged: the last with the pre-D2 icons. */
const BEFORE_D2 = "e7fe1b5~1";
/** Eight skills across the professions, by icon file. */
const IDS = [
  "assassin.assassins-promise.svg",
  "assassin.foxs-promise.svg",
  "assassin.unsuspecting-strike.svg",
  "elementalist.armor-of-earth.svg",
  "elementalist.sandstorm.svg",
  "monk.divine-boon.svg",
  "paragon.hasty-refrain.svg",
  "warrior.rush.svg",
];
const SIZE = 48;
const FRAMES = Number(process.env.FRAMES ?? 240);
const REPEATS = Number(process.env.REPEATS ?? 3);

/** @param {string} svg */
const dataUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
/** @param {string} file */
const before = (file) =>
  execFileSync("git", ["show", `${BEFORE_D2}:apps/web/public/icons/skill/${file}`], {
    cwd: root,
    encoding: "utf8",
  });
/** @param {string} folder @param {string} file */
const now = (folder, file) =>
  readFileSync(join(root, "apps", "web", "public", "icons", folder, file), "utf8");

/** @type {Record<string, string[]>} */
const SETS = {
  old: IDS.map((f) => dataUrl(before(f))),
  d2: IDS.map((f) => dataUrl(now("skill", f))),
  small: IDS.map((f) => dataUrl(now("skill-small", f))),
};

/**
 * The page: `n` slots of `SIZE` px, each an icon under the wipe.
 * @param {string[]} srcs @param {number} n @param {"static" | "wipe" | "layer"} overlay
 */
const html = (srcs, n, overlay) =>
  `<!doctype html><style>
body{margin:0;background:#0d1117}
.grid{display:flex;flex-wrap:wrap;gap:6px;padding:8px;width:${String(Math.ceil(Math.sqrt(n)) * (SIZE + 6) + 16)}px}
.slot{position:relative;width:${String(SIZE)}px;height:${String(SIZE)}px;border-radius:4px;overflow:hidden}
.slot>img{display:block;width:100%;height:100%}
.recharge-overlay{position:absolute;inset:0;pointer-events:none;
 background:conic-gradient(from 0deg,transparent calc((1 - var(--recharge)) * 1turn),rgb(0 0 0 / 55%) 0)}
${overlay === "layer" ? ".recharge-overlay{will-change:transform}" : ""}
</style><div class="grid">${Array.from(
    { length: n },
    (_, i) =>
      `<div class="slot"><img src="${srcs[i % srcs.length] ?? ""}" width="${String(SIZE)}" height="${String(SIZE)}" alt=""><div class="recharge-overlay" style="--recharge:1"></div></div>`,
  ).join("")}</div>
<script>
window.run = (frames, animate) => new Promise((done) => {
  const ov = [...document.querySelectorAll('.recharge-overlay')];
  const times = []; let last = performance.now(); let i = 0;
  const step = (now) => {
    times.push(now - last); last = now;
    if (animate) { const f = (1 - (i % 120) / 120).toFixed(4); for (const o of ov) o.style.setProperty('--recharge', f); }
    if (++i < frames) requestAnimationFrame(step); else done(times.slice(1));
  };
  requestAnimationFrame(step);
});
</script>`;

/** @param {number[]} a @param {number} p */
const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
};
/** @param {number} us */
const ms = (us) => (us / 1000).toFixed(1);

/** @typedef {{ name: string, dur?: number, ph?: string }} TraceEvent */
/**
 * @typedef {{ p50: number, p95: number, max: number, long: number, paint: number, raster: number, paints: number }} Run
 */

const browser = await chromium.launch({
  executablePath: process.env.VIBEWARS_CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ deviceScaleFactor: 1, viewport: { width: 600, height: 600 } });

/** @type {Record<string, string | number>[]} */
const rows = [];
for (const n of [8, 64]) {
  for (const overlay of /** @type {const} */ (["static", "wipe", "layer"])) {
    for (const set of Object.keys(SETS)) {
      if (overlay === "static" && set !== "d2" && n === 64) continue;
      /** @type {Run[]} */
      const runs = [];
      for (let r = 0; r < REPEATS; r++) {
        await page.setContent(html(SETS[set] ?? [], n, overlay));
        await page.waitForTimeout(300);
        await browser.startTracing(page, {
          categories: ["devtools.timeline", "disabled-by-default-devtools.timeline"],
        });
        const times = /** @type {number[]} */ (
          await page.evaluate(
            ([f, a]) =>
              /** @type {{ run: (frames: number, animate: boolean) => Promise<number[]> }} */ (
                /** @type {unknown} */ (globalThis)
              ).run(Number(f), a === true),
            [FRAMES, overlay !== "static"],
          )
        );
        const parsed = /** @type {unknown} */ (
          JSON.parse((await browser.stopTracing()).toString())
        );
        const trace = /** @type {{ traceEvents: TraceEvent[] }} */ (parsed);
        /** @param {string} name */
        const sum = (name) =>
          trace.traceEvents.filter((e) => e.name === name).reduce((s, e) => s + (e.dur ?? 0), 0);
        runs.push({
          p50: pct(times, 0.5),
          p95: pct(times, 0.95),
          max: Math.max(...times),
          long: times.filter((t) => t > 50).length,
          paint: sum("Paint"),
          raster: sum("RasterTask"),
          paints: trace.traceEvents.filter((e) => e.name === "Paint" && e.dur !== undefined).length,
        });
      }
      /** @param {keyof Run} k */
      const med = (k) =>
        pct(
          runs.map((x) => x[k]),
          0.5,
        );
      const row = {
        slots: n,
        overlay,
        set,
        p50: med("p50").toFixed(1),
        p95: med("p95").toFixed(1),
        max: med("max").toFixed(0),
        long: med("long"),
        paintMs: ms(med("paint")),
        rasterMs: ms(med("raster")),
        paints: med("paints"),
      };
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  }
}
await browser.close();
writeFileSync(join(outDir, "results.json"), JSON.stringify(rows, null, 1));

console.log(
  `\nSwiftShader, ${String(FRAMES)} frames, median of ${String(REPEATS)} runs; rAF frame time in ms, Paint/Raster summed over the run.\n`,
);
console.log(
  "| slots | overlay | set | rAF p50 | p95 | max | >50 ms | Paint ms | Raster ms | paints |",
);
console.log("|---|---|---|---|---|---|---|---|---|---|");
for (const r of rows) {
  console.log(
    `| ${String(r.slots)} | ${String(r.overlay)} | ${String(r.set)} | ${String(r.p50)} | ${String(r.p95)} | ${String(r.max)} | ${String(r.long)} | ${String(r.paintMs)} | ${String(r.rasterMs)} | ${String(r.paints)} |`,
  );
}
