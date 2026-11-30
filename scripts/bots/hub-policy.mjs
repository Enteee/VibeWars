/**
 * What each employee of the company is allowed to do on GitHub.
 *
 * GitHub's ruleset on `main` covers the mechanical invariants (no direct
 * push, CI must pass), but every agent shares one GitHub identity, so it
 * cannot tell them apart. The kanban rules — only QA merges, only the
 * reviewers approve, only the manager restructures the board — are
 * therefore not conventions that agents are asked to respect. They are
 * enforced here, before any credential is touched.
 *
 * Which is why it is a pure function with tests rather than a pile of `if`s
 * inside the daemon: every rule below is a failure mode somebody can assert
 * against. See docs/adr/0015-agent-company.md.
 *
 * Two things that are deliberately NOT decided here, because they need the
 * network and this must stay pure:
 *
 *   - whether a pull request's checks are green
 *   - whether the required reviews exist
 *
 * `authorize` returns those as named `guards` for hubd.mjs to evaluate. A
 * guard it does not recognise must be treated as a refusal, so that adding a
 * guard here can never silently widen what is permitted.
 */

import { shortFlag } from "./hub-filter.mjs";

/**
 * The ten roles. Order is the org chart, roughly. The default staff is
 * eleven: `developer` starts with two (staff.mjs DEFAULT_HEADCOUNT).
 */
export const ROLES = [
  "manager",
  "architect",
  "developer",
  "asset-designer",
  "cicd-engineer",
  "lead-dev",
  "perf-sec-qa",
  "qa-tester",
  "business-analyst",
  "release-manager",
];

/**
 * Who keeps recurring reminders to themselves (#678). No hat lends it. The
 * release manager's cycle runs on its own (#2707).
 */
export const SCHEDULERS = Object.freeze(["manager", "architect", "lead-dev", "release-manager"]);

/**
 * Who may read code-scanning alerts (#184): the eight roles of the time, named
 * here rather than taken from ROLES. An open alert is an unfixed
 * vulnerability, the one thing hub reads that is not public, so a role
 * added to ROLES later, such as #131's public-facing support agent, gets
 * none until someone decides here that it should. The business-analyst (#893)
 * does not: it advises on flow and needs no open vulnerabilities.
 */
const ALERT_READERS = Object.freeze([
  "manager",
  "architect",
  "developer",
  "asset-designer",
  "cicd-engineer",
  "lead-dev",
  "perf-sec-qa",
  "qa-tester",
]);

/**
 * @param {string} role
 * @returns {boolean}
 */
export function mayReadAlerts(role) {
  return ALERT_READERS.includes(role);
}

/** Roles that implement and therefore push branches and open pull requests. */
const IMPLEMENTERS = ["developer", "asset-designer", "cicd-engineer", "perf-sec-qa"];

/**
 * Roles that push only one kind of file, and where. The manager writes the
 * company's skills and nothing else (#27): its pushes carry a guard that
 * hubd checks against the branch's actual changes.
 *
 * @type {Readonly<Record<string, string | undefined>>}
 */
export const PUSH_SCOPES = { manager: ".claude/bots/skills/" };

/**
 * Paths only some roles may change, and which (#116). A workflow, or a
 * local action a workflow runs, executes as the same GitHub Actions app as
 * real CI: pushed on a side branch nobody reviews, it could post a passing
 * check run for another pull request's head. Every other role's pushes
 * carry a `paths-outside:` guard that hubd checks against the branch's
 * actual changes.
 *
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const RESTRICTED_PATHS = {
  ".github/workflows/": ["cicd-engineer"],
  ".github/actions/": ["cicd-engineer"],
};

/** Who may open and edit pull requests: whoever may push. */
const PR_OPENERS = [...IMPLEMENTERS, ...Object.keys(PUSH_SCOPES)];

/** Roles that review code. Note: neither may merge. */
const REVIEWERS = ["lead-dev", "perf-sec-qa"];

/**
 * Who may comment on an issue or a pull request: named, so a role added
 * later talks on GitHub only once someone decides it should. Not the
 * business-analyst, which reads and advises the manager and writes nothing
 * on GitHub (#893).
 */
const COMMENTERS = [
  "manager",
  "architect",
  "developer",
  "asset-designer",
  "cicd-engineer",
  "lead-dev",
  "perf-sec-qa",
  "qa-tester",
  "release-manager",
];

/**
 * Paths whose contents define the automated quality gates. A change here can
 * make every downstream check pass by deleting the check, so pushes touching
 * them are tagged in the audit log and the reviewers are told to look harder.
 */
export const GATE_PATHS = [
  ".github/workflows/",
  "eslint.config.mjs",
  ".prettierrc.json",
  ".markdownlint.jsonc",
  "vitest.config.ts",
  "devenv.nix",
  // What the host's Nix evaluates (the runner preload, #2792): a locked input
  // or an import repointed here runs on the host as the supervisor's user.
  "devenv.lock",
  "devenv.yaml",
  "playwright.config.ts",
  "scripts/bots/hub-policy.mjs",
  "scripts/bots/hub-release.mjs",
  "scripts/bots/hubd.mjs",
  "scripts/bots/hub-guards.mjs",
  "scripts/bots/hub-filter.mjs",
  "scripts/bots/hub-budget.mjs",
  "scripts/bots/hub-rest.mjs",
  "scripts/bots/hub-visibility.mjs",
  "scripts/bots/protocol.mjs",
  "scripts/bots/git-hardening.mjs",
  "scripts/bots/reboot.mjs",
  "scripts/bots/staff.mjs",
  "scripts/bots/start-employee.mjs",
  "scripts/bots/restart.mjs",
  "scripts/bots/supervisor.mjs",
  "scripts/bots/agent-turn.mjs",
  "scripts/bots/agent-loop.mjs",
  "scripts/bots/stream-format.mjs",
  "scripts/bots/hub.mjs",
  "scripts/bots/hub-alerts.mjs",
  "scripts/bots/instance-lock.mjs",
  "nix/",
  ".github/CODEOWNERS",
  // The briefings and skills: instructions to every agent, so a bad one can
  // tell them to skip a gate (#27).
  ".claude/bots/",
];

/**
 * `gh api` is a hole straight through every rule in this file — `gh api
 * repos/o/r/merges` merges, `gh api --method DELETE` deletes. It is refused
 * for everyone except the one role that genuinely has no subcommand for its
 * job (GitHub Environments), and then only under these path prefixes.
 *
 * @type {Record<string, string[] | undefined>}
 */
const API_ALLOWLIST = {
  "cicd-engineer": ["repos/{owner}/{repo}/environments", "repos/{owner}/{repo}/deployments"],
};

/**
 * The allowlist, as data.
 *
 * `argv` is matched as a prefix, so `["pr", "view"]` matches
 * `gh pr view 22 --json state` but NOT `gh pr merge`. Read verbs are
 * enumerated one by one on purpose: a blanket `["pr"]` read rule would also
 * match `pr merge`, which is exactly the mistake this table exists to avoid.
 *
 * @type {{ argv: string[], roles: string[] | "*", guards?: string[] }[]}
 */
const RULES = [
  /* ---- reading. Everyone needs to see the state of the world. ---------- */
  { argv: ["issue", "view"], roles: "*" },
  { argv: ["issue", "list"], roles: "*" },
  { argv: ["pr", "view"], roles: "*" },
  { argv: ["pr", "list"], roles: "*" },
  { argv: ["pr", "diff"], roles: "*" },
  { argv: ["pr", "checks"], roles: "*" },
  // Not `pr status`: it prints free text that includes pull requests from
  // strangers asking this account for review, which hubd cannot filter. See
  // hub-visibility.mjs; `pr list --author @me` covers the same need.
  { argv: ["pr", "status"], roles: [] },
  { argv: ["project", "view"], roles: "*" },
  { argv: ["project", "list"], roles: "*" },
  { argv: ["project", "item-list"], roles: "*" },
  { argv: ["project", "field-list"], roles: "*" },
  { argv: ["label", "list"], roles: "*" },
  { argv: ["release", "list"], roles: "*" },
  { argv: ["release", "view"], roles: "*" },
  // A developer must be able to read why its own pipeline failed, or it
  // cannot do the job it is given.
  { argv: ["run", "list"], roles: "*" },
  { argv: ["run", "view"], roles: "*" },
  // Allowed so the refusal below can say what to do instead (#496).
  { argv: ["run", "watch"], roles: "*" },
  { argv: ["workflow", "list"], roles: "*" },
  { argv: ["workflow", "view"], roles: "*" },

  /* ---- commenting. Every role but the read-only business-analyst (#893). */
  { argv: ["issue", "comment"], roles: COMMENTERS },
  { argv: ["pr", "comment"], roles: COMMENTERS },

  /* ---- the manager runs the backlog and the board. --------------------- */
  // The CI/CD engineer files the bug when main goes red (#164): it is the
  // one watching, and the failing run is evidence nobody else has to hand.
  // The release manager keeps the release's tracking issue, and QA adds the
  // bugs it files to that issue's "Fixes to cherry-pick" (#2707); neither
  // edits any other issue, nor anything but the body (refuseTrackingEdit).
  {
    argv: ["issue", "create"],
    roles: ["manager", "architect", "cicd-engineer", "release-manager"],
  },
  { argv: ["issue", "edit"], roles: ["manager", "architect", "release-manager", "qa-tester"] },
  { argv: ["issue", "close"], roles: ["manager"] },
  { argv: ["issue", "reopen"], roles: ["manager"] },
  // Superseded pull requests: closed with a comment naming the replacement,
  // never with --delete-branch (see `deletesBranch`).
  { argv: ["pr", "close"], roles: ["manager"] },
  { argv: ["pr", "reopen"], roles: ["manager"] },
  { argv: ["issue", "pin"], roles: ["manager"] },
  { argv: ["issue", "transfer"], roles: [] },
  { argv: ["issue", "delete"], roles: [] },
  { argv: ["label", "create"], roles: ["manager"] },
  { argv: ["label", "edit"], roles: ["manager"] },

  /* ---- the board. Reads are above; these are the mutations. ------------ */
  { argv: ["project", "item-add"], roles: ["manager"] },
  { argv: ["project", "item-create"], roles: ["manager"] },
  { argv: ["project", "item-archive"], roles: ["manager"] },
  { argv: ["project", "field-create"], roles: ["manager"] },
  { argv: ["project", "edit"], roles: ["manager"] },
  { argv: ["project", "create"], roles: ["manager"] },
  { argv: ["project", "close"], roles: [] },
  { argv: ["project", "delete"], roles: [] },
  // Moving a card is the one board mutation the workflow roles must do
  // themselves, since each hand-off is a column change. Which move each role
  // may make is `boardMoveAllowed` (hub-guards.mjs): the architect's sign-off
  // out of the Backlog is theirs alone (#349).
  {
    argv: ["project", "item-edit"],
    roles: [
      "manager",
      "architect",
      "developer",
      "asset-designer",
      "cicd-engineer",
      "lead-dev",
      "perf-sec-qa",
      "qa-tester",
    ],
  },

  /* ---- opening work. --------------------------------------------------- */
  { argv: ["pr", "create"], roles: PR_OPENERS },
  { argv: ["pr", "edit"], roles: PR_OPENERS },
  { argv: ["pr", "ready"], roles: IMPLEMENTERS },

  /* ---- reviewing. ------------------------------------------------------
     `gh pr review` is refused for EVERY role, which looks wrong until you
     notice that every agent shares one GitHub identity: hubd holds a
     single token and `gh api user` is `Enteee` for all of them. Two
     consequences, neither avoidable:

       - GitHub refuses to let an account approve its own pull request, and
         every pull request here is authored by that same account.
       - GitHub counts one review per user, so "two approving reviews" is
         unsatisfiable no matter who asks for it.

     So role approvals cannot live in GitHub's review system. They live in
     hub's own ledger instead (request kind "review"), mirrored to a PR
     comment so a human reading the pull request still sees who signed off.
     See authorizeReview below. */
  {
    argv: ["pr", "review"],
    roles: [],
  },

  /* ---- merging. The single most consequential action in the company. --- */
  {
    argv: ["pr", "merge"],
    roles: ["qa-tester"],
    // workflow-author: a pull request that changes a workflow or an action
    // merges only from the branch of a role that owns it (#1897).
    guards: [
      "checks-green",
      "approved-by:lead-dev",
      "approved-by:perf-sec-qa",
      "workflow-author:cicd-engineer",
    ],
  },

  /* ---- pipeline and delivery. ------------------------------------------ */
  { argv: ["run", "rerun"], roles: ["cicd-engineer"] },
  { argv: ["run", "cancel"], roles: ["cicd-engineer"] },
  { argv: ["workflow", "run"], roles: ["cicd-engineer"] },
  { argv: ["workflow", "enable"], roles: ["cicd-engineer"] },
  { argv: ["workflow", "disable"], roles: ["cicd-engineer"] },
  // Publishing a release is a production deploy: pages.yml puts it on the
  // site root. Only from a QA-signed-off release branch (#2707); see
  // parseReleaseCreate, and hubd for the sign-off and the target it pins.
  { argv: ["release", "create"], roles: ["release-manager"] },
  { argv: ["release", "edit"], roles: ["release-manager"] },
  { argv: ["release", "delete"], roles: [] },
];

/**
 * Flags that retarget a command at another repository, or the board at
 * another owner. hubd pins both itself, so these are refused rather than
 * merged with — a conflicting `--repo` would otherwise either be silently
 * ignored or let an agent operate somewhere nobody is watching.
 */
const RETARGET_FLAGS = { long: ["--repo", "--owner"], short: "R" };

/**
 * @param {string} word
 * @returns {boolean} whether it retargets the repository, in any spelling
 */
function isRepoFlag(word) {
  if (word.startsWith("--")) {
    return RETARGET_FLAGS.long.some((flag) => word === flag || word.startsWith(`${flag}=`));
  }
  return shortFlag(word, (letter) => RETARGET_FLAGS.short.includes(letter)) !== null;
}

/**
 * Flags with which gh reads a file. gh runs on the host, outside every jail,
 * so a path here is a path on the host: `--body-file ~/.ssh/id_ed25519`
 * would post a private key as a public comment (#26). `hub` reads
 * `--body-file` inside the sandbox and sends `--body` instead, so agents
 * keep the convenience; anything that still names a file is refused.
 *
 * Keyed by `<group> <subcommand>`; long flags match exactly or with `=`,
 * short ones are letters, found anywhere in a cluster as gh would find them
 * (`-eF/etc/passwd` is `-e -F /etc/passwd`).
 *
 * @type {Record<string, { long: string[], short: string } | undefined>}
 */
const FILE_FLAGS = {
  "issue create": { long: ["--body-file", "--recover"], short: "F" },
  "issue comment": { long: ["--body-file"], short: "F" },
  "issue edit": { long: ["--body-file"], short: "F" },
  "pr create": { long: ["--body-file", "--template", "--recover"], short: "FT" },
  "pr comment": { long: ["--body-file"], short: "F" },
  "pr edit": { long: ["--body-file"], short: "F" },
  "pr merge": { long: ["--body-file"], short: "F" },
  "release create": { long: ["--notes-file"], short: "F" },
  "release edit": { long: ["--notes-file"], short: "F" },
  api: { long: ["--input"], short: "" },
};

/**
 * The flags of `release create` that take a value, so that the value is not
 * mistaken for an asset. Missing one here refuses a release; it can never
 * let an asset through.
 */
const RELEASE_VALUE_FLAGS = {
  long: [
    "--title",
    "--notes",
    "--notes-file",
    "--target",
    "--discussion-category",
    "--notes-start-tag",
  ],
  short: "tnF",
};

/**
 * @param {string[]} argv
 * @returns {string | null} why the command would read a host file, if it would
 */
function readsHostFile(argv) {
  const key = argv[0] === "api" ? "api" : `${argv[0] ?? ""} ${argv[1] ?? ""}`;
  const flags = FILE_FLAGS[key];
  if (flags !== undefined) {
    for (const word of argv) {
      const long = flags.long.find((flag) => word === flag || word.startsWith(`${flag}=`));
      const short = word.startsWith("--")
        ? null
        : shortFlag(word, (letter) => flags.short.includes(letter));
      if (long !== undefined || short !== null) {
        const flag = long ?? `-${short?.letter ?? ""}`;
        return `${flag} reads a file on the host, outside your sandbox. Use --body (hub turns --body-file into it for you).`;
      }
    }
  }
  if (key === "api" || key === "workflow run") {
    // `-F key=@file` and `--field key=@file` read the file as the value, on
    // both commands that take typed fields.
    for (let i = 0; i < argv.length; i += 1) {
      const word = argv[i] ?? "";
      const short = word.startsWith("--") ? null : shortFlag(word, (letter) => letter === "F");
      const value =
        word === "--field"
          ? argv[i + 1]
          : word.startsWith("--field=")
            ? word.slice("--field=".length)
            : short !== null
              ? (short.glued ?? argv[i + 1])
              : undefined;
      if (value?.includes("=@") === true) {
        return "a field value of @file reads a file on the host, outside your sandbox";
      }
    }
  }
  if (key === "release create" && releasePositionals(argv.slice(2)) > 1) {
    // Positionals after the tag are asset files to upload, from the host.
    return "release assets are files on the host; upload them from CI instead";
  }
  return null;
}

/**
 * @param {string[]} words the words after `release create`
 * @returns {number} how many of them gh reads as positionals: the tag, then assets
 */
function releasePositionals(words) {
  let count = 0;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (word.startsWith("--")) {
      if (!word.includes("=") && RELEASE_VALUE_FLAGS.long.includes(word)) {
        i += 1;
      }
    } else if (/^-./.test(word)) {
      const short = shortFlag(word, (letter) => RELEASE_VALUE_FLAGS.short.includes(letter));
      if (short !== null && short.glued === null) {
        i += 1;
      }
    } else {
      count += 1;
    }
  }
  return count;
}

/**
 * The words of a `pr merge` request, or why they are not acceptable.
 *
 * The merge guard and gh must agree on which pull request is being merged,
 * so the target is exactly one positional, a number: no URL, no branch,
 * nothing a second parser could read differently (#26). And only the flags
 * a squash merge needs are allowed: `--auto` would merge later, after the
 * guards stopped looking; `--admin` would bypass the ruleset.
 *
 * @param {string[]} argv `["pr", "merge", ...]`
 * @returns {{ pr: number, flags: string[] } | { error: string }}
 */
export function parseMerge(argv) {
  const words = argv.slice(2);
  /** @type {string[]} */
  const positional = [];
  /** @type {string[]} */
  const flags = [];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (!word.startsWith("-")) {
      positional.push(word);
      continue;
    }
    const name = word.includes("=") ? word.slice(0, word.indexOf("=")) : word;
    if (name === "--squash" || name === "-s") {
      if (word !== name) {
        return { error: `${word}: --squash takes no value` };
      }
      flags.push("--squash");
      continue;
    }
    if (["--subject", "-t", "--body", "-b"].includes(name)) {
      const value = word === name ? words[(i += 1)] : word.slice(name.length + 1);
      if (value === undefined) {
        return { error: `${name} needs a value` };
      }
      flags.push(name.startsWith("--") ? name : name === "-t" ? "--subject" : "--body", value);
      continue;
    }
    return {
      error: `${word} is not allowed on a merge; only --squash, --subject and --body are`,
    };
  }
  if (positional.length !== 1 || !/^[0-9]+$/.test(positional[0] ?? "")) {
    return { error: "a merge names exactly one pull request, by number" };
  }
  return { pr: Number(positional[0]), flags };
}

/**
 * A release's version, pre-1.0 only (#2707): `0.N.0`, N from 1, no leading
 * zero. Bug fixes wait for the next release, so there is no patch number,
 * and 1.0 is the operator's call (ADR-0016).
 */
export const RELEASE_VERSION = /^0\.[1-9][0-9]*\.0$/;

/** The roles that push release branches, and only those (#2707). */
export const RELEASE_PUSHERS = Object.freeze(["release-manager"]);

/**
 * @param {string} branch
 * @returns {string | null} the version of `release/<version>`, or null for any other name
 */
export function releaseVersion(branch) {
  const version = branch.startsWith("release/") ? branch.slice("release/".length) : "";
  return RELEASE_VERSION.test(version) ? version : null;
}

/**
 * The words of a `release create` request, or why they are not acceptable
 * (#2707). Publishing deploys the site, so only what a release from a
 * signed-off branch needs: the tag `v<version>`, one `--target
 * release/<version>` of the same version, `--generate-notes` and
 * `--title`. hubd swaps the target for the signed-off commit. Each flag at
 * most once and never in its `=` form, so hub and gh cannot read two
 * different targets; nothing that names a file, an asset or a draft.
 *
 * @param {string[]} argv `["release", "create", ...]`
 * @returns {{ tag: string, branch: string, title: string | null, notes: boolean } | { error: string }}
 */
export function parseReleaseCreate(argv) {
  const words = argv.slice(2);
  /** @type {string[]} */
  const positional = [];
  /** @type {Map<string, string>} */
  const seen = new Map();
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (!word.startsWith("-")) {
      positional.push(word);
      continue;
    }
    if (word !== "--target" && word !== "--title" && word !== "--generate-notes") {
      return {
        error: `${word} is not allowed on a release; only the tag, --target, --title and --generate-notes are, unclustered and without "="`,
      };
    }
    if (seen.has(word)) {
      return { error: `${word} is given twice` };
    }
    if (word === "--generate-notes") {
      seen.set(word, "");
      continue;
    }
    const value = words[(i += 1)];
    if (value === undefined) {
      return { error: `${word} needs a value` };
    }
    seen.set(word, value);
  }
  const [tag = ""] = positional;
  const version = tag.startsWith("v") ? tag.slice(1) : "";
  if (positional.length !== 1 || !RELEASE_VERSION.test(version)) {
    return { error: "a release names exactly one tag, v0.N.0" };
  }
  const branch = `release/${version}`;
  if (seen.get("--target") !== branch) {
    return { error: `release ${tag} is published from --target ${branch}, and from nothing else` };
  }
  return { tag, branch, title: seen.get("--title") ?? null, notes: seen.has("--generate-notes") };
}

/**
 * Whether a `release edit` changes only words (#2707): the tag, then
 * `--title` and `--notes` with their text. Retargeting, re-tagging,
 * drafting, a prerelease toggle or a notes file would publish something the
 * QA sign-off never saw.
 *
 * @param {string[]} argv `["release", "edit", ...]`
 * @returns {string | null} why not, if not
 */
export function refuseReleaseEdit(argv) {
  const words = argv.slice(2);
  let tags = 0;
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (!word.startsWith("-")) {
      tags += 1;
    } else if (word === "--title" || word === "--notes") {
      i += 1;
      if (words[i] === undefined) {
        return `${word} needs a value`;
      }
    } else {
      return `${word} is not allowed on a release edit; only --title and --notes are, without "="`;
    }
  }
  return tags === 1 ? null : "a release edit names exactly one tag";
}

/** The roles that edit any issue; the others edit a release's tracking issue only. */
export const ISSUE_EDITORS = ["manager", "architect"];

/**
 * Whether an `issue edit` is the one the release cycle needs (#2707): the
 * release manager keeping its tracking issue, QA adding a fix to it. Only
 * `issue edit <n> --body <text>`: a project, label or title flag would move
 * the board or rename a spec. hubd checks that `<n>` is a tracking issue.
 *
 * @param {string[]} argv `["issue", "edit", ...]`
 * @returns {string | null} why not, if not
 */
export function refuseTrackingEdit(argv) {
  const [, , issue = "", flag, body] = argv;
  return argv.length === 5 && /^[1-9][0-9]*$/.test(issue) && flag === "--body" && body !== undefined
    ? null
    : "you edit a release's tracking issue only, and only its body: issue edit <n> --body <text>";
}

/**
 * Whether a `pr create` or `pr edit` points a pull request at a base other
 * than main (#2747). hubd's merge guard reads the base before qa-tester's
 * merge runs, so a retarget in between would land an approved pull request
 * on a release branch. Read as gh reads flags, failing closed: every base
 * named must be exactly `main`, `-B` only on its own, and a word that is
 * another flag's value but looks like a base flag is refused, not parsed.
 *
 * @param {string[]} argv `["pr", "create" | "edit", ...]`
 * @returns {string | null} why not, if not
 */
export function refuseBase(argv) {
  const words = argv.slice(2);
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i] ?? "";
    if (word === "--") {
      break;
    }
    /** @type {string | undefined} */
    let value;
    if (word === "--base" || word === "-B") {
      i += 1;
      value = words[i];
    } else if (word.startsWith("--base=")) {
      value = word.slice("--base=".length);
    } else if (word.startsWith("--")) {
      continue;
    } else {
      const short = shortFlag(word, (letter) => letter === "B");
      if (short === null) {
        continue;
      }
      // A cluster (`-dB x`) is refused rather than parsed.
      value = short.at === 1 ? (short.glued ?? undefined) : undefined;
    }
    if (value !== "main") {
      return "pull requests target main only; release branches take cherry-picks, not PRs (#2707)";
    }
  }
  return null;
}

/**
 * Whether a `pr close` would also delete the branch. A branch is a
 * developer's work, and closing a pull request is not a decision to throw
 * it away. Read as gh reads flags: `--delete-branch` in any spelling, and
 * `d` anywhere in a short cluster (`-cd`), erring on the side of refusing.
 *
 * @param {string[]} argv `["pr", "close", ...]`
 * @returns {boolean}
 */
function deletesBranch(argv) {
  return argv
    .slice(2)
    .some((word) =>
      word.startsWith("--")
        ? word === "--delete-branch" || word.startsWith("--delete-branch=")
        : shortFlag(word, (letter) => letter === "d") !== null,
    );
}

/**
 * Whether a command waits on GitHub until something finishes (#496). hubd
 * serves one request at a time, so a watch holds up every other employee.
 * `--watch` in any spelling, or `run watch` itself.
 *
 * @param {string[]} argv
 * @returns {boolean}
 */
function watches(argv) {
  const command = argv.slice(0, 2).join(" ");
  if (command === "run watch") {
    return true;
  }
  return (
    command === "pr checks" &&
    argv.slice(2).some((word) => word === "--watch" || word.startsWith("--watch="))
  );
}

/**
 * Who to ask instead, for a refusal: a refused agent should not have to
 * guess whose job the thing it tried is.
 *
 * @param {string[]} roles
 * @returns {string}
 */
function whoMay(roles) {
  return roles.length === 0 ? "no role may" : `ask the ${roles.join(" or the ")}`;
}

/**
 * The words of a review verdict: `<verb> <pr> --sha <commit> [--as <seat>]
 * [note...]`.
 *
 * `--sha` is the commit the reviewer read. hubd records it and refuses the
 * verdict unless it is still the pull request's head, so a commit pushed
 * between reading and approving is never approved unseen (#26, item 6).
 *
 * @param {string[]} argv
 * @returns {{ verb: string, pr: string, sha: string | null, seat: string | null, note: string[] }}
 */
export function parseReview(argv) {
  const [verb = "", pr = "", ...rest] = argv;
  /** @type {string | null} */
  let sha = null;
  /** @type {string | null} */
  let seat = null;
  /** @type {string[]} */
  const note = [];
  for (let i = 0; i < rest.length; i += 1) {
    const word = rest[i] ?? "";
    if (word === "--sha" || word === "--as") {
      const value = rest[(i += 1)] ?? null;
      if (word === "--sha") {
        sha = value;
      } else {
        seat = value;
      }
    } else if (word.startsWith("--sha=")) {
      sha = word.slice("--sha=".length);
    } else if (word.startsWith("--as=")) {
      seat = word.slice("--as=".length);
    } else {
      note.push(word);
    }
  }
  return { verb, pr, sha, seat, note };
}

/**
 * @param {string[]} argv
 * @param {string[]} prefix
 * @returns {boolean}
 */
function matchesPrefix(argv, prefix) {
  return prefix.every((word, index) => argv[index] === word);
}

/**
 * @param {string} role
 * @param {string[] | "*"} roles
 * @returns {boolean}
 */
function permits(roles, role) {
  return roles === "*" || roles.includes(role);
}

/**
 * Roles one role is temporarily covering for.
 *
 * A company short of bots can have one agent wear several hats. This is a
 * real loss and worth naming: the three approval gates exist so that the role
 * holding the merge button cannot manufacture the approvals that unlock it,
 * and an agent covering both reviewer seats and the merge seat is
 * self-certifying. It is the operator's call to make, not ours to refuse, but
 * it must be visible rather than quietly folded into the policy.
 *
 * Two things keep it honest. The delegation is data, not a change to the
 * table below — so the base policy stays the thing we test. And it is
 * written down in `company.json`, where the operator gives it and takes it
 * back; nothing grants or revokes a hat on its own.
 *
 * Sign-off under a borrowed hat has to be explicit — `hub approve 22 --sha
 * <commit> --as perf-sec-qa` — so the ledger still records two distinct
 * reviews and the agent has to actually do both passes rather than one
 * glance counting twice.
 *
 * A push is the one thing that is not only the role's (#62): it goes under
 * the pusher's own employee prefix, `bot/qa-tester@2/`, whichever hat allows
 * it, so two employees of one role never share a branch. `employee` is that
 * id, and a push without one is refused.
 *
 * @param {string} role
 * @param {{ kind: string, argv: string[] }} request
 * @param {{ acting?: string[], employee?: string }} [options]
 * @returns {{ allow: boolean, reason?: string, guards?: string[], as?: string }}
 */
export function authorize(role, request, options = {}) {
  const acting = options.acting ?? [];
  const { employee } = options;
  const direct = authorizeAs(role, request, acting, employee);
  // Hiring and firing is the manager's own; no hat lends it (#380), nor the
  // load it is decided on (#747), nor the company's runners (#1890) or
  // their logs (#2729). Nor
  // does a hat lend a schedule (#678), nor a notepad (#3129): a note goes
  // to the caller's real role.
  // Nor a release (#2707): the branch, the sign-off and the tag are three
  // roles' own, so that no one of them publishes alone.
  if (
    direct.allow ||
    request.kind === "staff" ||
    request.kind === "load" ||
    request.kind === "runners" ||
    request.kind === "runner-logs" ||
    request.kind === "schedule" ||
    request.kind === "note" ||
    request.kind === "release-ok" ||
    (request.kind === "push" && request.argv[0]?.startsWith("release/") === true) ||
    (request.kind === "gh" && request.argv[0] === "release")
  ) {
    return direct;
  }

  for (const hat of acting) {
    const borrowed = authorizeAs(hat, request, acting, employee);
    if (borrowed.allow) {
      return { ...borrowed, as: hat };
    }
  }
  return direct;
}

/**
 * @param {string} role
 * @param {{ kind: string, argv: string[] }} request
 * @param {string[]} acting the hats the requesting role holds
 * @param {string | undefined} employee who is asking: a push's prefix
 * @returns {{ allow: boolean, reason?: string, guards?: string[] }}
 */
function authorizeAs(role, request, acting, employee) {
  if (!ROLES.includes(role)) {
    return { allow: false, reason: `unknown role "${role}"` };
  }
  const argv = Array.isArray(request.argv) ? request.argv : [];

  if (request.kind === "push") {
    return authorizePush(role, argv, employee);
  }
  if (request.kind === "review") {
    return authorizeReview(role, argv, acting);
  }
  if (request.kind === "reboot") {
    return authorizeReboot(role, argv);
  }
  if (request.kind === "release-ok") {
    return authorizeReleaseOk(role, argv);
  }
  if (request.kind === "staff") {
    return authorizeStaff(role, argv);
  }
  if (request.kind === "load") {
    return authorizeLoad(role, argv);
  }
  if (request.kind === "runners") {
    return authorizeRunners(role, argv);
  }
  if (request.kind === "runner-logs") {
    return authorizeRunnerLogs(role, argv);
  }
  if (request.kind === "schedule") {
    return SCHEDULERS.includes(role)
      ? { allow: true }
      : {
          allow: false,
          reason: "schedule: only manager, architect, lead-dev and release-manager keep schedules",
        };
  }
  if (request.kind === "note") {
    // Every role keeps a notepad (#3129); only the manager reads another
    // role's. hubd checks the words, and that --role only lists and reads.
    return argv.includes("--role") && role !== "manager"
      ? { allow: false, reason: "note: only the manager reads another role's notes (--role)" }
      : { allow: true };
  }
  if (request.kind === "board") {
    return authorizeBoard(argv);
  }
  if (request.kind === "heavy") {
    // Every role runs heavy local jobs, one at a time company-wide (#3362).
    // hubd checks the words and that each employee touches only its own lease.
    return { allow: true };
  }
  if (request.kind === "watch") {
    // Every role may ask to be told when CI on a pull request ends (#736).
    // hubd checks the words, the pull request's visibility, and that each
    // employee lists and removes only its own watches.
    return { allow: true };
  }
  if (request.kind === "wiki") {
    // Every role researches GW1 on the wiki (#1380). hubd checks the words
    // and fetches only from the wiki and Wayback; it holds no credential
    // there to misuse.
    return { allow: true };
  }
  if (request.kind === "branch") {
    // `hub branch prune [--dry-run]` (#3533): anyone may ask what would go,
    // only the manager makes hubd sweep now. `hub branch delete [--dry-run]
    // <branch>...` (#4507): only the cicd-engineer asks the operator to
    // confirm deleting these. hubd alone deletes, and only after the operator.
    const [verb, ...rest] = argv;
    const usage = "usage: hub branch prune [--dry-run] | hub branch delete [--dry-run] <branch>...";
    if (verb === "prune") {
      if (rest.length > 1 || (rest[0] !== undefined && rest[0] !== "--dry-run")) {
        return { allow: false, reason: usage };
      }
      return rest[0] === "--dry-run" || role === "manager"
        ? { allow: true }
        : {
            allow: false,
            reason: "only the manager prunes branches; --dry-run shows what would go",
          };
    }
    if (verb === "delete") {
      const names = rest.filter((word) => word !== "--dry-run");
      if (
        names.length === 0 ||
        rest.filter((word) => word === "--dry-run").length > 1 ||
        names.some((name) => !/^[A-Za-z0-9._/@-]+$/.test(name) || name.startsWith("-"))
      ) {
        return { allow: false, reason: usage };
      }
      return role === "cicd-engineer"
        ? { allow: true }
        : { allow: false, reason: "only the cicd-engineer proposes branch deletions" };
    }
    return { allow: false, reason: usage };
  }
  if (request.kind === "rank") {
    // The Backlog's order is the manager's to keep (#351). hubd checks the
    // words and the cards; roles never get GraphQL of their own.
    return role === "manager"
      ? { allow: true }
      : { allow: false, reason: "only the manager ranks the board" };
  }
  if (request.kind === "alerts") {
    // A read for the company's own roles, a developer included, so it can
    // see what CodeQL says about its pull request (#184). Deny by default:
    // see ALERT_READERS. hubd parses the words and checks a named PR is
    // visible.
    return mayReadAlerts(role)
      ? { allow: true }
      : { allow: false, reason: `${role} may not read code-scanning alerts` };
  }
  if (request.kind !== "gh") {
    return { allow: false, reason: `unknown request kind "${request.kind}"` };
  }
  if (argv.length === 0) {
    return { allow: false, reason: "empty command" };
  }

  for (const word of argv) {
    if (isRepoFlag(word)) {
      return {
        allow: false,
        reason: `${word} is not yours to set; hub always targets the company repository`,
      };
    }
    // After `--`, gh stops reading flags, so a word hub checked as a value
    // could be read by gh as something else.
    if (word === "--") {
      return { allow: false, reason: '"--" is not allowed; hub reads every word as gh would' };
    }
  }
  const fileRead = readsHostFile(argv);
  if (fileRead !== null) {
    return { allow: false, reason: fileRead };
  }

  if (argv[0] === "api") {
    return authorizeApi(role, argv);
  }

  // Longest matching prefix wins, so a specific rule always beats a general
  // one regardless of the order they are written in above.
  /** @type {{ argv: string[], roles: string[] | "*", guards?: string[] } | null} */
  let best = null;
  for (const rule of RULES) {
    if (matchesPrefix(argv, rule.argv) && (best === null || rule.argv.length > best.argv.length)) {
      best = rule;
    }
  }

  if (best === null) {
    return {
      allow: false,
      reason: `"gh ${argv.slice(0, 2).join(" ")}" is not on any role's allowlist`,
    };
  }
  if (best.roles !== "*" && !permits(best.roles, role)) {
    return {
      allow: false,
      reason: `role "${role}" may not run "gh ${best.argv.join(" ")}"; ${whoMay(best.roles)}`,
    };
  }
  if (watches(argv)) {
    return {
      allow: false,
      reason:
        "watching blocks the hub for everyone: poll `gh pr checks <n>` or `gh run view <id>` between turns instead",
    };
  }
  if (best.argv.join(" ") === "pr close" && deletesBranch(argv)) {
    return {
      allow: false,
      reason: "--delete-branch is not allowed: close the pull request and leave its branch",
    };
  }
  if (best.argv.join(" ") === "pr merge") {
    const merge = parseMerge(argv);
    if ("error" in merge) {
      return { allow: false, reason: merge.error };
    }
  }
  if (best.argv.join(" ") === "release create") {
    const release = parseReleaseCreate(argv);
    if ("error" in release) {
      return { allow: false, reason: release.error };
    }
  }
  if (best.argv.join(" ") === "issue edit" && !permits(ISSUE_EDITORS, role)) {
    const refused = refuseTrackingEdit(argv);
    if (refused !== null) {
      return { allow: false, reason: refused };
    }
  }
  if (best.argv.join(" ") === "release edit") {
    const refused = refuseReleaseEdit(argv);
    if (refused !== null) {
      return { allow: false, reason: refused };
    }
  }
  if (best.argv.join(" ") === "pr create" || best.argv.join(" ") === "pr edit") {
    const refused = refuseBase(argv);
    if (refused !== null) {
      return { allow: false, reason: refused };
    }
  }
  // A role scoped to one kind of file opens pull requests for its own
  // branches only, which are the only ones its guard has checked.
  if (best.argv.join(" ") === "pr create" && PUSH_SCOPES[role] !== undefined) {
    // Exactly one: gh takes the last of several, so checking any one of
    // them would let a second --head name a branch nobody checked.
    const heads = headsOf(argv.slice(best.argv.length));
    if (heads?.length !== 1 || heads[0]?.startsWith(`bot/${role}/`) !== true) {
      const flags = [...SCOPED_CREATE_FLAGS.keys()].join(", ");
      return {
        allow: false,
        reason: `role "${role}" opens pull requests only with one --head bot/${role}/<branch>, and only these flags, unclustered: ${flags}`,
      };
    }
  }
  return best.guards === undefined ? { allow: true } : { allow: true, guards: best.guards };
}

/**
 * The `gh pr create` flags a scoped role may pass, by long name: their
 * shorthand, and whether they take a value.
 */
const SCOPED_CREATE_FLAGS = new Map([
  ["--head", { short: "H", value: true }],
  ["--title", { short: "t", value: true }],
  ["--body", { short: "b", value: true }],
  ["--base", { short: "B", value: true }],
  ["--label", { short: "l", value: true }],
  ["--draft", { short: "d", value: false }],
]);

/**
 * Every branch a scoped role's `gh pr create` names with --head / -H, read
 * the way gh's flag parser reads them, or null for anything this cannot
 * read exactly that way. Scanning for --head is not enough: gh takes the
 * last of several, a flag's value is consumed whatever it looks like (so
 * `--title --head=x` names no head), and `-dH x` is a head in a cluster.
 * So every word must be a known flag or its value, and clusters of
 * shorthands are refused rather than parsed.
 *
 * @param {string[]} argv the words after `pr create`
 * @returns {string[] | null}
 */
function headsOf(argv) {
  /** @type {string[]} */
  const heads = [];
  for (let i = 0; i < argv.length; i += 1) {
    const word = argv[i] ?? "";
    /** @type {string | undefined} */
    let name;
    /** @type {string | undefined} */
    let inline;
    if (word.startsWith("--")) {
      const eq = word.indexOf("=");
      name = eq === -1 ? word : word.slice(0, eq);
      inline = eq === -1 ? undefined : word.slice(eq + 1);
    } else if (word.startsWith("-") && word.length >= 2) {
      const letter = word.slice(1, 2);
      name = [...SCOPED_CREATE_FLAGS].find(([, flag]) => flag.short === letter)?.[0];
      // gh reads `-Hx` and `-H=x` alike.
      inline = word.length > 2 ? word.slice(2).replace(/^=/, "") : undefined;
    }
    const flag = name === undefined ? undefined : SCOPED_CREATE_FLAGS.get(name);
    if (flag === undefined) {
      return null;
    }
    /** @type {string | undefined} */
    let value;
    if (flag.value) {
      value = inline ?? argv[i + 1];
      if (inline === undefined) {
        i += 1;
      }
      if (value === undefined) {
        return null;
      }
    } else if (inline !== undefined) {
      return null;
    }
    if (name === "--head" && value !== undefined) {
      heads.push(value);
    }
  }
  return heads;
}

/**
 * @param {string} role
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeApi(role, argv) {
  const allowed = API_ALLOWLIST[role];
  if (allowed === undefined) {
    return { allow: false, reason: `role "${role}" may not use "gh api"` };
  }
  const path = argv[1];
  if (path === undefined) {
    return { allow: false, reason: "gh api with no path" };
  }
  // A prefix check means nothing if the path can climb back out of it.
  if (/\.\.|%2e/i.test(path)) {
    return { allow: false, reason: `"gh api ${path}": no ".." in an API path` };
  }
  if (!allowed.some((prefix) => path.startsWith(prefix))) {
    return {
      allow: false,
      reason: `"gh api ${path}" is outside the paths role "${role}" may touch`,
    };
  }
  return { allow: true };
}

/**
 * Sign-off, recorded in hub's ledger rather than GitHub's review system,
 * because one shared identity cannot cast two distinguishable reviews.
 *
 * Only the two reviewers may record a verdict, and `qa-tester` — the role
 * that merges — deliberately cannot, so that the role holding the merge
 * button cannot also manufacture the approvals that unlock it.
 *
 * A verdict may be cast for a seat other than the role's own only when that
 * seat is a reviewer's and the role is covering for it (`acting`), so a
 * self-review stays visible in the ledger as "lead-dev acting as
 * perf-sec-qa" and can never be cast for a seat nobody handed over (#26).
 *
 * @param {string} role
 * @param {string[]} argv see `parseReview`
 * @param {string[]} acting
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeReview(role, argv, acting) {
  if (!REVIEWERS.includes(role)) {
    return { allow: false, reason: `role "${role}" does not record review verdicts` };
  }
  const { verb, pr, sha, seat } = parseReview(argv);
  if (verb !== "approve" && verb !== "request-changes") {
    return { allow: false, reason: `unknown review verdict "${verb}"` };
  }
  if (!/^[0-9]+$/.test(pr)) {
    return { allow: false, reason: "a review needs a pull request number" };
  }
  if (sha === null || !/^[0-9a-f]{7,40}$/.test(sha)) {
    return {
      allow: false,
      reason:
        "a verdict names the commit you reviewed: --sha <sha> " +
        "(hub pr view <pr> --json headRefOid when you start reading)",
    };
  }
  if (seat !== null && seat !== role && !(acting.includes(seat) && REVIEWERS.includes(seat))) {
    return { allow: false, reason: `you do not hold the "${seat}" seat` };
  }
  return { allow: true };
}

/**
 * A company reboot (#21): `["request", reason]` and `["abort"]` are the
 * manager's, who decides when the company is quiet enough to stop; the
 * operator acts on the host directly and needs no permission from here.
 * `["ready"]` is everyone's: it is how an agent says its work is saved.
 * Whether a reboot is warranted right now is hubd's to decide: that needs
 * the network.
 *
 * @param {string} role
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeReboot(role, argv) {
  const [verb, reason, ...rest] = argv;
  if (verb === "ready" && reason === undefined) {
    return { allow: true };
  }
  if (verb !== "request" && verb !== "abort" && verb !== "workday") {
    return {
      allow: false,
      reason:
        'usage: company reboot "<reason>" | company reboot --abort | company reboot --workday | company ready',
    };
  }
  if (role !== "manager") {
    return { allow: false, reason: "only the manager reboots the company" };
  }
  if ((verb === "abort" || verb === "workday") && reason === undefined) {
    return { allow: true };
  }
  if (verb === "request" && reason !== undefined && reason.trim() !== "" && rest.length === 0) {
    return { allow: true };
  }
  return { allow: false, reason: 'usage: company reboot "<reason>" | company reboot --abort' };
}

/**
 * `company hire <role> "<reason>"` and `company fire <employee> "<reason>"`
 * (#380): the manager's, who scales the company to the work. Whether this
 * hire or fire may happen now is hubd's to decide, against `staff.json`.
 *
 * @param {string} role
 * @param {string[]} argv `["hire", role, reason]` or `["fire", employee, reason]`
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeStaff(role, argv) {
  const [verb, who, reason, ...rest] = argv;
  if (
    (verb !== "hire" && verb !== "fire") ||
    who === undefined ||
    who === "" ||
    reason === undefined ||
    reason.trim() === "" ||
    rest.length > 0
  ) {
    return {
      allow: false,
      reason: 'usage: company hire <role> "<reason>" | company fire <employee> "<reason>"',
    };
  }
  if (role !== "manager") {
    return { allow: false, reason: "only the manager hires and fires" };
  }
  return { allow: true };
}

/**
 * `company load` (#747): what the manager's staffing review is decided
 * on, the dashboard's numbers as text. The manager's, as hiring is, and
 * the business-analyst's, which advises on it (#893); it takes no words.
 *
 * @param {string} role
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeLoad(role, argv) {
  if (argv.length > 0) {
    return { allow: false, reason: "usage: company load" };
  }
  return role === "manager" || role === "business-analyst"
    ? { allow: true }
    : { allow: false, reason: "only the manager and the business-analyst read the company's load" };
}

/**
 * `company runners [<n>]` (#1890): how many company CI runners run, and
 * how many should. Setting `n` is the manager's alone, next to hiring; the
 * business-analyst may read it, as it reads the load, and the
 * cicd-engineer, who checks the runners' health (#2729). Whether `n` is
 * within the operator's max is hubd's to decide.
 *
 * @param {string} role
 * @param {string[]} argv `[]` to read, `[n]` to set
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeRunners(role, argv) {
  const [n, ...rest] = argv;
  if (rest.length > 0 || (n !== undefined && !/^\d{1,4}$/.test(n))) {
    return { allow: false, reason: "usage: company runners [<n>]" };
  }
  if (n !== undefined) {
    return role === "manager"
      ? { allow: true }
      : { allow: false, reason: "only the manager scales the company's runners" };
  }
  return RUNNER_READERS.includes(role)
    ? { allow: true }
    : {
        allow: false,
        reason:
          "only the manager, the business-analyst and the cicd-engineer read the company's runners",
      };
}

/** Who may read the company's runners and their logs (#2729). */
const RUNNER_READERS = ["manager", "business-analyst", "cicd-engineer"];

/**
 * `company runners logs [<runner>] [--lines <n>]`, as words: the runner
 * by its name alone, never a path, and 1 to 400 lines.
 *
 * @param {string[]} argv
 * @returns {{ runner: string | null, lines: number } | { error: string }}
 */
export function parseRunnerLogsArgv(argv) {
  const usage = { error: "usage: company runners logs [<runner>] [--lines <n>]" };
  /** @type {string | null} */
  let runner = null;
  let lines = 80;
  for (let i = 0; i < argv.length; i += 1) {
    const word = argv[i] ?? "";
    if (word === "--lines") {
      const n = argv[i + 1] ?? "";
      if (!/^\d{1,3}$/.test(n) || Number(n) < 1 || Number(n) > 400) {
        return { error: "company runners logs: --lines is 1 to 400" };
      }
      lines = Number(n);
      i += 1;
    } else if (runner === null && /^[a-z0-9-]{1,64}$/.test(word) && !word.startsWith("-")) {
      runner = word;
    } else {
      return usage;
    }
  }
  return { runner, lines };
}

/**
 * `company runners logs` (#2729): the supervisor's log and the runners',
 * read-only, for those who read the runners.
 *
 * @param {string} role
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeRunnerLogs(role, argv) {
  const parsed = parseRunnerLogsArgv(argv);
  if ("error" in parsed) {
    return { allow: false, reason: parsed.error };
  }
  return RUNNER_READERS.includes(role)
    ? { allow: true }
    : {
        allow: false,
        reason:
          "only the manager, the business-analyst and the cicd-engineer read the runners' logs",
      };
}

/**
 * A read of hubd's copy of the board: `ls`, `show` or `changes`. Everyone
 * may, as everyone may list the project; it changes nothing. Moving a card
 * stays a `gh project item-edit`, under its own rule.
 *
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeBoard(argv) {
  return ["ls", "show", "changes"].includes(argv[0] ?? "")
    ? { allow: true }
    : { allow: false, reason: "usage: board ls [column] | board show <issue> | board changes" };
}

/**
 * A push is the one operation that can rewrite shared history, so it is
 * checked by shape rather than by allowlist.
 *
 * @param {string} role the hat the push is allowed under
 * @param {string[]} argv `[branch, ...flags]`
 * @param {string | undefined} employee the pusher, whose prefix the branch must have
 * @returns {{ allow: boolean, reason?: string, guards?: string[] }}
 */
function authorizePush(role, argv, employee) {
  if (RELEASE_PUSHERS.includes(role)) {
    return authorizeReleasePush(argv);
  }
  const scope = PUSH_SCOPES[role];
  if (!IMPLEMENTERS.includes(role) && scope === undefined) {
    return { allow: false, reason: `role "${role}" does not push branches` };
  }

  const [branch, ...flags] = argv;
  if (branch === undefined || branch === "") {
    return { allow: false, reason: "push with no branch" };
  }

  // Refused for every role, including qa-tester. Merging happens through
  // `gh pr merge`, which is GitHub's own squash/fast-forward path and leaves
  // a reviewable record; a local push to main leaves none.
  if (branch === "main" || branch === "HEAD" || branch.startsWith("refs/heads/main")) {
    return { allow: false, reason: "nobody pushes to main; merge through a pull request" };
  }

  if (employee === undefined) {
    return { allow: false, reason: "a push needs the pusher's employee id" };
  }
  const mine = `bot/${employee}/`;
  if (!branch.startsWith(mine)) {
    return { allow: false, reason: `${employee} may only push branches under ${mine}` };
  }

  // A colon in a refspec means "push this local ref to that remote ref",
  // which would let any of the above be sidestepped entirely.
  if (branch.includes(":")) {
    return { allow: false, reason: "explicit refspecs are not allowed; push a branch name" };
  }

  for (const flag of flags) {
    if (/^(-f|--force|--force-with-lease|--mirror|--prune|--delete|-d)$/.test(flag)) {
      return { allow: false, reason: `${flag} is never allowed` };
    }
  }
  const guards = scope === undefined ? [] : [`paths-within:${scope}`];
  const restricted = Object.keys(RESTRICTED_PATHS).filter(
    (prefix) => RESTRICTED_PATHS[prefix]?.includes(role) !== true,
  );
  if (restricted.length > 0) {
    guards.push(`paths-outside:${restricted.join(",")}`);
  }
  return guards.length === 0 ? { allow: true } : { allow: true, guards };
}

/**
 * A release manager's push (#2707): one branch named `release/0.N.0`,
 * nothing else, no flag. The name is matched whole, so a `+`, a `:`
 * refspec, a `refs/tags/` destination or `main` never matches. What the
 * branch may contain (a commit on main, then cherry-picks of main's commits
 * only, fast-forward) is hubd's to check, against the remote: the
 * `release-branch` guard.
 *
 * @param {string[]} argv `[branch, ...flags]`
 * @returns {{ allow: boolean, reason?: string, guards?: string[] }}
 */
function authorizeReleasePush(argv) {
  const [branch = "", ...flags] = argv;
  if (releaseVersion(branch) === null) {
    return {
      allow: false,
      reason: `the release manager pushes only release/0.N.0 branches, by name; not "${branch}"`,
    };
  }
  if (flags.length > 0) {
    return { allow: false, reason: `a release push takes no flags: ${flags.join(" ")}` };
  }
  return { allow: true, guards: ["release-branch"] };
}

/**
 * QA's sign-off on a release branch (#2707): `["release/0.N.0", "--sha",
 * <commit>, ...note]`. qa-tester's alone; no hat lends it (see
 * `authorize`). hubd checks the commit is the branch's head.
 *
 * @param {string} role
 * @param {string[]} argv
 * @returns {{ allow: boolean, reason?: string }}
 */
function authorizeReleaseOk(role, argv) {
  if (role !== "qa-tester") {
    return { allow: false, reason: "release-ok: only qa-tester signs off a release" };
  }
  const parsed = parseReleaseOk(argv);
  return "error" in parsed ? { allow: false, reason: parsed.error } : { allow: true };
}

/**
 * @param {string[]} argv `[branch, "--sha", commit, ...note]`
 * @returns {{ branch: string, sha: string, note: string } | { error: string }}
 */
export function parseReleaseOk(argv) {
  const [branch = "", flag, sha = "", ...note] = argv;
  if (releaseVersion(branch) === null) {
    return { error: "release-ok names a release/0.N.0 branch" };
  }
  if (flag !== "--sha" || !/^[0-9a-f]{40}$/.test(sha)) {
    return {
      error:
        "release-ok names the head you tested, all 40 hex: release-ok <branch> --sha <commit> [note]",
    };
  }
  return { branch, sha, note: note.join(" ") };
}

/**
 * Does this set of changed paths touch the definition of a quality gate?
 *
 * Used for the audit log rather than for refusal: the CI/CD engineer is
 * supposed to change these files. The point is that weakening a check is
 * visible in one `grep` afterwards instead of being indistinguishable from
 * ordinary work.
 *
 * @param {string[]} paths
 * @returns {boolean}
 */
export function touchesGate(paths) {
  return paths.some((path) => GATE_PATHS.some((gate) => path === gate || path.startsWith(gate)));
}
