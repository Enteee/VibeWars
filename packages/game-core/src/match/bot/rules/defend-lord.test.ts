import { describe, expect, it } from "vitest";

import { vec2 } from "../../../vec2.js";
import type { BotGuildLord } from "../../behaviour.js";
import { AT_SPAWN } from "../../carried.js";
import { guildLordSpec } from "../../guild-lord.js";
import { MatchSimulation } from "../../simulation.js";
import defendLord, { DEFEND_LORD_REACH, DEFEND_LORD_SECONDS } from "./defend-lord.js";
import { body, BOT, guildBattle, ruleFor, RULESET } from "./test-support.js";

const OWN_LORD = vec2(100, 400);
const NOW = 100;

/** Team 0's Lord hurt at `hurtAt`. */
const lords = (hurtAt: number): BotGuildLord[] => [
  { team: 0, hurtAt, aggression: 0 },
  { team: 1, hurtAt: -Infinity, aggression: 0 },
];

const ask = (at: { x: number; y: number }, hurtAt: number, flagHome = false) => {
  const sim = new MatchSimulation({
    seed: "bot",
    ruleset: RULESET,
    bounds: { width: 3000, height: 800 },
    participants: [
      body("bot", 0, vec2(at.x, at.y), { behaviour: BOT }),
      body("foe", 1, vec2(2950, 750)),
      guildLordSpec({ team: 0, position: OWN_LORD, layer: 0 }, 0),
    ],
  });
  const flags = flagHome
    ? undefined
    : [
        { team: 0, place: { kind: "stand" as const } },
        { team: 1, place: AT_SPAWN },
      ];
  return defendLord.decide(
    ruleFor(
      sim,
      "bot",
      {},
      { objectives: guildBattle(flags, flagHome ? undefined : 0, lords(hurtAt)), now: NOW },
    ),
  );
};

describe("defend-lord: bots come home to their hurt Guild Lord (#5316)", () => {
  it("walks to its Lord hurt in the last seconds", () => {
    expect(ask(vec2(1200, 400), NOW - 1)?.moveTo).toEqual(OWN_LORD);
    expect(ask(vec2(1200, 400), NOW - DEFEND_LORD_SECONDS)?.moveTo).toEqual(OWN_LORD);
  });

  it("stays on once the Lord has gone unhurt a while", () => {
    expect(ask(vec2(1200, 400), NOW - DEFEND_LORD_SECONDS - 0.1)).toBeUndefined();
  });

  it("leaves the fight to `fight` once at the Lord", () => {
    expect(ask(vec2(200, 400), NOW - 1)).toBeUndefined();
  });

  it("does not come from beyond its reach", () => {
    expect(ask(vec2(OWN_LORD.x + DEFEND_LORD_REACH - 10, 400), NOW - 1)?.moveTo).toEqual(OWN_LORD);
    expect(ask(vec2(OWN_LORD.x + DEFEND_LORD_REACH + 10, 400), NOW - 1)).toBeUndefined();
  });

  it("leaves its flag runner on its errand", () => {
    expect(ask(vec2(1200, 400), NOW - 1, true)).toBeUndefined();
  });
});
