// Prints each failed Playwright test's error-context.md and a trace summary
// into the job log (#3386). Nobody in the company can download artifacts, so
// this is the only way a failure's page snapshot gets read. Runs only on
// failure and always exits 0: it must never decide a job's result.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { inflateRawSync } from "node:zlib";

export const MAX_TEST_LINES = 400;
export const MAX_TOTAL_LINES = 3000;
const TRACE_ACTIONS = 30;
// Playwright names it trace.trace, or <n>-trace.trace in newer versions.
const TRACE_ENTRY = /(^|-)trace\.trace$/;

/**
 * Reads one file out of a zip: central directory, then stored/deflated data.
 * @param {Buffer} zip
 * @param {RegExp} name tested against each entry name
 * @returns {Buffer}
 */
export function readZipEntry(zip, name) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const count = zip.readUInt16LE(end + 10);
  let p = zip.readUInt32LE(end + 16);
  for (let i = 0; i < count; i++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("bad directory");
    const method = zip.readUInt16LE(p + 10);
    const size = zip.readUInt32LE(p + 20);
    const nameLen = zip.readUInt16LE(p + 28);
    const extraLen = zip.readUInt16LE(p + 30);
    const commentLen = zip.readUInt16LE(p + 32);
    const local = zip.readUInt32LE(p + 42);
    if (name.test(zip.toString("utf8", p + 46, p + 46 + nameLen))) {
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      return method === 0 ? data : inflateRawSync(data);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`no entry matching ${String(name)} in zip`);
}

/**
 * @typedef {{ type?: string, callId?: string, apiName?: string, class?: string, method?: string, startTime?: number, endTime?: number, error?: { message?: string }, params?: { selector?: string, url?: string, expression?: string } }} TraceEvent
 */

const MAX_ERRORED = 10;
const MAX_RUNNING = 10;

/**
 * The action timeline of a trace.trace (JSON lines): start relative to the
 * first action, duration, name, target and error. An action with no `after`
 * was still running when the test died. The last `limit` actions are kept,
 * plus the ten latest unfinished ones and up to ten errored ones, however old.
 * @param {string} traceText
 * @param {number} [limit]
 * @returns {string[]}
 */
export function traceSummary(traceText, limit = TRACE_ACTIONS) {
  /** @type {Map<string, { start: number, label: string, end?: number, error?: string }>} */
  const actions = new Map();
  for (const line of traceText.split("\n")) {
    if (!line.includes('"before"') && !line.includes('"after"')) continue;
    /** @type {TraceEvent | null} */
    let ev;
    try {
      const parsed = /** @type {unknown} */ (JSON.parse(line));
      ev = /** @type {TraceEvent | null} */ (parsed);
    } catch {
      continue;
    }
    if (ev === null || typeof ev !== "object" || typeof ev.callId !== "string") continue;
    if (ev.type === "before" && typeof ev.startTime === "number") {
      const p = ev.params ?? {};
      const target = p.selector ?? p.url ?? p.expression ?? "";
      const name = ev.apiName ?? (ev.class ?? "") + "." + (ev.method ?? "");
      actions.set(ev.callId, {
        start: ev.startTime,
        label: name + " " + target.slice(0, 200).trimEnd(),
      });
    } else if (ev.type === "after") {
      const action = actions.get(ev.callId);
      if (action === undefined) continue;
      if (typeof ev.endTime === "number") action.end = ev.endTime;
      const message = ev.error?.message;
      if (typeof message === "string") action.error = (message.split("\n")[0] ?? "").slice(0, 200);
    }
  }
  const all = [...actions.values()];
  if (all.length === 0) return ["0 actions"];
  const first = Math.min(...all.map((a) => a.start));
  const last = Math.max(...all.map((a) => a.end ?? a.start));
  const slow = all.filter((a) => a.end !== undefined && a.end - a.start > 5000).length;
  const recent = new Set(all.slice(-limit));
  const errored = new Set(all.filter((a) => a.error !== undefined).slice(-MAX_ERRORED));
  const running = new Set(all.filter((a) => a.end === undefined).slice(-MAX_RUNNING));
  const shown = all.filter((a) => recent.has(a) || errored.has(a) || running.has(a));
  return [
    `trace span ${String(Math.round(last - first))} ms, ${String(slow)} actions over 5 s`,
    "--- actions (start +ms, duration ms, action, target[, error]) ---",
    ...shown.map((a) => {
      const dur = a.end === undefined ? "-" : String(Math.round(a.end - a.start));
      const tail =
        a.error !== undefined
          ? "  ERR " + a.error
          : a.end === undefined
            ? "   (still running at end)"
            : "";
      return `+${String(Math.round(a.start - first)).padStart(6)} ${dur.padStart(6)}  ${a.label.trimEnd()}${tail}`;
    }),
  ];
}

/** @param {string} root */
function failedDirs(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root)
    .map((d) => join(root, d))
    .filter((d) => statSync(d).isDirectory() && existsSync(join(d, "error-context.md")))
    .sort();
}

/**
 * The log lines for one failed test directory, capped.
 * @param {string} dir
 * @param {string} title
 * @returns {string[]}
 */
export function describeFailure(dir, title) {
  const out = [readFileSync(join(dir, "error-context.md"), "utf8").trimEnd()];
  const tracePath = join(dir, "trace.zip");
  if (existsSync(tracePath)) {
    try {
      const trace = readZipEntry(readFileSync(tracePath), TRACE_ENTRY).toString("utf8");
      out.push(...traceSummary(trace));
    } catch (e) {
      out.push("trace unreadable: " + (e instanceof Error ? e.message : String(e)));
    }
  } else {
    out.push("trace unreadable");
  }
  const lines = out.join("\n").split("\n");
  const kept = lines.slice(0, MAX_TEST_LINES);
  if (lines.length > kept.length)
    kept.push("... " + String(lines.length - kept.length) + " lines cut");
  // Page text is untrusted: stop-commands keeps a line of it from being run as
  // a workflow command. The group lines stay outside, where they work.
  const token = randomUUID();
  return [
    `::group::${title}`,
    `::stop-commands::${token}`,
    ...kept,
    `::${token}::`,
    "::endgroup::",
  ];
}

/**
 * @param {string} [root]
 * @returns {string[]}
 */
export function printFailures(root = "test-results") {
  const dirs = failedDirs(root);
  if (dirs.length === 0) return ["no failed test left an error-context.md"];
  // Whole tests only: a cut through a block would leave stop-commands and the
  // group open.
  const all = [];
  let left = dirs.length;
  for (const d of dirs) {
    const block = describeFailure(d, d.slice(root.length + 1));
    if (all.length + block.length > MAX_TOTAL_LINES) break;
    all.push(...block);
    left--;
  }
  if (left > 0) all.push("... " + String(left) + " more failed tests not shown");
  return all;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    console.log(printFailures(process.argv[2]).join("\n"));
  } catch (e) {
    console.log(`print-failures: ${e instanceof Error ? e.message : String(e)}`);
  }
}
