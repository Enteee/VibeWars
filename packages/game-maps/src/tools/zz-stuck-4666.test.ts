import { it } from "vitest";
import { loadMap } from "../loader.js";
import { runMapBalance } from "./map-balance.js";

it("stuck", () => {
  for (const size of [2, 4]) {
    const r = runMapBalance({ map: loadMap("arena-crossroads"), size, seeds: 6 });
    console.log("STUCK", size, (r.stuckShare * 100).toFixed(1), JSON.stringify(r.stuckCells));
  }
}, 1_500_000);
