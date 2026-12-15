import { describe, expect, it } from "vitest";

import { IMPLEMENTED_SKILLS, NPC_SKILLS } from "../../skills/catalog.js";
import { skillRoles, statusRoles } from "../../skills/roles.js";
import { STATUS_DEFINITIONS } from "../../skills/status.js";
import { botUses, removedCategories } from "./skill-intent.js";

// A bot reads a skill's static data for every skill of every bot every
// tick (#5243): it is worked out once per skill. A copy of a skill is a
// new key, so asking about one works the answer out afresh.
describe("a skill's static bot data, worked out once (#5243)", () => {
  const skills = [...IMPLEMENTED_SKILLS, ...NPC_SKILLS];

  it.each([
    ["botUses", botUses],
    ["removedCategories", removedCategories],
    ["skillRoles", skillRoles],
  ] as const)("%s gives each skill the same frozen answer, as worked out afresh", (_, read) => {
    for (const skill of skills) {
      const first = read(skill);
      expect(read(skill)).toBe(first);
      expect(Object.isFrozen(first)).toBe(true);
      expect(first, skill.id).toEqual(read({ ...skill }));
    }
  });

  it("statusRoles gives each status the same frozen answer, as worked out afresh", () => {
    for (const [id, status] of Object.entries(STATUS_DEFINITIONS)) {
      const first = statusRoles(status);
      expect(statusRoles(status)).toBe(first);
      expect(Object.isFrozen(first)).toBe(true);
      expect(first, id).toEqual(statusRoles({ ...status }));
    }
  });
});
