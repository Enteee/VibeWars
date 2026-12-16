import { IMPLEMENTED_SKILLS, getAttribute, type Skill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import skilldata from "../raw/gw-skilldata/skilldata.json" with { type: "json" };
import skilldesc from "../raw/gw-skilldata/skilldesc-en.json" with { type: "json" };

// A skill whose GW1 text has a failure chance fails as it says (#5315):
// "50% failure chance with Curses 4 or less" is `failChanceUnless` at
// Curses 5, and "unless Wind Prayers 5 or higher" at 5. The list is the
// corpus's, so a skill added later cannot miss it. A split skill's PvP
// text counts too: the catalog plays its PvP numbers.

const TEXT: ReadonlyMap<number, string> = new Map(
  Object.values(skilldesc.skilldesc).map((record) => [record.id, record.description]),
);

const PVP_SPLIT: ReadonlyMap<number, number> = new Map(
  Object.values(skilldata.skilldata).map((record) => [record.id, record.split_id]),
);

const FAILURE =
  /(\d+)% failure chance (?:with ([A-Za-z ]+?) (?:of )?(\d+) or less|unless ([A-Za-z ]+?) (\d+) or higher)/;

/** What `skill`'s GW1 text, or its PvP split's, says of its failure chance. */
function corpusFailure(
  skill: Skill,
): { readonly attribute: string; readonly rank: number; readonly chance: number } | undefined {
  if (skill.gwId === undefined) {
    return undefined;
  }
  const split = PVP_SPLIT.get(skill.gwId);
  const texts = [TEXT.get(skill.gwId), split === undefined ? undefined : TEXT.get(split)];
  for (const text of texts) {
    const found = FAILURE.exec(text ?? "");
    if (found === null) {
      continue;
    }
    const [, percent, below, atMost, unless, atLeast] = found;
    return below === undefined
      ? { attribute: unless ?? "", rank: Number(atLeast), chance: Number(percent) / 100 }
      : { attribute: below, rank: Number(atMost) + 1, chance: Number(percent) / 100 };
  }
  return undefined;
}

const FAILING = IMPLEMENTED_SKILLS.filter((skill) => corpusFailure(skill) !== undefined);

describe("failure chances (#5315)", () => {
  it("finds the corpus's fourteen", () => {
    expect(FAILING.map(({ id }) => id).sort()).toEqual([
      "dervish.lyssas-haste",
      "elementalist.gale",
      "elementalist.slippery-ground",
      "mesmer.psychic-instability",
      "monk.unyielding-aura",
      "monk.withdraw-hexes",
      "necromancer.dark-fury",
      "necromancer.plague-signet",
      "necromancer.veratas-aura",
      "necromancer.veratas-gaze",
      "necromancer.well-of-the-profane",
      "ritualist.signet-of-binding",
      "warrior.earth-shaker",
      "warrior.yeti-smash",
    ]);
  });

  it.each(FAILING.map((skill) => [skill.id, skill] as const))(
    "%s fails below the corpus's rank in its attribute",
    (_, skill) => {
      const failure = corpusFailure(skill);
      const fail = skill.failChanceUnless;
      expect(fail).toBeDefined();
      expect({
        attribute: getAttribute(fail?.attributeId ?? "")?.name,
        rank: fail?.rank,
        chance: fail?.chance,
      }).toEqual(failure);
    },
  );

  it("gives no other skill a failure chance", () => {
    expect(
      IMPLEMENTED_SKILLS.filter(
        (skill) => skill.failChanceUnless !== undefined && corpusFailure(skill) === undefined,
      ).map(({ id }) => id),
    ).toEqual([]);
  });
});
