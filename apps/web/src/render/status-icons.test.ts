import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { STATUS_DEFINITIONS, isStatusId } from "@vibewars/game-core";

import { STATUS_ICON } from "./status-icons.js";

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public");

describe("STATUS_ICON", () => {
  it("has a file under public/ for every status the game has", () => {
    for (const id of Object.keys(STATUS_DEFINITIONS).filter(isStatusId)) {
      const url = STATUS_ICON[id];
      expect(url, id).toBe(`/icons/status/${id}.svg`);
      expect(fs.existsSync(path.join(PUBLIC, url)), url).toBe(true);
    }
  });
});
