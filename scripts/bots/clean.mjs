#!/usr/bin/env node
/**
 * `clean.mjs [--apply]` — clean `.bots` (#4884). Nothing else in the company
 * removes anything there: fired employees' worktrees stay, and agents leave
 * build output and scratch behind. A dry run (the default) prints every target
 * with its size and why, and every kept item with the reason; `--apply`
 * deletes. Either writes `.bots/disk-report.json`. `claude-llc clean` runs
 * it for the operator, the supervisor every 6 h.
 *
 * What goes, in order:
 *   a. a `.bots/wt/<id>` whose id is not in `staff.json` and has no tmux pane,
 *      unless it has uncommitted changes or a `bot/<id>/*` branch whose tip is
 *      not on GitHub (or GitHub cannot be asked);
 *   b. regenerable output in every worktree whose employee is between turns
 *      (`test-results/`, `dist/`, ..., and `.scratch-*` / `.shots*` untouched
 *      for 3 days), never a path git tracks;
 *   c. loose objects in the main repo, repacked once they pass 1 GiB (never
 *      `git gc`, `git prune`, `git worktree prune`);
 *   d. reported, never deleted: big files directly in `.bots/`.
 *
 * `.bots/wt/<id>` is the agent's to write. Nothing is followed through a
 * symlink (sizes use lstat, deletes unlink the link), and every delete
 * target is checked to sit inside its own worktree.
 *
 * `cleanPlan` is pure; the rest gathers facts, applies and reports.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { freeBytes } from "./disk.mjs";
import { FILTER_LIST, GIT_ENV, GIT_HARDENING, filterPins } from "./git-hardening.mjs";
import { readStaffFile } from "./company-facts.mjs";
import { obj } from "./protocol.mjs";
import { betweenTurns, parseReboot } from "./reboot.mjs";

const MIB = 1024 ** 2;
const GIB = 1024 ** 3;
const DAY_MS = 24 * 60 * 60_000;

/** A scratch directory untouched for this long is clean-able. */
export const SCRATCH_AGE_MS = 3 * DAY_MS;

/** Loose objects past this many bytes are repacked. */
export const LOOSE_LIMIT = GIB;

/** A file directly in `.bots/` this big is listed. */
export const LARGE_FILE = 100 * MIB;

/** A lock older than this is stale. */
const LOCK_STALE_MS = 60 * 60_000;

/** Directory names that are regenerable output, anywhere in a worktree. */
const OUTPUT_DIRS = new Set([
  "test-results",
  "playwright-report",
  "dist",
  "dist-types",
  "dist-static",
]);

/**
 * @typedef {object} Candidate
 * @property {string} id the employee
 * @property {string} rel path inside the worktree
 * @property {number} bytes
 * @property {number} newestMs newest mtime in it
 * @property {boolean} scratch a `.scratch-*` or `.shots*`, which must also be old
 * @property {boolean} tracked git tracks something under it
 *
 * @typedef {object} WorktreeFacts
 * @property {string} id
 * @property {number} bytes
 * @property {boolean} isWorktree has a `.git` file and an admin dir
 * @property {boolean} dirty `git status --porcelain` is not empty
 * @property {{ name: string, sha: string }[]} branches local `bot/<id>/*`
 *
 * @typedef {object} Facts
 * @property {number} now
 * @property {ReadonlySet<string> | null} staff ids in `staff.json`, null when it cannot be read
 * @property {ReadonlySet<string>} panes employees with a tmux pane
 * @property {ReadonlySet<string>} between hired employees between turns
 * @property {ReadonlySet<string> | null} remoteShas tips of GitHub's `bot/*`, null when unreachable
 * @property {readonly WorktreeFacts[]} worktrees
 * @property {readonly Candidate[]} candidates
 * @property {number} looseBytes
 *
 * @typedef {{ path: string, bytes: number, why: string }} Removal
 * @typedef {{ path: string, why: string }} Kept
 */

/**
 * What to clean, from the facts alone.
 *
 * @param {Facts} facts
 * @returns {{ remove: Removal[], keep: Kept[], repack: boolean }}
 */
export function cleanPlan(facts) {
  /** @type {Removal[]} */
  const remove = [];
  /** @type {Kept[]} */
  const keep = [];
  /** @type {Set<string>} */
  const gone = new Set();

  for (const tree of facts.worktrees) {
    const rel = `.bots/wt/${tree.id}`;
    if (facts.staff === null) {
      keep.push({ path: rel, why: "staff.json cannot be read" });
    } else if (facts.staff.has(tree.id)) {
      continue;
    } else if (facts.panes.has(tree.id)) {
      keep.push({ path: rel, why: "has a tmux pane" });
    } else if (!tree.isWorktree) {
      keep.push({ path: rel, why: "not a worktree" });
    } else if (tree.dirty) {
      keep.push({ path: rel, why: "uncommitted changes" });
    } else if (facts.remoteShas === null) {
      keep.push({ path: rel, why: "GitHub unreachable" });
    } else {
      const unpushed = tree.branches.find((b) => !facts.remoteShas?.has(b.sha));
      if (unpushed === undefined) {
        remove.push({ path: rel, bytes: tree.bytes, why: "employee no longer exists" });
        gone.add(tree.id);
      } else {
        keep.push({ path: rel, why: `unpushed ${unpushed.name}` });
      }
    }
  }

  for (const c of facts.candidates) {
    const rel = `.bots/wt/${c.id}/${c.rel}`;
    const tree = facts.worktrees.find((t) => t.id === c.id);
    if (gone.has(c.id) || tree?.isWorktree !== true) {
      continue;
    }
    if (facts.staff?.has(c.id) !== true) {
      continue;
    }
    if (c.tracked) {
      keep.push({ path: rel, why: "tracked by git" });
    } else if (!facts.between.has(c.id)) {
      keep.push({ path: rel, why: "employee is in a turn" });
    } else if (c.scratch && facts.now - c.newestMs < SCRATCH_AGE_MS) {
      keep.push({ path: rel, why: "touched in the last 3 days" });
    } else {
      remove.push({ path: rel, bytes: c.bytes, why: c.scratch ? "old scratch" : "build output" });
    }
  }

  return { remove, keep, repack: facts.looseBytes > LOOSE_LIMIT };
}

/**
 * Bytes and newest mtime under `target`, without following symlinks.
 *
 * @param {string} target
 * @returns {{ bytes: number, newestMs: number }}
 */
export function sizeOf(target) {
  let bytes = 0;
  let newestMs = 0;
  /** @type {string[]} */
  const todo = [target];
  for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
    const stat = fs.lstatSync(next, { throwIfNoEntry: false });
    if (stat === undefined) {
      continue;
    }
    bytes += stat.blocks * 512;
    newestMs = Math.max(newestMs, stat.mtimeMs);
    if (stat.isDirectory()) {
      try {
        for (const name of fs.readdirSync(next)) {
          todo.push(path.join(next, name));
        }
      } catch {
        // Unreadable: counted as the directory entry only.
      }
    }
  }
  return { bytes, newestMs };
}

/**
 * Size a worktree and find its clean-able directories: output directories
 * anywhere outside `node_modules` and `.git`, and top-level scratch.
 *
 * @param {string} dir the worktree
 * @param {string} id
 * @returns {{ bytes: number, found: Omit<Candidate, "tracked">[] }}
 */
export function scanWorktree(dir, id) {
  let bytes = 0;
  /** @type {Omit<Candidate, "tracked">[]} */
  const found = [];
  /** @type {string[]} */
  const todo = [""];
  for (let rel = todo.pop(); rel !== undefined; rel = todo.pop()) {
    const full = path.join(dir, rel);
    /** @type {fs.Dirent[]} */
    let entries;
    try {
      entries = fs.readdirSync(full, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      const childRel = path.join(rel, entry.name);
      const scratch = rel === "" && /^\.(scratch-|shots)/.test(entry.name);
      const output =
        entry.isDirectory() &&
        (OUTPUT_DIRS.has(entry.name) || childRel === path.join("out", "promo"));
      const opaque =
        entry.isDirectory() && (entry.name === "node_modules" || entry.name === ".git");
      if (scratch || output || opaque || !entry.isDirectory()) {
        const size = sizeOf(path.join(dir, childRel));
        bytes += size.bytes;
        if (scratch || output) {
          found.push({ id, rel: childRel, scratch, ...size });
        }
      } else {
        bytes += fs.lstatSync(path.join(dir, childRel)).blocks * 512;
        todo.push(childRel);
      }
    }
  }
  return { bytes, found };
}

/**
 * Remove `rel` from the worktree `wt`, only if its parent really is inside
 * it. A symlink at `rel` is unlinked, never followed.
 *
 * @param {string} wt
 * @param {string} rel
 */
export function removeInside(wt, rel) {
  const root = fs.realpathSync(wt);
  const target = path.join(wt, rel);
  const parent = fs.realpathSync(path.dirname(target));
  if (parent !== root && !parent.startsWith(root + path.sep)) {
    throw new Error(`${target} is outside ${wt}`);
  }
  fs.rmSync(path.join(parent, path.basename(target)), { recursive: true, force: true });
}

/**
 * @param {string} cwd
 * @param {string[]} args
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
function git(cwd, args) {
  const env = { ...process.env, ...GIT_ENV };
  // An agent can write filter drivers into its worktree's own config: pin
  // whatever this directory configures before git may run one.
  const listed = spawnSync("git", [...GIT_HARDENING, "-C", cwd, ...FILTER_LIST], {
    env,
    encoding: "utf8",
  });
  const pins = filterPins(typeof listed.stdout === "string" ? listed.stdout : "");
  const result = spawnSync("git", [...GIT_HARDENING, "-C", cwd, ...args], {
    env: { ...env, ...pins },
    encoding: "utf8",
  });
  return {
    code: result.status ?? 1,
    stdout: typeof result.stdout === "string" ? result.stdout : "",
    stderr: typeof result.stderr === "string" ? result.stderr : "",
  };
}

/**
 * Tips of GitHub's `bot/*` branches, or null when GitHub cannot be asked.
 *
 * @param {string} url
 * @returns {Set<string> | null}
 */
function lsRemoteShas(url) {
  const result = spawnSync("git", [...GIT_HARDENING, "ls-remote", url, "refs/heads/bot/*"], {
    env: { ...process.env, ...GIT_ENV },
    encoding: "utf8",
    timeout: 60_000,
  });
  if (result.status !== 0 || typeof result.stdout !== "string") {
    return null;
  }
  return new Set(
    result.stdout.split("\n").flatMap((line) => (line === "" ? [] : [line.split("\t")[0] ?? ""])),
  );
}

/**
 * Where GitHub's main is fetched from, as `worktree.mjs` finds it.
 *
 * @param {string} repo
 * @returns {string}
 */
function remoteUrl(repo) {
  const company = path.join(repo, ".bots", "company.json");
  const slug = fs.existsSync(company)
    ? obj(JSON.parse(fs.readFileSync(company, "utf8"))).repo
    : undefined;
  return (
    process.env.VIBEWARS_GIT_REMOTE ??
    (typeof slug === "string" && slug !== "" ? `git@github.com:${slug}.git` : "")
  );
}

/**
 * Employees with a tmux pane.
 *
 * @returns {Set<string>}
 */
function tmuxPanes() {
  const result = spawnSync(
    process.env.VIBEWARS_TMUX ?? "tmux",
    [
      "list-panes",
      "-s",
      "-t",
      `=${process.env.VIBEWARS_LLC_SESSION ?? "vibewars-llc"}`,
      "-F",
      "#{@employee}",
    ],
    { encoding: "utf8" },
  );
  return new Set(
    typeof result.stdout === "string" ? result.stdout.split("\n").filter((l) => l !== "") : [],
  );
}

/**
 * @typedef {object} Options
 * @property {string} repo the operator's checkout
 * @property {boolean} apply
 * @property {number} [now]
 * @property {ReadonlySet<string>} [panes] test seam
 * @property {() => ReadonlySet<string> | null} [remote] test seam
 * @property {() => void} [beforeApply] test seam: runs between the plan and the deletions
 */

/**
 * Gather the facts, plan, optionally apply, and write the report.
 *
 * @param {Options} options
 * @returns {import("./disk-report.mjs").DiskReport}
 */
export function runClean(options) {
  const { repo, apply } = options;
  const root = path.join(repo, ".bots");
  const now = options.now ?? Date.now();
  const wtRoot = path.join(root, "wt");
  const staffFile = readStaffFile(root);
  const staff = staffFile === null ? null : new Set(Object.keys(staffFile.employees));
  const ids = fs.existsSync(wtRoot) ? fs.readdirSync(wtRoot) : [];
  const between = new Set(betweenTurns(root, [...(staff ?? [])]));

  /** @type {WorktreeFacts[]} */
  const worktrees = [];
  /** @type {Candidate[]} */
  const candidates = [];
  /** @type {Record<string, number>} */
  const perWorktree = {};
  for (const id of ids) {
    const dir = path.join(wtRoot, id);
    if (!fs.lstatSync(dir).isDirectory()) {
      continue;
    }
    const scan = scanWorktree(dir, id);
    perWorktree[id] = scan.bytes;
    const dotGit = fs.lstatSync(path.join(dir, ".git"), { throwIfNoEntry: false });
    const isWorktree =
      dotGit?.isFile() === true &&
      fs
        .lstatSync(path.join(repo, ".git", "worktrees", id), { throwIfNoEntry: false })
        ?.isDirectory() === true;
    const dirty = isWorktree
      ? git(dir, ["status", "--porcelain", "--ignore-submodules=all"]).stdout.trim() !== ""
      : false;
    const refs = isWorktree
      ? git(repo, [
          "for-each-ref",
          "--format=%(refname:short) %(objectname)",
          `refs/heads/bot/${id}/`,
        ]).stdout
      : "";
    worktrees.push({
      id,
      bytes: scan.bytes,
      isWorktree,
      dirty,
      branches: refs
        .split("\n")
        .filter((l) => l !== "")
        .map((l) => ({ name: l.split(" ")[0] ?? "", sha: l.split(" ")[1] ?? "" })),
    });
    for (const found of scan.found) {
      const tracked = isWorktree && git(dir, ["ls-files", "--", found.rel]).stdout.trim() !== "";
      candidates.push({ ...found, tracked });
    }
  }

  const needRemote = staff !== null && worktrees.some((t) => t.isWorktree && !staff.has(t.id));
  const remoteShas = needRemote
    ? (options.remote ?? (() => lsRemoteShas(remoteUrl(repo))))()
    : null;
  const loose = /size: (\d+)/.exec(git(repo, ["count-objects", "-v"]).stdout);
  const plan = cleanPlan({
    now,
    staff,
    panes: options.panes ?? tmuxPanes(),
    between,
    remoteShas,
    worktrees,
    candidates,
    looseBytes: loose === null ? 0 : Number(loose[1]) * 1024,
  });

  const topLevel = fs.readdirSync(root).filter((name) => name !== "wt");
  /** @type {{ path: string, bytes: number }[]} */
  const large = [];
  let other = 0;
  for (const name of topLevel) {
    const stat = fs.lstatSync(path.join(root, name));
    const size = stat.isDirectory() ? sizeOf(path.join(root, name)).bytes : stat.blocks * 512;
    other += size;
    if (stat.isFile() && size > LARGE_FILE) {
      large.push({ path: `.bots/${name}`, bytes: size });
    }
  }
  const wt = Object.values(perWorktree).reduce((a, b) => a + b, 0);
  const gitBytes = sizeOf(path.join(repo, ".git")).bytes;

  let removed = plan.remove;
  let kept = plan.keep;
  if (apply) {
    options.beforeApply?.();
    /** @type {Removal[]} */
    const done = [];
    /** @type {Kept[]} */
    const skipped = [];
    let drain = false;
    for (const item of plan.remove) {
      const [, , id, ...rest] = item.path.split("/");
      if (id === undefined) {
        continue;
      }
      // The scan took minutes: ask again right before each deletion.
      drain = drain || draining(root);
      const fresh = readStaffFile(root);
      if (drain) {
        skipped.push({ path: item.path, why: "a reboot drain began" });
      } else if (rest.length === 0) {
        if (fresh !== null && fresh.employees[id] === undefined) {
          const result = git(repo, ["worktree", "remove", "--force", path.join(wtRoot, id)]);
          if (result.code === 0) {
            done.push(item);
          } else {
            const line = result.stderr.trim().split("\n")[0] ?? "";
            skipped.push({ path: item.path, why: `git worktree remove failed: ${line}` });
          }
        } else {
          skipped.push({ path: item.path, why: "employee was hired meanwhile" });
        }
      } else if (betweenTurns(root, [id]).length > 0) {
        try {
          removeInside(path.join(wtRoot, id), rest.join("/"));
          done.push(item);
        } catch (error) {
          const why = error instanceof Error ? error.message : String(error);
          skipped.push({ path: item.path, why: `not removed: ${why}` });
        }
      } else {
        skipped.push({ path: item.path, why: "employee is in a turn" });
      }
    }
    removed = done;
    kept = [...plan.keep, ...skipped];
    if (plan.repack) {
      git(repo, ["repack", "-d", "-l", "-q"]);
      git(repo, ["prune-packed"]);
    }
  }

  /** @type {import("./disk-report.mjs").DiskReport} */
  const report = {
    at: now,
    applied: apply,
    totalBytes: wt + gitBytes + other,
    freeBytes: freeBytes(root),
    byArea: { wt, git: gitBytes, other },
    perWorktree,
    removed,
    kept,
    large,
  };
  const file = path.join(root, "disk-report.json");
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(report, null, 2)}\n`);
  fs.renameSync(`${file}.tmp`, file);
  return report;
}

/**
 * @param {number} bytes
 * @returns {string}
 */
function size(bytes) {
  return bytes >= GIB ? `${(bytes / GIB).toFixed(1)}G` : `${String(Math.round(bytes / MIB))}M`;
}

/**
 * The report as the lines the operator reads.
 *
 * @param {import("./disk-report.mjs").DiskReport} report
 * @returns {string[]}
 */
export function reportLines(report) {
  const freed = report.removed.reduce((sum, r) => sum + r.bytes, 0);
  return [
    ...report.removed.map(
      (r) =>
        `${report.applied ? "removed" : "would remove"} ${size(r.bytes).padStart(6)}  ${r.path}  (${r.why})`,
    ),
    ...report.kept.map((k) => `kept            ${k.path}  (${k.why})`),
    ...report.large.map((l) => `large  ${size(l.bytes).padStart(6)}  ${l.path}`),
    `${report.applied ? "freed" : "would free"} ${size(freed)} of ${size(report.totalBytes)} (wt ${size(report.byArea.wt)}, git ${size(report.byArea.git)}, other ${size(report.byArea.other)}); ${size(report.freeBytes)} free`,
  ];
}

/**
 * Take `.bots/clean.lock`, or say another run holds it.
 *
 * @param {string} lock
 * @param {number} now
 * @returns {boolean}
 */
function takeLock(lock, now) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      fs.writeFileSync(lock, String(process.pid), { flag: "wx" });
      return true;
    } catch {
      const stat = fs.statSync(lock, { throwIfNoEntry: false });
      if (stat === undefined || now - stat.mtimeMs <= LOCK_STALE_MS) {
        if (stat !== undefined) {
          return false;
        }
        continue;
      }
      fs.rmSync(lock, { force: true });
    }
  }
  return false;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const apply = process.argv.includes("--apply");
  const root = process.env.VIBEWARS_BOT_ROOT;
  if (root === undefined || root === "") {
    process.stderr.write("clean: VIBEWARS_BOT_ROOT is not set; claude-llc starts this\n");
    process.exit(2);
  }
  if (apply && draining(root)) {
    process.stderr.write("clean: a reboot drain is in progress; not cleaning\n");
    process.exit(1);
  }
  const lock = path.join(root, "clean.lock");
  if (!takeLock(lock, Date.now())) {
    process.stdout.write("clean: a clean is already running\n");
    process.exit(0);
  }
  try {
    for (const line of reportLines(runClean({ repo: path.dirname(root), apply }))) {
      process.stdout.write(`${line}\n`);
    }
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

/**
 * Whether a reboot is draining or under way: nothing is deleted then.
 *
 * @param {string} root
 * @returns {boolean}
 */
function draining(root) {
  return (
    parseReboot(readJsonFile(path.join(root, "reboot.json"))) !== null ||
    fs.existsSync(path.join(root, "rebooting.json"))
  );
}

/**
 * @param {string} file
 * @returns {unknown}
 */
function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}
