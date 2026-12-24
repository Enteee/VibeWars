/**
 * What the `hubd*.test.mjs` files share: a real hubd against a fake `gh`.
 *
 * The real daemon runs as a child process exactly as claude-llc starts it,
 * with a stand-in `gh` first on PATH. The stand-in logs every call and plays
 * GitHub's rate limit, including the misleading "unknown owner type" that
 * `gh project` gives when the budget is empty. Requests go through the same
 * spool files `hub` writes.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { afterAll, afterEach, TestRunner } from "vitest";

import { HUBD_ALIVE, parseAlive } from "../hub-health.mjs";
import { ROLES } from "../hub-policy.mjs";
import { parseStaff, seedStaff, writeAtomic } from "../staff.mjs";

const HUBD = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "hubd.mjs");
export const HUB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "hub.mjs");

/**
 * The stand-in `gh`. GraphQL-bound commands fail the way the real one does
 * once `remaining` is 0; REST ones keep working, as on GitHub.
 */
const FAKE_GH = `#!${process.execPath}
const fs = require("node:fs");
const path = require("node:path");
const state = process.env.FAKE_GH_STATE;
const argv = process.argv.slice(2);
fs.appendFileSync(path.join(state, "calls.log"), argv.join(" ") + "\\n");
// Whose credential each call ran with (#866).
fs.appendFileSync(path.join(state, "env.log"), (process.env.GH_CONFIG_DIR ?? "-") + " " + (process.env.GH_TOKEN ?? "-") + " " + (process.env.GITHUB_TOKEN ?? "-") + "\\n");
const remaining = Number(fs.readFileSync(path.join(state, "remaining"), "utf8"));
const [group, sub] = argv;
if (group === "api" && sub === "user") { console.log("vibewars-company"); process.exit(0); }
// Open release tracking issues (#2707), as the test planted them.
if (group === "api" && sub.startsWith("search/issues?")) {
  const planted = path.join(state, "search.json");
  console.log(fs.existsSync(planted) ? fs.readFileSync(planted, "utf8") : JSON.stringify({ items: [] }));
  process.exit(0);
}
if (group === "api" && sub === "rate_limit") {
  const reset = Number(fs.readFileSync(path.join(state, "reset"), "utf8"));
  console.log(JSON.stringify({ resources: { core: {}, graphql: { limit: 5000, remaining, reset } } }));
  process.exit(0);
}
const REPO = "repos/Enteee/VibeWars/";
const issue7 = { number: 7, title: "seven", body: "the body", state: "open", html_url: "https://github.com/Enteee/VibeWars/issues/7", user: { login: "Enteee" }, labels: [{ node_id: "LA_bug", name: "bug" }], assignees: [], created_at: "2026-10-24T10:00:00Z", updated_at: "2026-10-24T11:00:00Z", closed_at: null };
const pull9 = { number: 9, title: "nine", body: "", state: "open", html_url: "https://github.com/Enteee/VibeWars/pull/9", user: { login: "Enteee" }, labels: [], assignees: [], created_at: "x", updated_at: "y", closed_at: null, merged_at: null, draft: false, head: { ref: "bot/x", sha: "abc1234def", repo: { full_name: "Enteee/VibeWars" } }, base: { ref: "main", repo: { full_name: "Enteee/VibeWars" } }, additions: 1, deletions: 2, changed_files: 3, mergeable: true, mergeable_state: "clean" };
// Three comments: ours, a collaborator's, and one by someone with no role.
const restComments = [
  { user: { login: "Enteee" }, author_association: "OWNER", body: "first comment", created_at: "2026-10-24T12:00:00Z", html_url: "u" },
  { user: { login: "helper" }, author_association: "COLLABORATOR", body: "collaborator comment", created_at: "2026-10-24T13:00:00Z", html_url: "u" },
  { user: { login: "drive-by" }, author_association: "NONE", body: "stranger comment", created_at: "2026-10-24T14:00:00Z", html_url: "u" },
];
const ghComments = restComments.map((c) => ({ author: { login: c.user.login }, authorAssociation: c.author_association, body: c.body, createdAt: c.created_at }));
if (group === "api" && sub !== "graphql") {
  const target = argv.find((word) => word.startsWith(REPO)) ?? "";
  const rel = target.slice(REPO.length);
  if (rel.startsWith("collaborators")) { console.log("enteee"); process.exit(0); }
  // CI on a release head (#2707): what the test planted, or no run yet. Held
  // while release-hold exists, so a test can push in the middle of a poll.
  const releaseRuns = /^actions\\/runs\\?head_sha=([0-9a-f]+)&event=push/.exec(rel);
  if (releaseRuns !== null) {
    fs.writeFileSync(path.join(state, "release-polled-" + releaseRuns[1]), "");
    while (fs.existsSync(path.join(state, "release-hold"))) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50); }
    const planted = path.join(state, "release-runs-" + releaseRuns[1] + ".json");
    console.log(fs.existsSync(planted) ? fs.readFileSync(planted, "utf8") : JSON.stringify({ total_count: 0, workflow_runs: [] }));
    process.exit(0);
  }
  // The latest published release (#2891): what the test planted, or none.
  if (rel === "releases/latest") {
    const planted = path.join(state, "release-latest.json");
    if (fs.existsSync(planted)) { console.log(fs.readFileSync(planted, "utf8")); process.exit(0); }
    if (fs.existsSync(path.join(state, "release-latest-fails"))) { console.error("HTTP 500: Server Error"); process.exit(1); }
    console.error("gh: Not Found (HTTP 404)"); process.exit(1);
  }
  // An issue a test planted, by number (#2707).
  if (/^issues\\/\\d+$/.test(rel) && fs.existsSync(path.join(state, rel.replace("/", "-") + ".json"))) { process.stdout.write(fs.readFileSync(path.join(state, rel.replace("/", "-") + ".json"), "utf8")); process.exit(0); }
  if (rel === "issues/7") { console.log(JSON.stringify(issue7)); process.exit(0); }
  if (rel.startsWith("issues/7/comments") || rel.startsWith("issues/9/comments")) { console.log(JSON.stringify(restComments)); process.exit(0); }
  if (rel.startsWith("pulls/9/reviews")) { console.log(JSON.stringify([{ user: { login: "drive-by" }, author_association: "NONE", body: "stranger review", state: "COMMENTED", submitted_at: "2026-10-24T12:30:00Z", html_url: "r" }])); process.exit(0); }
  if (rel === "issues/9") { console.log(JSON.stringify({ ...pull9, pull_request: {} })); process.exit(0); }
  // #9 as a test changed it: a new head, or closed (#736).
  if (rel === "pulls/9" && fs.existsSync(path.join(state, "pull-9.json"))) { console.log(JSON.stringify({ ...pull9, ...JSON.parse(fs.readFileSync(path.join(state, "pull-9.json"), "utf8")) })); process.exit(0); }
  if (rel === "pulls/9") { console.log(JSON.stringify(pull9)); process.exit(0); }
  // The open pull requests, for the In Review gate (#736): what the test planted, or none.
  if (rel.startsWith("pulls?")) {
    const planted = path.join(state, "pulls.json");
    console.log(fs.existsSync(planted) ? fs.readFileSync(planted, "utf8") : "[]");
    process.exit(0);
  }
  // A job's log, for the failing e2e specs a watch names (#736).
  const log = /^actions\\/jobs\\/(\\d+)\\/logs$/.exec(rel);
  if (log !== null) {
    const planted = path.join(state, "log-" + log[1] + ".txt");
    if (fs.existsSync(planted)) { process.stdout.write(fs.readFileSync(planted, "utf8")); process.exit(0); }
    console.error("HTTP 404"); process.exit(1);
  }
  // A commit's CI: the workflow runs and jobs the test planted, or none.
  const runs = /^actions\\/workflows\\/([a-z0-9.-]+)\\/runs\\?head_sha=([0-9a-f]+)/.exec(rel);
  const jobs = /^actions\\/runs\\/(\\d+)\\/jobs/.exec(rel);
  if (runs !== null || jobs !== null) {
    if (fs.existsSync(path.join(state, "rest-fails"))) { console.error("HTTP 500: Server Error"); process.exit(1); }
    const planted = path.join(state, runs !== null ? "runs-" + runs[1] + "-" + runs[2] + ".json" : "jobs-" + jobs[1] + ".json");
    if (fs.existsSync(planted)) { console.log(fs.readFileSync(planted, "utf8")); process.exit(0); }
    console.log(JSON.stringify(runs !== null ? { total_count: 0, workflow_runs: [] } : { total_count: 0, jobs: [] }));
    process.exit(0);
  }
  // Code scanning: what the test planted, or no alerts.
  // The branches a test planted (#4518), on the first page.
  if (rel.startsWith("branches?")) {
    const planted = path.join(state, "branches.json");
    console.log(fs.existsSync(planted) && /[?&]page=1$/.test(rel) ? fs.readFileSync(planted, "utf8") : "[]");
    process.exit(0);
  }
  // A branch's ref (#4518): read, held while ref-hold exists, or deleted; one
  // named in ref-fails fails its delete.
  const ref = /^git[/]refs?[/]heads[/](.+)$/.exec(rel);
  if (ref !== null) {
    const name = decodeURIComponent(ref[1]);
    if (argv.includes("DELETE")) {
      const fails = path.join(state, "ref-fails");
      if (fs.existsSync(fails) && fs.readFileSync(fails, "utf8") === name) { console.error("HTTP 500: Server Error"); process.exit(1); }
      fs.appendFileSync(path.join(state, "deleted.log"), name + "\\n");
      process.exit(0);
    }
    fs.writeFileSync(path.join(state, "ref-held"), "");
    while (fs.existsSync(path.join(state, "ref-hold"))) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50); }
    console.log(JSON.stringify({ object: { sha: "s" } }));
    process.exit(0);
  }
  if (rel.startsWith("code-scanning/alerts")) {
    const planted = path.join(state, "alerts.json");
    const answer = fs.existsSync(planted) ? JSON.parse(fs.readFileSync(planted, "utf8")) : { code: 0, stdout: "[]", stderr: "" };
    if (answer.stderr) { console.error(answer.stderr); }
    if (answer.stdout) { console.log(answer.stdout); }
    process.exit(answer.code);
  }
  // The open issues one author wrote, and the releases (#3125): what the test planted, or none.
  if (rel.startsWith("issues?state=open&creator=")) {
    const planted = path.join(state, "issues.json");
    console.log(fs.existsSync(planted) && /[?&]page=1$/.test(rel) ? fs.readFileSync(planted, "utf8") : "[]");
    process.exit(0);
  }
  if (rel.startsWith("releases?")) {
    const planted = path.join(state, "releases.json");
    console.log(fs.existsSync(planted) ? fs.readFileSync(planted, "utf8") : "[]");
    process.exit(0);
  }
  // The open issues with one label, as a test planted them (#3124).
  if (rel.startsWith("issues?") && rel.includes("labels=") && fs.existsSync(path.join(state, "labelled.json"))) { process.stdout.write(fs.readFileSync(path.join(state, "labelled.json"), "utf8")); process.exit(0); }
  if (rel.startsWith("issues?")) { console.log(JSON.stringify([issue7, { ...pull9, pull_request: {} }])); process.exit(0); }
  console.log("rest ok"); process.exit(0);
}
if (group === "run" && argv.includes("--hang")) { fs.writeFileSync(path.join(state, "hang.pid"), String(process.pid)); setInterval(() => {}, 1000); return; }
// A grandchild that holds the pipes, as git's remote helper does.
if (group === "run" && argv.includes("--grandchild")) {
  require("node:child_process").spawn("sleep", ["30"], { stdio: "inherit" });
  setInterval(() => {}, 1000);
  return;
}
if (group === "run") { console.log("rest ok"); process.exit(0); }
if (remaining === 0) { console.error("unknown owner type"); process.exit(1); }
// Every GraphQL call costs a point, so hubd's measuring has something to see.
fs.writeFileSync(path.join(state, "remaining"), String(remaining - 1));
if (group === "api" && sub === "graphql" && argv.some((word) => word.includes("node(id: $project)"))) {
  const later = argv.includes("cursor=c1");
  const issue = later ? 10 : 8;
  const resetAt = new Date(Number(fs.readFileSync(path.join(state, "reset"), "utf8")) * 1000).toISOString();
  console.log(JSON.stringify({ data: {
    rateLimit: { cost: 1, remaining: remaining - 1, resetAt },
    node: { items: {
      totalCount: 2,
      pageInfo: { hasNextPage: !later, endCursor: later ? null : "c1" },
      nodes: [{ id: "PVTI_" + issue, status: { name: "Ready" }, content: { __typename: "Issue", number: issue, title: "item " + issue, url: "https://github.com/Enteee/VibeWars/issues/" + issue, repository: { nameWithOwner: "Enteee/VibeWars" } } }],
    } },
  } }));
  process.exit(0);
}
// hubd must answer comments itself; gh's own comments view is never asked.
if (sub === "view" && argv.some((word) => word === "--comments" || word === "-c")) {
  fs.writeFileSync(path.join(state, "gh-comments-view"), argv.join(" "));
  process.exit(1);
}
if (group === "pr" && sub === "view" && argv[2] === pull9.html_url) {
  console.log(JSON.stringify({ number: 9, url: pull9.html_url, author: { login: "Enteee" } }));
  process.exit(0);
}
// gh's JSON with comment fields: what the test planted, or the comments.
if ((group === "issue" || group === "pr") && (sub === "view" || sub === "list") && argv.some((word) => /comments|reviews/i.test(word))) {
  const planted = path.join(state, "gh-json");
  if (fs.existsSync(planted)) { console.log(fs.readFileSync(planted, "utf8")); process.exit(0); }
  const item = { number: 7, url: issue7.html_url, author: { login: "Enteee" }, comments: ghComments, reviews: ghComments, latestReviews: [] };
  console.log(JSON.stringify(sub === "list" ? [item] : item));
  process.exit(0);
}
// What hubd asks of an issue named by URL, to see who raised it.
if (group === "issue" && sub === "view" && argv[2] === issue7.html_url) {
  console.log(JSON.stringify({ number: 7, url: issue7.html_url, author: { login: "Enteee" } }));
  process.exit(0);
}
// One issue's items, as hubd re-reads them: every issue is in Backlog.
if (group === "api" && sub === "graphql" && argv.some((word) => word.includes("issueOrPullRequest"))) {
  const number = Number((argv.find((word) => word.startsWith("number=")) ?? "").slice(7));
  const resetAt = new Date(Number(fs.readFileSync(path.join(state, "reset"), "utf8")) * 1000).toISOString();
  console.log(JSON.stringify({ data: {
    rateLimit: { cost: 1, remaining: remaining - 1, resetAt },
    repository: { issueOrPullRequest: { number, projectItems: { nodes: [{
      id: "PVTI_" + number, isArchived: false, project: { id: "PVT_2" }, status: fs.existsSync(path.join(state, "no-status-" + number)) ? null : { name: "Backlog" },
      content: { __typename: fs.existsSync(path.join(state, "pull-" + number)) ? "PullRequest" : "Issue", number, title: "item " + number, url: "https://github.com/Enteee/VibeWars/issues/" + number, repository: { nameWithOwner: "Enteee/VibeWars" } },
    }] } } },
  } }));
  process.exit(0);
}
// A new issue, a card added with its id asked for, and a card re-read by id (#517).
// Each create a new number, from 11 (#550).
if (group === "issue" && sub === "create") {
  const counter = path.join(state, "issues-created");
  const created = fs.existsSync(counter) ? Number(fs.readFileSync(counter, "utf8")) : 0;
  fs.writeFileSync(counter, String(created + 1));
  console.log("https://github.com/Enteee/VibeWars/issues/" + String(11 + created));
  process.exit(0);
}
if (group === "project" && sub === "item-add" && argv.includes("--format")) {
  console.log(JSON.stringify({ id: "PVTI_" + /(\\d+)$/.exec(argv[argv.indexOf("--url") + 1])[1] }));
  process.exit(0);
}
if (group === "project" && sub === "item-edit" && fs.existsSync(path.join(state, "edit-fails"))) { console.error("edit boom"); process.exit(1); }
if (group === "api" && sub === "graphql" && argv.some((word) => word.startsWith("item="))) {
  const id = (argv.find((word) => word.startsWith("item=")) ?? "").slice(5);
  const number = Number(id.slice(5));
  const resetAt = new Date(Number(fs.readFileSync(path.join(state, "reset"), "utf8")) * 1000).toISOString();
  console.log(JSON.stringify({ data: {
    rateLimit: { cost: 1, remaining: remaining - 1, resetAt },
    item: { id, isArchived: false, project: { id: "PVT_2" }, status: { name: fs.existsSync(path.join(state, "status-" + number)) ? fs.readFileSync(path.join(state, "status-" + number), "utf8") : "Backlog" },
      content: { __typename: fs.existsSync(path.join(state, "pull-" + number)) ? "PullRequest" : "Issue", number, title: "item " + number, url: "https://github.com/Enteee/VibeWars/issues/" + number, repository: { nameWithOwner: "Enteee/VibeWars" } } },
  } }));
  process.exit(0);
}
console.log("ok");
`;

/** @typedef {{ child: import("node:child_process").ChildProcess, dir: string }} Running */

/** @type {Running[]} the current test's own daemons */
const running = [];

/** @type {{ hubd: Awaited<ReturnType<typeof startHubd>>, running: Running } | null} */
let shared = null;

/** @param {import("node:child_process").ChildProcess} child */
const isUp = (child) => child.exitCode === null && child.signalCode === null;

/**
 * Wait for hubd to exit before removing its directory: its heartbeat timer
 * writes there until it does, and rmSync would meet a file mid-write (#496).
 *
 * @param {Running} daemon
 */
async function end({ child, dir }) {
  if (isUp(child)) {
    const exited = new Promise((resolve) => child.once("exit", resolve));
    child.kill("SIGTERM");
    await exited;
  }
  fs.rmSync(dir, { recursive: true, force: true });
}

afterEach(async () => {
  for (const daemon of running.splice(0)) {
    await end(daemon);
  }
  if (shared !== null && !isUp(shared.running.child)) {
    // The next test starts another; this one killed the daemon.
    const { hubd, running: dead } = shared;
    shared = null;
    await end(dead);
    throw new Error(`the shared hubd died, stderr tail: ${hubd.stderr().slice(-1000)}`);
  }
});

afterAll(async () => {
  if (shared !== null) {
    await end(shared.running);
    shared = null;
  }
});

/**
 * @param {string[]} args
 * @param {string} cwd
 */
export const sh = (args, cwd) => {
  // The test's own git ignores this machine's config (signing, hooks).
  const result = spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" },
  });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")}: ${result.stderr}`);
  }
  return result.stdout;
};
/**
 * @param {string} message
 * @param {string} cwd
 */
export const commit = (message, cwd) =>
  sh(["-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", message], cwd);

/**
 * Writes a staff.json employing every role's first seat, as the first boot
 * does, and `more` besides (#62).
 *
 * @param {string} root
 * @param {string[]} more further employee ids, such as `developer@3`
 * @returns {void}
 */
function employ(root, more) {
  const staff = seedStaff(ROLES, 1);
  for (const id of more) {
    const [role = id] = id.split("@");
    staff.employees[id] = {
      role,
      hiredAt: 1,
      by: "manager",
      reason: "test",
      state: "working",
      readyAt: null,
    };
  }
  // Whole or not at all, as staff.mjs writes it: hubd polls it (#1091).
  writeAtomic(root, "staff.json", JSON.stringify(staff));
}

/**
 * The file's one daemon, for a test that does not care how hubd started: its
 * files, its spools and its fake GitHub are as new, and it reads the board
 * again. What hubd keeps only in memory stays: a budget seen empty (so a test
 * that calls `setRemaining(0)` starts its own), and the issues it was asked to
 * file, which it never tells the manager about (a test of that starts its own).
 *
 * @returns {ReturnType<typeof startHubd>}
 */
export async function sharedHubd() {
  if (shared === null) {
    const hubd = await startHubd(5000, undefined, () => ({
      // Never: an issue one test files must not be told to the manager in another.
      HUBD_NEW_ISSUES_WINDOW_MS: "3600000",
    }));
    // hubd writes its own on the first pass, then not for 5 min: past that,
    // a test may plant one.
    await until(() => fs.existsSync(path.join(hubd.hub, "kpis.json")), "kpis.json");
    // Not the test's to stop.
    shared = { hubd, running: /** @type {Running} */ (running.pop()) };
  } else {
    await shared.hubd.reset();
  }
  return shared.hubd;
}

/**
 * Start a daemon with its own root and fake GitHub.
 *
 * @param {number} remaining the GraphQL budget GitHub claims to have left
 * @param {(at: { root: string, repo: string, remote: string }) => void} [before]
 *   runs before hubd starts, for state it reads at startup
 * @param {(at: { root: string, remote: string }) => Record<string, string>} [extra]
 *   more of hubd's environment
 */
export async function startHubd(remaining, before, extra) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hubd-test-"));
  const root = path.join(dir, "root");
  const bin = path.join(dir, "bin");
  const state = path.join(dir, "state");
  const repo = path.join(dir, "repo");
  for (const d of [root, bin, state, repo]) {
    fs.mkdirSync(d, { recursive: true });
  }
  fs.writeFileSync(path.join(bin, "gh"), FAKE_GH, { mode: 0o755 });
  plant(root, state, remaining);
  before?.({ root, repo, remote: path.join(dir, "remote.git") });
  const env = {
    ...process.env,
    PATH: `${bin}${path.delimiter}${process.env.PATH ?? ""}`,
    VIBEWARS_BOT_ROOT: root,
    DEVENV_ROOT: repo,
    VIBEWARS_CODE: repo,
    VIBEWARS_GIT_REMOTE: path.join(dir, "remote.git"),
    FAKE_GH_STATE: state,
    // The company's credential home (#866), and the operator's tokens,
    // which hubd must never use.
    VIBEWARS_CREDENTIALS: path.join(dir, "creds"),
    // The runner supervisor's state (#1890), never the operator's own.
    VIBEWARS_RUNNERS_STATE: path.join(dir, "runners"),
    GH_TOKEN: "operator-token",
    GITHUB_TOKEN: "operator-token",
    // Something only hubd's environment holds, to prove a filter cannot
    // reach it.
    HUBD_SECRET: "leaked",
    // Short, for the test of a child that never returns (#496).
    HUBD_CHILD_TIMEOUT_MS: "1500",
    HUBD_HEARTBEAT_MS: "200",
    HUBD_LOOP_MS: "20",
    // Short, so a batch of new issues reaches the manager in the test (#550).
    HUBD_NEW_ISSUES_WINDOW_MS: "4000",
    // Short, so a watch answers within the test (#736).
    HUBD_WATCH_POLL_MS: "300",
    // Short, so CI on a release head is told within the test (#2707).
    HUBD_RELEASE_POLL_MS: "300",
    // A host with room for any runner a test asks for (#3466).
    HUBD_HOST_ROOM: JSON.stringify({ freeBytes: 64 * 1024 ** 3, load1: 0, cpus: 64 }),
    ...extra?.({ root, remote: path.join(dir, "remote.git") }),
  };
  const child = spawn(process.execPath, [HUBD], { env, stdio: ["ignore", "ignore", "pipe"] });
  running.push({ child, dir });
  let stderr = "";
  child.stderr.on("data", (chunk) => (stderr += String(chunk)));

  const hub = path.join(root, "hub");
  // Up once it serves every employee: it makes their spools on its first
  // pass over staff.json, after the heartbeat and its startup reads (#1096).
  await until(
    () => fs.existsSync(path.join(hub, HUBD_ALIVE)) && spoolsExist(hub, employed(root)),
    "hubd to start",
    () =>
      `; hubd ${child.exitCode === null && child.signalCode === null ? "still running" : `exited (code ${String(child.exitCode)}, signal ${String(child.signalCode)})`}, stderr tail: ${stderr.slice(-1000) || "(empty)"}`,
  );

  let next = 0;
  let stderrFrom = 0;
  return {
    /** Back to how `startHubd(5000)` leaves it, but for hubd's memory. */
    async reset() {
      await this.fireHired();
      for (const name of fs.readdirSync(state)) {
        fs.rmSync(path.join(state, name), { recursive: true, force: true, maxRetries: 5 });
      }
      plant(root, state, 5000);
      clearRoot(root);
      writeAtomic(hub, "kpis.json", JSON.stringify({ claude: null }));
      for (const name of [
        repo,
        env.VIBEWARS_GIT_REMOTE,
        env.VIBEWARS_RUNNERS_STATE,
        path.join(hub, ".git-mirror"),
      ]) {
        fs.rmSync(name, { recursive: true, force: true });
      }
      fs.mkdirSync(repo);
      sh(["init", "--bare", "-q", path.join(hub, ".git-mirror")], dir);
      stderrFrom = stderr.length;
    },
    /**
     * Fires everyone but the seeded seats, and removes their spools for good.
     *
     * hubd reads staff.json once per pass and then makes the spool of every
     * seat it read, so a pass older than the new staff.json would make a fired
     * seat's spool again, even while it is being removed (#5888).
     */
    async fireHired() {
      employ(root, []);
      // The first answer may come from a pass that read the old staff.json,
      // with the fired seat still ahead of it. The second comes from a later
      // pass, which read the new one.
      await this.request("manager", "schedule", ["ls"]);
      // A command hubd cannot read the effect of: it drops its board copy.
      await this.request("manager", "gh", ["project", "item-create", "2"]);
      // hubd still opens a spool nobody is employed under while its req/ is
      // there. So it goes in one step, and an answer later hubd has either
      // missed it or just made it again.
      const seats = employed(root);
      const fired = () =>
        fs
          .readdirSync(hub)
          .filter(
            (name) =>
              !seats.includes(name) &&
              !KEPT_IN_HUB.has(name) &&
              fs.existsSync(path.join(hub, name, "req")),
          );
      for (let left = fired(); left.length > 0; left = fired()) {
        for (const name of left) {
          const gone = path.join(dir, "fired");
          fs.renameSync(path.join(hub, name), gone);
          fs.rmSync(gone, { recursive: true });
        }
        await this.request("manager", "schedule", ["ls"]);
      }
    },
    root,
    hub,
    state,
    /**
     * SIGTERMs hubd, as the host does, and waits for it to exit.
     *
     * @returns {Promise<void>}
     */
    async stop() {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGTERM");
      await exited;
    },
    /**
     * Employs every role's first seat and these further employees.
     *
     * @param {string[]} more
     */
    async employ(...more) {
      employ(root, more);
      await until(() => spoolsExist(hub, more), `hubd to serve ${more.join(", ")}`);
    },
    repo,
    remote: path.join(dir, "remote.git"),
    /**
     * What GitHub answers about one commit's CI: a run of a workflow
     * file, with its jobs.
     *
     * @param {string} sha
     * @param {string} file
     * @param {{ id: number, jobs: Record<string, unknown>[], run?: Record<string, unknown> }} planted
     */
    setCi(sha, file, planted) {
      fs.writeFileSync(
        path.join(state, `runs-${file}-${sha}.json`),
        JSON.stringify({
          total_count: 1,
          workflow_runs: [
            {
              id: planted.id,
              head_sha: sha,
              event: "pull_request",
              path: `.github/workflows/${file}`,
              repository: { full_name: "Enteee/VibeWars" },
              run_number: 1,
              status: "completed",
              conclusion: "success",
              ...planted.run,
            },
          ],
        }),
      );
      fs.writeFileSync(
        path.join(state, `jobs-${String(planted.id)}.json`),
        JSON.stringify({ total_count: planted.jobs.length, jobs: planted.jobs }),
      );
    },
    /**
     * A second pull request's run of the same workflow for the same commit.
     *
     * @param {string} sha
     * @param {string} file
     * @param {{ id: number, jobs: Record<string, unknown>[] }} planted
     */
    addRun(sha, file, planted) {
      const listed = path.join(state, `runs-${file}-${sha}.json`);
      /** @type {unknown} */
      const parsed = JSON.parse(fs.readFileSync(listed, "utf8"));
      const body =
        /** @type {{ total_count: number, workflow_runs: Record<string, unknown>[] }} */ (parsed);
      body.workflow_runs.push({ ...body.workflow_runs[0], id: planted.id, run_number: 2 });
      body.total_count = body.workflow_runs.length;
      fs.writeFileSync(listed, JSON.stringify(body));
      fs.writeFileSync(
        path.join(state, `jobs-${String(planted.id)}.json`),
        JSON.stringify({ total_count: planted.jobs.length, jobs: planted.jobs }),
      );
    },
    /**
     * What GitHub answers a code-scanning read (#184).
     *
     * @param {{ code: number, stdout: string, stderr: string }} answer
     */
    setAlerts(answer) {
      fs.writeFileSync(path.join(state, "alerts.json"), JSON.stringify(answer));
    },
    /** Start another hubd on the same root, and wait for it to give up. */
    secondHubd() {
      return spawnSync(process.execPath, [HUBD], { env, encoding: "utf8", timeout: 15_000 });
    },
    /** What hubd has logged so far. */
    stderr() {
      return stderr.slice(stderrFrom);
    },
    until,
    /** The heartbeat as hubd last wrote it. */
    alive() {
      return parseAlive(fs.readFileSync(path.join(root, "hub", HUBD_ALIVE), "utf8"));
    },
    /** Every REST read of a commit's checks fails, as on a GitHub outage. */
    failRest() {
      fs.writeFileSync(path.join(state, "rest-fails"), "");
    },
    /**
     * What gh prints for a `--json` read of comments or reviews (#394).
     *
     * @param {string} text
     */
    setGhJson(text) {
      fs.writeFileSync(path.join(state, "gh-json"), text);
    },
    /** Whether gh was ever asked for its own plain comments view. */
    askedGhForComments() {
      return fs.existsSync(path.join(state, "gh-comments-view"));
    },
    /** @param {string[]} expectedChecks */
    expectChecks(expectedChecks) {
      fs.writeFileSync(
        path.join(root, "company.json"),
        JSON.stringify({ repo: "Enteee/VibeWars", project: 2, columns: [], expectedChecks }),
      );
    },
    /** @param {number} left */
    setRemaining(left) {
      fs.writeFileSync(path.join(state, "remaining"), String(left));
    },
    /** @param {string} prefix */
    calls(prefix) {
      return fs
        .readFileSync(path.join(state, "calls.log"), "utf8")
        .split("\n")
        .filter((line) => line.startsWith(prefix)).length;
    },
    /** Every gh call so far, as one text: a GraphQL query spans lines. */
    callLog() {
      return fs.readFileSync(path.join(state, "calls.log"), "utf8");
    },
    /**
     * Send one request as `hub` would, and wait for the answer.
     *
     * @param {string} role
     * @param {string} kind
     * @param {string[]} argv
     * @returns {Promise<Record<string, unknown>>}
     */
    async request(role, kind, argv) {
      next += 1;
      const id = `${String(Date.now())}-${String(next)}`;
      const req = path.join(hub, role, "req");
      const res = path.join(hub, role, "res", `${id}.json`);
      fs.writeFileSync(
        path.join(req, `.${id}.json.part`),
        JSON.stringify({ id, role, kind, argv }),
      );
      fs.renameSync(path.join(req, `.${id}.json.part`), path.join(req, `${id}.json`));
      await until(() => fs.existsSync(res), `an answer to ${argv.join(" ")}`);
      return readJson(res);
    },
  };
}

/**
 * What a company starts from: its config, its staff and a fake GitHub with
 * nothing on it but the budget.
 *
 * @param {string} root
 * @param {string} state
 * @param {number} remaining
 */
function plant(root, state, remaining) {
  fs.writeFileSync(path.join(state, "remaining"), String(remaining));
  fs.writeFileSync(path.join(state, "reset"), String(Math.floor(Date.now() / 1000) + 3600));
  fs.writeFileSync(path.join(state, "calls.log"), "");
  writeAtomic(
    root,
    "company.json",
    JSON.stringify({
      repo: "Enteee/VibeWars",
      project: 2,
      projectId: "PVT_2",
      statusField: {
        id: "F_status",
        options: {
          Backlog: "o_backlog",
          Ready: "o_ready",
          "In Review": "o_review",
          Done: "o_done",
          Blocked: "o_blocked",
        },
      },
      columns: [],
      expectedChecks: [],
      maxRunners: 0,
    }),
  );
  employ(root, []);
}

/** What a running hubd holds open or made once at its start. */
const KEPT_IN_HUB = new Set([
  path.dirname(HUBD_ALIVE),
  "hubd.lock",
  ".git-mirror",
  ".gh-cwd",
  "_operator",
]);

/**
 * Empties a running hubd's root down to what `plant` writes and hubd holds.
 *
 * @param {string} root
 */
function clearRoot(root) {
  for (const name of fs.readdirSync(root)) {
    if (!["hub", "company.json", "staff.json"].includes(name)) {
      fs.rmSync(path.join(root, name), { recursive: true, force: true });
    }
  }
  const hub = path.join(root, "hub");
  const seats = new Set(Object.keys(seedStaff(ROLES, 1).employees));
  for (const name of fs.readdirSync(hub)) {
    if (seats.has(name)) {
      for (const spool of ["req", "res"]) {
        for (const file of fs.readdirSync(path.join(hub, name, spool))) {
          fs.rmSync(path.join(hub, name, spool, file), { recursive: true, force: true });
        }
      }
    } else if (!KEPT_IN_HUB.has(name) && !name.endsWith(".part")) {
      fs.rmSync(path.join(hub, name), { recursive: true, force: true });
    }
  }
}

/**
 * Who staff.json employs.
 *
 * @param {string} root
 * @returns {string[]}
 */
function employed(root) {
  return Object.keys(parseStaff(fs.readFileSync(path.join(root, "staff.json"), "utf8")).employees);
}

/**
 * Whether hubd has made each employee's spool.
 *
 * @param {string} hub
 * @param {string[]} employees
 * @returns {boolean}
 */
function spoolsExist(hub, employees) {
  return employees.every((employee) => fs.existsSync(path.join(hub, employee, "req")));
}

/**
 * A JSON file hubd wrote, as a plain record.
 *
 * @param {string} file
 * @returns {Record<string, unknown>}
 */
export function readJson(file) {
  /** @type {unknown} */
  const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  return typeof parsed === "object" && parsed !== null
    ? /** @type {Record<string, unknown>} */ (parsed)
    : {};
}

/**
 * Every whole entry in hubd's system outbox, in name order, and none
 * before it exists (#779). Only `*.json`: hubd writes `<name>.json.part`
 * and renames it, so a listing can catch the temp file mid-write.
 *
 * @param {{ root: string }} hubd
 * @returns {{ name: string, message: Record<string, unknown> }[]}
 */
export function outboxEntries(hubd) {
  const dir = path.join(hubd.root, "bus", "_system", "outbox");
  return fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .sort()
        .map((name) => ({ name, message: readJson(path.join(dir, name)) }))
    : [];
}

/**
 * What hubd printed: `board`'s JSON answer, or a board listing.
 *
 * @param {Record<string, unknown>} response
 * @returns {{ token: string, reset: boolean, totalCount: number, card: unknown, cards: { number: number }[] }}
 */
export function printed(response) {
  /** @type {unknown} */
  const parsed = JSON.parse(String(response.stdout));
  return /** @type {{ token: string, reset: boolean, totalCount: number, card: unknown, cards: { number: number }[] }} */ (
    parsed
  );
}

/** Left of the test timeout when `until` gives up, so its label is what fails. */
const UNTIL_MARGIN_MS = 1000;

/**
 * Poll `condition` until the running test is nearly out of time, then fail
 * naming `label`: a loaded runner is slow, and a fixed bound of its own
 * failed before the test's (#1096).
 *
 * @param {() => boolean} condition
 * @param {string} label
 * @param {() => string} [detail] appended to the failure, read when it fails
 */
export async function until(condition, label, detail = () => "") {
  const test = TestRunner.getCurrentTest();
  if (test?.result?.startTime === undefined) {
    throw new Error(`until(${label}) outside a running test`);
  }
  const deadline = test.result.startTime + test.timeout - UNTIL_MARGIN_MS;
  while (!condition()) {
    if (Date.now() > deadline) {
      throw new Error(`timed out waiting for ${label}${detail()}`);
    }
    await sleep(50);
  }
}

/** A real jq, as the jail has one. */
export const JQ = (() => {
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    const candidate = path.join(dir, "jq");
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return "";
})();

export const BOARD_READ = ["project", "item-list", "2", "--format", "json", "--limit", "200"];
/** What `board move 8 Done` sends. */
export const MOVE_8_TO_DONE = [
  "project",
  "item-edit",
  "--id",
  "PVTI_8",
  "--project-id",
  "PVT_2",
  "--field-id",
  "F_status",
  "--single-select-option-id",
  "o_done",
];
