# ADR-0067: Two bundled fonts, Alegreya Sans to read and Cinzel for identity

## Status

Accepted (2026-12-06). Issue #4862, from the font study #4837 the
operator approved ("DO this change, EVERYWHERE") and Q296 (wordmark
variant B). Supersedes #2655's "no fonts are bundled".

## Context

The UI was set in the system's monospace stack (#2655), with no font
bundled: a script the monospace fonts lack fell to a system one. It read
as a terminal, not a game. The study #4837 set the menu, the builder, a
tooltip at 1:1, the combat HUD and all 30 locales in candidate faces.

## Decision

- **Two families, local only.** Alegreya Sans (400, 500, 700) for
  everything read quickly: skill text, tooltips, stats, chat, party,
  HUD, menus, and the canvas's names and floating numbers. Cinzel
  (variable, 400-900) for identity only: titles, names, headings and
  primary buttons, sparingly. Cinzel Decorative Bold sets the
  wordmark, nothing else. The woff2 files live in
  `apps/web/src/assets/fonts/` with their OFL texts, subset to Latin,
  Latin Extended, Greek, Cyrillic and Vietnamese, fetched from no other
  origin, and shown in Licences.
- **Tokens, not families.** `styles.css` defines `--font-read`,
  `--font-identity`, `--font-wordmark` and `--font-code`. Every other
  rule uses a token (a test holds this). The canvas, which cannot read
  CSS, uses `CANVAS_FONT` (`render/canvas-font.ts`), and the arena
  waits for it before Phaser draws a label.
- **Locales fall back per glyph.** Greek and Cyrillic titles land on
  Alegreya Sans as whole words. Vietnamese drops Cinzel
  (`:lang(vi)`), because it covers only part of the alphabet and
  letters would mix inside a word. Arabic, Persian, Hebrew, Thai and CJK
  are in neither font and keep the system Noto stack, as before.
- **Monospace stays for code**: the editors' `--font-code`.

## Alternatives

- **No bundled font (#2655).** It costs nothing to download, and every
  script gets a system face. But it has no identity, and monospace makes
  skill text wide and slow to read. Superseded.
- **Pirata One or UnifrakturMaguntia** (blackletter, the trailer's
  shortlist, Q293). Too hard to read at UI sizes, and Latin only.
- **One family for everything.** Cinzel at 9-11 px fails in combat,
  and Alegreya Sans alone loses the Guild Wars feel the titles give.
- **Fetching from Google Fonts.** It is a request to a third party on
  every load, and offline LAN play breaks. Rejected.

## Consequences

- About 270 KB of woff2 is loaded with `font-display: swap`: text shows
  at once in the fallback, then swaps.
- A new selector picks a token. A new family needs an ADR.
- Layout that assumed monospace widths uses `tabular-nums` where
  numbers must line up.
