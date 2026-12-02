import {
  BONE_FIEND,
  BONE_HORROR,
  BONE_MINION,
  FLESH_GOLEM,
  JAGGED_HORROR,
  SHAMBLING_HORROR,
  VAMPIRIC_HORROR,
  creatureSpec,
  vec2,
  type CreatureTemplate,
  type MatchSimulation,
  type ParticipantSpec,
  type Vec2,
} from "@vibewars/game-core";

/**
 * The tutorial's band of minions (#4554, #4586): the dead that rise from
 * the holy hall's floor as its lever is pulled, follow the tutor through
 * its teleporter and fight beside the pair at the front.
 */

/** How far apart the band's bodies rise, in its two rows of four. */
const BAND_SPACING = 26;
/** How far behind the tutor the band's first row stands (#4580): clear of its body. */
const BAND_BEHIND = 40;
/** The Death Magic the band's numbers are read at: a strong necromancer's. */
const BAND_DEATH_MAGIC = 12;

/** The band's minions (#4554), by look: what a body of it is, and what the front adds again. */
export type BandMinion =
  | "flesh-golem"
  | "bone-fiend"
  | "bone-horror"
  | "vampiric-horror"
  | "bone-minion"
  | "shambling-horror"
  | "jagged-horror";

const BAND_TEMPLATES: Readonly<Record<BandMinion, CreatureTemplate>> = {
  "flesh-golem": FLESH_GOLEM,
  "bone-fiend": BONE_FIEND,
  "bone-horror": BONE_HORROR,
  "vampiric-horror": VAMPIRIC_HORROR,
  "bone-minion": BONE_MINION,
  "shambling-horror": SHAMBLING_HORROR,
  "jagged-horror": JAGGED_HORROR,
};

/** Whether `look` is one of the band's. */
function isBandMinion(look: string): look is BandMinion {
  return Object.hasOwn(BAND_TEMPLATES, look);
}

/** The band as it rises in the holy hall (#4554, #4586): eight bodies, in this order. */
export const BAND: readonly BandMinion[] = [
  "flesh-golem",
  "bone-fiend",
  "bone-horror",
  "vampiric-horror",
  "bone-minion",
  "bone-minion",
  "shambling-horror",
  "jagged-horror",
];

/**
 * `count` spots behind `at`, in rows of four across `away`: where the
 * band stands as it arrives at the front (#4580). Its first row is
 * `BAND_BEHIND` back along `away`, a unit vector off the foe, so no body
 * boxes in the one at `at`.
 */
export function bandRows(at: Vec2, away: Vec2, count: number): readonly Vec2[] {
  const across = vec2(-away.y, away.x);
  return Array.from({ length: count }, (_, k) => {
    const back = BAND_BEHIND + Math.floor(k / 4) * BAND_SPACING;
    const side = ((k % 4) - 1.5) * BAND_SPACING;
    return vec2(at.x + away.x * back + across.x * side, at.y + away.y * back + across.y * side);
  });
}

/**
 * The band's bodies (#4554), `kinds` in order, each on its spot of
 * `spots` on `layer`: no one's, on the player's team, each following
 * `leaderId` and fighting what it fights. Unowned on a real team, they do
 * not rot (`creaturePips`): the tutorial has no necromancer to keep them up.
 */
export function minionBand(
  spots: readonly Vec2[],
  layer: number,
  leaderId: string,
  kinds: readonly BandMinion[] = BAND,
): readonly ParticipantSpec[] {
  return kinds.map((kind, k) => {
    const at = spots[k];
    if (at === undefined) {
      throw new Error(`no spot for the band's ${String(k + 1)}th body`);
    }
    return creatureSpec(BAND_TEMPLATES[kind], {
      id: `band/${String(k)}`,
      team: 0,
      ownerId: undefined,
      leaderId,
      facing: 0,
      skillId: undefined,
      at,
      layer,
      ranks: new Map([["necromancer.death-magic", BAND_DEATH_MAGIC]]),
      companion: false,
      summonedAtTick: 0,
    });
  });
}

/**
 * The band still standing (#4554), by look: each living body unowned on
 * the player's team that follows `leaderId`, a Jagged Horror risen from a
 * fallen Shambling Horror's place among them.
 */
export function bandSurvivors(
  simulation: MatchSimulation,
  leaderId: string,
): readonly BandMinion[] {
  return [...simulation.participants()].flatMap(({ creature, combatant }) =>
    creature?.leaderId === leaderId &&
    creature.ownerId === undefined &&
    !combatant.dead &&
    isBandMinion(creature.look)
      ? [creature.look]
      : [],
  );
}
