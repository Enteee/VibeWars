/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4837: the VibeWars wordmark in Cinzel Decorative beside today's
// bold monospace. No game change.
//   node scripts/assets/4837-logo-study.mjs <out-dir>   (needs inkscape)
// The fonts come from scripts/promo/fonts (branch bot/cicd-engineer/cinzel-font);
// a throwaway fontconfig points inkscape at them, nothing is installed.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const out = process.argv[2] ?? ".";
mkdirSync(out, { recursive: true });
const fontDir = resolve("scripts/promo/fonts");
const tmp = mkdtempSync(join(tmpdir(), "logo-"));
const conf = join(tmp, "fonts.conf");
writeFileSync(
  conf,
  `<?xml version="1.0"?><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>${fontDir}</dir><cachedir>${tmp}</cachedir></fontconfig>`,
);

const BG = "#0e1116",
  FRIEND = "#59c2ff",
  FOE = "#ff7b72",
  WHITE = "#e6edf3";
const MONO = "DejaVu Sans Mono";
const CINZEL = "Cinzel Decorative";

/**
 * The wordmark as two tspans. `kind` "today" is bold monospace; otherwise Cinzel.
 * `split` false draws one colour.
 */
function mark(x, y, size, kind, { weight = 700, spacing = 0, split = true, stroke = "" } = {}) {
  const fam = kind === "today" ? MONO : CINZEL;
  const w = kind === "today" ? 700 : weight;
  const one = split ? null : WHITE;
  return `<text x="${x}" y="${y}" font-family="${fam}" font-size="${size}" font-weight="${w}" letter-spacing="${spacing}" ${stroke} text-anchor="middle"><tspan fill="${one ?? FRIEND}">Vibe</tspan><tspan fill="${one ?? FOE}">Wars</tspan></text>`;
}
const label = (x, y, t, anchor = "start") =>
  `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-size="13" fill="${WHITE}" text-anchor="${anchor}">${t}</text>`;

const W = 1500;
let svg = `<rect width="${W}" height="1320" fill="#161b22"/>`;
const panel = (x, y, w, h, fill = BG) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;

// 1. top bar at 1080p width (1920 scaled to 740 => 0.385): text height ~22 px real
svg += label(20, 24, "1. top bar (menu background #0e1116), 1920 wide shown at 0.385x");
[
  ["today", 40],
  ["cinzel", 40],
].forEach(([k, _], i) => {
  const x = 20 + i * 740;
  svg += panel(x, 36, 720, 40);
  svg += `<rect x="${x}" y="75" width="720" height="1" fill="#30363d"/>`;
  svg += mark(x + 70, 64, k === "today" ? 22 : 26, k, {
    weight: 700,
    spacing: k === "today" ? 0 : 1,
  });
  svg += label(x + 720 - 8, 30 + 36, k === "today" ? "today" : "Cinzel Decorative Bold", "end");
});

// 2. splash wordmark at its size (9rem = 144 px at wide windows), scaled 0.5
svg += label(20, 108, "2. splash wordmark, 144 px (0.5x shown)");
[
  ["today", 72],
  ["cinzel", 72],
].forEach(([k, s], i) => {
  const x = 20 + i * 740;
  svg += panel(x, 118, 720, 150);
  svg += mark(x + 360, 210, k === "today" ? s : s * 1.05, k, {
    weight: 700,
    spacing: k === "today" ? 0 : 3,
  });
});

// 3. trailer end card 1920x1080 scaled to 720x405
svg += label(
  20,
  288,
  "3. trailer end card, 1080p frame at 0.375x, same black outline as the captions",
);
[
  ["today", 90],
  ["cinzel", 90],
].forEach(([k], i) => {
  const x = 20 + i * 740;
  svg += panel(x, 298, 720, 405, "#1b2430");
  svg += `<rect x="${x}" y="${298 + 250}" width="720" height="155" fill="#0e1116" opacity="0.55"/>`;
  svg += mark(x + 360, 298 + 215, 96, k, {
    weight: 700,
    spacing: k === "today" ? 0 : 4,
    stroke: 'stroke="#000" stroke-width="4" paint-order="stroke" stroke-linejoin="round"',
  });
  svg += `<text x="${x + 360}" y="${298 + 330}" font-family="${k === "today" ? "DejaVu Sans" : CINZEL}" font-size="26" fill="${WHITE}" text-anchor="middle" stroke="#000" stroke-width="3" paint-order="stroke">vibewars.example</text>`;
});

// 4. small sizes
svg += label(20, 724, "4. small sizes: 32 px and 16 px tall, at 1x, then the 16 px one at 3x");
let sx = 20;
["today", "cinzel"].forEach((k) => {
  [32, 16].forEach((px) => {
    svg += panel(sx, 734, 170, px === 32 ? 50 : 30);
    svg += mark(sx + 85, 734 + (px === 32 ? 36 : 22), px * 0.72, k, { weight: 700, spacing: 0 });
    svg += label(sx, 734 + (px === 32 ? 66 : 46), `${k} ${px}px`);
    sx += 180;
  });
});
sx = 20;
["today", "cinzel"].forEach((k) => {
  svg += `<g transform="translate(${sx + (k === "today" ? 0 : 360)} 800) scale(3)">${panel(0, 0, 118, 30)}${mark(59, 22, 12, k, { weight: 700 })}</g>`;
});
svg += label(20, 910, "left: today at 16 px x3. right: Cinzel Bold at 16 px x3.");

// 5. variants
svg += label(
  20,
  940,
  "5. variants (all at the 96 px end-card size, scaled 0.5): A Regular, B Bold + wide spacing, C Bold one colour",
);
[
  ["A: Regular, split", { weight: 400, spacing: 2, split: true }],
  ["B: Bold, spacing +8, split", { weight: 700, spacing: 8, split: true }],
  ["C: Bold, one colour", { weight: 700, spacing: 3, split: false }],
].forEach(([t, o], i) => {
  const x = 20 + i * 490;
  svg += panel(x, 950, 470, 110);
  svg += mark(x + 235, 1012, 56, "cinzel", o);
  svg += label(x + 6, 1076, t);
});

svg += label(
  20,
  1110,
  "Reading: lower case in Cinzel Decorative is true small caps, so 'ibe' and 'ars' sit as short capitals under a large swash V and W.",
);
svg += label(
  20,
  1130,
  "The V and W are the decorated capitals; the split between Vibe (friend blue) and Wars (foe red) holds in every variant.",
);
svg += label(
  20,
  1150,
  "Today's face: bold monospace (DejaVu Sans Mono Bold stands in for the player's ui-monospace).",
);

const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="1170">${svg}</svg>`;
const base = join(out, "4837-logo-study");
writeFileSync(`${base}.svg`, doc);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], {
  stdio: "ignore",
  env: { ...process.env, FONTCONFIG_FILE: conf },
});
rmSync(`${base}.svg`);
rmSync(tmp, { recursive: true, force: true });
