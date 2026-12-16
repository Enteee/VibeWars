import { describe, expect, it } from "vitest";

import { vec2 } from "../../../vec2.js";
import type { BotGuildLord } from "../../behaviour.js";
import { AT_SPAWN } from "../../carried.js";
import { guildLordId, guildLordSpec } from "../../guild-lord.js";
import type { ParticipantSpec } from "../../simulation.js";
import pushLord, { PUSH_LORD_SECONDS } from "./push-lord.js";
import { body, BOT, guildBattle, match, ruleFor } from "./test-support.js";

const THEIR_LORD = vec2(1500, 400);
const theirLord = (at = THEIR_LORD) => guildLordSpec({ team: 1, position: at, layer: 0 }, 0);
const ownLord = () => guildLordSpec({ team: 0, position: vec2(100, 700), layer: 0 }, 0);

/** Both Lords, team 0's having dealt `ours` and team 1's `theirs`. */
const lords = (ours = 0, theirs = 0): BotGuildLord[] => [
  { team: 0, hurtAt: -Infinity, aggression: ours },
  { team: 1, hurtAt: -Infinity, aggression: theirs },
];

const bot = (id: string, x = 300, y = 400) => body(id, 0, vec2(x, y), { behaviour: BOT });
const foe = (id: string, x = 1550, y = 50) => body(id, 1, vec2(x, y));

/** The flag on team 0's stand, so nobody is its runner. */
const planted = (guildLords: BotGuildLord[]) =>
  guildBattle(
    [
      { team: 0, place: { kind: "stand" } },
      { team: 1, place: AT_SPAWN },
    ],
    0,
    guildLords,
  );

const ask = (participants: ParticipantSpec[], guildLords = lords(), now = 60) =>
  pushLord.decide(
    ruleFor(
      match([...participants, ownLord(), theirLord()]),
      "bot",
      {},
      {
        objectives: planted(guildLords),
        now,
      },
    ),
  );

describe("push-lord: bots go for the foe's Guild Lord (#5316)", () => {
  it("walks to it two players up", () => {
    const intent = ask([bot("bot"), bot("mate", 300, 500), bot("third", 300, 600), foe("foe")]);
    expect(intent?.moveTo).toEqual(THEIR_LORD);
  });

  it("holds off one player up, and even", () => {
    expect(ask([bot("bot"), bot("mate", 300, 500), foe("foe")])).toBeUndefined();
    expect(ask([bot("bot"), foe("foe")])).toBeUndefined();
  });

  it("walks to it late, with no more Lord damage than the foe's", () => {
    const late = PUSH_LORD_SECONDS + 1;
    expect(ask([bot("bot"), foe("foe")], lords(0, 0), late)?.moveTo).toEqual(THEIR_LORD);
    expect(ask([bot("bot"), foe("foe")], lords(50, 80), late)?.moveTo).toEqual(THEIR_LORD);
    expect(ask([bot("bot"), foe("foe")], lords(80, 50), late)).toBeUndefined();
    expect(ask([bot("bot"), foe("foe")], lords(0, 0), PUSH_LORD_SECONDS - 1)).toBeUndefined();
  });

  it("fights the Lord within spell range of it", () => {
    const sim = match([bot("bot", 1200, 400), ownLord(), theirLord()]);
    const intent = pushLord.decide(
      ruleFor(sim, "bot", {}, { objectives: planted(lords()), now: PUSH_LORD_SECONDS + 1 }),
    );
    expect(intent?.attackTargetId ?? intent?.targetId).toBe(guildLordId(1));
  });

  it("leaves a foe pressing it on the way to fight", () => {
    const late = PUSH_LORD_SECONDS + 1;
    expect(ask([bot("bot"), foe("foe", 500, 400)], lords(), late)).toBeUndefined();
  });

  it("leaves its flag runner on its errand", () => {
    const sim = match([bot("bot", 150, 400), foe("foe"), ownLord(), theirLord()]);
    const home = guildBattle(undefined, undefined, lords());
    const rule = ruleFor(sim, "bot", {}, { objectives: home, now: PUSH_LORD_SECONDS + 1 });
    expect(pushLord.decide(rule)).toBeUndefined();
  });

  it("does nothing outside Guild Battle", () => {
    const sim = match([bot("bot"), bot("mate", 300, 500), bot("third", 300, 600), foe("foe")]);
    expect(pushLord.decide(ruleFor(sim, "bot"))).toBeUndefined();
  });
});
