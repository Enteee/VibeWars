/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/restrict-plus-operands, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access -- SVG strings are built from numbers and loose state objects. */
// #4387 objectives study: flag, relic, flag stand, altar, resurrection shrine states, one 800px PNG.
// Usage: node scripts/assets/4387-objectives-study.mjs docs/art   (needs inkscape)
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const out = process.argv[2] ?? "docs/art";
const S = 1.15; // px per world unit
const FRIEND = "#59c2ff",
  FOE = "#ff7b72",
  THIRD = "#f0ff40",
  DARK = "#101418",
  ROCK = "#4b5a70",
  GROUND = "#26303f",
  LINE = "#1c2431";
const col = { self: FRIEND, enemy: FOE, third: THIRD };
const shape = (t, x, y, s) => {
  const f = col[t];
  return t === "self"
    ? `<circle cx="${x}" cy="${y}" r="${s}" fill="${f}" stroke="${DARK}" stroke-width="1.2"/>`
    : t === "third"
      ? `<path d="M${x} ${y - s * 1.3}L${x + s * 1.1} ${y}L${x} ${y + s * 1.3}L${x - s * 1.1} ${y}Z" fill="${f}" stroke="${DARK}" stroke-width="1.2"/>`
      : `<path d="M${x} ${y - s * 1.2}L${x + s * 1.2} ${y + s}L${x - s * 1.2} ${y + s}Z" fill="${f}" stroke="${DARK}" stroke-width="1.2"/>`;
};
const disc = (rx, c, a = 0.22) =>
  `<ellipse cx="0" cy="0" rx="${rx}" ry="${rx * 0.5}" fill="${c}" opacity="${a}" stroke="${c}" stroke-width="2.5" stroke-opacity=".6"/>`;
const burst = (rx, c) =>
  `<ellipse cx="0" cy="0" rx="${rx}" ry="${rx * 0.5}" fill="none" stroke="${c}" stroke-width="4" opacity=".55"/>`;
const body = (x, y, c) =>
  `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="0" rx="9" ry="4.5" fill="#000" opacity=".4"/><rect x="-6" y="-38" width="12" height="38" rx="5" fill="${c}" stroke="${DARK}" stroke-width="1.5"/><circle cx="0" cy="-42" r="6" fill="#d8c4a8" stroke="${DARK}" stroke-width="1.5"/></g>`;

// stone drum with lit top, dark right face; radius r px, height h px
const drum = (r, h, c = ROCK) =>
  `<ellipse cx="0" cy="0" rx="${r}" ry="${r * 0.5}" fill="${DARK}" opacity=".45"/>` +
  `<path d="M${-r} ${-h}V0A${r} ${r * 0.5} 0 0 0 ${r} 0V${-h}Z" fill="${c}" stroke="${DARK}" stroke-width="1.5"/>` +
  `<path d="M0 ${r * 0.5}A${r} ${r * 0.5} 0 0 0 ${r} 0V${-h}H0Z" fill="#000" opacity=".28"/>` +
  `<ellipse cx="0" cy="${-h}" rx="${r}" ry="${r * 0.5}" fill="${c}" stroke="${DARK}" stroke-width="1.5"/>` +
  `<ellipse cx="0" cy="${-h}" rx="${r}" ry="${r * 0.5}" fill="#fff" opacity=".12"/>`;

// banner: pole 1.2 body heights (55 px), cloth in team colour with shape; sway shifts the tip
const flag = (t, sway = 0) => {
  const c = col[t];
  return (
    `<path d="M0 0V-55" stroke="${DARK}" stroke-width="4"/><path d="M0 0V-55" stroke="#c9d2de" stroke-width="2"/>` +
    `<path d="M1 -53H${22 + sway}L${17 + sway} -42L${22 + sway} -31H1Z" fill="${c}" stroke="${DARK}" stroke-width="1.5"/>` +
    shape(t, 9, -42, 4.2) +
    `<circle cx="0" cy="-56" r="2.6" fill="#e8d9a0" stroke="${DARK}" stroke-width="1"/>`
  );
};
// relic: stone reliquary (lit urn) with a gem taking the carrier's colour
const relic = (t) => {
  const c = t ? col[t] : "#2a2e34";
  return (
    `<path d="M-9 0L-11 -14L-6 -22H6L11 -14L9 0Z" fill="${ROCK}" stroke="${DARK}" stroke-width="1.5"/>` +
    `<path d="M0 0L9 0L11 -14L6 -22H0Z" fill="#000" opacity=".28"/>` +
    `<path d="M0 -34L7 -27L0 -20L-7 -27Z" fill="${c}" stroke="${DARK}" stroke-width="1.5"/>` +
    (t ? shape(t, 0, -9, 3.2) : "") +
    (t ? `<path d="M-2 -31L-4 -27" stroke="#fff" stroke-width="1.6" opacity=".7"/>` : "")
  );
};
// stand: low stone plinth, 18 u footprint; two sockets glow in the holder's colour
const stand = (t) => {
  const c = t ? col[t] : "#2a2e34";
  const r = 18 * S;
  return (
    drum(r, 14) +
    [-9, 9]
      .map(
        (x) =>
          `<ellipse cx="${x}" cy="-14" rx="4.5" ry="2.4" fill="${c}" stroke="${DARK}" stroke-width="1.2"/>`,
      )
      .join("") +
    `<path d="M0 -14V-55" stroke="${DARK}" stroke-width="4"/><path d="M0 -14V-55" stroke="#c9d2de" stroke-width="2"/>`
  );
};
const arc = (rx, c, frac) => {
  const ry = rx * 0.5,
    a0 = -Math.PI / 2,
    n = 48;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = a0 + 2 * Math.PI * frac * (i / n);
    d += `${i ? "L" : "M"}${(rx * Math.cos(a)).toFixed(1)} ${(ry * Math.sin(a)).toFixed(1)}`;
  }
  return (
    `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="#000" stroke-width="7" opacity=".4"/>` +
    `<ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="5" opacity=".18"/>` +
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`
  );
};
// altar: broad dais, 24 u footprint, holder shape on the front, a lit brazier-less top slab
const altar = (t) => {
  const r = 24 * S,
    c = t ? col[t] : "#7d8898";
  return (
    drum(r, 16) +
    `<ellipse cx="0" cy="-16" rx="${r * 0.6}" ry="${r * 0.3}" fill="${c}" stroke="${DARK}" stroke-width="1.5" opacity="${t ? 0.95 : 1}"/>` +
    (t
      ? `<ellipse cx="0" cy="-16" rx="${r * 0.6}" ry="${r * 0.3}" fill="#fff" opacity=".18"/>` +
        shape(t, 0, -7, 4.5)
      : "")
  );
};
// resurrection shrine: small team shrine (<= 0.45 of radius 40 u), crystal on a drum, team shape on the front
const rez = (t) => {
  const r = 15 * S;
  return (
    drum(r, 10) +
    `<path d="M-7 -10L-9 -26L0 -44L9 -26L7 -10Z" fill="${col[t]}" stroke="${DARK}" stroke-width="1.5"/>` +
    `<path d="M0 -44L9 -26L7 -10H0Z" fill="#000" opacity=".25"/><path d="M-3 -36L-5 -26" stroke="#fff" stroke-width="1.8" opacity=".6"/>` +
    shape(t, 0, -4, 3.4)
  );
};

const cells = [
  { label: "flag: home", svg: disc(22 * S, FRIEND) + flag("self", 0), ring: 0 },
  { label: "flag: home, sway", svg: disc(22 * S, FOE) + flag("enemy", 4), ring: 0 },
  {
    label: "flag: carried",
    svg:
      `<ellipse cx="0" cy="0" rx="${15 * S}" ry="${7 * S}" fill="${FOE}" opacity=".3" stroke="${FOE}" stroke-width="2.5"/>` +
      body(0, 0, FOE) +
      `<g transform="translate(-9 -8) scale(.7)">${flag("enemy", 2)}</g>`,
  },
  {
    label: "flag: dropped",
    svg: burst(24 * S, THIRD) + `<g transform="rotate(62) translate(0 -2)">${flag("third", 0)}</g>`,
  },
  { label: "relic: home", svg: disc(20 * S, "#8a96a8", 0.18) + relic(null) },
  {
    label: "relic: carried",
    svg:
      `<ellipse cx="0" cy="0" rx="${15 * S}" ry="${7 * S}" fill="${FRIEND}" opacity=".3" stroke="${FRIEND}" stroke-width="2.5"/>` +
      body(0, 0, FRIEND) +
      `<g transform="translate(-10 -10) scale(.8)">${relic("self")}</g>`,
  },
  {
    label: "relic: dropped",
    svg: burst(22 * S, FOE) + `<g transform="rotate(70)">${relic("enemy")}</g>`,
  },
  { label: "stand: empty", svg: stand(null) },
  { label: "stand: held 50%", svg: disc(22 * S, FOE) + arc(30 * S, FOE, 0.5) + stand("enemy") },
  {
    label: "stand: full + burst",
    svg: disc(22 * S, FRIEND) + arc(30 * S, FRIEND, 1) + burst(32 * S, FRIEND) + stand("self"),
  },
  { label: "altar: neutral", svg: altar(null) },
  { label: "altar: held (foe)", svg: disc(30 * S, FOE) + altar("enemy") },
  { label: "altar: held (self)", svg: disc(30 * S, FRIEND) + altar("self") },
  { label: "altar: held (third)", svg: disc(30 * S, THIRD) + altar("third") },
  {
    label: "resurrection: idle",
    svg:
      `<ellipse cx="0" cy="0" rx="${40 * S}" ry="${20 * S}" fill="${FRIEND}" opacity=".16" stroke="${FRIEND}" stroke-width="2.5" stroke-opacity=".6"/>` +
      rez("self"),
  },
  {
    label: "resurrection: burst",
    svg:
      `<ellipse cx="0" cy="0" rx="${40 * S}" ry="${20 * S}" fill="${FOE}" opacity=".16" stroke="${FOE}" stroke-width="2.5" stroke-opacity=".6"/>` +
      burst(36 * S, FOE) +
      rez("enemy") +
      body(30, 14, FOE),
  },
];
const W = 200,
  H = 140,
  COLS = 4,
  rows = Math.ceil(cells.length / COLS);
let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * COLS}" height="${H * rows + 44}" font-family="DejaVu Sans, sans-serif">`;
cells.forEach((c, i) => {
  const ox = (i % COLS) * W,
    oy = Math.floor(i / COLS) * H;
  svg += `<g transform="translate(${ox} ${oy})"><rect width="${W}" height="${H}" fill="${GROUND}"/>`;
  for (let k = 0; k < 8; k++)
    svg += `<path d="M0 ${k * 28}H${W}M${k * 28} 0V${H}" stroke="${LINE}" stroke-width="1" opacity=".6"/>`;
  svg += `<g transform="translate(${W / 2} ${H - 28})">${c.svg}</g><text x="6" y="14" fill="#eef6ff" font-size="11">${c.label}</text></g>`;
});
svg += `<g transform="translate(0 ${H * rows})"><rect width="${W * COLS}" height="44" fill="#14181f"/><text x="8" y="16" fill="#eef6ff" font-size="11">Shape: your side</text>${shape("self", 120, 12, 5)}<text x="132" y="16" fill="#eef6ff" font-size="11">foe</text>${shape("enemy", 168, 12, 5)}<text x="180" y="16" fill="#eef6ff" font-size="11">third</text>${shape("third", 222, 13, 5)}<text x="8" y="35" fill="#9fb0c4" font-size="9">Same stone, outline, glow disc, 2 s breath and 0.6 s burst as the #4385 shrine. Footprints: flag, relic 12 u; stand 18; altar 24; rez shrine 15 of 40.</text></g></svg>`;
const dir = mkdtempSync(join(tmpdir(), "objectives-"));
writeFileSync(join(dir, "m.svg"), svg);
execFileSync("inkscape", [join(dir, "m.svg"), "-o", join(out, "4387-objectives-mock.png")]);
