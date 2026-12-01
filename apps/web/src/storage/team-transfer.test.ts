import { defaultBuildEquipment } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { t } from "../i18n/index.js";
import { teamOf, teamCharacter } from "../ui/team-builder.js";
import { BUILD_FORMAT_VERSION, buildPayload, exportBuild } from "./build-transfer.js";
import { CHARACTER_SCHEMA_VERSION, type StoredCharacter, type StoredTeam } from "./schema.js";
import { TEAM_CODE_PREFIX, decodeTeamCode, encodeTeamCode } from "./team-code.js";
import {
  TEAM_FORMAT,
  TEAM_FORMAT_VERSION,
  exportTeam,
  importTeam,
  importedTeamSummary,
  looksLikeTeam,
} from "./team-transfer.js";

/**
 * A team code is untrusted input like a build (#577): never throw, never
 * half-apply, and list every problem at once.
 */

const ALICE: StoredCharacter = {
  schemaVersion: CHARACTER_SCHEMA_VERSION,
  id: "alice",
  name: "Alice",
  primaryProfession: "elementalist",
  secondaryProfession: "monk",
  attributes: [{ attributeId: "elementalist.fire-magic", rank: 12 }],
  skillBar: ["elementalist.fireball", "monk.orison-of-healing", null, null, null, null, null, null],
  equipment: defaultBuildEquipment("elementalist"),
  updatedAt: 1,
};
const BOB: StoredCharacter = {
  ...ALICE,
  id: "bob",
  name: "Bob",
  primaryProfession: "warrior",
  secondaryProfession: undefined,
  attributes: [],
  skillBar: [null, null, null, null, null, null, null, null],
  equipment: defaultBuildEquipment("warrior"),
};
const TEAM: StoredTeam = {
  ...teamOf("team-1", 2, [teamCharacter(ALICE, "m-alice"), teamCharacter(BOB, "m-bob")]),
  name: "Duo",
};

/** Ids handed out in order, so a test can say which went where. */
function ids(): () => string {
  let next = 0;
  return () => {
    next += 1;
    return `new-${String(next)}`;
  };
}

function payload(
  members: readonly unknown[],
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    format: TEAM_FORMAT,
    formatVersion: TEAM_FORMAT_VERSION,
    name: "Duo",
    size: 4,
    members,
    ...overrides,
  };
}

function code(members: readonly unknown[], overrides: Record<string, unknown> = {}): string {
  return encodeTeamCode(JSON.stringify(payload(members, overrides)));
}

describe("team export", () => {
  it("is one opaque line holding every member's build as exportBuild writes it", () => {
    const text = exportTeam(TEAM);
    const json = decodeTeamCode(text) ?? "";

    expect(text).toMatch(/^VWT:[\w-]+$/);
    expect(text).not.toContain(TEAM_FORMAT);
    expect(json).toContain(exportBuild(ALICE));
    expect(json).toContain(exportBuild(BOB));
    expect(text.length).toBeLessThan(json.length);
  });

  it("round-trips into a new team whose members are its own builds (#1452)", () => {
    const result = importTeam(exportTeam(TEAM), ids(), 42);

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    const members = result.team.members.map((member) => member.character);
    expect(members.map((c) => c.id)).toEqual(["new-1", "new-2"]);
    expect(members.map(buildPayload)).toEqual([buildPayload(ALICE), buildPayload(BOB)]);
    // A team member is no stored record: it has no version or timestamp.
    expect(members[0]).not.toHaveProperty("schemaVersion");
    expect(members[0]).not.toHaveProperty("updatedAt");
    expect(result.team.name).toBe("Duo");
    expect(result.team.size).toBe(2);
    expect(result.team.id).toBe("new-3");
    expect(result.team.updatedAt).toBe(42);
  });

  it("makes two members of two identical builds", () => {
    const alice = TEAM.members.slice(0, 1);
    const twice = { ...TEAM, members: [...alice, ...alice] };
    const result = importTeam(exportTeam(twice), ids(), 42);

    expect(result.ok && result.team.members.map((m) => m.character.id)).toEqual(["new-1", "new-2"]);
  });
});

describe("team import", () => {
  it("refuses another team format version", () => {
    const result = importTeam(code([buildPayload(ALICE)], { formatVersion: 99 }), ids(), 0);

    expect(result.ok).toBe(false);
    expect(!result.ok && result.problems).toEqual([
      t("storage.teamFormatVersion", { version: 99, supported: TEAM_FORMAT_VERSION }),
    ]);
  });

  it("refuses a version 2 code, from before a Team Build had a size (#2109)", () => {
    const { size: _size, ...sizeless } = payload([buildPayload(ALICE)]);
    const result = importTeam(
      encodeTeamCode(JSON.stringify({ ...sizeless, formatVersion: 2 })),
      ids(),
      0,
    );

    expect(result.ok).toBe(false);
    expect(!result.ok && result.problems).toEqual([
      t("storage.teamFormatVersion", { version: 2, supported: TEAM_FORMAT_VERSION }),
    ]);
  });

  it("refuses a code without a size a Team Build can have, 1v1 too (#2109, #2141)", () => {
    for (const size of [undefined, 1, 3, 16, "4"]) {
      const result = importTeam(code([buildPayload(ALICE)], { size }), ids(), 0);
      expect(!result.ok && result.problems).toEqual([t("storage.teamSize")]);
    }
  });

  it("refuses a member of another build format version", () => {
    const result = importTeam(
      code([{ ...buildPayload(ALICE), formatVersion: 1 }, buildPayload(BOB)], { size: 2 }),
      ids(),
      0,
    );

    expect(!result.ok && result.problems).toEqual([
      t("storage.teamMember", {
        number: 1,
        name: "Alice",
        problem: t("storage.buildFormatVersion", { version: 1, supported: BUILD_FORMAT_VERSION }),
      }),
    ]);
  });

  it("lists every bad member and stores nothing", () => {
    const result = importTeam(
      code([
        { ...buildPayload(ALICE), primaryProfession: "bard" },
        buildPayload(BOB),
        { ...buildPayload(BOB), name: "Carol", skillBar: ["no.such-skill"] },
        buildPayload(BOB),
      ]),
      ids(),
      0,
    );

    expect(result.ok).toBe(false);
    if (result.ok) {
      return;
    }
    expect(result.problems).toHaveLength(2);
    expect(result.problems[0]).toBe(
      t("storage.teamMember", {
        number: 1,
        name: "Alice",
        problem: t("storage.unknownPrimaryProfession", { profession: '"bard"' }),
      }),
    );
    expect(result.problems[1]).toBe(
      t("storage.teamMember", {
        number: 3,
        name: "Carol",
        problem: t("storage.skillBarSlots", { slots: 8 }),
      }),
    );
  });

  it("refuses no members, fewer or more than its size (#2225), and no name", () => {
    expect(!importTeam(code([]), ids(), 0).ok).toBe(true);
    const short = importTeam(code([buildPayload(BOB)], { size: 2 }), ids(), 0);
    expect(!short.ok && short.problems).toEqual([
      t("storage.teamMemberCount", { size: 2, found: 1 }),
    ]);
    // Invalid members, so a read of any of them would add a problem.
    const tooMany = importTeam(code([null, null, null], { size: 2 }), ids(), 0);
    expect(!tooMany.ok && tooMany.problems).toEqual([
      t("storage.teamMemberCount", { size: 2, found: 3 }),
    ]);
    const nameless = importTeam(
      code([buildPayload(BOB), buildPayload(BOB)], { name: " ", size: 2 }),
      ids(),
      0,
    );
    expect(!nameless.ok && nameless.problems).toEqual([t("storage.teamNeedsName")]);
  });

  it("never throws on junk", () => {
    const junk = ["", "{", "null", "[]", '{"format":"vibewars.team"}', code([null, 3])];
    for (const json of ["", "{", "null", "[]", '"Duo"']) {
      junk.push(encodeTeamCode(json));
    }
    for (const text of junk) {
      expect(importTeam(text, ids(), 0).ok).toBe(false);
    }
  });

  it("takes a code wrapped and padded by a chat client", () => {
    const text = exportTeam(TEAM);
    const wrapped = `  ${text.slice(0, 40)}\n${text.slice(40, 90)} \r\n${text.slice(90)}\n`;

    expect(importTeam(wrapped, ids(), 0)).toEqual(importTeam(text, ids(), 0));
  });

  it("says a cut-off or damaged code is one, and asks for the whole code again (#4491)", () => {
    const text = exportTeam(TEAM);
    const flipped = `${text.slice(0, 20)}${text[20] === "A" ? "B" : "A"}${text.slice(21)}`;
    for (const damaged of [text.slice(0, -1), text.slice(0, 30), flipped, `${text}!`]) {
      const result = importTeam(damaged, ids(), 0);

      expect(!result.ok && result.problems).toEqual([t("storage.teamCodeDamaged")]);
    }
  });

  it("refuses a readable JSON team, the code before #4491, plainly", () => {
    const result = importTeam(JSON.stringify(payload([buildPayload(ALICE)])), ids(), 0);

    expect(!result.ok && result.problems).toEqual([t("storage.teamCodeOld")]);
  });

  it("says other text is not a team code", () => {
    const result = importTeam("hello", ids(), 0);

    expect(!result.ok && result.problems).toEqual([t("storage.teamNotCode")]);
  });

  it("refuses members that only name a character, not a build (#1452)", () => {
    const result = importTeam(code([{ characterId: "alice" }]), ids(), 0);

    expect(result.ok).toBe(false);
  });
});

describe("looksLikeTeam", () => {
  it("takes a team code, whole or clipped, and not a build code", () => {
    const text = exportTeam(TEAM);

    expect(looksLikeTeam(text)).toBe(true);
    expect(looksLikeTeam(text.slice(0, 30))).toBe(true);
    expect(looksLikeTeam(` \n${TEAM_CODE_PREFIX}`)).toBe(true);
    expect(looksLikeTeam(exportBuild(ALICE))).toBe(false);
    expect(looksLikeTeam("VWT")).toBe(false);
  });

  it("takes a readable JSON team too, so its paste is refused out loud", () => {
    expect(looksLikeTeam(JSON.stringify(payload([])))).toBe(true);
  });
});

describe("importedTeamSummary", () => {
  it("names the team and counts its members", () => {
    expect(importedTeamSummary(TEAM)).toBe(t("storage.teamPasted", { name: "Duo", count: 2 }));
    expect(importedTeamSummary({ ...TEAM, members: TEAM.members.slice(1) })).toBe(
      t("storage.teamPasted", { name: "Duo", count: 1 }),
    );
  });
});
