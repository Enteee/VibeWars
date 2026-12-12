// The map half of #4891's extension: Pixellab isometric tiles (create_tiles_pro,
// tile group 7398ab8e-9440-4f91-924a-efe9f2cb660d, tiles kept in
// docs/art/4891-pixellab-dervish/A6/tiles/) laid out as the Pixellab map
// "Dervish study plaza" (create_map + place_map_tiles; the tool does not draw tile
// layers, so this draws the same grid). Writes docs/art/4891-pixellab-iso-plaza.png.
//
//   node scripts/assets/4891-pixellab-iso-plaza.mjs
//
// Needs imagemagick.

import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const art = join(root, "docs", "art");
const tiles = join(art, "4891-pixellab-dervish", "A6", "tiles");
const N = 12;
/** @type {number[][]} */
const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => 3));
/** @param {number} q0 @param {number} r0 @param {number} w @param {number} h @param {number} t */
const fill = (q0, r0, w, h, t) => {
  for (let r = r0; r < r0 + h; r++) for (let q = q0; q < q0 + w; q++) grid[r][q] = t;
};
fill(0, 5, 12, 2, 12);
fill(3, 3, 6, 6, 0);
fill(5, 5, 2, 2, 14);
fill(1, 1, 2, 2, 8);
fill(9, 9, 2, 2, 8);

const s = (/** @type {number} */ n) => String(n);
const args = ["-size", "420x230", "xc:#1a1a20"];
// painter's order: rows then columns, back to front
for (let r = 0; r < N; r++) {
  for (let q = 0; q < N; q++) {
    const x = 194 + (q - r) * 16;
    const y = 4 + (q + r) * 8;
    args.push(join(tiles, `${s(grid[r][q])}.png`), "-geometry", `+${s(x)}+${s(y)}`, "-composite");
  }
}
args.push(
  "-trim",
  "+repage",
  "-filter",
  "point",
  "-resize",
  "300%",
  join(art, "4891-pixellab-iso-plaza.png"),
);
execFileSync("magick", args);
