/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/restrict-plus-operands -- SVG strings are built from numbers. */
// #4583 canyon hall study: a top-down layout plan and four detail panels.
// Usage: node scripts/assets/4583-canyon-hall-study.mjs docs/art   (needs inkscape and magick)
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
const D = "#101418";
const GOLD = "#ffcc4d",
  PALEGOLD = "#fff1cc",
  ROCK = "#8a7a64",
  GROUND = "#74655a",
  VOID = "#2a2220",
  STONE = "#9a958c",
  STONED = "#6b675f",
  WATER = "#4ea6b8";
const F = 'font-family="DejaVu Sans"';
const txt = (x, y, t, s = 11, c = "#e8dfc8", a = "middle", w = "normal") =>
  `<text x="${x}" y="${y}" ${F} font-size="${s}" font-weight="${w}" fill="${c}" text-anchor="${a}">${t}</text>`;

// ---- Plan: map x 700..3400, y 1700..3000 at 0.29 ----
const S = 0.29,
  X0 = 700,
  Y0 = 1700;
const px = (x) => ((x - X0) * S).toFixed(1),
  py = (y) => ((y - Y0) * S).toFixed(1);
const rect = (x, y, w, h, fill, extra = "") =>
  `<rect x="${px(x)}" y="${py(y)}" width="${(w * S).toFixed(1)}" height="${(h * S).toFixed(1)}" fill="${fill}" ${extra}/>`;
const ell = (x, y, rx, ry, fill, extra = "") =>
  `<ellipse cx="${px(x)}" cy="${py(y)}" rx="${(rx * S).toFixed(1)}" ry="${(ry * S).toFixed(1)}" fill="${fill}" ${extra}/>`;
const dot = (x, y, r, fill) =>
  `<circle cx="${px(x)}" cy="${py(y)}" r="${r}" fill="${fill}" stroke="${D}" stroke-width="1"/>`;
const PW = 800,
  PH = Math.round(1300 * S) + 60;
let plan = `<rect width="${PW}" height="${PH}" fill="${VOID}"/>
<g transform="translate(0 30)">
${rect(700, 1700, 2700, 100, VOID)}
${rect(900, 1800, 2300, 600, GROUND)}
${rect(3180, 1780, 48, 180, ROCK, `stroke="${D}"`)}${rect(3180, 2320, 48, 100, ROCK, `stroke="${D}"`)}
${rect(3290, 1800, 110, 180, "#8a7a64", 'opacity=".7"')}
${rect(2200, 2412, 700, 400, "#6a5a44", `stroke="${D}" stroke-width="2"`)}
${rect(2800, 2388, 80, 24, "#c9b98f", `stroke="${GOLD}" stroke-width="1.5"`)}
${rect(2000, 2400, 200, 12, VOID)}
${rect(1500, 2400, 500, 4, VOID)}
${rect(700, 2910, 2700, 90, "#3a1f12")}`;
// water, tutor, statues, relic, shrine, lever, teleporter
plan += `${ell(2560, 2060, 90, 70, WATER, `stroke="#bfe9f0" stroke-width="1.5"`)}
${dot(3040, 2120, 4, "#59c2ff")}${txt(3040, ((2150 - Y0) * S + 12).toFixed(0), "tutor after the bridge", 9)}
<path d="M${px(3030)} ${py(2120)}Q${px(2800)} ${py(2200)} ${px(2650)} ${py(2080)}" fill="none" stroke="${GOLD}" stroke-dasharray="4 3" stroke-width="1.5"/>
${rect(2720, 2320, 40, 40, STONE, `stroke="${D}"`)}${rect(2940, 2320, 40, 40, STONE, `stroke="${D}"`)}
${txt(((2740 - X0) * S).toFixed(0), ((2310 - Y0) * S).toFixed(0), "statue A", 9)}${txt(((2960 - X0) * S).toFixed(0), ((2310 - Y0) * S).toFixed(0), "statue B", 9)}
${dot(2810, 2520, 5, "#f4f0d0")}${dot(2770, 2560, 5, "#9fe0c4")}
${ell(2300, 2650, 24, 14, "#c9b98f", `stroke="${GOLD}" stroke-width="2"`)}
${dot(2300, 2790, 4, "#c9a26a")}
${ell(2260, 2480, 28, 20, "#102a55", `stroke="#6fa0ff" stroke-width="2" stroke-dasharray="3 3"`)}`;
for (const x of [2380, 2540, 2700])
  for (const y of [2490, 2740]) plan += rect(x - 12, y - 12, 24, 24, STONED, `stroke="${D}"`);
for (const [x, y] of [
  [2640, 2610],
  [2570, 2570],
  [2450, 2640],
  [2500, 2700],
  [2400, 2570],
  [2600, 2680],
  [2330, 2600],
  [2680, 2560],
])
  plan += `<rect x="${px(x)}" y="${py(y)}" width="12" height="3" fill="#4f4640" transform="rotate(${(x % 40) - 20} ${px(x)} ${py(y)})"/>`;
plan += `
${txt(((3120 - X0) * S).toFixed(0), ((1870 - Y0) * S).toFixed(0), "drawbridge x3180", 10)}
${txt(((2560 - X0) * S).toFixed(0), ((2000 - Y0) * S).toFixed(0), "1 pool 140 x 110 at (2560,2060)", 10, WATER)}
${txt(((2830 - X0) * S).toFixed(0), ((2262 - Y0) * S).toFixed(0), "2 statue door", 10, GOLD)}
${txt(((2550 - X0) * S).toFixed(0), ((2455 - Y0) * S).toFixed(0), "3 holy hall 700 x 400, x2200..2900 y2412..2812", 10, "#fff1cc")}
${txt(((2300 - X0) * S).toFixed(0), ((2625 - Y0) * S).toFixed(0), "shrine", 9)}
${txt(((2300 - X0) * S + 26).toFixed(0), ((2800 - Y0) * S + 3).toFixed(0), "4 hidden lever", 9, "#c9a26a", "start")}
${txt(((2220 - X0) * S + 40).toFixed(0), ((2475 - Y0) * S).toFixed(0), "teleporter", 9, "#9fc0ff", "start")}
${txt(((2790 - X0) * S).toFixed(0), ((2515 - Y0) * S).toFixed(0), "relic + ghost", 9)}
${txt(((1500 - X0) * S).toFixed(0), ((2100 - Y0) * S).toFixed(0), "trail west to the north column (unchanged)", 10, "#e8dfc8")}
${txt(((2000 - X0) * S).toFixed(0), ((2960 - Y0) * S).toFixed(0), "lower-gorge pit y2910: hall south wall 98 u thick", 9, "#e8a888")}
</g>
${txt(10, 20, "Plan, canyon map units. Mid row y1800..2400 west of the drawbridge; the hall hangs south of it.", 12, "#fff", "start", "bold")}`;

// ---- Detail panels, 400x290 each ----
const W = 400,
  H = 290;
const panel = (n, title, body) =>
  `<g transform="translate(${((n - 1) % 2) * W} ${Math.floor((n - 1) / 2) * H})"><rect width="${W}" height="${H}" fill="#3a3128" stroke="#000" stroke-width="2"/>
<rect y="${H - 110}" width="${W}" height="110" fill="#2e271f"/>${body}${txt(8, 16, `${n}. ${title}`, 12, "#e8dfc8", "start", "bold")}</g>`;
const box = (x, y, w, h, d, c) =>
  `<path d="M${x} ${y}h${w}v${-h}h${-w}Z" fill="${c}" stroke="${D}" stroke-width="1.5"/><path d="M${x} ${y - h}l${d} ${-d * 0.5}h${w}l${-d} ${d * 0.5}Z" fill="#fff" fill-opacity=".2" stroke="${D}" stroke-width="1.5"/><path d="M${x + w} ${y}l${d} ${-d * 0.5}v${-h}l${-d} ${d * 0.5}Z" fill="#000" fill-opacity=".3" stroke="${D}" stroke-width="1.5"/>`;
const body = (x, y, c = "#59c2ff") =>
  `<rect x="${x - 6}" y="${y - 46}" width="12" height="46" rx="4" fill="${c}" stroke="${D}" stroke-width="1.5"/><circle cx="${x}" cy="${y - 52}" r="6" fill="#e8c9a0" stroke="${D}" stroke-width="1.5"/>`;
// statue: plinth + stone warrior; kind 0 shield, 1 spear
const statue = (x, y, kind, lit) => `
<ellipse cx="${x + 10}" cy="${y + 4}" rx="30" ry="8" fill="#000" opacity=".35"/>
${box(x - 20, y, 40, 14, 8, STONE)}
<path d="M${x - 9} ${y - 14}v-34h18v34Z" fill="${STONE}" stroke="${D}" stroke-width="1.5"/>
<path d="M${x + 9} ${y - 14}v-34l5 -2v34Z" fill="#000" fill-opacity=".3"/>
<circle cx="${x}" cy="${y - 56}" r="7" fill="${STONE}" stroke="${D}" stroke-width="1.5"/>
${kind === 0 ? `<ellipse cx="${x - 12}" cy="${y - 34}" rx="7" ry="11" fill="${STONED}" stroke="${D}" stroke-width="1.5"/>` : `<path d="M${x + 14} ${y - 10}L${x + 14} ${y - 70}" stroke="${STONED}" stroke-width="3"/><path d="M${x + 14} ${y - 70}l-3 8h6Z" fill="#c9c3b8" stroke="${D}"/>`}
${lit ? `<ellipse cx="${x}" cy="${y + 2}" rx="34" ry="11" fill="none" stroke="${GOLD}" stroke-width="2"/><path d="M${x - 6} ${y - 40}l-5 -4M${x + 8} ${y - 34}l5 -5M${x} ${y - 26}l0 -6" stroke="${PALEGOLD}" stroke-width="2"/>` : ""}`;
const rune = (x, y, on) =>
  `<circle cx="${x}" cy="${y}" r="8" fill="${on ? GOLD : "#3a3430"}" stroke="${D}" stroke-width="1.5"/><path d="M${x - 4} ${y}h8M${x} ${y - 4}v8" stroke="${on ? "#fff1cc" : "#59534d"}" stroke-width="1.5"/>`;
// 2. statue door
const door = (
  x,
  lit1,
  lit2,
  open,
) => `<g transform="translate(${x} 70) scale(.6)">${box(-110, 190, 70, 110, 12, ROCK)}${box(40, 190, 70, 110, 12, ROCK)}
<rect x="-40" y="${open ? 188 : 100}" width="80" height="${open ? 2 : 90}" fill="#c9b98f" stroke="${GOLD}" stroke-width="2"/>
${open ? `<rect x="-40" y="110" width="80" height="80" fill="#1a1410"/>` : `<path d="M-14 128h28M0 114v28" stroke="${GOLD}" stroke-width="3"/><circle cx="0" cy="128" r="16" fill="none" stroke="${GOLD}" stroke-width="2"/>`}
${rune(-26, 96, lit1)}${rune(26, 96, lit2)}
${statue(-92, 250, 0, lit1)}${statue(92, 250, 1, lit2)}</g>`;
const p2 = `${door(100, false, false, false)}${door(300, true, true, true)}
${txt(100, 276, "both quiet: shut", 10)}${txt(300, 276, "both hit within 2 s: open", 10)}
${txt(200, 40, "Statues 240 u apart; pale stone door, gold inlay.", 10)}
${txt(200, 54, "A hit lights its rune and a gold ring for 2 s.", 10)}
${txt(200, 68, "Stone chips on each hit; statues never fall.", 10)}`;
// 3. hall interior
let hall = `<path d="M0 80h400v70H0Z" fill="#5e5244" stroke="${D}"/><path d="M0 150h400v140H0Z" fill="#6a5a44"/>
<path d="M0 150h400" stroke="${D}" stroke-width="2"/>
<path d="M90 80l50 70h-40ZM260 80l50 70h-40Z" fill="#fff1cc" opacity=".16"/>
<ellipse cx="200" cy="230" rx="170" ry="40" fill="#ffcc4d" opacity=".12"/>`;
for (const x of [60, 160, 260, 360]) hall += box(x - 12, 175, 24, 80, 8, STONED);
for (const [x, y] of [
  [100, 255],
  [150, 265],
  [200, 250],
  [250, 268],
  [300, 258],
  [130, 240],
  [330, 245],
  [60, 262],
])
  hall += `<g transform="translate(${x} ${y}) rotate(${(x % 30) - 15})"><rect x="-20" y="-4" width="40" height="8" rx="3" fill="${["#6b5f52", "#4f5358", "#5a4d42"][x % 3]}" stroke="${D}"/></g>`;
hall += `${box(340, 210, 40, 12, 8, "#c9b98f")}<rect x="344" y="190" width="16" height="20" rx="3" fill="${GOLD}" stroke="${D}"/><ellipse cx="350" cy="196" rx="30" ry="14" fill="${GOLD}" opacity=".25"/>
${body(40, 262, "#f4f0d0")}<rect x="32" y="206" width="16" height="58" rx="5" fill="#9fe0c4" opacity=".5"/>
${body(120, 270)}
${txt(200, 40, "Hall 700 x 400: relic at the door end, shrine 600 u away.", 10)}
${txt(200, 54, "Pillar rows leave a 160 u aisle; 8 fallen bodies.", 10)}
${txt(200, 68, "Lights: hall (2550,2610) r320 + shrine (2260,2640) r200.", 10, GOLD)}
${txt(200, 284, "Ghost: in-game ghostly-hero figure; relic beside it.", 10)}`;
const p3 = hall;
// 4. pool + teleporter
const p4 = `<ellipse cx="110" cy="210" rx="80" ry="30" fill="${WATER}" stroke="#bfe9f0" stroke-width="2"/>
<ellipse cx="110" cy="210" rx="56" ry="18" fill="none" stroke="#e6fbff" stroke-opacity=".6" stroke-dasharray="6 5"/>
<path d="M60 205q20 -4 40 0t40 0" fill="none" stroke="#fff" stroke-opacity=".6"/>
<path d="M45 222v-22M52 224v-16M178 214v-20" stroke="#4a6a3a" stroke-width="3"/>
${body(260, 262)}${txt(260, 276, "tutor, blinded", 10)}
${txt(110, 262, "shallow pool, clear teal on dusty grey", 10)}
<g transform="translate(60 120)">${txt(0, 0, "ping here ->", 10, GOLD)}</g>
<g transform="translate(300 160)"><ellipse cx="0" cy="40" rx="42" ry="14" fill="#1a1a22" stroke="${D}" stroke-width="2"/><ellipse cx="0" cy="38" rx="30" ry="9" fill="#0c0c14" stroke="#3a4a6a" stroke-width="2"/></g>
<g transform="translate(300 80)"><ellipse cx="0" cy="40" rx="42" ry="14" fill="#102a55" stroke="#6fa0ff" stroke-width="2"/><ellipse cx="0" cy="38" rx="26" ry="8" fill="#6fa0ff" opacity=".7"/><ellipse cx="0" cy="38" rx="10" ry="3" fill="#fff"/></g>
${txt(340, 130, "lit after lever", 10, "#9fc0ff")}${txt(340, 230, "dormant", 10)}
${txt(200, 40, "Pool 140 x 110, 440 u west of the tutor: wading washes the dust.", 10)}
${txt(200, 54, "Teleporter: existing teleport look; dark ring and no glow until the lever.", 10)}`;
const dir = mkdtempSync(join(tmpdir(), "hall-"));
const planSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}">${plan}</svg>`;
const detSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}">${panel(1, "Pool (ping target) and teleporter, dormant / lit", p4)}${panel(2, "Statue door, shut / open", p2)}${panel(3, "Holy hall interior", p3)}${panel(4, "Draw order and light", `${txt(200, 60, "Ground pass: pool, hall floor, fallen bodies.", 11)}${txt(200, 84, "Wall pass: statues, door, pillars, relic, shrine.", 11)}${txt(200, 108, "Teleporter and lever: ground / wall pass, own glow.", 11)}${txt(200, 150, "No new map layer: everything is layer 1.", 11, GOLD)}${txt(200, 174, "Hall lights 2; the tunnel, junction and exit lights go.", 11)}`)}</svg>`;
for (const [name, svg, w] of [
  ["4579-canyon-hall-plan", planSvg, PW],
  ["4579-canyon-hall-details", detSvg, W * 2],
]) {
  const f = join(dir, `${name}.svg`);
  writeFileSync(f, svg);
  execFileSync("inkscape", [f, "-o", join(out, `${name}.png`), "-w", `${w}`], { stdio: "ignore" });
  execFileSync("magick", [join(out, `${name}.png`), "-colors", "128", join(out, `${name}.png`)]);
}

// ---- High ground (#4591): plan (top) and side section (bottom), 800x420 ----
{
  const HS = 0.8 * (800 / 1000) * 0.8; // plan scale: x 3150..4150 -> 640 px
  const hx = (x) => (80 + (x - 3150) * HS).toFixed(1),
    hy = (y) => (40 + (y - 1780) * HS).toFixed(1),
    hw = (w) => (w * HS).toFixed(1);
  const hr = (x, y, w, h, fill, extra = "") =>
    `<rect x="${hx(x)}" y="${hy(y)}" width="${hw(w)}" height="${hw(h)}" fill="${fill}" ${extra}/>`;
  const ht = (x, y, t, c = "#e8dfc8", a = "middle") => txt(hx(x), hy(y), t, 10, c, a);
  let g = `<rect width="800" height="660" fill="${VOID}"/>
${txt(10, 18, "High ground: wall-to-wall ledge, ramp and low entry (map units, layer 1 ground, layer 2 deck)", 12, "#fff", "start", "bold")}
${hr(3150, 1780, 1000, 640, GROUND)}
${hr(3180, 1780, 48, 180, ROCK, `stroke="${D}"`)}${hr(3180, 2320, 48, 100, ROCK, `stroke="${D}"`)}${hr(3180, 1960, 48, 360, "#7a4e26", `stroke="${D}"`)}
${hr(3290, 1800, 620, 600, "#a8977c", `stroke="${D}" stroke-width="2"`)}
${hr(3290, 2140, 620, 260, "#3a2f26", 'opacity=".75"')}
${hr(3910, 1800, 140, 280, "#c4b190", `stroke="${GOLD}" stroke-width="1.5"`)}
<path d="M${hx(3910)} ${hy(1800)}L${hx(4050)} ${hy(2080)}H${hx(3910)}Z" fill="#000" opacity=".15"/>`;
  for (let x = 3930; x < 4050; x += 28)
    g += `<path d="M${hx(x)} ${hy(1830)}V${hy(2060)}" stroke="${D}" stroke-opacity=".4"/>`;
  g += `${ht(3600, 1960, "DECK  3290..3910 x 1800..2400, wall to wall", "#2a2220")}
${ht(3980, 2120, "RAMP  3910..4050 x 1800..2080", GOLD)}
${ht(4020, 2300, "LOW ENTRY  y2140..2400, open, layer 1", "#fff1cc")}
<path d="M${hx(4140)} ${hy(2270)}H${hx(3300)}" stroke="#fff1cc" stroke-width="2" stroke-dasharray="6 4"/>
${hr(3590, 2255, 30, 30, "#59c2ff", `stroke="${D}"`)}${ht(3600, 2250, "tutor waits (3600, 2270)", "#fff1cc")}
${ht(3200, 1790, "drawbridge", "#e8dfc8")}
${ht(3500, 2415, "passage ends at the bridge gate", "#e8dfc8")}`;
  // side section from the south: ground, deck, ramp, arch
  const sy = 520;
  g += `<g transform="translate(0 ${sy - 40})">
<rect x="80" y="70" width="640" height="70" fill="#2e271f"/>
${txt(10, 60, "Section from the south", 12, "#fff", "start", "bold")}
<path d="M200 70h300v-12H200Z" fill="#fff" opacity=".2"/>
<path d="M200 140V58h300v82Z" fill="#a8977c" stroke="${D}" stroke-width="2"/>
<path d="M200 58l14 -8h300l-14 8Z" fill="#c4b190" stroke="${D}" stroke-width="1.5"/>
<path d="M500 140V58l14 -8v90Z" fill="#000" opacity=".3"/>
<path d="M280 140V96a60 36 0 0 1 120 0V140Z" fill="#14100c" stroke="${D}" stroke-width="2"/>
<path d="M520 140L580 90V140Z" fill="#c4b190" stroke="${GOLD}" stroke-width="1.5"/>
<path d="M520 140L580 90" stroke="${GOLD}" stroke-width="2"/>
<rect x="334" y="94" width="12" height="46" rx="4" fill="#59c2ff" stroke="${D}" stroke-width="1.5"/><circle cx="340" cy="88" r="6" fill="#e8c9a0" stroke="${D}"/>
<rect x="580" y="60" width="12" height="46" rx="4" fill="#e8c27a" stroke="${D}" stroke-width="1.5" transform="translate(30 -10)"/>
${txt(340, 160, "arch: dark, tutor under it", 10)}${txt(560, 160, "ramp: bright, sloped", 10, GOLD)}${txt(350, 40, "deck top: lit pale stone, lighter than the ground; its south face is a dark retaining wall", 10)}
</g>`;
  g += txt(
    400,
    650,
    "Up vs under in one glance: the deck is the lightest large thing and the arch the darkest. Low entry gets a pale-gold lintel mark; no new light.",
    10,
  );
  const hsvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="660">${g}</svg>`;
  const hf = join(dir, "high.svg");
  writeFileSync(hf, hsvg);
  const o = join(out, "4579-canyon-high-ground.png");
  execFileSync("inkscape", [hf, "-o", o, "-w", "800"], { stdio: "ignore" });
  execFileSync("magick", [o, "-colors", "128", o]);
}
