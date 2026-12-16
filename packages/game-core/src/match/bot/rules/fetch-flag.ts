import { RANGE_SPELL } from "../../../distances.js";
import { distance } from "../../../vec2.js";
import type { BehaviourContext } from "../../behaviour.js";
import { lyingPoint, type CarriedPoint } from "../../carried.js";
import { carriedFlag, flagId } from "../../flags.js";
import { escort, NOTHING, onErrand, pressed, sentTo, type Errand } from "./shared.js";
import type { BotRule, RuleContext } from "./types.js";

/**
 * Guild Battle (#5316), no foe in spell range: a bot sends home a foe's
 * flag lying within spell range of it, the nearest of its team to it
 * going; else its team's runner fetches its flag. With a human
 * carrying the flag, the bots escort them. Before `plan-move`, which
 * would walk a holding or flanking runner back to its spot.
 */
const fetchFlag: BotRule = {
  order: 99.85,
  name: "fetch-flag",
  decide: (rule) => {
    const errand = flagErrand(rule);
    return errand === undefined || pressed(onErrand(rule, errand.at)) ? undefined : errand.intent;
  },
};

/** What `fetch-flag` has the bot do with no foe about, and where that takes it. */
export function flagErrand(rule: RuleContext): Errand | undefined {
  const { context, self } = rule;
  const flags = context.objectives.flags;
  if (flags === undefined) {
    return undefined;
  }
  const team = self.combatant.team;
  for (const flag of flags.flags) {
    if (
      flag.team !== team &&
      flag.place.kind === "ground" &&
      distance(flag.place.position, self.position) <= RANGE_SPELL &&
      sentTo(context, flag.place.position, flagId(flag.team), false, false)
    ) {
      return { intent: { ...NOTHING, attackTargetId: flagId(flag.team) }, at: flag.place };
    }
  }
  const lying = runnerGoal(context);
  if (lying !== undefined) {
    return sentTo(context, lying.position, flagId(team), true, false, false)
      ? { intent: { ...NOTHING, attackTargetId: flagId(team) }, at: lying }
      : undefined;
  }
  const own = flags.flags.find((flag) => flag.team === team);
  const carrierId = own?.place.kind === "carried" ? own.place.carrierId : undefined;
  const carrier = context.participants.find((mate) => mate.id === carrierId);
  if (carrier === undefined || context.isBot(carrier.id) || carrier.id === self.id) {
    return undefined;
  }
  const at = { position: carrier.position, layer: carrier.layer };
  return { intent: escort(self, at.position, at.layer), at };
}

/**
 * Whether `context.self` is its team's flag runner (#5316): it carries
 * the flag, or is the one `fetch-flag` sends for it. Exactly one per
 * team at a time, so `push-lord` and `defend-lord` leave it be.
 */
export function flagRunner(context: BehaviourContext): boolean {
  const flags = context.objectives.flags;
  if (flags === undefined) {
    return false;
  }
  if (carriedFlag(flags.flags, context.self.id) !== undefined) {
    return true;
  }
  const lying = runnerGoal(context);
  return (
    lying !== undefined &&
    sentTo(context, lying.position, flagId(context.self.combatant.team), true, false, false)
  );
}

/**
 * Where `context.self`'s team's flag lies for its runner to fetch: at
 * its spawn or on the ground, while the stand is empty or the foe's.
 */
function runnerGoal(context: BehaviourContext): CarriedPoint | undefined {
  const flags = context.objectives.flags;
  const team = context.self.combatant.team;
  const own = flags?.flags.find((flag) => flag.team === team);
  return flags === undefined || own === undefined || flags.holder === team
    ? undefined
    : lyingPoint(flags.field.spawns, own);
}

export default fetchFlag;
