/* eslint-disable @typescript-eslint/restrict-template-expressions -- an SVG generator: numbers go into strings everywhere. */
// Study for #4814: a pit's tunnel mouth reads as a dark opening into the rock,
// darkest at the wall, brightening toward the pit floor, with a soft shadow on
// the floor in front.
//   node scripts/assets/4814-tunnel-mouth-study.mjs <out-dir>   (needs inkscape)
// Left: today (one flat pale fill). Right: proposed (five steps + floor shadow).
// Top-down 2.5D: the rock wall face stands at the top, the pit floor below it.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? ".";
mkdirSync(out, { recursive: true });

const FLOOR = "#7d8a8e"; // snow-biome floor, as in the other studies
const ROCK = "#4d4a4a";
const ROCK_LIT = "#6a6666";
const MOUTH_W = 120,
  MOUTH_D = 70;

/** Five steps from near-black at the wall to the floor's own colour at the lip. */
const STEPS = ["#0e0f12", "#1b1e22", "#2c3136", "#444b51", "#5f696e"];

function scene(x, y, proposed) {
  const mx = 40,
    my = 70; // mouth top-left inside the 200x200 scene
  const wall = `<rect x="0" y="0" width="200" height="${my}" fill="${ROCK}"/>
    <rect x="0" y="${my - 14}" width="200" height="14" fill="${ROCK_LIT}"/>`;
  const floor = `<rect x="0" y="${my}" width="200" height="130" fill="${FLOOR}"/>`;
  let mouth;
  if (proposed) {
    const h = MOUTH_D / STEPS.length;
    mouth = STEPS.map(
      (c, i) =>
        `<rect x="${mx}" y="${my + i * h}" width="${MOUTH_W}" height="${h + 0.5}" fill="${c}"/>`,
    ).join("");
    mouth += `<rect x="${mx}" y="${my}" width="6" height="${MOUTH_D}" fill="#000" opacity="0.35"/>
      <rect x="${mx + MOUTH_W - 6}" y="${my}" width="6" height="${MOUTH_D}" fill="#000" opacity="0.35"/>`;
  } else {
    mouth = `<rect x="${mx}" y="${my}" width="${MOUTH_W}" height="${MOUTH_D}" fill="#4b5457"/>`;
  }
  // soft shadow on the pit floor in front of the mouth, away from the light
  const shadow = proposed
    ? `<defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>
       <rect x="${mx - 8}" y="${my + MOUTH_D}" width="${MOUTH_W + 16}" height="26" fill="url(#sh)"/>`
    : "";
  const chevrons = [0, 1, 2]
    .map(
      (i) =>
        `<path d="M${mx + MOUTH_W / 2 - 14} ${my + MOUTH_D + 16 + i * 14} l14 -8 l14 8" fill="none" stroke="#c9d2d6" stroke-width="3" opacity="0.8"/>`,
    )
    .join("");
  return `<g transform="translate(${x} ${y})" clip-path="url(#clip)">${wall}${floor}${mouth}${shadow}${chevrons}</g>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="290"><rect width="800" height="290" fill="#161b22"/>
<defs><clipPath id="clip"><rect width="200" height="200"/></clipPath></defs>
${scene(10, 30, false)}${scene(230, 30, true)}
<g transform="translate(480 30) scale(0.5)">${scene(0, 0, false)}</g><g transform="translate(480 140) scale(0.5)">${scene(0, 0, true)}</g>
<text x="10" y="20" font-family="sans-serif" font-size="13" fill="#e6edf3">today: flat pale square</text>
<text x="230" y="20" font-family="sans-serif" font-size="13" fill="#e6edf3">proposed: dark gradient, shadow</text>
<text x="480" y="20" font-family="sans-serif" font-size="13" fill="#e6edf3">0.5x (overview)</text>
<text x="10" y="250" font-family="sans-serif" font-size="12" fill="#e6edf3">steps wall to lip: #0e0f12 #1b1e22 #2c3136 #444b51 #5f696e; side jambs black at 35%; floor shadow black 35% to 0 over 26 px.</text>
<text x="10" y="270" font-family="sans-serif" font-size="12" fill="#e6edf3">Black-grey, never blue: deep water stays told apart. Ramp chevrons kept. Floor #7d8a8e (snow map), rock #4d4a4a.</text>
</svg>`;
const base = join(out, "4814-tunnel-mouth-study");
writeFileSync(`${base}.svg`, svg);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);
