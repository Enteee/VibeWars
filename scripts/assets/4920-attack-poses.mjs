#!/usr/bin/env node
// The PoC Dervish's poses as a sheet (#4920): each pose (columns) at the
// five drawn headings (rows), through the game's own `assemble` and
// `drawCharacter`, at 3x for the eye and at the bake's 21 px a radius for
// the truth. Prints how far each frame's drawing stays inside the bake
// frame, so a pose that would be clipped in the atlas shows up as a
// negative margin.
//
//   node scripts/assets/4920-attack-poses.mjs            # docs/art/character-2/poses/poses.png
//   node scripts/assets/4920-attack-poses.mjs --character warrior --poses stand,attack-a,attack-b \
//     --views h000,h045,h090,h135,h180 --out out/4920 --name review
//
// Needs inkscape (svg -> png) and imagemagick (a 255-colour palette, which
// costs the gradients nothing the eye sees and a third of the bytes). ~3 s.
import "./ts-resolve.mjs";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { SvgCanvas } from "./svg-canvas.mjs";

const { assemble } =
  /** @type {typeof import("../../apps/web/src/render/character/assemble.ts")} */ (
    await import("../../apps/web/src/render/character/assemble.ts")
  );
const { drawCharacter } =
  /** @type {typeof import("../../apps/web/src/render/character/vector-render.ts")} */ (
    await import("../../apps/web/src/render/character/vector-render.ts")
  );
const { groupsBounds } =
  /** @type {typeof import("../../apps/web/src/render/character/geometry.ts")} */ (
    await import("../../apps/web/src/render/character/geometry.ts")
  );
const { characterTones } =
  /** @type {typeof import("../../apps/web/src/render/character/atlas.ts")} */ (
    await import("../../apps/web/src/render/character/atlas.ts")
  );
const { RIG_VIEWS } =
  /** @type {typeof import("../../apps/web/src/render/character/components/rig.ts")} */ (
    await import("../../apps/web/src/render/character/components/rig.ts")
  );
const { DERVISH } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/dervish.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/dervish.ts")
  );
const { WARRIOR } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/warrior.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/warrior.ts")
  );
const { RANGER } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/ranger.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/ranger.ts")
  );
const { MONK } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/monk.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/monk.ts")
  );
const { NECROMANCER } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/necromancer.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/necromancer.ts")
  );
const { MESMER } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/mesmer.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/mesmer.ts")
  );
const { ELEMENTALIST } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/elementalist.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/elementalist.ts")
  );
const { ASSASSIN } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/assassin.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/assassin.ts")
  );
const { RITUALIST } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/ritualist.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/ritualist.ts")
  );
const { PARAGON } =
  /** @type {typeof import("../../apps/web/src/render/character/definitions/paragon.ts")} */ (
    await import("../../apps/web/src/render/character/definitions/paragon.ts")
  );
const { FRIEND_COLOUR } =
  /** @type {typeof import("../../apps/web/src/render/colour-wheel.ts")} */ (
    await import("../../apps/web/src/render/colour-wheel.ts")
  );

const { values } = parseArgs({
  options: {
    poses: { type: "string", default: "contact-a,pass-a,cast,attack-a,attack-b" },
    views: { type: "string", default: "h000,h090,h180" },
    out: { type: "string", default: "docs/art/character-2/poses" },
    name: { type: "string", default: "poses" },
    /** Which definition to draw (#5035, #5050, #5066): `dervish`, `warrior`, `ranger`, `monk`, `necromancer`, `mesmer`, `elementalist`, `assassin` or `ritualist`. */
    character: { type: "string", default: "dervish" },
  },
});
/** The definitions the sheet can draw, by id, and their drawn views. */
const CHARACTERS = {
  dervish: { definition: DERVISH, views: RIG_VIEWS },
  warrior: { definition: WARRIOR, views: RIG_VIEWS },
  ranger: { definition: RANGER, views: RIG_VIEWS },
  monk: { definition: MONK, views: RIG_VIEWS },
  necromancer: { definition: NECROMANCER, views: RIG_VIEWS },
  mesmer: { definition: MESMER, views: RIG_VIEWS },
  elementalist: { definition: ELEMENTALIST, views: RIG_VIEWS },
  assassin: { definition: ASSASSIN, views: RIG_VIEWS },
  ritualist: { definition: RITUALIST, views: RIG_VIEWS },
  paragon: { definition: PARAGON, views: RIG_VIEWS },
};
if (!Object.hasOwn(CHARACTERS, values.character)) {
  throw new Error(
    `no character "${values.character}": one of ${Object.keys(CHARACTERS).join(", ")}`,
  );
}
const { definition: CHARACTER, views: CHARACTER_VIEWS } =
  CHARACTERS[/** @type {keyof typeof CHARACTERS} */ (values.character)];
const poses = values.poses.split(",");
const views = values.views.split(",");

/** The bake's px a character radius (ADR-0061), and the sheet's blocks. */
const BAKE = 21;
const SCALES = [3, 1];
const GAP = 6;
const { bounds } = CHARACTER;
const tones = characterTones(CHARACTER, FRIEND_COLOUR);

const width = GAP + poses.length * (bounds.width * 3 + GAP);
const blockHeight = (k) => GAP + views.length * (bounds.height * k + GAP);
const height = blockHeight(3) + blockHeight(1);
const canvas = new SvgCanvas(width, height);
canvas.under(`<rect width="${String(width)}" height="${String(height)}" fill="#3a4a3a"/>`);

let y0 = GAP;
for (const k of SCALES) {
  views.forEach((view, r) => {
    poses.forEach((pose, c) => {
      const x = GAP + c * (bounds.width * 3 + GAP);
      const y = y0 + r * (bounds.height * k + GAP);
      canvas.under(
        `<rect x="${String(x)}" y="${String(y)}" width="${String(bounds.width * k)}" height="${String(bounds.height * k)}" fill="#2a362a"/>`,
      );
      drawCharacter(
        canvas,
        assemble(CHARACTER, view, pose),
        tones,
        {
          feetX: x + bounds.feetX * k,
          feetY: y + bounds.feetY * k,
          scale: BAKE * k,
          frame: { x, y, width: bounds.width * k, height: bounds.height * k },
        },
        true,
      );
    });
  });
  y0 += blockHeight(k);
}

mkdirSync(values.out, { recursive: true });
const base = join(values.out, values.name);
writeFileSync(`${base}.svg`, canvas.toString());
execFileSync("inkscape", [`${base}.svg`, "-o", `${base}.png`], { stdio: "ignore" });
rmSync(`${base}.svg`);
execFileSync(
  "magick",
  [`${base}.png`, "-strip", "-colors", "255", "-define", "png:compression-level=9", `${base}.png`],
  {
    stdio: "ignore",
  },
);
console.log(
  `${base}.png ${String(width)}x${String(height)} ${String(statSync(`${base}.png`).size)} B`,
);

// The margins, px at the bake's scale, between the drawing (with its 1 px
// outline rim) and the frame at every drawn heading, not only the sheet's:
// negative means the atlas clips it.
console.log("| pose | view | left | right | top | bottom |");
console.log("| --- | --- | --- | --- | --- | --- |");
for (const pose of poses) {
  for (const view of CHARACTER_VIEWS) {
    const b = groupsBounds(assemble(CHARACTER, view, pose));
    const left = bounds.feetX + b.minX * BAKE - 1;
    const right = bounds.width - (bounds.feetX + b.maxX * BAKE + 1);
    const top = bounds.feetY - b.maxY * BAKE - 1;
    const bottom = bounds.height - (bounds.feetY - b.minY * BAKE + 1);
    const px = (/** @type {number} */ v) => String(Math.round(v * 10) / 10);
    console.log(`| ${pose} | ${view} | ${px(left)} | ${px(right)} | ${px(top)} | ${px(bottom)} |`);
  }
}
