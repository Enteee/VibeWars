import { RANGE_SPELL } from "../../../distances.js";
import { distance } from "../../../vec2.js";
import type { BehaviourContext, BotGuildLord } from "../../behaviour.js";
import { guildLordId } from "../../guild-lord.js";
import { flagRunner } from "./fetch-flag.js";
import fight from "./fight.js";
import { NOTHING, pressed } from "./shared.js";
import type { BotRule } from "./types.js";

/** A team this many living players up on its foe goes for the foe's Guild Lord (#5316). */
export const PUSH_LORD_LEAD = 2;

/**
 * Past this match second, a team that has done the foe's Guild Lord no
 * more damage than the foe has done its own goes for it (#5316): the time
 * limit counts that damage, and a tie loses for both.
 */
export const PUSH_LORD_SECONDS = 20 * 60;

/**
 * Guild Battle (#5316): a team `PUSH_LORD_LEAD` players up, or behind on
 * Guild Lord damage past `PUSH_LORD_SECONDS`, goes for the foe's Guild
 * Lord, all but its flag runner. Within spell range of it, the bot fights
 * it; else it walks there. A foe other than the Lord pressing it, the
 * Bodyguard too, it leaves to `fight`.
 */
const pushLord: BotRule = {
  order: 89,
  name: "push-lord",
  decide: (rule) => {
    const { context, self } = rule;
    const team = self.combatant.team;
    const { guildLords } = context.objectives;
    const own = guildLords.find((each) => each.team === team);
    const theirs = guildLords.find((each) => each.team !== team);
    if (own === undefined || theirs === undefined || !pushes(context, own, theirs)) {
      return undefined;
    }
    const lord = context.participants.find((each) => each.id === guildLordId(theirs.team));
    if (
      lord === undefined ||
      lord.combatant.dead ||
      pressed({ ...rule, foes: rule.foes.filter((foe) => foe.id !== lord.id) }) ||
      flagRunner(context)
    ) {
      return undefined;
    }
    return distance(lord.position, self.position) <= RANGE_SPELL
      ? fight.decide({ ...rule, targetId: lord.id, targetFixed: true, attackTarget: () => lord.id })
      : { ...NOTHING, moveTo: lord.position, moveToLayer: lord.layer };
  },
};

/** Whether the team of `own` goes for `theirs`: `PUSH_LORD_LEAD` players up, or behind on Lord damage late. */
function pushes(context: BehaviourContext, own: BotGuildLord, theirs: BotGuildLord): boolean {
  const living = (team: number): number =>
    context.participants.filter(
      (each) => each.combatant.team === team && each.creature === undefined && !each.combatant.dead,
    ).length;
  return (
    living(own.team) - living(theirs.team) >= PUSH_LORD_LEAD ||
    (context.now > PUSH_LORD_SECONDS && own.aggression <= theirs.aggression)
  );
}

export default pushLord;
