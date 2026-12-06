/**
 * `claude-llc clean` (#4884): what `.bots` can shed, and the report of it.
 *
 * Nothing else in the company removes anything there: a fired employee's
 * worktree stays, and so does every build's output. `cleanPlan` is pure: it
 * takes facts and says what to remove, what to keep and why, and whether to
 * repack. The CLI gathers the facts, applies the plan on `--apply` (a dry run
 * otherwise) and writes `.bots/disk-report.json` for `company load`.
 *
 * Never `git gc`, `git prune` or `git worktree prune` (jail-git): only
 * `git worktree remove` of a tree the host knows is dead, and `git repack`.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { GIT_ENV, GIT_HARDENING } from "./git-hardening.mjs";
import { obj } from "./protocol.mjs";
import { parseStaff } from "./staff.mjs";

const GIB = 1024 ** 3;
const MIB = 1024 ** 2;

/** A scratch directory untouched this long is regenerable output. */
export const SCRATCH_AGE_MS = 3 * 24 * 3_600_000;

/** Loose objects above this are repacked. */
export const REPACK_ABOVE = GIB;

/** Files directly in `.bots/` above this are reported. */
export const LARGE_FILE = 100 * MIB;

/** Directory names that are build or test output wherever they sit. */
export const OUTPUT_DIRS = [
  "test-results",
  "playwright-report",
  "dist",
  "dist-types",
  "dist-static",
];

/**
 * Whether a path inside a worktree (relative, `/`-separated) is a target by
 * its name: output directories outside `node_modules`, `out/promo`, and the
 * top-level `.scratch-*` and `.shots*`.
 *
 * @param {string} rel
 * @returns {"output" | "scratch" | null}
 */
export function targetKind(rel) {
  const parts = rel.split("/");
  if (parts.includes("node_modules")) {
    return null;
  }
  if (parts.length === 1 && (rel.startsWith(".scratch-") || rel.startsWith(".shots"))) {
    return "scratch";
  }
  const last = parts[parts.length - 1] ?? "";
  if (OUTPUT_DIRS.includes(last) || rel.endsWith("out/promo")) {
    return "output";
  }
  return null;
}

/**
 * @typedef {{
 *   id: string, bytes: number, dirty: boolean, unpushed: string[],
 *   candidates: { path: string, bytes: number, newestMs: number, tracked: boolean }[],
 * }} WorktreeFacts
 *   `candidates` are paths relative to the worktree, named by `targetKind`.
 *
 * @typedef {{
 *   now: number, staff: string[], panes: string[], between: string[],
 *   worktrees: WorktreeFacts[], looseBytes: number,
 * }} Facts
 *
 * @typedef {{ path: string, bytes: number, why: string }} Removal
 * @typedef {{ path: string, why: string }} Kept
 */

/**
 * @param {Facts} facts
 * @returns {{ remove: Removal[], keep: Kept[], repack: boolean }}
 */
export function cleanPlan(facts) {
  /** @type {Removal[]} */
  const remove = [];
  /** @type {Kept[]} */
  const keep = [];
  for (const wt of facts.worktrees) {
    const root = `.bots/wt/${wt.id}`;
    const hired = facts.staff.includes(wt.id);
    const live = facts.panes.includes(wt.id);
    if (!hired && !live) {
      if (wt.dirty) {
        keep.push({ path: root, why: "uncommitted changes" });
      } else if (wt.unpushed.length > 0) {
        keep.push({ path: root, why: `unpushed ${wt.unpushed.join(", ")}` });
      } else {
        remove.push({ path: root, bytes: wt.bytes, why: "employee no longer exists" });
        continue;
      }
    }
    // Regenerable output, only while its employee is between turns: a build
    // or a Playwright run is never pulled from under an agent.
    const mid = live && !facts.between.includes(wt.id);
    for (const c of wt.candidates) {
      const kind = targetKind(c.path);
      const at = `${root}/${c.path}`;
      if (kind === null) {
        continue;
      }
      if (c.tracked) {
        keep.push({ path: at, why: "tracked by git" });
      } else if (mid) {
        keep.push({ path: at, why: "its employee is mid-turn" });
      } else if (kind === "scratch" && facts.now - c.newestMs < SCRATCH_AGE_MS) {
        keep.push({ path: at, why: "touched in the last 3 days" });
      } else {
        remove.push({
          path: at,
          bytes: c.bytes,
          why: kind === "scratch" ? "stale scratch" : "build or test output",
        });
      }
    }
  }
  return { remove, keep, repack: facts.looseBytes > REPACK_ABOVE };
}

/* -------------------------------------------------------------------------- */

/**
 * @param {string} cwd
 * @param {string[]} args
 * @returns {{ code: number, stdout: string }}
 */
function git(cwd, args) {
  const result = spawnSync("git", [...GIT_HARDENING, "-C", cwd, ...args], {
    env: { ...process.env, ...GIT_ENV },
    encoding: "utf8",
  });
  return { code: result.status ?? 1, stdout: result.stdout };
}

/**
 * Bytes under `target`, as `du` counts them (0 when it cannot say).
 *
 * @param {string} target
 * @returns {number}
 */
function du(target) {
  const out = spawnSync("du", ["-sk", "--", target], { encoding: "utf8" }).stdout;
  return (Number.parseInt(out, 10) || 0) * 1024;
}

/**
 * @param {string} target
 * @returns {number} the newest mtime under `target`, ms
 */
function newest(target) {
  const out = spawnSync("find", [target, "-printf", "%T@\\n"], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
  }).stdout;
  let max = 0;
  for (const line of out.split("\n")) {
    max = Math.max(max, Number(line) * 1000 || 0);
  }
  return max;
}

/**
 * Candidate directories in a worktree, relative to it: found by name, never
 * descending into `node_modules` or `.git`.
 *
 * @param {string} wt
 * @returns {string[]}
 */
function findCandidates(wt) {
  const names = OUTPUT_DIRS.flatMap((n, i) => [...(i > 0 ? ["-o"] : []), "-name", n]);
  const out = spawnSync(
    "find",
    [
      wt,
      ...["(", "-name", "node_modules", "-o", "-name", ".git", ")", "-prune", "-o"],
      ...["-type", "d", "(", ...names, "-o", "-path", "*/out/promo", ")", "-print", "-prune"],
    ],
    { encoding: "utf8", maxBuffer: 1 << 26 },
  ).stdout;
  const top = fs
    .readdirSync(wt)
    .filter((n) => targetKind(n) === "scratch")
    .map((n) => path.join(wt, n));
  return [...out.split("\n").filter((l) => l !== ""), ...top]
    .map((p) => path.relative(wt, p).split(path.sep).join("/"))
    .filter((p) => targetKind(p) !== null);
}

/**
 * @param {string} repo
 * @param {string} id
 * @param {string[]} remote lines of `git ls-remote`: `<sha>\trefs/heads/…`
 * @returns {WorktreeFacts}
 */
function worktreeFacts(repo, id, remote) {
  const wt = path.join(repo, ".bots", "wt", id);
  const shas = new Set(remote.map((l) => l.split("\t")[0]));
  const dirty = git(wt, ["status", "--porcelain"]).stdout.trim() !== "";
  const branches = git(repo, [
    "for-each-ref",
    "--format=%(objectname) %(refname:short)",
    `refs/heads/bot/${id}/`,
  ]).stdout;
  const unpushed = branches
    .split("\n")
    .flatMap((l) => (l === "" || shas.has(l.split(" ")[0]) ? [] : [l.split(" ")[1] ?? l]));
  const candidates = findCandidates(wt).map((rel) => {
    const abs = path.join(wt, rel);
    return {
      path: rel,
      bytes: du(abs),
      newestMs: newest(abs),
      tracked: git(wt, ["ls-files", "--", rel]).stdout.trim() !== "",
    };
  });
  return { id, bytes: du(wt), dirty, unpushed, candidates };
}

/**
 * @param {string} root `.bots`
 * @param {string} repo
 * @returns {string} the remote URL
 */
function remoteUrl(root, repo) {
  const slug = obj(JSON.parse(fs.readFileSync(path.join(root, "company.json"), "utf8"))).repo;
  if (process.env.VIBEWARS_GIT_REMOTE !== undefined) {
    return process.env.VIBEWARS_GIT_REMOTE;
  }
  if (typeof slug !== "string" || slug === "") {
    throw new Error(`no repo in ${path.join(root, "company.json")} (${repo})`);
  }
  return `git@github.com:${slug}.git`;
}

/**
 * @param {string} dir
 * @returns {string[]}
 */
function listDir(dir) {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

/** @param {string} bytes @returns {string} */
const gib = (bytes) => (Number(bytes) / GIB).toFixed(1);

function main() {
  const apply = process.argv.includes("--apply");
  const root = process.env.VIBEWARS_BOT_ROOT;
  const repo = process.env.DEVENV_ROOT;
  if (root === undefined || repo === undefined) {
    throw new Error("VIBEWARS_BOT_ROOT and DEVENV_ROOT are not set; claude-llc sets them");
  }
  // An unreadable roster means nobody can be called dead: stop.
  const staff = Object.keys(
    parseStaff(fs.readFileSync(path.join(root, "staff.json"), "utf8")).employees,
  );
  const tmux = process.env.VIBEWARS_TMUX ?? "tmux";
  const session = process.env.VIBEWARS_LLC_SESSION ?? "vibewars-llc";
  const listing = spawnSync(tmux, ["list-panes", "-s", "-t", `=${session}`, "-F", "#{@employee}"], {
    encoding: "utf8",
  });
  const panes = listing.stdout.split("\n").filter((l) => l !== "");
  const between = listDir(path.join(root, "agents")).filter((id) =>
    fs.existsSync(path.join(root, "agents", id, "between-turns")),
  );
  const ls = spawnSync(
    "git",
    [...GIT_HARDENING, "ls-remote", remoteUrl(root, repo), "refs/heads/bot/*"],
    {
      env: { ...process.env, ...GIT_ENV },
      encoding: "utf8",
    },
  );
  if (ls.status !== 0) {
    throw new Error(`git ls-remote failed: ${ls.stderr.trim()}`);
  }
  const remote = ls.stdout.split("\n").filter((l) => l !== "");
  const worktrees = listDir(path.join(root, "wt")).map((id) => worktreeFacts(repo, id, remote));
  const count = git(repo, ["count-objects", "-v"]).stdout;
  const looseKib = Number(/^size: (\d+)/m.exec(count)?.[1] ?? 0);
  const plan = cleanPlan({
    now: Date.now(),
    staff,
    panes,
    between,
    worktrees,
    looseBytes: looseKib * 1024,
  });

  const removed = [];
  for (const item of plan.remove) {
    const abs = path.join(repo, item.path);
    if (apply) {
      if (item.path.split("/").length === 3) {
        const id = item.path.split("/")[2] ?? "";
        const done = git(repo, ["worktree", "remove", "--force", abs]);
        if (done.code !== 0) {
          continue;
        }
        fs.rmSync(path.join(repo, ".git", "worktrees", id), { recursive: true, force: true });
      } else {
        fs.rmSync(abs, { recursive: true, force: true });
      }
    }
    removed.push(item);
  }
  if (apply && plan.repack) {
    git(repo, ["repack", "-d", "-l", "-q"]);
    git(repo, ["prune-packed"]);
  }

  const large = listDir(root).flatMap((name) => {
    const file = path.join(root, name);
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    return stat?.isFile() === true && stat.size > LARGE_FILE
      ? [{ path: `.bots/${name}`, bytes: stat.size }]
      : [];
  });
  const fsStat = fs.statfsSync(root);
  const perWorktree = Object.fromEntries(worktrees.map((w) => [w.id, w.bytes]));
  const wtBytes = worktrees.reduce((sum, w) => sum + w.bytes, 0);
  const gitBytes = du(path.join(repo, ".git"));
  const totalBytes = du(root);
  const report = {
    at: Date.now(),
    applied: apply,
    totalBytes,
    freeBytes: fsStat.bavail * fsStat.bsize,
    byArea: { wt: wtBytes, git: gitBytes, other: Math.max(0, totalBytes - wtBytes) },
    perWorktree,
    removed: removed.map((r) => ({ path: r.path, bytes: r.bytes, why: r.why })),
    kept: plan.keep,
    large,
  };
  const file = path.join(root, "disk-report.json");
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(report, null, 2)}\n`);
  fs.renameSync(`${file}.tmp`, file);

  const freed = removed.reduce((sum, r) => sum + r.bytes, 0);
  for (const r of removed) {
    process.stdout.write(
      `${apply ? "removed" : "would remove"} ${r.path} (${gib(String(r.bytes))}G): ${r.why}\n`,
    );
  }
  for (const k of plan.keep) {
    process.stdout.write(`kept ${k.path}: ${k.why}\n`);
  }
  for (const l of large) {
    process.stdout.write(`large ${l.path} (${gib(String(l.bytes))}G)\n`);
  }
  if (plan.repack) {
    process.stdout.write(
      `${apply ? "repacked" : "would repack"} loose objects (${gib(String(looseKib * 1024))}G)\n`,
    );
  }
  process.stdout.write(
    `clean: ${apply ? "freed" : "would free"} ${gib(String(freed))}G of ${gib(String(totalBytes))}G\n`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`clean: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}
