/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unsafe-assignment -- an SVG generator: numbers and untyped args go into strings everywhere. */
// Study for #4813: a mire zone on snow reads as slush, not a green bubbling bog.
//   node scripts/assets/4813-slush-study.mjs <out-dir>   (needs inkscape)
// Three swatches on the snow ground: today's mire, the proposed slush, and the
// slush at walk-level size beside a figure-sized (28 px) marker.
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2] ?? ".";
mkdirSync(out, { recursive: true });

const SNOW = "#e4ecef"; // palette snow: mix(ground #7d8a8e, #f0f4f7, 0.88)
const noise = (id, freq, seed) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="3" seed="${seed}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.6 -0.55"/></filter>`;

/** One zone swatch: an ellipse of material on snow with a ragged melt rim. */
function swatch(x, y, label, kind) {
  const bog = kind === "bog";
  const base = bog ? "#38401f" : "#566878";
  const mid = bog ? "#3a4220" : "#6a8092";
  const sheen = bog ? "#78825a" : "#c4d6e2";
  const rim = bog ? "#4a4a28" : "#9aa6a8";
  const bubbles = bog
    ? [
        [60, 70],
        [110, 95],
        [150, 60],
        [90, 110],
        [135, 120],
      ]
        .map(
          ([bx, by]) =>
            `<circle cx="${bx}" cy="${by}" r="5" fill="none" stroke="#5a6432" stroke-width="2"/>`,
        )
        .join("")
    : "";
  const id = kind;
  return `<g transform="translate(${x} ${y})">
  <rect width="200" height="170" fill="${SNOW}"/>
  <defs><clipPath id="c${id}"><ellipse cx="100" cy="85" rx="86" ry="62"/></clipPath>${noise(`n${id}`, 0.03, 4)}${noise(`s${id}`, 0.06, 9)}</defs>
  <ellipse cx="100" cy="85" rx="92" ry="68" fill="${rim}" opacity="0.55"/>
  <ellipse cx="100" cy="85" rx="86" ry="62" fill="${base}"/>
  <g clip-path="url(#c${id})">
    <rect width="200" height="170" fill="${mid}" filter="url(#n${id})" opacity="0.8"/>
    <rect width="200" height="170" fill="${sheen}" filter="url(#s${id})" opacity="${bog ? 0.22 : 0.5}"/>
    ${
      bog
        ? ""
        : [
            [50, 60],
            [140, 70],
            [100, 112],
            [70, 100],
            [150, 105],
          ]
            .map(
              ([fx, fy]) =>
                `<ellipse cx="${fx}" cy="${fy}" rx="9" ry="4" fill="#d9e4ea" opacity="0.5"/>`,
            )
            .join("")
    }
    ${
      bog
        ? ""
        : [
            [85, 50],
            [120, 125],
            [55, 85],
          ]
            .map(
              ([fx, fy]) =>
                `<ellipse cx="${fx}" cy="${fy}" rx="6" ry="3" fill="#7a736a" opacity="0.7"/>`,
            )
            .join("")
    }
    ${bubbles}
  </g>
  <text x="8" y="162" font-family="sans-serif" font-size="12" fill="#1c2a33">${label}</text>
</g>`;
}

const small = (x, y, kind) =>
  `<g transform="translate(${x} ${y}) scale(0.45)">${swatch(0, 0, "", kind)}</g>`;
const W = 900;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="260"><rect width="${W}" height="260" fill="#161b22"/>
${swatch(10, 10, "today: green bubbling bog", "bog")}
${swatch(220, 10, "proposed: slush", "slush")}
${small(440, 10, "bog")}${small(440, 90, "slush")}
<text x="440" y="180" font-family="sans-serif" font-size="11" fill="#e6edf3">same two at 0.45x (overview)</text>
<text x="10" y="205" font-family="sans-serif" font-size="12" fill="#e6edf3">slush: base #566878, body #6a8092, sheen #c4d6e2 (slow, no bubbles), dirty-snow rim #9aa6a8, grey-brown grit #7a736a, pale melt flecks #d9e4ea</text>
<text x="10" y="225" font-family="sans-serif" font-size="12" fill="#e6edf3">on snow ground #e4ecef; footprint, edge and slow-ground read unchanged. Cool and blue-grey: never green.</text>
</svg>`;
const base = join(out, "4813-slush-study");
writeFileSync(`${base}.svg`, svg);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);
