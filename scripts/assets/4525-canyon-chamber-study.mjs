/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/restrict-plus-operands -- SVG strings are built from numbers. */
// #4525 canyon chamber study: six elements, one 1560x760 PNG.
// Usage: node scripts/assets/4525-canyon-chamber-study.mjs docs/art   (needs inkscape)
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
const D = "#101418"; // outline, visual-style §4
const GOLD = "#ffcc4d",
  PALEGOLD = "#fff1cc";
const OAK = "#7a4e26",
  IRON = "#2a2a30",
  ROCK = "#8a7a64", // canyon sandstone
  ROCKD = "#5e5244",
  GROUND = "#3a3128";
const W = 520,
  H = 380;
const panel = (n, title, body) =>
  `<g transform="translate(${((n - 1) % 3) * W} ${Math.floor((n - 1) / 3) * H})">
<rect width="${W}" height="${H}" fill="${GROUND}" stroke="#000" stroke-width="2"/>
<rect y="${H - 150}" width="${W}" height="150" fill="#2e271f"/>
${body}
<text x="10" y="20" font-family="DejaVu Sans" font-weight="bold" font-size="14" fill="#e8dfc8">${n}. ${title}</text></g>`;
// A lit box: front face, lighter top, darker right face. (x,y) = front-left-bottom.
const box = (x, y, w, h, d, c, dk = "#000") =>
  `<path d="M${x} ${y}h${w}v${-h}h${-w}Z" fill="${c}" stroke="${D}" stroke-width="1.5"/>
<path d="M${x} ${y - h}l${d} ${-d * 0.5}h${w}l${-d} ${d * 0.5}Z" fill="#fff" fill-opacity=".18" stroke="${D}" stroke-width="1.5"/>
<path d="M${x + w} ${y}l${d} ${-d * 0.5}v${-h}l${-d} ${d * 0.5}Z" fill="${dk}" fill-opacity=".3" stroke="${D}" stroke-width="1.5"/>`;
const label = (x, y, t) =>
  `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">${t}</text>`;
const body = (x, y, c = "#59c2ff") =>
  `<rect x="${x - 6}" y="${y - 46}" width="12" height="46" rx="4" fill="${c}" stroke="${D}" stroke-width="1.5"/><circle cx="${x}" cy="${y - 52}" r="6" fill="#e8c9a0" stroke="${D}" stroke-width="1.5"/>`;

// 1. Drawbridge: wall gap with a ditch. Raised (left), lowered (right).
function bridge(x0, lowered) {
  const gw = 150;
  let s = `<g transform="translate(${x0} 0)">`;
  s += box(-gw / 2 - 60, 250, 60, 120, 16, ROCK, "#000");
  s += box(gw / 2, 250, 60, 120, 16, ROCK, "#000");
  s += `<rect x="${-gw / 2}" y="250" width="${gw}" height="60" fill="#0c0a08" stroke="${D}" stroke-width="1.5"/>`; // ditch
  s += `<rect x="${-gw / 2}" y="250" width="${gw}" height="14" fill="#000" opacity=".5"/>`;
  s += box(-gw / 2 - 4, 150, gw + 8, 12, 12, "#4a3a2a"); // lintel with the windlass
  s += `<circle cx="${-gw / 2 + 14}" cy="144" r="7" fill="#6a6560" stroke="${D}" stroke-width="1.5"/><circle cx="${gw / 2 - 14}" cy="144" r="7" fill="#6a6560" stroke="${D}" stroke-width="1.5"/>`;
  if (!lowered) {
    // leaf stands upright in the opening: oak planks, iron bands, chains up, visible gap below it
    s += `<rect x="${-gw / 2 + 6}" y="164" width="${gw - 12}" height="86" fill="${OAK}" stroke="${D}" stroke-width="1.5"/>`;
    for (let i = 1; i < 6; i++)
      s += `<path d="M${-gw / 2 + 6 + (i * (gw - 12)) / 6} 164v86" stroke="${D}" stroke-opacity=".6"/>`;
    s += `<path d="M${-gw / 2 + 6} 190h${gw - 12}M${-gw / 2 + 6} 228h${gw - 12}" stroke="${IRON}" stroke-width="6"/>`;
    s += `<path d="M${-gw / 2 + 14} 151L${-gw / 2 + 20} 190M${gw / 2 - 14} 151L${gw / 2 - 20} 190" stroke="#6a6560" stroke-width="3" stroke-dasharray="5 2"/>`;
    s += `<rect x="${-gw / 2 + 10}" y="250" width="${gw - 20}" height="5" fill="#000" opacity=".5"/>`;
    s += label(0, 330, "RAISED: bridge pulled up, chains taut,");
    s += label(0, 344, "ditch open below: blocks");
  } else {
    // deck lies across the ditch: planks run north-south, chains slack, warm light on top
    s += `<path d="M${-gw / 2 + 4} 250h${gw - 8}l12 60h${-gw + 32}Z" fill="${OAK}" stroke="${D}" stroke-width="1.5"/>`;
    for (let i = 0; i < 7; i++)
      s += `<path d="M${-gw / 2 + 6 + i * 20} 252l${-2 + i * 0.5} 56" stroke="${D}" stroke-opacity=".6"/>`;
    s += `<path d="M${-gw / 2 + 4} 250h${gw - 8}" stroke="${IRON}" stroke-width="5"/>`;
    s += `<path d="M${-gw / 2 + 14} 151Q${-gw / 2 + 4} 200 ${-gw / 2 + 8} 252M${gw / 2 - 14} 151Q${gw / 2 - 4} 200 ${gw / 2 - 8} 252" fill="none" stroke="#6a6560" stroke-width="3" stroke-dasharray="5 2"/>`;
    s += `<path d="M${-gw / 2 + 4} 252h${gw - 8}" stroke="#ffd9a0" stroke-opacity=".5" stroke-width="2"/>`;
    s += body(0, 290);
    s += label(0, 330, "LOWERED: a plank deck across the ditch,");
    s += label(0, 344, "slack chains, a body walking over it");
  }
  return s + "</g>";
}
const p1 =
  bridge(135, false) +
  bridge(385, true) +
  label(260, 372, "Transition 0.8 s: leaf folds down, chains pay out, dust puff.");

// 2. High-ground target: a ledge post with a bullseye and a rope to the bridge's counterweight.
const p2 = `
${box(20, 260, 150, 110, 20, ROCK)}
<rect x="20" y="150" width="150" height="6" fill="none"/>
<path d="M120 150V90" stroke="${OAK}" stroke-width="7"/>
<path d="M120 100h50" stroke="${OAK}" stroke-width="5"/>
<circle cx="120" cy="88" r="26" fill="#d8c8a0" stroke="${D}" stroke-width="2"/><circle cx="120" cy="88" r="18" fill="#b8402a"/><circle cx="120" cy="88" r="10" fill="#e8dcc0"/><circle cx="120" cy="88" r="4" fill="#b8402a"/>
<path d="M146 90Q230 80 270 130T330 150" fill="none" stroke="#c9a26a" stroke-width="3"/>
<path d="M330 150v80" stroke="#c9a26a" stroke-width="3"/>
<path d="M312 230h36l6 30h-48Z" fill="#6a6560" stroke="${D}" stroke-width="2"/>
<path d="M300 150h60" stroke="${OAK}" stroke-width="6"/>
${box(310, 370, 120, 30, 14, "#4a3a2a")}
${label(95, 300, "HIGH GROUND (ledge)")}
${label(330, 300, "counterweight stone")}
<g transform="translate(440 0)"><rect x="-10" y="-5" width="0" height="0"/></g>
<g transform="translate(0 0)">
<path d="M420 120l22 8-22 8" fill="none" stroke="${GOLD}" stroke-width="3"/>
<circle cx="470" cy="90" r="26" fill="#d8c8a0" stroke="${D}" stroke-width="2" transform="rotate(25 470 90)"/>
<circle cx="470" cy="90" r="18" fill="#b8402a" transform="rotate(25 470 90)"/><circle cx="470" cy="90" r="6" fill="#e8dcc0"/>
<path d="M456 76l28 28M484 76l-28 28" stroke="${PALEGOLD}" stroke-width="2"/>
<path d="M470 116Q470 170 460 210" fill="none" stroke="#c9a26a" stroke-width="3" stroke-dasharray="6 4"/>
<path d="M440 210h40l6 30h-52Z" fill="#6a6560" stroke="${D}" stroke-width="2"/>
</g>
${label(90, 330, "Shot from the ledge only:")}
${label(90, 344, "line of sight is blocked below.")}
${label(440, 330, "HIT: target spins, flash,")}
${label(440, 344, "rope slack: bridge lowers.")}`;

// 3. Holy chamber: walls, warm floor, light shaft, shrine, fallen soldiers, ghost spot.
function fallen(x, y, c, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip} 1)"><ellipse cx="0" cy="3" rx="22" ry="5" fill="#000" opacity=".4"/>
<rect x="-20" y="-6" width="34" height="9" rx="4" fill="${c}" stroke="${D}" stroke-width="1.2"/>
<circle cx="-24" cy="-2" r="5" fill="#d6b88e" stroke="${D}" stroke-width="1.2"/>
<path d="M14 -1l14 3" stroke="#8a8f98" stroke-width="2.5"/></g>`;
}
const p3 = `
<path d="M40 330L70 120H450L480 330Z" fill="#6a5a44" stroke="${D}" stroke-width="2"/>
<path d="M70 120h380V70H70Z" fill="${ROCKD}" stroke="${D}" stroke-width="2"/>
<path d="M40 330L70 120V70L30 330Z" fill="#4a3f33" stroke="${D}" stroke-width="2"/>
<path d="M480 330L450 120V70L490 330Z" fill="#4a3f33" stroke="${D}" stroke-width="2"/>
<path d="M200 70L170 330H350L320 70Z" fill="${PALEGOLD}" opacity=".22"/>
<path d="M230 70L215 330H305L290 70Z" fill="${PALEGOLD}" opacity=".2"/>
<ellipse cx="260" cy="245" rx="120" ry="42" fill="${GOLD}" opacity=".16"/>
<g transform="translate(260 175)">
<ellipse cx="0" cy="0" rx="22" ry="10" fill="#000" opacity=".4"/>
<path d="M-18 -12V0A18 9 0 0 0 18 0V-12Z" fill="#8a96a8" stroke="${D}" stroke-width="1.5"/>
<ellipse cx="0" cy="-12" rx="18" ry="9" fill="#a9b4c4" stroke="${D}" stroke-width="1.5"/>
<path d="M-11 -12L-14 -40L0 -52L14 -40L11 -12Z" fill="${GOLD}" fill-opacity=".85" stroke="${D}" stroke-width="1.5"/>
<path d="M0 -52V-12" stroke="#fff" stroke-opacity=".6"/></g>
${fallen(150, 270, "#59c2ff")}${fallen(190, 282, "#59c2ff", -1)}${fallen(172, 262, "#8a6a4a")}
${fallen(350, 268, "#ff7b72", -1)}${fallen(330, 284, "#8a6a4a")}${fallen(372, 280, "#59c2ff")}
${fallen(260, 300, "#8a6a4a")}${fallen(236, 292, "#ff7b72", -1)}
<g opacity=".7" transform="translate(300 232)"><ellipse cx="0" cy="0" rx="9" ry="3" fill="#5fe08a" opacity=".5"/>
<path d="M-6 0Q-8 -30 0 -38Q8 -30 6 0Q0 8 -6 0Z" fill="#9dffbf" opacity=".6"/><circle cx="0" cy="-32" r="5" fill="#d6ffe6" opacity=".8"/></g>
<rect x="228" y="318" width="64" height="20" fill="#000" opacity=".5"/><text x="260" y="332" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">entrance (south)</text>
${label(300, 217, "ghost spot")}
${label(260, 362, "Fallen soldiers: flat, low, in team colours at rest; no blood.")}`;

// 4. Back door (pale stone + gold, no wood), switch, portal.
const p4 = `
${box(40, 330, 120, 200, 18, "#8c827a")}
${box(180, 330, 120, 200, 18, "#8c827a")}
<path d="M160 330V150H180V330Z" fill="#000" opacity=".5"/>
<g><rect x="164" y="150" width="14" height="180" fill="#000" opacity=".35"/>
<path d="M160 150h20v180h-20Z" fill="none"/></g>
<rect x="60" y="170" width="80" height="160" fill="#c9b98f" stroke="${D}" stroke-width="2"/>
<path d="M100 170V330M60 250h80" stroke="${GOLD}" stroke-width="3"/>
<circle cx="100" cy="250" r="14" fill="none" stroke="${GOLD}" stroke-width="3"/><circle cx="100" cy="250" r="5" fill="${GOLD}"/>
<path d="M60 170h80v10H60Z" fill="${GOLD}" opacity=".7"/>
${label(100, 354, "SHUT: pale stone, gold")}
<rect x="196" y="170" width="86" height="160" fill="#14110e" stroke="${D}" stroke-width="2"/>
<rect x="196" y="170" width="14" height="160" fill="#c9b98f" stroke="${D}"/><rect x="268" y="170" width="14" height="160" fill="#c9b98f" stroke="${D}"/>
<g transform="translate(239 270)"><ellipse rx="26" ry="50" fill="#1a2a6a" stroke="#6fa0ff" stroke-width="3"/><ellipse rx="18" ry="36" fill="none" stroke="#a7c4ff" stroke-width="2" stroke-dasharray="6 4"/><ellipse rx="9" ry="18" fill="#dfeaff" opacity=".8"/></g>
${label(239, 368, "OPEN: portal behind")}
<g transform="translate(400 300)">
<ellipse cx="0" cy="10" rx="30" ry="9" fill="#000" opacity=".4"/>
<path d="M-22 10V-6A22 8 0 0 1 22 -6V10Z" fill="#827b70" stroke="${D}" stroke-width="1.5"/>
<path d="M0 -4L-26 -50" stroke="#8a5a2a" stroke-width="7" stroke-linecap="round"/><circle cx="-26" cy="-50" r="6" fill="#e8c27a" stroke="${D}" stroke-width="1.5"/></g>
<path d="M370 260Q300 220 290 190" fill="none" stroke="${GOLD}" stroke-width="2" stroke-dasharray="4 4"/>
${label(400, 330, "SWITCH (existing lever):")}${label(400, 344, "walk to it; arm falls, door opens")}
<g transform="translate(330 120)"><rect width="160" height="34" rx="6" fill="#000" opacity=".4"/>
<text x="80" y="15" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">Not oak, not iron: a different</text>
<text x="80" y="28" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">family from the drawbridge.</text></g>`;

// 5. Divine favor: gold ground halo + faint rim; enchant icons and team pip untouched.
const aura = (x, y, on) => `
${on ? `<ellipse cx="${x}" cy="${y}" rx="30" ry="12" fill="${GOLD}" opacity=".25"/><ellipse cx="${x}" cy="${y}" rx="30" ry="12" fill="none" stroke="${GOLD}" stroke-width="2.5"/><ellipse cx="${x}" cy="${y}" rx="22" ry="8" fill="none" stroke="${PALEGOLD}" stroke-width="1" stroke-dasharray="4 5"/>` : ""}
${body(x, y, "#59c2ff")}
${on ? `<rect x="${x - 8}" y="${y - 48}" width="16" height="50" rx="5" fill="none" stroke="${GOLD}" stroke-width="2" opacity=".6"/><path d="M${x - 10} ${y - 68}a10 4 0 0 1 20 0" fill="none" stroke="${GOLD}" stroke-width="2"/>` : ""}
<g transform="translate(${x - 18} ${y - 82})"><rect width="12" height="12" rx="2" fill="#7a3fb0" stroke="${D}"/><rect x="14" width="12" height="12" rx="2" fill="#2f8f5b" stroke="${D}"/><rect x="28" width="12" height="12" rx="2" fill="#c98a2a" stroke="${D}"/></g>
<path d="M${x} ${y - 94}l5 8h-10Z" fill="#59c2ff" stroke="${D}"/>`;
const p5 = `${aura(150, 250, false)}${aura(350, 250, true)}
${label(150, 300, "before")}${label(350, 300, "blessed (rest of the tutorial)")}
${label(260, 332, "Gold ground ring + 2 px rim, same family as the stag spirit (#4430).")}
${label(260, 346, "Icons above the head and the team pip stay clear; ring pulses 3 s ±10 %.")}
<g transform="translate(410 90)"><rect width="100" height="52" rx="5" fill="#000" opacity=".4"/><text x="50" y="20" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">tutor too:</text><text x="50" y="38" font-family="DejaVu Sans" font-size="11" fill="#e8dfc8" text-anchor="middle">same ring</text></g>`;

// 6. Lava in the tunnel: cutaway, glow reads from the upper layer through the grating-free roof edge.
const p6 = `
<path d="M20 150h480v40H20Z" fill="${ROCK}" stroke="${D}" stroke-width="2"/>
<path d="M20 150l16 -9h480l-16 9Z" fill="#fff" opacity=".2"/>
<path d="M20 190h480v140H20Z" fill="#2a221b" stroke="${D}" stroke-width="2"/>
<defs><linearGradient id="lv" x1="0" x2="1"><stop offset="0" stop-color="#b8401a"/><stop offset=".5" stop-color="#ff5a1f"/><stop offset="1" stop-color="#ffd23d"/></linearGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#ff9040" stop-opacity=".6"/><stop offset="1" stop-color="#ff9040" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="260" cy="280" rx="230" ry="80" fill="url(#gl)"/>
<path d="M60 300Q120 280 190 296T330 290T460 300V322H60Z" fill="url(#lv)" stroke="#6b1f0a" stroke-width="1.5"/>
<path d="M80 306l30 -6M170 310l40 -8M280 304l34 -6M390 310l36 -6" stroke="#ffd23d" stroke-width="2"/>
<path d="M140 290l20 6-20 6M360 290l20 6-20 6" fill="none" stroke="#ffd23d" stroke-width="2"/>
<path d="M30 160h50" stroke="#ff8a3d" stroke-width="0"/>
<rect x="190" y="150" width="140" height="40" fill="#1a1410" opacity=".0"/>
<path d="M200 190h120" stroke="#ff9040" stroke-width="5" opacity=".8"/>
<path d="M200 186h120" stroke="#ffd23d" stroke-width="1.5" opacity=".8"/>
${body(90, 150)}${label(90, 100, "upper layer")}
${body(430, 322)}${label(430, 234, "tunnel layer")}
<path d="M200 150h120v8H200Z" fill="#ff9040" opacity=".35"/>
${label(300, 120, "Warm glow leaks through the roof opening: danger shows from above.")}
${label(260, 350, "Flow moves west to east (ZonePath), ~40 u/s; crust drifts, cracks pulse.")}
${label(260, 364, "One light at the zone's centroid; glow only, never a ground tone.")}`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 2}">
${panel(1, "Drawbridge in a wall (raised / lowered)", p1)}
${panel(2, "High-ground target (idle / hit)", p2)}
${panel(3, "Holy chamber with fallen soldiers", p3)}
${panel(4, "Back door, switch, portal", p4)}
${panel(5, "Divine favor on a body", p5)}
${panel(6, "Lava flow in the tunnel (cutaway)", p6)}
</svg>`;
const dir = mkdtempSync(join(tmpdir(), "canyon-"));
const f = join(dir, "s.svg");
writeFileSync(f, svg);
execFileSync("inkscape", [f, "-o", join(out, "4517-canyon-chamber-mock.png"), "-w", "1560"], {
  stdio: "ignore",
});
