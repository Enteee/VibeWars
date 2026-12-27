/**
 * `@vibewars/game-core` — pure game-domain primitives.
 *
 * Nothing in this package may import a renderer, a network library, a browser
 * API, or the system clock. Everything here must be deterministic and
 * unit-testable in isolation (see `docs/adr/0001-architecture.md`).
 */

export type { SimulationRng } from "./rng.js";
export { createRng, seedFromString } from "./rng.js";

export type { Vec2 } from "./vec2.js";
export * as Vec from "./vec2.js";
export { ZERO, length, normalize, vec2 } from "./vec2.js";

export {
  CLIMB_PACE,
  SHALLOW_WATER_PACE,
  clampInputDirection,
  clampToCircle,
  integrateMovement,
  type ClimbLook,
} from "./movement.js";

export {
  AREA_ADJACENT,
  AREA_EARSHOT,
  AREA_IN_THE_AREA,
  AREA_NEARBY,
  RANGE_COMPASS,
  RANGE_MELEE,
  RANGE_NATURE_RITUAL,
  RANGE_SPELL,
  SPAWN_BUBBLE_RADIUS,
} from "./distances.js";
export {
  nearestOnHull,
  teamBubble,
  teamBubbleDepth,
  teamBubbleOutline,
  type TeamBubble,
} from "./match/team-bubble.js";
export { beaconStrikeArea } from "./match/storm-stand.js";
export {
  isZoneSourceId,
  ZONE_KINDS,
  ZONE_RULES,
  zoneKindOfSource,
  zoneOffsetAt,
  zonePhaseAt,
  ZONE_TELEGRAPH_SECONDS,
  zoneReach,
  zonesHolding,
} from "./match/zones.js";
export type {
  MatchZone,
  ZoneKind,
  ZonePath,
  ZonePhase,
  ZoneRule,
  ZoneSchedule,
} from "./match/zones.js";

export type { BoundedPolygon, Polygon, Segment } from "./geometry.js";
export {
  boundPolygon,
  closestPointOnPolygon,
  pointInBoundedPolygon,
  pointInPolygon,
  polygonCentre,
  polygonSides,
  progressAlong,
} from "./geometry.js";
export {
  HARMFUL_NAV_TOLERANCES,
  MAX_HARMFUL_ZONE_POINTS,
  NAV_COPY_TOLERANCE,
  harmfulNavCopies,
  navCopy,
} from "./nav-copy.js";
export {
  buildLayeredNavGraph,
  buildNavGraph,
  costZone,
  createLayeredPathFinder,
  createPathFinder,
  dropOffEnds,
  isStandable,
  navGraphFor,
  minRampLength,
  nearestStandable,
  rampIsLinked,
  rampLength,
  usableDropOffs,
  HARMFUL_ZONE_COST,
  shallowWaterZones,
  walkCost,
  walkIsClear,
  type LayeredPathFinder,
  type NavGraph,
  type CostArea,
  type NavZone,
  type NavLayer,
  type NavTransition,
  type NavTeleport,
  type NavDropOff,
  type DropOffEnds,
  type PathFinder,
  type RouteWaypoint,
} from "./pathing.js";
export {
  circleIntersectsSegment,
  closestPointOnSegment,
  distancePointToSegment,
  distancePointToSegmentXY,
  distanceSegmentToSegment,
  distanceWithinRange,
  firstHit,
  hasLineOfSight,
  resolveCircleCircleCollision,
  resolveCircleSegmentCollision,
  segment,
  segmentsIntersect,
} from "./geometry.js";

export type {
  AttributeRules,
  CombatRules,
  CollisionRules,
  MovementRules,
  ResourceRules,
  Ruleset,
} from "./ruleset.js";
export {
  ADRENALINE_PER_STRIKE,
  FLASH_LOCKOUT_SECONDS,
  MINIMAL_GW_INSPIRED_PVP_V1,
} from "./ruleset.js";
export { adrenalineLossIn } from "./skills/adrenaline.js";

export type {
  AttributeDefinition,
  ProfessionDefinition,
  ProfessionId,
  SkillProfession,
} from "./professions.js";
export {
  PROFESSIONS,
  getAttribute,
  getProfession,
  primaryAttributeOf,
  skillProfessionName,
} from "./professions.js";

export type { AttributeAllocation, AttributeModifier } from "./attributes.js";
export {
  AttributeRankError,
  LARGEST_RANK_COST,
  MAX_ATTRIBUTE_RANK,
  MAX_EFFECTIVE_RANK,
  cumulativeCostForRank,
  effectiveRank,
  isAffordable,
  totalCost,
} from "./attributes.js";

export type { Character } from "./character.js";
export {
  CharacterValidationError,
  accessibleAttributeIds,
  primaryAttributeIds,
  validateCharacter,
} from "./character.js";

export * from "./equipment/index.js";

export { primaryAttributeEffect, type PrimaryAttributeEffect } from "./primary-attributes.js";

export type { BuildProblem, PlayerBuild, SkillBar } from "./build.js";
export {
  ONE_ELITE_PER_BAR,
  SKILL_BAR_SLOTS,
  attributeRanksOf,
  defaultBuildEquipment,
  equippableSkills,
  isProfessionId,
  parsePlayerBuild,
  toCharacter,
  validatePlayerBuild,
} from "./build.js";
export type { JoinLoadout, JoinRefusal } from "./join-loadout.js";
export { loadoutOf, resolveJoinLoadout } from "./join-loadout.js";
export {
  STARTER_BUILDS,
  pickBuildFrom,
  pickSoloFoeBuild,
  pickStarterBuild,
  soloFoeBuilds,
} from "./starter-builds.js";
export { ELITE_ZAISHEN_MAP, drawZaishen, zaishenMoraleBoost } from "./elite-zaishen.js";
export {
  ATTRIBUTE_IDS,
  decodeTemplateCode,
  encodeTemplateCode,
  looksLikeTemplate,
  type DecodeResult,
  type EncodeResult,
  type TemplateBuild,
} from "./template-code.js";
export {
  STARTER_TEAMS,
  pickStarterTeam,
  type StarterTeam,
  type StarterTeamMember,
} from "./starter-teams.js";
export { PLAYER_ADJECTIVES, PLAYER_NOUNS, randomPlayerName } from "./player-names.js";

export * from "./skills/index.js";

export type {
  MatchEndReason,
  MatchMode,
  MatchOutcome,
  MatchPhase,
  MatchRules,
  MatchScore,
  MatchStanding,
  TeamCount,
  TeamStanding,
} from "./match-rules.js";
export {
  ANNIHILATION_MATCH_RULES,
  CAPTURE_POINTS_MATCH_RULES,
  DEATH_PENALTY_PERCENT,
  DP_GRACE_AFTER_RES_SECONDS,
  GUILD_BATTLE_MATCH_RULES,
  KILL_COUNT_MATCH_RULES,
  KILL_MORALE_PERCENT,
  KING_OF_THE_HILL_MATCH_RULES,
  THREEFOLD_KEEP_MATCH_RULES,
  MATCH_IN_PROGRESS,
  HALLS_MATCH_RULES,
  HALL_SLOT_SECONDS,
  HALL_SLOT_WINDOW_SECONDS,
  hallSlotOpen,
  nextHallSlotMs,
  isHallsMode,
  MATCH_MODES,
  type HallsMode,
  MORALE_CEILING,
  MORALE_FLOOR,
  PRIEST_ANNIHILATION_MATCH_RULES,
  POINT_TICK_SECONDS,
  PRIEST_WAVE_SECONDS,
  CAPTURE_WAVE_SECONDS,
  FOE_RELIC_RUN_MATCH_RULES,
  RELIC_RUN_MATCH_RULES,
  TWO_TEAM_MODES,
  addPoint,
  emptyScore,
  evaluateMatch,
  moraleMaximum,
  teamIds,
} from "./match-rules.js";

export type {
  HeadlessFighter,
  HeadlessMatchOptions,
  HeadlessMatchResult,
} from "./tools/headless-match.js";
export { fighter, runHeadlessMatch } from "./tools/headless-match.js";
export type { BenchCrowd, BenchField, TickBench } from "./tools/tick-bench.js";
export { DENSE_FIELD, runTickBench, tickStats } from "./tools/tick-bench.js";

export { CREATURE_LOOKS, type CreatureLook } from "./creature-looks.js";
export type {
  Creature,
  CreatureKind,
  CompanionMode,
  CreatureOrder,
  GroundEffect,
  MatchLayers,
  MatchMapFields,
  CreatureSpecOptions,
  MatchSimulationOptions,
  Participant,
  ParticipantSpec,
  SkillRequest,
  StepResult,
  WeaponSetRequest,
  StartLine,
} from "./match/simulation.js";
export {
  countsForTeam,
  loadoutSpec,
  MAX_CREATURES,
  MAX_MAP_CREATURES,
  companionMode,
  creatureAuraRadius,
  creatureSpec,
  MAX_GROUND_EFFECTS,
  MatchSimulation,
  walkableAreas,
} from "./match/simulation.js";
export {
  deckBlocksSight,
  navRampRims,
  rampRims,
  UPHILL,
  type DeckFootprint,
  type Uphill,
} from "./match/layer-rules.js";
export { sightOn, wallsByLayer, type LayerWallSources } from "./match/sight-walls.js";
export { sharedLayeredNavGraph } from "./match/nav-cache.js";
export type { CorpseCandidate } from "./match/corpses.js";
export { isFreshCorpse, nearestFreshCorpse } from "./match/corpses.js";
export {
  MASTERLESS_TEAM,
  MINION_CAP_ATTRIBUTE,
  MINION_DEGENERATION_STEP_SECONDS,
  minionCap,
  minionDegenerationPips,
} from "./match/minions.js";
export type { CompanionSkill } from "./match/companions.js";
export { companionSkills, PET_DEATH_GRACE_SECONDS } from "./match/companions.js";
export { facingToward, spawnFacing } from "./match/facing.js";
export type { Shrine } from "./match/priest.js";
export { PRIEST_SKILL_ID, priestId } from "./match/priest.js";
export type { GuildLord } from "./match/guild-lord.js";
export type { CarriedObject, CarriedPlace, CarriedSpawn } from "./match/carried.js";
export { BUNDLE_REACH_UNITS, FLAG_STAND_ID, isCarriedObjectId } from "./match/carried.js";
export type { FlagField, FlagPlace, FlagState, StandState } from "./match/flags.js";
export { FLAG_MORALE_BOOST, STAND_HOLD_SECONDS, flagId, flagTeamOf } from "./match/flags.js";
export type {
  RelicCarry,
  RelicField,
  RelicOnScore,
  RelicPlace,
  RelicState,
  RelicTarget,
} from "./match/relics.js";
export type { Gate, GateBlocks, GateField, GateOpener } from "./match/gates.js";
export type { Breakable, BreakableField, BreakableState } from "./match/breakables.js";
export {
  breakableIdOf,
  breakableTargetId,
  callCandidateOf,
  isCallable,
} from "./match/breakables.js";
export type { CallCandidate } from "./match/breakables.js";
export { GATE_PLATE_REACH_UNITS, GATE_REOPEN_SECONDS } from "./match/gates.js";
export type { Switch, SwitchField, SwitchState } from "./match/switches.js";
export type {
  DeckHinge,
  SwitchedDeck,
  SwitchedDeckField,
  SwitchedDeckState,
} from "./match/switched-decks.js";
export type { Lift, LiftField, LiftPhase, LiftRun, LiftState } from "./match/lifts.js";
export { LEVER_LIFT_TRAVEL_SECONDS } from "./match/lifts.js";
export { SWITCH_COOLDOWN_SECONDS, switchIdOf, switchTargetId } from "./match/switches.js";
export type { Teleport, TeleportField, TeleportState } from "./match/teleports.js";
export { TELEPORT_COOLDOWN_SECONDS } from "./match/teleports.js";
export type { CapturePoint, CapturePointSite } from "./match/capture-points.js";
export {
  CAPTURE_REACH_UNITS,
  CAPTURE_SECONDS,
  GHOST_PIPS,
  MAX_PIPS,
  onCapturePoint,
} from "./match/capture-points.js";
export { relicId, relicTeamOf } from "./match/relics.js";
export type { AltarState } from "./match/altar.js";
export type { GhostField, GhostLevel, GhostSpawn } from "./match/ghost.js";
export { CLAIM_SKILL_ID, ghostId, ghostSpec, isGhostId, onHill } from "./match/ghost.js";
export { GUILD_LORD_HEALTH, guildLordId, guildLordLossCap } from "./match/guild-lord.js";
export type { CritterTemplate } from "./match/critters.js";
export { RAT, critterSpec } from "./match/critters.js";
export type { BaseGuard, GuardRole } from "./match/guards.js";
export { GUARD_ROLE_IDS, GUARD_ROLES, guardId } from "./match/guards.js";
export type { IntentRefusal, MatchIntent } from "./match/apply-intent.js";
export { applyIntent } from "./match/apply-intent.js";
export { MAX_CATCHUP_SECONDS, drainAccumulator } from "./match/accumulator.js";

export type {
  CombatCause,
  CombatLogEntry,
  CombatTally,
  MatchTallyRow,
} from "./match/combat-log.js";
export { CombatMeter, MatchTally, tallyCombat } from "./match/combat-log.js";
export type {
  ChartEvent,
  ChartObjective,
  ChartSeries,
  MatchChartResult,
  MatchChartState,
} from "./match/match-chart.js";
export { EVENT_CAPS, MatchChart, SAMPLE_CAP, samplePeriod } from "./match/match-chart.js";
export { creatureSummonerOf } from "./match/creature-id.js";

export type {
  Behaviour,
  BehaviourContext,
  BehaviourCursor,
  BehaviourIntent,
  Reaction,
  Targeting,
} from "./match/behaviour.js";
export {
  BOT_REACTION,
  createCursor,
  decide,
  INSTANT_REACTION,
  nearestLiving,
  resolveTargeting,
} from "./match/behaviour.js";
export { isSpikeSkill } from "./match/bot/skill-intent.js";
export { LEVER_WORTH_UNITS } from "./match/bot/rules/levers.js";

export type {
  TrainingDummy,
  TrainingKnob,
  TrainingMechanic,
  TrainingScenario,
} from "./match/training-scenarios.js";
export {
  getTrainingScenario,
  PLAYER_TEAM,
  scenarioParticipants,
  TRAINING_SCENARIOS,
} from "./match/training-scenarios.js";
