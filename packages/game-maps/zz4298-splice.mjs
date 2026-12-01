// Puts the working map.json's decor into the committed text, so only decor changes.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
for (const mapId of process.argv.slice(2)) {
  const file = `packages/game-maps/maps/${mapId}/map.json`;
  const decor = JSON.parse(readFileSync(file, "utf8")).decor;
  const text = execFileSync("git", ["show", `HEAD:${file}`], { encoding: "utf8" });
  const start = text.indexOf('"decor": [');
  let depth = 0, end = -1;
  for (let i = text.indexOf("[", start); i < text.length; i++) {
    if (text[i] === "[") depth++;
    else if (text[i] === "]" && --depth === 0) { end = i + 1; break; }
  }
  const indent = text.slice(text.lastIndexOf("\n", start) + 1, start);
  const body = JSON.stringify(decor, null, 2)
    .replace(/"at": \{\n\s+"x": (\S+),\n\s+"y": (\S+)\n\s+\}/g, '"at": { "x": $1, "y": $2 }')
    .split("\n").map((l, i) => (i === 0 ? l : indent + l)).join("\n");
  writeFileSync(file, text.slice(0, start) + '"decor": ' + body + text.slice(end));
}
