/* eslint-disable @typescript-eslint/restrict-template-expressions -- SVG strings are built from numbers. */
// #4428 ghost study: three "deceased human ghost" variants for binding-ritual spirits.
// Usage: node scripts/assets/ghost-study.mjs docs/art   (needs inkscape)
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
const FRIEND = "#59c2ff",
  FOE = "#ff7b72",
  DARK = "#101418",
  GREEN = "#76c96f",
  CORE = "#eaffe4";
// Ghosts stand with their feet at (0,0); a body is 46 px tall, a ghost 0.9 of that.
// Every ghost: pale ritual green, ragged hem floating 5 px above its ground shadow, team
// colour as a 1.6 px rim outside the dark outline and as a ground ring.
const grad = (id, a, b) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity=".25"/></linearGradient>`;
const rimmed = (d, team, fill) =>
  `<path d="${d}" fill="none" stroke="${team}" stroke-width="4.2" stroke-linejoin="round" opacity=".9"/><path d="${d}" fill="${fill}" stroke="${DARK}" stroke-width="1.4" stroke-linejoin="round"/>`;
const eyes = (y, s = 1, glow = false) =>
  [-1, 1]
    .map(
      (k) =>
        `<ellipse cx="${k * 3.4 * s}" cy="${y}" rx="${1.7 * s}" ry="${2.6 * s}" fill="${glow ? CORE : DARK}"/>`,
    )
    .join("");

// A: the sheet. A shrouded sheet-and-hollow-eyes figure with a scalloped hem: the classic.
function sheet(team, id) {
  const d =
    "M0 -42C-8 -42 -11 -36 -11 -30C-12 -22 -15 -14 -15 -6L-11 -9L-7.5 -5L-3.7 -9L0 -5L3.7 -9L7.5 -5L11 -9L15 -6C15 -14 12 -22 11 -30C11 -36 8 -42 0 -42Z";
  return (
    `<defs>${grad(id, CORE, GREEN)}</defs>` +
    rimmed(d, team, `url(#${id})`) +
    `<path d="M-11 -24C-17 -22 -19 -16 -17 -12M11 -24C17 -22 19 -16 17 -12" stroke="${DARK}" stroke-width="1.4" fill="none"/>` +
    eyes(-32) +
    `<ellipse cx="0" cy="-25" rx="2" ry="2.8" fill="${DARK}"/>`
  );
}
// B: the half-figure. A readable human: head, hair, shoulders and a reaching arm; the legs
// dissolve into a tail of mist, so it is a person who died, not a costume.
function bust(team, id) {
  const body =
    "M-6 -42C-11 -42 -11 -33 -7 -30C-14 -28 -17 -22 -16 -15L-13 -13C-12 -18 -10 -20 -9 -20C-9 -14 -7 -9 -4 -5C-2 -3 1 -3 3 -6C7 -9 9 -14 9 -20C11 -20 13 -18 14 -13L17 -15C17 -22 14 -28 7 -30C11 -33 11 -42 6 -42Z";
  return (
    `<defs>${grad(id, CORE, GREEN)}</defs>` +
    rimmed(body, team, `url(#${id})`) +
    `<path d="M-7 -41C-8 -36 -9 -33 -10 -30M7 -41C8 -36 9 -33 10 -30" stroke="${DARK}" stroke-width="1.6" fill="none"/>` +
    eyes(-35, 0.9) +
    `<ellipse cx="0" cy="-29.5" rx="1.5" ry="2.2" fill="${DARK}"/>` +
    // a reaching hand
    `<path d="M14 -14L22 -22" stroke="${team}" stroke-width="5.2" stroke-linecap="round"/><path d="M14 -14L22 -22" stroke="${CORE}" stroke-width="2.6" stroke-linecap="round"/>`
  );
}
// C: the mourner. A hooded, robed figure with a void face, two glowing eyes, long hanging
// sleeves and a green flame held in its hands: the most distinct at 1x.
function mourner(team, id) {
  const d =
    "M0 -43L-7 -38C-9 -33 -8 -30 -9 -26C-13 -18 -16 -12 -15 -6L-11 -8L-7 -5L-3 -8L1 -5L5 -8L9 -5L12 -8L15 -6C16 -12 13 -18 10 -26C9 -30 9 -33 7 -38Z";
  return (
    `<defs>${grad(id, "#c7e8c3", "#4f8f4b")}</defs>` +
    rimmed(d, team, `url(#${id})`) +
    `<path d="M0 -38C-5 -38 -6 -32 -5 -29C-3 -27 3 -27 5 -29C6 -32 5 -38 0 -38Z" fill="${DARK}"/>` +
    eyes(-33, 0.75, true) +
    `<path d="M-8 -22C-12 -17 -9 -12 -4 -14L4 -14C9 -12 12 -17 8 -22" fill="#9fd49a" stroke="${DARK}" stroke-width="1.2"/>` +
    `<path d="M0 -22C-5 -26 -1 -29 0 -33C1 -29 5 -26 0 -22Z" transform="translate(0 6) scale(.9)" fill="${CORE}" stroke="${GREEN}" stroke-width="1"/>` +
    `<circle cx="0" cy="-17" r="9" fill="${GREEN}" opacity=".25"/>`
  );
}

const variants = [
  { name: "A  Sheet", fn: sheet, note: "classic sheet, scalloped hem, hollow eyes" },
  { name: "B  Half-figure", fn: bust, note: "human head, hair, shoulders, reaching arm" },
  { name: "C  Mourner", fn: mourner, note: "hooded robe, void face, glowing eyes, held flame" },
];
const floor = { ground: "#26303f", line: "#1c2431" };
const W = 300,
  H = 330;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H + 70}" font-family="DejaVu Sans, sans-serif">`;
const shadow = (r) => `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.5}" fill="#000" opacity=".4"/>`;
const ringOf = (team, r) =>
  `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.5}" fill="none" stroke="${team}" stroke-width="2" opacity=".8"/>`;
variants.forEach((v, c) => {
  svg += `<g transform="translate(${c * W} 0)"><rect width="${W}" height="${H}" fill="${floor.ground}"/>`;
  for (let k = 0; k < 11; k++)
    svg += `<path d="M0 ${k * 30}H${W}M${k * 30} 0V${H}" stroke="${floor.line}" opacity=".6"/>`;
  svg += `<text x="8" y="18" fill="#eef6ff" font-size="13" font-weight="700">${v.name}</text><text x="8" y="34" fill="#9fb0c4" font-size="10">${v.note}</text>`;
  // big (3x), friend and foe
  [FRIEND, FOE].forEach((team, i) => {
    svg += `<g transform="translate(${80 + i * 140} 210) scale(2.6)">${shadow(14)}${ringOf(team, 14)}<g transform="translate(0 -5)">${v.fn(team, `g${c}${i}`)}</g></g>`;
  });
  // true size, with a body beside it for scale, friend then foe
  svg += `<text x="8" y="268" fill="#9fb0c4" font-size="10">true size, with a body (46 px) beside it</text>`;
  [FRIEND, FOE].forEach((team, i) => {
    const ox = 60 + i * 140;
    svg += `<g transform="translate(${ox} 318)">${shadow(14)}${ringOf(team, 14)}<g transform="translate(0 -5)">${v.fn(team, `s${c}${i}`)}</g></g>`;
    svg += `<g transform="translate(${ox + 38} 318)"><ellipse rx="9" ry="4.5" fill="#000" opacity=".4"/><rect x="-6" y="-38" width="12" height="38" rx="5" fill="${team}" stroke="${DARK}" stroke-width="1.5"/><circle cy="-42" r="6" fill="#d8c4a8" stroke="${DARK}" stroke-width="1.5"/></g>`;
  });
  svg += `</g>`;
});
svg += `<rect y="${H}" width="${W * 3}" height="70" fill="#14181f"/><text x="8" y="${H + 18}" fill="#eef6ff" font-size="11">All three: ritual green, 0.9 body heights, hem 5 px over its shadow, team rim and ground ring.</text><text x="8" y="${H + 36}" fill="#9fb0c4" font-size="10">Stack: 11 slices as today, but cut as the figure's front silhouette per heading (A, C: sheet and robe turn as one column; B: head, shoulder and arm slices).</text><text x="8" y="${H + 52}" fill="#9fb0c4" font-size="10">Kinds stay told apart by the existing look icon and range ring; reduced motion: no bob.</text></svg>`;
const dir = mkdtempSync(join(tmpdir(), "ghost-"));
writeFileSync(join(dir, "m.svg"), svg);
execFileSync("inkscape", [join(dir, "m.svg"), "-o", join(out, "4428-ghost-study.png")], {
  stdio: "ignore",
});
