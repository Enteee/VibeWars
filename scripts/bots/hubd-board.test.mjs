/**
 * hubd against a fake `gh`: the board it answers from one copy, and the cards it
 * moves, ranks and lands.
 */
import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  BOARD_READ,
  MOVE_8_TO_DONE,
  outboxEntries,
  printed,
  readJson,
  sharedHubd,
  startHubd,
  until,
} from "./fixtures/hubd-harness.mjs";

describe("hubd and the GraphQL budget", () => {
  it("serves every agent's board read from one snapshot", async () => {
    const hubd = await sharedHubd();

    const first = await hubd.request("developer", "gh", BOARD_READ);
    const second = await hubd.request("lead-dev", "gh", BOARD_READ);

    expect(first.code).toBe(0);
    expect(second.stdout).toBe(first.stdout);
    // Both pages of the hand-written query, never gh's every-field item-list.
    expect(hubd.calls("api graphql")).toBe(2);
    expect(hubd.calls("project item-list")).toBe(0);
    expect(JSON.parse(String(first.stdout))).toEqual({
      items: [8, 10].map((n) => ({
        id: `PVTI_${String(n)}`,
        title: `item ${String(n)}`,
        status: "Ready",
        content: {
          type: "Issue",
          number: n,
          title: `item ${String(n)}`,
          url: `https://github.com/Enteee/VibeWars/issues/${String(n)}`,
          repository: "Enteee/VibeWars",
          labels: [],
        },
      })),
      totalCount: 2,
    });
    // ...and writes it where the dashboard reads it, instead of the
    // dashboard polling GitHub itself.
    const snapshot = readJson(path.join(hubd.hub, "board.json"));
    expect(JSON.stringify(snapshot.cards)).toContain('"number":10');
  }, 20_000);

  it("applies a move it ran to its copy, so the move shows at once and costs no re-read", async () => {
    const hubd = await sharedHubd();

    await hubd.request("developer", "gh", BOARD_READ);
    await hubd.request("developer", "gh", MOVE_8_TO_DONE);
    const after = await hubd.request("developer", "board", ["show", "8"]);

    expect(hubd.calls("api graphql")).toBe(2);
    expect(printed(after).card).toMatchObject({ number: 8, status: "Done" });
  }, 20_000);

  it("refuses a sign-off without an area, or into a taken lane (#3124)", async () => {
    const hubd = await sharedHubd();
    /** @param {string} option */
    const move = (option) => [
      "project",
      "item-edit",
      "--id",
      "PVTI_8",
      "--project-id",
      "PVT_2",
      "--field-id",
      "F_status",
      "--single-select-option-id",
      option,
    ];
    /** @param {string[]} labels */
    const label8 = (labels) => {
      fs.writeFileSync(
        path.join(hubd.state, "issues-8.json"),
        JSON.stringify({ number: 8, labels: labels.map((name) => ({ name })) }),
      );
    };
    /** @param {string[]} labels those of #10, which is Ready */
    const label10 = (labels) => {
      fs.writeFileSync(
        path.join(hubd.state, "labelled.json"),
        JSON.stringify([{ number: 10, labels: labels.map((name) => ({ name })) }]),
      );
    };

    await hubd.request("manager", "gh", BOARD_READ);
    await hubd.request("manager", "gh", move("o_backlog"));

    label8(["area:foo"]);
    const unlabelled = await hubd.request("architect", "gh", move("o_ready"));
    expect(unlabelled.code).toBe(77);
    expect(String(unlabelled.reason)).toContain("#8 has no area label");

    label8(["area:maps"]);
    label10(["area:maps"]);
    const taken = await hubd.request("architect", "gh", move("o_ready"));
    expect(taken.code).toBe(77);
    expect(String(taken.reason)).toContain("area:maps is taken by #10 (Ready)");
    expect(printed(await hubd.request("manager", "board", ["show", "8"])).card).toMatchObject({
      status: "Backlog",
    });

    label10(["area:ui"]);
    expect((await hubd.request("architect", "gh", move("o_ready"))).code).toBe(0);
  }, 30_000);

  it("has no sign-off by item-add: the architect may not add a card (#3124)", async () => {
    const hubd = await sharedHubd();

    const answer = await hubd.request("architect", "gh", [
      "project",
      "item-add",
      "2",
      "--url",
      "https://github.com/Enteee/VibeWars/issues/8",
      "--column",
      "Ready",
    ]);

    expect(answer.code).not.toBe(0);
    expect(hubd.calls("project item-add")).toBe(0);
  }, 20_000);

  it("keeps the sign-off to the architect, refusing and auditing the rest (#349)", async () => {
    const hubd = await sharedHubd();
    /** @param {string} option */
    const move = (option) => [
      "project",
      "item-edit",
      "--id",
      "PVTI_8",
      "--project-id",
      "PVT_2",
      "--field-id",
      "F_status",
      "--single-select-option-id",
      option,
    ];

    await hubd.request("manager", "gh", BOARD_READ);
    // Withdrawing a sign-off: the manager may, a developer may not.
    expect((await hubd.request("developer", "gh", move("o_backlog"))).code).toBe(77);
    expect((await hubd.request("manager", "gh", move("o_backlog"))).code).toBe(0);
    expect(printed(await hubd.request("manager", "board", ["show", "8"])).card).toMatchObject({
      status: "Backlog",
    });
    // The sign-off: only the architect, of a card with an area (#3124).
    fs.writeFileSync(
      path.join(hubd.state, "issues-8.json"),
      JSON.stringify({ number: 8, labels: [{ name: "area:maps" }] }),
    );
    const refused = await hubd.request("manager", "gh", move("o_ready"));
    expect(refused.code).toBe(77);
    expect(String(refused.reason)).toContain(
      "only the architect moves a card from Backlog to Ready",
    );
    expect((await hubd.request("developer", "gh", move("o_ready"))).code).toBe(77);
    // A move into Ready is read back (#5131), so GitHub now says Ready.
    fs.writeFileSync(path.join(hubd.state, "status-8"), "Ready");
    expect((await hubd.request("architect", "gh", move("o_ready"))).code).toBe(0);
    expect(printed(await hubd.request("manager", "board", ["show", "8"])).card).toMatchObject({
      status: "Ready",
    });
    // The architect makes no other move.
    expect((await hubd.request("architect", "gh", move("o_done"))).code).toBe(77);
    expect(fs.readFileSync(path.join(hubd.hub, "audit.jsonl"), "utf8")).toContain(
      '"decision":"refused-by-guard"',
    );
  }, 30_000);

  it("refuses an item-edit whose flags gh and hubd could read differently (#349)", async () => {
    const hubd = await sharedHubd();
    const base = ["project", "item-edit", "--project-id", "PVT_2"];
    const attempts = [
      [
        ...base,
        "--id",
        "PVTI_8",
        "--field-id",
        "F_status",
        "--single-select-option-id",
        "o_backlog",
        "--single-select-option-id",
        "o_ready",
      ],
      [
        ...base,
        "--id",
        "PVTI_8",
        "--id",
        "PVTI_10",
        "--field-id",
        "F_status",
        "--single-select-option-id",
        "o_done",
      ],
      [
        ...base,
        "--id",
        "PVTI_8",
        "--field-id",
        "F_status",
        "--field-id",
        "F_other",
        "--single-select-option-id",
        "o_done",
      ],
      [
        ...base,
        "--id",
        "PVTI_8",
        "--field-id",
        "F_status",
        "--single-select-option-id",
        "o_backlog",
        "--single-select-option-id=o_ready",
      ],
      [...base, "--id", "PVTI_8", "--field-id", "F_status", "--clear=true"],
      [
        ...base,
        "--id",
        "PVTI_8",
        "--field-id",
        "F_status",
        "--clear",
        "--single-select-option-id",
        "o_ready",
      ],
    ];
    for (const attempt of attempts) {
      expect((await hubd.request("manager", "gh", attempt)).code, attempt.join(" ")).toBe(77);
    }
    expect(hubd.calls("project item-edit")).toBe(0);
  }, 30_000);

  it("ranks a card for the manager with one mutation, and reorders its copy (#351)", async () => {
    const hubd = await sharedHubd();

    await hubd.request("manager", "board", ["ls"]);
    const top = await hubd.request("manager", "rank", ["10", "top"]);
    expect(top).toMatchObject({ code: 0, stdout: "#10: now 1st of 2 in Ready\n" });
    expect(hubd.calls("api graphql -f query=mutation")).toBe(1);
    expect(hubd.callLog()).toContain("-f project=PVT_2 -f item=PVTI_10\n");
    expect(printed(await hubd.request("manager", "board", ["ls", "Ready"])).cards).toMatchObject([
      { number: 10 },
      { number: 8 },
    ]);

    const after = await hubd.request("manager", "rank", ["10", "after", "8"]);
    expect(after).toMatchObject({ code: 0, stdout: "#10: now 2nd of 2 in Ready\n" });
    expect(hubd.callLog()).toContain("-f item=PVTI_10 -f after=PVTI_8\n");
    expect(printed(await hubd.request("manager", "board", ["ls", "Ready"])).cards).toMatchObject([
      { number: 8 },
      { number: 10 },
    ]);
    // Two board reads and two ranks: the copy answered everything else.
    expect(hubd.calls("api graphql")).toBe(4);
  }, 20_000);

  it("refuses a rank by anyone but the manager, or of a card after itself (#351)", async () => {
    const hubd = await sharedHubd();

    const architect = await hubd.request("architect", "rank", ["8", "top"]);
    const itself = await hubd.request("manager", "rank", ["8", "after", "8"]);

    expect(architect).toMatchObject({ code: 77, reason: "only the manager ranks the board" });
    expect(itself).toMatchObject({ code: 77, reason: "#8 cannot go after itself" });
    expect(hubd.calls("api graphql -f query=mutation")).toBe(0);
    expect(fs.readFileSync(path.join(hubd.hub, "audit.jsonl"), "utf8")).toContain(
      '"role":"architect","kind":"rank","argv":["8","top"],"decision":"refused"',
    );
  }, 20_000);

  it("refuses an item-edit that is not a Status move (#349)", async () => {
    const hubd = await sharedHubd();

    const field = await hubd.request("manager", "gh", [
      "project",
      "item-edit",
      "--id",
      "PVTI_8",
      "--project-id",
      "PVT_2",
      "--field-id",
      "F_other",
      "--single-select-option-id",
      "o_done",
    ]);
    const title = await hubd.request("manager", "gh", [
      "project",
      "item-edit",
      "--id",
      "PVTI_8",
      "--title",
      "x",
    ]);

    expect(field.code).toBe(77);
    expect(title.code).toBe(77);
  }, 20_000);

  it("re-reads only the one issue an item-add put on the board", async () => {
    const hubd = await sharedHubd();

    await hubd.request("developer", "board", ["ls"]);
    const added = await hubd.request("manager", "gh", [
      "project",
      "item-add",
      "2",
      "--url",
      "https://github.com/Enteee/VibeWars/issues/7",
    ]);
    expect(added.code).toBe(0);
    const backlog = await hubd.request("developer", "board", ["ls", "Backlog"]);

    // Two pages for the board, one small query for the new card.
    expect(hubd.calls("api graphql")).toBe(3);
    expect(printed(backlog).cards).toEqual([
      { id: "PVTI_7", number: 7, title: "item 7", status: "Backlog", type: "Issue", areas: [] },
    ]);
    const spend = /** @type {Record<string, unknown>[]} */ (
      readJson(path.join(hubd.hub, "ratelimit.json")).spend
    );
    expect(spend.at(-1)).toMatchObject({ role: "manager", cmd: "board item", cost: 1 });
  }, 20_000);

  it("puts the issue it creates in Backlog, whoever created it (#517)", async () => {
    const hubd = await sharedHubd();
    await hubd.request("developer", "board", ["ls"]);

    const created = await hubd.request("architect", "gh", ["issue", "create", "--title", "t"]);

    expect(created).toMatchObject({ code: 0 });
    expect(String(created.stdout)).toContain("/issues/11");
    expect(created.stderr).toBeFalsy();
    expect(hubd.callLog()).toContain(
      "project item-add 2 --url https://github.com/Enteee/VibeWars/issues/11 --format json",
    );
    expect(hubd.callLog()).toContain("--single-select-option-id o_backlog");
    const shown = printed(await hubd.request("developer", "board", ["show", "11"]));
    expect(shown.card).toMatchObject({ number: 11, status: "Backlog" });
  }, 20_000);

  it("keeps the issue it created, and says so, when it cannot place it (#517)", async () => {
    const hubd = await sharedHubd();
    fs.writeFileSync(path.join(hubd.state, "edit-fails"), "");
    await hubd.request("developer", "board", ["ls"]);

    const created = await hubd.request("cicd-engineer", "gh", ["issue", "create", "--title", "t"]);

    expect(created).toMatchObject({ code: 0 });
    expect(String(created.stderr)).toContain("#11 was created but is not in Backlog");
    expect(String(created.stderr)).toContain("Run: board move 11 Backlog");
  }, 20_000);

  /**
   * What hubd told the manager through the system outbox (#550).
   *
   * @param {Awaited<ReturnType<typeof startHubd>>} hubd
   * @returns {{ to: unknown, text: unknown }[]}
   */
  const toManager = (hubd) =>
    outboxEntries(hubd)
      .filter(({ name }) => name.includes("new-issues"))
      .map(({ message }) => ({ to: message.to, text: message.text }));

  it("tells the manager, once its minute is up, about an issue a colleague filed (#550)", async () => {
    const hubd = await startHubd(5000);
    await hubd.request("developer", "board", ["ls"]);

    await hubd.request("architect", "gh", ["issue", "create", "--title", "Music: loop"]);
    expect(toManager(hubd)).toEqual([]);

    await until(() => toManager(hubd).length > 0, "the manager to be told");
    expect(toManager(hubd)).toEqual([
      { to: "manager", text: "#11 Music: loop is new in Backlog: rank it." },
    ]);
  }, 20_000);

  it("names two issues filed in one window in one message (#550)", async () => {
    const hubd = await startHubd(5000);
    await hubd.request("developer", "board", ["ls"]);

    await hubd.request("architect", "gh", ["issue", "create", "--title", "Music: a"]);
    await hubd.request("cicd-engineer", "gh", ["issue", "create", "--title=Perf: b"]);

    await until(() => toManager(hubd).length > 0, "the manager to be told");
    expect(toManager(hubd)).toEqual([
      { to: "manager", text: "2 new in Backlog, rank them: #11 Music: a; #12 Perf: b" },
    ]);
  }, 20_000);

  it("says an issue it could not land is not on the board (#550)", async () => {
    const hubd = await startHubd(5000);
    fs.writeFileSync(path.join(hubd.state, "edit-fails"), "");
    await hubd.request("developer", "board", ["ls"]);

    await hubd.request("cicd-engineer", "gh", ["issue", "create", "-t", "CI: c"]);

    await until(() => toManager(hubd).length > 0, "the manager to be told");
    expect(toManager(hubd)).toEqual([
      { to: "manager", text: "#11 CI: c is not on the board: add it." },
    ]);
  }, 20_000);

  it("does not tell the manager about an issue the manager filed (#550)", async () => {
    const hubd = await startHubd(5000);
    await hubd.request("developer", "board", ["ls"]);

    await hubd.request("manager", "gh", ["issue", "create", "--title", "t"]);
    await hubd.request("architect", "gh", ["issue", "create", "--title", "u"]);

    // The architect's issue arrives; by then the manager's would have too.
    await until(() => toManager(hubd).length > 0, "the manager to be told");
    expect(toManager(hubd)).toEqual([{ to: "manager", text: "#12 u is new in Backlog: rank it." }]);
  }, 20_000);

  it("lands an added card that has no column, and leaves one that has (#517)", async () => {
    const hubd = await sharedHubd();
    fs.writeFileSync(path.join(hubd.state, "no-status-7"), "");
    await hubd.request("developer", "board", ["ls"]);
    const add = (/** @type {number} */ n) => [
      "project",
      "item-add",
      "2",
      "--url",
      `https://github.com/Enteee/VibeWars/issues/${String(n)}`,
    ];

    await hubd.request("manager", "gh", add(7));
    expect(hubd.calls("project item-edit")).toBe(1);
    expect(hubd.callLog()).toContain(
      "--id PVTI_7 --project-id PVT_2 --field-id F_status --single-select-option-id o_backlog",
    );
    expect(printed(await hubd.request("developer", "board", ["show", "7"])).card).toMatchObject({
      status: "Backlog",
    });

    // Already in a column (the fake's issue 12 has one): not touched.
    await hubd.request("manager", "gh", add(12));
    expect(hubd.calls("project item-edit")).toBe(1);
  }, 20_000);

  it("lets the manager land a pull request in In Review, with --column kept from gh (#517)", async () => {
    const hubd = await sharedHubd();
    fs.writeFileSync(path.join(hubd.state, "no-status-9"), "");
    fs.writeFileSync(path.join(hubd.state, "pull-9"), "");
    await hubd.request("developer", "board", ["ls"]);

    const landed = await hubd.request("manager", "gh", [
      "project",
      "item-add",
      "2",
      "--url",
      "https://github.com/Enteee/VibeWars/pull/9",
      "--column",
      "In Review",
    ]);

    expect(landed).toMatchObject({ code: 0 });
    expect(hubd.callLog()).not.toContain("--column");
    expect(hubd.callLog()).toContain(
      "--id PVTI_9 --project-id PVT_2 --field-id F_status --single-select-option-id o_review",
    );
  }, 20_000);

  it("does not land a card that GitHub resolved to something other than the URL's kind (#517)", async () => {
    const hubd = await sharedHubd();
    fs.writeFileSync(path.join(hubd.state, "no-status-9"), "");
    await hubd.request("developer", "board", ["ls"]);

    const landed = await hubd.request("manager", "gh", [
      "project",
      "item-add",
      "2",
      "--url",
      "https://github.com/Enteee/VibeWars/pull/9",
    ]);

    expect(String(landed.stderr)).toContain("the URL named a pull request but the card is not one");
    expect(hubd.calls("project item-edit")).toBe(0);
  }, 20_000);

  it("refuses to land a card in Ready, or in a column that is not one, before gh runs (#517)", async () => {
    const hubd = await sharedHubd();
    const add = (/** @type {string} */ kind, /** @type {string[]} */ column) => [
      "project",
      "item-add",
      "2",
      "--url",
      `https://github.com/Enteee/VibeWars/${kind}/9`,
      ...column,
    ];

    for (const argv of [
      add("pull", ["--column", "Ready"]),
      add("issues", ["--column=Ready"]),
      add("pull", ["--column", "Nowhere"]),
      add("pull", ["--column", "Done", "--column", "Done"]),
      add("pull", ["--url", "https://github.com/Enteee/VibeWars/issues/5"]),
    ]) {
      expect((await hubd.request("manager", "gh", argv)).code).toBe(77);
    }
    expect(hubd.calls("project item-add")).toBe(0);
  }, 20_000);

  it("answers board ls with one column, and changes with only what moved", async () => {
    const hubd = await sharedHubd();

    const ready = printed(await hubd.request("qa-tester", "board", ["ls", "Ready"]));
    expect(ready.cards.map((card) => card.number)).toEqual([8, 10]);
    const done = printed(await hubd.request("qa-tester", "board", ["ls", "Done"]));
    expect(done.cards).toEqual([]);

    await hubd.request("developer", "gh", MOVE_8_TO_DONE);
    const changes = printed(
      await hubd.request("qa-tester", "board", ["changes", "--since", ready.token]),
    );

    expect(changes.reset).toBe(false);
    expect(changes.cards).toEqual([
      { id: "PVTI_8", number: 8, title: "item 8", status: "Done", type: "Issue", areas: [] },
    ]);
    expect(hubd.calls("api graphql")).toBe(2);
  }, 20_000);

  it("starts from the board.json it left, without reading the board again", async () => {
    const first = await sharedHubd();
    await first.request("developer", "board", ["ls"]);
    const saved = fs.readFileSync(path.join(first.hub, "board.json"), "utf8");

    const second = await startHubd(5000, ({ root }) => {
      fs.mkdirSync(path.join(root, "hub"), { recursive: true });
      fs.writeFileSync(path.join(root, "hub", "board.json"), saved);
    });
    const answer = await second.request("developer", "gh", BOARD_READ);

    expect(printed(answer).totalCount).toBe(2);
    expect(second.calls("api graphql")).toBe(0);
  }, 20_000);

  it("discards a board.json in another shape and reads the board afresh", async () => {
    const hubd = await startHubd(5000, ({ root }) => {
      fs.mkdirSync(path.join(root, "hub"), { recursive: true });
      // What an earlier build wrote.
      fs.writeFileSync(
        path.join(root, "hub", "board.json"),
        JSON.stringify({ at: Date.now(), board: { items: [], totalCount: 0 } }),
      );
    });

    const answer = await hubd.request("developer", "gh", BOARD_READ);

    expect(printed(answer).totalCount).toBe(2);
    expect(hubd.calls("api graphql")).toBe(2);
    expect(readJson(path.join(hubd.hub, "board.json")).format).toBe(3);
  }, 20_000);
});
