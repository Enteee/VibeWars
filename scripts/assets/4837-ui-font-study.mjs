/* eslint-disable @typescript-eslint/restrict-template-expressions, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-misused-spread, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/restrict-plus-operands, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-assignment -- an SVG generator: numbers and untyped args go into strings everywhere. */
// Study for #4837 (scope extension): Cinzel Decorative for identity text,
// Alegreya Sans for everything read quickly, against today's monospace UI.
//   node scripts/assets/4837-ui-font-study.mjs <out-dir>   (needs inkscape, fc-query)
// Fonts are read from scripts/promo/fonts through a throwaway fontconfig.
// Also prints per-locale glyph coverage of both fonts, from the locale ui.ts files.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const out = process.argv[2] ?? ".";
mkdirSync(out, { recursive: true });
const fontDir = resolve("scripts/promo/fonts");
const tmp = mkdtempSync(join(tmpdir(), "uifont-"));
const conf = join(tmp, "fonts.conf");
writeFileSync(
  conf,
  `<?xml version="1.0"?><fontconfig><include ignore_missing="yes">/etc/fonts/fonts.conf</include><dir>${fontDir}</dir><cachedir>${tmp}</cachedir></fontconfig>`,
);

/** Code points a font file covers. */
function charset(file) {
  const s = new Set();
  const spec = execFileSync("fc-query", ["--format", "%{charset}", join(fontDir, file)])
    .toString()
    .trim();
  for (const r of spec.split(" ")) {
    const [a, b] = r.split("-").map((x) => parseInt(x, 16));
    for (let i = a; i <= (b ?? a); i++) s.add(i);
  }
  return s;
}
const ALE = charset("AlegreyaSans-Regular.ttf");
const CIN = charset("CinzelDecorative-Regular.ttf");

// coverage per locale, from the characters its ui.ts uses
const localeDir = resolve("apps/web/src/i18n/locales");
const cov = readdirSync(localeDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const text = readFileSync(join(localeDir, d.name, "ui.ts"), "utf8");
    const chars = [...new Set([...text])]
      .map((c) => c.codePointAt(0))
      .filter((c) => c > 32 && c !== 0xa0);
    const miss = (set) =>
      Math.round((100 * chars.filter((c) => !set.has(c)).length) / chars.length);
    return { l: d.name, ale: miss(ALE), cin: miss(CIN) };
  });

const BG = "#0e1116",
  PANEL = "#161b22",
  LINE = "#30363d",
  TEXT = "#e6edf3",
  DIM = "#8b949e",
  FRIEND = "#59c2ff",
  GOLD = "#e3b341";
const MONO = "DejaVu Sans Mono";
const CIN_F = "Cinzel Decorative";
const ALE_F = "Alegreya Sans";

/** A text span; `proposed` picks the face by role: "id" identity, "read" quick-read. */
const face = (role, proposed) => (proposed ? (role === "id" ? CIN_F : ALE_F) : MONO);
const t = (x, y, s, role, proposed, size, fill = TEXT, weight = 400, anchor = "start") =>
  `<text x="${x}" y="${y}" font-family="${face(role, proposed)}" font-size="${role === "read" && proposed ? size * 1.08 : size}" font-weight="${proposed && role === "id" ? 700 : weight}" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const label = (x, y, s) =>
  `<text x="${x}" y="${y}" font-family="DejaVu Sans" font-size="13" fill="${TEXT}">${s}</text>`;
const box = (x, y, w, h, fill = PANEL, stroke = LINE) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;

/** Main menu: heading, three buttons, a section label, a line of party info. */
function menu(x, y, p) {
  return `<g transform="translate(${x} ${y})">${box(0, 0, 720, 250, BG)}
  ${t(24, 40, "Main menu", "id", p, 24)}
  ${box(24, 60, 200, 40)}${t(124, 86, "Play", "id", p, 18, TEXT, 700, "middle")}
  ${box(24, 108, 200, 40)}${t(124, 134, "Character builder", "read", p, 15, TEXT, 400, "middle")}
  ${box(24, 156, 200, 40)}${t(124, 182, "Options", "read", p, 15, TEXT, 400, "middle")}
  ${t(260, 76, "Your party", "id", p, 14, GOLD)}
  ${t(260, 100, "Ente (host), Marla, Okoye", "read", p, 14, TEXT)}
  ${t(260, 122, "Queued for 4v4 Random Arena", "read", p, 13, DIM)}
  ${t(260, 160, "Recent matches", "id", p, 14, GOLD)}
  ${t(260, 184, "Won vs Ashen Courtyard, 4v4, 6:12", "read", p, 13, DIM)}
  ${t(260, 204, "Lost vs Canyon, 4v4, 9:40", "read", p, 13, DIM)}</g>`;
}

/** Character builder: profession name, attribute rows, skill bar with names. */
function builder(x, y, p) {
  const skills = ["Fireball", "Ether Feast", "Glyph of Lesser Energy", "Mind Wrack"];
  return `<g transform="translate(${x} ${y})">${box(0, 0, 720, 250, BG)}
  ${t(24, 40, "Elementalist", "id", p, 24, FRIEND)}
  ${t(24, 62, "Primary profession, secondary: Monk", "read", p, 13, DIM)}
  ${["Fire Magic 12", "Energy Storage 10", "Healing Prayers 3"].map((s, i) => t(24, 98 + i * 24, s, "read", p, 14)).join("")}
  ${t(24, 180, "Skill bar", "id", p, 14, GOLD)}
  ${skills.map((s, i) => `${box(24 + i * 168, 192, 160, 40)}${t(24 + i * 168 + 80, 217, s, "read", p, 12, TEXT, 400, "middle")}`).join("")}
  ${t(380, 98, "Attributes", "id", p, 14, GOLD)}
  ${t(380, 122, "Armor 60, Energy 35", "read", p, 14)}
  ${t(380, 146, "Cast time 1, recharge 8", "read", p, 14, DIM)}</g>`;
}

/** In combat: skill names on the bar, a tooltip with stats, chat, party info. */
function combat(x, y, p) {
  return `<g transform="translate(${x} ${y})">${box(0, 0, 720, 250, "#1b2430")}
  ${box(20, 20, 300, 110, "#0e1116cc", "#58a6ff")}
  ${t(32, 44, "Fireball", "id", p, 16, GOLD)}
  ${t(32, 66, "cast 2 · cost 15 · recharge 8", "read", p, 12, DIM)}
  ${t(32, 88, "Spell. Hurls a fireball at target foe:", "read", p, 12)}
  ${t(32, 106, "deals 56 fire damage to foes in the area.", "read", p, 12)}
  ${box(430, 20, 270, 100, "#0e1116cc")}
  ${t(440, 40, "Marla: need a heal, west tower", "read", p, 12)}
  ${t(440, 60, "Okoye: on it", "read", p, 12)}
  ${t(440, 80, "Ente: capturing the flag", "read", p, 12, DIM)}
  ${["Fireball", "Ether Feast", "Mind Wrack", "Rez"].map((s, i) => `${box(20 + i * 70, 190, 64, 44)}${t(20 + i * 70 + 32, 216, s, "read", p, 9, TEXT, 400, "middle")}`).join("")}
  ${box(430, 160, 270, 76, "#0e1116cc")}
  ${t(440, 184, "Okoye (team)", "id", p, 12, FRIEND)}
  ${t(440, 204, "HP 310/380   Energy 22/35", "read", p, 12)}
  ${t(440, 224, "Hexed: Empathy  8 s", "read", p, 12, DIM)}</g>`;
}

/** Small-size reading test: the same line at 10-14 px. */
function smalls(x, y, p) {
  return `<g transform="translate(${x} ${y})">${box(0, 0, 720, 130, BG)}${[10, 11, 12, 13, 14]
    .map((s, i) =>
      t(
        12,
        20 + i * 24,
        `${s} px: deals 56 fire damage, 2 s cast, recharge 8 s; 0 1 2 3 4 5 6 7 8 9`,
        "read",
        p,
        s,
      ),
    )
    .join("")}</g>`;
}

const W = 1500;
let svg = `<rect width="${W}" height="3000" fill="#0b0e13"/>`;
const rowsHead = (y, s) => label(20, y, s);
let y = 24;
for (const [name, fn, h] of [
  ["1. main menu", menu, 250],
  ["2. character builder", builder, 250],
  ["3. in combat: skill tooltip, chat, party info, skill bar", combat, 250],
  ["4. small sizes, 10 to 14 px", smalls, 130],
]) {
  svg += rowsHead(
    y,
    `${name}   —   left: today (monospace)   |   right: Cinzel Decorative for identity, Alegreya Sans for reading`,
  );
  svg += fn(20, y + 10, false) + fn(760, y + 10, true);
  y += h + 36;
}

// coverage
svg += rowsHead(
  y,
  "5. glyph coverage of the locale UI text (percent of distinct characters the font lacks)",
);
y += 10;
const colW = 285;
cov.forEach((c, i) => {
  const cx = 20 + (i % 5) * colW;
  const cy = y + Math.floor(i / 5) * 22;
  const bad = (n) => (n === 0 ? "ok" : n < 8 ? "~" : "no");
  svg += `<text x="${cx}" y="${cy + 14}" font-family="DejaVu Sans Mono" font-size="12" fill="${TEXT}">${c.l}  Cinzel ${String(c.cin).padStart(2)}% ${bad(c.cin).padEnd(2)}  Alegreya ${String(c.ale).padStart(2)}% ${bad(c.ale)}</text>`;
});
y += Math.ceil(cov.length / 5) * 22 + 20;
for (const line of [
  "Reading: Alegreya Sans covers Latin, Greek, Cyrillic and Vietnamese (the ~5% missing is only symbols like ● ✓ ✕ that already fall back).",
  "Cinzel Decorative covers Latin only: no Cyrillic (bg ru uk), no Greek (el), Vietnamese partly (vi 33% missing), nothing for Arabic, Hebrew, Thai, CJK.",
  "Fallback chain proposed: identity text = Cinzel, then Alegreya Sans Bold for Cyrillic, Greek and Vietnamese, then the system Noto font for ar fa he th ja ko zh (as today, #2655).",
  "Reading text = Alegreya Sans, then the same system Noto fallback for ar fa he th ja ko zh. No script is left without a face. Seven locales (ar fa he th ja ko zh) get no Cinzel; five (bg el ru uk vi) get Alegreya Sans Bold headings.",
]) {
  svg += label(20, y, line);
  y += 20;
}
// 6. one real UI string per locale, in the face the fallback chain gives it
const FALL = {
  ar: "DejaVu Sans",
  fa: "DejaVu Sans",
  he: "DejaVu Sans",
  th: "FreeSerif",
  ja: "Noto Sans CJK JP",
  ko: "Noto Sans CJK KR",
  zh: "Noto Sans CJK SC",
};
const esc = (x) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;");
svg += rowsHead(
  y,
  "6. one real UI string per locale (app.lostMatch): reading face on top, identity face (bold, gold) below, as the fallback chain draws it",
);
y += 14;
const sampleCols = 3;
cov.forEach((c, i) => {
  const text = readFileSync(join(localeDir, c.l, "ui.ts"), "utf8");
  const m = new RegExp(`"app\\.lostMatch":\\s*"([^"]*)"`).exec(text);
  const str = esc(m ? m[1] : "?");
  const cx = 20 + (i % sampleCols) * 490;
  const cy = y + Math.floor(i / sampleCols) * 44;
  const rtl = ["ar", "fa", "he"].includes(c.l);
  const fb = FALL[c.l];
  const readFace = fb ?? ALE_F;
  const idFace = fb ?? (c.cin <= 8 ? CIN_F : ALE_F);
  const pos = rtl ? `text-anchor="start" direction="rtl" x="${cx + 470}"` : `x="${cx + 28}"`;
  svg += `<text x="${cx}" y="${cy + 14}" font-family="DejaVu Sans Mono" font-size="11" fill="${DIM}">${c.l}</text>`;
  svg += `<text ${pos} y="${cy + 14}" font-family="${readFace}" font-size="14" fill="${TEXT}">${str}</text>`;
  svg += `<text ${pos} y="${cy + 34}" font-family="${idFace}" font-weight="700" font-size="13" fill="${GOLD}">${str}</text>`;
});
y += Math.ceil(cov.length / sampleCols) * 44 + 20;
svg += label(
  20,
  y,
  "ar fa he draw in DejaVu Sans and th in FreeSerif only because this sandbox has no Noto Arabic, Hebrew or Thai; the game falls back to the player's system Noto. Shaping and direction are the point here.",
);
y += 30;
const H = y + 10;
const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`;
const base = join(out, "4837-ui-font-study");
writeFileSync(`${base}.svg`, doc);
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], {
  stdio: "ignore",
  env: { ...process.env, FONTCONFIG_FILE: conf },
});
rmSync(`${base}.svg`);
rmSync(tmp, { recursive: true, force: true });
