import type { MatchSimulation } from "@vibewars/game-core";
import {
  ATTRIBUTE_IDS,
  getSkill,
  resolveMagnitudeAtRanks,
  type SimulationRng,
  type StatusId,
} from "@vibewars/game-core";

/**
 * The Blessing of the shrine (#4553): what the tutorial's holy chamber
 * gives the player's team once its relic is on the shrine. Each blessed
 * body holds `BLESSING_HELD` enchantments of `BLESSING_POOL`, all
 * different; one that ends is replaced at once by another.
 */

/** Each enchantment of the pool, and the skill whose cast it is: its duration is that skill's. */
interface Blessing {
  readonly statusId: StatusId;
  readonly skillId: string;
}

/**
 * The pool (#4553, architect's pick). Armor of Earth's is `armor-boost`,
 * which slows its bearer: Stoneflesh Aura, the other earth enchantment,
 * stands in for it.
 */
export const BLESSING_POOL: readonly Blessing[] = [
  { statusId: "healing-breeze", skillId: "monk.healing-breeze" },
  { statusId: "vigorous-spirit", skillId: "monk.vigorous-spirit" },
  { statusId: "protective-spirit", skillId: "monk.protective-spirit" },
  { statusId: "shield-of-regeneration", skillId: "monk.shield-of-regeneration" },
  { statusId: "aegis", skillId: "monk.aegis" },
  { statusId: "guardian", skillId: "monk.guardian" },
  { statusId: "holy-haste", skillId: "monk.holy-haste" },
  { statusId: "windborne-speed", skillId: "elementalist.windborne-speed" },
  { statusId: "stoneflesh-aura", skillId: "elementalist.stoneflesh-aura" },
  { statusId: "ether-renewal", skillId: "elementalist.ether-renewal" },
  { statusId: "mystic-regeneration", skillId: "dervish.mystic-regeneration" },
  { statusId: "ghostly-haste", skillId: "ritualist.ghostly-haste" },
];

/** How many of the pool a blessed body holds at once. */
export const BLESSING_HELD = 4;

/** Who a blessing is from: the shrine, nobody in the match. The effect tooltip names it. */
export const SHRINE_SOURCE = "shrine";

/** Every attribute at rank 12: what each blessing's numbers are read at. */
export const BLESSING_RANKS: ReadonlyMap<string, number> = new Map(
  Object.keys(ATTRIBUTE_IDS).map((attributeId) => [attributeId, 12]),
);

/** How long `statusId`'s blessing lasts: its skill's duration at rank 12. */
function blessingSeconds({ statusId, skillId }: Blessing): number {
  const skill = getSkill(skillId);
  if (skill === undefined) {
    throw new Error(`no skill ${skillId}`);
  }
  for (const effect of skill.effects) {
    if (effect.kind === "apply-status" && effect.statusId === statusId) {
      return resolveMagnitudeAtRanks(effect.durationSeconds, BLESSING_RANKS);
    }
  }
  throw new Error(`${skillId} puts no ${statusId} on`);
}

/** Each blessing, and its duration, read once. */
const TIMED: readonly { readonly statusId: StatusId; readonly seconds: number }[] =
  BLESSING_POOL.map((blessing) => ({
    statusId: blessing.statusId,
    seconds: blessingSeconds(blessing),
  }));

/**
 * What to put on a body that holds `held` of the pool, so that it holds
 * `BLESSING_HELD`, all different: none of those it holds, each drawn from
 * `rng`, so one seed draws the same.
 */
export function blessingStep(
  held: readonly StatusId[],
  rng: SimulationRng,
): readonly { readonly statusId: StatusId; readonly seconds: number }[] {
  const free = TIMED.filter(({ statusId }) => !held.includes(statusId));
  const drawn: (typeof TIMED)[number][] = [];
  for (let count = held.length; count < BLESSING_HELD && free.length > 0; count += 1) {
    drawn.push(...free.splice(rng.nextInt(0, free.length), 1));
  }
  return drawn;
}

/** The pool's enchantments `id` holds, as the simulation has it. */
export function heldBlessings(simulation: MatchSimulation, id: string): readonly StatusId[] {
  const statuses = simulation.get(id)?.combatant.statuses;
  return statuses === undefined
    ? []
    : BLESSING_POOL.map(({ statusId }) => statusId).filter((statusId) => statuses.has(statusId));
}

/**
 * Keeps each living one of `ids` blessed: a body that holds fewer than
 * `BLESSING_HELD` of the pool is given the rest, from the shrine. A dead
 * one is given nothing.
 */
export function bless(
  simulation: MatchSimulation,
  ids: Iterable<string>,
  rng: SimulationRng,
): void {
  for (const id of ids) {
    const body = simulation.get(id);
    if (body === undefined || body.combatant.health <= 0) {
      continue;
    }
    for (const { statusId, seconds } of blessingStep(heldBlessings(simulation, id), rng)) {
      simulation.afflict(id, statusId, seconds, SHRINE_SOURCE, BLESSING_RANKS);
    }
  }
}

/** Keeps every living body of `team` blessed (#4553), one that joins later from its first frame. */
export function blessTeam(simulation: MatchSimulation, team: number, rng: SimulationRng): void {
  const members = [...simulation.participants()]
    .filter(({ combatant }) => combatant.team === team)
    .map(({ id }) => id);
  bless(simulation, members, rng);
}

/** Who wears the blessing's ring (#4553): each living body that holds any of the pool. */
export function blessedBodies(simulation: MatchSimulation): readonly {
  readonly position: { readonly x: number; readonly y: number };
  readonly layer: number;
}[] {
  return [...simulation.participants()].filter(
    ({ id, combatant }) => combatant.health > 0 && heldBlessings(simulation, id).length > 0,
  );
}
