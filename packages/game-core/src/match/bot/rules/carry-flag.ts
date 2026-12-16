import { FLAG_STAND_ID } from "../../carried.js";
import { carriedFlag } from "../../flags.js";
import { NOTHING } from "./shared.js";
import type { BotRule } from "./types.js";

/**
 * Guild Battle (#5316): a bot carrying its flag walks it to the stand and
 * plants it, by GW1's Interact, foes or not. It lets go only by dying.
 */
const carryFlag: BotRule = {
  order: 34.5,
  name: "carry-flag",
  decide: ({ context, self }) => {
    const flags = context.objectives.flags;
    return flags === undefined || carriedFlag(flags.flags, self.id) === undefined
      ? undefined
      : { ...NOTHING, attackTargetId: FLAG_STAND_ID };
  },
};

export default carryFlag;
