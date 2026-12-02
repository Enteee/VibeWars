/* eslint-disable @typescript-eslint/restrict-template-expressions -- SVG strings are built from numbers. */
// #4428/#4430 spirits study: three ghost variants (ritualist) and three holy-animal variants (ranger).
// Usage: node scripts/assets/4428-spirits-study.mjs docs/art   (needs inkscape)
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
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}" stop-opacity=".5"/></linearGradient>`;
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

// Ranger spirits: holy spirit animals. Pale holy gold, not the ritual green, so the two families
// split at a glance; same translucency, rim and ring as the ghosts.
const GOLD = "#ffd96b",
  LIGHT = "#fff8dc";
const mote = (x, y, r = 1.3) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${LIGHT}" opacity=".9"/>`;
// D: the stag. Antlered, with a halo ring of light behind its head.
function stag(team, id) {
  const body =
    "M-13 -20C-13 -26 -4 -26 3 -25C6 -30 9 -34 12 -35L16 -37L21 -35L19 -32L14 -31C12 -28 10 -25 11 -21L10 -10L7 -10L7 -17L-4 -17L-5 -10L-8 -10L-8 -17L-11 -10L-14 -10Z";
  return (
    `<defs>${grad(id, LIGHT, GOLD)}</defs>` +
    `<ellipse cx="14" cy="-38" rx="9" ry="9" fill="none" stroke="${GOLD}" stroke-width="1.6" opacity=".8"/>` +
    `<path d="M14 -37L11 -44L8 -47M11 -44L14 -48M16 -37L18 -44L21 -47M18 -44L15 -48" stroke="${team}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".9"/><path d="M14 -37L11 -44L8 -47M11 -44L14 -48M16 -37L18 -44L21 -47M18 -44L15 -48" stroke="${LIGHT}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
    rimmed(body, team, `url(#${id})`) +
    `<circle cx="18" cy="-35" r="1.2" fill="${DARK}"/>` +
    mote(-10, -34) +
    mote(-4, -40, 1)
  );
}
// E: the radiant wolf. A low hound ringed by rays of light: a companion beast made holy.
function hound(team, id) {
  const body =
    "M-15 -14C-15 -21 -8 -22 0 -21C4 -21 8 -22 11 -24L13 -29L16 -24L22 -22L25 -19L21 -16L15 -16L14 -10L11 -10L11 -15L-1 -15L-2 -10L-5 -10L-5 -14L-10 -10L-13 -10L-12 -14C-18 -17 -18 -24 -15 -27L-13 -20Z";
  const rays = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + 0.2;
    return `<path d="M${(Math.cos(a) * 20).toFixed(1)} ${(-18 + Math.sin(a) * 15).toFixed(1)}L${(Math.cos(a) * 27).toFixed(1)} ${(-18 + Math.sin(a) * 20).toFixed(1)}" stroke="${GOLD}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`;
  }).join("");
  return (
    `<defs>${grad(id, LIGHT, GOLD)}</defs>` +
    rays +
    rimmed(body, team, `url(#${id})`) +
    `<circle cx="18" cy="-22" r="1.3" fill="${DARK}"/>` +
    `<path d="M-15 -26C-20 -32 -17 -37 -13 -36" stroke="${LIGHT}" stroke-width="3" fill="none" stroke-linecap="round"/>`
  );
}
// F: the hawk. Wings spread, hovering, motes of light falling from it.
function hawk(team, id) {
  const wings =
    "M0 -26C-6 -36 -18 -40 -28 -36C-22 -33 -20 -30 -18 -27C-13 -29 -10 -24 -4 -22L-3 -17L3 -17L4 -22C10 -24 13 -29 18 -27C20 -30 22 -33 28 -36C18 -40 6 -36 0 -26Z";
  const body = "M0 -34C-4 -34 -5 -29 -4 -22L-5 -12L0 -14L5 -12L4 -22C5 -29 4 -34 0 -34Z";
  return (
    `<defs>${grad(id, LIGHT, GOLD)}</defs>` +
    rimmed(wings, team, `url(#${id})`) +
    rimmed(body, team, LIGHT) +
    `<circle cx="0" cy="-36" r="4.2" fill="${LIGHT}" stroke="${DARK}" stroke-width="1.2"/>` +
    `<path d="M3 -36L8 -34L3 -34Z" fill="${GOLD}" stroke="${DARK}" stroke-width=".8"/><circle cx="1.6" cy="-37" r=".9" fill="${DARK}"/>` +
    mote(-6, -8) +
    mote(5, -3, 1) +
    mote(-1, 2, 1.1)
  );
}

const rows = [
  {
    family: "Ritualist: ghosts of the dead",
    variants: [
      { lift: -1, name: "A  Sheet", fn: sheet, note: "classic sheet, scalloped hem" },
      { lift: -1, name: "B  Half-figure", fn: bust, note: "human head and arm, legs to mist" },
      { lift: -1, name: "C  Mourner", fn: mourner, note: "hooded robe, void face, flame" },
    ],
  },
  {
    family: "Ranger: holy spirit animals",
    variants: [
      { lift: 3, name: "D  Stag", fn: stag, note: "antlers, halo ring" },
      { lift: 3, name: "E  Radiant hound", fn: hound, note: "companion beast ringed by rays" },
      { lift: 3, name: "F  Hawk", fn: hawk, note: "wings spread, falling motes" },
    ],
  },
];
const floor = { ground: "#26303f", line: "#1c2431" };
const W = 260,
  H = 215,
  HEAD = 20;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${(H + HEAD) * 2 + 62}" font-family="DejaVu Sans, sans-serif">`;
const shadow = (r) => `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.5}" fill="#000" opacity=".4"/>`;
const ringOf = (team, r) =>
  `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.5}" fill="none" stroke="${team}" stroke-width="2" opacity=".8"/>`;
rows.forEach((row, r) => {
  svg += `<g transform="translate(0 ${r * (H + HEAD)})"><rect width="${W * 3}" height="${HEAD}" fill="#14181f"/><text x="8" y="14" fill="#eef6ff" font-size="12" font-weight="700">${row.family}</text></g>`;
  row.variants.forEach((v, c) => {
    svg += `<g transform="translate(${c * W} ${r * (H + HEAD) + HEAD})"><rect width="${W}" height="${H}" fill="${floor.ground}"/>`;
    for (let k = 0; k < 9; k++)
      svg += `<path d="M0 ${k * 30}H${W}M${k * 30} 0V${H}" stroke="${floor.line}" opacity=".6"/>`;
    svg += `<text x="8" y="16" fill="#eef6ff" font-size="12" font-weight="700">${v.name}</text><text x="8" y="29" fill="#9fb0c4" font-size="9">${v.note}</text>`;
    [FRIEND, FOE].forEach((team, i) => {
      svg += `<g transform="translate(${68 + i * 124} 118) scale(1.9)">${shadow(14)}${ringOf(team, 14)}<g transform="translate(0 ${v.lift})">${v.fn(team, `g${r}${c}${i}`)}</g></g>`;
    });
    [FRIEND, FOE].forEach((team, i) => {
      const ox = 40 + i * 124;
      svg += `<g transform="translate(${ox} 203)">${shadow(14)}${ringOf(team, 14)}<g transform="translate(0 ${v.lift})">${v.fn(team, `s${r}${c}${i}`)}</g></g>`;
      svg += `<g transform="translate(${ox + 38} 203)"><ellipse rx="9" ry="4.5" fill="#000" opacity=".4"/><rect x="-6" y="-38" width="12" height="38" rx="5" fill="${team}" stroke="${DARK}" stroke-width="1.5"/><circle cy="-42" r="6" fill="#d8c4a8" stroke="${DARK}" stroke-width="1.5"/></g>`;
    });
    svg += `</g>`;
  });
});
svg += `<rect y="${(H + HEAD) * 2}" width="${W * 3}" height="62" fill="#14181f"/><text x="8" y="${(H + HEAD) * 2 + 15}" fill="#eef6ff" font-size="10">Ritual green #76c96f vs holy gold #ffd96b: the family reads before the shape. 0.9 body heights, team rim + ground ring.</text><text x="8" y="${(H + HEAD) * 2 + 30}" fill="#9fb0c4" font-size="9">Big: 1.9x, friend blue and foe red. Small: true size beside a 46 px body. Rim 1.6 px outside a 1.4 px dark outline.</text><text x="8" y="${(H + HEAD) * 2 + 45}" fill="#9fb0c4" font-size="9">Reduced motion: no bob, no mote drift.</text></svg>`;
const dir = mkdtempSync(join(tmpdir(), "spirits-"));
writeFileSync(join(dir, "m.svg"), svg);
execFileSync("inkscape", [join(dir, "m.svg"), "-o", join(out, "4428-spirits-mock.png")], {
  stdio: "ignore",
});
