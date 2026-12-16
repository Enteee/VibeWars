import { describe, expect, it } from "vitest";

import { vec2 } from "../../../vec2.js";
import { NO_OBJECTIVES, type BotObjectives } from "../../behaviour.js";
import { AT_SPAWN } from "../../carried.js";
import { flagId } from "../../flags.js";
import type { MatchSimulation } from "../../simulation.js";
import fetchFlag, { flagRunner } from "./fetch-flag.js";
import { body, fighter, guildBattle, match, MONK, ruleFor, WARRIOR } from "./test-support.js";

/** What `fetch-flag` has `id` do, every body a bot unless named in `humans`. */
const ask = (
  sim: MatchSimulation,
  id: string,
  objectives: BotObjectives = guildBattle(),
  humans: readonly string[] = [],
) =>
  fetchFlag.decide(
    ruleFor(sim, id, {}, { objectives, isBot: (participantId) => !humans.includes(participantId) }),
  );

const fetches = (team: number) => flagId(team);

describe("fetch-flag: one runner per team fetches its flag (#5316)", () => {
  // The foe is well beyond spell range (420) of everyone.
  const far = () => body("foe", 1, vec2(1550, 750));

  it("sends the bot nearest the flag, and only it", () => {
    const sim = match([
      fighter("near", 0, WARRIOR, vec2(200, 400)),
      fighter("far", 0, WARRIOR, vec2(400, 400)),
      far(),
    ]);
    expect(ask(sim, "near")?.attackTargetId).toBe(fetches(0));
    expect(ask(sim, "far")).toBeUndefined();
  });

  it("passes a healer over, however near", () => {
    const sim = match([
      fighter("monk", 0, MONK, vec2(150, 400)),
      fighter("warrior", 0, WARRIOR, vec2(400, 400)),
      far(),
    ]);
    expect(ask(sim, "monk")).toBeUndefined();
    expect(ask(sim, "warrior")?.attackTargetId).toBe(fetches(0));
  });

  it("leaves the flag to a human teammate about to take it up", () => {
    const sim = match([
      fighter("bot", 0, WARRIOR, vec2(300, 400)),
      body("human", 0, vec2(120, 400)),
      far(),
    ]);
    expect(ask(sim, "bot", guildBattle(), ["human"])).toBeUndefined();
  });

  it("hands the errand to the next bot when the runner dies", () => {
    const sim = match([
      fighter("near", 0, WARRIOR, vec2(200, 400)),
      fighter("next", 0, WARRIOR, vec2(400, 400)),
      far(),
    ]);
    const near = sim.get("near");
    if (near === undefined) throw new Error("no near");
    near.combatant.dead = true;
    expect(ask(sim, "next")?.attackTargetId).toBe(fetches(0));
  });

  it("sends exactly one of two bots as near, the same every think", () => {
    const sim = match([
      fighter("a", 0, WARRIOR, vec2(100, 200)),
      fighter("b", 0, WARRIOR, vec2(100, 600)),
      far(),
    ]);
    const runner = (id: string) =>
      flagRunner(ruleFor(sim, id, {}, { objectives: guildBattle() }).context);
    for (let think = 0; think < 3; think += 1) {
      expect([runner("a"), runner("b")]).toEqual([true, false]);
    }
    expect(ask(sim, "b")).toBeUndefined();
  });

  it("fetches a flag lying on the ground, and none while the team holds the stand", () => {
    const sim = match([fighter("bot", 0, WARRIOR, vec2(300, 400)), far()]);
    const lying = guildBattle([
      { team: 0, place: { kind: "ground", position: vec2(600, 400), layer: 0 } },
      { team: 1, place: AT_SPAWN },
    ]);
    expect(ask(sim, "bot", lying)).toMatchObject({ attackTargetId: fetches(0) });
    const held = guildBattle(
      [
        { team: 0, place: { kind: "stand" } },
        { team: 1, place: AT_SPAWN },
      ],
      0,
    );
    expect(ask(sim, "bot", held)).toBeUndefined();
  });

  it("fetches it to plant over the foe's flag on the stand", () => {
    const sim = match([fighter("bot", 0, WARRIOR, vec2(300, 400)), far()]);
    const theirs = guildBattle(
      [
        { team: 0, place: AT_SPAWN },
        { team: 1, place: { kind: "stand" } },
      ],
      1,
    );
    expect(ask(sim, "bot", theirs)?.attackTargetId).toBe(fetches(0));
  });

  it("fights instead with a foe in spell range", () => {
    const sim = match([fighter("bot", 0, WARRIOR, vec2(300, 400)), body("foe", 1, vec2(500, 400))]);
    expect(ask(sim, "bot")).toBeUndefined();
  });

  it("does nothing outside Guild Battle", () => {
    const sim = match([fighter("bot", 0, WARRIOR, vec2(300, 400)), far()]);
    expect(ask(sim, "bot", NO_OBJECTIVES)).toBeUndefined();
  });
});

describe("fetch-flag: bots send a foe's flag home and escort a human carrier (#5316)", () => {
  it("sends home a foe's flag lying within spell range", () => {
    const sim = match([
      fighter("bot", 0, WARRIOR, vec2(700, 400)),
      body("foe", 1, vec2(1550, 750)),
    ]);
    const dropped = guildBattle(
      [
        { team: 0, place: { kind: "stand" } },
        { team: 1, place: { kind: "ground", position: vec2(900, 400), layer: 0 } },
      ],
      0,
    );
    expect(ask(sim, "bot", dropped)?.attackTargetId).toBe(flagId(1));
  });

  it("leaves a foe's flag beyond spell range be", () => {
    const sim = match([
      fighter("bot", 0, WARRIOR, vec2(200, 400)),
      body("foe", 1, vec2(1550, 750)),
    ]);
    const dropped = guildBattle(
      [
        { team: 0, place: { kind: "stand" } },
        { team: 1, place: { kind: "ground", position: vec2(900, 400), layer: 0 } },
      ],
      0,
    );
    expect(ask(sim, "bot", dropped)).toBeUndefined();
  });

  it("escorts a human carrying the team's flag, and does not take it", () => {
    const sim = match([
      fighter("bot", 0, WARRIOR, vec2(200, 400)),
      body("human", 0, vec2(700, 400)),
      body("foe", 1, vec2(1550, 750)),
    ]);
    const carried = guildBattle([
      { team: 0, place: { kind: "carried", carrierId: "human" } },
      { team: 1, place: AT_SPAWN },
    ]);
    const intent = ask(sim, "bot", carried, ["human"]);
    expect(intent?.moveTo).toEqual(vec2(700, 400));
    expect(intent?.attackTargetId).toBeUndefined();
  });
});
