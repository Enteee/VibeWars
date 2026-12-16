import { flagErrand } from "./fetch-flag.js";
import { relicErrand } from "./fetch-relic.js";
import { ghostErrand } from "./pick-up-ghost.js";
import { onErrand, pressed } from "./shared.js";
import type { BotRule } from "./types.js";

/**
 * Relic Run, King of the Hill (#3749) and Guild Battle (#5316): a bot on
 * its `fetch-relic`, `pick-up-ghost` or `fetch-flag` errand keeps on it
 * when the foe `fight` would turn
 * it to is one behind it that leaves its team be (`onErrand`), and no
 * other presses it. Before `fight`, which those rules come after.
 */
const keepErrand: BotRule = {
  order: 99.8,
  name: "keep-errand",
  decide: (rule) => {
    const target = rule.foes.find((foe) => foe.id === rule.targetId);
    if (target === undefined) {
      return undefined;
    }
    const errand = relicErrand(rule) ?? ghostErrand(rule) ?? flagErrand(rule);
    if (errand === undefined) {
      return undefined;
    }
    const on = onErrand(rule, errand.at);
    return on.foes.includes(target) || pressed(on) ? undefined : errand.intent;
  },
};

export default keepErrand;
