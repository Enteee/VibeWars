/**
 * `pnpm promo:check` (#4863): proves the capture is deterministic. Shoots the
 * fight (the scene that used to flake) and one action shot twice, the second
 * time with the CPU throttled four times over, and compares the sha256 of
 * every PNG frame. Exits 1 at the first frame that differs and names it.
 *
 * The song takes are audio recorded in real time and have no frames to compare.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const CAPTURE = path.join(import.meta.dirname, "capture.mjs");
const SCENES = ["fight", "act-cast"];
const THROTTLE = 4;

/**
 * The frame hashes of one run of `scene`.
 *
 * @param {string} scene
 * @param {string} file
 * @param {number} throttle
 */
function shoot(scene, file, throttle) {
  const run = spawnSync("node", [CAPTURE, "--scene", scene], {
    stdio: ["ignore", "inherit", "inherit"],
    env: {
      ...process.env,
      PROMO_FRAME_HASHES: file,
      PROMO_FRAME_DUMP: file.replace(/\.txt$/, ""),
      PROMO_CPU_THROTTLE: String(throttle),
    },
  });
  if (run.status !== 0) {
    console.error(`promo:check: the ${scene} capture failed (throttle ${String(throttle)})`);
    process.exit(1);
  }
  return fs.readFileSync(file, "utf8").trim().split("\n");
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "promo-check-"));
try {
  for (const scene of SCENES) {
    const first = shoot(scene, path.join(dir, `${scene}-1.txt`), 1);
    const second = shoot(scene, path.join(dir, `${scene}-2.txt`), THROTTLE);
    const at = first.findIndex((hash, i) => hash !== second[i]);
    if (first.length !== second.length || at !== -1) {
      const frame = at === -1 ? Math.min(first.length, second.length) : at;
      console.error(
        `promo:check: ${scene} differs at frame ${String(frame)} ` +
          `(${String(first.length)} frames, then ${String(second.length)} with the CPU throttled ${String(THROTTLE)}x)`,
      );
      // Where the first frames differ: ffmpeg's bounding box of the nonzero difference.
      const diff = spawnSync(
        "ffmpeg",
        [
          "-loglevel",
          "info",
          "-i",
          path.join(dir, `${scene}-1-0.png`),
          "-i",
          path.join(dir, `${scene}-2-0.png`),
        ].concat([
          "-filter_complex",
          "blend=all_mode=difference,bbox=min_val=1",
          "-f",
          "null",
          "-",
        ]),
        { encoding: "utf8" },
      );
      console.error(
        diff.stderr
          .split("\n")
          .filter((line) => line.includes("bbox"))
          .join("\n"),
      );
      fs.mkdirSync("out/promo/failure", { recursive: true });
      for (const png of fs.readdirSync(dir).filter((name) => name.endsWith(".png"))) {
        fs.copyFileSync(path.join(dir, png), path.join("out/promo/failure", png));
      }
      process.exit(1);
    }
    console.log(`promo:check: ${scene}: ${String(first.length)} frames, all the same`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
