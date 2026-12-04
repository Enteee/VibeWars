/**
 * Build the static client and serve it with `vite preview`, for the tools
 * that drive it in Chromium (#4664): the README shots, the render bench
 * and the map shots. Not part of CI.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";

/**
 * Serve the static client, built first, and resolve once it answers.
 *
 * @param {object} options
 * @param {number} options.port  served on 127.0.0.1, strictly: a taken port fails
 * @param {string} options.name  the temporary build directory's prefix
 * @param {Record<string, string>} options.env  the build's environment, over `process.env`
 * @param {number} options.waitSeconds  how long the build and server may take to answer
 * @param {boolean} [options.minify]  `false` builds unminified; default minified
 * @returns {Promise<{ url: string, stop: () => void }>}
 */
export async function serveClient({ port, name, env, waitSeconds, minify = true }) {
  const url = `http://127.0.0.1:${String(port)}/`;
  // Outside the checkout, so the build leaves nothing behind to ignore.
  const out = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-`));
  const command =
    `pnpm --filter @vibewars/web exec vite build --outDir ${out} --emptyOutDir${minify ? "" : " --minify false"} && ` +
    `pnpm --filter @vibewars/web exec vite preview --outDir ${out} ` +
    `--host 127.0.0.1 --port ${String(port)} --strictPort`;
  const child = spawn("sh", ["-c", command], {
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, ...env },
    detached: true,
  });
  // `exitCode` stays null while it runs, as a server should.
  const stop = () => {
    if (child.exitCode === null && child.pid !== undefined) {
      process.kill(-child.pid);
    }
    fs.rmSync(out, { recursive: true, force: true });
  };
  for (let waited = 0; waited < waitSeconds && child.exitCode === null; waited += 1) {
    try {
      if ((await fetch(url)).ok) {
        return { url, stop };
      }
    } catch {
      // Not up yet.
    }
    await sleep(1000);
  }
  stop();
  throw new Error(`the client did not come up at ${url}; is the port taken?`);
}
