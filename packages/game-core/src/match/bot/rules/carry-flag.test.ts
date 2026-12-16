import { describe, expect, it } from "vitest";

import { vec2 } from "../../../vec2.js";
import { NO_OBJECTIVES } from "../../behaviour.js";
import { FLAG_STAND_ID } from "../../carried.js";
import carryFlag from "./carry-flag.js";
import { body, BOT, guildBattle, match, ruleFor } from "./test-support.js";

describe("carry-flag: a bot plants its flag on the stand (#5316)", () => {
  const sim = () =>
    match([body("bot", 0, vec2(300, 400), { behaviour: BOT }), body("foe", 1, vec2(500, 400))]);
  const carrying = guildBattle([
    { team: 0, place: { kind: "carried", carrierId: "bot" } },
    { team: 1, place: { kind: "spawn" } },
  ]);

  it("walks to the stand and plants it, a foe in spell range or not", () => {
    const intent = carryFlag.decide(ruleFor(sim(), "bot", {}, { objectives: carrying }));
    expect(intent?.attackTargetId).toBe(FLAG_STAND_ID);
    expect(intent?.useSkillId).toBeUndefined();
  });

  it("leaves a bot without the flag to the other rules", () => {
    const intent = carryFlag.decide(ruleFor(sim(), "bot", {}, { objectives: guildBattle() }));
    expect(intent).toBeUndefined();
  });

  it("does nothing outside Guild Battle", () => {
    expect(
      carryFlag.decide(ruleFor(sim(), "bot", {}, { objectives: NO_OBJECTIVES })),
    ).toBeUndefined();
  });
});
