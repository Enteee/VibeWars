import {
  ALL_INSIGNIAS,
  MOD_SLOTS,
  WEAPON_MODS,
  accessibleAttributeIds,
  bareArmorSet,
  defaultBuildEquipment,
  insigniaAllowed,
  type ArmorSet,
  type BuildEquipment,
  type ItemUpgrades,
  type ModItem,
  type ModSlot,
  type ProfessionId,
} from "@vibewars/game-core";
import { sanitizeCharacterName } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import { t } from "../i18n/index.js";
import { teamOf, teamCharacter } from "../ui/team-builder.js";
import {
  BUILD_FORMAT_VERSION,
  MAX_PASTE_CHARS,
  MAX_PROBLEMS,
  MAX_PROBLEM_CHARS,
  buildPayload,
  exportBuild,
} from "./build-transfer.js";
import { equippableSkills } from "./build-validation.js";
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

function longest(ids: readonly string[]): string {
  return ids.reduce((best, id) => (id.length > best.length ? id : best), "");
}

/** The longest upgrade id `item` takes in each of its slots. */
function fullUpgrades(item: ModItem): ItemUpgrades {
  const fitting = (slot: ModSlot): string | null => {
    const ids = WEAPON_MODS.filter((mod) => mod.slot === slot && mod.fits.includes(item)).map(
      (mod) => mod.id,
    );
    return MOD_SLOTS[item].includes(slot) && ids.length > 0 ? longest(ids) : null;
  };
  return {
    prefix: fitting("prefix"),
    suffix: fitting("suffix"),
    inscription: fitting("inscription"),
  };
}

/** A legal member as long as one gets: full name, attributes, bar and gear, every set carried. */
function fullMember(
  primaryProfession: ProfessionId,
  secondaryProfession: ProfessionId,
): StoredCharacter {
  const attributeIds = accessibleAttributeIds(primaryProfession, secondaryProfession);
  const requirementAttributeId = longest(attributeIds);
  // One per attribute of the primary: two of the same are refused.
  const runes = accessibleAttributeIds(primaryProfession, undefined).map((attributeId) => ({
    kind: "attribute",
    attributeId,
    tier: "superior",
  }));
  const insigniaId = longest(
    ALL_INSIGNIAS.filter((insignia) => insigniaAllowed(insignia, primaryProfession)).map(
      (insignia) => insignia.id,
    ),
  );
  const set = {
    mainHand: { weaponId: "wand", requirementAttributeId, upgrades: fullUpgrades("wand") },
    offHand: { offhandId: "focus", requirementAttributeId, upgrades: fullUpgrades("focus") },
  } as const;
  const equipment: BuildEquipment = {
    weaponSets: [set, set, set, set],
    armor: Object.fromEntries(
      Object.keys(bareArmorSet()).map((slot, index) => {
        const piece = { insigniaId, rune: runes[index] ?? null };
        const headgearAttributeId = runes[0]?.attributeId;
        return [slot, slot === "head" ? { ...piece, headgearAttributeId } : piece];
      }),
    ) as ArmorSet,
  };
  const member: StoredCharacter = {
    ...ALICE,
    name: `${primaryProfession} `.padEnd(40, "W"),
    primaryProfession,
    secondaryProfession,
    attributes: attributeIds.map((attributeId) => ({ attributeId, rank: 3 })),
    equipment,
  };
  const skillBar = equippableSkills(member)
    .filter((skill) => !skill.elite)
    .map((skill) => skill.id)
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);
  return { ...member, skillBar };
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

  it("takes the largest honest team, at a quarter of the paste cap (#5800)", () => {
    const professions: ProfessionId[] = [
      "warrior",
      "ranger",
      "monk",
      "necromancer",
      "mesmer",
      "elementalist",
      "assassin",
      "ritualist",
    ];
    const members = professions.map((primary, index) =>
      teamCharacter(
        fullMember(primary, professions[(index + 1) % 8] ?? "monk"),
        `m-${String(index)}`,
      ),
    );
    const team: StoredTeam = { ...teamOf("team-8", 8, members), name: "T".repeat(40) };
    const text = exportTeam(team);

    expect(text.length).toBeLessThan(MAX_PASTE_CHARS / 4);
    const result = importTeam(text, ids(), 0);
    expect(!result.ok && result.problems).toBe(false);
    expect(result.ok && result.team.name).toBe(team.name);
    expect(result.ok && result.team.members.map((m) => buildPayload(m.character))).toEqual(
      members.map(buildPayload),
    );
  });

  it("refuses a paste over the cap unread, with one problem (#5800)", () => {
    const text = exportTeam(TEAM).padEnd(MAX_PASTE_CHARS, " ");

    expect(importTeam(text, ids(), 0).ok).toBe(true);
    const result = importTeam(`${text} `, ids(), 0);
    expect(!result.ok && result.problems).toEqual([t("storage.pasteTooLong")]);
  });

  it("lists the first problems of all members and counts the rest (#5800)", () => {
    const bad = { ...buildPayload(BOB), primaryProfession: "bard", skillBar: [] };
    const result = importTeam(code(Array(8).fill(bad), { size: 8 }), ids(), 0);
    const problems = result.ok ? [] : result.problems;

    expect(problems).toHaveLength(MAX_PROBLEMS + 1);
    expect(problems.at(-1)).toBe(t("storage.moreProblems", { count: 16 - MAX_PROBLEMS }));
  });

  it("counts the problems each member dropped, not its closing line (#5800)", () => {
    const attributes = Array.from({ length: 100 }, () => 0);
    const bad = { ...buildPayload(BOB), attributes };
    const result = importTeam(code(Array(8).fill(bad), { size: 8 }), ids(), 0);

    expect(!result.ok && result.problems.at(-1)).toBe(
      t("storage.moreProblems", { count: 800 - MAX_PROBLEMS }),
    );
  });

  it("cuts a member's problem that quotes a well-compressed paste (#5800)", () => {
    const bad = { ...buildPayload(BOB), primaryProfession: "x".repeat(30_000) };
    const text = code(Array(8).fill(bad), { size: 8 });
    const result = importTeam(text, ids(), 0);
    const problems = result.ok ? [] : result.problems;

    expect(text.length).toBeLessThan(MAX_PASTE_CHARS);
    expect(problems).toHaveLength(8);
    expect(Math.max(...problems.map((problem) => problem.length))).toBe(MAX_PROBLEM_CHARS);
  });

  it("cuts long team and member names, in the team and in a problem (#5800)", () => {
    const name = "W".repeat(1000);
    const cut = sanitizeCharacterName(name, "");
    const member = { ...buildPayload(BOB), name };
    const result = importTeam(code([member, member], { name, size: 2 }), ids(), 0);

    expect(cut.length).toBeLessThanOrEqual(40);
    expect(result.ok && result.team.name).toBe(cut);
    expect(result.ok && result.team.members.map((m) => m.character.name)).toEqual([cut, cut]);

    const broken = importTeam(code([{ ...member, skillBar: [] }, member], { size: 2 }), ids(), 0);
    expect(!broken.ok && broken.problems).toEqual([
      t("storage.teamMember", {
        number: 1,
        name: cut,
        problem: t("storage.skillBarSlots", { slots: 8 }),
      }),
    ]);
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
