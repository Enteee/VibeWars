#!/usr/bin/env node
/**
 * Writes `apps/web/src/net/arena-cards.json` (#5798): what the client's menus
 * and queue read of every arena in `packages/game-maps/maps/` before they load
 * its file. The shape is `MapCard`, `cardOf` in `apps/web/src/net/maps.ts`;
 * `maps.test.ts` fails when the two or a map and its card differ.
 *
 * `pnpm run regen` runs it.
 */
import fs from "node:fs";
import path from "node:path";

import { format, resolveConfig } from "prettier";

const ROOT = path.resolve(import.meta.dirname, "../..");
const MAPS = path.join(ROOT, "packages/game-maps/maps");
const OUT = path.join(ROOT, "apps/web/src/net/arena-cards.json");

/**
 * The fields a card copies as they are.
 *
 * @typedef {{ id: string, name: string, mode: string, teamSizes: number[], teams: number,
 *   width: number, height: number, relicCarry?: string, halls?: boolean, keep?: boolean }} MapFile
 */

const cards = fs
  .readdirSync(MAPS, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name)
  .sort()
  .map((directory) => {
    /** @type {unknown} */
    const file = JSON.parse(fs.readFileSync(path.join(MAPS, directory, "map.json"), "utf8"));
    const map = /** @type {MapFile} */ (file);
    return {
      id: map.id,
      name: map.name,
      mode: map.mode,
      teamSizes: map.teamSizes,
      teams: map.teams,
      width: map.width,
      height: map.height,
      relicCarry: map.relicCarry,
      halls: map.halls === true,
      keep: map.keep === true,
    };
  });

fs.writeFileSync(
  OUT,
  await format(JSON.stringify(cards), { ...(await resolveConfig(OUT)), filepath: OUT }),
);
