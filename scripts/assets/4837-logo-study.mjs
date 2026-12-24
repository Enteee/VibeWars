/* global document -- page.evaluate callbacks run in the browser. */
// Study for #4837: the VibeWars wordmark in Cinzel Decorative, and the UI
// set in Cinzel (titles, names, headings, major buttons) over Alegreya Sans
// (everything read quickly), each beside today's monospace.
//   node scripts/assets/4837-logo-study.mjs [out-dir]   (default docs/art)
// Builds and serves the client, plays it in Chromium and writes two boards:
//   4837-logo-study.png  the wordmark: top bar, splash, end card, 16/32 px, variants
//   4837-font-study.png  menu, editor and match HUD with a tooltip open, the
//                        tooltip at 1:1, and every locale's glyph coverage
// Each screen is shot twice on the same frame: the study's stylesheet is
// switched on between the two shots. Cinzel Decorative is the vendored copy in
// scripts/promo/fonts; Cinzel and Alegreya Sans are fetched from google/fonts.
// Browser: VIBEWARS_CHROMIUM (as for e2e), else Playwright's own.
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

import { chromium } from "@playwright/test";

import { serveClient } from "../lib/serve-client.mjs";

const ROOT = path.join(import.meta.dirname, "..", "..");
const out = process.argv[2] ?? path.join(ROOT, "docs", "art");
fs.mkdirSync(out, { recursive: true });

const BG = "#0e1116";
const FRIEND = "#59c2ff";
const FOE = "#ff7b72";
const INK = "#e6edf3";
const BOARD = "#07090c";
/** The game's stack after its monospace faces: what a script the study fonts lack falls to. Single-quoted: it goes into style attributes. */
const FALLBACK = `system-ui, 'Noto Sans', 'Noto Sans Arabic', 'Noto Sans Hebrew', 'Noto Sans Thai', 'Noto Sans CJK SC', 'Noto Sans CJK KR', sans-serif`;
const TODAY = `ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace, ${FALLBACK}`;

/** google/fonts at a fixed commit, so a rerun draws the same glyphs. */
const GOOGLE =
  "https://raw.githubusercontent.com/google/fonts/4662aa00aa3cbe69de11428b65ead922c2ab9683/ofl";

/** @param {Buffer} bytes */
const dataUrl = (bytes) => `url(data:font/ttf;base64,${bytes.toString("base64")})`;

/** @param {string} file */
async function google(file) {
  const response = await fetch(`${GOOGLE}/${file}`);
  if (!response.ok) {
    throw new Error(`google/fonts ${file}: ${String(response.status)}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

/** @param {string} file */
const vendored = (file) => fs.readFileSync(path.join(ROOT, "scripts", "promo", "fonts", file));
const FACES = [
  `@font-face{font-family:"Study Cinzel Decorative";font-weight:400;src:${dataUrl(vendored("CinzelDecorative-Regular.ttf"))}}`,
  `@font-face{font-family:"Study Cinzel Decorative";font-weight:700;src:${dataUrl(vendored("CinzelDecorative-Bold.ttf"))}}`,
  `@font-face{font-family:"Study Cinzel";font-weight:400 900;src:${dataUrl(await google("cinzel/Cinzel%5Bwght%5D.ttf"))}}`,
  `@font-face{font-family:"Study Alegreya Sans";font-weight:400;src:${dataUrl(await google("alegreyasans/AlegreyaSans-Regular.ttf"))}}`,
  `@font-face{font-family:"Study Alegreya Sans";font-weight:500;src:${dataUrl(await google("alegreyasans/AlegreyaSans-Medium.ttf"))}}`,
  `@font-face{font-family:"Study Alegreya Sans";font-weight:700;src:${dataUrl(await google("alegreyasans/AlegreyaSans-Bold.ttf"))}}`,
].join("\n");

const DECORATIVE = `'Study Cinzel Decorative', ${FALLBACK}`;
const CINZEL = `'Study Cinzel', ${FALLBACK}`;
const ALEGREYA = `'Study Alegreya Sans', ${FALLBACK}`;

/** Where Cinzel stands in: identity, names and headings; the rest is Alegreya Sans. */
const TITLES = [
  ".screen-title",
  ".rail-title",
  ".flyout-rail-title",
  ".menu-column-title",
  ".topbar-crumb.is-place",
  ".play-card-name",
  ".editor-name",
  ".editor-profession-name",
  ".editor-subheader",
  ".profession-cell-name",
  ".skill-group-header",
  ".lobby-window-title",
  ".queue-window-title",
  ".matches-hall-title",
  ".leaderboard-window-title",
  ".versus-team-title",
  ".lobby-team-title",
  ".team-member-name",
  ".match-player-name",
  ".hud-target-header",
  ".tip-title",
  "button.primary",
  "h1",
  "h2",
  "h3",
];
const STUDY_CSS = `${FACES}
:root { font-family: ${ALEGREYA}; }
${TITLES.join(", ")} { font-family: ${CINZEL}; }
.wordmark { font-family: ${DECORATIVE}; font-weight: 700; }`;

/** What the run is doing, for the error a failed step throws. */
let step = "start";

/**
 * Switch the study's fonts on or off.
 *
 * @param {import("@playwright/test").Page} page
 * @param {boolean} on
 */
async function studyFonts(page, on) {
  await page.evaluate(([css, wanted]) => {
    document.getElementById("study-fonts")?.remove();
    if (wanted) {
      const style = document.createElement("style");
      style.id = "study-fonts";
      style.textContent = css;
      document.head.append(style);
    }
    return document.fonts.ready.then(() => undefined);
  }, /** @type {[string, boolean]} */ ([STUDY_CSS, on]));
  await sleep(300);
}

/**
 * Shoot `page` twice, today and with the study's fonts, and leave the fonts off.
 *
 * @param {import("@playwright/test").Page} page
 * @param {import("@playwright/test").PageScreenshotOptions} [options]
 * @returns {Promise<[Buffer, Buffer]>}
 */
async function pair(page, options = {}) {
  const today = await page.screenshot(options);
  await studyFonts(page, true);
  const study = await page.screenshot(options);
  await studyFonts(page, false);
  return [today, study];
}

/**
 * @param {import("@playwright/test").Page} page
 * @param {string} label
 */
async function openRail(page, label) {
  const entry = page.locator(".mode-rail").getByRole("button", { name: label, exact: true });
  await entry.click();
  await entry.and(page.locator('[aria-pressed="true"]')).waitFor();
}

/**
 * Paste `text` onto the page, as Ctrl+V would.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} text
 */
async function paste(page, text) {
  await page.locator("body").evaluate((element, pasted) => {
    const data = new DataTransfer();
    data.setData("text/plain", pasted);
    element.dispatchEvent(
      new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }, text);
}

/**
 * The real screens, each shot today and with the study's fonts: the top bar
 * at 1080p width, the menu, the editor and a match's HUD, each with a skill's
 * tooltip open, and the editor's tooltip at 1:1.
 *
 * @param {import("@playwright/test").Browser} browser
 * @param {string} url
 */
async function screens(browser, url) {
  const context = await browser.newContext({
    // The page's policy blocks the <style> added below (#5805).
    bypassCSP: true,
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  step = "open the client";
  await page.goto(url);
  await page.locator(".mode-rail").waitFor();
  await sleep(2500);

  step = "top bar at 1080p";
  await page.setViewportSize({ width: 1920, height: 1080 });
  await sleep(800);
  const bar = await page.locator("#topbar").boundingBox();
  if (bar === null) {
    throw new Error("the top bar has no box");
  }
  const topbar = await pair(page, { clip: { x: 0, y: 0, width: 700, height: bar.height } });
  await page.setViewportSize({ width: 1280, height: 720 });

  step = "editor tooltip";
  await openRail(page, "Character Builder");
  await page.getByRole("button", { name: "new character" }).click();
  await page.locator("input.editor-name").waitFor();
  // The Elementalist/Mesmer starter build, Fireball in slot 1 (as readme-shots).
  await paste(page, "OgVFoMm8lmMgufXOyleRGFB");
  await page.locator(".toast", { hasText: "Imported" }).waitFor();
  await page.locator("input.editor-name").fill("Aria Stormveil");
  await page.locator(".toast").waitFor({ state: "detached", timeout: 15_000 });
  await page.getByText("Fireball", { exact: true }).locator("visible=true").first().hover();
  const tip = page.locator(".skill-tip").first();
  await tip.waitFor();
  await sleep(500);
  const editor = await pair(page);
  // Each tooltip at its own box: the study's may be taller or shorter.
  const tipToday = await tip.screenshot();
  await studyFonts(page, true);
  const tipStudy = await tip.screenshot();
  await studyFonts(page, false);

  step = "save the character";
  await page.mouse.move(0, 0);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await openRail(page, "Random Arena");
  await page
    .locator(".character-card", { hasText: "Aria Stormveil" })
    .first()
    .locator(".play-card-open")
    .click();
  step = "menu";
  await sleep(2500);
  await page.mouse.move(0, 0);
  const menu = await pair(page);

  step = "hosted game";
  await openRail(page, "Hosted Game");
  await page.getByRole("button", { name: "Larger team" }).click();
  await page.getByRole("button", { name: /^Join/ }).first().click();
  await page.locator(".lobby-map select").selectOption("wardens-gallery");
  await page.getByRole("button", { name: "Ready", exact: true }).click();
  await page.getByRole("button", { name: "Start match" }).click();
  step = "team lobby";
  await page.getByRole("button", { name: /^Your Team Builds/ }).click();
  await page.getByText("8 members").first().click();
  await page.mouse.click(470, 300);
  await page.getByRole("button", { name: "Sit here" }).first().click();
  step = "match";
  await page.locator("#viewport canvas:not(.compass)").waitFor({ timeout: 90_000 });
  // Heroes are held until the raise ends.
  await sleep(20_000);
  step = "match tooltip";
  await page.locator(".hud-skill").first().hover();
  await page.locator(".skill-tip").first().waitFor();
  await sleep(500);
  const hud = await pair(page);
  await context.close();
  return { topbar, editor, tip: [tipToday, tipStudy], menu, hud };
}

/** @param {Buffer} png */
const img = (png, style = "") =>
  `<img src="data:image/png;base64,${png.toString("base64")}" style="display:block;${style}">`;

/**
 * Every locale's heading, line and skill name in the study's fonts, with the
 * share of their glyphs the study font drew itself (Chromium's own count).
 *
 * @param {import("@playwright/test").Page} page
 */
async function coverage(page) {
  const dir = path.join(ROOT, "apps", "web", "src", "i18n", "locales");
  /** @param {string} text @param {string} key */
  const pick = (text, key) =>
    new RegExp(`"${key.replace(".", "\\.")}": "([^"]+)"`).exec(text)?.[1] ?? "";
  const en = fs.readFileSync(path.join(ROOT, "apps", "web", "src", "i18n", "en.ts"), "utf8");
  const rows = [
    {
      code: "en",
      heading: pick(en, "rail.characters"),
      line: pick(en, "menu.leaveQueueToChange"),
      skill: "Fireball",
    },
  ];
  for (const code of fs
    .readdirSync(dir)
    .filter((name) => /^[a-z]{2}$/.test(name))
    .sort()) {
    const text = ["ui.ts", "game.ts"]
      .map((file) => fs.readFileSync(path.join(dir, code, file), "utf8"))
      .join("\n");
    rows.push({
      code,
      heading: pick(text, "rail.characters"),
      line: pick(text, "menu.leaveQueueToChange"),
      skill: pick(text, "elementalist.fireball"),
    });
  }
  await page.setContent(`<style>${FACES} body{margin:0;background:${BG};color:${INK}}</style>
    ${rows
      .map(
        (row, i) =>
          `<div id="h${String(i)}" style="font:600 20px ${CINZEL}">${row.heading}</div>
           <div id="l${String(i)}" style="font:16px ${ALEGREYA}">${row.line} ${row.skill}</div>`,
      )
      .join("")}`);
  await page.evaluate(() => document.fonts.ready);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  /** @param {string} id @param {string} family */
  async function share(id, family) {
    const { nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: `#${id}`,
    });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const all = fonts.reduce((sum, font) => sum + font.glyphCount, 0);
    const own = fonts
      .filter((font) => font.familyName.startsWith(family))
      .reduce((sum, font) => sum + font.glyphCount, 0);
    return all === 0 ? 0 : Math.round((100 * own) / all);
  }
  /** @type {{ cinzel: number, alegreya: number }[]} */
  const shares = [];
  for (let i = 0; i < rows.length; i += 1) {
    shares.push({
      cinzel: await share(`h${String(i)}`, "Cinzel"),
      alegreya: await share(`l${String(i)}`, "Alegreya Sans"),
    });
  }
  return rows.map((row, i) => ({ ...row, ...shares[i] }));
}

/**
 * The wordmark, sized and coloured as `spec` says.
 *
 * @param {{ family: string, size: number, weight?: number, spacing?: string, one?: string, stroke?: number }} spec
 */
function mark({ family, size, weight = 700, spacing = "0", one, stroke = 0 }) {
  const outline =
    stroke > 0
      ? `-webkit-text-stroke:${String(stroke * 2)}px #0b0f14;paint-order:stroke fill;`
      : "";
  const style = `font-family:${family};font-size:${String(size)}px;font-weight:${String(weight)};letter-spacing:${spacing};line-height:1;white-space:nowrap;${outline}`;
  return `<span class="mark" style="${style}"><span style="color:${one ?? FRIEND}">Vibe</span><span style="color:${one ?? FOE}">Wars</span></span>`;
}

/**
 * A full-size frame `width`x`height`, drawn at `scale`.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} scale
 * @param {string} inner
 */
function frame(width, height, scale, inner) {
  return `<div style="width:${String(width * scale)}px;height:${String(height * scale)}px;overflow:hidden"><div style="width:${String(width)}px;height:${String(height)}px;transform:scale(${String(scale)});transform-origin:0 0;position:relative">${inner}</div></div>`;
}

/**
 * The wordmark at `px` tall, shot at 1:1 so its pixels are honest.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} family
 * @param {number} px
 */
async function small(page, family, px) {
  await page.setContent(
    `<style>${FACES} body{margin:0;background:${BG}}</style><div id="m" style="display:inline-block;padding:2px 4px;background:${BG}">${mark({ family, size: px })}</div>`,
  );
  await page.evaluate(() => document.fonts.ready);
  return page.locator("#m").screenshot();
}

const CELL = 680;
const PAGE_STYLE = `<style>${FACES}
body{margin:0;background:${BOARD};color:${INK};font:15px ${ALEGREYA};width:1600px}
h1{font:600 28px ${CINZEL};margin:0;padding:24px 32px 4px}
.lede{padding:0 32px 16px;color:#9aa7b4;max-width:1500px}
.row{display:grid;grid-template-columns:130px ${String(CELL)}px ${String(CELL)}px;gap:16px;padding:14px 32px;border-top:1px solid #1d232c;align-items:start}
.label{font-weight:700;color:#c9d4df}
.label small{display:block;font-weight:400;color:#8b96a3;margin-top:4px}
.cap{color:#8b96a3;font-size:13px;margin:6px 0 0}
.head{color:#8b96a3;padding:12px 32px 0}
.mark{display:inline-block}
table{border-collapse:collapse;margin:0 32px 24px}
td,th{padding:4px 10px;border-bottom:1px solid #1d232c;text-align:start;vertical-align:top}
th{color:#8b96a3;font-weight:400}
.bad{color:${FOE}}
</style>`;

/**
 * Lay out and shoot one board.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} body
 * @param {string} file
 */
async function board(page, body, file) {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.setContent(`${PAGE_STYLE}${body}`);
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  await page.screenshot({ path: path.join(out, file), fullPage: true });
  console.log(path.join(out, file));
}

/**
 * The end card's title at the trailer's size, shrunk to 90 % of the frame
 * as `renderCard` shrinks a line that would not fit; its font size, measured.
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} family
 */
async function endCardSize(page, family) {
  await page.setContent(`<style>${FACES}</style>${mark({ family, size: 166 })}`);
  await page.evaluate(() => document.fonts.ready);
  const width = await page.locator(".mark").evaluate((node) => node.getBoundingClientRect().width);
  return Math.min(166, Math.floor((166 * 1920 * 0.9) / width));
}

/**
 * The trailer's end card (`renderCard` in scripts/promo/assemble.mjs): its
 * two lines at a 1080p frame's sizes, outlined as the captions are.
 *
 * @param {string} family
 * @param {number} size
 */
function endCard(family, size) {
  const url = `<div style="position:absolute;top:578px;width:100%;text-align:center;font:76px ${family};color:white;-webkit-text-stroke:12px #0b0f14;paint-order:stroke fill;line-height:1">enteee.github.io/VibeWars</div>`;
  return frame(
    1920,
    1080,
    CELL / 1920,
    `<div style="position:absolute;inset:0;background:#10182a"></div><div style="position:absolute;top:410px;width:100%;text-align:center">${mark({ family, size, stroke: 6 })}</div>${url}`,
  );
}

const served = await serveClient({
  port: 4322,
  name: "logo-study",
  env: { VITE_VIBEWARS_TRANSPORT: "broadcast", VITE_VIBEWARS_SPLASH: "off" },
  waitSeconds: 180,
});
const executablePath = process.env.VIBEWARS_CHROMIUM;
/** @type {import("@playwright/test").Browser | undefined} */
let browser;
try {
  step = "launch chromium";
  browser = await chromium.launch({
    ...(executablePath === undefined ? {} : { executablePath }),
    args: ["--no-sandbox"],
  });
  const shots = await screens(browser, served.url);
  const page = await browser.newPage({ deviceScaleFactor: 1 });

  step = "small sizes";
  const sizes = [16, 32];
  // One page, so one at a time.
  const smallToday = [];
  const smallStudy = [];
  for (const px of sizes) {
    smallToday.push(await small(page, TODAY, px));
    smallStudy.push(await small(page, DECORATIVE, px));
  }
  /** @param {Buffer[]} pngs */
  const smallCell = (pngs) =>
    pngs
      .map(
        (png, i) =>
          `<div style="margin-bottom:12px">${img(png)}<div style="height:6px"></div>${img(png, "image-rendering:pixelated;zoom:3")}<p class="cap">${String(sizes[i])} px: 1:1, then 3×</p></div>`,
      )
      .join("");

  step = "end card";
  const cardToday = await endCardSize(page, TODAY);
  const cardStudy = await endCardSize(page, DECORATIVE);
  /** @param {string} family */
  const splash = (family) =>
    frame(
      1920,
      240,
      CELL / 1920,
      `<div style="position:absolute;inset:0;background:${BG}"></div><div style="position:absolute;inset:24px 0;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center">${mark({ family, size: 144 })}</div>`,
    );
  /** @param {string} style */
  const variant = (style) => `<div style="background:${BG};padding:18px 20px">${style}</div>`;

  step = "logo board";
  await board(
    page,
    `<h1>#4837 — the VibeWars wordmark: today | Cinzel Decorative</h1>
     <p class="lede">Left: today's wordmark, the monospace stack. Right: Cinzel Decorative (OFL, scripts/promo/fonts), Bold, Vibe blue and Wars red kept. Top bar and menu shots are the real client with only the font switched.</p>
     <div class="row"><div class="label">Top bar<small>real client, 1920 wide, first 700 px</small></div>${img(shots.topbar[0])}${img(shots.topbar[1])}</div>
     <div class="row"><div class="label">Splash<small>144 px (clamp at 1080p), 1080p frame at 36 %</small></div>${splash(TODAY)}${splash(DECORATIVE)}</div>
     <div class="row"><div class="label">Trailer end card<small>1080p frame at 36 %, outline 6 px as the captions; the URL line in the same face, as the captions of #4830</small></div><div>${endCard(TODAY, cardToday)}<p class="cap">${String(cardToday)} px</p></div><div>${endCard(DECORATIVE, cardStudy)}<p class="cap">${String(cardStudy)} px${cardStudy < 166 ? " — shrunk from 166 to fit 90 % of the frame" : ""}</p></div></div>
     <div class="row"><div class="label">Small sizes<small>16 and 32 px tall (tab, favicon scale)</small></div><div>${smallCell(smallToday)}</div><div>${smallCell(smallStudy)}</div></div>
     <p class="head">Variants, all Cinzel Decorative at 72 px</p>
     <div class="row"><div class="label">A. Weight<small>Regular | Bold</small></div>${variant(mark({ family: DECORATIVE, size: 72, weight: 400 }))}${variant(mark({ family: DECORATIVE, size: 72 }))}</div>
     <div class="row"><div class="label">B. Letter-spacing<small>0 | 0.08 em</small></div>${variant(mark({ family: DECORATIVE, size: 72 }))}${variant(mark({ family: DECORATIVE, size: 72, spacing: "0.08em" }))}</div>
     <div class="row"><div class="label">C. Colour<small>two-colour | one colour (ink)</small></div>${variant(mark({ family: DECORATIVE, size: 72 }))}${variant(mark({ family: DECORATIVE, size: 72, one: INK }))}</div>`,
    "4837-logo-study.png",
  );

  step = "coverage";
  const rows = await coverage(page);
  /** @param {number} n */
  const pct = (n) => `<span class="${n < 100 ? "bad" : ""}">${String(n)} %</span>`;
  /** @param {Buffer} png */
  const scaled = (png) => img(png, `width:${String(CELL)}px`);
  step = "font board";
  await board(
    page,
    `<h1>#4837 — the UI: today | Cinzel + Alegreya Sans</h1>
     <p class="lede">Right: Cinzel for titles, character and profession names, headings, tooltip titles and primary buttons; Alegreya Sans for everything else; the wordmark in Cinzel Decorative. Sizes unchanged. Same frame, only the stylesheet switched.</p>
     <div class="row"><div class="label">Menu<small>Random Arena, 1280×720 at 55 %</small></div>${scaled(shots.menu[0])}${scaled(shots.menu[1])}</div>
     <div class="row"><div class="label">Character Builder<small>Fireball's tooltip open</small></div>${scaled(shots.editor[0])}${scaled(shots.editor[1])}</div>
     <div class="row"><div class="label">Tooltip at 1:1<small>legibility at the game's real size</small></div>${img(shots.tip[0], "max-width:700px")}${img(shots.tip[1], "max-width:700px")}</div>
     <div class="row"><div class="label">In combat<small>HUD, a skill tooltip open</small></div>${scaled(shots.hud[0])}${scaled(shots.hud[1])}</div>
     <p class="head">Every locale in the study's fonts. Share of glyphs the font drew itself (Chromium's count); the rest fell back to the system stack.</p>
     <table><tr><th>locale</th><th>Cinzel</th><th>heading (Cinzel 20 px)</th><th>Alegreya</th><th>line and skill name (Alegreya Sans 16 px)</th></tr>
     ${rows
       .map(
         (row) =>
           `<tr><td>${row.code}</td><td>${pct(row.cinzel)}</td><td style="font:600 20px ${CINZEL}">${row.heading}</td><td>${pct(row.alegreya)}</td><td style="font:16px ${ALEGREYA}">${row.line} <b>${row.skill}</b></td></tr>`,
       )
       .join("")}</table>`,
    "4837-font-study.png",
  );
} catch (error) {
  console.error(`logo study failed at "${step}":`);
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser?.close();
  served.stop();
}
