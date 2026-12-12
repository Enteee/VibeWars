/**
 * Run the render bench, and once more if it was too noisy to judge (#5169).
 *
 * `node scripts/ci/bench-retry.mjs <command...>` runs the command. Exit 75
 * (`EXIT_TOO_NOISY` in `scripts/bench/verdict.mjs`) means no verdict, and a
 * breach and noise together exit 1, so 75 alone is safe to retry: the command
 * runs again, once, when the job has time for a full attempt. Any other code,
 * a breach or a crash included, is the result at once. The second attempt's
 * code is the result, so a breach there counts.
 *
 * The second attempt gets `BENCH_DEADLINE_MS`: what the job has left, less the
 * margin, as the bench's re-measure deadline (`render-bench.mjs`). The job's
 * 40 min is there to bound a hang, not as a threshold (#3428): it holds two
 * attempts.
 */
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";

export const EXIT_TOO_NOISY = 75;
/** `render-bench-shard`'s `timeout-minutes` in ci.yml, on the job as well as the step. */
export const JOB_MS = 40 * 60_000;
/** The job's steps before the bench, about 90 s. */
export const SETUP_MS = 1.5 * 60_000;
/** Kept free of the job's end: a cancelled job cannot be told from a hang. */
export const MARGIN_MS = 60_000;
/** The bench's own default re-measure deadline (`render-bench.mjs`): a full attempt. */
export const FULL_ATTEMPT_MS = 17.5 * 60_000;

/**
 * @param {object} io
 * @param {(env: Record<string, string>) => Promise<number>} io.run one attempt's exit code
 * @param {() => number} io.now ms
 * @param {(line: string) => void} io.log
 * @returns {Promise<number>} the exit code of the job
 */
export async function benchWithRetry({ run, now, log }) {
  const start = now();
  const first = await run({});
  const firstMs = now() - start;
  log(`bench attempt 1: exit ${String(first)} after ${minutes(firstMs)} min`);
  if (first !== EXIT_TOO_NOISY) return first;

  const deadline = JOB_MS - SETUP_MS - MARGIN_MS - firstMs;
  if (deadline < FULL_ATTEMPT_MS) {
    log(
      `noisy, no time left to retry: rerun the failed job (${minutes(deadline)} min left, ${minutes(FULL_ATTEMPT_MS)} needed)`,
    );
    return first;
  }
  log(`::warning::bench too noisy to judge (exit 75), running it once more`);
  const secondStart = now();
  const second = await run({ BENCH_DEADLINE_MS: String(Math.floor(deadline)) });
  log(`bench attempt 2: exit ${String(second)} after ${minutes(now() - secondStart)} min`);
  return second;
}

/** @param {number} ms */
function minutes(ms) {
  return (ms / 60_000).toFixed(1);
}

/**
 * @param {[string, ...string[]]} command
 * @param {Record<string, string>} extraEnv
 * @returns {Promise<number>}
 */
function spawnAttempt(command, extraEnv) {
  return new Promise((resolve, reject) => {
    const [file, ...args] = command;
    const child = spawn(file, args, { stdio: "inherit", env: { ...process.env, ...extraEnv } });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      resolve(code ?? (signal === null ? 1 : 128));
    });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [file, ...args] = process.argv.slice(2);
  if (file === undefined) throw new Error("usage: bench-retry.mjs <command...>");
  /** @type {[string, ...string[]]} */
  const command = [file, ...args];
  process.exitCode = await benchWithRetry({
    run: (env) => spawnAttempt(command, env),
    now: () => Date.now(),
    log: (line) => {
      console.log(line);
    },
  });
}
