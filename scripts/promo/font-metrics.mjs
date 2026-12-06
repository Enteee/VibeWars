/**
 * How wide a TrueType font sets each character, read from its own tables
 * (`head`, `hhea`, `hmtx` and the Unicode BMP `cmap`), so `assemble` can
 * letter-space a line drawtext cannot (#4830). Kerning is not read.
 */
import fs from "node:fs";

/**
 * The advance of each character of `text`, in ems.
 *
 * @param {string} file a .ttf
 * @param {string} text
 * @returns {number[]}
 */
export function advances(file, text) {
  const font = fs.readFileSync(file);
  /** @type {Map<string, number>} */
  const tables = new Map();
  const count = font.readUInt16BE(4);
  for (let i = 0; i < count; i += 1) {
    const at = 12 + i * 16;
    tables.set(font.toString("latin1", at, at + 4), font.readUInt32BE(at + 8));
  }
  const table = (/** @type {string} */ tag) => {
    const at = tables.get(tag);
    if (at === undefined) {
      throw new Error(`${file} has no ${tag} table`);
    }
    return at;
  };
  const unitsPerEm = font.readUInt16BE(table("head") + 18);
  const metrics = font.readUInt16BE(table("hhea") + 34);
  const hmtx = table("hmtx");
  const glyph = glyphOf(font, table("cmap"), file);
  return Array.from(text, (char) => {
    const id = glyph(char.codePointAt(0) ?? 0);
    if (id === 0) {
      throw new Error(`${file} has no glyph for "${char}"`);
    }
    return font.readUInt16BE(hmtx + Math.min(id, metrics - 1) * 4) / unitsPerEm;
  });
}

/**
 * The glyph id of a code point by the font's format 4 (Unicode BMP) cmap.
 *
 * @param {Buffer} font
 * @param {number} cmap
 * @param {string} file
 * @returns {(code: number) => number}
 */
function glyphOf(font, cmap, file) {
  let sub = -1;
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i += 1) {
    const at = cmap + 4 + i * 8;
    const offset = cmap + font.readUInt32BE(at + 4);
    const unicode = font.readUInt16BE(at) === 0 || font.readUInt16BE(at + 2) === 1;
    if (unicode && font.readUInt16BE(offset) === 4) {
      sub = offset;
      break;
    }
  }
  if (sub < 0) {
    throw new Error(`${file} has no Unicode BMP cmap`);
  }
  const segments = font.readUInt16BE(sub + 6) / 2;
  const ends = sub + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  return (code) => {
    for (let s = 0; s < segments; s += 1) {
      if (code > font.readUInt16BE(ends + s * 2)) {
        continue;
      }
      const start = font.readUInt16BE(starts + s * 2);
      if (code < start) {
        return 0;
      }
      const delta = font.readUInt16BE(deltas + s * 2);
      const range = ranges + s * 2;
      const offset = font.readUInt16BE(range);
      if (offset === 0) {
        return (code + delta) & 0xffff;
      }
      const id = font.readUInt16BE(range + offset + (code - start) * 2);
      return id === 0 ? 0 : (id + delta) & 0xffff;
    }
    return 0;
  };
}
