/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/restrict-plus-operands, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call -- SVG strings are built from numbers and loose state objects. */
// #4385 shrine study: four states on a hall and a wilds floor, one 800x400 PNG.
// Usage: node scripts/assets/4385-shrine-study.mjs docs/art   (needs inkscape)
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
const S = 1.15; // px per world unit; reach 60 u = 69 px
const R = 60 * S;
const FRIEND = "#59c2ff",
  FOE = "#ff7b72",
  THIRD = "#f0ff40";
const floors = [
  { name: "hall", ground: "#26303f", rock: "#4b5a70", line: "#1c2431" },
  { name: "wilds", ground: "#2a3328", rock: "#5b5f58", line: "#1f261d" },
];
const shape = (t, x, y, s, fill) =>
  t === "self"
    ? `<circle cx="${x}" cy="${y}" r="${s}" fill="${fill}" stroke="#101418" stroke-width="1.2"/>`
    : t === "enemy"
      ? `<path d="M${x} ${y - s * 1.3}L${x + s * 1.1} ${y}L${x} ${y + s * 1.3}L${x - s * 1.1} ${y}Z" fill="${fill}" stroke="#101418" stroke-width="1.2"/>`
      : `<path d="M${x} ${y - s * 1.2}L${x + s * 1.2} ${y + s}L${x - s * 1.2} ${y + s}Z" fill="${fill}" stroke="#101418" stroke-width="1.2"/>`;
const col = { self: FRIEND, enemy: FOE, third: THIRD };

// Shrine, drawn with its foot at (0,0). Footprint radius 18 u (<= 21 u = 0.35 reach).
// Plinth 0.5 H, vessel above it; total ~1.4 body heights (H = 46 px here).
function shrine(f, st) {
  const fp = 18 * S,
    H = 46,
    plinthH = 0.5 * H,
    vesselH = 0.9 * H;
  const vw = fp * 0.62,
    vTop = -plinthH - vesselH,
    vBot = -plinthH;
  const stone = f.rock,
    dark = "#101418";
  let s = "";
  // plinth: lit top face, two side faces
  s += `<ellipse cx="0" cy="0" rx="${fp}" ry="${fp * 0.5}" fill="${dark}" opacity=".45"/>`;
  s += `<path d="M${-fp} ${-plinthH}V0A${fp} ${fp * 0.5} 0 0 0 ${fp} 0V${-plinthH}Z" fill="${stone}" stroke="${dark}" stroke-width="1.5"/>`;
  s += `<path d="M0 ${fp * 0.5}A${fp} ${fp * 0.5} 0 0 0 ${fp} 0V${-plinthH}H0Z" fill="#000" opacity=".28"/>`;
  s += `<ellipse cx="0" cy="${-plinthH}" rx="${fp}" ry="${fp * 0.5}" fill="${stone}" stroke="${dark}" stroke-width="1.5"/>`;
  s += `<ellipse cx="0" cy="${-plinthH}" rx="${fp}" ry="${fp * 0.5}" fill="#fff" opacity=".12"/>`;
  // vessel: tapered crystal-bowl
  const vp = `M${-vw} ${vBot}L${-vw * 1.15} ${vTop + vesselH * 0.35}L0 ${vTop}L${vw * 1.15} ${vTop + vesselH * 0.35}L${vw} ${vBot}Z`;
  const id = `v${Math.random().toString(36).slice(2, 7)}`;
  s += `<clipPath id="${id}"><path d="${vp}"/></clipPath>`;
  s += `<path d="${vp}" fill="#2a2e34"/>`;
  const fillCol = st.fillCol,
    fr = st.fill ?? 0;
  if (fillCol) {
    const y = vBot - (vBot - vTop) * fr;
    s += `<g clip-path="url(#${id})"><rect x="${-vw * 2}" y="${y}" width="${vw * 4}" height="${vesselH}" fill="${fillCol}"/>`;
    s += `<rect x="${-vw * 2}" y="${y}" width="${vw * 4}" height="2" fill="#fff" opacity=".7"/></g>`;
  }
  if (st.stripes) {
    s += `<g clip-path="url(#${id})">`;
    st.stripes.forEach((c, i) => {
      for (let k = -4 + i; k < 5; k += st.stripes.length)
        s += `<path d="M${k * 6 - 3} ${vBot}L${k * 6 + 3} ${vBot}L${k * 6 + 17} ${vTop}L${k * 6 + 11} ${vTop}Z" fill="${c}"/>`;
    });
    s += `</g>`;
  }
  s += `<path d="${vp}" fill="none" stroke="${st.rim ?? dark}" stroke-width="2.4" stroke-linejoin="round"/>`;
  s += `<path d="${vp}" fill="none" stroke="${dark}" stroke-width=".8"/>`;
  if (st.glow)
    s += `<path d="M${-vw * 0.5} ${vBot - 4}L${-vw * 0.6} ${vTop + vesselH * 0.4}" stroke="#fff" stroke-width="2" opacity=".5"/>`;
  // front shape on the plinth face
  if (st.shape) s += shape(st.shape, 0, -plinthH * 0.5, 5.5, col[st.shape]);
  // contested: crossed swords
  if (st.cross)
    s += `<g transform="translate(0 ${vTop - 12})" stroke="#eef6ff" stroke-width="2.6" stroke-linecap="round"><path d="M-8 -8L8 8M8 -8L-8 8" stroke="#101418" stroke-width="5"/><path d="M-8 -8L8 8M8 -8L-8 8"/></g>`;
  // capturer shape above
  if (st.above) s += shape(st.above, 0, vTop - 12, 6, col[st.above]);
  return { svg: s, vTop };
}

function ring(st) {
  let s = "";
  const base = st.ringBase ?? "#8a96a8";
  s += `<ellipse cx="0" cy="0" rx="${R}" ry="${R * 0.5}" fill="none" stroke="${base}" stroke-width="2" opacity=".35"/>`;
  if (st.arc) {
    const { col: c, frac, drain } = st.arc;
    s += `<ellipse cx="0" cy="0" rx="${R}" ry="${R * 0.5}" fill="none" stroke="#000" stroke-width="7" opacity=".4"/>`;
    s += `<ellipse cx="0" cy="0" rx="${R}" ry="${R * 0.5}" fill="none" stroke="${drain ? "#dfe6ee" : c}" stroke-width="5" opacity=".18"/>`;
    const a0 = -Math.PI / 2,
      a1 = a0 + 2 * Math.PI * frac,
      n = 48;
    let d = "";
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      d += `${i ? "L" : "M"}${(R * Math.cos(a)).toFixed(1)} ${(R * 0.5 * Math.sin(a)).toFixed(1)}`;
    }
    s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`;
  }
  if (st.stripeRing) {
    const n = 24;
    let i = 0;
    for (let k = 0; k < n; k++) {
      const a = (2 * Math.PI * k) / n,
        b = (2 * Math.PI * (k + 1)) / n;
      s += `<path d="M${R * Math.cos(a)} ${R * 0.5 * Math.sin(a)}A${R} ${R * 0.5} 0 0 1 ${R * Math.cos(b)} ${R * 0.5 * Math.sin(b)}" stroke="${st.stripeRing[i++ % st.stripeRing.length]}" stroke-width="5" fill="none"/>`;
    }
  }
  if (st.groundGlow)
    s += `<ellipse cx="0" cy="0" rx="${R * 0.86}" ry="${R * 0.43}" fill="${st.groundGlow}" opacity=".22" stroke="${st.groundGlow}" stroke-width="3" stroke-opacity=".6"/>`;
  return s;
}

const body = (x, y, c) =>
  `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#000" opacity=".4"/><rect x="-6" y="-38" width="12" height="38" rx="5" fill="${c}" stroke="#101418" stroke-width="1.5"/><circle cx="0" cy="-42" r="6" fill="#d8c4a8" stroke="#101418" stroke-width="1.5"/></g>`;

// A body whose feet the shrine covers (ADR-0061): drawn over it as a team-colour silhouette, alpha .8.
const behind = (x, y, c) =>
  `<g transform="translate(${x} ${y})" opacity=".8"><rect x="-6" y="-38" width="12" height="38" rx="5" fill="${c}" stroke="#101418" stroke-width="1.5"/><circle cx="0" cy="-42" r="6" fill="${c}" stroke="#101418" stroke-width="1.5"/></g>`;

const states = [
  { label: "1 neutral", st: {}, body: null },
  {
    label: "2 capturing 60%",
    st: {
      fill: 0.6,
      fillCol: FOE,
      rim: FOE,
      shape: null,
      above: "enemy",
      arc: { col: FOE, frac: 0.6 },
      beam: FOE,
    },
    body: [FOE, 22, 18],
    behind: [FOE, -8, -6],
  },
  {
    label: "3 contested",
    st: {
      fill: 0.35,
      fillCol: FOE,
      stripes: [FRIEND, FOE],
      rim: "#eef6ff",
      cross: true,
      stripeRing: [FRIEND, FOE],
    },
    body: [FRIEND, -30, 20],
    body2: [FOE, 30, 24],
  },
  {
    label: "4 owned (self)",
    st: {
      fill: 1,
      fillCol: FRIEND,
      rim: FRIEND,
      glow: true,
      shape: "self",
      groundGlow: FRIEND,
      beam: FRIEND,
    },
    body: null,
    behind: [FRIEND, 6, -6],
  },
];
const W = 200,
  Hh = 200;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 4}" height="${Hh * 2 + 40}" font-family="DejaVu Sans, sans-serif">`;
floors.forEach((f, r) => {
  states.forEach((s, c) => {
    const ox = c * W,
      oy = r * Hh;
    svg += `<g transform="translate(${ox} ${oy})"><rect width="${W}" height="${Hh}" fill="${f.ground}"/>`;
    // floor tile grid (hall) / moss patches (wilds)
    for (let k = 0; k < 8; k++)
      svg += `<path d="M0 ${k * 28}H${W}" stroke="${f.line}" stroke-width="1" opacity=".7"/>`;
    for (let k = 0; k < 8; k++)
      svg += `<path d="M${k * 28} 0V${Hh}" stroke="${f.line}" stroke-width="1" opacity=".5"/>`;
    const cx = W / 2,
      cy = 138;
    svg += `<g transform="translate(${cx} ${cy})">${ring(s.st)}`;
    if (s.st.beam)
      svg += `<rect x="-2" y="-135" width="4" height="100" fill="${s.st.beam}" opacity=".35"/>`;
    const sh = shrine(f, s.st);
    svg += sh.svg;
    // bodies in front (y-sort: lower y draws later)
    for (const b of [s.body, s.body2]) if (b) svg += body(b[1], b[2], b[0]);
    // bodies behind the shrine draw over it as silhouettes (characters over the map)
    if (s.behind) svg += behind(s.behind[1], s.behind[2], s.behind[0]);
    svg += `</g><text x="6" y="14" fill="#eef6ff" font-size="11">${f.name}: ${s.label}</text></g>`;
  });
});
// legend: shapes, each label right of its own shape
const lt = (x, y, t, fill = "#eef6ff", sz = 11) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${sz}">${t}</text>`;
svg += `<g transform="translate(0 ${Hh * 2})"><rect width="${W * 4}" height="40" fill="#14181f"/>${lt(8, 16, "Not colour alone:")}${shape("self", 130, 12, 5, FRIEND)}${lt(140, 16, "your side")}${shape("enemy", 214, 12, 5, FOE)}${lt(225, 16, "foe")}${shape("third", 270, 13, 5, THIRD)}${lt(281, 16, "third")}${lt(8, 33, "Shrine = 1.4 body heights, footprint 18 u of 21 u. A body behind it (feet covered) draws over it as a team-colour silhouette, ADR-0061.", "#9fb0c4", 9)}</g>`;
svg += `</svg>`;
const dir = mkdtempSync(join(tmpdir(), "shrine-"));
writeFileSync(join(dir, "m.svg"), svg);
execFileSync("inkscape", [join(dir, "m.svg"), "-o", join(out, "4385-shrine-mock.png")]);
