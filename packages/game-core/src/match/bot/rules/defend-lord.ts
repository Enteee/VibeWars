import { RANGE_COMPASS, RANGE_SPELL } from "../../../distances.js";
import { distance } from "../../../vec2.js";
import { guildLordId } from "../../guild-lord.js";
import { flagRunner } from "./fetch-flag.js";
import { NOTHING } from "./shared.js";
import type { BotRule } from "./types.js";

/** A Guild Lord hurt this many seconds ago or less calls its team's bots home (#5316). */
export const DEFEND_LORD_SECONDS = 5;

/** A bot this far from its hurt Guild Lord, or nearer, comes to it (#5316). */
export const DEFEND_LORD_REACH = 1.5 * RANGE_COMPASS;

/**
 * Guild Battle (#5316): while a foe hurts its team's Guild Lord, every bot
 * within `DEFEND_LORD_REACH` of it but the flag runner walks to it, until
 * within half spell range; `fight` then picks the targets there.
 */
const defendLord: BotRule = {
  order: 88.5,
  name: "defend-lord",
  decide: ({ context, self }) => {
    const team = self.combatant.team;
    const lord = context.objectives.guildLords.find((each) => each.team === team);
    if (lord === undefined || context.now - lord.hurtAt > DEFEND_LORD_SECONDS) {
      return undefined;
    }
    const body = context.participants.find((each) => each.id === guildLordId(team));
    if (body === undefined || body.combatant.dead) {
      return undefined;
    }
    const away = distance(body.position, self.position);
    return away > DEFEND_LORD_REACH || away <= RANGE_SPELL / 2 || flagRunner(context)
      ? undefined
      : { ...NOTHING, moveTo: body.position, moveToLayer: body.layer };
  },
};

export default defendLord;
