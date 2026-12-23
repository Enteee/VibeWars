import Phaser from "phaser";

import type { MapAtmosphere, MapBounds, MapData, MapLighting } from "@vibewars/game-maps/schema";
import type { CombatMessage } from "@vibewars/game-session";

import {
  GATE_PLATE_REACH_UNITS,
  getSkill,
  isWeaponId,
  zoneOffsetAt,
  zonePhaseAt,
  polygonCentre,
  pointInPolygon,
  TELEPORT_COOLDOWN_SECONDS,
  type CreatureLook,
  type Vec2,
} from "@vibewars/game-core";

import { now } from "../capture-clock.js";
import { t } from "../i18n/index.js";
import { taggedName } from "../ui/bot-tag.js";
import { nameplateName, playerLabelText, signetUrl } from "../ui/player-label.js";
import { loadEliteMoments } from "../ui/display-section.js";
import { prefersReducedMotion } from "../ui/recharge-overlay.js";
import {
  BODY_EDGE,
  DEAD_COLOUR,
  EMPTY_SNAPSHOT,
  EXPLOITED_CORPSE_COLOUR,
  NAMEPLATE_SIGNET_SIZE,
  SHRINE_RADIUS,
  areaFlashAlpha,
  bodyGlyphLayout,
  decayAreaFlashes,
  decayBeaconBolts,
  beaconBoltAlpha,
  beaconBoltPoints,
  decaySwingFlashes,
  floatingTextY,
  healthFraction,
  nameShown,
  nameTagBox,
  SPIRIT_RING_WIDTH,
  spiritRingAlpha,
  nameplateLayout,
  isStackedFigure,
  wearsFigureBadge,
  ACTOR_RADIUS,
  bodyTall,
  figureTall,
  overheadRise,
  placeFloatingText,
  signetTextureKey,
  swingFlashAlpha,
  SKILL_ARC_WIDTH,
  markedForTeam,
  teamColour,
  type AreaFlash,
  type NameplateLayout,
  type Rect,
  type BeaconBolt,
  type SwingFlash,
  isDoor,
  isBreakableWall,
  lyingMiddle,
  recordBody,
  selfLayer,
} from "./arena-snapshot.js";
import {
  CHARACTER_BANDS,
  characterBand,
  DROP_FALL_SECONDS,
  easeElevation,
  fallLift,
  elevationOf,
  renderOrder,
  FIGURE_DEPTH_SPAN,
  type RenderItem,
} from "./render-order.js";
import {
  STACK_BADGE_FILL,
  STACK_BADGE_RIM,
  STACK_SHADOW_ALPHA,
  bucketFacing,
  knockdownBlend,
  lyingShadow,
  stackBadge,
  headingBucket,
  stackOverheadRise,
  limpDip,
  stackPose,
  type StackPoseState,
  stepTurn,
  type AttackPose,
  type StackPose,
  type StackTurn,
} from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";
import {
  STACK_BAKE_RADIUS,
  STACK_BAKE_SCALE,
  StackAtlas,
  type AtlasContext,
  type BodyStackLook,
  type CapeFrame,
  type StackFrame,
  type StackLook,
} from "./stack-atlas.js";
import { runInSteps, type Schedule, type Warmup } from "./warmup.js";
import {
  ARENA_BACKGROUND,
  BRIDGE_DUST_LOOK,
  DECK_LIP,
  pitFloor,
  pitLip,
  pitRampPalette,
  pitWall,
  tunnelMouth,
  TUNNEL_MOUTH_STEPS,
  WALL_STROKE,
  arenaPalette,
  type ArenaPalette,
  breakableLook,
  type BreakableLook,
  type DecorColours,
  materialsOf,
  WATER_LOOK,
  SWITCH_MARK_LOOK,
} from "./arena-palette.js";
import {
  trackAlt,
  type AltTracker,
  CREATURE_PATH,
  WALL_HEIGHT,
  deckCovers,
  deckHeldBy,
  deckSideLow,
  shapeOutline,
  southFacingEdges,
  sweptEdges,
  standingDraw,
  liftAt,
  occludersOf,
  overhangAt,
  pickSurface,
  mouthBands,
  type PitMouth,
  mouthShadow,
  pitDrawing,
  pitLipBands,
  pitRim,
  openEdges,
  sharedDeckEdge,
  besideDropOff,
  brokenLip,
  rampDrawing,
  rampFrame,
  RING_PATH,
  traceHiddenOutline,
  seenFrom,
  tunnelCoverBox,
  tunnelCoverPieces,
  boxWithout,
  segmentInBox,
  tunnelFloor,
  tunnelOutline,
  visibleTunnelOutlines,
  fadeTunnelOutline,
  tunnelsHolding,
  traceHiddenPolyline,
  hiddenAt,
  type Occluder,
} from "./layer-surfaces.js";
import {
  ARENA_ATLAS_JSON,
  ARENA_ATLAS_SVG,
  bodyProfessionFrame,
  creatureFrame,
  groundFrame,
  professionFrame,
  projectileFrame,
  projectileTeamFrame,
  SHOT_GLOW_FRAME,
  skillTypeFrame,
  type AtlasMap,
} from "./arena-atlas.js";
import {
  MatchClock,
  projectileHeading,
  projectileLanding,
  type RenderableProjectile,
  projectileLayer,
  projectilePosition,
  projectileCore,
  projectileTrail,
  LINE_SHADOW,
  LINE_SHADOW_SPRITES,
  SHOT_CORE_COLOUR,
  SHOT_GLOW,
  SHOT_GLOW_ALPHA,
  SHOT_GLOW_RADIUS,
  SHOT_SHADOW,
  type ShotDot,
  type TrailDot,
  shotFadeAlpha,
} from "./projectiles.js";
import {
  FRAME_GAP_MAX,
  NO_COVER,
  frameClock,
  snapView,
  type CameraView,
  type Cover,
} from "./camera-rig.js";
import { edgeMarkers, type EdgeMarker, type EdgeShrine, type EdgeThing } from "./edge-markers.js";
import {
  decayWalkMarker,
  walkMarkerAlpha,
  walkMarkerAt,
  walkMarkerTicks,
  type WalkMarker,
} from "./walk-marker.js";
import { deckVignetteTops, tunnelVignetteCovers, Vignette } from "./vignette.js";
import { clipDecor, wallDecorFace } from "./wall-decor.js";
import { wholeScreenPasses } from "./whole-screen-passes.js";
import { weaponMarkLayout, weaponTipAt } from "./weapon-mark.js";
import {
  AttackClock,
  REST_FRAME,
  attackPose,
  heldFrame,
  shownFrame,
  type AttackFrame,
  type CastBeat,
} from "./attack-clock.js";
import { HeldAtlas, type HeldFrame } from "./held-atlas.js";
import {
  HELD_DISPLAY_BOOST,
  HELD_ITEMS,
  heldSprites,
  heldTip,
  type HeldBody,
} from "./held-pose.js";
import {
  CAST_GLOW_CORE,
  CAST_GLOW_CORE_LIFT,
  CAST_MOTE_RING,
  castGlow,
  castMotes,
} from "./cast-beats.js";
import {
  emitImpactSparks,
  impactMarks,
  mergeImpacts,
  type Impact,
  type ParticleBurst,
} from "./body-impacts.js";
import { FAVOR_DROP_SECONDS, paintFavorDrop, type FavorDrop } from "./favor-drops.js";
import { MINION_BLOW_SECONDS, paintMinionBlow, type MinionBlow } from "./minion-blows.js";
import {
  ARRIVE_SECONDS,
  arrivalLook,
  BINDING_LOOK,
  BURST_SECONDS,
  burstBounds,
  CRUMBLE_SECONDS,
  LAND_SECONDS,
  landBounds,
  type LandBody,
  LINKS_SECONDS,
  LIT_SECONDS,
  paintArrivalAsh,
  paintCrumble,
  paintRestorationBurst,
  paintSnapped,
  paintSpiritGround,
  paintSpiritLand,
  paintSpiritMark,
  paintWindAsh,
  type RestorationBurst,
  type SpiritFrame,
  type SpiritSeen,
  spiritBounds,
  spiritChanges,
  type SpiritShot,
  urnOf,
  WIND_FADE_SECONDS,
  WIND_SECONDS,
  windLook,
} from "./spirit-bindings.js";
import {
  type BurstUrn,
  type DestructionBurst,
  paintBlownLid,
  paintDestructionBurst,
  paintSpiritTurn,
  SHARDS_SECONDS,
  turnBounds,
  turnLook,
} from "./spirit-channel.js";
import {
  type CollarBody,
  collarBounds,
  CONSUMED_SECONDS,
  paintCollarSpring,
} from "./spirit-hexes.js";
import {
  type LifeBurst,
  lidUrnOf,
  paintLifeRain,
  paymentCrumble,
  RAIN_SECONDS,
} from "./spirit-menders.js";
import type { RainUrn } from "./spirit-mend-vocab.js";
import { stagHalo } from "./stack-spirits.js";
import {
  ARRIVAL_SECONDS,
  arrivalOpen,
  KILLED_END_SECONDS,
  paintArrivalMotes,
  paintArrivalRing,
  paintKilledEnd,
  paintPlainEnd,
  PLAIN_END_SECONDS,
} from "./steel-rituals.js";
import {
  conditionMarks,
  cuePhase,
  figureCueMarks,
  hangFromBody,
  isDiscCue,
  placeFigureMark,
  type FigureCue,
} from "./body-conditions.js";
import {
  addShoutMarks,
  chevronAlpha,
  decayShoutMarks,
  SHOUT_COLOUR,
  SHOUT_RING_WIDTH,
  shoutChevron,
  shoutRingRadius,
  type ShoutMark,
} from "./shout-marks.js";
import {
  addEliteSigils,
  anyInView,
  decayEliteSigils,
  EliteMoments,
  paintEdgeGlow,
  paintEliteSigil,
  sigilReach,
  type EliteCast,
  type EliteSigil,
} from "./elite-moments.js";
import {
  ENCHANTMENT_COLOUR,
  ENCHANT_MOTES,
  HEX_COLOUR,
  HEX_HALO_BROKEN,
  HEX_HALO_SIDES,
  HEX_HALO_WIDTH,
  STANCE_COLOUR,
  STANCE_STREAKS,
  STREAK_WIDTH,
  bodyRings,
  dashedRing,
  disenchanted,
  enchantMote,
  enchantmentsOf,
  firstConditionOf,
  hexHalo,
  hexHaloCorner,
  hexHaloTurn,
  CURSE_MARK_SIDES,
  CURSE_MARK_WIDTH,
  curseMarkCorner,
  invulnerableAlpha,
  invulnerableRing,
  stanceStreak,
  type Mote,
  type RingArc,
  type Streak,
} from "./body-rings.js";
import {
  CAPE_HANGING,
  capeDrawState,
  capeJumped,
  capeOver,
  newCapeMotion,
  reprimeCapeMotion,
  stepCapeMotion,
  type CapeDrawState,
  type CapeMotion,
} from "./cape-motion.js";
import { CREATURE_ARMS } from "./creature-arms.js";
import {
  DEAD_DASH,
  DEAD_GAP,
  RING_CASING,
  SPIRIT_CORE,
  SPIRIT_CORE_SCALE,
  SPIRIT_GREEN,
  SPIRIT_RIM_WIDTH,
  TICK_EDGE,
  creatureOrnament,
  creatureOutline,
  creatureTick,
  dashes,
  isSpiritLook,
  spiritBob,
  spiritWisp,
  type OrnamentColour,
} from "./creature-shape.js";
import { CAST_BADGE_SIZE, CAST_BAR_RISE, castBadgeLayout } from "./cast-badge.js";
import {
  PING_HEAD_RADIUS,
  PING_PIN_HEIGHT,
  callChevron,
  pingRing,
  type RenderablePing,
} from "./call-marks.js";
import {
  FLAG_PICK_RADIUS,
  STAND_RADIUS,
  recordFlag,
  recordStand,
  recordSwitch,
  type Team,
  type RenderableGate,
  type RenderableSwitch,
  type RenderableTeleport,
  type RenderableFlag,
} from "./flag-objects.js";
import {
  GOAL_MARK_GOLD,
  goalMarkCommands,
  goalMarkFade,
  traceHiddenGoalMark,
  type GoalMark,
} from "./goal-mark.js";
import {
  spawnBubbleCommands,
  spawnBubbleContact,
  spawnBubbleFade,
  type SpawnBubble,
} from "./spawn-bubble.js";
import {
  GROUND_ART_LOOK,
  GROUND_DASH,
  GROUND_GAP,
  GROUND_ICON_SIZE,
  GROUND_STROKES,
  GROUND_STROKE_WIDTH,
  WARD_DOME_COLOUR,
  WARD_HIGHLIGHT_ALPHA,
  artEdgeAlpha,
  groundArt,
  groundIconAt,
  groundLook,
  groundMotion,
  overlapsOf,
  poolBreath,
  stackedPoolAlpha,
  swirl,
  wisp,
  type Swirl,
  type Wisp,
} from "./ground-effect-look.js";
import {
  DOME_LAYERS,
  FIRE_GLOW_RINGS,
  FLAME_LAYERS,
  domeHighlight,
  domeLayer,
  flameDisc,
  fireGlowRing,
  flameTongues,
  type DomeLayer,
  type FlameDisc,
  type FlameTongue,
  type GlowRing,
} from "./ground-effect-art.js";
import {
  DEATH_SECONDS,
  DUST_SECONDS as DEATH_DUST_SECONDS,
  DUST_SPECKS,
  RESPAWN_COLUMN_HEIGHT,
  RESPAWN_COLUMN_SECONDS,
  RESPAWN_SECONDS,
  FLASH_SECONDS,
  decayReactions,
  deathProgress,
  dustSpeck,
  flashAmount,
  mixColour,
  respawnColumnAlpha,
  respawnMotesBy,
  respawnRing,
  respawnScale,
  risingIds,
  slideOffset,
  startRespawns,
  startReaction,
  type BodyDeath,
  type BodyFlash,
  type BodyRespawn,
} from "./body-reactions.js";
import { lyingPose } from "./lying-pose.js";
import type { TutorialProp } from "./tutorial-props.js";
import { blessingRingCommands, chamberCommands } from "./chamber-art.js";
import {
  cullToView,
  drawnInView,
  grownBy,
  overlaps,
  StaticGraphicsCull,
  viewOf,
  type Box,
} from "./graphics-cull.js";
import { layerZoom, mapLayerChanged, type MapLayer } from "./map-layer.js";
import { shakeIfSeen } from "./camera-shake.js";
import {
  playsAtCaster,
  strikeSourceId,
  type DiseaseRun,
  type SignatureStrike,
  type SpiritPayment,
} from "./combat-feedback.js";
import {
  areaArtOf,
  castCorpses,
  closestMinion,
  exploitedBy,
  onBodyOf,
  pulsesBetween,
  pulseTimes,
  signatureOf,
  stepOf,
  strikeSeen,
  type GroundAuraArt,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type ProjectileArt,
  type ProjectileFrame,
  type Shake,
  type SpiritBodyArt,
  type SpiritBodyFrame,
} from "./skill-signatures.js";
import { OnBodyEnds } from "./on-body-ends.js";
import {
  isRisenLook,
  paintRot,
  RISEN_LOOKS,
  riseDelays,
  risenChanges,
  rotDrips,
  type RisenArt,
  risenLeft,
  struckBody,
  type RisenSeen,
} from "./dark-risen.js";
import {
  boundTo,
  creatureTurns,
  EYE_SECONDS,
  eyeBounds,
  eyeOpen,
  eyesAbove,
  eyesAfter,
  gazeBounds,
  paintEye,
  paintGaze,
  skullOf,
} from "./dark-verata.js";
import { lockBounds, paintCopyTravel, paintLocks, TRAVEL_SECONDS } from "./arcane-locks.js";
import { SkillLocks } from "./skill-locks.js";
import { BackfireBeats, GuardBeats, SpentEnds, TurnBeats } from "./guard-beats.js";
import { matchCreatureLooks } from "./match-creature-looks.js";
import {
  LightingPass,
  litOverhangColours,
  litStructurePalette,
  baseTint,
  structureTint,
} from "./lighting-pass.js";
import {
  bodyUnder,
  overhangAlpha,
  paintOverhang,
  paintStoneRim,
  type OverhangCover,
  type OverhangPainter,
} from "./overhang-art.js";
import {
  animatedDecor,
  decorCommands,
  decorOutline,
  decorShadow,
  wallDecor,
  tallDecor,
  type DecorCommand,
  type MapDecor,
} from "./decor-art.js";
import { altarBase, altarGround, altarOccluders, altarTop } from "./altar-art.js";
import {
  STAND_HEIGHT,
  flagArt,
  standBase,
  standGround,
  standOccluders,
  standTop,
  type FlagArt,
} from "./flag-art.js";
import { burstRing, glowDisc, shapeMark } from "./objective-art.js";
import {
  rezShrineBase,
  rezShrineGround,
  rezShrineOccluders,
  rezShrineTop,
} from "./rez-shrine-art.js";
import { shrineGround, shrineOccluders, shrinePlinth, shrineVessel } from "./shrine-art.js";
import {
  paintWalkAir,
  paintWalkGround,
  WALK_SECONDS,
  walkBounds,
  type DiseaseWalk,
} from "./dark-chills.js";
import { DECOR_TEXTURE_SCALE, DecorTextureKeys, decorBounds, packDecor } from "./decor-bake.js";
import {
  DECK_ART,
  FADING_TOP_LOOKS,
  SWITCHED_DECK_ART,
  TRANSITION_ART,
  deckLookColours,
  deckPalette,
  deckTile,
  stairLook,
  transitionPalette,
  type DeckFrame,
} from "./structure-art.js";
import {
  EVERYWHERE,
  clipToBox,
  clippedPainter,
  coverPieces,
  liftedCovers,
  outlineArea,
  splitZones,
  wallPieces,
  type CoverPiece,
  type TunnelCoverBox,
  type WallPiece,
} from "./cover-pieces.js";
import { LIFT_AT_REST, liftFrame, liftPlatform, liftShaft, type LiftFrame } from "./lift-art.js";
import { paintDeckShadows, sunShadowOffset } from "./shadow-geometry.js";
import { fullLightingAsked, rendererName, softwareRenderer } from "./software-gl.js";
import { passEnd, passStart } from "./pass-timing.js";
import { FootstepTrails, auraOf, paintAura, paintMotes } from "./cosmetic-ground.js";
import { swingRibbon, sweepRound } from "./cosmetic-trail.js";
import {
  dissolveStyleOf,
  fallSeconds,
  paintStyle,
  returnSeconds,
  spawnStyleOf,
} from "./cosmetic-reactions.js";
import { LIGHT_MARK_ART, lightMarkKey } from "./light-mark.js";
import { SWITCH_MARK_ART, leverRisen, leverThrown, switchMarkKey } from "./switch-mark.js";
import {
  paintArrival,
  paintTeleportEntry,
  paintTeleportExit,
  paintTeleportReady,
} from "./teleport-mark.js";
import { dotsAlong, switchFlashAlpha, switchLinkAlpha } from "./switch-link.js";
import {
  GATE_ART,
  gateCentre,
  type GateSeen,
  gatePalette,
  observeGate,
  paintGateTeamMark,
  paintPlate,
  type GatePainter,
} from "./gate-mark.js";
import { paintStatue } from "./statue-mark.js";
import { StatusRenewals } from "./status-renewals.js";
import { paintTarget } from "./target-mark.js";
import {
  BARRIER_ART,
  BREAK_SECONDS,
  BRIDGE_DUST_SECONDS,
  BREAKABLE_ART,
  breakablePalette,
  CHIP_SECONDS,
  crackNetwork,
  type CrackNetwork,
  crackTip,
  DUST_SECONDS,
  paintBridgeDust,
  paintChips,
  paintDust,
  type StonePainter,
  tumbleChunks,
  type TumbleChunk,
} from "./breakable-mark.js";
import {
  breakableBarAnchor,
  breakableHealthFraction,
  breakableSeed,
  type BreakableSeen,
  CRACK_GROW_SECONDS,
  crackReveal,
  drawnReveal,
  observeBreakable,
  recordBreakable,
  type RenderableBreakable,
} from "./breakable-objects.js";
import type { DrawnClickable } from "./pick.js";
import {
  BODY_LIGHT_FLOOR,
  FIRE_LIGHT_COLOUR,
  bodyTintOf,
  lightAt,
  multiplyColour,
  shadedBodyTint,
  steadyLighting,
  type LightSample,
} from "./lighting-model.js";
import { WATER_ART, waterArtKey, type WaterPainter } from "./water-painter.js";
import { waterPieces, waterShapeOf, type WaterPiece, type WaterShape } from "./water-shape.js";
import { WaterFx, paintWaterFx, type WaterAt } from "./water-fx.js";
import {
  SPIRE_LOOK,
  ZONE_EDGE_WIDTH,
  ZONE_LOOK,
  strikeEdgeScale,
  zoneFillAlpha,
  zoneRinged,
} from "./zone-look.js";
import {
  HAZARD_ART,
  hazardKindOf,
  pathMotionAt,
  phaseProgressAt,
  zoneMarksBox,
} from "./hazard-marks.js";
import {
  OUTSIDE_TILE,
  outsideCover,
  outsideFrame,
  paintOutsideEdge,
  paintOutsideTile,
  type OutsidePainter,
} from "./outside-land.js";
import { groundBaker, type GroundRequest } from "./texture-pack/ground-bake.js";
import { zoneMaterialKey, type ZoneBake, type ZoneMaterialArt } from "./zone-material.js";
import { shoreMaterialOf, zoneMaterialOf } from "./zone-material-art.js";
import {
  groundTextures,
  type GroundTextures,
  type SurfaceTile,
} from "./texture-pack/ground-textures.js";
import { TILE } from "./texture-pack/materials.js";
import { CombatParticles } from "./combat-particles.js";
import { boxOfPoints, faceShades, stencilSteps, type DrawnWall } from "./wall-tops.js";
import { withZoneLights } from "./zone-light.js";
import { shownFill } from "./cell-cover.js";
import {
  AtmosphereParticles,
  fogArtOf,
  paintFog,
  paintParticle,
  paintShaft,
  paintVent,
  paintWeatherWash,
  shaftBox,
  ventBox,
  type AtmospherePainter,
  type FogArt,
} from "./atmosphere.js";
import { fogTintOf } from "./ascent-act.js";
import { fillDisc, strokeDisc } from "./disc.js";
import { dashedCircle } from "./dashed-circle.js";
import {
  liquidOf,
  paintZoneMotion,
  zoneArtOf,
  zoneGroundAlpha,
  CAUSTICS_FRAGMENT,
  ZONE_CAUSTICS,
  type ZoneArt,
  type ZoneMotionPainter,
} from "./zone-painter.js";
import { screenPx, screenSized } from "./screen-text.js";
import {
  BODY_EDGE_WIDTH,
  SELF_RIM,
  formAuraBreath,
  paintBodyMarks,
  paintFormAura,
  paintFigureGround,
  paintStandingBody,
  type EmblemFrameLook,
  type Painter,
  type StandingBody,
  type WornCape,
} from "./body-painter.js";
import type { Point } from "./weapon-mark-geometry.js";
import { CANVAS_FONT } from "./canvas-font.js";
import type { Environment2 } from "./environment/env2.js";
import type { EnvironmentLayer } from "./environment/environment-layer.js";
import type { MapCost } from "./frame-timing.js";
import { uploadCanvasRect } from "./canvas-rect-upload.js";
import { installConvexFillPath } from "./convex-fill-path.js";
import { characterGrip, heldAtGrips } from "./character/atlas.js";
import {
  CHARACTER_DEFINITIONS,
  bodyDefinition,
  type CharacterDefinitions,
  weaponDrawing,
} from "./character/registry.js";
import { professionGlyphTint } from "./profession-colours.js";
import type {
  ArenaSnapshot,
  FloatingText,
  RenderableActor,
  RenderableGroundEffect,
  RenderableWall,
  RenderableShape,
  MapStructure,
  MapWater,
  MapZone,
} from "./arena-snapshot.js";

/**
 * Minimal geometric renderer (brief §20's visual language).
 *
 * This scene is a *view*. It reads a snapshot and draws it; it never
 * decides anything about the game (brief §41). The snapshot shape and its
 * pure helpers live in `arena-snapshot.ts`, which has no Phaser
 * dependency — see that file for why that split exists.
 */

/**
 * World units past the view a per-frame pass still draws (#5267), so
 * nothing pops in at the screen's edge: each covers the widest stroke
 * its pass draws past the box it tests, at the camera's furthest zoom.
 * Water's rings and ripples keep inside its shore, give or take a line.
 */
const WATER_CULL_MARGIN = 16;
/** A strike ring at full telegraph width, a spire's ring, a mark's drift. */
const ZONE_CULL_MARGIN = 32;
/** A signature skill area's thrown rock and shock ring past the box its art names (#5272). */
const SIGNATURE_CULL_MARGIN = 32;
/** How far a signature cast paints past its caster's hand and feet, world px: Searing Flames' ring of 81. */
const SIGNATURE_CAST_REACH = 96;
/** How strongly a binding spirit's mark reads while its payoff is not lit and it is not hovered (#5511). */
const SPIRIT_MARK_ALPHA = 0.75;
/** A caster's hands, as a share of its height up from its feet: where a signature beam leaves. */
const CASTER_HAND = 0.75;
/**
 * How long after a signature strike arrives its corpse and its step are
 * looked for, s (#5411): the snapshot they show in may come a little after.
 */
const STRIKE_RESOLVE = 0.2;
/** A vent's rim line: its box and a shaft's lean are exact. */
const ATMOSPHERE_CULL_MARGIN = 8;
/** No offset: a drawing that is only lifted. */
const NO_OFFSET = { x: 0, y: 0 } as const;

/** The most effects one queue of passing art holds (#5814), as `MAX_IMPACTS` does for impacts. */
export const MAX_QUEUED_EFFECTS = 64;
const BEACON_BOLT_GLOW = 0x79c0ff;
const BEACON_BOLT_CORE = 0xf0f6ff;
/** A heal's motes start this far out from the feet, in radii (#4662). */
const HEAL_MOTE_SPREAD = 0.6;
/** A hex's shards fall in on the torso, this far up the figure (#4662). */
const HEX_SHARD_HEIGHT = 0.55;
/** A hex's shards start this far past the body's edge, px (#4662). */
const HEX_SHARD_RING = 8;
/** A respawn's motes climb this close round its light column, px (#4662). */
const RESPAWN_MOTE_SPREAD = 3;

/** How far apart the side face's stacked outlines lay, in world units: where its top still ends. */
const SIDE_FACE_SLICE = 2;
/** How far outside the view a moving decor prop is still redrawn (#4013): a crown reaches this far. */
const DECOR_VIEW_MARGIN = 80;
/** The key of the image a knocked-down body's lying figure draws in (#4286), beside its standing one's. */
const lyingImage = (id: string): string => `${id}#lying`;

/** The cell, world units, a fill leaves out where a deck covers it (#3162), and how far past the deck's edge. */
const SHOWN_FILL_CELL = 32;
const SHOWN_FILL_MARGIN = 2;
/** Line widths, in CSS px: a deck's lip and a wall's lit edge. */
const DECK_LIP_WIDTH = 3;
/** The dark of a drop-off's broken lip, under its pale crumbled edge (#3069). */
const DROP_OFF_CRACK = 0x2a2420;
const WALL_LIT_WIDTH = 2;
/** A covered tunnel's outline (#3236, #4402): its line, in CSS px, and a grating slot's bars across it. */
const TUNNEL_OUTLINE_WIDTH = 2;
const GRATING_BARS = 3;
/** A tunnel's mouth (#4814): its jambs' black and the shadow it casts on the pit's floor, at its darkest. */
const MOUTH_JAMB_ALPHA = 0.35;
const MOUTH_SHADOW_ALPHA = 0.35;
/** Zone grounds made so far: each texture gets a key of its own, across maps and restarts. */
let zoneGroundTextures = 0;

/** A ground effect's signature art (#5272): pulsing, or still for its life, as a ward (#5299). */
type AreaArt = GroundPulseArt | GroundAuraArt;

/** Whether `art` pulses: it strikes, and may jolt the camera and paint what flies. */
function isPulse(art: AreaArt): art is GroundPulseArt {
  return "paintBurst" in art;
}

/**
 * A zone's ground: its material (#4311), the image of its bake and the
 * texture the image shows, and the art its motion is drawn by (#3052),
 * which a hazard has none of.
 */
interface ZoneGround {
  readonly material: ZoneMaterialArt;
  readonly art: ZoneArt | undefined;
  readonly key: string;
  /** Its image and caustics, one of each per piece of it the tunnel covers under it split (#5068). */
  readonly pieces: readonly ZoneGroundPiece[];
}
/**
 * A piece of a zone's ground (#5068): its image and a liquid's caustics
 * (#4062), or none, cropped to the piece's box, over tunnel `tunnel` or of
 * the rest when `undefined`.
 */
interface ZoneGroundPiece {
  readonly tunnel: number | undefined;
  readonly image: Phaser.GameObjects.Image;
  readonly caustics: ZoneCausticsDraw | undefined;
}
/**
 * A liquid zone's caustics (#4062): its shader, where its top left stands
 * before the zone moves, and the time and alpha it draws at next.
 */
interface ZoneCausticsDraw {
  readonly shader: Phaser.GameObjects.Shader;
  readonly at: Vec2;
  readonly uniforms: { time: number; alpha: number };
}
/** The hover marker on a layered map (#2831), its dashes on the ground. */
const HOVER_RING = 0xd7dee8;
const HOVER_RADIUS = 12;
const HOVER_DASHES = 8;
/** A lever's link to what it works (#3236): its targets' outline, and the dots of its line. */
const SWITCH_LINK_WIDTH = 3;
/** How deep a revealed lever (#4581) starts under the floor, in world units. */
const LEVER_SINK = 24;
const SWITCH_LINK_DOT_STEP = 14;
const SWITCH_LINK_DOT_RADIUS = 1.6;
/** The ground over the tunnel the local body is in (#3234): how much of it still draws. */
const TUNNEL_CUTAWAY_ALPHA = 0.15;
/** How long a lowered drawbridge takes to fold down across its ditch (#4527), and the shrine door to sink (#4554). */
const DRAWBRIDGE_FOLD_SECONDS = 0.8;
/** The camera's jolt as a drawbridge on screen lands (#4582): how long, in ms, and how hard, as a share of the view. */
const BRIDGE_SHAKE_MS = 220;
const BRIDGE_SHAKE_INTENSITY = 0.006;
/** How long that ground takes to fade out or back in, in seconds. */
const TUNNEL_CUTAWAY_FADE = 0.2;
/**
 * How opaque the team-colour silhouette is that a figure whose feet a
 * structure covers draws as (ADR-0061, #4323), over the structure.
 */
const COVERED_SILHOUETTE_ALPHA = 0.8;

/** A body of water, and its pieces split by the tunnel covers under it (#3350). */
interface WaterSplit {
  readonly shape: WaterShape;
  readonly pieces: readonly WaterPiece[];
}

/** What of the water over one tunnel draws on its own (#3350), to fade with its cover. */
interface WaterOverTunnel {
  readonly ripples: Phaser.GameObjects.Graphics;
  readonly painter: WaterPainter;
}

const TARGET_RING = 0xffd866;
/** A ranger's nature spirit (#5607): its ritual draws its patch and token by its skill. */
const NATURE_LOOK: CreatureLook = "nature-spirit";
/** The `condition` orange: your team's called foe wears its chevron (#443). */
const CALL_CHEVRON = 0xffa657;
/**
 * The target ring's radius past the body's edge (operator Q26): its 2 px
 * stroke spans r + 8 … r + 10, clear of the weapon mark (r + 7.5) and the
 * off-hand mark (inside r + 7).
 */
const TARGET_RING_OFFSET = 9;
/** A body that moved this recently still streaks in its stance (#3226): snapshots do not move it every frame. */
const MOVING_SECONDS = 0.15;

/**
 * Where a body stood last frame, the way it last moved, and when (#3226);
 * how far it has walked, all told, and the turn its figure is in (#4060).
 */
interface BodyMotion {
  x: number;
  y: number;
  ux: number;
  uy: number;
  movedAt: number;
  walked: number;
  turn: StackTurn | undefined;
}
/** A carried flag stands on its carrier's head: this far up from the body's centre. */
const FLAG_CARRIED_LIFT = 22;
/** The flag stand nobody holds, neutral grey (#1225). */
const STAND_NEUTRAL = 0x8b949e;
/** How far a held team plate's glow reaches round it (#4393), in world units. */
const GATE_PLATE_GLOW_UNITS = 22;
/** A shrine's vessel over its plinth, in the same y-sort (#4385). */
const SHRINE_VESSEL_STEP = 0.001;

/**
 * A flag stand, altar or resurrection shrine as drawn (#4387): its ground,
 * its stone painted once, its top; and the team it last showed, and since
 * when, for its burst.
 */
interface PlaceDrawing {
  readonly ground: Phaser.GameObjects.Graphics;
  readonly base: Phaser.GameObjects.Graphics;
  readonly top: Phaser.GameObjects.Graphics;
  shown: Team | undefined;
  changedAt: number | undefined;
}
/** The altar on an edge marker (#1413): the palette's `altar` gold, as the compass draws it (#1388). */
const ALTAR_GOLD = 0xc8a45a;
const HEALTH_BAR_BG = 0x11161d;
const HEALTH_BAR_FILL = 0x7ee787;
const HEALTH_BAR_LOW = 0xff7b72;
// Ink, not blue: a blue bar over an enemy would read as "an ally".
const CAST_BAR_FILL = 0xd7dee8;
/** Marks the actor you control, inside its circle, in any team colour. */
/** A condition cue's outline, and a bubble's stroke (#1138). */
const CUE_EDGE_WIDTH = 1;
/** A cracked armor's lines (#4661), and as they flash. */
const CRACK_WIDTH = 1.5;
const CRACK_FLASH_WIDTH = 2.5;
/** How bright a weakened body's cast glows (#4661). */
const WEAK_GLOW = 0.35;
/** How opaque a weapon swing's number is at most: present, never louder than a skill (#160). */
const LIGHT_TEXT_ALPHA = 0.8;
/** A floating text's size by weight: a critical hit is the loudest number on screen (#533). */
const FLOATING_FONT_SIZE: Readonly<Record<FloatingText["weight"], string>> = {
  light: "11px",
  normal: "13px",
  critical: "17px",
};
const INK = "#d7dee8";
/**
 * The outline under every floating number and cue: `BODY_EDGE` as a CSS
 * colour. "Every number wears a 3 px edge outline" (docs/art/art-direction.md),
 * so a heal over a full health bar, or damage over a melee attacker, still
 * reads (#274).
 */
const TEXT_EDGE = "#0b0f14";
const DEAD_INK = "#4a5464";
/** The dead ink as a tint, for the profession glyph before a corpse's name (#281). */
const DEAD_INK_TINT = 0x4a5464;
/**
 * The name a click would hit (#2738): the target ring's yellow, so what
 * you point at reads as what you would pick.
 */
const HOVER_INK = "#ffd866";
const HOVER_INK_TINT = TARGET_RING;
/** A worn frame's gap round the plate, a flame's height, screen px, and their strength (ADR-0056). */
const NAME_FRAME_PAD = 2;
const NAME_FLAME_SIZE = 9;
const NAME_COSMETIC_ALPHA = 0.9;
/**
 * The streak flame's outline (ADR-0056), as shares of its width and height
 * from its top left: tongues of flame round a white-hot core, the same as
 * `.cosmetic-flame` draws in the lobby.
 */
const NAME_FLAME_OUTLINE: readonly (readonly [number, number])[] = [
  [0.5, 0],
  [0.63, 0.3],
  [0.8, 0.16],
  [0.84, 0.48],
  [1, 0.7],
  [0.86, 0.94],
  [0.5, 1],
  [0.14, 0.94],
  [0, 0.7],
  [0.16, 0.44],
  [0.3, 0.56],
  [0.32, 0.22],
];
const NAME_FLAME_CORE = 0xffffff;

/** An off-screen marker's length, tip to base, and width, screen px (#440). */
const EDGE_MARKER_LENGTH = 12;
const EDGE_MARKER_WIDTH = 10;
/** A shrine's marker (#4385): how far behind its arrow, how big its shape, how wide its arc, px. */
const EDGE_SHRINE_GAP = 9;
const EDGE_SHRINE_SCALE = 0.8;
const EDGE_SHRINE_ARC = 7;
/** A skill impact's spikes and ring (#1139). */
const IMPACT_LINE_WIDTH = 1.5;
/** An outlined impact spike's dark edge (#3292): this much wider than the spike, the sprites' outline colour. */
const IMPACT_OUTLINE = 2;
const IMPACT_OUTLINE_COLOUR = 0x0e1116;
/**
 * The world's layers, bottom up (#1037). Wards on the floor and their
 * icons (#1087), under everything that stands on them; the grid and the
 * walls, drawn only when they change (#1353); what moves on the floor and the
 * bodies, with their enchantment and hex rings (#1117) and condition cues
 * (#1138); the profession glyph inside each body; every mark on a body
 * (off-hand, weapon, target ring, call chevron, bars, swing flashes, skill
 * impacts), so a weapon crosses the glyph, never the reverse; the casting
 * skill's type badge by the cast bar (#1125); then shots, status icons, names and
 * numbers, which were over the bodies before the split, so a long name may
 * cover a badge's top edge.
 */
const GROUND_DEPTH = renderOrder({ kind: "ground-effect", layer: 0 });
/** The land outside a ground outline (#3066): under the floor. */
const OUTSIDE_DEPTH = renderOrder({ kind: "outside" });
/** The floor's edge (#3484), over the ground. */
const GRAIN_LINES_DEPTH = renderOrder({ kind: "ground-grain", part: "lines" });
/** The wards on a lit map: over its light, which never darkens them (ADR-0052). */
const LIT_GROUND_DEPTH = renderOrder({ kind: "lit-ground-effect" });
const MAP_DEPTH = renderOrder({ kind: "terrain" });
const EFFECT_DEPTH = renderOrder({ kind: "effect" });
const CAST_BADGE_DEPTH = renderOrder({ kind: "cast-badge" });
const OVERLAY_DEPTH = renderOrder({ kind: "ui" });
const SHOT_GLOW_DEPTH = renderOrder({ kind: "shot-glow" });
/** Over every world object, names and numbers included. */
const EDGE_MARKER_DEPTH = renderOrder({ kind: "edge-marker" });
/** The arena's icon sheet (#1671) and its frame map, as Phaser keys them. */
const ATLAS = "arena-atlas";
const ATLAS_MAP = "arena-atlas-map";

const GROUND_ICON_ALPHA = 0.55;
/** The owner's side, a dot at the corner of a skill area's icon (#3283). */
const OWNER_PIP_RADIUS = 1.5;

const HEALTH_BAR_WIDTH = 34;
const HEALTH_BAR_HEIGHT = 4;

/** A hover ring fixed on the map (#3557): dashed on the ground, solid off it. */
export interface SceneMarker {
  readonly x: number;
  readonly y: number;
  readonly dashed: boolean;
}

/**
 * How much larger the docs' fixed rings are than the pointer's (#3716): a
 * diagram is shown at about a third of its size, where the game's ring
 * would be a 0.6 px line.
 */
export const DIAGRAM_RING_SCALE = 2.5;
/** The dark line under a diagram's ring, so it reads on pale paving too (#3716). */
const DIAGRAM_RING_UNDER = 0x000000;

/** One hover ring, `scale` times the pointer's: dashed on the ground, solid off it. */
export function drawRing(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  dashed: boolean,
  scale: number,
): void {
  g.lineStyle(1.5 * scale, HOVER_RING, 0.8);
  strokeRing(g, x, y, dashed, HOVER_RADIUS * scale);
}

/** A ring fixed on the map for a diagram (#3716): larger, over a dark under-stroke. */
export function drawDiagramRing(g: Phaser.GameObjects.Graphics, marker: SceneMarker): void {
  g.lineStyle(2 * 1.5 * DIAGRAM_RING_SCALE, DIAGRAM_RING_UNDER, 0.5);
  strokeRing(g, marker.x, marker.y, marker.dashed, HOVER_RADIUS * DIAGRAM_RING_SCALE);
  drawRing(g, marker.x, marker.y, marker.dashed, DIAGRAM_RING_SCALE);
}

/** The frame `actor` wears round its cape's emblem (#3581), none on a form's ash cape. */
function emblemFrameOf(actor: RenderableActor): EmblemFrameLook | undefined {
  const frame = actor.cosmetics.emblemFrame?.look;
  return frame?.kind === "emblemFrame" && !actor.formed ? frame : undefined;
}

function strokeRing(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  dashed: boolean,
  radius: number,
): void {
  if (!dashed) {
    g.strokeCircle(x, y, radius);
    return;
  }
  const dash = Math.PI / HOVER_DASHES;
  for (let k = 0; k < HOVER_DASHES; k += 1) {
    g.beginPath();
    g.arc(x, y, radius, 2 * k * dash, (2 * k + 1) * dash);
    g.strokePath();
  }
}

/** How far a held item's depth sits over or under its figure's. */
const HELD_DEPTH_STEP = FIGURE_DEPTH_SPAN * 0.001;

/**
 * A standing figure's cape layer this frame (#4312): its frame, how it
 * swings, and whether it is drawn over the body, facing away, or under it.
 */
interface FigureCape {
  readonly frame: CapeFrame;
  readonly draw: CapeDrawState;
  readonly over: boolean;
}

/** How far over or under its figure a cape layer sorts (#4312): nearer it than any held sprite. */
const CAPE_DEPTH_STEP = HELD_DEPTH_STEP * 0.5;

/** A held sprite to draw this frame: its frame, where its grip is and what it sorts with. */
interface HeldDraw {
  readonly id: string;
  readonly actor: RenderableActor;
  readonly frame: HeldFrame;
  readonly x: number;
  readonly y: number;
  readonly depthY: number;
  readonly band: number;
  readonly front: boolean;
  readonly alpha: number;
  /** How much larger than its bake it is drawn: held items, not arms (#4349). */
  readonly boost: number;
  /** How far over or under its figure's depth it sits, in `HELD_DEPTH_STEP`s. */
  readonly depth: number;
}

export class ArenaScene extends Phaser.Scene {
  public static readonly KEY = "arena";

  /** Wards on the floor (#1087), under the grid, walls and bodies. */
  private groundGraphics: Phaser.GameObjects.Graphics | undefined;
  /** Each ward's icon, by ground effect id (#1087). */
  private groundIcons = new Map<number, Phaser.GameObjects.Image>();
  /** Wards on decks (#2979), one `Graphics` per layer above the ground, made when first needed. */
  private deckGroundGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /** Each deck ward's icon, by ground effect id; its depth is its layer's, for life. */
  private deckGroundIcons = new Map<number, Phaser.GameObjects.Image>();
  /** The map's baked stone (#4309, #4310), from `loadGround`: its own walls, pads and switched decks. */
  private ground: GroundTextures | undefined;
  /** Its zones' baked materials (#4311), by `zoneMaterialKey`. */
  private zoneBakes: ReadonlyMap<string, ZoneBake> = new Map();
  /** Settles once the zones' materials `loadGround` asked for are in. */
  private zonesDone: Promise<void> = Promise.resolve();
  /** The floor's grid and the outline's edge, over its grain (#3484). */
  private floorLines: Phaser.GameObjects.Graphics | undefined;
  /** The grid, the arena's edge and the walls (#1353), over the wards; drawn when they change. */
  private mapGraphics: Phaser.GameObjects.Graphics | undefined;
  /** The land outside a ground outline (#3066), while the map has one. */
  private outside: OutsideLand | undefined;
  /** What `mapGraphics` shows; `undefined` until it is first drawn. */
  private drawnMap: MapLayer | undefined;
  /**
   * Map Rendering 2.0 (#4925), the one map renderer (#5206): it draws the
   * floors, water, walls, decks and stairs, and the props it has
   * components for. `LEGACY_FIELDS` keep their own painters here.
   * Undefined only until the map's `loadGround` has it: every map has
   * one, and one that has none fails its load (#5233).
   */
  private env2: Environment2 | undefined;
  /**
   * Counts the `loadGround`s, and each shutdown, so a map left before its
   * env2, floor or zones load never takes them (#5040).
   */
  private groundLoads = 0;
  private environment: EnvironmentLayer | undefined;
  /** The camera's zoom at the last `drawMap`, to tell a settled zoom from an easing one (#3545). */
  private lastViewZoom: number | undefined;
  /** What hides a body on the drawn map (#2831). */
  private mapOccluders: readonly Occluder[] = [];
  /** `mapOccluders` as the local body sees them: its own tunnel cut away (#3234). */
  private occluders: readonly Occluder[] = [];
  /**
   * Each Capture Points shrine (#4385), by index: its ring on its floor,
   * its plinth painted once, its vessel redrawn every frame, and whose it
   * was and since when, for a capture's burst; with the map they are for.
   */
  private shrines: {
    readonly map: MapLayer | undefined;
    readonly drawings: readonly {
      readonly ground: Phaser.GameObjects.Graphics;
      readonly plinth: Phaser.GameObjects.Graphics;
      readonly vessel: Phaser.GameObjects.Graphics;
      owner: Team | undefined;
      changedAt: number | undefined;
    }[];
    /** What of the shrines hides a body behind them (#4323). */
    readonly occluders: readonly Occluder[];
  } = { map: undefined, drawings: [], occluders: [] };
  /**
   * The flag stand, the altar and each resurrection shrine (#4387): each
   * one's ground under the bodies, its stone painted once, its top redrawn
   * every frame, and what it last showed and since when, for its burst;
   * with the map they are for.
   */
  private places: {
    readonly map: MapLayer | undefined;
    readonly stand: PlaceDrawing | undefined;
    readonly altar: PlaceDrawing | undefined;
    readonly shrines: readonly PlaceDrawing[];
    readonly occluders: readonly Occluder[];
  } = { map: undefined, stand: undefined, altar: undefined, shrines: [], occluders: [] };
  /** Who was dead last frame, so a body rising at its shrine bursts it (#4387). */
  private deadLastFrame: ReadonlySet<string> = new Set();
  /** The tunnels the local body stands in, whose covers are cut away (#3234). */
  private viewerTunnels: ReadonlySet<number> = new Set();
  private hiddenOutlines: Phaser.GameObjects.Graphics | undefined;
  private readonly strokeHiddenSegment = (ax: number, ay: number, bx: number, by: number): void => {
    this.hiddenOutlines?.lineBetween(ax, ay, bx, by);
  };
  /** What moves on the floor, and the bodies, under the body glyphs. */
  private bands: readonly {
    readonly body: Phaser.GameObjects.Graphics;
    /** The glyph badges on top of its stacked figures (ADR-0057). */
    readonly badge: Phaser.GameObjects.Graphics;
    readonly marks: Phaser.GameObjects.Graphics;
    readonly bar: Phaser.GameObjects.Graphics;
  }[] = [];
  /** The static structure, one object per place in `renderOrder`. */
  private readonly structureGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /**
   * The ground over each tunnel (#3234) and its seam over the paving
   * (#3236), by its index: both faded while the local body is in it.
   */
  private readonly tunnelCovers = new Map<
    number,
    {
      readonly ground: Phaser.GameObjects.Graphics;
      readonly seam: Phaser.GameObjects.Graphics;
    }
  >();
  /**
   * Each decor prop that moves (#4013): a brazier's flame, a tree's
   * crown, a fern's fronds, each its own graphics, redrawn every frame.
   * A tree is in `coversDrawn` too, so it fades as an overhang does.
   */
  private decorMoving: {
    readonly prop: MapDecor;
    readonly graphics: Phaser.GameObjects.Graphics;
    readonly colours: DecorColours;
    readonly tint: number | undefined;
    readonly lift: number;
  }[] = [];
  /**
   * The still decor baked (#4017): every shadow and each still short
   * prop, an image of its sheet each, and what they were baked from, so
   * a redraw that changes neither (a zoom) keeps them.
   */
  private decorBaked:
    | {
        readonly structure: MapStructure;
        readonly lighting: MapLighting | undefined;
        readonly images: readonly Phaser.GameObjects.Image[];
      }
    | undefined;
  private readonly decorSheets = new DecorTextureKeys("decor");
  /**
   * Each overhang (#3293) and arch top (#3312) as drawn, and where it
   * hangs: faded while a body is under it.
   */
  private coversDrawn: {
    readonly cover: OverhangCover;
    /** Its art, or the baked stone under a stone top (#4310). */
    readonly graphics: Phaser.GameObjects.Graphics | Phaser.GameObjects.TileSprite;
    /** The tunnel it is over, for a deck's top split by one (#3352): it fades with its cover too. */
    readonly tunnel: number | undefined;
    /** How far it has faded as an overhang, before the cut-away. */
    overhang: number;
  }[] = [];
  /**
   * What of the decks over each tunnel draws on its own (#3352), by the
   * tunnel's index: tops and side faces, faded with its cover.
   */
  private readonly decksOverTunnels = new Map<number, Phaser.GameObjects.Graphics[]>();
  /**
   * What of the walls over each tunnel draws on its own (#3418, #4544):
   * boxes, gates and the edges over their stone, faded with its cover and
   * while its outline shows.
   */
  private readonly wallsOverTunnels = new Map<number, Phaser.GameObjects.Graphics[]>();
  /** The wall-top texture sprites over each tunnel (#3808), faded as its walls are. */
  private readonly wallTexturesOverTunnels = new Map<number, Phaser.GameObjects.TileSprite[]>();
  /** The deck texture sprites over each tunnel (#3808), faded with its cover. */
  private readonly deckTexturesOverTunnels = new Map<number, Phaser.GameObjects.TileSprite[]>();
  /** The outside land's texture on the wall tops (#3808): stencils, sprites, light and edges. */
  private wallTextures: Phaser.GameObjects.GameObject[] = [];
  /** The floor, map and structure graphics, cut to the camera every frame (#3240). */
  private readonly staticCull = new StaticGraphicsCull();
  /** Each lift's platform graphics (#3079), by depth: cleared and drawn every frame. */
  private readonly liftGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /** Each lift as its art draws it, in the snapshot's `lifts` order; set when the map is drawn. */
  private liftFrames: readonly { readonly frame: LiftFrame; readonly upperLayer: number }[] = [];
  /** Each lift's landing pad (#4380), in the baked paving stone; set when the map is drawn. */
  private liftPads: Phaser.GameObjects.TileSprite[] = [];
  /**
   * The map's water (#2984), built when the map changes: each body split
   * by the tunnel covers under it (#3350).
   */
  private waterShapes: readonly WaterSplit[] = [];
  /** The structure `waterShapes` were split from, by its water and tunnels. */
  private waterSplitFrom: MapStructure | undefined;
  /**
   * The surface and ripples of the water over each tunnel (#3350), by its
   * index: faded with its cover.
   */
  private readonly waterOverTunnels = new Map<number, WaterOverTunnel>();
  /** The ripples on each layer's water, drawn every frame. */
  private readonly rippleGraphics = new Map<
    number,
    { readonly graphics: Phaser.GameObjects.Graphics; readonly painter: WaterPainter }
  >();
  /**
   * What this client has seen of each gate, by its index (#4582): from when
   * it opened a drawbridge folds (#4527), lands and raises its dust, and a
   * team gate bursts (#4393).
   */
  private readonly gatesSeen = new Map<number, GateSeen>();
  /** Each lever's last state and when it flipped to it, in scene seconds: its throw plays from there (#3053). */
  private readonly leverFlips = new Map<
    string,
    { readonly up: boolean; readonly at: number | undefined }
  >();
  /** The levers seen hidden (#4581), and when each hidden one was revealed, in scene seconds: it rises from there. */
  private readonly leverRises = new Map<string, number | undefined>();
  /**
   * Where each body last came out of a portal (#3030), and the cooldown
   * it came out with: its arrival ring stays there as the body walks on.
   */
  private readonly arrivals = new Map<
    string,
    { readonly readyAt: number; readonly at: Vec2; readonly layer: number }
  >();
  /**
   * Whether your own portal cooldown ran last frame, and when it last
   * ended (#4393): every entry bursts as you may go again.
   */
  private readonly teleportCooling: { cooling: boolean; endedAt: number | undefined } = {
    cooling: false,
    endedAt: undefined,
  };
  /** Each layer's ground auras and footstep trails (ADR-0056 §4, #3578). */
  private readonly cosmeticGraphics = new Map<
    number,
    { readonly graphics: Phaser.GameObjects.Graphics; readonly painter: Painter }
  >();
  private readonly footsteps = new FootstepTrails();
  /** Wakes and splashes on the water (#4061), drawn with its ripples. */
  private readonly waterFx = new WaterFx();
  /** Each layer's effect zones (ADR-0053), drawn every frame as they breathe. */
  private readonly zoneGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /**
   * The marks of the zones over each tunnel (#5068), by its index, then by
   * the zones' layer: drawn apart, to fade with its cover.
   */
  private readonly zonesOverTunnels = new Map<number, Map<number, Phaser.GameObjects.Graphics>>();
  /** The map's zones split by the tunnel covers under them (#5068), and what they were split from. */
  private zoneSplit:
    | {
        readonly zones: readonly MapZone[];
        readonly tunnels: MapStructure["tunnels"];
        readonly pieces: readonly (readonly CoverPiece[])[];
        /** What each zone's marks may cover (#5267), by zone. */
        readonly boxes: readonly Box[];
      }
    | undefined;
  /** Fog banks and vents by layer, plumes by band, and the weather over all (#3032). */
  private readonly fogGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  private readonly plumeGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /** Light shafts by layer (#3589), added onto what is under them. */
  private readonly shaftGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  private weatherGraphics: Phaser.GameObjects.Graphics | undefined;
  /** The map's atmosphere as drawn (#3032), made again when the map changes. */
  private atmosphereDrawn:
    | {
        readonly atmosphere: MapAtmosphere;
        readonly fog: readonly FogArt[];
        readonly particles: AtmosphereParticles;
      }
    | undefined;
  /**
   * Each painted zone's ground (#3052), one canvas texture per zone, and
   * each shallow water's bank (#4311), made when the map changes.
   */
  private zoneGrounds:
    | {
        readonly zones: readonly MapZone[];
        readonly water: readonly MapWater[];
        readonly tunnels: MapStructure["tunnels"];
        readonly grounds: readonly (ZoneGround | undefined)[];
        readonly shores: readonly {
          readonly image: Phaser.GameObjects.Image;
          readonly key: string;
        }[];
      }
    | undefined;
  /**
   * The map's lighting with its zones' lights (#3052) and its portals'
   * (#3030), made when any of them changes: `portals` is which are on.
   */
  private zoneLit:
    | {
        readonly lighting: MapLighting;
        readonly zones: readonly MapZone[];
        readonly portals: string;
        readonly lit: MapLighting;
      }
    | undefined;
  /** `snapshot.actors` where they draw this frame: lifted by their layers. */
  private drawnActors: readonly RenderableActor[] = [];
  /** What this frame drew to be clicked (#3634), as it draws it. */
  private recording: DrawnClickable[] = [];
  /** What the last frame drew to be clicked (#3634). */
  private clickables: readonly DrawnClickable[] = [];
  /** Each body's lift now, while it eases to its layer's. */
  private readonly elevations = new Map<string, number>();
  /** Each body's layer last frame: a step down beside a drop-off is a fall (#3069). */
  private readonly lastLayers = new Map<string, number>();
  /** Each body falling off a drop-off: the lift it fell from, and for how long. */
  private readonly falls = new Map<string, { readonly from: number; readonly elapsed: number }>();
  /** `snapshot.actors` by id, where they stand: what their light is sampled at. */
  private readonly standing = new Map<string, RenderableActor>();
  /** Every mark on a body, over the body glyphs (#1037). */
  private markGraphics: Phaser.GameObjects.Graphics | undefined;
  /** What signature areas throw into the air (#5272): over bodies, like a shot. */
  private signatureAir: Phaser.GameObjects.Graphics | undefined;
  /** What signature casts and strikes lay on the ground (#5279): with the ground effects, under bodies. */
  private signatureGround: Phaser.GameObjects.Graphics | undefined;
  /**
   * Each signature strike still playing (#5279): its art, when it landed
   * (local s), and where its bodies were last seen, so a strike on a body
   * that has gone ends where it stood.
   */
  private signatureStrikes: {
    readonly strike: SignatureStrike;
    readonly art: ImpactArt;
    readonly startedAt: number;
    readonly seed: number;
    /** Each struck body's enchantments as the strike was added (#5384). */
    readonly enchantments: ReadonlyMap<string, number>;
    /** Each struck body's first condition as the strike was added (#5413). */
    readonly conditions: ReadonlyMap<string, string | undefined>;
    /** The body it came from (#5414), found as it was added: a Tainted Flesh bearer. */
    readonly sourceId: string | undefined;
    readonly seen: Map<
      string,
      { at: Point; tall: number; facing: Point; lift: number; layer: number; dead: boolean }
    >;
    /** Where the minion it destroyed last stood (#5408), once found. */
    spent: Point | undefined;
    /** The bodies of the snapshot before the one it arrived at (#5411): what its corpse and step are read against. */
    readonly before: readonly RenderableActor[];
    /** The corpse it exploited and its caster's step (#5411), once found. */
    exploited: Point | undefined;
    step: { readonly from: Point; readonly to: Point } | undefined;
    /** Where its caster shouted from and faced (#5503), pinned on its first frame with a caster. */
    shoutedFrom:
      { readonly at: Point; readonly facing: Point; readonly radius: number } | undefined;
    shaken: boolean;
  }[] = [];
  private strikeSeed = 0;
  /** Energy barriers' curtains (#3031), added over what is behind them. */
  private barrierGraphics: Phaser.GameObjects.Graphics | undefined;
  /**
   * Each breakable wall's own graphics (#3370), by id: what it has seen of
   * the wall, and whether what is drawn is its settled look, so a wall
   * redraws only while it cracks or falls.
   */
  private readonly breakableDrawings = new Map<
    string,
    { graphics: Phaser.GameObjects.Graphics; seen: BreakableSeen | undefined; settled: boolean }
  >();
  /** How each breakable wall draws, set when the map is drawn: its material, cracks and fall. */
  private breakableStyle:
    | {
        readonly height: number;
        readonly line: number;
        readonly look: BreakableLook;
        readonly walls: ReadonlyMap<
          string,
          {
            readonly seed: number;
            readonly palette: ArenaPalette;
            readonly network: CrackNetwork;
            readonly tumbles: readonly TumbleChunk[];
            /** The tunnels it draws over, whose covers it fades with (#3418). */
            readonly tunnels: readonly number[];
          }
        >;
      }
    | undefined;
  /** The off-screen markers, drawn in screen px over everything (#440). */
  private markerGraphics: Phaser.GameObjects.Graphics | undefined;
  /** The hovered name's underline (#2738). */
  private nameUnderline: Phaser.GameObjects.Graphics | undefined;
  private snapshot: ArenaSnapshot = EMPTY_SNAPSHOT;
  /** What the camera shows; `undefined` until the first `setCamera`. */
  private view: CameraView | undefined;
  /** What the HUD covers, so no edge marker hides under it. */
  private cover: Cover = NO_COVER;
  private arena = { width: 0, height: 0 };
  private floatingTexts: FloatingText[] = [];
  private areaFlashes: AreaFlash[] = [];
  private swingFlashes: SwingFlash[] = [];
  private beaconBolts: BeaconBolt[] = [];
  /** Skills landing on bodies (#1139), newest last; merged in on the next frame. */
  private impacts: Impact[] = [];
  /** Divine Favor drops falling onto brows (#5433), from when they were added, scene s. */
  private favorDrops: { readonly drop: FavorDrop; readonly startedAt: number }[] = [];
  /** Minions' swings that carried a look (#5416), from when each was added, scene s. */
  private minionBlows: {
    readonly blow: MinionBlow;
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  private minionBlowSeed = 0;
  /** Disease walking from body to body (#5414), from when each catch was added, scene s. */
  private diseaseWalks: {
    readonly run: DiseaseRun;
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /** Bodies just struck, just dead, just back (#3365). */
  private bodyFlashes: BodyFlash[] = [];
  private bodyDeaths: BodyDeath[] = [];
  private bodyRespawns: BodyRespawn[] = [];
  /** Whether each body was dead in the last frame: a change is a death or a return. */
  private wasDead = new Map<string, boolean>();
  private addedImpacts: Impact[] = [];
  /** A skill's heal, enchantment and hex particles (#4662), thrown on the next frame. */
  private addedBursts: ParticleBurst[] = [];
  /** Sparks and the like thrown by combat effects (#4659, ADR-0063), one pool for all. */
  private readonly combatParticles = new CombatParticles();
  /** Each throw's seed, counted up. */
  private particleSeed = 0;
  /** Shout and chant rings and chevrons (#3301), aged in place. */
  private readonly shoutMarks: ShoutMark[] = [];
  /** The gold sigils under bodies that used an elite (#5274). */
  private readonly eliteSigils: EliteSigil[] = [];
  /** The local seat's elite punch and edge glow (#5274). */
  private readonly eliteMoments = new EliteMoments();
  /** The edge glow, over a unit view scaled over the view, as the vignette is. */
  private eliteGlow: Phaser.GameObjects.Graphics | undefined;
  private walkMarker: WalkMarker | undefined;
  /**
   * The goals on the ground (#3221), each with when it left the snapshot,
   * so a reached one fades out; and their graphics, one per layer's depth.
   */
  private goals = new Map<string, { mark: GoalMark; goneAt: number | undefined }>();
  private readonly goalGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /**
   * The team marks on plate-opened gates (#4393), one graphics per layer's
   * wall-top depth, so a mark lies over its shut door rather than under it.
   */
  private readonly gateTeamGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /**
   * Your spawn bubble (#3909), with when it left the snapshot, so it fades
   * at the start; and your last bump against it, for its ripple.
   */
  private spawnBubble:
    | {
        bubble: SpawnBubble;
        goneAt: number | undefined;
        touching: boolean;
        bump: { readonly on: Vec2; readonly at: number } | undefined;
      }
    | undefined;
  private spawnBubbleGraphics: Phaser.GameObjects.Graphics | undefined;
  /** Scenery the simulation does not know (#3326), lying on the walls of its layer. */
  private props: readonly TutorialProp[] = [];
  /** The props' graphics, one per wall-top depth. */
  private readonly propGraphics = new Map<number, Phaser.GameObjects.Graphics>();
  /** Every caped body's cape (#1699), and where the body was drawn last frame. */
  private capes = new Map<string, { motion: CapeMotion; x: number; y: number }>();
  /**
   * One sprite per shot, by projectile id: in flight, or ended and fading
   * at its end point since `endedAt` (scene seconds). Its baked-colour
   * `image` lies over `team`, the part tinted to its side (#4055), and a
   * glowing spell's `glow` lies under both, offset to its head.
   */
  private projectileImages = new Map<
    number,
    {
      image: Phaser.GameObjects.Image;
      readonly team: Phaser.GameObjects.Image;
      readonly glow:
        { readonly image: Phaser.GameObjects.Image; readonly offset: Vec2 } | undefined;
      to: { x: number; y: number };
      /** Where it lands on water, unlifted, to splash there (#4061); `undefined` on dry ground. */
      readonly splash:
        { readonly x: number; readonly y: number; readonly layer: number } | undefined;
      endedAt: number | undefined;
      /** A flying spell's (#3292): where it left, its trail, and its core's radius. */
      readonly spell:
        | { readonly from: Vec2; readonly trail: readonly TrailDot[]; readonly core: ShotDot }
        | undefined;
    }
  >();
  /** Flying spells' trails under their sprites, and their cores over them (#3292); an attack skill's look the same (#5756). */
  private shotTrails: Phaser.GameObjects.Graphics | undefined;
  private shotCores: Phaser.GameObjects.Graphics | undefined;
  private readonly clock = new MatchClock();
  /**
   * Shots that have ended, kept until they leave the state: if the clock
   * steps back after an overshot, a faded shot must not fly again.
   */
  private readonly endedShots = new Set<number>();
  private floatingTextObjects = new Map<number, Phaser.GameObjects.Text>();
  /** One name label per actor id, reused frame to frame. */
  private nameLabels = new Map<string, Phaser.GameObjects.Text>();
  /** Each shown name tag's box, from the last frame (#2738). */
  private readonly nameBoxes = new Map<string, Rect>();
  /** Each name's title line (ADR-0056), made the first time one is worn. */
  private readonly nameTitles = new Map<string, Phaser.GameObjects.Text>();
  /** Name plate frames and streak flames (ADR-0056), redrawn each frame. */
  private nameCosmetics: Phaser.GameObjects.Graphics | undefined;
  /** The primary profession's glyph before each name, one pooled image per actor (#281). */
  private nameGlyphs = new Map<string, Phaser.GameObjects.Image>();
  /** One signet image per actor with one (#2805), beside its name. */
  private nameSignets = new Map<string, Phaser.GameObjects.Image>();
  /** The text before a name's signet (#3252), per actor with a lead. */
  private nameLeads = new Map<string, Phaser.GameObjects.Text>();
  /** Signet textures asked for and still loading (#2805). */
  private signetsAdding = new Set<string>();
  /** The primary profession's glyph inside each body, one pooled image per actor (#1037). */
  private bodyGlyphs = new Map<string, Phaser.GameObjects.Image>();
  /** Every look's stacked figure, baked once a match (ADR-0057, #4031). */
  private stackAtlas: StackAtlas | undefined;
  /** How many canvas textures the atlas's pages have had (#5142): each frame names its own. */
  private stackTextures = 0;
  /** Whether the roster's looks are baking: from the first snapshot with bodies in it. */
  private rosterBaking = false;
  /**
   * How the first frame is made: map, lighting and roster at once in a
   * match, in steps before it for the menu fight (#4289, #4318).
   */
  private warmup: Warmup = "now";
  /** Whether the warmup in steps has started, and whether its map is made and the fight draws. */
  private warming = false;
  private warm = false;
  /** Who waits for the map to be in view, let go by the update that has it. */
  private inViewWaiters: (() => void)[] = [];
  /** Whether the camera shows the map baked or not, since the match's countdown started (#4933). */
  private shownUnbaked = false;
  /** Counts the warmups ended early: a step of one ended does nothing. */
  private warmupGeneration = 0;
  /** Resolves `warmedUp()`, once the first frame's work is done. */
  private markWarmedUp = (): void => undefined;
  private readonly warmedUpDone = new Promise<void>((resolve) => {
    this.markWarmedUp = resolve;
  });
  /** Resolves once every roster look is drawn; rejects when a bake worker fails one (#5071). */
  private markRosterBaked = (): void => undefined;
  private failRoster: (error: unknown) => void = () => undefined;
  private readonly rosterDone = new Promise<void>((resolve, reject) => {
    this.markRosterBaked = resolve;
    this.failRoster = reject;
  });
  /** Runs a task off the frame: the atlas's late bakes and the warmup's steps. */
  private readonly schedule: Schedule = (task) => {
    setTimeout(task, 0);
  };
  /** The map the match is played on, whose creatures match start bakes too (#4172). */
  private matchMap: MapData | undefined;
  /**
   * One image per body drawn as a figure, by actor id, and one more by
   * `lyingImage` of its id while it lies knocked down (#4286).
   */
  private bodyFigures = new Map<string, Phaser.GameObjects.Image>();
  /** The figures this frame draws, gathered as their bodies are drawn. */
  private figures: {
    readonly actor: RenderableActor;
    readonly frame: StackFrame;
    /** The texture its frame is on: the stack atlas's latest. */
    readonly texture: string;
    readonly band: number;
    /** How far over its feet it is drawn, world units: a spirit's bob (#4171). */
    readonly rise: number;
    /** How opaque: a standing figure fades as it tips over or gets up (#4286). */
    readonly alpha: number;
    /** Lying on its back (#4286): how much longer than it lies, as it tips over. */
    readonly lying?: { readonly stretch: number };
    /** Its cape layer, standing and caped (#4312). */
    readonly cape: FigureCape | undefined;
  }[] = [];
  /** The cape layer's image of every caped standing figure (#4312). */
  private capeFigures = new Map<string, Phaser.GameObjects.Image>();
  /** Every held item's frames, baked for the roster (#4348), and its canvas texture now. */
  private heldAtlas: HeldAtlas | undefined;
  private heldTexture = "";
  private heldTextures = 0;
  /** One image per held sprite, by `<actor>#<n>` or the dropped weapon's id. */
  private heldImages = new Map<string, Phaser.GameObjects.Image>();
  /** The held sprites this frame draws, gathered as their bodies are drawn. */
  private heldDraws: HeldDraw[] = [];
  /** The casting skill's type badge by each cast bar, one pooled image per actor (#1125). */
  private castBadges = new Map<string, Phaser.GameObjects.Image>();
  /** Each attacker's swing, which its weapon mark plays (#558), by actor id. */
  private readonly attackClocks = new Map<string, AttackClock>();
  /** Each caster's cast beat last frame, to tell how far its cast ran since (#4660). */
  private readonly lastCastBeats = new Map<string, CastBeat | undefined>();
  /** Each caster's call (#5407): the corpses its cast picked as it began, held for the whole cast. */
  private readonly castCalls = new Map<
    string,
    { readonly skillId: string; readonly corpses: readonly Point[] }
  >();
  /** The minions the last snapshot held (#5407); `undefined` before a scene's first with bodies. */
  private risenSeen: ReadonlyMap<string, RisenSeen> | undefined;
  /** The bodies the last snapshot change drew (#5408): what `risenGone` is read against. */
  private risenBodies: readonly RenderableActor[] = [];
  /** The bodies the snapshot change before the last drew (#5411): what a strike's corpse and step are read against. */
  private previousBodies: readonly RenderableActor[] = [];
  /**
   * The minions that left at the last snapshot change (#5408), by id, as they
   * last stood: a spent one, or one a strike killed.
   */
  private risenGone: ReadonlyMap<string, RenderableActor> = new Map();
  /**
   * The creatures whose eye stayed open on their last turn (#5412), by id, to
   * the owner that keeps them: the client's memory, which a late spectator lacks.
   */
  private eyes: ReadonlyMap<string, string> = new Map();
  /** The eye beats playing (#5412), one per turn, from `startedAt` (scene s), and the owner its gaze runs from. */
  private eyeBeats: {
    readonly id: string;
    readonly ownerId: string | undefined;
    readonly startedAt: number;
  }[] = [];
  /** The snapshot `risenSeen` was read off. */
  private risenSnapshot: ArenaSnapshot | undefined;
  /** The rises and vanishes playing (#5407), from `startedAt` (scene s); a rise hides its body's figure. */
  private risenBeats: {
    readonly id: string;
    readonly art: RisenArt;
    readonly rising: boolean;
    readonly look: RisenSeen;
    readonly startedAt: number;
  }[] = [];
  /** The spirits the last snapshot held (#5511), binding and nature (#5607); `undefined` before a scene's first with bodies. */
  private spiritSeen: ReadonlyMap<string, SpiritSeen> | undefined;
  /** The snapshot `spiritSeen` was read off. */
  private spiritSnapshot: ArenaSnapshot | undefined;
  /** Each spirit's body as last drawn (#5511): a binding one's figure is what the wind thins. */
  private spiritBodies: ReadonlyMap<string, RenderableActor> = new Map();
  /** The binding spirits that left at the last snapshot change (#5511), by id: a payment may kill one first. */
  private spiritGone: ReadonlyMap<string, SpiritSeen> = new Map();
  /** Each standing spirit's pile, flakes (#5511): it grows by its payments and goes with the wind. */
  private readonly spiritPiles = new Map<string, number>();
  /** When each standing spirit's arrival began, scene s (#5511). */
  private readonly spiritArrivals = new Map<string, number>();
  /** When each standing spirit's mark was last lit by a payment, scene s (#5511). */
  private readonly spiritLit = new Map<string, number>();
  /** The winds blowing (#5511): where each spirit last stood, its body and its pile, from `startedAt`. */
  private spiritWinds: {
    readonly seen: SpiritSeen;
    readonly body: RenderableActor;
    readonly pile: number;
    readonly startedAt: number;
  }[] = [];
  /**
   * The nature spirits' ends playing (#5607), each where its body was last seen: the plain end
   * as it leaves the snapshot, the killed end on its `death`. Both play for a killed one, layered.
   */
  private ritualEnds: {
    readonly art: SpiritBodyArt;
    readonly frame: SpiritBodyFrame;
    readonly layer: number;
    readonly killed: boolean;
    readonly startedAt: number;
  }[] = [];
  /** The snapped links lying at killed spirits' feet (#5511). */
  private spiritLinks: {
    readonly at: { readonly x: number; readonly y: number };
    readonly layer: number;
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /** The Signet's collars springing open where their creatures were consumed (#5556), from `startedAt` (scene s). */
  private signetCollars: {
    readonly body: CollarBody;
    readonly layer: number;
    readonly startedAt: number;
  }[] = [];
  /** The crumbles falling (#5511), each off its spirit by id. */
  private spiritCrumbles: {
    readonly id: string;
    readonly flakes: number;
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /** The shooters' lands playing (#5512), each on its target as last seen and from its shooter. */
  private spiritLands: {
    readonly shot: SpiritShot;
    readonly target: LandBody & { readonly id: string; readonly layer: number };
    readonly from: { readonly x: number; readonly y: number } | undefined;
    /** How tall the shooter stands, px, for Bloodsong's steal back to climb it (#5635); unknown once gone. */
    readonly fromTall: number | undefined;
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /** Destruction's shards playing (#5635): its urn where it last stood, if found uniquely, and the struck ids. */
  private spiritShards: {
    readonly urn: (BurstUrn & { readonly layer: number }) | undefined;
    readonly struck: readonly string[];
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /**
   * The spirits Gaze of Fury destroyed (#5635), by id: each one's wind draws the turn, read every
   * frame, so the cast message may come before or after the snapshot it leaves in.
   */
  private readonly spiritTurned = new Set<string>();
  /** Restoration's bursts playing (#5512): the urn where it last stood, if known, and the raised ids. */
  private spiritBursts: {
    readonly urn:
      | { readonly at: { readonly x: number; readonly y: number }; readonly layer: number }
      | undefined;
    readonly raised: readonly string[];
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /** Life's rains playing (#5570): the urn where it last stood, if found, and the healed ids. */
  private spiritRains: {
    readonly urn: (RainUrn & { readonly layer: number }) | undefined;
    readonly healed: readonly string[];
    readonly startedAt: number;
    readonly seed: number;
  }[] = [];
  /**
   * The Restoration spirits whose urn tipped in a burst (#5512), and the Lives whose lid lifted in
   * their rain (#5570): their wind stands no upright urn, the burst or the rain draws it.
   */
  private readonly spiritTipped = new Set<string>();
  private spiritSeed = 0;
  /** The scene clock at the last frame, seconds, which the match clock runs on from. */
  private now = 0;
  /** The light maps (ADR-0052); `undefined` until `create`. */
  private lightingPass: LightingPass | undefined;
  private vignette: Vignette | undefined;
  /** Whether the map asks for the screen vignette, and whether it may draw (#4664). */
  private screenVignette = { asked: false, allowed: true };
  /** Whether Alt is held, for the hover ring (#3020); a key does not wait for the mouse to move. */
  private alt: AltTracker | undefined;
  /** Whether a finger has been held still long enough to pick the ground below (#3878). */
  private heldBelow: () => boolean = () => false;
  /** The character-sheet tool's pose pins and silhouette fill (#4911); a match has none. */
  private posePin: (id: string) => StackPose | undefined = () => undefined;
  private figureFill: number | undefined;
  /** What the figure atlas bakes through the new pipeline (#4918). */
  private readonly characterDefinitions: CharacterDefinitions = CHARACTER_DEFINITIONS;
  /** Where the wards draw: under the grid, or over the light. */
  private groundDepth = GROUND_DEPTH;
  /** Reused every body, every frame: the lighting allocates nothing per frame. */
  private readonly lightSample: LightSample = { colour: 0xffffff, intensity: 1 };
  /** Read once a frame: under reduced motion every mark stays at rest. */
  private reducedMotion = false;
  /** Seconds between frames in wall time: Phaser's own delta is clamped (#3225). */
  private readonly frameSeconds = frameClock();
  /** When the last frame came, `now()` ms; undefined before the first. */
  private frameAt: number | undefined;
  /**
   * Where each body stood last frame, and the way it last moved (#3226):
   * a stance streaks behind a body while it moves.
   */
  private readonly bodyMotion = new Map<string, BodyMotion>();
  /** The end beats of signature looks as their statuses leave a body (#5313). */
  private readonly onBodyEnds = new OnBodyEnds();
  /** When each worn signature status last had its end moved forward in place (#5421). */
  private readonly statusRenewals = new StatusRenewals();
  /** Each body's disabled skills and held copies (#5373), from the combat messages. */
  private readonly skillLocks = new SkillLocks();
  /** Each body's latest block or miss (#5392): the guard flare's join. */
  private readonly guardBeats = new GuardBeats();
  /** Each body's latest reversal turn (#5394): a hook worn or just spent opens. */
  private readonly turnBeats = new TurnBeats();
  private readonly backfires = new BackfireBeats();
  /** Which skill use ended each body's status (#5476): a charm spent by it lights. */
  private readonly spentEnds = new SpentEnds();
  /** A robbed foe's colour for a borrowed pane's dot: made once, so a frame allocates none. */
  private readonly lockTeam = (id: string): number =>
    teamColour(this.standing.get(id)?.team ?? "enemy");
  /** The colour of the team against `id`: a steal's held copy (#5455) was a foe's. */
  private readonly lockAgainst = (id: string): number => {
    const team = this.standing.get(id)?.team ?? "enemy";
    return teamColour(team === "self" || team === "ally" ? "enemy" : "ally");
  };
  /** Scratch for the marks a body wears, so a frame allocates none (#3226). */
  private readonly mote: Mote = { x: 0, y: 0, radius: 0, alpha: 0 };
  private readonly streak: Streak = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0 };
  private readonly swirl: Swirl = { radius: 0, from: 0, to: 0, alpha: 0 };
  private readonly wisp: Wisp = { x: 0, y1: 0, y2: 0, alpha: 0 };
  private readonly flameDisc: FlameDisc = { x: 0, y: 0, radius: 0, colour: 0, alpha: 0 };
  private readonly glowRing: GlowRing = { radius: 0, alpha: 0 };
  /** Each fire area's tongues, by its id: they depend on nothing that changes (#4054). */
  private readonly flameTongues = new Map<number, readonly FlameTongue[]>();
  /**
   * Each signature area's art (#5272), pulse or aura (#5299), and last frame, by effect id:
   * kept once the area has gone, from `goneAt` on the match clock, while
   * what it left on the ground fades.
   */
  private readonly signatureAreas = new Map<
    number,
    { art: AreaArt; frame: GroundPulseFrame; layer: number; goneAt?: number }
  >();
  /** The match clock the ground effects were last drawn at, s: strikes since then shake. */
  private groundClock: number | undefined;
  private readonly domeLayer: DomeLayer = { x: 0, y: 0, radius: 0, alpha: 0 };
  private readonly corner = { x: 0, y: 0 };
  private readonly nextCorner = { x: 0, y: 0 };

  public constructor() {
    super(ArenaScene.KEY);
  }

  /**
   * Point the camera: `view` is at the centre of the canvas, `zoom` CSS px
   * per world unit; `cover` is what the HUD covers.
   */
  public setCamera(asked: CameraView, cover: Cover): void {
    this.cover = cover;
    // An elite's punch (#5274) zooms on top of the player's zoom, never in
    // place of it: picking and the HUD see what the camera shows.
    const punch = this.eliteMoments.zoom(this.now);
    const view = punch === 1 ? asked : { ...asked, zoom: asked.zoom * punch };
    this.view = view;
    const camera = this.cameras.main;
    camera.setZoom(view.zoom);
    // Only the camera snaps (#2393): the leash, picking and the HUD keep
    // `view` as it is.
    const snapped = snapView(view, camera);
    camera.centerOn(snapped.x, snapped.y);
    this.vignette?.place(snapped, view.zoom, camera);
    this.eliteGlow
      ?.setPosition(snapped.x, snapped.y)
      .setScale(camera.width / view.zoom, camera.height / view.zoom);
  }

  /**
   * Let the screen vignette draw, or keep it off whatever the map asks
   * (#4664): the map-shot tool's overview stitches cells shot without it.
   * The deck vignette, anchored to the world, stays.
   */
  public setScreenVignette(allowed: boolean): void {
    this.screenVignette.allowed = allowed;
    this.vignette?.setShown(this.screenVignette.asked && allowed);
  }

  /**
   * The character-sheet tool's pins (#4911): the pose a body's figure
   * stands in whatever it does, by its id, or `undefined` to follow it.
   */
  public setPosePin(pin: (id: string) => StackPose | undefined): void {
    this.posePin = pin;
  }

  /**
   * Every figure, its cape and what it holds multiplied by `colour`
   * instead of the light at its feet, and no badge or glyph on it (#4911):
   * black, the tool's silhouette.
   */
  public setFigureFill(colour: number | undefined): void {
    this.figureFill = colour;
  }

  /** The arena's bounds, which the grid covers and the edge line traces. */
  public setArenaBounds(width: number, height: number): void {
    this.arena = { width, height };
    this.bodyMotion.clear();
    this.eliteSigils.length = 0;
    this.eliteMoments.clear();
    this.onBodyEnds.clear();
    this.statusRenewals.clear();
    this.skillLocks.clear();
    this.guardBeats.clear();
    this.turnBeats.clear();
    this.backfires.clear();
    this.spentEnds.clear();
    this.favorDrops = [];
    this.minionBlows = [];
    this.diseaseWalks = [];
    this.wasDead.clear();
    this.bodyFlashes.length = 0;
    this.bodyDeaths.length = 0;
    this.bodyRespawns.length = 0;
  }

  /**
   * The map the match is played on (#4172): set before its first
   * snapshot, so match start bakes the creatures the map places too.
   */
  public setMatchMap(map: MapData | undefined): void {
    this.matchMap = map;
  }

  /**
   * The box of each name tag drawn last frame (#2738), by actor id, in
   * world units: what a click with Show names held hits. Live, updated
   * in place every frame.
   */
  public nameTagBoxes(): ReadonlyMap<string, Rect> {
    return this.nameBoxes;
  }

  /**
   * Every body, lever, flag, stand and breakable wall the last frame drew
   * (#3634), where it showed and at the depth it drew: what a click or
   * hover picks. Empty before the first frame.
   */
  public drawnClickables(): readonly DrawnClickable[] {
    return this.clickables;
  }

  /** Whether a figure, a held item or a Map 2.0 tile is still queued to bake: the map-shot tool waits for it (#4923). */
  public baking(): boolean {
    return (
      this.stackAtlas?.baking === true ||
      this.heldAtlas?.baking === true ||
      this.environment?.baking() === true
    );
  }

  /**
   * Draws the map with Map Rendering 2.0's renderer (#4925) from the next
   * frame. `undefined` clears the previous map's while the next one loads,
   * and nothing is drawn until it is in (#5206). Its code is a chunk of
   * its own, loaded on demand.
   */
  public setEnvironment(env2: Environment2 | undefined): void {
    this.environment?.destroy();
    this.environment = undefined;
    this.env2 = env2;
    this.drawnMap = undefined;
    this.shownUnbaked = false;
  }

  /**
   * Whether the map's first view is on screen whole (#4933): once every
   * env2 tile in it is baked, or at once while no env2 is loaded yet to wait for. Until then the
   * camera shows nothing, behind the loading screen, so no
   * tile pops in, until the countdown runs (`showMapUnbaked`).
   */
  public mapInView(): boolean {
    return this.env2 === undefined || this.environment?.viewBaked() === true;
  }

  /**
   * Shows the map from now on, its first view baked or not (#4933): once the
   * countdown runs, the match starts with or without this player, and tiles
   * popping in beat playing blind.
   */
  public showMapUnbaked(): void {
    this.shownUnbaked = true;
  }

  /** Whether the camera shows the map: once it is in view, or once it must show unbaked. */
  public mapShown(): boolean {
    return this.shownUnbaked || this.mapInView();
  }

  /** Resolves on the update that has the map in view, or at once if it is. */
  private untilMapInView(): Promise<void> {
    return this.mapInView()
      ? Promise.resolve()
      : new Promise((resolve) => {
          this.inViewWaiters.push(resolve);
        });
  }

  /** What the drawn map costs env2 (#4932): its tiles and moving looks. */
  public mapCost(): MapCost {
    const env2 = this.environment?.cost();
    return { textureBytes: env2?.textureBytes ?? 0, env2 };
  }

  /** Replace the snapshot to draw on the next frame. */
  public setSnapshot(snapshot: ArenaSnapshot): void {
    this.snapshot = snapshot;
    this.bakeRoster();
  }

  /**
   * How the first frame is made (#4318). The menu fight sets it once, before
   * its first snapshot. A watcher goes from steps to now mid-warmup, when its
   * delay ends (#4462): the next frame draws at once, and a stepped chain
   * still running finishes what is left of the same arena; a changed
   * structure bumps the generation and ends it.
   */
  public setWarmup(warmup: Warmup): void {
    this.warmup = warmup;
  }

  /** Resolves once the last `loadGround`'s zone materials (#4311) are in, or are not wanted. */
  public zonesLoaded(): Promise<void> {
    return this.zonesDone;
  }

  /**
   * Resolves once the first frame's work is done: after the first update
   * that draws, or in steps, once the map, its lighting and the roster's
   * figures are (#4318).
   */
  public warmedUp(): Promise<void> {
    return this.warmedUpDone;
  }

  /** Resolves once every roster look is drawn; rejects when a bake worker fails one (#5071). */
  public rosterBaked(): Promise<void> {
    return this.rosterDone;
  }

  /**
   * Bakes the ground of the map `request` names (#4309) in the worker, and
   * keeps its textures for its built stone, and loads its env2: awaited
   * before the map's first snapshot, so the map is drawn once, whole.
   * Rejects when either fails, a map env2 has nothing for too (#5233).
   * Resolves to how long the worker took on the stone, ms.
   */
  public async loadGround(request: GroundRequest): Promise<number> {
    // The previous map's composition is never drawn on this one.
    this.setEnvironment(undefined);
    const load = ++this.groundLoads;
    this.zoneBakes = new Map();
    // Its env2 loads while the stone bakes; a map left by then never takes it.
    const environment = environmentFor(request.mapId).then((env2) => {
      if (load === this.groundLoads) {
        this.setEnvironment(env2);
      }
    });
    // Both awaited at once, so neither's failure goes unhandled while the other runs.
    const [bake] = await Promise.all([bakeGroundOffThread.stone(request), environment]);
    // Left mid-bake (#5040): a stopped scene's textures are gone, and being
    // left is no failure, so it resolves and draws nothing.
    if (load !== this.groundLoads) {
      return bake.ms;
    }
    this.ground = groundTextures(this.textures, bake);
    // Its zones' materials take a second on a map of lava (#4311): baked
    // next, they never hold the first frame up. A zone has no ground until
    // they come, and a map left by then never takes them.
    this.zonesDone = bakeGroundOffThread.zones(request.zones).then(
      (zones) => {
        if (load !== this.groundLoads || this.ground?.mapId !== request.mapId) {
          return;
        }
        this.zoneBakes = new Map(
          zones.zones.flatMap((zone, index) => {
            const art = request.zones[index];
            return art === undefined ? [] : [[zoneMaterialKey(art), zone] as const];
          }),
        );
        this.dropZoneGrounds();
      },
      (error: unknown) => {
        // Its zones keep their flat stand-ins (drawZones).
        console.error(`[arena] zone materials for "${request.mapId}" failed to bake`, error);
      },
    );
    return bake.ms;
  }

  /**
   * Bake every look on the roster into the figure atlas (ADR-0057), once,
   * at match start: never on a body's first draw, so no look hitches a
   * frame mid-fight. One that turns up later bakes off the frame path.
   * The menu fight bakes its roster in steps instead (#4289), so the
   * splash never stalls on it: its bodies are discs until then.
   */
  private bakeRoster(): void {
    const atlas = this.stackAtlas;
    if (atlas === undefined || this.rosterBaking || this.snapshot.actors.length === 0) {
      return;
    }
    this.rosterBaking = true;
    // The roster's held items and arms bake with the bodies, in this task
    // (#4400): a bake in steps left them bare for its first seconds, for
    // ten and more on a slow machine. A body whose weapon is baked into
    // its figure holds nothing apart from it (#4920): none for it.
    const holding = this.snapshot.actors
      .filter(isStackedFigure)
      .filter((actor) => !this.bakesWeapon(actor));
    const held = holding.flatMap((actor) => {
      const accent = teamColour(actor.team);
      const weapon =
        actor.weaponId !== undefined && isWeaponId(actor.weaponId) ? actor.weaponId : "unarmed";
      const offhand =
        actor.offhandId === "shield" || actor.offhandId === "focus" ? [actor.offhandId] : [];
      return [weapon, ...offhand].map((item) => ({ item, accent }));
    });
    if (this.warmup === "steps") {
      this.heldAtlas?.bake(held);
    } else {
      this.heldAtlas?.bakeNow(held);
    }
    // The creatures on the field too (#4171), in the same build and
    // upload. Every other look the seats' professions and the map can
    // bring on then bakes alone, one per task, off the frame path, so it
    // is ready before its summon (#4172): all at once held match start up
    // by half a second. A look that misses both bakes when it appears.
    const { actors } = this.snapshot;
    const creatures = (looks: Iterable<CreatureLook>): StackLook[] =>
      [...looks].map((look) => ({ kind: "creature", look }));
    const roster = [
      ...actors.filter(isStackedFigure).map((actor) => this.stackLook(actor)),
      ...creatures(new Set(actors.flatMap((actor) => actor.creatureLook ?? []))),
    ];
    const later = creatures(
      matchCreatureLooks(
        actors.flatMap((actor) =>
          actor.creatureLook === undefined ? [actor.profession, actor.secondaryProfession] : [],
        ),
        this.matchMap,
      ),
    );
    // The slices' looks are drawn by now; the character looks come from
    // the bake workers (#5071), discs until they do.
    const baked = this.warmup === "steps" ? atlas.bakeInSteps(roster) : atlas.bake(roster);
    void baked.then(
      () => {
        // Stopped: the atlas is dropped, and nothing bakes on.
        if (this.stackAtlas === atlas) {
          this.markRosterBaked();
          atlas.bakeLater(later);
        }
      },
      (error: unknown) => {
        this.failRoster(error);
      },
    );
  }

  /**
   * What `actor`'s figure is painted in: its team's colour, its cape
   * (ADR-0056) and its emblem's frame (#4308), its professions' outfit and accent (#4175), and
   * whether its weapon is baked into it (#4919).
   */
  private stackLook(actor: RenderableActor): BodyStackLook {
    return {
      kind: "body",
      body: teamColour(actor.team),
      cape: actor.cape,
      emblemFrame: emblemFrameOf(actor),
      primary: actor.profession,
      secondary: actor.secondaryProfession,
      armed: this.bakesWeapon(actor),
    };
  }

  /** A canvas texture for the figure atlas, `width` × `height`: a new key every time. */
  private stackSurface(width: number, height: number) {
    this.stackTextures += 1;
    return this.atlasSurface(`stack-atlas-${String(this.stackTextures)}`, width, height);
  }

  /** A canvas texture for the held atlas (#4348): a new key every time. */
  private heldSurface(width: number, height: number) {
    this.heldTextures += 1;
    const surface = this.atlasSurface(`held-atlas-${String(this.heldTextures)}`, width, height);
    this.heldTexture = surface.key;
    return surface;
  }

  /** A canvas texture `key`, `width` × `height`, as an atlas surface. */
  private atlasSurface(key: string, width: number, height: number) {
    const texture = this.textures.createCanvas(key, width, height);
    if (texture === null) {
      throw new Error(`[arena] could not make the atlas ${key}`);
    }
    const context: AtlasContext = texture.context;
    return {
      key,
      context,
      addFrame: (name: string, x: number, y: number, w: number, h: number) => {
        texture.add(name, 0, x, y, w, h);
      },
      refresh: () => {
        texture.refresh();
      },
      refreshRect: (x: number, y: number, w: number, h: number) => {
        if (!uploadCanvasRect(this.renderer, texture, x, y, w, h)) {
          texture.refresh();
        }
      },
      destroy: () => {
        this.textures.remove(key);
      },
    };
  }

  private readonly rebuildStackAtlas = (): void => {
    this.stackAtlas?.rebuild();
    this.heldAtlas?.rebuild();
  };

  /**
   * Ends a warmup in steps where it is (#4318): its steps left do nothing.
   * After a lost context the next update draws everything at once.
   */
  private readonly endWarmup = (): void => {
    if (this.warming && !this.warm) {
      this.warmupGeneration += 1;
      this.warm = true;
      this.markWarmedUp();
    }
  };

  /** Replace the props to draw from the next frame: none clears them. */
  public setProps(props: readonly TutorialProp[]): void {
    this.props = props;
  }

  /** Queue a floating number/label above a world position. */
  public addFloatingText(text: FloatingText): void {
    const placed = placeFloatingText(this.floatingTexts, text, this.cameras.main.zoom);
    if (placed !== undefined) {
      this.floatingTexts.push(placed);
    }
  }

  /**
   * Whether no frame came for over `FRAME_GAP_MAX` (#5814): the tab is
   * hidden, and the browser holds its frames while messages keep coming.
   */
  private asleep(): boolean {
    return this.frameAt !== undefined && now() - this.frameAt > FRAME_GAP_MAX * 1000;
  }

  /** Add a passing effect to its queue, the oldest going past the cap; asleep, nobody would see it. */
  private queueEffect<T>(queue: T[], effect: T): void {
    if (this.asleep()) {
      return;
    }
    queue.push(effect);
    if (queue.length > MAX_QUEUED_EFFECTS) {
      queue.splice(0, queue.length - MAX_QUEUED_EFFECTS);
    }
  }

  /** Back from a hidden tab (#5814): what was playing as it hid is over. */
  private dropQueuedEffects(): void {
    this.areaFlashes = [];
    this.swingFlashes = [];
    this.beaconBolts = [];
    this.signatureStrikes = [];
    this.favorDrops = [];
    this.minionBlows = [];
    this.diseaseWalks = [];
    this.addedBursts = [];
    this.shoutMarks.length = 0;
    this.eliteSigils.length = 0;
  }

  /** Flash where an area skill landed. */
  public addAreaFlash(flash: AreaFlash): void {
    this.queueEffect(this.areaFlashes, flash);
  }

  /**
   * One splash on the water at `at` on `layer` (#4061): the tutorial's
   * wash (#4584) as the tutor's Blind washes off. One still ring under
   * reduced motion.
   */
  public splashAt(at: Vec2, layer: number): void {
    this.waterFx.splash(at.x, at.y, layer, this.reducedMotion);
  }

  /** Mark where you clicked the floor to walk, replacing the last mark (#310). */
  public showWalkMarker(point: Vec2): void {
    this.walkMarker = walkMarkerAt(point);
  }

  /** Flash a melee swing; off under reduced motion, where the damage number says enough. */
  /** The host says `actorId`'s swing struck twice (#561): the off hand stabs too. */
  public struckTwice(actorId: string): void {
    this.attackClocks.get(actorId)?.struckTwice(this.snapshot.clock);
  }

  public addSwingFlash(flash: SwingFlash): void {
    if (!prefersReducedMotion()) {
      this.queueEffect(this.swingFlashes, flash);
    }
  }

  /** Not behind reduced motion, unlike a swing: it is how you learn what hit you. */
  public addBeaconBolt(bolt: BeaconBolt): void {
    this.queueEffect(this.beaconBolts, bolt);
  }

  public addImpacts(impacts: readonly Impact[]): void {
    this.addedImpacts.push(...impacts);
  }

  public addParticleBursts(bursts: readonly ParticleBurst[]): void {
    if (!this.asleep()) {
      this.addedBursts.push(...bursts);
    }
  }

  public addSignatureStrike(strike: SignatureStrike): void {
    const art = signatureOf(strike.skillId)?.impact;
    if (art === undefined) {
      return;
    }
    this.strikeSeed += 1;
    this.queueEffect(this.signatureStrikes, {
      strike,
      art,
      startedAt: this.now,
      seed: this.strikeSeed,
      enchantments: new Map(
        strike.hits.map(({ id }) => {
          const body = this.snapshot.actors.find((actor) => actor.id === id);
          return [id, body === undefined ? 0 : enchantmentsOf(body.statuses)];
        }),
      ),
      conditions: new Map(
        strike.hits.map(({ id }) => {
          const body = this.snapshot.actors.find((actor) => actor.id === id);
          return [id, body === undefined ? undefined : firstConditionOf(body.statuses)];
        }),
      ),
      sourceId: this.sourceOf(strike),
      seen: new Map(),
      spent: undefined,
      before: this.previousBodies,
      exploited: undefined,
      step: undefined,
      shoutedFrom: undefined,
      shaken: false,
    });
  }

  /**
   * The body a strike came from (#5414), where its art draws from there:
   * its bearer when the strike names one (#5647), Ancestors' Rage's; for
   * Tainted Flesh, the bearer its first hit, the attacker, struck.
   */
  private sourceOf(strike: SignatureStrike): string | undefined {
    return strikeSourceId(strike, this.snapshot.actors);
  }

  /** A message disabled skills (#5373): its marks start now on the match clock. */
  public addSkillLocks(message: CombatMessage): void {
    this.skillLocks.add(message, this.clock.read(this.now));
  }

  /** A message blocked or missed attacks (#5392): each target's beat starts now on the match clock. */
  public addGuardBeats(message: CombatMessage): void {
    this.guardBeats.add(message, this.clock.read(this.now));
  }

  /** A message ended statuses by a skill use (#5476): each end stands now on the match clock. */
  public addSpentEnds(message: CombatMessage): void {
    this.spentEnds.add(message, this.clock.read(this.now));
  }

  /** A message turned blows into health (#5394): each body's turn beat starts now on the match clock. */
  public addTurnBeats(turned: ReadonlyMap<string, number>): void {
    this.turnBeats.add(turned, this.clock.read(this.now));
  }

  public addDiseaseRuns(runs: readonly DiseaseRun[]): void {
    for (const run of runs) {
      this.strikeSeed += 1;
      this.queueEffect(this.diseaseWalks, { run, startedAt: this.now, seed: this.strikeSeed });
    }
  }

  public addFavorDrops(drops: readonly FavorDrop[]): void {
    for (const drop of drops) {
      this.queueEffect(this.favorDrops, { drop, startedAt: this.now });
    }
  }

  public addSpiritPayments(payments: readonly SpiritPayment[]): void {
    for (const { spiritId, statusId, amount } of payments) {
      this.crumbleSpirit(spiritId, amount, statusId);
    }
  }

  /**
   * A spirit paid `amount` health for `statusId` (#5511): it crumbles onto its pile and its mark
   * lights. Rejuvenation's payment sheds one flake, whatever the amount (#5570), and so does
   * Agony's (#5635): `paymentCrumble`'s quiet rule, keyed on the status id.
   */
  private crumbleSpirit(spiritId: string, amount: number, statusId: string | undefined): void {
    const crumble = paymentCrumble(statusId, amount, this.spiritPiles.get(spiritId) ?? 0);
    this.spiritSeed += 1;
    this.queueEffect(this.spiritCrumbles, {
      id: spiritId,
      flakes: crumble.flakes,
      startedAt: this.now,
      seed: this.spiritSeed,
    });
    this.spiritLit.set(spiritId, this.now);
    // A payment that killed its spirit has no pile left to land on: the wind took it.
    if (this.spiritSeen?.has(spiritId) === true) {
      this.spiritPiles.set(spiritId, crumble.pile);
    }
  }

  public lightSpirits(ids: readonly string[]): void {
    for (const id of ids) {
      this.spiritLit.set(id, this.now);
    }
  }

  public addSpiritShot(shot: SpiritShot): void {
    this.spiritLit.set(shot.spiritId, this.now);
    // Wanderlust pays for its knockdown in the same message: 7A1's crumble.
    // A sacrifice, not a status payment: no status id, board A's amount-keyed crumble.
    if (shot.sacrifice > 0) {
      this.crumbleSpirit(shot.spiritId, shot.sacrifice, undefined);
    }
    const target = this.drawnActors.find((actor) => actor.id === shot.targetId);
    if (target === undefined) {
      return;
    }
    this.spiritSeed += 1;
    const shooter = this.drawnActors.find((actor) => actor.id === shot.spiritId);
    this.queueEffect(this.spiritLands, {
      shot,
      target: this.landBody(target),
      from: shooter?.position,
      fromTall: shooter === undefined ? undefined : this.spiritTall(shooter.id, shooter.radius),
      startedAt: this.now,
      seed: this.spiritSeed,
    });
  }

  public addDestructionBurst(burst: DestructionBurst): void {
    // Destruction leaves in its burst's own step: just gone or on its wind first, then drawn still.
    // Two of one owner's found together fly no shard: each stands alone at its foe (#5635).
    const urn = lidUrnOf<SpiritSeen | RenderableActor>(
      burst.ownerId,
      [
        [...this.spiritGone.values(), ...this.spiritWinds.map((wind) => wind.seen)],
        this.drawnActors.filter((actor) => actor.creatureLook === BINDING_LOOK && !actor.dead),
      ],
      this.spiritTipped,
      "ritualist.destruction",
    );
    this.spiritSeed += 1;
    this.queueEffect(this.spiritShards, {
      urn: urn === undefined ? undefined : { at: urn.position, layer: urn.layer },
      struck: burst.struck,
      startedAt: this.now,
      seed: this.spiritSeed,
    });
  }

  public addSpiritTurns(ids: readonly string[]): void {
    for (const id of ids) {
      this.spiritTurned.add(id);
    }
  }

  public addRestorationBurst(burst: RestorationBurst): void {
    // The spirit leaves in the burst's own step: drawn still, just gone, or on its wind.
    const urn = urnOf(burst.ownerId, [
      ...this.drawnActors.filter((actor) => actor.creatureLook === BINDING_LOOK),
      ...this.spiritGone.values(),
      ...this.spiritWinds.map((wind) => wind.seen),
    ]);
    if (urn !== undefined) {
      this.spiritTipped.add(urn.id);
    }
    this.spiritSeed += 1;
    this.queueEffect(this.spiritBursts, {
      urn: urn === undefined ? undefined : { at: urn.position, layer: urn.layer },
      raised: burst.raised,
      startedAt: this.now,
      seed: this.spiritSeed,
    });
  }

  public addLifeBurst(burst: LifeBurst): void {
    // Life leaves in its rain's own step: just gone or on its wind first, then drawn still. Two of
    // one owner's found together lift no lid, and the rain falls at the healed alone.
    const urn = lidUrnOf<SpiritSeen | RenderableActor>(
      burst.ownerId,
      [
        [...this.spiritGone.values(), ...this.spiritWinds.map((wind) => wind.seen)],
        this.drawnActors.filter((actor) => actor.creatureLook === BINDING_LOOK && !actor.dead),
      ],
      this.spiritTipped,
    );
    if (urn !== undefined) {
      this.spiritTipped.add(urn.id);
    }
    this.spiritSeed += 1;
    this.queueEffect(this.spiritRains, {
      urn:
        urn === undefined
          ? undefined
          : { at: urn.position, tall: this.spiritTall(urn.id, urn.radius), layer: urn.layer },
      healed: burst.healed,
      startedAt: this.now,
      seed: this.spiritSeed,
    });
  }

  /** How tall the binding spirit `id`'s figure stands, px, as `spiritFrame` has it; a flat disc unseen. */
  private spiritTall(id: string, radius: number): number {
    const body =
      this.drawnActors.find((actor) => actor.id === id) ??
      this.spiritBodies.get(id) ??
      this.spiritWinds.find((wind) => wind.seen.id === id)?.body;
    return body === undefined ? radius : figureTall(body) * body.radius;
  }

  /** `actor` as a land draws on it (#5512). */
  private landBody(
    actor: RenderableActor,
  ): LandBody & { readonly id: string; readonly layer: number } {
    return {
      id: actor.id,
      at: actor.position,
      tall: bodyTall(actor),
      radius: actor.radius,
      layer: actor.layer,
    };
  }

  public addSpiritDeaths(ids: readonly string[]): void {
    for (const id of ids) {
      const body =
        this.drawnActors.find((actor) => actor.id === id) ??
        this.spiritSeen?.get(id) ??
        this.spiritGone.get(id);
      if (body === undefined) {
        continue;
      }
      if (body.creatureLook !== BINDING_LOOK) {
        // A nature spirit's killed end (#5607), over its plain end as it leaves: never joined to it.
        const ritual = this.ritualOf(body.creatureLook, body.creatureSkillId);
        const last = this.drawnActors.find((actor) => actor.id === id) ?? this.spiritBodies.get(id);
        if (ritual !== undefined && last !== undefined) {
          this.queueEffect(this.ritualEnds, {
            art: ritual,
            frame: this.ritualFrame(last),
            layer: last.layer,
            killed: true,
            startedAt: this.now,
          });
        }
      } else {
        this.spiritSeed += 1;
        this.queueEffect(this.spiritLinks, {
          at: body.position,
          layer: body.layer,
          startedAt: this.now,
          seed: this.spiritSeed,
        });
      }
    }
  }

  public addSignetConsumed(ids: readonly string[]): void {
    for (const id of ids) {
      // The creature leaves in the destroy's own step: drawn still, a spirit whose wind is blowing, or a minion.
      const body =
        this.drawnActors.find((actor) => actor.id === id) ??
        this.spiritWinds.find((wind) => wind.seen.id === id)?.body ??
        this.risenGone.get(id);
      if (body !== undefined) {
        this.queueEffect(this.signetCollars, {
          body: {
            at: body.position,
            tall: bodyTall(body),
            radius: body.radius,
            facing: facingOf(body),
          },
          layer: body.layer,
          startedAt: this.now,
        });
      }
    }
  }

  public seenSpirit(id: string): SpiritSeen | undefined {
    return this.spiritSeen?.get(id) ?? this.spiritGone.get(id);
  }

  public addMinionBlow(blow: MinionBlow): void {
    this.minionBlowSeed += 1;
    this.queueEffect(this.minionBlows, { blow, startedAt: this.now, seed: this.minionBlowSeed });
  }

  public addBackfires(message: CombatMessage): void {
    this.backfires.add(message, this.clock.read(this.now));
  }

  public addBodyFlash(flash: BodyFlash): void {
    startReaction(this.bodyFlashes, flash);
  }

  public addShoutMarks(marks: readonly ShoutMark[]): void {
    if (!this.asleep()) {
      addShoutMarks(this.shoutMarks, marks);
    }
  }

  /**
   * Bodies used an elite (#5274): each leaves its sigil, and one in view,
   * anyone's (#5362), punches the camera and warms its edges, unless the
   * player turned Elite moments off or asks for reduced motion.
   */
  public addEliteCasts(casts: readonly EliteCast[]): void {
    if (this.asleep()) {
      return;
    }
    addEliteSigils(this.eliteSigils, casts);
    if (
      anyInView(casts, this.cameras.main.worldView, (position, layer) =>
        this.eliteLift(position, layer),
      )
    ) {
      this.eliteMoments.trigger(this.now, loadEliteMoments() && !this.reducedMotion);
    }
  }

  /**
   * Every icon the arena draws comes from one sheet (#1671), loaded at its
   * own size: one raster at match start, however many skills there are.
   * Name glyphs are drawn in ink, never the profession colour: in the
   * arena, colour is team.
   */
  public preload(): void {
    this.load.svg(ATLAS, `${import.meta.env.BASE_URL}${ARENA_ATLAS_SVG}`);
    this.load.json(ATLAS_MAP, `${import.meta.env.BASE_URL}${ARENA_ATLAS_JSON}`);
  }

  public create(): void {
    // Before the first Graphics: each takes its fill node when it is made.
    if (this.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer) {
      installConvexFillPath(this.renderer);
    }
    const sheet = this.textures.get(ATLAS);
    const map = this.cache.json.get(ATLAS_MAP) as AtlasMap;
    for (const [frame, { x, y, w, h }] of Object.entries(map.frames)) {
      sheet.add(frame, 0, x, y, w, h);
    }
    this.groundGraphics = this.add.graphics().setDepth(GROUND_DEPTH);
    this.lightingPass = new LightingPass(
      this,
      this.renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer &&
        softwareRenderer(rendererName(this.renderer.gl)) &&
        !fullLightingAsked(window.location.search),
    );
    this.vignette = new Vignette(this);
    this.eliteGlow = this.add
      .graphics()
      .setDepth(renderOrder({ kind: "elite-glow" }))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    paintEdgeGlow(this.eliteGlow);
    this.stackAtlas = new StackAtlas(
      (width, height) => this.stackSurface(width, height),
      this.schedule,
      () => performance.now(),
      this.characterDefinitions,
    );
    this.heldAtlas = new HeldAtlas(
      HELD_ITEMS,
      (width, height) => this.heldSurface(width, height),
      (bake) => {
        setTimeout(bake, 0);
      },
      () => performance.now(),
    );
    this.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.rebuildStackAtlas);
    this.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.endWarmup);
    this.bakeRoster();
    this.alt = trackAlt(window);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.shutdown();
    });
    // A destroyed game drops its textures after its scenes: a light's
    // texture still the stamp's then resets the stamp onto a dead scene,
    // which throws and leaves the canvas behind (#3196). Dropped here first.
    this.events.once(Phaser.Scenes.Events.DESTROY, () => {
      this.shutdown();
    });
    this.floorLines = this.add.graphics().setDepth(GRAIN_LINES_DEPTH);
    this.mapGraphics = this.add.graphics().setDepth(MAP_DEPTH);
    this.bands = Array.from({ length: CHARACTER_BANDS }, (_, band) => ({
      body: this.add.graphics().setDepth(renderOrder({ kind: "character", band, part: "body" })),
      badge: this.add.graphics().setDepth(renderOrder({ kind: "character", band, part: "badge" })),
      marks: this.add.graphics().setDepth(renderOrder({ kind: "character", band, part: "marks" })),
      bar: this.add.graphics().setDepth(renderOrder({ kind: "character", band, part: "bar" })),
    }));
    this.barrierGraphics = this.add
      .graphics()
      .setDepth(EFFECT_DEPTH)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.markGraphics = this.add.graphics().setDepth(EFFECT_DEPTH);
    this.signatureAir = this.add.graphics().setDepth(EFFECT_DEPTH);
    this.signatureGround = this.add.graphics().setDepth(this.groundDepth);
    this.markerGraphics = this.add.graphics().setDepth(EDGE_MARKER_DEPTH);
    this.nameUnderline = this.add.graphics().setDepth(OVERLAY_DEPTH);
    this.nameCosmetics = this.add.graphics().setDepth(OVERLAY_DEPTH);
    // Made before any shot's sprite, so under every one at their depth.
    this.shotTrails = this.add.graphics().setDepth(OVERLAY_DEPTH);
    this.shotCores = this.add.graphics().setDepth(OVERLAY_DEPTH + 1);
  }

  public override update(time: number): void {
    if (this.asleep()) {
      this.dropQueuedEffects();
    }
    this.frameAt = now();
    const dt = this.frameSeconds(time);
    const effects = this.markGraphics;
    const floor = this.bandOf(this.snapshot.structure.ground);
    if (effects === undefined || floor === undefined) {
      return;
    }
    for (const { body, badge, marks: bandMarks, bar } of this.bands) {
      body.clear();
      badge.clear();
      bandMarks.clear();
      bar.clear();
    }
    effects.clear();
    this.barrierGraphics?.clear();
    const { body: g } = floor;
    this.now = time / 1000;
    this.reducedMotion = prefersReducedMotion();
    // The menu fight is not on screen until its first frame's work is
    // done in steps (#4318): nothing of it is drawn meanwhile.
    if (this.warmup === "steps" && !this.warm) {
      this.warmUpInSteps();
      return;
    }
    this.recording = [];
    this.drawnActors = this.reactActors(this.liftActors(dt), dt);
    this.observeRisen();
    this.observeSpirits();
    this.clock.observe(this.snapshot.clock, this.now);
    this.observeAttacks();
    const lightAt = passStart();
    this.updateLighting(time);
    passEnd("lighting", lightAt);
    decayShoutMarks(this.shoutMarks, dt);
    decayEliteSigils(this.eliteSigils, dt);
    const glow = this.eliteMoments.glow(this.now);
    this.eliteGlow?.setVisible(glow > 0).setAlpha(glow);
    this.updateGroundEffects();
    this.drawMap();
    if (this.environment !== undefined) {
      // Pixel ratio 1: tiles bake soft on a HiDPI screen. Enough for the PoC.
      const zoom = this.view?.zoom ?? this.cameras.main.zoom;
      this.environment.update(
        this.cameraView(),
        zoom,
        this.view?.targetZoom ?? zoom,
        1,
        this.now,
        this.reducedMotion,
      );
    }
    const inView = this.mapInView();
    this.cameras.main.setVisible(this.mapShown());
    if (inView) {
      for (const waiter of this.inViewWaiters.splice(0)) {
        waiter();
      }
    }
    if (this.warmup === "now" && this.snapshot !== EMPTY_SNAPSHOT && inView) {
      this.markWarmedUp();
    }
    // Only what the camera shows is tessellated (#3240): the map cut once in
    // a while, the zones and the fog, drawn every frame, every frame.
    const view = this.cameraView();
    this.staticCull.cull(view);
    this.drawLifts();
    this.drawBreakables();
    this.drawRipples(dt, view);
    this.drawZones(view);
    this.drawAtmosphere(dt, view);
    for (const graphics of this.zoneGraphicsAll()) {
      cullToView(graphics, view);
    }
    this.drawGroundCosmetics(dt, view);
    // Over the grid and walls, under the actors: a flash never hides a
    // health bar, a status or the target ring.
    this.areaFlashes = decayAreaFlashes(this.areaFlashes, dt);
    for (const flash of this.areaFlashes) {
      const alpha = areaFlashAlpha(flash);
      g.fillStyle(flash.colour, 0.12 * alpha);
      g.fillCircle(flash.position.x, flash.position.y, flash.radius);
      g.lineStyle(2, flash.colour, alpha);
      g.strokeCircle(flash.position.x, flash.position.y, flash.radius);
    }
    this.walkMarker = decayWalkMarker(this.walkMarker, dt);
    if (this.walkMarker !== undefined) {
      this.drawWalkMarker(g, this.walkMarker);
    }
    for (const ping of this.snapshot.pings) {
      this.drawPing(g, ping);
    }
    this.drawGoals();
    this.drawSpawnBubble();
    this.drawPlaces();
    this.drawShrines();
    for (const graphics of this.gateTeamGraphics.values()) {
      graphics.clear();
    }
    for (const [at, gate] of this.snapshot.gates.entries()) {
      this.drawGate(g, gate, at);
    }
    // Each overlay on its own layer's band (#3409): over the deck it
    // stands on, under the bodies there, covered as a body there would be.
    for (const id of this.snapshot.hiddenSwitches) {
      this.leverRises.set(id, undefined);
    }
    for (const lever of this.snapshot.switches) {
      const band = this.bandOf(lever.layer);
      if (band !== undefined) {
        this.drawSwitch(band.body, lever);
      }
    }
    const ready = this.teleportCooldown();
    for (const teleport of this.snapshot.teleports) {
      this.drawTeleport(teleport, ready);
    }
    for (const breakable of this.snapshot.breakables) {
      this.drawBreakableOverlay(effects, breakable);
    }
    this.drawArrivals();
    this.stepCapes(dt);
    this.drawShotShadows(time / 1000);
    // Every form's aura first, under every disc of its band (#3229): it
    // never covers a neighbour.
    for (const actor of this.drawnActors) {
      const band = actor.formed && !actor.dead ? this.bandOf(actor.layer) : undefined;
      if (band !== undefined) {
        const { x, y } = actor.position;
        const breath = formAuraBreath(this.now, cuePhase(actor.id), this.reducedMotion);
        paintFormAura(phaserPainter(band.body), x, y, actor.radius, breath);
      }
    }
    // Each flag's glow or ring under the bodies; the flag itself over them.
    for (const flag of this.snapshot.flags) {
      this.drawFlagGround(flag);
    }
    this.drawProps();
    this.figures.length = 0;
    this.heldDraws.length = 0;
    for (const actor of this.drawnActors) {
      const band = this.bandOf(actor.layer);
      if (band !== undefined) {
        recordBody(this.recording, actor, band.body.depth);
        this.drawActor(band, actor);
      }
    }
    this.drawFlashesAndReturns();
    const cutAt = passStart();
    this.cutAwayTunnels(dt);
    passEnd("cutAwayTunnels", cutAt);
    const fadeAt = passStart();
    this.fadeOverhangs(dt);
    passEnd("fadeOverhangs", fadeAt);
    const decorAt = passStart();
    this.drawMovingDecor(view);
    passEnd("drawMovingDecor", decorAt);
    const outlineAt = passStart();
    this.drawHiddenOutlines();
    passEnd("drawHiddenOutlines", outlineAt);
    this.drawHoverMarker(effects);
    this.drawSwitchLinks(effects);
    // Over the bodies: a carried flag stands above its carrier's head.
    for (const flag of this.snapshot.flags) {
      this.drawFlag(effects, flag);
    }
    this.swingFlashes = decaySwingFlashes(this.swingFlashes, dt);
    // Arcs and hit marks on their body's band, under its health bars and
    // any deck over it (#3292).
    for (const flash of this.swingFlashes) {
      const band = this.bandOf(flash.layer);
      if (band !== undefined) {
        this.drawSwingFlash(band.marks, flash);
      }
    }
    this.beaconBolts = decayBeaconBolts(this.beaconBolts, dt);
    for (const bolt of this.beaconBolts) {
      this.drawBeaconBolt(effects, bolt);
    }
    this.combatParticles.reducedMotion = this.reducedMotion;
    this.combatParticles.step(dt * 1000);
    for (const impact of this.addedImpacts) {
      this.throwImpactSparks(impact);
    }
    for (const burst of this.addedBursts) {
      this.throwBurst(burst);
    }
    this.addedBursts = [];
    this.impacts = mergeImpacts(this.impacts, this.addedImpacts, dt);
    this.addedImpacts = [];
    for (const impact of this.impacts) {
      this.drawImpact(impact);
    }
    this.drawFavorDrops();
    this.drawMinionBlows();
    this.drawSignatureStrikes();
    this.drawDiseaseWalks();
    this.drawRisen();
    this.drawSpirits();
    this.drawCombatParticles();
    this.drawShoutChevrons();
    this.updateBodyFigures();
    this.updateHeldImages();
    this.updateBodyGlyphs();
    this.updateCastBadges();
    this.updateProjectiles(time / 1000);
    this.updateNameLabels();
    this.updateFloatingTexts(dt);
    this.updateEdgeMarkers();
    this.clickables = this.recording;
  }

  /** The graphics pair a body on `layer` draws into. */
  private bandOf(layer: number): (typeof this.bands)[number] | undefined {
    return this.bands[characterBand(layer)];
  }

  /**
   * Every actor where it draws (ADR-0051): its simulated position lifted
   * by its layer's height, eased after a change of layer. On a map of one
   * layer they are the snapshot's own.
   */
  private liftActors(dt: number): readonly RenderableActor[] {
    const { actors, structure } = this.snapshot;
    this.standing.clear();
    for (const actor of actors) {
      this.standing.set(actor.id, actor);
    }
    if (structure.layerCount === 1) {
      this.elevations.clear();
      this.lastLayers.clear();
      this.falls.clear();
      return actors;
    }
    const seen = new Set<string>();
    const lifted = actors.map((actor) => {
      seen.add(actor.id);
      const settled = standingDraw(
        structure,
        this.snapshot.lifts,
        actor.position,
        actor.layer,
        actor.radius,
      );
      const target = settled.lift;
      const known = this.elevations.get(actor.id);
      const was = this.lastLayers.get(actor.id);
      this.lastLayers.set(actor.id, actor.layer);
      if (
        known !== undefined &&
        was === actor.layer + 1 &&
        besideDropOff(structure, actor.position, was)
      ) {
        this.falls.set(actor.id, { from: known, elapsed: 0 });
      }
      const fall = this.falls.get(actor.id);
      const elapsed = (fall?.elapsed ?? 0) + dt;
      if (fall !== undefined) {
        if (elapsed >= DROP_FALL_SECONDS) {
          this.falls.delete(actor.id);
        } else {
          this.falls.set(actor.id, { from: fall.from, elapsed });
        }
      }
      const lift =
        known === undefined || this.reducedMotion
          ? target
          : fall !== undefined
            ? fallLift(fall.from, target, elapsed)
            : easeElevation(known, target, dt);
      this.elevations.set(actor.id, lift);
      return {
        ...actor,
        layer: settled.layer,
        position: { x: actor.position.x, y: actor.position.y - lift },
      };
    });
    for (const id of this.elevations.keys()) {
      if (!seen.has(id)) {
        this.elevations.delete(id);
        this.lastLayers.delete(id);
        this.falls.delete(id);
      }
    }
    return lifted;
  }

  /**
   * Step the cape of every living caped body (#1699) by its drawn
   * movement since last frame: knocked down it stands still, so it
   * folds. A body that jumped (a shadow step, a respawn) starts over;
   * one gone, dead or without a cape keeps none.
   */
  private stepCapes(dt: number): void {
    const seen = new Set<string>();
    for (const actor of this.drawnActors) {
      if (actor.cape === undefined || actor.dead) {
        continue;
      }
      seen.add(actor.id);
      const { x, y } = actor.position;
      const last = this.capes.get(actor.id);
      if (last === undefined) {
        this.capes.set(actor.id, { motion: newCapeMotion(), x, y });
        continue;
      }
      const jumped = capeJumped(Math.hypot(x - last.x, y - last.y), actor.radius);
      if (jumped) {
        reprimeCapeMotion(last.motion);
      }
      const still = jumped || dt <= 0;
      const vx = still ? 0 : (x - last.x) / dt;
      const vy = still ? 0 : (y - last.y) / dt;
      stepCapeMotion(last.motion, dt, { x, y, r: actor.radius, vx, vy, wind: cuePhase(actor.id) });
      last.x = x;
      last.y = y;
    }
    for (const id of this.capes.keys()) {
      if (!seen.has(id)) {
        this.capes.delete(id);
      }
    }
  }

  /**
   * The cape `actor` wears, with its motion and its emblem frame (#3581),
   * none on a form's ash cape; `undefined` for none.
   */
  private wornCape(actor: RenderableActor): WornCape | undefined {
    const motion = this.capes.get(actor.id)?.motion;
    if (actor.cape === undefined || motion === undefined) {
      return undefined;
    }
    return { look: actor.cape, motion, emblemFrame: emblemFrameOf(actor) };
  }

  /**
   * The weapon trail cosmetic behind `actor`'s swing at `frame` (#3579);
   * `undefined` for none. A body whose weapon is `baked` into it (#4920)
   * strikes along its frames' tips at `heading`, sunk by `dip`, looked
   * up only once there is a ribbon to draw.
   */
  private swingTrail(
    actor: RenderableActor,
    frame: AttackFrame,
    baked: boolean,
    heading: number,
    dip: number,
  ): StandingBody["swingTrail"] {
    const look = actor.cosmetics.swing?.look;
    if (look?.kind !== "swing") {
      return undefined;
    }
    const { x, y } = actor.position;
    const ribbon = swingRibbon(
      { x, y, r: actor.radius, facing: actor.facing },
      actor.weaponId,
      frame,
      this.attackClocks.get(actor.id)?.castBeat(this.clock.read(this.now)),
      this.reducedMotion,
      baked ? () => this.bakedSweep(actor, heading, dip) : undefined,
    );
    return ribbon === undefined ? undefined : { ribbon, colour: look.colour };
  }

  /**
   * A gate's plate (#2691): its reach in its team's colour, a stone plate
   * that sinks while held (#3053), a team's breathing under it while held
   * (#4393); an open gate's door swung aside on its layer (#3061, #3053);
   * a drawbridge folding down over `DRAWBRIDGE_FOLD_SECONDS` (#4527), at
   * once under reduced motion. A team plate's gate wears that team's shape,
   * and bursts in its colour as it opens.
   */
  private drawGate(g: Phaser.GameObjects.Graphics, gate: RenderableGate, at: number): void {
    const before = this.gatesSeen.get(at);
    const seen = observeGate(before, gate.open, this.now, DRAWBRIDGE_FOLD_SECONDS);
    this.gatesSeen.set(at, seen);
    const { openedAt } = seen;
    const opened = openedAt === undefined ? undefined : this.now - openedAt;
    if (gate.look === "drawbridge" && openedAt !== undefined) {
      this.drawBridgeLanding(gate, openedAt, before?.landed === false && seen.landed);
    }
    const line = 1 / (this.view?.zoom ?? 1);
    const plate = gate.plate;
    const team = plate?.team;
    if (plate !== undefined) {
      const { x, y } = plate.position;
      const colour = team === undefined ? STAND_NEUTRAL : teamColour(team);
      g.fillStyle(colour, gate.open ? 0.3 : 0.12);
      g.fillCircle(x, y, GATE_PLATE_REACH_UNITS);
      g.lineStyle(2, colour, 0.9);
      g.strokeCircle(x, y, GATE_PLATE_REACH_UNITS);
      if (team !== undefined && gate.open) {
        paintDecor(
          g,
          glowDisc(plate.position, GATE_PLATE_GLOW_UNITS, team, this.now, this.reducedMotion),
          undefined,
          0,
        );
      }
      paintPlate(g, plate.position, gate.open, line, team);
    }
    // The plate lies on the ground; the gate stands on its own layer (#3409).
    const body = this.bandOf(gate.layer)?.body;
    if (body === undefined) {
      return;
    }
    if (team !== undefined) {
      this.drawGateTeam(this.gateTeamGraphicsOn(gate.layer), gate, team, opened, line);
    }
    if (gate.blocks === "bodies-and-shots") {
      this.drawBarrier(body, gate, line);
      return;
    }
    // A shut gate is a wall of the map, and draws with them (#3061).
    if (gate.open) {
      const { ground } = this.snapshot.structure;
      body.save();
      body.translateCanvas(0, -elevationOf(gate.layer, ground));
      const palette = arenaPalette(this.snapshot.structure);
      GATE_ART.open[gate.look](this.gatePainter(body), gate.wall, {
        height: WALL_HEIGHT,
        line,
        palette: gatePalette(gate.look, palette),
        fold:
          this.reducedMotion || openedAt === undefined
            ? 1
            : Math.min(1, (this.now - openedAt) / DRAWBRIDGE_FOLD_SECONDS),
      });
      body.restore();
    }
  }

  /**
   * A drawbridge's landing (#4582), `DRAWBRIDGE_FOLD_SECONDS` after it
   * opened: on the frame it `lands`, a small shake if it is on screen;
   * then its dust cloud over it and anyone on it. Neither under reduced
   * motion; its BANG plays all the same (`soundsForWorld`).
   */
  private drawBridgeLanding(gate: RenderableGate, openedAt: number, lands: boolean): void {
    if (lands) {
      const at = [gateCentre(gate.wall)];
      shakeIfSeen(
        this.cameras.main,
        at,
        BRIDGE_SHAKE_MS,
        BRIDGE_SHAKE_INTENSITY,
        this.reducedMotion,
      );
    }
    const effects = this.markGraphics;
    const age = this.now - openedAt - DRAWBRIDGE_FOLD_SECONDS;
    if (effects === undefined || age < 0 || age >= BRIDGE_DUST_SECONDS) {
      return;
    }
    effects.save();
    effects.translateCanvas(0, -elevationOf(gate.layer, this.snapshot.structure.ground));
    paintBridgeDust(
      this.stonePainter(effects),
      gate.wall,
      age,
      BRIDGE_DUST_LOOK.dust,
      BRIDGE_DUST_LOOK.lit,
      this.reducedMotion,
    );
    effects.restore();
  }

  /** The graphics a gate's team mark on `layer` draws in (#4393), made on first use. */
  private gateTeamGraphicsOn(layer: number): Phaser.GameObjects.Graphics {
    const depth = renderOrder({ kind: "wall-top", layer });
    let g = this.gateTeamGraphics.get(depth);
    if (g === undefined) {
      g = this.add.graphics().setDepth(depth);
      this.gateTeamGraphics.set(depth, g);
    }
    return g;
  }

  /**
   * Whose plate opens `gate` (#4393): `team`'s shape on its door's top, or
   * on the ground in its doorway once open, and its burst `opened` seconds
   * after it opened, out to the door's width.
   */
  private drawGateTeam(
    g: Phaser.GameObjects.Graphics,
    gate: RenderableGate,
    team: Team,
    opened: number | undefined,
    line: number,
  ): void {
    const { ground } = this.snapshot.structure;
    const centre = gateCentre(gate.wall);
    const height = gate.open ? 0 : WALL_HEIGHT;
    const reach =
      gate.wall.kind === "rect" ? Math.max(gate.wall.width, gate.wall.height) / 2 : WALL_HEIGHT;
    const lift = elevationOf(gate.layer, ground);
    paintDecor(g, burstRing(centre, 0, reach, team, opened, this.reducedMotion), undefined, lift);
    g.save();
    g.translateCanvas(0, -lift - height);
    paintGateTeamMark(g, centre, team, line);
    g.restore();
  }

  /**
   * An energy barrier (#3031): its posts, and closed its shimmering
   * curtain on the additive layer; open, a ghost of it. Never among the
   * walls: sight passes it.
   */
  private drawBarrier(g: Phaser.GameObjects.Graphics, gate: RenderableGate, line: number): void {
    const { ground } = this.snapshot.structure;
    const frame = { height: WALL_HEIGHT, line, time: this.reducedMotion ? 0 : this.now };
    const lift = -elevationOf(gate.layer, ground);
    g.save();
    g.translateCanvas(0, lift);
    if (gate.open) {
      BARRIER_ART.ghost(this.stonePainter(g), gate.wall, frame);
    }
    BARRIER_ART.posts(this.stonePainter(g), gate.wall, WALL_HEIGHT, !gate.open);
    g.restore();
    const curtain = this.barrierGraphics;
    if (!gate.open && curtain !== undefined) {
      curtain.save();
      curtain.translateCanvas(0, lift);
      BARRIER_ART.curtain(this.stonePainter(curtain), gate.wall, frame);
      curtain.restore();
    }
  }

  /**
   * Each breakable wall (#3370) on its own graphics: standing with its
   * cracks, growing in as it is hit, chips falling off; sagging and
   * tumbling as it falls; rubble. Redrawn only while something moves.
   */
  private drawBreakables(): void {
    const style = this.breakableStyle;
    const live = new Set(this.snapshot.breakables.map(({ id }) => id));
    for (const [id, drawing] of this.breakableDrawings) {
      if (!live.has(id)) {
        drawing.graphics.destroy();
        this.breakableDrawings.delete(id);
      }
    }
    if (style === undefined) {
      return;
    }
    const { ground } = this.snapshot.structure;
    for (const breakable of this.snapshot.breakables) {
      const wall = style.walls.get(breakable.id);
      if (wall === undefined) {
        continue;
      }
      let drawing = this.breakableDrawings.get(breakable.id);
      if (drawing === undefined) {
        drawing = {
          graphics: this.add
            .graphics()
            .setDepth(renderOrder({ kind: "breakable", layer: breakable.layer })),
          seen: undefined,
          settled: false,
        };
        this.breakableDrawings.set(breakable.id, drawing);
      }
      recordBreakable(this.recording, breakable, this.snapshot.structure, drawing.graphics.depth);
      const seen = observeBreakable(drawing.seen, breakable, this.now);
      if (seen !== drawing.seen) {
        drawing.seen = seen;
        drawing.settled = false;
      }
      // Held still for reduced motion: each change shows at once.
      const motion = !this.reducedMotion;
      const hitAge = seen.hitAt === undefined || !motion ? Infinity : this.now - seen.hitAt;
      const fallAge = seen.fellAt === undefined || !motion ? Infinity : this.now - seen.fellAt;
      const moving = hitAge < Math.max(CRACK_GROW_SECONDS, CHIP_SECONDS) || fallAge < BREAK_SECONDS;
      if (!moving && drawing.settled) {
        continue;
      }
      drawing.settled = !moving;
      const g = drawing.graphics;
      g.clear();
      g.save();
      g.translateCanvas(0, -elevationOf(breakable.layer, ground));
      const painter = this.stonePainter(g);
      const frame = {
        height: style.height,
        line: style.line,
        look: style.look,
        palette: wall.palette,
      };
      if (breakable.statue) {
        // A statue (#4581) is no wall either: it stands as it is, whatever strikes it.
        paintStatue(painter, breakable.wall, { height: style.height, line: style.line });
        g.restore();
        continue;
      }
      if (breakable.target !== undefined) {
        // A target (#4527) is no wall: a bullseye on its post, turned with a flash once felled.
        paintTarget(
          painter,
          breakable.wall,
          breakable.target.rope,
          breakable.health > 0 ? undefined : fallAge,
          {
            height: style.height,
            line: style.line,
          },
        );
        g.restore();
        continue;
      }
      const fraction = breakableHealthFraction(breakable);
      if (breakable.health > 0) {
        const reveal = motion
          ? drawnReveal(seen, breakable.maxHealth, this.now)
          : crackReveal(breakable.health, breakable.maxHealth);
        BREAKABLE_ART.standing(
          painter,
          breakable.wall,
          { network: wall.network, reveal, glow: fraction < 0.5 },
          frame,
        );
        const tip = crackTip(wall.network, crackReveal(breakable.health, breakable.maxHealth));
        if (tip !== undefined && hitAge < CHIP_SECONDS) {
          paintChips(
            painter,
            { x: tip.x, y: tip.y - tip.up },
            hitAge,
            wall.seed + seen.hits,
            style.look.face,
          );
        }
      } else if (fallAge < BREAK_SECONDS) {
        BREAKABLE_ART.falling(
          painter,
          breakable.wall,
          { network: wall.network, reveal: 1, glow: true },
          wall.tumbles,
          fallAge,
          frame,
        );
      } else {
        BREAKABLE_ART.rubble(painter, breakable.wall, wall.tumbles, { ...frame, height: 0 });
      }
      g.restore();
    }
  }

  /**
   * Over a breakable wall (#3031): the dust of its fall (none
   * under reduced motion, #4582), and its health
   * bar while it is hovered or your target. The wall itself draws on its
   * own graphics (#3370).
   */
  private drawBreakableOverlay(
    g: Phaser.GameObjects.Graphics,
    breakable: RenderableBreakable,
  ): void {
    const { structure } = this.snapshot;
    const fellAt = this.breakableDrawings.get(breakable.id)?.seen?.fellAt;
    const look = this.breakableStyle?.look;
    if (
      !this.reducedMotion &&
      fellAt !== undefined &&
      look !== undefined &&
      this.now - fellAt < DUST_SECONDS
    ) {
      g.save();
      g.translateCanvas(0, -elevationOf(breakable.layer, structure.ground));
      paintDust(this.stonePainter(g), breakable.wall, this.now - fellAt, look.dust);
      g.restore();
    }
    const shown = breakable.id === this.snapshot.targetId || breakable.id === this.snapshot.hoverId;
    if (breakable.health <= 0 || !shown) {
      return;
    }
    const anchor = breakableBarAnchor(breakable, structure);
    const fraction = breakableHealthFraction(breakable);
    const left = anchor.x - HEALTH_BAR_WIDTH / 2;
    const top = anchor.y - 8;
    g.fillStyle(HEALTH_BAR_BG, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT);
    g.fillStyle(fraction < 0.35 ? HEALTH_BAR_LOW : HEALTH_BAR_FILL, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH * fraction, HEALTH_BAR_HEIGHT);
  }

  /** `g` as a breakable wall or a barrier draws on it. */
  private stonePainter(g: Phaser.GameObjects.Graphics): StonePainter {
    return {
      ...this.gatePainter(g),
      fillEllipse: (x, y, width, height) => g.fillEllipse(x, y, width, height),
    };
  }

  /** `g` as a door draws on it. */
  private gatePainter(g: Phaser.GameObjects.Graphics): GatePainter {
    return {
      save: () => g.save(),
      restore: () => g.restore(),
      translateCanvas: (x, y) => g.translateCanvas(x, y),
      fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
      fillShape: (shape) => {
        this.fillShape(g, shape);
      },
      strokeShape: (shape) => {
        this.strokeShape(g, shape);
      },
      fillColumn: (shape, height, colour) => {
        this.drawColumn(g, shape, 0, height, colour);
      },
      lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
    };
  }

  /** A switch (#3025): its mark on its layer, the lever raised or thrown, with a flick between (#3053). */
  private drawSwitch(g: Phaser.GameObjects.Graphics, lever: RenderableSwitch): void {
    const seen = this.leverFlips.get(lever.id);
    // The first sight of a lever is no flip: it rests where it is.
    const flip =
      seen?.up === lever.up
        ? seen
        : { up: lever.up, at: seen === undefined ? undefined : this.now };
    this.leverFlips.set(lever.id, flip);
    const { at } = flip;
    const thrown = leverThrown(
      lever.up,
      at === undefined ? undefined : this.now - at,
      this.reducedMotion,
    );
    const lift = recordSwitch(this.recording, lever, this.snapshot.structure.ground, g.depth);
    // A lever seen hidden (#4581) rises out of the floor once it shows.
    if (this.leverRises.has(lever.id) && this.leverRises.get(lever.id) === undefined) {
      this.leverRises.set(lever.id, this.now);
    }
    const risesAt = this.leverRises.get(lever.id);
    const risen = leverRisen(
      risesAt === undefined ? undefined : this.now - risesAt,
      this.reducedMotion,
    );
    g.save();
    g.translateCanvas(0, -lift + (1 - risen) * LEVER_SINK);
    SWITCH_MARK_ART[switchMarkKey(lever.mark)](g, lever.position, thrown);
    g.restore();
  }

  /**
   * What each lever works (#3236), over every cover so a gate under the
   * ground still shows: a hovered or targeted lever's targets outlined in
   * its brass, pulsing, with a dotted line from it to each; a thrown
   * lever's targets flash the same outline for `SWITCH_FLASH_SECONDS`.
   */
  private drawSwitchLinks(g: Phaser.GameObjects.Graphics): void {
    const { ground } = this.snapshot.structure;
    const lift = (point: Vec2, layer: number): Vec2 => ({
      x: point.x,
      y: point.y - elevationOf(layer, ground),
    });
    for (const lever of this.snapshot.switches) {
      const linked = lever.id === this.snapshot.hoverId || lever.id === this.snapshot.targetId;
      const thrownAt = this.leverFlips.get(lever.id)?.at;
      const flash = switchFlashAlpha(thrownAt === undefined ? undefined : this.now - thrownAt);
      const alpha = Math.max(linked ? switchLinkAlpha(this.now, this.reducedMotion) : 0, flash);
      if (alpha <= 0) {
        continue;
      }
      const from = lift(lever.position, lever.layer);
      for (const target of lever.targets) {
        g.lineStyle(SWITCH_LINK_WIDTH, SWITCH_MARK_LOOK.knobUp, alpha);
        g.strokePoints(
          target.outline.map((corner) => {
            const { x, y } = lift(corner, target.layer);
            return new Phaser.Math.Vector2(x, y);
          }),
          true,
        );
        if (linked) {
          g.fillStyle(SWITCH_MARK_LOOK.knobUp, 0.8);
          for (const dot of dotsAlong(
            from,
            lift(target.position, target.layer),
            SWITCH_LINK_DOT_STEP,
          )) {
            g.fillCircle(dot.x, dot.y, SWITCH_LINK_DOT_RADIUS);
          }
        }
      }
    }
  }

  /**
   * A portal (#3030): its entry's swirl and its exit's ring, each on its
   * own layer and in that layer's band (#3409).
   */
  private drawTeleport(teleport: RenderableTeleport, ready: number | undefined): void {
    const { ground } = this.snapshot.structure;
    const time = this.reducedMotion ? 0 : this.now;
    const entry = this.bandOf(teleport.from.layer)?.body;
    if (entry !== undefined) {
      const at = polygonCentre(teleport.from.area);
      entry.save();
      entry.translateCanvas(0, -elevationOf(teleport.from.layer, ground));
      paintTeleportEntry(entry, at, teleport.on, time, teleport.pair, ready);
      const ended = this.teleportCooling.endedAt;
      if (teleport.on && ended !== undefined && !this.reducedMotion) {
        paintTeleportReady(entry, at, teleport.pair, this.now - ended);
      }
      entry.restore();
    }
    const exit = this.bandOf(teleport.to.layer)?.body;
    if (exit !== undefined) {
      exit.save();
      exit.translateCanvas(0, -elevationOf(teleport.to.layer, ground));
      paintTeleportExit(exit, teleport.to.position, teleport.on, teleport.pair);
      exit.restore();
    }
  }

  /**
   * How much of your own portal cooldown is left, 0..1 (#4393), and when
   * it ends, the moment every entry bursts; `undefined` while you may go,
   * and for a spectator, who has none.
   */
  private teleportCooldown(): number | undefined {
    const { actors, clock } = this.snapshot;
    const self = actors.find(({ team }) => team === "self");
    const left = self === undefined ? 0 : self.teleportReadyAt - clock;
    const cooling = left > 0;
    if (this.teleportCooling.cooling && !cooling) {
      this.teleportCooling.endedAt = this.now;
    }
    this.teleportCooling.cooling = cooling;
    return cooling ? Math.min(1, left / TELEPORT_COOLDOWN_SECONDS) : undefined;
  }

  /**
   * Each body's last arrival through a portal (#3030): a burst, then a
   * ring that fades over the cooldown. A body first seen mid-cooldown
   * shows its ring where it stands; one that left takes its ring along.
   */
  private drawArrivals(): void {
    const { actors, clock, structure } = this.snapshot;
    const present = new Set<string>();
    for (const actor of actors) {
      present.add(actor.id);
      if (actor.teleportReadyAt === 0) {
        continue;
      }
      let arrival = this.arrivals.get(actor.id);
      if (arrival?.readyAt !== actor.teleportReadyAt) {
        arrival = { readyAt: actor.teleportReadyAt, at: actor.position, layer: actor.layer };
        this.arrivals.set(actor.id, arrival);
      }
      // On its own layer's band (#3409), as the body that arrived.
      const g = this.bandOf(arrival.layer)?.body;
      if (g === undefined) {
        continue;
      }
      const age = clock - (arrival.readyAt - TELEPORT_COOLDOWN_SECONDS);
      g.save();
      g.translateCanvas(0, -elevationOf(arrival.layer, structure.ground));
      paintArrival(g, arrival.at, age, TELEPORT_COOLDOWN_SECONDS);
      g.restore();
    }
    for (const id of this.arrivals.keys()) {
      if (!present.has(id)) {
        this.arrivals.delete(id);
      }
    }
  }

  /**
   * The Capture Points shrines (#1378, #4385): each a stone plinth and a
   * vessel standing on its point's floor, in the bodies' y-sort, and its
   * presence ring on that floor under them. Rebuilt with the map; the
   * vessel and the ring redraw every frame, for the fill, breath and burst.
   */
  private drawShrines(): void {
    const points = this.snapshot.capturePoints;
    const { structure } = this.snapshot;
    if (this.shrines.map !== this.drawnMap || this.shrines.drawings.length !== points.length) {
      for (const { ground, plinth, vessel } of this.shrines.drawings) {
        ground.destroy();
        plinth.destroy();
        vessel.destroy();
      }
      const colours = materialsOf(structure).decor;
      this.shrines = {
        map: this.drawnMap,
        drawings: points.map((point) => {
          const band = characterBand(point.layer);
          const tall = renderOrder({ kind: "decor", layer: point.layer, band, part: "tall" });
          const plinth = this.add.graphics().setDepth(tall);
          paintDecor(
            plinth,
            shrinePlinth(point.position, colours),
            this.tintAt(point.position, point.layer),
            elevationOf(point.layer, structure.ground),
          );
          return {
            ground: this.add
              .graphics()
              .setDepth(renderOrder({ kind: "goal-mark", layer: point.layer })),
            plinth,
            vessel: this.add.graphics().setDepth(tall + SHRINE_VESSEL_STEP),
            owner: point.owner,
            changedAt: undefined,
          };
        }),
        occluders: points.flatMap((point) =>
          shrineOccluders(point.position, point.layer, elevationOf(point.layer, structure.ground)),
        ),
      };
      this.occluders = [
        ...seenFrom(this.mapOccluders, this.viewerTunnels),
        ...this.objectOccluders(),
      ];
    }
    points.forEach((point, at) => {
      const drawing = this.shrines.drawings[at];
      if (drawing === undefined) {
        return;
      }
      if (point.owner !== drawing.owner) {
        drawing.owner = point.owner;
        drawing.changedAt = this.now;
      }
      const lift = elevationOf(point.layer, structure.ground);
      const age = drawing.changedAt === undefined ? undefined : this.now - drawing.changedAt;
      drawing.ground.clear();
      paintDecor(
        drawing.ground,
        shrineGround(point, this.now, this.reducedMotion, age),
        undefined,
        lift,
      );
      drawing.vessel.clear();
      paintDecor(
        drawing.vessel,
        shrineVessel(point, this.now, this.reducedMotion),
        this.tintAt(point.position, point.layer),
        lift,
      );
    });
  }

  /** What of the shrines, the stand and the altar hides a body behind them (#4323, #4387). */
  private objectOccluders(): Occluder[] {
    return [...this.shrines.occluders, ...this.places.occluders];
  }

  /**
   * The flag stand, the altar and each team's resurrection shrine (#4387):
   * a lit stone base standing on its floor, in the bodies' y-sort, its top
   * lit for its holder or team, and its glow, ring and arc on that floor
   * under them. Rebuilt with the map; the top and ground redraw every frame.
   */
  private drawPlaces(): void {
    const { stand, altar, shrines, structure } = this.snapshot;
    if (
      this.places.map !== this.drawnMap ||
      (this.places.stand === undefined) !== (stand === undefined) ||
      (this.places.altar === undefined) !== (altar === undefined) ||
      this.places.shrines.length !== shrines.length
    ) {
      for (const drawing of [
        ...(this.places.stand === undefined ? [] : [this.places.stand]),
        ...(this.places.altar === undefined ? [] : [this.places.altar]),
        ...this.places.shrines,
      ]) {
        drawing.ground.destroy();
        drawing.base.destroy();
        drawing.top.destroy();
      }
      const stone = materialsOf(structure).decor;
      this.places = {
        map: this.drawnMap,
        stand:
          stand === undefined
            ? undefined
            : this.placeDrawing(stand.position, stand.layer, standBase(stand.position, stone)),
        altar:
          altar === undefined
            ? undefined
            : this.placeDrawing(altar.position, altar.layer, altarBase(altar.position, stone)),
        shrines: shrines.map((shrine) =>
          this.placeDrawing(shrine.position, shrine.layer, rezShrineBase(shrine.position, stone)),
        ),
        occluders: [
          ...(stand === undefined
            ? []
            : standOccluders(stand.position, stand.layer, this.floorLift(stand.layer))),
          ...(altar === undefined
            ? []
            : altarOccluders(altar.position, altar.layer, this.floorLift(altar.layer))),
          ...shrines.flatMap((shrine) =>
            rezShrineOccluders(shrine.position, shrine.layer, this.floorLift(shrine.layer)),
          ),
        ],
      };
      this.occluders = [
        ...seenFrom(this.mapOccluders, this.viewerTunnels),
        ...this.objectOccluders(),
      ];
    }
    const still = this.reducedMotion;
    const now = this.now;
    if (stand !== undefined && this.places.stand !== undefined) {
      const drawing = this.places.stand;
      // The burst fires as the arc fills, not as the holder changes (#4387).
      const shown = stand.holder !== undefined && stand.held >= 1 ? stand.holder : undefined;
      const lift = recordStand(this.recording, stand, structure.ground, drawing.base.depth);
      const flagOn = this.snapshot.flags.some((flag) => flag.spot.place === "stand");
      this.paintPlace(
        drawing,
        shown,
        stand.position,
        stand.layer,
        lift,
        (age) => standGround(stand, now, still, age),
        standTop(stand, flagOn),
      );
      if (stand.id === this.snapshot.targetId) {
        drawing.ground.lineStyle(2, TARGET_RING, 1);
        drawing.ground.strokeCircle(
          stand.position.x,
          stand.position.y - lift,
          STAND_RADIUS + TARGET_RING_OFFSET,
        );
      }
    }
    if (altar !== undefined && this.places.altar !== undefined) {
      this.paintPlace(
        this.places.altar,
        altar.holder,
        altar.position,
        altar.layer,
        this.floorLift(altar.layer),
        (age) => altarGround(altar, now, still, age),
        altarTop(altar, now, still),
      );
    }
    // A body that rose this frame at its own team's shrine bursts it, once
    // a wave however many rose.
    const risen = this.snapshot.actors.filter(
      (actor) => !actor.dead && this.deadLastFrame.has(actor.id),
    );
    this.deadLastFrame = new Set(
      this.snapshot.actors.filter((actor) => actor.dead).map((actor) => actor.id),
    );
    shrines.forEach((shrine, at) => {
      const drawing = this.places.shrines[at];
      if (drawing === undefined) {
        return;
      }
      const rose = risen.some(
        (actor) =>
          (actor.team === "self" ? "ally" : actor.team) === shrine.team &&
          Math.hypot(actor.position.x - shrine.position.x, actor.position.y - shrine.position.y) <=
            SHRINE_RADIUS,
      );
      if (rose) {
        drawing.changedAt = now;
      }
      this.paintPlace(
        drawing,
        drawing.shown,
        shrine.position,
        shrine.layer,
        this.floorLift(shrine.layer),
        (age) => rezShrineGround(shrine, now, still, age),
        rezShrineTop(shrine, now, still),
      );
    });
  }

  /** How high `layer`'s floor lifts what stands on it (ADR-0051). */
  private floorLift(layer: number): number {
    return elevationOf(layer, this.snapshot.structure.ground);
  }

  /** A place's three drawings on `layer`, its stone painted once. */
  private placeDrawing(position: Vec2, layer: number, base: readonly DecorCommand[]): PlaceDrawing {
    const { structure } = this.snapshot;
    const band = characterBand(layer);
    const tall = renderOrder({ kind: "decor", layer, band, part: "tall" });
    const stone = this.add.graphics().setDepth(tall);
    paintDecor(stone, base, this.tintAt(position, layer), elevationOf(layer, structure.ground));
    return {
      ground: this.add.graphics().setDepth(renderOrder({ kind: "goal-mark", layer })),
      base: stone,
      top: this.add.graphics().setDepth(tall + SHRINE_VESSEL_STEP),
      shown: undefined,
      changedAt: undefined,
    };
  }

  /**
   * Redraw a place's ground and top; when what it shows changes to a team,
   * its burst starts. `ground` takes how long ago that was.
   */
  private paintPlace(
    drawing: PlaceDrawing,
    shown: Team | undefined,
    position: Vec2,
    layer: number,
    lift: number,
    ground: (burstAge: number | undefined) => readonly DecorCommand[],
    top: readonly DecorCommand[],
  ): void {
    if (shown !== drawing.shown) {
      drawing.shown = shown;
      drawing.changedAt = shown === undefined ? undefined : this.now;
    }
    const age = drawing.changedAt === undefined ? undefined : this.now - drawing.changedAt;
    drawing.ground.clear();
    paintDecor(drawing.ground, ground(age), undefined, lift);
    drawing.top.clear();
    paintDecor(drawing.top, top, this.tintAt(position, layer), lift);
  }

  /** A flag's or relic's glow, ring or fallen self on its floor, under the bodies (#4387). */
  private drawFlagGround(flag: RenderableFlag): void {
    const band = this.bandOf(flag.layer);
    if (band === undefined) {
      return;
    }
    const art = this.flagArtOf(flag);
    paintDecor(band.body, art.ground, undefined, this.floorLift(flag.layer));
  }

  /**
   * A flag (#1225, #4387): a banner standing at its foot, on the stand, or
   * small on its carrier's back; a relic its reliquary; the target ring
   * when selected.
   */
  private drawFlag(marks: Phaser.GameObjects.Graphics, flag: RenderableFlag): void {
    const lift = recordFlag(this.recording, flag, this.snapshot.structure.ground, marks.depth);
    const art = this.flagArtOf(flag);
    paintDecor(marks, art.standing, this.tintAt(flag.position, flag.layer), lift);
    const { x } = flag.position;
    const y = flag.position.y - lift;
    if (
      flag.id === this.snapshot.targetId &&
      (flag.spot.place === "home" || flag.spot.place === "ground")
    ) {
      marks.lineStyle(2, TARGET_RING, 1);
      marks.strokeCircle(x, y, FLAG_PICK_RADIUS);
    }
  }

  /** `flag`'s art this frame, its foot where it stands: on a carrier's back, the stand's top. */
  private flagArtOf(flag: RenderableFlag): FlagArt {
    const spot = flag.spot;
    const { x, y } = flag.position;
    const rise =
      spot.place === "carried"
        ? FLAG_CARRIED_LIFT + stackOverheadRise(STACK_BAKE_RADIUS)
        : spot.place === "stand"
          ? STAND_HEIGHT
          : 0;
    const carrier =
      spot.place === "carried"
        ? this.snapshot.actors.find((actor) => actor.id === spot.carrierId)?.team
        : undefined;
    return flagArt(
      flag,
      { x, y: y - rise },
      carrier,
      materialsOf(this.snapshot.structure).decor,
      this.now,
      this.reducedMotion,
    );
  }

  /** Hand each attack clock its actor's swing timer; forget those who left. */
  private observeAttacks(): void {
    const present = new Set<string>();
    for (const actor of this.drawnActors) {
      present.add(actor.id);
      if (actor.weaponId === undefined || !isWeaponId(actor.weaponId)) {
        continue;
      }
      let clock = this.attackClocks.get(actor.id);
      if (clock === undefined) {
        clock = new AttackClock();
        this.attackClocks.set(actor.id, clock);
      }
      const total = actor.dead ? 0 : actor.swingTotal;
      const cast = actor.dead ? undefined : actor.attackCast;
      const spell = actor.dead ? undefined : actor.spellCast;
      clock.observe(this.snapshot.clock, actor.swingElapsed, total, actor.weaponId, cast, spell);
    }
    for (const id of this.attackClocks.keys()) {
      if (!present.has(id)) {
        this.attackClocks.delete(id);
        this.lastCastBeats.delete(id);
        this.castCalls.delete(id);
      }
    }
  }

  /**
   * A triangle on the screen edge toward every living body out of view:
   * `foe` or `friend`, a `target` outline round your target's, `ink` for
   * your own, which the follow camera should never need; an outlined one
   * toward each objective out of view (#1413), under the bodies'. Drawn in
   * world space through the inverse of the camera, so it sits still on
   * screen at any zoom.
   */
  private updateEdgeMarkers(): void {
    const g = this.markerGraphics;
    if (g === undefined) {
      return;
    }
    g.clear();
    const view = this.view;
    if (view === undefined) {
      return;
    }
    const screen = { width: this.scale.width, height: this.scale.height };
    const bodies: EdgeThing[] = this.drawnActors.map((actor) => ({
      id: actor.id,
      kind: actor.team === "self" ? "self" : actor.team === "ally" ? "friend" : "foe",
      colour: undefined,
      shrine: undefined,
      position: actor.position,
      dead: actor.dead,
      targeted: actor.id === this.snapshot.targetId,
    }));
    // Objectives first, so a body's marker draws over one it overlaps.
    const things = [...this.objectiveEdgeThings(), ...bodies];
    for (const marker of edgeMarkers(things, view, screen, this.cover)) {
      this.drawEdgeMarker(g, marker, view, screen);
    }
  }

  /** The objectives a mode is played around (#1413), each in the colour the arena draws it. */
  private objectiveEdgeThings(): EdgeThing[] {
    const { stand, altar, capturePoints } = this.snapshot;
    const objective = (
      id: string,
      position: Vec2,
      colour: number,
      shrine?: EdgeShrine,
    ): EdgeThing => ({
      id,
      kind: "objective",
      colour,
      shrine,
      position,
      dead: false,
      targeted: false,
    });
    const owned = (side: Team | undefined): number =>
      side === undefined ? STAND_NEUTRAL : teamColour(side);
    return [
      ...capturePoints.map((point, index) =>
        objective(`capture-point/${String(index)}`, point.position, owned(point.owner), point),
      ),
      ...(altar === undefined ? [] : [objective("altar", altar.position, ALTAR_GOLD)]),
      ...(stand === undefined ? [] : [objective(stand.id, stand.position, owned(stand.holder))]),
    ];
  }

  private drawEdgeMarker(
    g: Phaser.GameObjects.Graphics,
    marker: EdgeMarker,
    view: CameraView,
    screen: { readonly width: number; readonly height: number },
  ): void {
    /** Screen px from the marker, along and across its heading, to a world point. */
    const at = (along: number, across: number): Phaser.Math.Vector2 => {
      const cos = Math.cos(marker.angle);
      const sin = Math.sin(marker.angle);
      const sx = marker.x + along * cos - across * sin;
      const sy = marker.y + along * sin + across * cos;
      return new Phaser.Math.Vector2(
        view.x + (sx - screen.width / 2) / view.zoom,
        view.y + (sy - screen.height / 2) / view.zoom,
      );
    };
    // The tip on the marker point, the base back toward the centre.
    const points = [
      at(0, 0),
      at(-EDGE_MARKER_LENGTH, EDGE_MARKER_WIDTH / 2),
      at(-EDGE_MARKER_LENGTH, -EDGE_MARKER_WIDTH / 2),
    ];
    if (marker.kind === "objective") {
      // Stroked, not filled, so it never reads as a body (#1413).
      g.lineStyle(2 / view.zoom, marker.colour ?? STAND_NEUTRAL, 1);
      g.strokePoints(points, true);
      if (marker.shrine !== undefined) {
        this.drawEdgeShrine(g, marker.shrine, at(-EDGE_MARKER_LENGTH - EDGE_SHRINE_GAP, 0), view);
      }
      return;
    }
    const fill =
      marker.kind === "self" ? SELF_RIM : teamColour(marker.kind === "friend" ? "ally" : "enemy");
    g.fillStyle(fill, 1);
    g.fillPoints(points, true);
    g.lineStyle(
      (marker.targeted ? 2 : BODY_EDGE_WIDTH) / view.zoom,
      marker.targeted ? TARGET_RING : BODY_EDGE,
      1,
    );
    g.strokePoints(points, true);
  }

  /**
   * A shrine's marker beside its arrow (#4385): its owner's shape, none
   * for nobody's, and round it its capture's arc, clockwise from the top.
   */
  private drawEdgeShrine(
    g: Phaser.GameObjects.Graphics,
    shrine: EdgeShrine,
    centre: Phaser.Math.Vector2,
    view: CameraView,
  ): void {
    const px = 1 / view.zoom;
    if (shrine.owner !== undefined) {
      for (const command of shapeMark(shrine.owner, { x: 0, y: 0 })) {
        const points = command.kind === "poly" || command.kind === "outline" ? command.points : [];
        const placed = points.map((p) => ({
          x: centre.x + p.x * EDGE_SHRINE_SCALE * px,
          y: centre.y + p.y * EDGE_SHRINE_SCALE * px,
        }));
        if (command.kind === "poly") {
          g.fillStyle(command.colour, command.alpha);
          tracePath(g, placed);
          g.fillPath();
        } else if (command.kind === "outline") {
          g.lineStyle(px, command.colour, command.alpha);
          tracePath(g, placed);
          g.strokePath();
        }
      }
    }
    if (shrine.capture !== undefined) {
      const top = -Math.PI / 2;
      const r = EDGE_SHRINE_ARC * px;
      g.lineStyle(3 * px, BODY_EDGE, 0.8);
      g.strokeCircle(centre.x, centre.y, r);
      g.lineStyle(2 * px, teamColour(shrine.capture.team), 1);
      g.beginPath();
      g.arc(centre.x, centre.y, r, top, top + shrine.capture.fraction * 2 * Math.PI);
      g.strokePath();
    }
  }

  /**
   * A knocked-down body (#4286): its figure lying on its back on its
   * shadow, the weapon dropped beside it, cross-fading from its standing
   * figure as it tips over and back as it gets up (`knockdownBlend`).
   * Down, it snaps to its heading: it does not turn on its back. The flat
   * lying body while its look has no lying frame yet.
   */
  private drawKnockedDown(band: (typeof this.bands)[number], actor: RenderableActor): void {
    const { body: g } = band;
    const look = this.stackLook(actor);
    const heading = headingBucket(actor.facing);
    const lying = this.stackAtlas?.lyingFrame(look, heading);
    if (lying === undefined) {
      this.drawLyingBody(g, actor);
      return;
    }
    const blend = knockdownBlend(
      actor.knockdownRemaining,
      actor.knockdownTotal,
      this.reducedMotion,
    );
    const { x, y } = actor.position;
    const r = actor.radius;
    const facing = bucketFacing(heading);
    g.fillStyle(0x000000, STACK_SHADOW_ALPHA);
    tracePath(g, lyingShadow(x, y, r, facing));
    g.fillPath();
    if (actor.team === "self") {
      g.lineStyle(2, SELF_RIM, 1);
      tracePath(g, lyingShadow(x, y, r - 2, facing));
      g.strokePath();
    }
    const middle = lyingMiddle(actor, facing, 1);
    this.queueDropped(actor, lyingPose(middle.x, middle.y, r, facing).weapon);
    this.drawFigureBadge(band.badge, actor);
    const figureBand = characterBand(actor.layer);
    this.figures.push({
      actor,
      frame: lying,
      texture: lying.texture,
      band: figureBand,
      rise: 0,
      alpha: blend.lyingAlpha,
      lying: { stretch: blend.lyingStretch },
      cape: undefined,
    });
    const standing =
      blend.standingAlpha > 0 ? this.stackAtlas?.frame(look, heading, "stand") : undefined;
    if (standing !== undefined) {
      this.figures.push({
        actor,
        frame: standing,
        texture: standing.texture,
        band: figureBand,
        rise: 0,
        alpha: blend.standingAlpha,
        cape: this.figureCape(actor, heading, CAPE_HANGING),
      });
    }
  }

  /**
   * A knocked-down body (#545): the disc flattened along its facing, edged
   * as a standing one is, with its weapon dropped beside it (#4348). The
   * off-hand is not drawn: one dropped thing reads, two clutter.
   */
  private drawLyingBody(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    const { x, y } = actor.position;
    const pose = lyingPose(x, y, actor.radius, actor.facing);
    g.fillStyle(this.lit(teamColour(actor.team), actor), 1);
    tracePath(g, pose.body);
    g.fillPath();
    g.lineStyle(BODY_EDGE_WIDTH, BODY_EDGE, 1);
    g.strokePath();
    if (actor.team === "self") {
      g.lineStyle(2, SELF_RIM, 1);
      tracePath(g, lyingPose(x, y, actor.radius - 2, actor.facing).body);
      g.strokePath();
    }
    this.queueDropped(actor, pose.weapon);
  }

  /**
   * Where `actor`'s weapon is in its swing, as its held item shows it: a
   * reduced-motion player sees the carry, and the strike for as long as a
   * hit holds (#4348).
   */
  private heldFrameOf(actor: RenderableActor): AttackFrame {
    return actor.weaponId === undefined || !isWeaponId(actor.weaponId)
      ? REST_FRAME
      : heldFrame(
          this.attackClocks.get(actor.id),
          this.clock.read(this.now),
          actor.weaponId,
          this.reducedMotion,
        );
  }

  /**
   * The items `actor` holds this frame (#4348): the weapon and the
   * off-hand at their hand anchors, queued to be drawn with its figure.
   * An item not baked yet is none: never a flat mark.
   */
  private queueHeld(
    actor: RenderableActor,
    heading: number,
    pose: StackPose,
    dip: number,
  ): HeldBody {
    const body: HeldBody = {
      weaponId: actor.weaponId,
      offhandId: actor.offhandId,
      facing: bucketFacing(heading),
      casting: actor.castProgress !== undefined,
    };
    const atlas = this.heldAtlas;
    if (atlas === undefined) {
      return body;
    }
    const accent = teamColour(actor.team);
    const band = characterBand(actor.layer);
    const { x, y } = actor.position;
    const held = this.heldFrameOf(actor);
    // A figure drawn by its character definition has its own arms (#4919):
    // what it holds apart from it is drawn at its grips.
    const definition = bodyDefinition(this.characterDefinitions, actor.profession);
    const sprites = heldSprites(HELD_ITEMS, body, held);
    heldAtGrips(sprites, definition, heading, pose).forEach((sprite, i) => {
      const frame = atlas.frame({ item: sprite.item, accent }, sprite.key, sprite.hand, heading);
      if (frame !== undefined) {
        this.heldDraws.push({
          id: `${actor.id}#${String(i)}`,
          actor,
          frame,
          x: x + sprite.dx * actor.radius,
          y: y + sprite.dy * actor.radius + dip,
          depthY: y,
          band,
          front: sprite.front,
          alpha: sprite.alpha,
          boost: HELD_DISPLAY_BOOST,
          depth: 1,
        });
      }
    });
    return body;
  }

  /**
   * The weapon a knocked-down body dropped (#545), `at` where it lies:
   * its item's lying-flat frame, in its team's accent, so it stays
   * attributable (#4348).
   */
  private queueDropped(
    actor: RenderableActor,
    at: { readonly x: number; readonly y: number; readonly r: number; readonly facing: number },
  ): void {
    const item =
      actor.weaponId !== undefined && isWeaponId(actor.weaponId) ? actor.weaponId : "unarmed";
    const frame = this.heldAtlas?.frame(
      { item, accent: teamColour(actor.team) },
      "drop",
      "r",
      headingBucket(at.facing),
    );
    if (frame !== undefined) {
      this.heldDraws.push({
        id: `${actor.id}#drop`,
        actor,
        frame,
        x: at.x,
        y: at.y,
        depthY: at.y,
        band: characterBand(actor.layer),
        front: false,
        alpha: 1,
        boost: HELD_DISPLAY_BOOST,
        depth: 1,
      });
    }
  }

  /**
   * One image per held sprite drawn this frame (#4348): its grip at the
   * hand anchor, lit by the light at the body as its figure is, over the
   * figure when nearer the camera than the body's centre and under it
   * otherwise; one no longer drawn hides, and one whose body left goes.
   */
  private updateHeldImages(): void {
    const shown = new Set<string>();
    const depthPerY = this.arena.height > 0 ? FIGURE_DEPTH_SPAN / this.arena.height : 0;
    for (const draw of this.heldDraws) {
      const { actor, frame } = draw;
      shown.add(draw.id);
      let image = this.heldImages.get(draw.id);
      if (image === undefined) {
        image = this.add.image(0, 0, this.heldTexture, frame.name);
        this.heldImages.set(draw.id, image);
      }
      if (image.texture.key !== this.heldTexture) {
        image.setTexture(this.heldTexture, frame.name);
      } else if (image.frame.name !== frame.name) {
        image.setFrame(frame.name);
      }
      const size = (actor.radius / frame.radius) * draw.boost;
      const base = renderOrder({ kind: "character", band: draw.band, part: "figure" });
      const depth = base + Math.min(Math.max(draw.depthY * depthPerY, 0), FIGURE_DEPTH_SPAN * 0.99);
      const covered = hiddenAt(this.occluders, actor.layer, draw.x, draw.y);
      image
        .setOrigin(frame.pivotX / frame.width, frame.pivotY / frame.height)
        .setDisplaySize(frame.width * size, frame.height * size)
        .setPosition(draw.x, draw.y)
        .setDepth(depth + (draw.front ? draw.depth : -draw.depth) * HELD_DEPTH_STEP)
        .setTint(this.bodyTint(actor) ?? 0xffffff)
        .setAlpha(draw.alpha)
        .setVisible(!covered);
    }
    for (const [id, image] of this.heldImages) {
      if (shown.has(id)) {
        continue;
      }
      const owner = id.slice(0, id.lastIndexOf("#"));
      if (this.drawnActors.some((actor) => actor.id === owner)) {
        image.setVisible(false);
      } else {
        image.destroy();
        this.heldImages.delete(id);
      }
    }
  }

  /**
   * The far end of what a standing body holds, where its cast glows;
   * `undefined` holding nothing. Held by a figure drawn by its character
   * definition, at that figure's grip at `heading` in `pose` (#4919).
   */
  private weaponTip(
    actor: RenderableActor,
    frame: AttackFrame,
    held: HeldBody | undefined,
    heading: number,
    pose: StackPose,
  ): Vec2 | undefined {
    const { x, y } = actor.position;
    if (held === undefined) {
      return weaponTipAt(x, y, actor.radius, actor.facing, actor.weaponId, frame);
    }
    const at = this.heldFrameOf(actor);
    const tip = heldTip(HELD_ITEMS, held, at, x, y, actor.radius);
    const definition = bodyDefinition(this.characterDefinitions, actor.profession);
    const main = heldSprites(HELD_ITEMS, { ...held, offhandId: undefined }, at)[0];
    if (tip === undefined || main === undefined) {
      return tip;
    }
    // Moved with the weapon, from where the stacker's hand holds it to the grip.
    const grip = characterGrip(definition, heading, pose, main.hand);
    return {
      x: tip.x + (grip.dx - main.dx) * actor.radius,
      y: tip.y + (grip.dy - main.dy) * actor.radius,
    };
  }

  /**
   * Whether `actor`'s weapon is baked into its figure (#4920): its look is
   * drawn by its character definition and it holds that figure's weapon
   * and no off-hand (#4919). Its figure swings in its own frames, and it
   * draws neither a held item nor a weapon mark.
   */
  private bakesWeapon(actor: RenderableActor): boolean {
    return weaponDrawing(actor, this.characterDefinitions) === "figure";
  }

  /** The far end of the weapon baked into `figure` (#4920), where it stands; `undefined` holding none. */
  private figureTip(actor: RenderableActor, figure: StackFrame, dip: number): Vec2 | undefined {
    if (figure.tip === undefined) {
      return undefined;
    }
    const size = actor.radius / STACK_BAKE_SCALE / figure.radius;
    const { x, y } = actor.position;
    return {
      x: x + (figure.flipped ? -figure.tip.x : figure.tip.x) * size,
      y: y + dip + figure.tip.y * size,
    };
  }

  /**
   * The path a swing's ribbon follows for a body whose weapon is baked
   * into it (#4920): round the body, from the wind-up's weapon tip to the
   * strike's, or `undefined` until both frames are baked.
   */
  private bakedSweep(
    actor: RenderableActor,
    heading: number,
    dip: number,
  ): ((progress: number) => Vec2) | undefined {
    const tipIn = (pose: AttackPose): Vec2 | undefined => {
      const figure = this.stackAtlas?.attackFrame(this.stackLook(actor), heading, pose);
      return figure === undefined ? undefined : this.figureTip(actor, figure, dip);
    };
    const from = tipIn("attack-a");
    const to = tipIn("attack-b");
    if (from === undefined || to === undefined) {
      return undefined;
    }
    return sweepRound(actor.position, from, to);
  }

  /**
   * The corpses `actor`'s cast of `beat`'s skill calls (#5407), picked as
   * the cast begins and held for it, so a corpse exploited by someone else
   * mid-cast keeps its call; `[]` for a skill that needs none.
   */
  private castCorpsesOf(actor: RenderableActor, beat: CastBeat): readonly Point[] {
    const held = this.castCalls.get(actor.id);
    if (held?.skillId === beat.skillId) {
      return held.corpses;
    }
    const rule = getSkill(beat.skillId)?.corpse;
    const corpses =
      rule === undefined
        ? []
        : castCorpses(
            this.drawnActors,
            actor.position,
            actor.layer,
            rule.radius,
            rule.all === true,
          );
    this.castCalls.set(actor.id, { skillId: beat.skillId, corpses });
    return corpses;
  }

  /**
   * The minions that came and went since the last snapshot (#5407): a rise
   * for each that arrived, a vanish where each that left last stood. None
   * for the bodies of a scene's first snapshot, and none when the bodies
   * all go at once, as a match ends or the scene is left.
   */
  private observeRisen(): void {
    if (this.snapshot === this.risenSnapshot) {
      return;
    }
    this.risenSnapshot = this.snapshot;
    if (this.drawnActors.length === 0) {
      this.risenSeen = undefined;
      this.risenBodies = [];
      this.risenBeats = [];
      this.eyes = new Map();
      this.eyeBeats = [];
      return;
    }
    const { arrived, left, seen } = risenChanges(this.risenSeen, this.drawnActors, (actor) =>
      teamColour(actor.team),
    );
    // A creature that changed sides plays the eye beat (#5412); its eye stays
    // open while the owner it turned to keeps it.
    const turns = creatureTurns(this.risenBodies, this.drawnActors);
    this.eyes = eyesAfter(this.eyes, turns, this.drawnActors);
    for (const turn of turns) {
      this.eyeBeats.push({ id: turn.id, ownerId: turn.ownerId, startedAt: this.now });
    }
    this.risenGone = risenLeft(this.risenBodies, this.drawnActors);
    this.previousBodies = this.risenBodies;
    this.risenBodies = this.drawnActors;
    this.risenSeen = seen;
    const delays = riseDelays(arrived);
    arrived.forEach((actor, index) => {
      const look = seen.get(actor.id);
      if (look !== undefined) {
        this.risenBeats.push({
          id: actor.id,
          art: RISEN_LOOKS[look.look].rise,
          rising: true,
          look,
          startedAt: this.now + (delays[index] ?? 0),
        });
      }
    });
    for (const look of left) {
      this.risenBeats.push({
        id: "",
        art: RISEN_LOOKS[look.look].vanish,
        rising: false,
        look,
        startedAt: this.now,
      });
    }
  }

  /**
   * The spirits that came and went since the last snapshot (#5511): an
   * arrival for each that came; the wind where each binding spirit that left
   * last stood, its pile going with it, and a nature spirit's plain end (#5607). None for the bodies of a scene's first snapshot,
   * and none when the bodies all go at once, as a match ends or the scene is left.
   */
  private observeSpirits(): void {
    if (this.snapshot === this.spiritSnapshot) {
      return;
    }
    this.spiritSnapshot = this.snapshot;
    if (this.drawnActors.length === 0) {
      this.spiritSeen = undefined;
      this.spiritBodies = new Map();
      this.spiritGone = new Map();
      this.spiritPiles.clear();
      this.spiritArrivals.clear();
      this.spiritLit.clear();
      this.spiritWinds = [];
      this.ritualEnds = [];
      this.spiritLinks = [];
      this.signetCollars = [];
      this.spiritCrumbles = [];
      this.spiritLands = [];
      this.spiritShards = [];
      this.spiritBursts = [];
      this.spiritRains = [];
      this.spiritTipped.clear();
      this.spiritTurned.clear();
      return;
    }
    const { arrived, left, seen } = spiritChanges(this.spiritSeen, this.drawnActors, (actor) =>
      teamColour(actor.team),
    );
    for (const actor of arrived) {
      this.spiritArrivals.set(actor.id, this.now);
    }
    for (const last of left) {
      const body = this.spiritBodies.get(last.id);
      // A binding spirit leaves on its wind; a nature spirit's patch closes where it stood (#5607).
      const ritual = this.ritualOf(last.creatureLook, last.creatureSkillId);
      if (body !== undefined && last.creatureLook === BINDING_LOOK) {
        const pile = this.spiritPiles.get(last.id) ?? 0;
        this.spiritWinds.push({ seen: last, body, pile, startedAt: this.now });
      } else if (body !== undefined && ritual !== undefined) {
        this.ritualEnds.push({
          art: ritual,
          frame: this.ritualFrame(body),
          layer: last.layer,
          killed: false,
          startedAt: this.now,
        });
      }
      this.spiritPiles.delete(last.id);
      this.spiritArrivals.delete(last.id);
      this.spiritLit.delete(last.id);
    }
    this.spiritGone = new Map(left.map((last) => [last.id, last]));
    this.spiritBodies = new Map(
      this.drawnActors.filter((actor) => seen.has(actor.id)).map((actor) => [actor.id, actor]),
    );
    this.spiritSeen = seen;
  }

  /** How `id`'s figure stands while its arrival plays (#5511); `undefined` once it stands. */
  private spiritArrival(id: string): ReturnType<typeof arrivalLook> | undefined {
    const startedAt = this.spiritArrivals.get(id);
    const t = startedAt === undefined ? 1 : (this.now - startedAt) / ARRIVE_SECONDS;
    return t >= 1 ? undefined : arrivalLook(t, this.reducedMotion);
  }

  /** A binding spirit's frame for its looks (#5511), its feet at `body`'s. */
  private spiritFrame(body: RenderableActor, pile: number): SpiritFrame {
    return {
      at: body.position,
      facing: body.facing,
      // Its standing figure's height: `bodyTall` counts a creature as a flat disc.
      tall: figureTall(body) * body.radius,
      bob: -spiritBob(this.now, cuePhase(body.id), this.reducedMotion),
      skillId: body.creatureSkillId,
      pile,
      reducedMotion: this.reducedMotion,
      seed: cuePhase(body.id),
    };
  }

  /** The ritual art a spirit of `look` planted by `skillId` stands in (#5607): a nature spirit's, if its skill has one. */
  private ritualOf(
    look: CreatureLook | undefined,
    skillId: string | undefined,
  ): SpiritBodyArt | undefined {
    return look === NATURE_LOOK && skillId !== undefined
      ? signatureOf(skillId)?.spiritBody
      : undefined;
  }

  /** A nature spirit's frame for its ritual's art (#5607): its feet, and its halo as its figure draws it. */
  private ritualFrame(body: RenderableActor): SpiritBodyFrame {
    const bob = spiritBob(this.now, cuePhase(body.id), this.reducedMotion);
    // The heading its figure is drawn at, without turning it: `figureHeading` steps the turn.
    const heading = this.bodyMotion.get(body.id)?.turn?.drawn ?? headingBucket(body.facing);
    return {
      at: body.position,
      halo: stagHalo(body.position, bucketFacing(heading), body.radius, bob),
      tall: figureTall(body) * body.radius,
      bob,
      reducedMotion: this.reducedMotion,
      seed: cuePhase(body.id),
    };
  }

  /**
   * The nature spirits' rituals (#5607), culled to the camera: under each
   * living one whose skill has a `spiritBody` its patch, on its layer's
   * ground, opening as it arrives, and its token at the halo, in the air;
   * then the plain ends, then the killed ends over them.
   */
  private drawRituals(air: Phaser.GameObjects.Graphics, view: Box): void {
    const standing = this.drawnActors
      .filter((actor) => actor.creatureLook === NATURE_LOOK && !actor.dead)
      .sort((a, b) => a.position.y - b.position.y);
    for (const actor of standing) {
      const art = this.ritualOf(actor.creatureLook, actor.creatureSkillId);
      const ground = this.signatureGroundOf(actor.layer);
      if (art === undefined || ground === undefined) {
        continue;
      }
      const frame = this.ritualFrame(actor);
      if (!overlaps(art.bounds(frame), view)) {
        continue;
      }
      const startedAt = this.spiritArrivals.get(actor.id);
      const t = startedAt === undefined ? 1 : (this.now - startedAt) / ARRIVAL_SECONDS;
      art.paintPatch(ground, frame, t < 1 ? arrivalOpen(t, this.reducedMotion) : 1);
      if (t < 1) {
        paintArrivalRing(ground, frame, t);
        paintArrivalMotes(air, frame, t);
      }
      art.paintToken(air, frame);
    }
    this.ritualEnds = this.ritualEnds.filter(
      (end) =>
        (this.now - end.startedAt) / (end.killed ? KILLED_END_SECONDS : PLAIN_END_SECONDS) < 1,
    );
    for (const killed of [false, true]) {
      for (const end of this.ritualEnds) {
        const ground = this.signatureGroundOf(end.layer);
        if (
          end.killed !== killed ||
          ground === undefined ||
          !overlaps(end.art.bounds(end.frame), view)
        ) {
          continue;
        }
        const t = (this.now - end.startedAt) / (killed ? KILLED_END_SECONDS : PLAIN_END_SECONDS);
        const frame = { ...end.frame, reducedMotion: this.reducedMotion };
        if (killed) {
          paintKilledEnd(ground, end.art, frame, t);
        } else {
          paintPlainEnd(ground, end.art, frame, t);
        }
      }
    }
  }

  /**
   * The binding spirits' looks (#5511), culled to the camera: under each
   * standing one its stance and pile, at its chest its mark, lit on a
   * payment and read on hover; the arrivals' ash; the crumbles; the snapped
   * links; and the winds, each thinning its figure where it last stood.
   */
  private drawSpirits(): void {
    const air = this.signatureAir;
    if (air === undefined) {
      return;
    }
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    const inView = (frame: SpiritFrame): boolean =>
      overlaps(spiritBounds(frame.at.x, frame.at.y, frame.tall, Math.abs(frame.bob)), view);
    for (const actor of this.drawnActors) {
      const ground = this.signatureGroundOf(actor.layer);
      if (actor.creatureLook !== BINDING_LOOK || actor.dead || ground === undefined) {
        continue;
      }
      const frame = this.spiritFrame(actor, this.spiritPiles.get(actor.id) ?? 0);
      if (!inView(frame)) {
        continue;
      }
      const arriving = this.spiritArrival(actor.id);
      const litAt = this.spiritLit.get(actor.id);
      const lit = (litAt !== undefined && this.now - litAt < LIT_SECONDS) || arriving?.lit === true;
      const read = lit || actor.id === this.snapshot.hoverId ? 1 : SPIRIT_MARK_ALPHA;
      // A tipped urn is the burst's (#5512): the pile stays, the upright stance goes.
      const standing = this.spiritTipped.has(actor.id) ? { ...frame, skillId: undefined } : frame;
      paintSpiritGround(ground, standing, arriving?.taut ?? 1, arriving?.stanceAlpha ?? 1);
      if (arriving !== undefined) {
        const startedAt = this.spiritArrivals.get(actor.id) ?? this.now;
        paintArrivalAsh(air, frame, (this.now - startedAt) / ARRIVE_SECONDS);
      }
      paintSpiritMark(air, frame, lit, (arriving?.markAlpha ?? 1) * read, arriving?.lift ?? 0);
    }
    this.drawRituals(air, view);
    const bodyOf = (id: string): RenderableActor | undefined =>
      this.drawnActors.find((actor) => actor.id === id) ??
      this.spiritWinds.find((wind) => wind.seen.id === id)?.body;
    this.spiritCrumbles = this.spiritCrumbles.filter((crumble) => {
      const t = (this.now - crumble.startedAt) / CRUMBLE_SECONDS;
      const body = bodyOf(crumble.id);
      if (t >= 1 || body === undefined) {
        return false;
      }
      // Under reduced motion the payment is the lit mark and the pile: no falling flakes.
      const frame = this.spiritFrame(body, 0);
      if (!this.reducedMotion && inView(frame)) {
        paintCrumble(air, frame, crumble.flakes, t, crumble.seed);
      }
      return true;
    });
    this.spiritLinks = this.spiritLinks.filter((links) => {
      const t = (this.now - links.startedAt) / LINKS_SECONDS;
      const ground = this.signatureGroundOf(links.layer);
      if (t >= 1) {
        return false;
      }
      if (ground !== undefined && overlaps(spiritBounds(links.at.x, links.at.y, 0), view)) {
        paintSnapped(ground, links.at, t, links.seed);
      }
      return true;
    });
    const drawnBody = (id: string): RenderableActor | undefined =>
      this.drawnActors.find((actor) => actor.id === id);
    this.spiritLands = this.spiritLands.filter((land) => {
      const t = (this.now - land.startedAt) / LAND_SECONDS;
      if (t >= 1) {
        return false;
      }
      // The target where it stands now; one the shot killed and took away, where it was last seen.
      const now = drawnBody(land.target.id);
      const target = now === undefined ? land.target : this.landBody(now);
      const ground = this.signatureGroundOf(target.layer);
      // Bloodsong's steal back runs to its shooter and climbs it (#5635): its box holds both ends.
      const back =
        land.shot.stoleBack && land.from !== undefined && land.fromTall !== undefined
          ? { at: land.from, tall: land.fromTall, radius: 0 }
          : undefined;
      if (ground !== undefined && overlaps(landBounds(target, back), view)) {
        paintSpiritLand(
          air,
          ground,
          land.shot,
          target,
          land.from,
          t,
          this.reducedMotion,
          land.seed,
          land.fromTall,
        );
      }
      return true;
    });
    this.spiritShards = this.spiritShards.filter((shards) => {
      const t = (this.now - shards.startedAt) / SHARDS_SECONDS;
      if (t >= 1) {
        return false;
      }
      // The struck where each stands now; one gone from the frame takes no shard.
      const drawn = shards.struck.flatMap((id) => {
        const body = drawnBody(id);
        return body === undefined ? [] : [body];
      });
      // No urn: the shards stand on the layer of the first struck body still drawn.
      const layer = shards.urn?.layer ?? drawn[0]?.layer;
      const ground = layer === undefined ? undefined : this.signatureGroundOf(layer);
      if (ground !== undefined) {
        paintDestructionBurst(
          ground,
          air,
          shards.urn,
          drawn.map((body) => this.landBody(body)),
          t,
          this.reducedMotion,
          shards.seed,
          (box) => overlaps(box, view),
        );
      }
      return true;
    });
    this.signetCollars = this.signetCollars.filter((spring) => {
      const t = (this.now - spring.startedAt) / CONSUMED_SECONDS;
      const marks = this.bandOf(spring.layer)?.marks;
      if (t >= 1) {
        return false;
      }
      const { at, tall, radius } = spring.body;
      if (marks !== undefined && overlaps(collarBounds(at.x, at.y, tall, radius), view)) {
        paintCollarSpring(marks, spring.body, t, this.reducedMotion);
      }
      return true;
    });
    this.spiritBursts = this.spiritBursts.filter((burst) => {
      const t = (this.now - burst.startedAt) / BURST_SECONDS;
      if (t >= 1) {
        return false;
      }
      const raised = burst.raised.flatMap((id) => {
        const body = drawnBody(id);
        return body === undefined ? [] : [this.landBody(body)];
      });
      const layer = burst.urn?.layer ?? raised[0]?.layer;
      const ground = layer === undefined ? undefined : this.signatureGroundOf(layer);
      if (ground !== undefined && overlaps(burstBounds(burst.urn?.at, raised), view)) {
        paintRestorationBurst(
          ground,
          air,
          burst.urn?.at,
          raised,
          t,
          this.reducedMotion,
          burst.seed,
        );
      }
      return true;
    });
    this.spiritRains = this.spiritRains.filter((rain) => {
      const t = (this.now - rain.startedAt) / RAIN_SECONDS;
      if (t >= 1) {
        return false;
      }
      // The healed where each stands now; one gone from the frame takes no rain.
      const drawn = rain.healed.flatMap((id) => {
        const body = drawnBody(id);
        return body === undefined ? [] : [body];
      });
      const healed = drawn.map((body) => ({ at: body.position, tall: bodyTall(body) }));
      // No urn: the rain falls on the layer of the first healed body still drawn.
      const layer = rain.urn?.layer ?? drawn[0]?.layer;
      const ground = layer === undefined ? undefined : this.signatureGroundOf(layer);
      if (ground !== undefined) {
        paintLifeRain(ground, air, rain.urn, healed, t, this.reducedMotion, rain.seed, (box) =>
          overlaps(box, view),
        );
      }
      return true;
    });
    this.spiritWinds = this.spiritWinds.filter((wind) => {
      const t = (this.now - wind.startedAt) / (WIND_SECONDS + WIND_FADE_SECONDS);
      if (t >= 1) {
        this.spiritTipped.delete(wind.seen.id);
        this.spiritTurned.delete(wind.seen.id);
        return false;
      }
      const ground = this.signatureGroundOf(wind.seen.layer);
      const frame = this.spiritFrame(wind.body, wind.pile);
      const shown = overlaps(
        turnBounds(frame.at.x, frame.at.y, frame.tall, Math.abs(frame.bob)),
        view,
      );
      if (ground === undefined || !shown) {
        return true;
      }
      // Destruction throws its lid on every departure (#5635), and carries the swap when Gaze of
      // Fury destroyed it: no knocked mark then. Another spirit Gaze destroyed leaves on the turn.
      const blown = wind.seen.creatureSkillId === "ritualist.destruction";
      const turned = !blown && this.spiritTurned.has(wind.seen.id);
      const look = turned ? turnLook(t, this.reducedMotion) : windLook(t, this.reducedMotion);
      if (blown) {
        paintBlownLid(ground, frame, t, look.stanceAlpha);
      } else if (turned) {
        paintSpiritTurn(ground, air, frame, t);
      } else {
        const left = this.spiritTipped.has(wind.seen.id) ? { ...frame, skillId: undefined } : frame;
        paintSpiritGround(ground, left, look.taut, look.stanceAlpha);
      }
      if (!turned) {
        paintWindAsh(air, frame, t);
        paintSpiritMark(air, frame, false, look.figureAlpha * SPIRIT_MARK_ALPHA);
      }
      const figure =
        look.figureAlpha > 0 && this.creatureFigures
          ? this.stackAtlas?.frame(
              { kind: "creature", look: BINDING_LOOK },
              this.figureHeading(wind.body),
              "stand",
            )
          : undefined;
      if (figure !== undefined) {
        this.figures.push({
          actor: wind.body,
          frame: figure,
          texture: figure.texture,
          band: characterBand(wind.seen.layer),
          rise: frame.bob,
          alpha: look.figureAlpha,
          cape: undefined,
        });
      }
      return true;
    });
  }

  /** Whether `id`'s figure is still rising (#5407): its rise draws it, not its stacked figure. */
  private rising(id: string): boolean {
    return this.risenBeats.some(
      (beat) => beat.rising && beat.id === id && this.now < beat.startedAt + beat.art.seconds,
    );
  }

  /**
   * The rises and vanishes playing (#5407), culled to the camera, on their
   * layer's ground and the air; and the rot, a drip per pip under each
   * standing minion that degenerates.
   */
  private drawRisen(): void {
    const air = this.signatureAir;
    if (air === undefined) {
      return;
    }
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    this.risenBeats = this.risenBeats.filter((beat) => {
      const t = (this.now - beat.startedAt) / beat.art.seconds;
      if (t >= 1) {
        return false;
      }
      const { position, layer, radius, team } = beat.look;
      const ground = this.signatureGroundOf(layer);
      if (t < 0 || ground === undefined) {
        return true;
      }
      if (overlaps(beat.art.bounds(position.x, position.y, radius), view)) {
        const frame = {
          at: position,
          radius,
          team,
          t,
          reducedMotion: this.reducedMotion,
          seed: cuePhase(beat.id === "" ? `${String(position.x)},${String(position.y)}` : beat.id),
        };
        beat.art.paintGround(ground, frame);
        beat.art.paintAir(air, frame);
      }
      return true;
    });
    for (const actor of this.drawnActors) {
      const drips = rotDrips(actor.healthPips);
      const look = actor.creatureLook;
      if (drips === 0 || actor.dead || !isRisenLook(look) || this.rising(actor.id)) {
        continue;
      }
      const { x, y } = actor.position;
      const ground = this.signatureGroundOf(actor.layer);
      if (
        ground !== undefined &&
        overlaps(RISEN_LOOKS[look].rise.bounds(x, y, actor.radius), view)
      ) {
        paintRot(
          ground,
          actor.position,
          look,
          drips,
          this.clock.read(this.now),
          this.reducedMotion,
          cuePhase(actor.id),
        );
      }
    }
    this.drawEyes(air, view);
  }

  /**
   * Verata's eyes (#5412), culled to the camera, over the bodies: each turn's
   * beat on its creature's skull, with the gaze from the owner it turned to
   * while both stand in the snapshot; and the eyes that stayed open, held.
   * The eye needs no owner in view; the gaze needs both ends.
   */
  private drawEyes(air: Phaser.GameObjects.Graphics, view: Box): void {
    if (this.eyeBeats.length === 0 && this.eyes.size === 0) {
      return;
    }
    const bodyOf = (id: string): RenderableActor | undefined =>
      this.drawnActors.find((actor) => actor.id === id && !actor.dead);
    this.eyeBeats = this.eyeBeats.filter((beat) => this.now - beat.startedAt < EYE_SECONDS);
    const beating = new Set<string>();
    for (const beat of this.eyeBeats) {
      const body = bodyOf(beat.id);
      if (body === undefined) {
        continue;
      }
      beating.add(beat.id);
      const t = (this.now - beat.startedAt) / EYE_SECONDS;
      const skull = skullOf(body.position, bodyTall(body));
      const owner = beat.ownerId === undefined ? undefined : bodyOf(beat.ownerId);
      if (owner !== undefined) {
        const eyes = eyesAbove(owner.position, bodyTall(owner));
        if (overlaps(gazeBounds(eyes, skull), view)) {
          paintGaze(air, eyes, skull, t, this.reducedMotion);
        }
      }
      if (overlaps(eyeBounds(skull), view)) {
        const stayed = beat.ownerId !== undefined && this.eyes.get(beat.id) === beat.ownerId;
        paintEye(air, skull, eyeOpen(t, stayed, this.reducedMotion));
      }
    }
    for (const id of this.eyes.keys()) {
      const body = beating.has(id) ? undefined : bodyOf(id);
      if (body === undefined) {
        continue;
      }
      const skull = skullOf(body.position, bodyTall(body));
      if (overlaps(eyeBounds(skull), view)) {
        paintEye(air, skull, eyeOpen(undefined, true, this.reducedMotion));
      }
    }
  }

  /**
   * The glow at a standing caster's weapon (#3320), at its far end, over
   * the weapon mark and under the bars: it grows with a spell cast, flashes
   * on release and fizzles when stopped short, and throws its motes (#4660).
   */
  private drawCastGlow(
    g: Phaser.GameObjects.Graphics,
    actor: RenderableActor,
    tip: Vec2 | undefined,
  ): void {
    const beat = this.attackClocks.get(actor.id)?.castBeat(this.clock.read(this.now));
    const previous = this.lastCastBeats.get(actor.id);
    this.lastCastBeats.set(actor.id, beat);
    if (beat === undefined || (beat.phase === "casting" && previous?.phase !== "casting")) {
      // A new cast picks its corpses afresh (#5407).
      this.castCalls.delete(actor.id);
    }
    const glow = castGlow(beat, this.reducedMotion);
    if (glow === undefined || tip === undefined || beat === undefined) {
      return;
    }
    // A signature cast (#5279) in place of the glow and its motes, for as long as the glow would be.
    const cast = signatureOf(beat.skillId)?.cast;
    if (cast !== undefined) {
      const view = grownBy(this.cameraView(), SIGNATURE_CAST_REACH);
      const corpses = this.castCorpsesOf(actor, beat);
      // The call runs to its corpses (#5407): the box holds their feet, so a call to one off screen still draws.
      const reach = {
        left: Math.min(tip.x, actor.position.x, ...corpses.map((corpse) => corpse.x)),
        top: Math.min(tip.y, actor.position.y, ...corpses.map((corpse) => corpse.y)),
        right: Math.max(tip.x, actor.position.x, ...corpses.map((corpse) => corpse.x)),
        bottom: Math.max(tip.y, actor.position.y, ...corpses.map((corpse) => corpse.y)),
      };
      const ground = this.signatureGroundOf(actor.layer);
      if (ground !== undefined && this.signatureAir !== undefined && overlaps(reach, view)) {
        const frame = {
          hand: tip,
          feet: actor.position,
          facing: facingOf(actor),
          beat,
          corpses,
          clock: this.clock.read(this.now),
          reducedMotion: this.reducedMotion,
          seed: cuePhase(actor.id),
        };
        cast.paintGround(ground, frame);
        cast.paintAir(this.signatureAir, frame);
      }
      return;
    }
    // The study's glow: a soft disc round a brighter core; dull, weakened (#4661).
    const dull = actor.conditionCues.includes("weakened") ? WEAK_GLOW : 1;
    g.fillStyle(glow.colour, glow.alpha * dull);
    g.fillCircle(tip.x, tip.y, glow.radius);
    g.fillStyle(glow.colour, Math.min(1, glow.alpha + CAST_GLOW_CORE_LIFT) * dull);
    g.fillCircle(tip.x, tip.y, glow.radius * CAST_GLOW_CORE);
    // Its motes (#4660): drawn in from a ring round the glow while it
    // grows, thrown out of it as the cast ends. None off screen.
    if (!this.cameras.main.worldView.contains(tip.x, tip.y)) {
      return;
    }
    this.particleSeed += 1;
    const motes = castMotes(beat, previous, this.particleSeed);
    if (motes !== undefined) {
      this.combatParticles.emit({
        ...motes,
        at: tip,
        radius: motes.kind === "gather" ? CAST_MOTE_RING : glow.radius * CAST_GLOW_CORE,
        lift: 0,
        layer: actor.layer,
        seed: this.particleSeed,
      });
    }
  }

  /** Where `actor`'s weapon is in its swing, `REST_FRAME` for none. */
  private weaponFrame(actor: RenderableActor): AttackFrame {
    return actor.weaponId === undefined || !isWeaponId(actor.weaponId)
      ? REST_FRAME
      : shownFrame(
          this.attackClocks.get(actor.id),
          this.clock.read(this.now),
          actor.weaponId,
          this.reducedMotion,
        );
  }

  /** The walk marker (#310): cased like the weapon mark, a 4 px `edge` under a 2 px `ink` core. */
  private drawWalkMarker(g: Phaser.GameObjects.Graphics, marker: WalkMarker): void {
    const alpha = walkMarkerAlpha(marker, prefersReducedMotion());
    const ticks = walkMarkerTicks(marker);
    for (const [width, colour] of [
      [4, BODY_EDGE],
      [2, SELF_RIM],
    ] as const) {
      g.lineStyle(width, colour, alpha);
      g.beginPath();
      for (const [from, to] of ticks) {
        g.moveTo(from.x, from.y);
        g.lineTo(to.x, to.y);
      }
      g.strokePath();
    }
  }

  /**
   * A ping (#443): a `friend` pin on the spot, cased in `edge`, and a ring
   * that grows from it and fades. Under the actors, as the walk marker is.
   */
  private drawPing(g: Phaser.GameObjects.Graphics, ping: RenderablePing): void {
    const { x, y } = ping.position;
    const ring = pingRing(ping.remaining, prefersReducedMotion());
    const friend = teamColour("ally");
    g.lineStyle(2, friend, ring.alpha);
    g.strokeCircle(x, y, ring.radius);
    const head = y - PING_PIN_HEIGHT;
    for (const [width, colour] of [
      [4, BODY_EDGE],
      [2, friend],
    ] as const) {
      g.lineStyle(width, colour, 1);
      g.lineBetween(x, y, x, head);
    }
    g.fillStyle(friend, 1);
    g.fillCircle(x, head, PING_HEAD_RADIUS);
    g.lineStyle(1.5, BODY_EDGE, 1);
    g.strokeCircle(x, head, PING_HEAD_RADIUS);
  }

  /**
   * Your spawn bubble (#3909) on its layer, over the floor and under the
   * bodies, so it never hides one. Once gone from the snapshot it fades
   * out, then its graphics go. A step onto its edge is a bump.
   */
  private drawSpawnBubble(): void {
    const current = this.snapshot.spawnBubble;
    if (current !== undefined) {
      this.spawnBubble = {
        touching: false,
        bump: undefined,
        ...this.spawnBubble,
        bubble: current,
        goneAt: undefined,
      };
    } else if (this.spawnBubble !== undefined && this.spawnBubble.goneAt === undefined) {
      this.spawnBubble.goneAt = this.now;
    }
    const held = this.spawnBubble;
    const fade = spawnBubbleFade(held?.goneAt === undefined ? undefined : this.now - held.goneAt);
    if (held === undefined || fade <= 0) {
      this.spawnBubble = undefined;
      this.spawnBubbleGraphics?.destroy();
      this.spawnBubbleGraphics = undefined;
      return;
    }
    const { bubble, layer } = held.bubble;
    const self = this.drawnActors.find(({ team }) => team === "self");
    const contact =
      self === undefined || held.goneAt !== undefined
        ? undefined
        : spawnBubbleContact(bubble, self.position);
    if (contact !== undefined && !held.touching) {
      held.bump = { on: contact, at: this.now };
    }
    held.touching = contact !== undefined;
    const depth = renderOrder({ kind: "goal-mark", layer });
    const g = (this.spawnBubbleGraphics ??= this.add.graphics());
    g.clear().setDepth(depth);
    g.save();
    g.translateCanvas(0, -elevationOf(layer, this.snapshot.structure.ground));
    for (const command of spawnBubbleCommands(
      bubble,
      self?.position,
      this.now,
      held.bump === undefined ? undefined : { at: held.bump.on, seconds: this.now - held.bump.at },
      this.reducedMotion,
      fade,
      1 / (this.view?.zoom ?? 1),
    )) {
      if (command.kind === "quad") {
        const [a, b, c, d] = command.points;
        g.fillStyle(command.colour, command.alpha);
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
        g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
      } else if (command.kind === "rim") {
        g.lineStyle(command.width, command.colour, command.alpha);
        g.beginPath();
        for (const [index, point] of command.points.entries()) {
          if (index === 0) {
            g.moveTo(point.x, point.y);
          } else {
            g.lineTo(point.x, point.y);
          }
        }
        g.closePath();
        g.strokePath();
      } else {
        g.lineStyle(command.width, command.colour, command.alpha);
        g.strokeCircle(command.at.x, command.at.y, command.radius);
      }
    }
    g.restore();
  }

  /** Whether your spawn bubble (#3909) is in the scene, for the e2e specs. */
  public spawnBubbleShown(): boolean {
    return this.spawnBubbleGraphics !== undefined;
  }

  /**
   * The goals on the ground (#3221) on their layers, over the floor and
   * under the bodies; a goal gone from the snapshot fades out, then is
   * dropped. A portal (#3222) is a map portal's entry, always on.
   */
  private drawGoals(): void {
    for (const graphics of this.goalGraphics.values()) {
      graphics.clear();
    }
    const current = new Set<string>();
    for (const mark of this.snapshot.goals) {
      current.add(mark.id);
      this.goals.set(mark.id, { mark, goneAt: undefined });
    }
    const ground = this.snapshot.structure.ground;
    for (const [id, goal] of this.goals) {
      if (!current.has(id) && goal.goneAt === undefined) {
        goal.goneAt = this.now;
      }
      const fade =
        goal.mark.kind === "portal" && goal.goneAt !== undefined
          ? 0
          : goalMarkFade(goal.goneAt === undefined ? undefined : this.now - goal.goneAt);
      if (fade <= 0) {
        this.goals.delete(id);
        continue;
      }
      const depth = renderOrder({ kind: "goal-mark", layer: goal.mark.layer });
      let g = this.goalGraphics.get(depth);
      if (g === undefined) {
        g = this.add.graphics().setDepth(depth);
        this.goalGraphics.set(depth, g);
      }
      g.save();
      g.translateCanvas(0, -elevationOf(goal.mark.layer, ground));
      if (goal.mark.kind === "portal") {
        paintTeleportEntry(
          g,
          goal.mark.position,
          true,
          this.reducedMotion ? 0 : this.now,
          0,
          undefined,
        );
        g.restore();
        continue;
      }
      for (const command of goalMarkCommands(
        goal.mark.position,
        this.now,
        this.reducedMotion,
        fade,
      )) {
        switch (command.kind) {
          case "disc":
            g.fillStyle(command.colour, command.alpha);
            g.fillCircle(command.at.x, command.at.y, command.radius);
            break;
          case "ring":
            g.lineStyle(command.width, command.colour, command.alpha);
            g.strokeCircle(command.at.x, command.at.y, command.radius);
            break;
          case "band":
            g.fillStyle(command.colour, command.alpha);
            g.fillRect(
              command.at.x - command.width / 2,
              command.at.y - command.height,
              command.width,
              command.height,
            );
            break;
        }
      }
      g.restore();
    }
  }

  /**
   * The props (#3326) just over their layer's walls' depth, lit where they
   * stand: the holy chamber (#4553) on the layer's ground, lifted by the
   * layer's height. The
   * blessing's ring lies under its body, unlit as a goal is; a carried
   * relic rides over its carrier's figure.
   */
  private drawProps(): void {
    for (const graphics of this.propGraphics.values()) {
      graphics.clear();
    }
    const { ground } = this.snapshot.structure;
    const stone = materialsOf(this.snapshot.structure).decor;
    for (const prop of this.props) {
      const depth = renderOrder(
        prop.kind === "blessing-ring"
          ? { kind: "goal-mark", layer: prop.layer }
          : { kind: "wall-top", layer: prop.layer },
      );
      let g = this.propGraphics.get(depth);
      if (g === undefined) {
        g = this.add.graphics().setDepth(depth);
        this.propGraphics.set(depth, g);
      }
      const lift = elevationOf(prop.layer, ground);
      if (prop.kind === "blessing-ring") {
        paintDecor(
          g,
          blessingRingCommands(prop.position, this.now, this.reducedMotion),
          undefined,
          lift,
        );
        continue;
      }
      const tint = this.tintAt(prop.position, prop.layer);
      paintDecor(g, chamberCommands(prop, stone, this.now, this.reducedMotion), tint, lift);
    }
  }

  /** Your team's called foe (#443): a `condition` chevron over it, cased like the weapon mark. */
  private drawCallChevron(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    const points = callChevron(actor, this.cameras.main.zoom);
    for (const [width, colour] of [
      [5, BODY_EDGE],
      [3, CALL_CHEVRON],
    ] as const) {
      g.lineStyle(width, colour, 1);
      g.strokePoints(points.map(({ x, y }) => new Phaser.Math.Vector2(x, y)));
    }
  }

  /**
   * Every signature strike still playing (#5279), at its age: its ground
   * art with the ground effects (on its deck's, for a strike on a deck),
   * its burst over the bodies. A strike out of the camera view is not
   * painted, and its shake is spent unseen on its first frame.
   */
  private drawSignatureStrikes(): void {
    const air = this.signatureAir;
    if (air === undefined) {
      return;
    }
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    const landed: Point[] = [];
    let shake: Shake | undefined;
    this.signatureStrikes = this.signatureStrikes.filter((live) => {
      const frame = this.strikeFrame(live);
      if (frame === undefined || frame.age > live.art.life(frame)) {
        return false;
      }
      const landedInView = overlaps(live.art.bounds(frame.at.x, frame.at.y, frame.radius), view);
      if (!live.shaken && landedInView && live.art.shake !== undefined) {
        landed.push(frame.at);
        shake = live.art.shake;
      }
      live.shaken = true;
      const ground = this.signatureGroundOf(live.seen.get(strikeAnchor(live.strike))?.layer ?? 0);
      if (strikeSeen(live.art, frame, view) && ground !== undefined) {
        live.art.paintGround(ground, frame);
        live.art.paintAir(air, frame);
      }
      return true;
    });
    if (shake !== undefined) {
      shakeIfSeen(this.cameras.main, landed, shake.ms, shake.intensity, this.reducedMotion);
    }
  }

  /** Disease walking (#5414): each run from body to body where both stand now; none once either has gone. */
  private drawDiseaseWalks(): void {
    const air = this.signatureAir;
    this.diseaseWalks = this.diseaseWalks.filter(
      ({ startedAt }) => this.now - startedAt < WALK_SECONDS,
    );
    if (air === undefined) {
      return;
    }
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    for (const { run, startedAt, seed } of this.diseaseWalks) {
      const from = this.drawnActors.find((actor) => actor.id === run.fromId);
      const to = this.drawnActors.find((actor) => actor.id === run.targetId);
      const ground = to === undefined ? undefined : this.signatureGroundOf(to.layer);
      if (from === undefined || to === undefined || ground === undefined) {
        continue;
      }
      const walk: DiseaseWalk = { from: from.position, to: to.position, tall: bodyTall(to) };
      if (overlaps(walkBounds(walk), view)) {
        const age = this.now - startedAt;
        paintWalkGround(ground, walk, age, this.reducedMotion, seed);
        paintWalkAir(air, walk, age, this.reducedMotion);
      }
    }
  }

  /**
   * A signature strike this frame: its bodies where they stand now, or
   * where they were last seen; its area lifted as its first body is, or
   * as its caster is when it hit nobody (#5336), and one cast on its
   * caster that hit nobody where its caster stands, as one that only gave
   * its caster Energy for an art that asks for it (#5386). `undefined` for a
   * strike none of whose bodies was ever seen.
   */
  private strikeFrame(live: (typeof this.signatureStrikes)[number]): ImpactFrame | undefined {
    const { strike, seen } = live;
    const hits: ImpactHit[] = [];
    const ids = strike.hits.length === 0 ? [strike.casterId] : strike.hits.map(({ id }) => id);
    for (const id of ids) {
      // A minion the strike killed may leave before its message is read:
      // Taste of Death's (#5408) lands where it last stood, dead.
      const struck = struckBody(id, this.drawnActors, this.risenGone, seen.has(id));
      if (struck !== undefined) {
        const { body: actor, gone } = struck;
        const lift = (this.standing.get(id)?.position.y ?? actor.position.y) - actor.position.y;
        seen.set(id, {
          // Dead when it was added or since (#5421): a hex's end trigger can reach a corpse.
          dead: gone || actor.dead || seen.get(id)?.dead === true,
          at: actor.position,
          tall: bodyTall(actor),
          facing: facingOf(actor),
          lift,
          layer: actor.layer,
        });
      }
    }
    for (const hit of strike.hits) {
      const body = seen.get(hit.id);
      if (body !== undefined) {
        hits.push({
          ...hit,
          at: body.at,
          tall: body.tall,
          facing: body.facing,
          dead: body.dead,
          enchantments: live.enchantments.get(hit.id) ?? 0,
          firstCondition: live.conditions.get(hit.id),
        });
      }
    }
    const first = hits[0];
    const anchor = seen.get(strikeAnchor(strike));
    const lift = anchor?.lift ?? 0;
    const alone = playsAtCaster(strike, live.art) ? anchor?.at : undefined;
    const at =
      strike.area === undefined
        ? (first?.at ?? alone)
        : { x: strike.area.x, y: strike.area.y - lift };
    if (at === undefined) {
      return undefined;
    }
    const caster = this.drawnActors.find((drawn) => drawn.id === strike.casterId);
    live.spent ??= this.spentAt(strike.spentId);
    live.shoutedFrom ??=
      caster === undefined
        ? undefined
        : { at: caster.position, facing: facingOf(caster), radius: caster.radius };
    if (caster !== undefined && this.now - live.startedAt <= STRIKE_RESOLVE) {
      this.resolveStrike(live, caster);
    }
    return {
      at,
      radius: strike.area?.radius ?? ACTOR_RADIUS,
      caster:
        caster === undefined
          ? undefined
          : { x: caster.position.x, y: caster.position.y - bodyTall(caster) * CASTER_HAND },
      casterFeet: caster === undefined ? undefined : caster.position,
      hits,
      energy: strike.energy,
      lengthened: strike.lengthened,
      burnSeconds: strike.burnSeconds,
      casterPaid: strike.casterPaid,
      casterLost: strike.casterLost,
      casterApplied: strike.casterApplied,
      casterRemoved: strike.casterRemoved,
      spent: live.spent,
      exploited: live.exploited,
      step: live.step,
      shoutedFrom: live.shoutedFrom,
      casterDown: strike.casterDown,
      fallen: strike.fallen.flatMap((id) => {
        // A corpse raised or gone drops its thread (#5503).
        const body = this.drawnActors.find((drawn) => drawn.id === id);
        return body?.dead === true ? [body.position] : [];
      }),
      source:
        live.sourceId === undefined
          ? undefined
          : this.drawnActors.find((drawn) => drawn.id === live.sourceId)?.position,
      age: this.now - live.startedAt,
      reducedMotion: this.reducedMotion,
      seed: live.seed,
    };
  }

  /**
   * A strike's caster's step and the corpse it exploited (#5411), each
   * pinned once found: the step from where its caster stood the snapshot
   * before, the corpse within its skill's reach of where it stood before
   * the step.
   */
  private resolveStrike(
    live: (typeof this.signatureStrikes)[number],
    caster: RenderableActor,
  ): void {
    const { strike } = live;
    const was = live.before.find((body) => body.id === strike.casterId)?.position;
    if (strike.stepped && live.step === undefined && was !== undefined) {
      live.step = stepOf(was, caster.position, caster.radius);
    }
    const rule = getSkill(strike.skillId)?.corpse;
    if (rule !== undefined && live.exploited === undefined) {
      live.exploited = exploitedBy(
        live.before,
        this.drawnActors,
        live.step?.from ?? caster.position,
        caster.layer,
        rule.radius,
      );
    }
  }

  /**
   * Where the minion `id` stands, or last stood if it left at the last
   * snapshot change (#5408): a spent minion's message may come either side
   * of the snapshot it leaves in. A spent binding spirit (#5681) has always
   * left by its message: where it stood is read off the spirits that left
   * at the last change, then off the winds still blowing, by its id.
   * `undefined` for no id, or one never seen.
   */
  private spentAt(id: string | undefined): Point | undefined {
    if (id === undefined) {
      return undefined;
    }
    return (
      this.drawnActors.find((drawn) => drawn.id === id)?.position ??
      this.risenGone.get(id)?.position ??
      this.spiritGone.get(id)?.position ??
      this.spiritWinds.find((wind) => wind.seen.id === id)?.seen.position
    );
  }

  /** A skill's impact on a body (#1139), where that body is now; none once it has left the state. */
  private drawImpact(impact: Impact): void {
    const actor = this.drawnActors.find((a) => a.id === impact.anchorId);
    const g = actor === undefined ? undefined : this.bandOf(actor.layer)?.marks;
    if (actor === undefined || g === undefined) {
      return;
    }
    const { x, y } = actor.position;
    for (const mark of impactMarks(impact, actor.radius, this.reducedMotion)) {
      if (mark.kind === "spike") {
        if (mark.outlined) {
          g.lineStyle(mark.width + IMPACT_OUTLINE, IMPACT_OUTLINE_COLOUR, mark.alpha);
          g.lineBetween(x + mark.from.x, y + mark.from.y, x + mark.to.x, y + mark.to.y);
        }
        g.lineStyle(mark.width, impact.colour, mark.alpha);
        g.lineBetween(x + mark.from.x, y + mark.from.y, x + mark.to.x, y + mark.to.y);
      } else if (mark.kind === "tint") {
        g.fillStyle(impact.colour, mark.alpha);
        g.fillCircle(x, y, mark.radius);
      } else {
        g.lineStyle(IMPACT_LINE_WIDTH, impact.colour, mark.alpha);
        g.strokeCircle(x, y, mark.radius);
      }
    }
  }

  /** The Divine Favor drops (#5433), each on its body's brow where it is now; none once it has left. */
  private drawFavorDrops(): void {
    this.favorDrops = this.favorDrops.filter(
      ({ startedAt }) => this.now - startedAt < FAVOR_DROP_SECONDS,
    );
    for (const { drop, startedAt } of this.favorDrops) {
      const actor = this.drawnActors.find((a) => a.id === drop.anchorId);
      const g = actor === undefined ? undefined : this.bandOf(actor.layer)?.marks;
      if (actor === undefined || g === undefined || actor.dead) {
        continue;
      }
      paintFavorDrop(
        g,
        { at: actor.position, tall: bodyTall(actor), radius: actor.radius },
        this.now - startedAt,
        drop.doubled,
        this.reducedMotion,
      );
    }
  }

  /**
   * The minion blows (#5416), each on its bodies where they are now, on the
   * minion's band; a body that has left or died is skipped by the look.
   */
  private drawMinionBlows(): void {
    this.minionBlows = this.minionBlows.filter(
      ({ startedAt }) => this.now - startedAt < MINION_BLOW_SECONDS,
    );
    for (const { blow, startedAt, seed } of this.minionBlows) {
      const bodyOf = (id: string | undefined) => {
        const actor = this.drawnActors.find((a) => a.id === id);
        return actor === undefined || actor.dead
          ? undefined
          : { at: actor.position, tall: bodyTall(actor), radius: actor.radius, layer: actor.layer };
      };
      const minion = bodyOf(blow.minionId);
      const target = bodyOf(blow.targetId);
      const owner = bodyOf(blow.ownerId);
      const layer = (minion ?? target ?? owner)?.layer;
      const g = layer === undefined ? undefined : this.bandOf(layer)?.marks;
      if (g === undefined) {
        continue;
      }
      paintMinionBlow(
        g,
        blow,
        { minion, target, owner },
        this.now - startedAt,
        this.reducedMotion,
        seed,
      );
    }
  }

  /** A hit's sparks (#4659), off its body where it is now; none off a body off screen. */
  private throwImpactSparks(impact: Impact): void {
    const actor = this.drawnActors.find((a) => a.id === impact.anchorId);
    if (actor === undefined) {
      return;
    }
    const { x, y } = actor.position;
    if (!this.cameras.main.worldView.contains(x, y)) {
      return;
    }
    this.particleSeed += 1;
    emitImpactSparks(
      this.combatParticles,
      impact,
      { at: actor.position, radius: actor.radius, layer: actor.layer },
      this.particleSeed,
    );
  }

  /**
   * A skill's heal, enchantment or hex particles (#4662), on the figure
   * where it stands now: heal motes and sparkles rise from its feet to
   * its height, hex shards fall in on its torso. None off a living body
   * on screen.
   */
  private throwBurst(burst: ParticleBurst): void {
    const actor = this.drawnActors.find((a) => a.id === burst.anchorId);
    if (actor === undefined || actor.dead) {
      return;
    }
    const { x, y } = actor.position;
    if (!this.cameras.main.worldView.contains(x, y)) {
      return;
    }
    this.particleSeed += 1;
    const tall = bodyTall(actor);
    const shard = burst.kind === "shard";
    this.combatParticles.emit({
      kind: burst.kind,
      at: shard ? { x, y: y - tall * HEX_SHARD_HEIGHT } : actor.position,
      radius:
        burst.kind === "heal-rise"
          ? actor.radius * HEAL_MOTE_SPREAD
          : shard
            ? actor.radius + HEX_SHARD_RING
            : actor.radius,
      lift: shard ? 0 : tall,
      layer: actor.layer,
      colour: burst.colour,
      count: burst.count,
      seed: this.particleSeed,
    });
  }

  /**
   * Every live combat particle, the one place they are drawn (ADR-0063):
   * each on the band of the body it came off, over the bodies and their
   * impacts, under their health bars and floating text.
   */
  private drawCombatParticles(): void {
    this.combatParticles.forEachLive((particle) => {
      const g = this.bandOf(particle.layer)?.marks;
      if (g === undefined) {
        return;
      }
      const half = particle.size / 2;
      g.fillStyle(particle.colour, particle.alpha);
      g.fillRect(particle.x - half, particle.y - half, particle.size, particle.size);
      g.fillStyle(particle.core, particle.alpha);
      g.fillRect(particle.x - half / 2, particle.y - half / 2, half, half);
    });
  }

  /**
   * A chevron over each body a shout helped (#3301), above its health bar
   * and any hex halo, with the bar: a tunnel cuts it away as it does the bar.
   */
  private drawShoutChevrons(): void {
    for (const mark of this.shoutMarks) {
      if (mark.kind !== "chevron") {
        continue;
      }
      const actor = this.drawnActors.find((a) => a.id === mark.anchorId);
      const g = actor === undefined ? undefined : this.bandOf(actor.layer)?.bar;
      if (actor === undefined || g === undefined || actor.dead) {
        continue;
      }
      const halo = actor.hexed ? hexHalo(actor.radius) : undefined;
      const points = shoutChevron(
        actor.position.x,
        actor.position.y,
        actor.radius,
        halo === undefined ? undefined : halo.rise + halo.halfHeight,
      );
      const alpha = chevronAlpha(mark.ageSeconds);
      for (const [width, colour] of [
        [4, BODY_EDGE],
        [2, SHOUT_COLOUR],
      ] as const) {
        g.lineStyle(width, colour, alpha);
        g.strokePoints(points.map(({ x, y }) => new Phaser.Math.Vector2(x, y)));
      }
    }
  }

  private drawBeaconBolt(g: Phaser.GameObjects.Graphics, bolt: BeaconBolt): void {
    const alpha = beaconBoltAlpha(bolt);
    const points = beaconBoltPoints(bolt);
    // A wide glow under a thin bright core.
    for (const [width, colour, opacity] of [
      [7, BEACON_BOLT_GLOW, 0.45 * alpha],
      [2.5, BEACON_BOLT_CORE, alpha],
    ] as const) {
      g.lineStyle(width, colour, opacity);
      g.beginPath();
      g.moveTo(bolt.from.x, bolt.from.y);
      for (const point of points.slice(1)) {
        g.lineTo(point.x, point.y);
      }
      g.strokePath();
    }
  }

  private drawSwingFlash(g: Phaser.GameObjects.Graphics, flash: SwingFlash): void {
    const alpha = swingFlashAlpha(flash, this.reducedMotion);
    const { x, y } = flash.centre;
    const from = flash.angle - Math.PI / 4;
    const to = flash.angle + Math.PI / 4;
    g.lineStyle(flash.kind === "skill" ? SKILL_ARC_WIDTH : 2, flash.colour, alpha);
    g.beginPath();
    g.arc(x, y, flash.radius, from, to);
    g.strokePath();
    if (flash.own && flash.kind === "swing") {
      // Along the outer edge, as your circle gets its rim.
      g.lineStyle(1, SELF_RIM, alpha);
      g.beginPath();
      g.arc(x, y, flash.radius + 1.5, from, to);
      g.strokePath();
    }
  }

  /**
   * Shots in flight, over the actors: one sprite each, moved along its
   * flight against the match clock. Once a shot ends, by landing or by
   * leaving the state, it holds at its end point and fades out (#238),
   * timed on the scene's own clock, which keeps running after a match ends.
   * Under reduced motion it goes at once.
   */
  private updateProjectiles(now: number): void {
    const clock = this.clock.read(now);
    const trails = this.shotTrails;
    const cores = this.shotCores;
    trails?.clear();
    cores?.clear();
    const flying = new Set<number>();
    const view = this.cameraView();
    const sent = new Set(this.snapshot.projectiles.map((shot) => shot.id));
    for (const id of this.endedShots) {
      if (!sent.has(id)) {
        this.endedShots.delete(id);
      }
    }
    for (const shot of this.snapshot.projectiles) {
      const position = projectilePosition(
        shot,
        clock,
        this.snapshot.structure,
        this.snapshot.lifts,
      );
      const shown = this.projectileImages.get(shot.id);
      // An ended shot never flies again, even while its id is still sent.
      if (position === undefined || this.endedShots.has(shot.id)) {
        continue;
      }
      // A signature shot (#5279) is painted each frame in place of a sprite.
      const art = shot.skillId === undefined ? undefined : signatureOf(shot.skillId)?.projectile;
      if (art !== undefined) {
        const frame = this.shotFrame(shot, position, clock);
        if (trails !== undefined && this.seesShot(frame, view, art)) {
          art.paintAir(trails, frame);
        }
        continue;
      }
      flying.add(shot.id);
      if (shown === undefined) {
        const heading = projectileHeading(shot, this.snapshot.structure, this.snapshot.lifts);
        const glowColour = shot.spell ? SHOT_GLOW[shot.sprite] : undefined;
        const glow =
          glowColour === undefined
            ? undefined
            : this.add
                .image(position.x, position.y, ATLAS, SHOT_GLOW_FRAME)
                .setDepth(SHOT_GLOW_DEPTH)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setTint(glowColour)
                .setAlpha(SHOT_GLOW_ALPHA);
        const team = this.add
          .image(position.x, position.y, ATLAS, projectileTeamFrame(shot.sprite))
          .setDepth(OVERLAY_DEPTH)
          .setRotation(heading)
          .setTint(shot.colour);
        const image = this.add
          .image(position.x, position.y, ATLAS, projectileFrame(shot.sprite))
          .setDepth(OVERLAY_DEPTH)
          .setRotation(heading);
        const scale = image.scaleX;
        const core = projectileCore(shot.sprite, heading, scale);
        glow?.setDisplaySize(SHOT_GLOW_RADIUS * 2 * scale, SHOT_GLOW_RADIUS * 2 * scale);
        glow?.setPosition(position.x + core.offset.x, position.y + core.offset.y);
        const from = projectilePosition(
          shot,
          shot.launchedAt,
          this.snapshot.structure,
          this.snapshot.lifts,
        );
        this.projectileImages.set(shot.id, {
          image,
          team,
          glow: glow === undefined ? undefined : { image: glow, offset: core.offset },
          to: projectileLanding(shot, this.snapshot.structure, this.snapshot.lifts),
          splash:
            this.waterAt(shot.to, shot.toLayer) === undefined
              ? undefined
              : { x: shot.to.x, y: shot.to.y, layer: shot.toLayer },
          endedAt: undefined,
          spell:
            shot.spell && from !== undefined
              ? {
                  from,
                  trail: projectileTrail(shot.sprite, heading, scale),
                  core,
                }
              : undefined,
        });
      } else {
        placeShot(shown, position);
      }
      // An attack skill's shot (#5472) keeps its sprite and flies its look around it.
      const attack =
        shot.attackSkillId === undefined ? undefined : signatureOf(shot.attackSkillId)?.projectile;
      if (attack !== undefined && trails !== undefined) {
        const frame = this.shotFrame(shot, position, clock);
        if (this.seesShot(frame, view, attack)) {
          attack.paintAir(trails, frame);
          if (cores !== undefined) {
            attack.paintOver?.(cores, frame);
          }
        }
      }
      const spell = this.projectileImages.get(shot.id)?.spell;
      if (spell !== undefined && trails !== undefined && !this.reducedMotion) {
        // Never behind where it left: a trail grows out of the caster's hand.
        const flown = Math.hypot(position.x - spell.from.x, position.y - spell.from.y);
        for (const dot of spell.trail) {
          if (Math.hypot(dot.offset.x, dot.offset.y) <= flown) {
            trails.fillStyle(dot.colour, dot.alpha);
            trails.fillCircle(position.x + dot.offset.x, position.y + dot.offset.y, dot.radius);
          }
        }
      }
    }
    const fade = !prefersReducedMotion();
    for (const [id, shown] of this.projectileImages) {
      if (flying.has(id)) {
        continue;
      }
      if (sent.has(id)) {
        this.endedShots.add(id);
      }
      if (shown.endedAt === undefined && shown.splash !== undefined) {
        // It has just landed, and on water.
        const { x, y, layer } = shown.splash;
        this.waterFx.splash(x, y, layer, !fade);
      }
      if (shown.endedAt === undefined && fade) {
        shown.endedAt = now;
        placeShot(shown, shown.to);
      }
      const alpha = shown.endedAt === undefined ? undefined : shotFadeAlpha(shown.endedAt, now);
      if (alpha === undefined) {
        shown.image.destroy();
        shown.team.destroy();
        shown.glow?.image.destroy();
        this.projectileImages.delete(id);
      } else {
        shown.image.setAlpha(alpha);
        shown.team.setAlpha(alpha);
        shown.glow?.image.setAlpha(SHOT_GLOW_ALPHA * alpha);
      }
    }
    for (const { image, spell } of this.projectileImages.values()) {
      if (spell !== undefined && cores !== undefined) {
        cores.fillStyle(SHOT_CORE_COLOUR, image.alpha);
        cores.fillCircle(
          image.x + spell.core.offset.x,
          image.y + spell.core.offset.y,
          spell.core.radius,
        );
      }
    }
  }

  /** A signature shot (#5279) at `position`, `clock` s into the match, as its art sees it. */
  private shotFrame(shot: RenderableProjectile, position: Vec2, clock: number): ProjectileFrame {
    const { structure, lifts } = this.snapshot;
    return {
      from: projectilePosition(shot, shot.launchedAt, structure, lifts) ?? position,
      to: projectileLanding(shot, structure, lifts),
      at: position,
      heading: projectileHeading(shot, structure, lifts),
      t: Math.min(1, Math.max(0, (clock - shot.launchedAt) / shot.flightSeconds)),
      flightSeconds: shot.flightSeconds,
      clock,
      reducedMotion: this.reducedMotion,
      seed: shot.id,
    };
  }

  /** Whether a signature shot can be seen in `view`: its flight so far, and its trail and glow past it. */
  private seesShot(frame: ProjectileFrame, view: Box, art: ProjectileArt): boolean {
    const { from, at } = frame;
    const flown = {
      left: Math.min(from.x, at.x),
      top: Math.min(from.y, at.y),
      right: Math.max(from.x, at.x),
      bottom: Math.max(from.y, at.y),
    };
    // A lob's apex or a call to its target draws past the flown line (#5499).
    const past = art.bounds?.(frame);
    const drawn =
      past === undefined
        ? flown
        : {
            left: Math.min(flown.left, past.left),
            top: Math.min(flown.top, past.top),
            right: Math.max(flown.right, past.right),
            bottom: Math.max(flown.bottom, past.bottom),
          };
    return overlaps(grownBy(drawn, SIGNATURE_CULL_MARGIN), view);
  }

  /**
   * Each shot's shadow (#3292, #4055): on the ground under it, in the band
   * of the layer it flies over, so it takes that band's tone and lies
   * under the bodies there. An arrow, spear or dagger casts a line along
   * its flight, anything else a blob. Gone once the shot lands.
   */
  private drawShotShadows(now: number): void {
    const clock = this.clock.read(now);
    const { structure, lifts } = this.snapshot;
    const view = this.cameraView();
    for (const shot of this.snapshot.projectiles) {
      if (this.endedShots.has(shot.id)) {
        continue;
      }
      const position = projectilePosition(shot, clock, structure, lifts);
      const band = this.bandOf(projectileLayer(shot, clock));
      if (position === undefined || band === undefined) {
        continue;
      }
      // A signature shot (#5279) casts its own shadow.
      const art = shot.skillId === undefined ? undefined : signatureOf(shot.skillId)?.projectile;
      if (art !== undefined) {
        const frame = this.shotFrame(shot, position, clock);
        if (this.seesShot(frame, view, art)) {
          art.paintGround(band.body, frame);
        }
        continue;
      }
      const x = position.x + SHOT_SHADOW.offset.x;
      const y = position.y + SHOT_SHADOW.offset.y;
      if (LINE_SHADOW_SPRITES.has(shot.sprite)) {
        const heading = projectileHeading(shot, structure, lifts);
        const dx = Math.cos(heading) * LINE_SHADOW.half;
        const dy = Math.sin(heading) * LINE_SHADOW.half;
        band.body.lineStyle(LINE_SHADOW.width, SHOT_SHADOW.colour, SHOT_SHADOW.alpha);
        band.body.lineBetween(x - dx, y - dy, x + dx, y + dy);
      } else {
        band.body.fillStyle(SHOT_SHADOW.colour, SHOT_SHADOW.alpha);
        band.body.fillEllipse(x, y, SHOT_SHADOW.width, SHOT_SHADOW.height);
      }
    }
  }

  /**
   * Age the hit, death and return effects (#3365), and hand back the bodies
   * as they are drawn: a struck one nudged, a returning one rising to its
   * size. A body seen for the first time (a joiner's first snapshot) has no
   * effect. The nudge is behind reduced motion, the tint is not.
   */
  private reactActors(actors: readonly RenderableActor[], dt: number): readonly RenderableActor[] {
    decayReactions(this.bodyFlashes, dt, FLASH_SECONDS);
    decayReactions(this.bodyDeaths, dt, DEATH_SECONDS);
    decayReactions(this.bodyRespawns, dt, RESPAWN_SECONDS);
    const returned: string[] = [];
    for (const actor of actors) {
      const before = this.wasDead.get(actor.id);
      if (before !== undefined && before !== actor.dead) {
        if (actor.dead) {
          startReaction(this.bodyDeaths, { id: actor.id, ageSeconds: 0 });
        } else {
          returned.push(actor.id);
        }
      }
      this.wasDead.set(actor.id, actor.dead);
    }
    startRespawns(this.bodyRespawns, returned, risingIds(this.signatureStrikes));
    for (const id of this.wasDead.keys()) {
      if (!actors.some((actor) => actor.id === id)) {
        this.wasDead.delete(id);
      }
    }
    if (!this.onBodyEnds.empty) {
      this.onBodyEnds.keep(new Set(actors.map((actor) => actor.id)));
    }
    if (this.bodyFlashes.length === 0 && this.bodyRespawns.length === 0) {
      return actors;
    }
    return actors.map((actor) => {
      const flash = this.bodyFlashes.find((f) => f.id === actor.id);
      const back = this.bodyRespawns.find((r) => r.id === actor.id);
      if (actor.dead || (flash === undefined && back === undefined)) {
        return actor;
      }
      const nudge = flash === undefined || this.reducedMotion ? { x: 0, y: 0 } : slideOffset(flash);
      return {
        ...actor,
        position: { x: actor.position.x + nudge.x, y: actor.position.y + nudge.y },
        radius:
          back === undefined || this.reducedMotion
            ? actor.radius
            : actor.radius * respawnScale(back.ageSeconds, returnSeconds(actor)),
      };
    });
  }

  /** The white over a struck body, and the ring and light that stand where a body came back. */
  private drawFlashesAndReturns(): void {
    for (const actor of this.drawnActors) {
      const band = this.bandOf(actor.layer);
      if (band === undefined || actor.dead) {
        continue;
      }
      const { x, y } = actor.position;
      const flash = this.bodyFlashes.find((f) => f.id === actor.id);
      if (flash !== undefined) {
        band.marks.fillStyle(0xffffff, flashAmount(flash));
        band.marks.fillCircle(x, y, actor.radius);
      }
      const back = this.bodyRespawns.find((r) => r.id === actor.id);
      if (back !== undefined) {
        const colour = teamColour(actor.team);
        const ring = respawnRing(back.ageSeconds, returnSeconds(actor));
        band.marks.lineStyle(2, colour, ring.alpha);
        band.marks.strokeCircle(x, y, ring.radius);
        // The column is the default style: a spawn style draws its own motes instead (#3580).
        if (
          !this.reducedMotion &&
          spawnStyleOf(actor) === undefined &&
          back.ageSeconds < RESPAWN_COLUMN_SECONDS
        ) {
          band.marks.lineStyle(3, colour, respawnColumnAlpha(back.ageSeconds));
          band.marks.lineBetween(x, y, x, y - RESPAWN_COLUMN_HEIGHT);
          this.throwRespawnMotes(actor, back, colour);
        }
      }
    }
  }

  /**
   * The motes that climb `back`'s light column (#4662), as many as its
   * age has crossed since the last frame, up the column as the figure
   * rises. None off screen; those it would have thrown are let go.
   */
  private throwRespawnMotes(actor: RenderableActor, back: BodyRespawn, colour: number): void {
    const due = respawnMotesBy(back.ageSeconds, returnSeconds(actor));
    const count = due - back.motes;
    back.motes = due;
    const { x, y } = actor.position;
    if (count <= 0 || !this.cameras.main.worldView.contains(x, y)) {
      return;
    }
    this.particleSeed += 1;
    this.combatParticles.emit({
      kind: "rise",
      at: actor.position,
      radius: RESPAWN_MOTE_SPREAD,
      lift: RESPAWN_COLUMN_HEIGHT,
      layer: actor.layer,
      colour,
      count,
      seed: this.particleSeed,
    });
  }

  /**
   * A body in the first moments of its death (#3365): it falls into the
   * lying pose and drains to the corpse grey, with a ring of dust. Past
   * that it is the corpse `drawActor` always drew.
   */
  private drawFalling(
    band: (typeof this.bands)[number],
    actor: RenderableActor,
    death: BodyDeath,
  ): void {
    const { body: g, marks } = band;
    const { x, y } = actor.position;
    const p = deathProgress(death.ageSeconds, fallSeconds(actor));
    const drained = mixColour(this.lit(teamColour(actor.team), actor), DEAD_COLOUR, p);
    if (actor.creatureLook === undefined) {
      g.fillStyle(drained, 1 - p);
      tracePath(g, lyingPose(x, y, actor.radius, actor.facing).body);
      g.fillPath();
      g.lineStyle(BODY_EDGE_WIDTH, BODY_EDGE, 1 - p);
      g.strokePath();
    }
    const ground = arenaPalette(this.snapshot.structure).floor ?? 0x6b6f76;
    const dust = mixColour(ground, 0xffffff, 0.35);
    // The dust is the default style: a death dissolve draws its own motes instead (#3580).
    if (death.ageSeconds >= DEATH_DUST_SECONDS || dissolveStyleOf(actor) !== undefined) {
      return;
    }
    for (let i = 0; i < DUST_SPECKS; i += 1) {
      const speck = dustSpeck(i, actor.position, actor.radius, death.ageSeconds);
      marks.fillStyle(dust, speck.alpha);
      marks.fillCircle(speck.x, speck.y, 1.5);
    }
  }

  /**
   * One actor on its band: its body, every mark on it over the body
   * glyphs (#1037), and its health bar over those (#3292). In a clump a neighbour's weapon now crosses your
   * body: the weapon is the more urgent read.
   */
  private drawActor(band: (typeof this.bands)[number], actor: RenderableActor): void {
    const { body: g, marks, bar } = band;
    const { x, y } = actor.position;

    if (actor.dead) {
      this.bodyMotion.delete(actor.id);
      this.onBodyEnds.forget(actor.id);
      this.statusRenewals.forget(actor.id);
      const death = this.bodyDeaths.find((d) => d.id === actor.id);
      if (death !== undefined) {
        this.drawFalling(band, actor, death);
      }
      // The corpse ring comes up as the fall ends.
      const settled = death === undefined ? 1 : deathProgress(death.ageSeconds, fallSeconds(actor));
      // A corpse stays visible but obviously inert: hollow, grey, no bars;
      // darker once a skill has exploited it (#466).
      const colour = actor.exploited ? EXPLOITED_CORPSE_COLOUR : DEAD_COLOUR;
      if (actor.creatureLook === undefined) {
        g.lineStyle(2, colour, settled);
        g.strokeCircle(x, y, actor.radius);
        return;
      }
      // A lying pet keeps its shape, dashed (#1162): a creature's corpse at a glance.
      g.lineStyle(BODY_EDGE_WIDTH, colour, settled);
      const outline = creatureOutline(x, y, actor.radius);
      for (const [from, to] of dashes(outline, actor.radius * DEAD_DASH, actor.radius * DEAD_GAP)) {
        g.lineBetween(from.x, from.y, to.x, to.y);
      }
      return;
    }

    // A standing body's cues turn with its drawn heading and hang from its weapon (#4661).
    let cueFacing = actor.facing;
    let cueTip: Vec2 | undefined;
    if (actor.creatureLook !== undefined) {
      this.drawCreature(band, actor, actor.creatureLook);
    } else if (actor.knockedDown) {
      this.drawKnockedDown(band, actor);
    } else {
      const frame = this.weaponFrame(actor);
      let held: HeldBody | undefined;
      const heading = this.figureHeading(actor);
      const poseState = this.figurePoseState(actor, true);
      const pin = this.posePin(actor.id);
      const pose = pin ?? stackPose(poseState);
      // Sinking onto its bad leg (#4728): the figure, its cape and what it
      // holds; not its ground, nor its badge and glyph, bar and name over it.
      const dip = limpDip(poseState, actor.radius);
      // A body whose weapon is baked into it swings in its own frames (#4920).
      const baked = this.bakesWeapon(actor);
      const look = this.stackLook(actor);
      const swing = baked && pin === undefined ? attackPose(this.heldFrameOf(actor)) : undefined;
      const figure =
        (swing === undefined ? undefined : this.stackAtlas?.attackFrame(look, heading, swing)) ??
        this.stackAtlas?.frame(look, heading, pose);
      const body: StandingBody = {
        x,
        y,
        r: actor.radius,
        facing: actor.facing,
        team: actor.team,
        // Baked into the figure, the weapon and off-hand draw no mark of their own (#4920, #5035).
        weaponId: baked ? undefined : actor.weaponId,
        offhandId: baked ? undefined : actor.offhandId,
        frame,
        cape: this.wornCape(actor),
        tint: this.bodyTint(actor),
        swingTrail: this.swingTrail(actor, frame, baked, heading, dip),
      };
      if (figure === undefined) {
        // Its look is still baking: the flat disc until it is (ADR-0057).
        paintStandingBody(phaserPainter(g), body, phaserPainter(marks));
      } else {
        paintFigureGround(phaserPainter(g), body);
        this.drawFigureBadge(band.badge, actor);
        this.figures.push({
          actor,
          frame: figure,
          texture: figure.texture,
          band: characterBand(actor.layer),
          rise: -dip,
          alpha: 1,
          cape: this.figureCape(actor, heading),
        });
        if (!baked) {
          held = this.queueHeld(actor, heading, pose, dip);
        }
      }
      const tip = baked
        ? figure === undefined
          ? undefined
          : this.figureTip(actor, figure, dip)
        : this.weaponTip(actor, frame, held, heading, pose);
      this.drawCastGlow(marks, actor, tip);
      cueFacing = bucketFacing(heading);
      cueTip = tip;
    }
    // On the body layer, after the body and its self rim: every mark draws over the rings.
    this.drawBodyRings(g, actor);
    this.drawOnBody(band, actor, cueTip);
    this.drawLocks(band, actor);
    this.drawConditionCues(band, actor, cueFacing, cueTip);

    this.drawTargetRing(marks, actor);
    if (actor.id === this.snapshot.calledId) {
      this.drawCallChevron(marks, actor);
    }

    this.drawHealthBar(bar, actor);

    if (actor.castProgress !== undefined) {
      this.drawCastBar(marks, actor, actor.castProgress);
    }
  }

  /**
   * A living creature (#1162, #2047): its ornament, then its hexagon plate,
   * upright standing or knocked down; over the kind glyph, the weapon and
   * off-hand of an armed look, posed like a player's and dropped while it
   * lies, or else a facing tick.
   */
  private drawCreature(
    band: (typeof this.bands)[number],
    actor: RenderableActor,
    look: CreatureLook,
  ): void {
    const { body: g, marks } = band;
    const { x, y } = actor.position;
    const team = this.lit(teamColour(actor.team), actor);
    const colourOf = (colour: OrnamentColour): number =>
      colour === "team" ? team : colour === "ink" ? SELF_RIM : colour;
    for (const ornament of creatureOrnament(look, x, y, actor.radius, actor.facing)) {
      if (ornament.kind === "polygon") {
        tracePath(g, ornament.points);
        g.fillStyle(colourOf(ornament.colour), 1);
        g.fillPath();
        g.lineStyle(ornament.edge, BODY_EDGE, 1);
        g.strokePath();
      } else if (ornament.kind === "outline" || ornament.kind === "stroke") {
        for (const [width, colour] of [
          [ornament.casing, BODY_EDGE],
          [ornament.width, colourOf(ornament.colour)],
        ] as const) {
          tracePath(g, ornament.points, ornament.kind === "outline");
          g.lineStyle(width, colour, 1);
          g.strokePath();
        }
      } else {
        g.lineStyle(ornament.width + RING_CASING, BODY_EDGE, 1);
        g.strokeCircle(ornament.x, ornament.y, ornament.radius);
        g.lineStyle(ornament.width, colourOf(ornament.colour), 1);
        for (const arc of ornament.arcs) {
          g.beginPath();
          g.arc(ornament.x, ornament.y, ornament.radius, arc.from, arc.to);
          g.strokePath();
        }
      }
    }

    // A spirit's plate is a wisp (#3306), bobbing, inside a team rim.
    const bob = isSpiritLook(look)
      ? spiritBob(this.now, cuePhase(actor.id), this.reducedMotion)
      : 0;
    // Standing, a stacked creature (#4171) is its figure on the team's
    // plate, the figure bobbing as a whole; until its look is baked, the disc.
    const figure =
      actor.knockedDown || !this.creatureFigures
        ? undefined
        : this.stackAtlas?.frame(
            { kind: "creature", look },
            this.figureHeading(actor),
            stackPose(this.figurePoseState(actor, false)),
          );
    if (figure !== undefined) {
      tracePath(g, creatureOutline(x, y, actor.radius));
      g.fillStyle(team, 1);
      g.fillPath();
      g.lineStyle(BODY_EDGE_WIDTH, BODY_EDGE, 1);
      g.strokePath();
      if (wearsFigureBadge(actor)) {
        this.drawFigureBadge(band.badge, actor);
      }
      const arriving = look === BINDING_LOOK ? this.spiritArrival(actor.id) : undefined;
      this.figures.push({
        actor,
        frame: figure,
        texture: figure.texture,
        band: characterBand(actor.layer),
        // A binding spirit arriving condenses down onto its stance (#5511).
        rise: -bob + (arriving?.lift ?? 0),
        // A minion rising draws as its rise (#5407) until it stands.
        alpha: this.rising(actor.id) ? 0 : (arriving?.figureAlpha ?? 1),
        cape: undefined,
      });
      return;
    }
    if (isSpiritLook(look)) {
      this.drawSpiritWisp(g, actor, y + bob, team);
    } else {
      tracePath(g, creatureOutline(x, y, actor.radius));
      g.fillStyle(team, 1);
      g.fillPath();
      g.lineStyle(BODY_EDGE_WIDTH, BODY_EDGE, 1);
      g.strokePath();
    }

    if (CREATURE_ARMS[look] === undefined) {
      const [tip, left, right] = creatureTick(x, y + bob, actor.radius, actor.facing);
      marks.fillStyle(SELF_RIM, 1);
      marks.fillTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
      marks.lineStyle(TICK_EDGE, BODY_EDGE, 1);
      marks.strokeTriangle(tip.x, tip.y, left.x, left.y, right.x, right.y);
    } else if (!actor.knockedDown) {
      paintBodyMarks(phaserPainter(marks), {
        x,
        y,
        r: actor.radius,
        facing: actor.facing,
        team: actor.team,
        weaponId: actor.weaponId,
        offhandId: actor.offhandId,
        frame: this.weaponFrame(actor),
        cape: undefined,
      });
    }
  }

  /**
   * A spirit's wisp (#3306) at height `y`: pale green round a near-white
   * core, lit as its band, cased in the body edge under a `team` rim.
   */
  private drawSpiritWisp(
    g: Phaser.GameObjects.Graphics,
    actor: RenderableActor,
    y: number,
    team: number,
  ): void {
    const { x } = actor.position;
    const r = actor.radius;
    tracePath(g, spiritWisp(x, y, r));
    g.fillStyle(this.lit(SPIRIT_GREEN, actor), 1);
    g.fillPath();
    g.lineStyle(SPIRIT_RIM_WIDTH + RING_CASING, BODY_EDGE, 1);
    g.strokePath();
    g.lineStyle(SPIRIT_RIM_WIDTH, team, 1);
    g.strokePath();
    tracePath(g, spiritWisp(x, y, r, SPIRIT_CORE_SCALE));
    g.fillStyle(this.lit(SPIRIT_CORE, actor), 1);
    g.fillPath();
  }

  /**
   * The ring round your target, the one the server confirmed: gone the
   * frame after Esc's clear lands (#1151, #4413).
   */
  private drawTargetRing(marks: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    if (actor.id === this.snapshot.targetId) {
      const { x, y } = actor.position;
      marks.lineStyle(2, TARGET_RING, 1);
      marks.strokeCircle(x, y, actor.radius + TARGET_RING_OFFSET);
    }
  }

  /**
   * The signature looks of `actor`'s statuses (#5283), on top of its
   * category rings: each at its feet under the body, and on it over the
   * body, under its bars; in status id order, so a frame never reshuffles them.
   */
  private drawOnBody(
    band: (typeof this.bands)[number],
    actor: RenderableActor,
    tip: Vec2 | undefined,
  ): void {
    // Most bodies wear no signature status: they leave before anything is allocated.
    if (
      !actor.statuses.some((status) => onBodyOf(status.id) !== undefined) &&
      !this.onBodyEnds.holds(actor.id)
    ) {
      this.statusRenewals.forget(actor.id);
      return;
    }
    const worn = actor.statuses.flatMap((status) => {
      const found = onBodyOf(status.id);
      return found === undefined ? [] : [{ status, art: found.art }];
    });
    worn.sort((a, b) => (a.status.id < b.status.id ? -1 : a.status.id > b.status.id ? 1 : 0));
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    const tall = bodyTall(actor);
    const { x, y } = actor.position;
    const motion = this.bodyMotion.get(actor.id);
    const moving =
      motion !== undefined && this.now - motion.movedAt <= MOVING_SECONDS
        ? { x: motion.ux, y: motion.uy }
        : undefined;
    const clock = this.clock.read(this.now);
    const guardBeat = this.guardBeats.beatOf(actor.id, clock);
    const turnBeat = this.turnBeats.beatOf(actor.id, clock);
    const wornIds = actor.statuses.map((status) => status.id).sort();
    const facing = facingOf(actor);
    const castProgress = actor.castProgress ?? null;
    const castType = actor.castType ?? null;
    const castSkillId = actor.castSkillId ?? null;
    const backfiredAt = this.backfires.backfiredAt(actor.id);
    const renewed = this.statusRenewals.read(
      actor.id,
      worn.map(({ status }) => status),
      clock,
    );
    const looks = worn.map(({ status, art }) => {
      const { endsAt, durationSeconds } = status;
      const frame: OnBodyFrame = {
        statusId: status.id,
        at: actor.position,
        tall,
        radius: actor.radius,
        moving,
        facing,
        clock,
        startedAt: endsAt === null || durationSeconds === null ? null : endsAt - durationSeconds,
        endsAt,
        reducedMotion: this.reducedMotion,
        guardBeat,
        turnBeat,
        worn: wornIds,
        castProgress,
        castType,
        castSkillId,
        backfiredAt,
        renewedAt: renewed.get(status.id) ?? null,
        spentBy: this.spentEnds.of(actor.id, status.id, clock),
        endedBySwing: this.spentEnds.bySwing(actor.id, status.id, clock),
        hexed: actor.hexed,
        minion:
          art.wantsMinion === true
            ? closestMinion(this.drawnActors, actor.id, actor.position)
            : undefined,
        bound: art.wantsBound === true ? boundTo(this.eyes, actor.id) : 0,
        tip: art.wantsTip === true ? tip : undefined,
        seed: cuePhase(`${actor.id}:${status.id}`),
      };
      return { statusId: status.id, art, frame };
    });
    // Every worn look, drawn or culled, so panning away never reads as it ending.
    this.onBodyEnds.wear(actor.id, looks, this.now);
    for (const { art, frame } of looks) {
      if (!overlaps(art.bounds(x, y, tall, actor.radius), view)) {
        continue;
      }
      art.paintUnder(band.body, frame);
      art.paintOver(band.marks, frame);
    }
    // Looks that just left it play their end beat where the body is now. Its beat is read
    // afresh each frame: Shield Guardian's block can land after its guard left the snapshot,
    // and a reversal's turn before or after its hook did (#5394), so it is the current one; a
    // use that spent a charm likewise (#5476), and a swing
    // that spent a stance (#5485).
    for (const { end, frame, t } of this.onBodyEnds.playing(actor.id, this.now)) {
      // The blade where it is now (#5502): a signet's break leaves from it.
      const last = {
        ...frame,
        at: actor.position,
        tall,
        radius: actor.radius,
        tip: frame.tip === undefined ? undefined : tip,
      };
      end.paint(
        band.marks,
        {
          ...last,
          guardBeat: this.guardBeats.beatOf(actor.id, frame.clock),
          turnBeat,
          spentBy: this.spentEnds.of(actor.id, frame.statusId, frame.clock),
          endedBySwing: this.spentEnds.bySwing(actor.id, frame.statusId, frame.clock),
        },
        t,
      );
    }
  }

  /**
   * The lock layer (#5373): the skills a living body has had disabled and the
   * copies it holds, at its hand slot, beside its signature statuses; a copy
   * riding the thread from the robbed foe while both are on screen. A dead
   * body never reaches here. Most bodies wear nothing and leave at once.
   */
  private drawLocks(band: (typeof this.bands)[number], actor: RenderableActor): void {
    if (this.skillLocks.empty) {
      return;
    }
    const clock = this.clock.read(this.now);
    const worn = this.skillLocks.worn(actor.id, actor.dead, clock);
    if (worn.length === 0) {
      return;
    }
    const tall = bodyTall(actor);
    const { x, y } = actor.position;
    const view = grownBy(this.cameraView(), SIGNATURE_CULL_MARGIN);
    if (!overlaps(lockBounds(x, y, tall, actor.radius), view)) {
      return;
    }
    const body = { at: actor.position, tall, radius: actor.radius };
    paintLocks(band.marks, body, worn, clock, this.reducedMotion, this.lockTeam, this.lockAgainst);
    for (const entry of worn) {
      const from = entry.borrowedFrom;
      if (from === undefined || clock - entry.startedAt >= TRAVEL_SECONDS) {
        continue;
      }
      // Only while it travels, a few frames: find the foe it came from, on screen and alive.
      const foe = this.drawnActors.find((drawn) => drawn.id === from);
      if (foe === undefined || foe.dead) {
        continue;
      }
      const foeTall = bodyTall(foe);
      if (!overlaps(lockBounds(foe.position.x, foe.position.y, foeTall, foe.radius), view)) {
        continue;
      }
      paintCopyTravel(
        band.marks,
        { at: foe.position, tall: foeTall, radius: foe.radius },
        body,
        entry,
        clock,
        this.reducedMotion,
        this.lockTeam(from),
      );
    }
  }

  /**
   * The marks a living body wears (#1117, #3226): the stance band and the
   * enchantment ring at its feet, circular even lying down, with motes
   * rising off the ring and streaks behind a moving stance; the hex halo
   * over its health bar; the curse mark of skill ground (#3283); and the
   * shimmer of an invulnerable one (#1233).
   */
  private drawBodyRings(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    const { x, y } = actor.position;
    const moving = this.trackMotion(actor);
    const dashed = actor.enchanted && disenchanted(actor.statuses);
    for (const worn of bodyRings(actor.radius, actor)) {
      const ring = dashed ? dashedRing(worn) : worn;
      this.strokeRing(g, x, y, ring.radius, ring.width, ring.colour, ring.alpha, ring.arcs);
    }
    if (actor.invulnerable) {
      const ring = invulnerableRing(actor.radius);
      const alpha = invulnerableAlpha(this.now, this.reducedMotion);
      this.strokeRing(g, x, y, ring.radius, ring.width, ring.colour, alpha, ring.arcs);
    }
    if (actor.enchanted) {
      const phase = cuePhase(actor.id);
      const mote = this.mote;
      for (let index = 0; index < ENCHANT_MOTES; index += 1) {
        if (enchantMote(actor.radius, index, this.now, phase, this.reducedMotion, mote)) {
          g.fillStyle(ENCHANTMENT_COLOUR, mote.alpha);
          g.fillCircle(x + mote.x, y + mote.y, mote.radius);
        }
      }
    }
    if (actor.stanced && moving !== undefined) {
      const streak = this.streak;
      for (let index = 0; index < STANCE_STREAKS; index += 1) {
        if (stanceStreak(actor.radius, index, moving.ux, moving.uy, this.reducedMotion, streak)) {
          g.lineStyle(STREAK_WIDTH, STANCE_COLOUR, streak.alpha);
          g.lineBetween(x + streak.x1, y + streak.y1, x + streak.x2, y + streak.y2);
        }
      }
    }
    if (actor.hexed) {
      const halo = hexHalo(actor.radius);
      const turn = hexHaloTurn(this.now, this.reducedMotion);
      const { corner, nextCorner } = this;
      g.lineStyle(HEX_HALO_WIDTH, HEX_COLOUR, 1);
      for (let side = HEX_HALO_BROKEN; side < HEX_HALO_SIDES; side += 1) {
        hexHaloCorner(halo, turn, side, corner);
        hexHaloCorner(halo, turn, side + 1, nextCorner);
        g.lineBetween(x + corner.x, y + corner.y, x + nextCorner.x, y + nextCorner.y);
      }
    }
    // Stands in skill ground that can hurt it (#3283): one mark, however
    // many areas.
    if (actor.cursed) {
      g.lineStyle(CURSE_MARK_WIDTH, HEX_COLOUR, 1);
      for (let side = 0; side < CURSE_MARK_SIDES; side += 1) {
        const from = curseMarkCorner(actor.radius, side);
        const to = curseMarkCorner(actor.radius, side + 1);
        g.lineBetween(x + from.x, y + from.y, x + to.x, y + to.y);
      }
    }
  }

  private strokeRing(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    radius: number,
    width: number,
    colour: number,
    alpha: number,
    arcs: readonly RingArc[],
  ): void {
    g.lineStyle(width, colour, alpha);
    for (const arc of arcs) {
      g.beginPath();
      g.arc(x, y, radius, arc.from, arc.to);
      g.strokePath();
    }
  }

  /**
   * What picks the pose `actor`'s figure stands in (#4060): its stride
   * follows how far it has walked, its cape settles once it stops, and it
   * breathes on its own beat. A crippled body limps (#4728) if `limps`.
   */
  private figurePoseState(actor: RenderableActor, limps: boolean): StackPoseState {
    this.trackMotion(actor);
    const motion = this.bodyMotion.get(actor.id);
    return {
      casting: actor.castProgress !== undefined,
      walked: motion?.walked ?? 0,
      stoppedFor: this.now - (motion?.movedAt ?? -Infinity) - MOVING_SECONDS,
      now: this.now,
      phase: cuePhase(actor.id),
      reducedMotion: this.reducedMotion,
      limping: limps && actor.statuses.some((status) => status.id === "crippled"),
    };
  }

  /** The heading bucket `actor`'s figure is drawn at this frame, easing into its facing (#4060). */
  private figureHeading(actor: RenderableActor): number {
    const target = headingBucket(actor.facing);
    const motion = this.bodyMotion.get(actor.id);
    if (motion === undefined) {
      return target;
    }
    motion.turn = stepTurn(motion.turn, target, this.now);
    return motion.turn.drawn;
  }

  /**
   * `actor`'s cape layer at its drawn `heading` (#4312): swung by its
   * spring, or hanging still under reduced motion and before its first
   * step; over the body facing away. `undefined` without a cape, or
   * while its cape row is baking.
   */
  private figureCape(
    actor: RenderableActor,
    heading: number,
    hanging?: CapeDrawState,
  ): FigureCape | undefined {
    const facing = bucketFacing(heading);
    const motion = this.capes.get(actor.id)?.motion;
    const draw =
      hanging ??
      (this.reducedMotion || motion === undefined ? CAPE_HANGING : capeDrawState(motion, facing));
    const frame = this.stackAtlas?.capeFrame(this.stackLook(actor), heading, draw.state);
    return frame === undefined ? undefined : { frame, draw, over: capeOver(facing) };
  }

  /**
   * Whether `actor` moved within `MOVING_SECONDS`, and which way: the
   * snapshot does not move a body every frame, so a frame standing still
   * between two steps is still moving.
   */
  private trackMotion(actor: RenderableActor): BodyMotion | undefined {
    const { x, y } = actor.position;
    const known = this.bodyMotion.get(actor.id);
    if (known === undefined) {
      this.bodyMotion.set(actor.id, {
        x,
        y,
        ux: 0,
        uy: 0,
        movedAt: -Infinity,
        walked: 0,
        turn: undefined,
      });
      return undefined;
    }
    const dx = x - known.x;
    const dy = y - known.y;
    const step = Math.hypot(dx, dy);
    if (step > 0) {
      known.x = x;
      known.y = y;
      known.ux = dx / step;
      known.uy = dy / step;
      known.movedAt = this.now;
      known.walked += step;
    }
    return this.now - known.movedAt <= MOVING_SECONDS ? known : undefined;
  }

  /**
   * Flames, drops or bubbles on a burning, bleeding or poisoned body
   * (#1138), over its rings, round its centre even lying down; the other
   * conditions' cues on its figure (#4661), turned to `facing`, a
   * weakened one's at its weapon's `tip`, or its torso with none.
   */
  private drawConditionCues(
    band: (typeof this.bands)[number],
    actor: RenderableActor,
    facing: number,
    tip: Vec2 | undefined,
  ): void {
    if (actor.conditionCues.length === 0) {
      return;
    }
    const g = band.body;
    const { x, y } = actor.position;
    const phase = cuePhase(actor.id);
    for (const cue of actor.conditionCues) {
      if (!isDiscCue(cue)) {
        this.drawFigureCue(band, actor, cue, facing, tip, phase);
        continue;
      }
      for (const mark of conditionMarks(cue, actor.radius, this.now, phase, this.reducedMotion)) {
        if (mark.kind === "flame") {
          const [a, b, tip] = mark.points;
          g.fillStyle(mark.colour, 1);
          g.fillTriangle(x + a.x, y + a.y, x + b.x, y + b.y, x + tip.x, y + tip.y);
          g.lineStyle(CUE_EDGE_WIDTH, BODY_EDGE, 1);
          g.strokeTriangle(x + a.x, y + a.y, x + b.x, y + b.y, x + tip.x, y + tip.y);
        } else if (mark.kind === "drop") {
          g.fillStyle(mark.colour, mark.alpha);
          g.fillCircle(x + mark.x, y + mark.y, mark.radius);
          g.lineStyle(CUE_EDGE_WIDTH, BODY_EDGE, mark.alpha);
          g.strokeCircle(x + mark.x, y + mark.y, mark.radius);
        } else {
          // A dark halo under the hollow stroke, so it reads on any team colour.
          g.lineStyle(CUE_EDGE_WIDTH + 1, BODY_EDGE, mark.alpha);
          g.strokeCircle(x + mark.x, y + mark.y, mark.radius);
          g.lineStyle(CUE_EDGE_WIDTH, mark.colour, mark.alpha);
          g.strokeCircle(x + mark.x, y + mark.y, mark.radius);
        }
      }
    }
  }

  /**
   * One of the figure's cues (#4661, docs/art/condition-cues-study.md):
   * under the figure on the body layer where it passes behind, over it
   * on the marks layer otherwise. A flat body's hangs on its disc.
   */
  private drawFigureCue(
    band: (typeof this.bands)[number],
    actor: RenderableActor,
    cue: FigureCue,
    facing: number,
    tip: Vec2 | undefined,
    phase: number,
  ): void {
    const { y } = actor.position;
    const motion = this.bodyMotion.get(actor.id);
    const moving = motion !== undefined && this.now - motion.movedAt <= MOVING_SECONDS;
    const tall = bodyTall(actor);
    const marks = figureCueMarks(cue, this.now, phase, this.reducedMotion, moving);
    for (const held of marks) {
      // No tip (a creature, a knocked-down or unarmed body): weakness hangs from the body.
      const mark = tip === undefined ? hangFromBody(held) : held;
      const anchor = mark.anchor === "body" ? actor.position : tip;
      if (anchor === undefined) {
        continue;
      }
      const placed = placeFigureMark(mark, facing, actor.radius, tall, Math.max(y - anchor.y, 0));
      if (placed === undefined) {
        continue;
      }
      const g = placed.behind ? band.body : band.marks;
      const points = placed.points.map(
        (p) => new Phaser.Math.Vector2(anchor.x + p.x, anchor.y + p.y),
      );
      if (mark.shape === "crack") {
        // Bright steel on a dark seam, so it reads on any team colour; wider as it flashes.
        const width = mark.bright === true ? CRACK_FLASH_WIDTH : CRACK_WIDTH;
        g.lineStyle(width + 2, BODY_EDGE, mark.alpha);
        g.strokePoints(points, false);
        g.lineStyle(width, mark.colour, mark.alpha);
        g.strokePoints(points, false);
      } else {
        g.fillStyle(mark.colour, mark.alpha);
        g.fillPoints(points, true);
        if (mark.shape === "spark") {
          g.lineStyle(CUE_EDGE_WIDTH, BODY_EDGE, mark.alpha);
          g.strokePoints(points, true);
        }
      }
    }
  }

  /**
   * Names above the bars (#53), shown only where `nameShown` says (#253):
   * your target, the body under the cursor, everyone while the names key is held.
   * Every actor keeps its label, hidden or not, so showing one is a
   * visibility flip, never a new texture. A corpse keeps its name, greyed,
   * so a player can still see who went down.
   */
  private updateNameLabels(): void {
    const zoom = this.cameras.main.zoom;
    const seen = new Set<string>();
    let underlined: { x: number; y: number; width: number } | undefined;
    this.nameCosmetics?.clear();
    for (const actor of this.drawnActors) {
      seen.add(actor.id);
      let label = this.nameLabels.get(actor.id);
      if (label === undefined) {
        label = this.add
          .text(0, 0, "", { fontSize: "11px", fontFamily: CANVAS_FONT, color: INK })
          .setOrigin(0.5, 1)
          .setDepth(OVERLAY_DEPTH);
        this.nameLabels.set(actor.id, label);
      }
      // setText skips an unchanged string, but setColor redraws and
      // re-uploads the label's texture every call, so only on a change.
      const hovered = actor.id === this.snapshot.hoverId;
      const color = hovered ? HOVER_INK : actor.dead ? DEAD_INK : INK;
      if (label.style.color !== color) {
        label.setColor(color);
      }
      const shown = nameShown(this.snapshot, actor);
      const name = taggedName({
        name: playerLabelText(nameplateName(actor.name), actor.guildTag, actor.heroRank),
        bot: actor.bot,
      });
      // The team's mark opens the plate: on the lead when there is one.
      label.setText(actor.nameLead === undefined ? markedForTeam(actor.team, name) : name);
      screenSized(label, zoom);
      const lead = this.updateNameLead(actor, color, zoom);
      // `width` is unscaled: the label's screen px.
      const leadWidth = lead?.width ?? 0;
      const signetDrawn = this.signetReady(actor.signet);
      const layout = nameplateLayout(actor, label.width, zoom, signetDrawn, leadWidth);
      label.setPosition(layout.textX, layout.bottom).setVisible(shown);
      if (lead !== undefined && layout.leadX !== undefined) {
        lead.setPosition(layout.leadX, layout.bottom).setVisible(shown);
      }
      this.updateNameGlyph(actor, layout, shown, hovered);
      this.updateNameSignet(actor, layout, shown);
      if (shown) {
        const box = nameTagBox(actor, label.width, label.height, zoom, signetDrawn, leadWidth);
        this.nameBoxes.set(actor.id, box);
        this.drawNameCosmetics(actor, box, layout.textX, zoom);
      } else {
        this.nameBoxes.delete(actor.id);
      }
      this.nameTitles.get(actor.id)?.setVisible(shown && actor.cosmetics.title !== undefined);
      if (shown && hovered) {
        underlined = { x: layout.textX, y: layout.bottom, width: screenPx(label.width, zoom) };
      }
    }
    // The hovered name's 1 px underline (#2738), as wide as the label.
    const underline = this.nameUnderline;
    if (underline !== undefined) {
      underline.clear();
      if (underlined !== undefined) {
        underline.fillStyle(HOVER_INK_TINT, 1);
        underline.fillRect(
          underlined.x - underlined.width / 2,
          underlined.y,
          underlined.width,
          screenPx(1, zoom),
        );
      }
    }
    for (const [id, label] of this.nameLabels) {
      if (!seen.has(id)) {
        label.destroy();
        this.nameLabels.delete(id);
        this.nameBoxes.delete(id);
        this.nameGlyphs.get(id)?.destroy();
        this.nameGlyphs.delete(id);
        this.nameSignets.get(id)?.destroy();
        this.nameSignets.delete(id);
        this.nameLeads.get(id)?.destroy();
        this.nameLeads.delete(id);
        this.nameTitles.get(id)?.destroy();
        this.nameTitles.delete(id);
      }
    }
  }

  /**
   * What `actor` wears on its plate (ADR-0056), round `box`, the shown
   * plate: a frame as a rim, a title on a line above, centred on `textX`,
   * and the streak flame after it. All on the overlay, never on the body,
   * so no ring, condition, telegraph or call mark is covered.
   */
  private drawNameCosmetics(actor: RenderableActor, box: Rect, textX: number, zoom: number): void {
    const { frame, title, flame } = actor.cosmetics;
    const graphics = this.nameCosmetics;
    const pad = screenPx(NAME_FRAME_PAD, zoom);
    if (graphics !== undefined && frame?.look.kind === "frame") {
      graphics.lineStyle(screenPx(frame.look.width, zoom), frame.look.colour, NAME_COSMETIC_ALPHA);
      graphics.strokeRect(
        box.left - pad,
        box.top - pad,
        box.right - box.left + 2 * pad,
        box.bottom - box.top + 2 * pad,
      );
    }
    if (graphics !== undefined && flame !== undefined) {
      // A small flame after the plate; it flickers, unless motion is reduced.
      const flicker =
        flame.motion === "flicker" && !this.reducedMotion
          ? 1 + 0.12 * Math.sin(this.now * 9 + cuePhase(actor.id))
          : 1;
      const size = screenPx(NAME_FLAME_SIZE, zoom);
      const width = size * 0.7;
      const left = box.right + pad;
      const height = size * flicker;
      graphics.fillStyle(flame.colour, NAME_COSMETIC_ALPHA);
      graphics.fillPoints(
        NAME_FLAME_OUTLINE.map(
          ([x, y]) => new Phaser.Math.Vector2(left + x * width, box.bottom - (1 - y) * height),
        ),
        true,
      );
      graphics.fillStyle(NAME_FLAME_CORE, NAME_COSMETIC_ALPHA);
      graphics.fillEllipse(left + width / 2, box.bottom - size * 0.22, width * 0.4, size * 0.3);
    }
    let line = this.nameTitles.get(actor.id);
    if (title?.look.kind !== "title") {
      line?.destroy();
      this.nameTitles.delete(actor.id);
      return;
    }
    if (line === undefined) {
      line = this.add
        .text(0, 0, "", {
          fontSize: "9px",
          fontFamily: CANVAS_FONT,
          // A dark edge, so it reads on any stone.
          stroke: TEXT_EDGE,
          strokeThickness: 3,
        })
        .setOrigin(0.5, 1)
        .setDepth(OVERLAY_DEPTH);
      this.nameTitles.set(actor.id, line);
    }
    const colour = `#${title.look.colour.toString(16).padStart(6, "0")}`;
    if (line.style.color !== colour) {
      line.setColor(colour);
      line.setShadow(0, 0, `#${title.look.glow.toString(16).padStart(6, "0")}`, 4, false, true);
    }
    line.setText(t(title.look.label));
    screenSized(line, zoom);
    line.setPosition(textX, box.top - pad);
  }

  /**
   * The text before `actor`'s signet and name (#3252), in the name's
   * colour, or `undefined` when it has none: one made the first time,
   * destroyed when the lead goes.
   */
  private updateNameLead(
    actor: RenderableActor,
    color: string,
    zoom: number,
  ): Phaser.GameObjects.Text | undefined {
    let lead = this.nameLeads.get(actor.id);
    if (actor.nameLead === undefined) {
      lead?.destroy();
      this.nameLeads.delete(actor.id);
      return undefined;
    }
    if (lead === undefined) {
      lead = this.add
        .text(0, 0, "", { fontSize: "11px", fontFamily: CANVAS_FONT, color })
        .setOrigin(0.5, 1)
        .setDepth(OVERLAY_DEPTH);
      this.nameLeads.set(actor.id, lead);
    }
    if (lead.style.color !== color) {
      lead.setColor(color);
    }
    lead.setText(markedForTeam(actor.team, actor.nameLead));
    screenSized(lead, zoom);
    return lead;
  }

  /**
   * The glyph before `actor`'s name (#281): shown with the name, filled in
   * its secondary's colour (#4520), greyed with a corpse's. Its frame and tint are set only when they change, as the
   * label's colour is, so a steady frame re-uploads nothing.
   */
  private updateNameGlyph(
    actor: RenderableActor,
    layout: NameplateLayout,
    shown: boolean,
    hovered: boolean,
  ): void {
    let glyph = this.nameGlyphs.get(actor.id);
    if (actor.profession === undefined || layout.glyphX === undefined) {
      glyph?.setVisible(false);
      return;
    }
    const frame = professionFrame(actor.profession);
    if (glyph === undefined) {
      glyph = this.add
        .image(0, 0, ATLAS, frame)
        .setOrigin(0.5, 1)
        .setTintMode(Phaser.TintModes.FILL)
        .setDepth(OVERLAY_DEPTH);
      this.nameGlyphs.set(actor.id, glyph);
    }
    if (glyph.frame.name !== frame) {
      glyph.setFrame(frame);
    }
    const tint = hovered
      ? HOVER_INK_TINT
      : actor.dead
        ? DEAD_INK_TINT
        : professionGlyphTint(actor.secondaryProfession);
    if (glyph.tint !== tint) {
      glyph.setTint(tint);
    }
    screenSized(glyph, this.cameras.main.zoom);
    glyph.setPosition(layout.glyphX, layout.bottom).setVisible(shown);
  }

  /**
   * Whether `bits`' signet texture is ready (#2805). The first ask adds
   * it, once per bits, from its SVG; it loads asynchronously, and until
   * it has, the plate leaves no gap for it.
   */
  private signetReady(bits: number | undefined): boolean {
    if (bits === undefined) {
      return false;
    }
    const key = signetTextureKey(bits);
    if (this.textures.exists(key)) {
      return true;
    }
    if (!this.signetsAdding.has(key)) {
      this.signetsAdding.add(key);
      this.textures.addBase64(key, signetUrl(bits, NAMEPLATE_SIGNET_SIZE));
    }
    return false;
  }

  /** `actor`'s signet just left of its name (#2805): shown with the name, never greyed. */
  private updateNameSignet(actor: RenderableActor, layout: NameplateLayout, shown: boolean): void {
    let signet = this.nameSignets.get(actor.id);
    if (actor.signet === undefined || layout.signetX === undefined) {
      signet?.setVisible(false);
      return;
    }
    const key = signetTextureKey(actor.signet);
    if (signet === undefined) {
      signet = this.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(OVERLAY_DEPTH);
      this.nameSignets.set(actor.id, signet);
    }
    if (signet.texture.key !== key) {
      signet.setTexture(key);
    }
    screenSized(signet, this.cameras.main.zoom);
    signet.setPosition(layout.signetX, layout.bottom).setVisible(shown);
  }

  /**
   * Every ward on the ground (#1087): a translucent disc with a thin rim
   * in its side's colour, and its skill's icon at the centre, under
   * whoever stands in it; a trap (#1105) the same, with no disc. One that
   * ended takes its icon with it.
   */
  /** The map's lighting, as the frame budget allows (ADR-0052). */
  private activeLighting(): MapLighting | undefined {
    const { lighting, zones } = this.snapshot.structure;
    if (lighting === undefined) {
      return this.lightingPass?.allowed(undefined);
    }
    const { teleports } = this.snapshot;
    const portals = teleports.map((teleport) => (teleport.on ? "1" : "0")).join("");
    if (
      this.zoneLit?.lighting !== lighting ||
      this.zoneLit.zones !== zones ||
      this.zoneLit.portals !== portals
    ) {
      this.zoneLit = { lighting, zones, portals, lit: withZoneLights(lighting, zones, teleports) };
    }
    return this.lightingPass?.allowed(this.zoneLit.lit);
  }

  /** The light maps, and the wards moved over them while there are any. */
  private updateLighting(timeMs: number): void {
    const pass = this.lightingPass;
    if (pass === undefined) {
      return;
    }
    const lighting = this.activeLighting();
    pass.show(
      lighting,
      this.snapshot.structure,
      this.snapshot.walls,
      this.arena.width,
      this.arena.height,
      this.reducedMotion,
    );
    pass.update(timeMs, this.cameraView());
    const depth = lighting === undefined ? GROUND_DEPTH : LIT_GROUND_DEPTH;
    if (depth !== this.groundDepth) {
      this.groundDepth = depth;
      this.groundGraphics?.setDepth(depth);
      this.signatureGround?.setDepth(depth);
      for (const icon of this.groundIcons.values()) {
        icon.setDepth(depth);
      }
    }
  }

  /** What the light at a body's feet multiplies it by; `undefined` on a map lit flat. */
  private bodyTint(actor: RenderableActor): number | undefined {
    if (this.figureFill !== undefined) {
      return this.figureFill;
    }
    // Drawn lifted and eased; the light is where it stands, on its own layer.
    const { position, layer } = this.standing.get(actor.id) ?? actor;
    return this.tintAt(position, layer);
  }

  /** What the light at `position` on `layer` multiplies a body there by. */
  private tintAt(position: Vec2, layer: number): number | undefined {
    const lit = this.bodyLight(position, layer);
    const structure = this.drawnMap?.structure;
    // Under a deck, in its shade (#3078): shape, not light, so on an unlit map too.
    const shaded =
      structure !== undefined &&
      structure.decks.length > 0 &&
      overhangAt(structure, position, layer) !== undefined;
    return shaded ? shadedBodyTint(lit ?? 0xffffff) : lit;
  }

  /** The light on a body at `position` on `layer`; `undefined` on an unlit map. */
  private bodyLight(position: Vec2, layer: number): number | undefined {
    const lighting = this.drawnMap?.lighting;
    if (lighting === undefined) {
      return undefined;
    }
    const shown = this.lightingPass?.flickers === true ? lighting : steadyLighting(lighting);
    const timeMs = this.now * 1000;
    return bodyTintOf(lightAt(shown, position, layer, timeMs, BODY_LIGHT_FLOOR, this.lightSample));
  }

  /** `colour` in the light at `actor`'s feet. */
  private lit(colour: number, actor: RenderableActor): number {
    const tint = this.bodyTint(actor);
    return tint === undefined ? colour : multiplyColour(colour, tint);
  }

  private updateGroundEffects(): void {
    const g = this.groundGraphics;
    if (g === undefined) {
      return;
    }
    g.clear();
    for (const deck of this.deckGroundGraphics.values()) {
      deck.clear();
    }
    this.signatureAir?.clear();
    this.signatureGround?.clear();
    const structure = this.snapshot.structure;
    const clock = this.clock.read(this.now);
    const effects = this.snapshot.groundEffects;
    const seen = new Set<number>();
    const view = this.cameraView();
    this.drawEliteSigils(g, view);
    const strikes: { x: number; y: number; art: GroundPulseArt }[] = [];
    for (const effect of effects) {
      seen.add(effect.id);
      // A ward on a deck (#2979) draws flat at that deck's height, on its
      // own layer's graphics: over the deck, under whoever stands there.
      // Layer 0 is the bottom of the stack: the ground, or a pit's floor
      // drawn a step down (#2973); the ground over a pit stacks as a deck.
      const onDeck = effect.layer > 0;
      const drawn = onDeck ? this.deckGroundGraphicsOf(effect.layer) : g;
      const x = effect.position.x;
      const y = onDeck
        ? effect.position.y - liftAt(structure, this.snapshot.lifts, effect.position, effect.layer)
        : effect.position.y - elevationOf(effect.layer, structure.ground);
      const signature = this.signatureFrameOf(effect, x, y, clock, view);
      const since = this.groundClock;
      if (signature !== undefined && since !== undefined) {
        const { art, frame } = signature;
        if (isPulse(art) && pulsesBetween(frame.pulses, since, clock).length > 0) {
          strikes.push({ x, y, art });
        }
      }
      // An aura owns its centre, so its icon stands on its east rim (#5390).
      const icon = groundIconAt(
        x,
        y,
        effect.radius,
        signature !== undefined && !isPulse(signature.art),
      );
      this.drawGroundEffect(
        drawn,
        effect,
        x,
        y,
        icon,
        clock,
        overlapsOf(effect, effects),
        signature,
      );
      const frame = groundFrame(effect.skillId);
      if (!this.textures.get(ATLAS).has(frame)) {
        continue;
      }
      const icons = onDeck ? this.deckGroundIcons : this.groundIcons;
      if (!icons.has(effect.id)) {
        const depth = onDeck
          ? renderOrder({ kind: "ground-effect", layer: effect.layer }) + 0.1
          : this.groundDepth;
        icons.set(
          effect.id,
          this.add
            .image(icon.x, icon.y, ATLAS, frame)
            .setDisplaySize(GROUND_ICON_SIZE, GROUND_ICON_SIZE)
            .setAlpha(GROUND_ICON_ALPHA)
            .setDepth(depth),
        );
      }
    }
    for (const icons of [this.groundIcons, this.deckGroundIcons]) {
      for (const [id, icon] of icons) {
        if (!seen.has(id)) {
          icon.destroy();
          icons.delete(id);
        }
      }
    }
    for (const id of this.flameTongues.keys()) {
      if (!seen.has(id)) {
        this.flameTongues.delete(id);
      }
    }
    this.drawSignatureAftermaths(g, seen, clock, view);
    // The strongest jolt of the areas that struck, from where those that jolt struck.
    const shaking = strikes.filter((strike) => strike.art.shake.intensity > 0);
    const shake = shaking.reduce<Shake | undefined>(
      (strongest, { art }) =>
        strongest === undefined || art.shake.intensity > strongest.intensity
          ? art.shake
          : strongest,
      undefined,
    );
    if (shake !== undefined) {
      shakeIfSeen(this.cameras.main, shaking, shake.ms, shake.intensity, this.reducedMotion);
    }
    this.groundClock = clock;
    this.drawShoutRings(g);
    this.drawSpiritRings(g);
  }

  /**
   * `effect`'s signature area art (#5272), pulse or aura (#5299), and this frame of it at
   * (`x`, `y`), if its skill has one; `seen` if it comes near `view`.
   * Its pulses are worked out from the skill and when the area began, so
   * the wire carries nothing new.
   */
  private signatureFrameOf(
    effect: RenderableGroundEffect,
    x: number,
    y: number,
    clock: number,
    view: Box,
  ): { art: AreaArt; frame: GroundPulseFrame; seen: boolean } | undefined {
    const art = areaArtOf(effect.skillId, effect.armed);
    const skill = getSkill(effect.skillId);
    if (art === undefined || skill === undefined) {
      return undefined;
    }
    const startedAt = effect.endsAt - effect.durationSeconds;
    const frame: GroundPulseFrame = {
      x,
      y,
      radius: effect.radius,
      clock,
      startedAt,
      endsAt: effect.endsAt,
      pulses: pulseTimes(skill, startedAt),
      reducedMotion: this.reducedMotion,
      seed: effect.id,
    };
    this.signatureAreas.set(effect.id, { art, frame, layer: effect.layer });
    const seen = overlaps(art.bounds(x, y, effect.radius), grownBy(view, SIGNATURE_CULL_MARGIN));
    return { art, frame, seen };
  }

  /**
   * What each signature area that has gone left on the ground (#5272),
   * fading over its art's `aftermathSeconds` from the clock it went, an
   * area that ended early as one that ran its course.
   */
  private drawSignatureAftermaths(
    ground: Phaser.GameObjects.Graphics,
    seen: ReadonlySet<number>,
    clock: number,
    view: Box,
  ): void {
    for (const [id, area] of this.signatureAreas) {
      if (seen.has(id)) {
        continue;
      }
      area.goneAt ??= clock;
      const alpha = 1 - (clock - area.goneAt) / area.art.aftermathSeconds;
      if (alpha <= 0 || clock < area.goneAt) {
        this.signatureAreas.delete(id);
        continue;
      }
      const { x, y, radius } = area.frame;
      if (!overlaps(area.art.bounds(x, y, radius), grownBy(view, SIGNATURE_CULL_MARGIN))) {
        continue;
      }
      const g = area.layer > 0 ? this.deckGroundGraphicsOf(area.layer) : ground;
      area.art.paintAftermath(g, { ...area.frame, clock }, alpha);
    }
  }

  /**
   * Each living spirit's range ring (#3306), on the ground at its aura's
   * real radius and its layer's height, as a shout's ring: under the bodies.
   */
  private drawSpiritRings(ground: Phaser.GameObjects.Graphics): void {
    const structure = this.snapshot.structure;
    for (const actor of this.snapshot.actors) {
      const alpha = spiritRingAlpha(this.snapshot, actor);
      if (alpha === undefined || actor.auraRadius === undefined) {
        continue;
      }
      const onDeck = actor.layer > 0;
      const g = onDeck ? this.deckGroundGraphicsOf(actor.layer) : ground;
      const { x } = actor.position;
      const y = onDeck
        ? actor.position.y - liftAt(structure, this.snapshot.lifts, actor.position, actor.layer)
        : actor.position.y - elevationOf(actor.layer, structure.ground);
      g.lineStyle(SPIRIT_RING_WIDTH, SPIRIT_GREEN, alpha);
      g.strokeCircle(x, y, actor.auraRadius);
    }
  }

  /**
   * Each elite's sigil (#5274) where its caster stood, at its layer's
   * height: on the ground, under the areas' art and under the bodies.
   */
  private drawEliteSigils(ground: Phaser.GameObjects.Graphics, view: Box): void {
    for (const sigil of this.eliteSigils) {
      const { position, layer, radius } = sigil;
      const onDeck = layer > 0;
      const y = position.y - this.eliteLift(position, layer);
      const reach = sigilReach(radius);
      const box = {
        left: position.x - reach,
        top: y - reach,
        right: position.x + reach,
        bottom: y + reach,
      };
      if (!overlaps(box, view)) {
        continue;
      }
      const g = onDeck ? this.deckGroundGraphicsOf(layer) : ground;
      paintEliteSigil(g, position.x, y, radius, sigil.ageSeconds, this.reducedMotion);
    }
  }

  /** How far above where it stands an elite's caster at `position` on `layer` is drawn: its sigil's and its punch's point. */
  private eliteLift(position: Vec2, layer: number): number {
    const structure = this.snapshot.structure;
    return layer > 0
      ? liftAt(structure, this.snapshot.lifts, position, layer)
      : elevationOf(layer, structure.ground);
  }

  /**
   * Each shout's ring (#3301), on the ground where its caster stood, at
   * that layer's height like a skill area: under the bodies.
   */
  private drawShoutRings(ground: Phaser.GameObjects.Graphics): void {
    const structure = this.snapshot.structure;
    for (const mark of this.shoutMarks) {
      if (mark.kind !== "ring") {
        continue;
      }
      const ring = shoutRingRadius(mark.ageSeconds, mark.from, this.reducedMotion);
      if (ring === undefined) {
        continue;
      }
      const onDeck = mark.layer > 0;
      const g = onDeck ? this.deckGroundGraphicsOf(mark.layer) : ground;
      const y = onDeck
        ? mark.position.y - liftAt(structure, this.snapshot.lifts, mark.position, mark.layer)
        : mark.position.y - elevationOf(mark.layer, structure.ground);
      g.lineStyle(SHOUT_RING_WIDTH, SHOUT_COLOUR, ring.alpha);
      g.strokeCircle(mark.position.x, y, ring.radius);
    }
  }

  /**
   * One skill area (#3283) at (`x`, `y`): a pool in its art's colour
   * (#4054), under an edge dashed where it can hurt your side and solid
   * where it cannot, wide as it lands and thin as it ends; a fire area's
   * flames, a ward's dome, or a plain storm's swirls or a well's wisps
   * inside; the owner's pip at the corner of the icon at `icon`.
   */
  private drawGroundEffect(
    g: Phaser.GameObjects.Graphics,
    effect: RenderableGroundEffect,
    x: number,
    y: number,
    icon: Vec2,
    clock: number,
    overlaps: number,
    signature: { art: AreaArt; frame: GroundPulseFrame; seen: boolean } | undefined,
  ): void {
    const remaining = effect.endsAt - clock;
    const look = groundLook({
      dashed: effect.dashed,
      age: effect.durationSeconds - remaining,
      remaining,
    });
    const art = groundArt(getSkill(effect.skillId));
    const colours = GROUND_ART_LOOK[art];
    const phase = cuePhase(String(effect.id));
    const breath = poolBreath(this.now, phase, this.reducedMotion);
    // What stands over the pool fades with its edge as the area ends.
    const fade = look.edgeAlpha / GROUND_ART_LOOK.plain.edgeAlpha;
    if (art === "fire") {
      this.drawFireGlow(g, effect, x, y, fade);
    }
    const share = signature === undefined ? 1 : signature.art.poolShare(signature.frame);
    g.fillStyle(colours.pool, stackedPoolAlpha(look.poolAlpha * breath * share, overlaps));
    g.fillCircle(x, y, effect.radius);
    if (signature?.seen === true) {
      signature.art.paintGround(g, signature.frame);
    }
    g.lineStyle(look.edgeWidth, colours.edge, artEdgeAlpha(art, look));
    if (look.dashed) {
      for (const arc of dashedCircle(effect.radius, GROUND_DASH, GROUND_GAP)) {
        g.beginPath();
        g.arc(x, y, effect.radius, arc.from, arc.to);
        g.strokePath();
      }
    } else {
      g.strokeCircle(x, y, effect.radius);
    }
    // A signature that draws its own fire (#5280) stands in for the tongues.
    const ownFire = signature !== undefined && isPulse(signature.art) && signature.art.ownFire;
    if (art === "fire" && !ownFire) {
      this.drawFlames(g, effect, x, y, fade);
    } else if (art === "ward" && (signature === undefined || isPulse(signature.art))) {
      // A ward that draws its own look (#5299) stands in for the generic dome.
      this.drawDome(g, effect.radius, x, y, fade);
    }
    const motion = art === "plain" ? groundMotion(effect.skillId) : undefined;
    for (let index = 0; motion !== undefined && index < GROUND_STROKES; index += 1) {
      if (motion === "swirl") {
        const s = swirl(effect.radius, index, this.now, phase, this.reducedMotion, this.swirl);
        g.lineStyle(GROUND_STROKE_WIDTH, colours.edge, s.alpha);
        g.beginPath();
        g.arc(x, y, s.radius, s.from, s.to);
        g.strokePath();
      } else {
        const w = wisp(effect.radius, index, this.now, phase, this.reducedMotion, this.wisp);
        g.lineStyle(GROUND_STROKE_WIDTH, colours.edge, w.alpha);
        g.lineBetween(x + w.x, y + w.y1, x + w.x, y + w.y2);
      }
    }
    if (signature?.seen === true) {
      const area = signature.art;
      if (!isPulse(area)) {
        // A ward's boundary (#5299), over the pool's edge and its dome: who is inside.
        area.paintEdge(g, signature.frame);
      } else {
        area.paintBurst(g, signature.frame);
        if (this.signatureAir !== undefined) {
          area.paintAir(this.signatureAir, signature.frame);
        }
      }
    }
    g.fillStyle(teamColour(effect.owner), 1);
    g.fillCircle(icon.x + GROUND_ICON_SIZE / 2, icon.y - GROUND_ICON_SIZE / 2, OWNER_PIP_RADIUS);
  }

  /**
   * A fire area's warm light (#4054): rings drawn under its pool every
   * frame, not a map light, which would rebuild every light map each time
   * a fire lands or ends. Still under reduced motion.
   */
  private drawFireGlow(
    g: Phaser.GameObjects.Graphics,
    effect: RenderableGroundEffect,
    x: number,
    y: number,
    fade: number,
  ): void {
    for (let ring = 0; ring < FIRE_GLOW_RINGS; ring += 1) {
      const glow = fireGlowRing(effect, ring, this.now, this.reducedMotion, this.glowRing);
      g.fillStyle(FIRE_LIGHT_COLOUR, glow.alpha * fade);
      g.fillCircle(x, y, glow.radius);
    }
  }

  /** A fire area's tongues (#4054), each a stack of discs, farthest first; still under reduced motion. */
  private drawFlames(
    g: Phaser.GameObjects.Graphics,
    effect: RenderableGroundEffect,
    x: number,
    y: number,
    fade: number,
  ): void {
    let tongues = this.flameTongues.get(effect.id);
    if (tongues === undefined) {
      tongues = flameTongues(effect.id, effect.radius);
      this.flameTongues.set(effect.id, tongues);
    }
    for (const tongue of tongues) {
      for (let layer = 0; layer < FLAME_LAYERS; layer += 1) {
        const disc = flameDisc(tongue, layer, this.now, this.reducedMotion, this.flameDisc);
        g.fillStyle(disc.colour, disc.alpha * fade);
        g.fillCircle(x + disc.x, y + disc.y, disc.radius);
      }
    }
  }

  /**
   * A ward's dome (#4054): stacked circles rising over it, then a white
   * highlight on its upper left. It is on the ground's graphics, so it
   * stands behind whoever is inside it.
   */
  private drawDome(
    g: Phaser.GameObjects.Graphics,
    radius: number,
    x: number,
    y: number,
    fade: number,
  ): void {
    for (let index = 0; index < DOME_LAYERS; index += 1) {
      const layer = domeLayer(radius, index, this.domeLayer);
      g.fillStyle(WARD_DOME_COLOUR, layer.alpha * fade);
      g.fillCircle(x + layer.x, y + layer.y, layer.radius);
    }
    const highlight = domeHighlight(radius);
    g.fillStyle(0xffffff, WARD_HIGHLIGHT_ALPHA * fade);
    g.fillEllipse(x + highlight.x, y + highlight.y, highlight.width, highlight.height);
  }

  /** The graphics a signature's ground art on `layer` draws to: a deck's, over it, like a ward (#5279). */
  private signatureGroundOf(layer: number): Phaser.GameObjects.Graphics | undefined {
    return layer > 0 ? this.deckGroundGraphicsOf(layer) : this.signatureGround;
  }

  /** The graphics the wards on `layer`'s decks draw to, made the first time one does. */
  private deckGroundGraphicsOf(layer: number): Phaser.GameObjects.Graphics {
    let graphics = this.deckGroundGraphics.get(layer);
    if (graphics === undefined) {
      graphics = this.add.graphics().setDepth(renderOrder({ kind: "ground-effect", layer }));
      this.deckGroundGraphics.set(layer, graphics);
    }
    return graphics;
  }

  /**
   * The stacked figure of every body drawn this frame (ADR-0057): one
   * atlas image each, its feet on the body's centre, tinted by the light
   * there (ADR-0052), the nearer over the one behind; an actor no longer
   * drawn as one hides its image, and one that left takes it along. A
   * knocked-down body's lying figure is an image of its own (#4286), its
   * middle behind its feet, stretched along its length as it tips over.
   */
  private updateBodyFigures(): void {
    const shown = new Set<string>();
    const scale = 1 / STACK_BAKE_SCALE;
    const depthPerY = this.arena.height > 0 ? FIGURE_DEPTH_SPAN / this.arena.height : 0;
    const capes = new Set<string>();
    for (const { actor, frame, texture, band, rise, alpha, lying, cape } of this.figures) {
      const key = lying === undefined ? actor.id : lyingImage(actor.id);
      shown.add(key);
      let image = this.bodyFigures.get(key);
      if (image === undefined) {
        image = this.add.image(0, 0, texture, frame.name);
        this.bodyFigures.set(key, image);
      }
      if (image.texture.key !== texture) {
        image.setTexture(texture, frame.name);
      } else if (image.frame.name !== frame.name) {
        image.setFrame(frame.name);
      }
      // A heading the atlas holds only as its mirror image (#4060); the feet are the frame's middle.
      image.setFlipX(frame.flipped);
      const size = (scale * actor.radius) / frame.radius;
      const { x, y } = actor.position;
      const depth = renderOrder({ kind: "character", band, part: "figure" });
      const covered = hiddenAt(this.occluders, actor.layer, x, y);
      let [at, width, height] = [{ x, y }, frame.width * size, frame.height * size];
      if (lying !== undefined) {
        const facing = bucketFacing(headingBucket(actor.facing));
        at = lyingMiddle(actor, facing, lying.stretch);
        // Longer along its length on screen, the feet kept where they are.
        const along = Math.atan2(Math.sin(facing) * VIEW_SQUASH, Math.cos(facing));
        width *= 1 + (lying.stretch - 1) * Math.abs(Math.cos(along));
        height *= 1 + (lying.stretch - 1) * Math.abs(Math.sin(along));
      }
      image
        .setOrigin(frame.feetX / frame.width, frame.feetY / frame.height)
        .setDisplaySize(width, height)
        .setPosition(at.x, at.y - rise)
        .setDepth(depth + Math.min(Math.max(y * depthPerY, 0), FIGURE_DEPTH_SPAN * 0.99))
        .setTintMode(covered ? Phaser.TintModes.FILL : Phaser.TintModes.MULTIPLY)
        .setTint(covered ? teamColour(actor.team) : (this.bodyTint(actor) ?? 0xffffff))
        .setAlpha((covered ? COVERED_SILHOUETTE_ALPHA : 1) * alpha)
        .setVisible(alpha > 0);
      if (cape !== undefined) {
        capes.add(actor.id);
        this.updateCapeFigure(actor.id, cape, size, { x: at.x, y: at.y - rise }, image);
      }
    }
    for (const [id, image] of this.bodyFigures) {
      if (shown.has(id)) {
        continue;
      }
      if (this.drawnActors.some((actor) => actor.id === id || lyingImage(actor.id) === id)) {
        image.setVisible(false);
      } else {
        image.destroy();
        this.bodyFigures.delete(id);
      }
    }
    for (const [id, image] of this.capeFigures) {
      if (capes.has(id)) {
        continue;
      }
      if (this.drawnActors.some((actor) => actor.id === id)) {
        image.setVisible(false);
      } else {
        image.destroy();
        this.capeFigures.delete(id);
      }
    }
  }

  /**
   * The cape layer of the figure `body` draws, its feet at `feet` (#4312):
   * hung from its shoulder anchor, turned about it and stretched down from
   * it as its spring swings, flipped, tinted and faded as its body is, just
   * over the body facing away and just under it otherwise.
   */
  private updateCapeFigure(
    id: string,
    cape: FigureCape,
    size: number,
    feet: { readonly x: number; readonly y: number },
    body: Phaser.GameObjects.Image,
  ): void {
    const { frame, draw, over } = cape;
    let image = this.capeFigures.get(id);
    if (image === undefined) {
      image = this.add.image(0, 0, frame.texture, frame.name);
      this.capeFigures.set(id, image);
    }
    if (image.texture.key !== frame.texture) {
      image.setTexture(frame.texture, frame.name);
    } else if (image.frame.name !== frame.name) {
      image.setFrame(frame.name);
    }
    // Flipped, the anchor is as far the other side of the feet.
    const anchorX = frame.flipped ? frame.width - frame.anchorX : frame.anchorX;
    image
      .setFlipX(frame.flipped)
      .setOrigin(anchorX / frame.width, frame.anchorY / frame.height)
      .setDisplaySize(frame.width * size, frame.height * size * draw.scaleY)
      .setRotation(draw.angle)
      .setPosition(
        feet.x + (anchorX - frame.feetX) * size,
        feet.y + (frame.anchorY - frame.feetY) * size,
      )
      .setDepth(body.depth + (over ? CAPE_DEPTH_STEP : -CAPE_DEPTH_STEP))
      .setTintMode(body.tintMode)
      .setTint(body.tintTopLeft)
      .setAlpha(body.alpha)
      .setVisible(body.visible);
  }

  /** The dark disc the glyph rides on, on top of `actor`'s figure (ADR-0057). */
  private drawFigureBadge(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    const bare = actor.profession === undefined && actor.creatureLook === undefined;
    if (bare || this.figureFill !== undefined) {
      return;
    }
    const { x, y } = actor.position;
    const badge = stackBadge(actor.radius, figureTall(actor));
    g.fillStyle(STACK_BADGE_RIM, 1);
    g.fillCircle(x, y - badge.rise, badge.radius + 1);
    g.fillStyle(STACK_BADGE_FILL, 1);
    g.fillCircle(x, y - badge.rise, badge.radius);
  }

  /**
   * The primary profession's glyph inside every body (#1037): upright,
   * world sized, between the bodies and their marks. Frame, tint and
   * alpha are set only when they change, as the name glyph's are; an actor
   * that left takes its glyph with it.
   */
  private updateBodyGlyphs(): void {
    const seen = new Set<string>();
    for (const actor of this.drawnActors) {
      seen.add(actor.id);
      const layout = bodyGlyphLayout(actor);
      let glyph = this.bodyGlyphs.get(actor.id);
      const glyphDepth = renderOrder({
        kind: "character",
        band: characterBand(actor.layer),
        part: "glyph",
      });
      // The tool's silhouette is the figure alone, its badge and glyph off.
      if (layout === undefined || this.figureFill !== undefined) {
        glyph?.setVisible(false);
        continue;
      }
      const frame =
        layout.glyph.kind === "creature"
          ? creatureFrame(layout.glyph.look)
          : bodyProfessionFrame(layout.glyph.profession);
      if (glyph === undefined) {
        glyph = this.add
          .image(0, 0, ATLAS, frame)
          .setTintMode(Phaser.TintModes.FILL)
          .setDepth(glyphDepth);
        this.bodyGlyphs.set(actor.id, glyph);
      }
      if (glyph.depth !== glyphDepth) {
        glyph.setDepth(glyphDepth);
      }
      if (glyph.frame.name !== frame) {
        glyph.setFrame(frame);
      }
      if (glyph.tint !== layout.tint) {
        glyph.setTint(layout.tint);
      }
      if (glyph.alpha !== layout.alpha) {
        glyph.setAlpha(layout.alpha);
      }
      glyph
        .setDisplaySize(layout.size, layout.size)
        .setPosition(layout.x, layout.y)
        .setVisible(true);
    }
    for (const [id, glyph] of this.bodyGlyphs) {
      if (!seen.has(id)) {
        glyph.destroy();
        this.bodyGlyphs.delete(id);
      }
    }
  }

  /**
   * The casting skill's type badge left of every cast bar (#1125): shown
   * and gone with the bar, none for a skill this client does not know. The
   * frame is set only when it changes; an actor that left takes its
   * badge with it.
   */
  private updateCastBadges(): void {
    const seen = new Set<string>();
    for (const actor of this.drawnActors) {
      seen.add(actor.id);
      let badge = this.castBadges.get(actor.id);
      if (actor.castType === undefined || actor.castProgress === undefined || actor.dead) {
        badge?.setVisible(false);
        continue;
      }
      const frame = skillTypeFrame(actor.castType);
      if (badge === undefined) {
        badge = this.add.image(0, 0, ATLAS, frame).setDepth(CAST_BADGE_DEPTH);
        this.castBadges.set(actor.id, badge);
      }
      if (badge.frame.name !== frame) {
        badge.setFrame(frame);
      }
      const centre = castBadgeLayout(
        actor.position.x,
        actor.position.y - overheadRise(actor),
        actor.radius,
      );
      badge
        .setDisplaySize(CAST_BADGE_SIZE, CAST_BADGE_SIZE)
        .setPosition(centre.x, centre.y)
        .setVisible(true);
    }
    for (const [id, badge] of this.castBadges) {
      if (!seen.has(id)) {
        badge.destroy();
        this.castBadges.delete(id);
      }
    }
  }

  private drawHealthBar(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    const fraction = healthFraction(actor);
    const left = actor.position.x - HEALTH_BAR_WIDTH / 2;
    const top = actor.position.y - actor.radius - overheadRise(actor) - 12;

    g.fillStyle(HEALTH_BAR_BG, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT);
    g.fillStyle(fraction < 0.35 ? HEALTH_BAR_LOW : HEALTH_BAR_FILL, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH * fraction, HEALTH_BAR_HEIGHT);
  }

  private drawCastBar(
    g: Phaser.GameObjects.Graphics,
    actor: RenderableActor,
    progress: number,
  ): void {
    const left = actor.position.x - HEALTH_BAR_WIDTH / 2;
    const top = actor.position.y - actor.radius - overheadRise(actor) - CAST_BAR_RISE;
    g.fillStyle(HEALTH_BAR_BG, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH, HEALTH_BAR_HEIGHT);
    g.fillStyle(CAST_BAR_FILL, 1);
    g.fillRect(left, top, HEALTH_BAR_WIDTH * progress, HEALTH_BAR_HEIGHT);
  }

  private updateFloatingTexts(dt: number): void {
    const zoom = this.cameras.main.zoom;
    const survivors: FloatingText[] = [];
    for (const floating of this.floatingTexts) {
      floating.remainingSeconds -= dt;

      let object = this.floatingTextObjects.get(floating.id);
      if (object === undefined) {
        object = this.add.text(floating.position.x, floating.position.y, floating.text, {
          fontSize: FLOATING_FONT_SIZE[floating.weight],
          fontStyle: floating.weight === "critical" ? "bold" : "normal",
          fontFamily: CANVAS_FONT,
          color: `#${floating.colour.toString(16).padStart(6, "0")}`,
          stroke: TEXT_EDGE,
          strokeThickness: 3,
        });
        // Bottom on the position: it grows away from the bar, and from an
        // owner to its right when end-aligned (#5641).
        object.setOrigin(floating.align === "start" ? 0 : 1, 1).setDepth(OVERLAY_DEPTH);
        this.floatingTextObjects.set(floating.id, object);
      }

      if (floating.remainingSeconds <= 0) {
        object.destroy();
        this.floatingTextObjects.delete(floating.id);
        continue;
      }

      // Drift upward and fade as it ages; placeFloatingText relies on
      // this rise to find room for the next one.
      screenSized(object, zoom);
      object.y = floatingTextY(floating, zoom);
      object.setAlpha(
        Math.min(floating.weight === "light" ? LIGHT_TEXT_ALPHA : 1, floating.remainingSeconds),
      );
      survivors.push(floating);
    }
    this.floatingTexts = survivors;
  }

  /**
   * The menu fight's first frame, in steps (#4318), started by the first
   * update with a snapshot: each canvas texture the map makes and uploads
   * in a task of its own (the land outside, the zones' grounds), then the
   * lighting a layer a task, then the rest of the map, which finds those
   * made. The fight draws from then on, never held for the roster, which
   * bakes in steps meanwhile and can take far longer: `warmedUp()` waits
   * for it too. A map's zones that are not there make no texture, and
   * their task is short.
   */
  private warmUpInSteps(): void {
    if (this.warming || this.snapshot === EMPTY_SNAPSHOT) {
      return;
    }
    this.warming = true;
    const generation = this.warmupGeneration;
    const alive = (): boolean => generation === this.warmupGeneration;
    const { structure, walls } = this.snapshot;
    const lighting = this.activeLighting();
    const textures = [
      (): void => {
        this.drawOutside(structure.bounds, lighting);
      },
      (): void => {
        this.zoneGroundsOf(structure);
      },
    ];
    void runInSteps(textures, this.schedule, alive)
      .then(() =>
        alive()
          ? this.lightingPass?.showInSteps(
              lighting,
              structure,
              walls,
              this.arena.width,
              this.arena.height,
              this.reducedMotion,
              this.schedule,
            )
          : undefined,
      )
      .then(() =>
        runInSteps(
          [
            (): void => {
              this.drawMap();
            },
          ],
          this.schedule,
          alive,
        ),
      )
      .then(() => {
        // The map is made: the fight draws from the next update, its
        // bodies discs until their figures are baked.
        if (alive()) {
          this.warm = true;
        }
        return this.rosterDone;
      })
      .then(() => this.untilMapInView())
      .then(() => {
        if (generation === this.warmupGeneration) {
          this.markWarmedUp();
        }
      });
  }

  /**
   * The grid and the walls, drawn again only when the bounds, the wall
   * list or the zoom change (#1353): their lines are 1 CSS px at any zoom.
   * Mid-ease the zoom is held, as `layerZoom` says (#3545). Nothing
   * before the first snapshot, nor before `loadGround` has the map's env2
   * in (#5206): its built stone is not baked yet either (#4309).
   */
  private drawMap(): void {
    const g = this.mapGraphics;
    const { env2 } = this;
    if (this.snapshot === EMPTY_SNAPSHOT || env2 === undefined) {
      return;
    }
    const viewZoom = this.view?.zoom ?? 1;
    const zoom = layerZoom(this.drawnMap?.zoom, viewZoom, this.lastViewZoom);
    this.lastViewZoom = viewZoom;
    const next: MapLayer = {
      ...this.arena,
      walls: this.snapshot.walls,
      structure: this.snapshot.structure,
      zoom,
      lighting: this.activeLighting(),
      lightShadows: this.lightingPass?.shadows === true,
    };
    if (g === undefined || !mapLayerChanged(this.drawnMap, next)) {
      return;
    }
    g.clear();
    // A line 1 world unit wide is under a pixel when zoomed out, and
    // flickers as the camera moves (#2393): 1 CSS px, as the edge markers.
    const line = 1 / next.zoom;
    const palette = arenaPalette(next.structure);
    const { ground } = next.structure;
    this.drawFloor(line);
    this.environment ??= env2.layer(
      this,
      { left: 0, top: 0, right: this.arena.width, bottom: this.arena.height },
      [
        ...next.structure.tunnels.map((tunnel, at) => ({
          item: { kind: "tunnel-cover", deckLayer: ground } as const,
          pieces: tunnelCoverPieces(next.structure, tunnel),
          tunnel: at,
        })),
        // A pit's near lip is the ground's too, over its floor's south strip.
        ...next.structure.pits.flatMap((pit) => {
          const lip = boxOfPoints(pitDrawing(next.structure, pit).lip ?? []);
          return lip === undefined
            ? []
            : [
                {
                  item: { kind: "deck", deckLayer: ground } as const,
                  pieces: [lip],
                  tunnel: undefined,
                },
              ];
        }),
      ],
    );
    this.environment.setTint(
      next.lighting === undefined ? 0xffffff : baseTint(next.lighting, false),
    );
    this.drawOutside(next.structure.bounds, next.lighting);
    // env2 bakes every deck but the switched ones, which change in play.
    const decks = next.structure.decks.filter(({ switched }) => switched !== null);
    paintDeckShadows(
      {
        save: () => g.save(),
        restore: () => g.restore(),
        translateCanvas: (x, y) => g.translateCanvas(x, y),
        fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
        fillShape: (shape) => {
          this.fillShape(g, shape);
        },
      },
      { ...next.structure, decks },
      next.lightShadows,
    );
    for (const graphics of this.structureGraphics.values()) {
      graphics.clear();
    }
    this.splitWater(next.structure);
    for (const [at, { ripples }] of this.waterOverTunnels) {
      if (at >= next.structure.tunnels.length) {
        ripples.destroy();
        this.waterOverTunnels.delete(at);
      }
    }
    for (const [at, byLayer] of this.zonesOverTunnels) {
      if (at >= next.structure.tunnels.length) {
        byLayer.forEach((zones) => {
          zones.destroy();
        });
        this.zonesOverTunnels.delete(at);
      }
    }
    this.drawPits(next.structure, line, palette);
    const lifts: { readonly frame: LiftFrame; readonly upperLayer: number }[] = [];
    this.dropLiftPads();
    for (const transition of next.structure.transitions) {
      if (env2.drawsStair(transition, ground)) {
        continue;
      }
      const lit = litStructurePalette(
        transitionPalette(palette, materialsOf(next.structure).transition[transition.look]),
        next.lighting,
        transition.area,
        transition.from,
      );
      if (transition.lift === null) {
        this.drawRamp(next.structure, transition, line, lit);
      } else {
        const frame = liftFrame(next.structure, transition, line, lit);
        const upperLayer = Math.max(transition.from, transition.to);
        this.drawLiftPad(frame, upperLayer, transition, next.lighting);
        liftShaft(this.structureAt({ kind: "ramp", upperLayer }), frame);
        lifts.push({ frame, upperLayer });
      }
    }
    this.liftFrames = lifts;
    for (const { graphics } of this.coversDrawn) {
      graphics.destroy();
    }
    this.coversDrawn = [];
    for (const { prop, graphics } of this.decorMoving) {
      // A moving tall prop went with the covers.
      if (!tallDecor(prop.kind)) {
        graphics.destroy();
      }
    }
    this.decorMoving = [];
    for (const graphics of [...this.decksOverTunnels.values()].flat()) {
      graphics.destroy();
    }
    this.decksOverTunnels.clear();
    for (const graphics of [...this.wallsOverTunnels.values()].flat()) {
      graphics.destroy();
    }
    this.wallsOverTunnels.clear();
    for (const sprite of [
      ...[...this.wallTexturesOverTunnels.values()].flat(),
      ...[...this.deckTexturesOverTunnels.values()].flat(),
    ]) {
      sprite.destroy();
    }
    this.wallTexturesOverTunnels.clear();
    this.deckTexturesOverTunnels.clear();
    const covers = tunnelCoverBoxes(next.structure);
    // What each wall draws, by layer, for its top's and faces' textures (#3808, #4310).
    const drawnWalls = new Map<number, TexturedWall[]>();
    const drawn = (layer: number, wall: TexturedWall): void => {
      drawnWalls.set(layer, [...(drawnWalls.get(layer) ?? []), wall]);
    };
    for (const wall of next.walls) {
      const held = deckHeldBy(wall, next.structure);
      const g = this.structureAt(
        held === undefined
          ? { kind: "wall", layer: wall.layer }
          : { kind: "support", deckLayer: held.layer },
      );
      // A breakable wall draws on its own (#3370), set up below. Map 2.0 draws every wall it can but a gate.
      if (isBreakableWall(wall) || (env2.drawsWall(wall.layer, ground) && !isDoor(wall))) {
        continue;
      }
      const base = elevationOf(wall.layer, ground);
      // What of a wall is over a tunnel fades with the tunnel's cover (#3418).
      const pieces =
        held !== undefined || wall.layer < ground
          ? []
          : wallPieces(shapeOutline(wall), base, base + WALL_HEIGHT, covers);
      const over = pieces.find(({ tunnel }) => tunnel !== undefined)?.tunnel;
      // A shut secret passage (#3068) is the rock wall it hides in.
      if (isDoor(wall) && wall.look !== "secret") {
        const look = gatePalette(wall.look, palette);
        // A shut gate over a tunnel fades whole with its cover: it is small (#3418).
        // Over Map 2.0's baked walls, on its own depth (#5204).
        const shut =
          over !== undefined
            ? this.wallOverTunnel(over, wall.layer)
            : env2.drawsWall(wall.layer, ground)
              ? this.structureAt({ kind: "door", layer: wall.layer })
              : g;
        shut.save();
        shut.translateCanvas(0, -base);
        GATE_ART.shut[wall.look](this.gatePainter(shut), wall, {
          height: WALL_HEIGHT,
          line,
          palette: litStructurePalette(look, next.lighting, wall, wall.layer),
          fold: 1,
        });
        shut.restore();
        // Its own art, under the layer's stone: it shuts the stone of a wall behind it.
        const lit = litStructurePalette(palette, next.lighting, wall, wall.layer);
        const box = texturedWall(wall, base, base + WALL_HEIGHT, lit, undefined);
        drawn(wall.layer, { ...box, drawn: { ...box.drawn, group: over, textured: false } });
        continue;
      }
      const lit = litStructurePalette(palette, next.lighting, wall, wall.layer);
      if (held === undefined) {
        const top = base + WALL_HEIGHT;
        if (over !== undefined) {
          this.drawWallBoxOverTunnels(g, wall, base, line, lit, pieces);
          for (const piece of pieces) {
            drawn(wall.layer, texturedWall(wall, base, top, lit, piece));
          }
        } else {
          this.drawWallBox(g, wall, base, line, lit);
          drawn(wall.layer, texturedWall(wall, base, top, lit, undefined));
        }
      } else {
        const depth = renderOrder({ kind: "support", deckLayer: held.layer });
        const hidden = deckCovers(next.structure, next.walls, depth);
        const high = deckSideLow(held, next.walls, ground);
        this.drawColumn(g, wall, base, high, lit.support, false, hidden);
      }
    }
    this.drawWallTextures(drawnWalls, line, next.lighting);
    // Each breakable wall's material, cracks and fall, worked out once per
    // map drawn; `drawBreakables` draws it every frame it changes (#3370).
    const look = breakableLook(next.structure);
    this.breakableStyle = {
      height: WALL_HEIGHT,
      line,
      look,
      walls: new Map(
        this.snapshot.breakables.map((breakable) => {
          const seed = breakableSeed(breakable.id);
          return [
            breakable.id,
            {
              seed,
              palette: litStructurePalette(
                breakablePalette(palette, look),
                next.lighting,
                breakable.wall,
                breakable.layer,
              ),
              network: crackNetwork(seed, breakable.wall, WALL_HEIGHT),
              tumbles: tumbleChunks(seed, breakable.wall, WALL_HEIGHT),
              tunnels:
                breakable.layer < ground
                  ? []
                  : wallPieces(
                      shapeOutline(breakable.wall),
                      elevationOf(breakable.layer, ground),
                      elevationOf(breakable.layer, ground) + WALL_HEIGHT,
                      covers,
                    ).flatMap(({ tunnel }) => (tunnel === undefined ? [] : [tunnel])),
            },
          ];
        }),
      ),
    };
    for (const drawing of this.breakableDrawings.values()) {
      drawing.settled = false;
    }
    // A torch stands unlit too: it is on the map, its light is not.
    for (const light of next.structure.lighting?.lights ?? []) {
      const key = lightMarkKey(light.id);
      if (key !== undefined) {
        const g = this.structureAt({ kind: "light-mark", layer: light.layer });
        g.save();
        g.translateCanvas(0, -elevationOf(light.layer, ground));
        LIGHT_MARK_ART[key](g, light.position);
        g.restore();
      }
    }
    for (const deck of [...decks, ...next.structure.downDecks]) {
      this.drawDeck(
        next.structure,
        deck,
        next.walls,
        line,
        litStructurePalette(
          deckPalette(palette, deckLookColours(next.structure, deck.look)),
          next.lighting,
          deck.footprint,
          deck.layer,
        ),
        covers,
      );
    }
    const passes = wholeScreenPasses(next.structure);
    this.screenVignette.asked = passes.includes("vignette");
    this.vignette?.setShown(this.screenVignette.asked && this.screenVignette.allowed);
    this.vignette?.setDecks(
      passes.includes("deck-vignette") ? deckVignetteTops(next.structure) : new Map(),
    );
    this.vignette?.setTunnels(
      passes.includes("vignette") ? tunnelVignetteCovers(next.structure) : new Map(),
      next.structure.ground,
    );
    this.drawOverhangs(next.structure, next.lighting, line);
    for (const dropOff of next.structure.dropOffs) {
      this.drawDropOff(dropOff, ground, line);
    }
    this.mapOccluders = occludersOf(next.walls, next.structure);
    this.occluders = [
      ...seenFrom(this.mapOccluders, this.viewerTunnels),
      ...this.objectOccluders(),
    ];
    this.drawnMap = next;
    this.drawDecor(next.structure, next.walls, next.lighting);
    this.staticCull.capture([
      ...(this.floorLines === undefined ? [] : [this.floorLines]),
      g,
      ...this.structureGraphics.values(),
      ...[...this.tunnelCovers.values()].flatMap(({ ground, seam }) => [ground, seam]),
      ...[...this.decksOverTunnels.values()].flat(),
      ...[...this.wallsOverTunnels.values()].flat(),
      ...this.coversDrawn.flatMap(({ graphics }) =>
        graphics instanceof Phaser.GameObjects.Graphics ? [graphics] : [],
      ),
    ]);
  }

  /** What the camera shows this frame, in world units. */
  private cameraView(): Box {
    const camera = this.cameras.main;
    const { x, y, zoom } = this.view ?? {
      x: camera.midPoint.x,
      y: camera.midPoint.y,
      zoom: camera.zoom,
    };
    const halfWidth = camera.width / 2 / zoom;
    const halfHeight = camera.height / 2 / zoom;
    return {
      left: x - halfWidth,
      top: y - halfHeight,
      right: x + halfWidth,
      bottom: y + halfHeight,
    };
  }

  /**
   * What a structure covers of each body (#2831, #2972): its team's outline,
   * weapon and symbol, no fill. A goal's ring shows the same way (#3342).
   */
  private drawHiddenOutlines(): void {
    this.hiddenOutlines ??= this.add.graphics().setDepth(renderOrder({ kind: "hidden-outline" }));
    const g = this.hiddenOutlines;
    g.clear();
    if (this.occluders.length > 0) {
      for (const actor of this.drawnActors) {
        if (!actor.dead) {
          this.drawHiddenBody(g, actor);
        }
      }
      for (const { mark, goneAt } of this.goals.values()) {
        const fade = goalMarkFade(goneAt === undefined ? undefined : this.now - goneAt);
        g.lineStyle(BODY_EDGE_WIDTH, GOAL_MARK_GOLD, fade);
        traceHiddenGoalMark(
          mark,
          this.now,
          this.reducedMotion,
          this.snapshot.structure.ground,
          this.occluders,
          this.strokeHiddenSegment,
        );
      }
    }
  }

  private drawHiddenBody(g: Phaser.GameObjects.Graphics, actor: RenderableActor): void {
    g.lineStyle(BODY_EDGE_WIDTH, teamColour(actor.team), 1);
    traceHiddenOutline(
      actor.creatureLook === undefined ? RING_PATH : CREATURE_PATH,
      actor.position.x,
      actor.position.y,
      actor.radius,
      actor.layer,
      this.occluders,
      this.strokeHiddenSegment,
    );
    if (actor.creatureLook === undefined && !this.bakesWeapon(actor)) {
      const { x, y } = actor.position;
      const { strokes, fills, strings, alpha } = weaponMarkLayout(
        x,
        y,
        actor.radius,
        actor.facing,
        actor.weaponId,
        this.weaponFrame(actor),
      );
      const outlines = fills.map((fill) => [...fill, ...fill.slice(0, 1)]);
      for (const line of alpha > 0 ? [...strokes, ...outlines, ...strings] : []) {
        for (const { ax, ay, bx, by } of traceHiddenPolyline(line, actor.layer, this.occluders)) {
          this.strokeHiddenSegment(ax, ay, bx, by);
        }
      }
    }
  }

  /**
   * The ground over the tunnel the local body is in, and the paving, decks,
   * walls and breakables on it (#3272, #3352, #3418), cut away (#3234): they fade to `TUNNEL_CUTAWAY_ALPHA` and stop
   * hiding whoever is in that tunnel, and fade back in once the body leaves. At once under reduced
   * motion. Its walls also fade while its outline shows (#4544), so the outline is never under them.
   */
  private cutAwayTunnels(dt: number): void {
    const self = this.snapshot.actors.find(({ team }) => team === "self");
    const inside =
      self === undefined
        ? new Set<number>()
        : tunnelsHolding(this.snapshot.structure, self.position, self.layer);
    if (
      inside.size !== this.viewerTunnels.size ||
      [...inside].some((id) => !this.viewerTunnels.has(id))
    ) {
      this.viewerTunnels = inside;
      this.occluders = [...seenFrom(this.mapOccluders, inside), ...this.objectOccluders()];
    }
    const step = this.reducedMotion ? 1 : (dt * (1 - TUNNEL_CUTAWAY_ALPHA)) / TUNNEL_CUTAWAY_FADE;
    const outlined = visibleTunnelOutlines(
      this.snapshot.structure,
      this.alt?.held() === true,
      this.heldBelow(),
    );
    for (const [at, { ground, seam }] of this.tunnelCovers) {
      const target = inside.has(at) ? TUNNEL_CUTAWAY_ALPHA : 1;
      const alpha = ground.alpha;
      if (alpha !== target) {
        ground.setAlpha(
          alpha < target ? Math.min(target, alpha + step) : Math.max(target, alpha - step),
        );
      }
      // The outline is its own (#4402): only on demand, whoever is inside.
      const tunnel = this.snapshot.structure.tunnels[at];
      const shown = tunnel !== undefined && outlined.includes(tunnel);
      const outline = fadeTunnelOutline(seam.alpha, shown, dt, this.reducedMotion);
      seam.setAlpha(outline);
      seam.visible = outline > 0;
      this.vignette?.fadeTunnel(at, ground.alpha);
      for (const piece of this.decksOverTunnels.get(at) ?? []) {
        piece.setAlpha(ground.alpha);
      }
      for (const sprite of this.deckTexturesOverTunnels.get(at) ?? []) {
        sprite.setAlpha(ground.alpha);
      }
      // A wall over it also fades while its outline shows (#4544), so the
      // outline is not under it; what is under the ground over it stays hidden.
      const walls = [
        ...(this.wallsOverTunnels.get(at) ?? []),
        ...(this.wallTexturesOverTunnels.get(at) ?? []),
      ];
      const wallTarget = inside.has(at) || shown ? TUNNEL_CUTAWAY_ALPHA : 1;
      const wallAlpha = walls[0]?.alpha ?? wallTarget;
      if (wallAlpha !== wallTarget) {
        const next =
          wallAlpha < wallTarget
            ? Math.min(wallTarget, wallAlpha + step)
            : Math.max(wallTarget, wallAlpha - step);
        walls.forEach((piece) => piece.setAlpha(next));
      }
      this.waterOverTunnels.get(at)?.ripples.setAlpha(ground.alpha);
      for (const zones of this.zonesOverTunnels.get(at)?.values() ?? []) {
        zones.setAlpha(ground.alpha);
      }
      this.lightingPass?.fadeTunnel(at, ground.alpha);
      this.environment?.fadeTunnel(at, ground.alpha);
    }
    // A breakable over a tunnel fades whole, as its cover does (#3418).
    for (const [id, { graphics }] of this.breakableDrawings) {
      const tunnels = this.breakableStyle?.walls.get(id)?.tunnels ?? [];
      graphics.setAlpha(
        Math.min(1, ...tunnels.map((at) => this.tunnelCovers.get(at)?.ground.alpha ?? 1)),
      );
    }
  }

  /**
   * Each overhang or arch top over a body (#3293, #3312), anyone's, faded to
   * `OVERHANG_FADED_ALPHA` so it never hides one, and back once its
   * footprint is empty. At once under reduced motion.
   */
  private fadeOverhangs(dt: number): void {
    for (const drawn of this.coversDrawn) {
      const covering = bodyUnder(drawn.cover, this.drawnActors, this.liftOf);
      drawn.overhang = overhangAlpha(drawn.overhang, covering, dt, this.reducedMotion);
      // A top over a tunnel takes the lower of its fade and the cut-away's (#3352).
      const cut =
        drawn.tunnel === undefined ? 1 : (this.tunnelCovers.get(drawn.tunnel)?.ground.alpha ?? 1);
      const next = Math.min(drawn.overhang, cut);
      if (next !== drawn.graphics.alpha) {
        drawn.graphics.setAlpha(next);
      }
    }
  }

  private readonly liftOf = (id: string): number => this.elevations.get(id) ?? 0;

  /**
   * The map's decor (#4013), lit where each prop stands, at its layer's
   * height: every shadow, and each still short prop, baked by
   * `bakeDecor`; a tall one alone, so it fades off a body as an overhang
   * does; a moving one alone, redrawn by `drawMovingDecor`. A moving one
   * stays live under reduced motion too: that can be turned off mid-match.
   */
  private drawDecor(
    structure: MapStructure,
    walls: readonly RenderableWall[],
    lighting: MapLighting | undefined,
  ): void {
    const colours = materialsOf(structure).decor;
    const baked = this.decorBaked;
    const rebake = baked?.structure !== structure || baked.lighting !== lighting;
    if (rebake) {
      this.dropDecorBake();
    }
    // Kept from the last redraw (a zoom), the still props are not painted again.
    const still = rebake ? new Map<number, BakedDecor[]>() : undefined;
    const bake = (depth: number, entry: () => BakedDecor): void => {
      if (still !== undefined) {
        still.set(depth, [...(still.get(depth) ?? []), entry()]);
      }
    };
    const covers = tunnelCoverBoxes(structure);
    for (const prop of structure.decor) {
      // Map 2.0 draws these itself (#4925).
      if (this.env2?.decor.has(prop.kind) === true) {
        continue;
      }
      const lift = elevationOf(prop.layer, structure.ground);
      const tint = this.tintAt(prop.at, prop.layer);
      const band = characterBand(prop.layer);
      if (wallDecor(prop.kind)) {
        this.hangDecor(prop, structure, walls, covers, colours, tint, bake);
        continue;
      }
      const shadow = renderOrder({ kind: "decor", layer: prop.layer, band, part: "shadow" });
      bake(shadow, () => ({ commands: decorShadow(prop), tint: undefined, lift }));
      const tall = tallDecor(prop.kind);
      const moving = animatedDecor(prop.kind);
      if (!tall && !moving) {
        const low = renderOrder({ kind: "decor", layer: prop.layer, band, part: "low" });
        bake(low, () => ({ commands: decorCommands(prop, colours, 0, true), tint, lift }));
        continue;
      }
      const graphics = this.add
        .graphics()
        .setDepth(
          renderOrder({ kind: "decor", layer: prop.layer, band, part: tall ? "tall" : "low" }),
        );
      paintDecor(graphics, decorCommands(prop, colours, this.now, this.reducedMotion), tint, lift);
      if (tall) {
        this.coversDrawn.push({
          cover: { layer: prop.layer + 1, outline: decorOutline(prop), top: lift },
          graphics,
          tunnel: undefined,
          overhang: 1,
        });
      }
      if (moving) {
        this.decorMoving.push({ prop, graphics, colours, tint, lift });
      }
    }
    if (still !== undefined) {
      this.decorBaked = {
        structure,
        lighting,
        images: [...still].flatMap(([depth, entries]) => this.bakeDecor(depth, entries)),
      };
    }
  }

  /**
   * A wall piece (#4297) hung on its wall's face: clipped to that face, in
   * the wall's band right over it, so a body in front covers it and the
   * wall's top is never under it; over a tunnel, in graphics faded with
   * that tunnel's cover, as the wall's own piece there is. On a wall
   * holding up a deck, on env2's deck face, which runs the column's whole
   * height (#5165). Nothing on a map whose walls show no face.
   */
  private hangDecor(
    prop: MapDecor,
    structure: MapStructure,
    walls: readonly RenderableWall[],
    covers: readonly TunnelCoverBox[],
    colours: DecorColours,
    tint: number | undefined,
    bake: (depth: number, entry: () => BakedDecor) => void,
  ): void {
    const face = wallDecorFace(prop, walls, structure);
    if (face === undefined) {
      return;
    }
    const { lift, clip, wall, held, side } = face;
    const item: RenderItem =
      held !== undefined
        ? {
            kind: "decor",
            layer: held.layer - 1,
            band: 0,
            part: "side",
          }
        : side !== undefined
          ? { kind: "decor", layer: side.layer - 1, band: 0, part: "side" }
          : { kind: "decor", layer: prop.layer, band: 0, part: "wall" };
    const commands = clipDecor(decorCommands(prop, colours, 0, true), clip);
    const base = elevationOf(wall.layer, structure.ground);
    const middle = { x: prop.at.x, y: prop.at.y - base - WALL_HEIGHT / 2 };
    const over =
      held !== undefined || side !== undefined
        ? undefined
        : wallPieces(shapeOutline(wall), base, base + WALL_HEIGHT, covers).find(
            ({ tunnel, box }) =>
              tunnel !== undefined &&
              middle.x >= box.left &&
              middle.x <= box.right &&
              middle.y >= box.top &&
              middle.y <= box.bottom,
          )?.tunnel;
    if (over === undefined) {
      bake(renderOrder(item), () => ({ commands, tint, lift }));
      return;
    }
    paintDecor(this.overTunnel(over, item), commands, tint, lift);
  }

  /**
   * `entries` painted once, packed onto sheets of at most
   * `DECOR_TEXTURE_MAX_SIDE` px, and an image of each where it was
   * painted, at `depth`: what a graphics would have drawn, at no cost per
   * frame. The sheets' keys are held by `decorSheets`.
   */
  private bakeDecor(depth: number, entries: readonly BakedDecor[]): Phaser.GameObjects.Image[] {
    const scale = DECOR_TEXTURE_SCALE;
    const rects = entries.map(({ commands, lift }) => decorBounds(commands, lift));
    const { sheets, slots } = packDecor(rects, scale);
    const keys = sheets.map(({ width, height }, sheet) => {
      const key = this.decorSheets.next();
      const texture = this.textures.addDynamicTexture(key, width, height, false);
      if (texture === null) {
        throw new Error(`decor: sheet ${key} exists`);
      }
      const painter = this.make.graphics({}, false).setScale(scale);
      entries.forEach(({ commands, tint, lift }, at) => {
        const [rect, slot] = [rects[at], slots[at]];
        if (rect === undefined || slot?.sheet !== sheet) {
          return;
        }
        painter.save();
        painter.translateCanvas(slot.left / scale - rect.x, slot.top / scale - rect.y);
        paintDecor(painter, commands, tint, lift);
        painter.restore();
        texture.add(at, 0, slot.left, slot.top, slot.width, slot.height);
      });
      texture.draw(painter, 0, 0).render();
      painter.destroy();
      return key;
    });
    return entries.flatMap((_, at) => {
      const [rect, slot] = [rects[at], slots[at]];
      const key = slot === undefined ? undefined : keys[slot.sheet];
      if (rect === undefined || key === undefined) {
        return [];
      }
      return [
        this.add
          .image(rect.x, rect.y, key, at)
          .setOrigin(0, 0)
          .setScale(1 / scale)
          .setDepth(depth),
      ];
    });
  }

  /** Drops the still decor baked last, and its sheets. */
  private dropDecorBake(): void {
    for (const image of this.decorBaked?.images ?? []) {
      image.destroy();
    }
    this.decorBaked = undefined;
    this.decorSheets.drop((key) => {
      this.textures.remove(key);
    });
  }

  /**
   * Each moving prop in `view` as it is now (#4013); one out of it is not
   * redrawn, and one under reduced motion is left as drawn, at its mean.
   */
  private drawMovingDecor(view: Box): void {
    if (this.reducedMotion) {
      return;
    }
    for (const { prop, graphics, colours, tint, lift } of this.decorMoving) {
      const { x } = prop.at;
      const y = prop.at.y - lift;
      const seen =
        x > view.left - DECOR_VIEW_MARGIN &&
        x < view.right + DECOR_VIEW_MARGIN &&
        y > view.top - DECOR_VIEW_MARGIN &&
        y < view.bottom + DECOR_VIEW_MARGIN * 2;
      graphics.setVisible(seen);
      if (!seen) {
        continue;
      }
      graphics.clear();
      paintDecor(graphics, decorCommands(prop, colours, this.now, false), tint, lift);
    }
  }

  /**
   * The map's awnings, lean-tos, canopies and fallen stone beams (#3293):
   * each its own graphics, so each fades alone, at its layer's height and
   * lit as a deck of that layer. A stone one (#4717) has the biome's baked
   * stone for a top, as a stone deck has, its rim drawn over it.
   */
  private drawOverhangs(
    structure: MapStructure,
    lighting: MapLighting | undefined,
    line: number,
  ): void {
    for (const overhang of structure.overhangs) {
      const top = elevationOf(overhang.layer, structure.ground);
      const depth = renderOrder({ kind: "overhang", layer: overhang.layer });
      const colours = litOverhangColours(
        materialsOf(structure).overhang[overhang.look],
        lighting,
        overhang.footprint,
        overhang.layer,
      );
      const cover = { layer: overhang.layer, outline: shapeOutline(overhang.footprint), top };
      const graphics = this.overhangGraphics(depth, top, (painter) => {
        paintOverhang(painter, overhang.look, overhang.footprint, colours, line);
      });
      this.coversDrawn.push({ cover, graphics, tunnel: undefined, overhang: 1 });
      if (overhang.look === "stone") {
        const stone = this.overhangStone(overhang.footprint, top, depth);
        if (stone !== undefined) {
          this.coversDrawn.push({ cover, graphics: stone, tunnel: undefined, overhang: 1 });
        }
        const rim = this.overhangGraphics(depth, top, (painter) => {
          paintStoneRim(painter, overhang.footprint, colours, line);
        });
        this.coversDrawn.push({ cover, graphics: rim, tunnel: undefined, overhang: 1 });
      }
    }
  }

  /** A graphics at `depth`, lifted by `top`, that `paint` draws an overhang's art on. */
  private overhangGraphics(
    depth: number,
    top: number,
    paint: (painter: OverhangPainter) => void,
  ): Phaser.GameObjects.Graphics {
    const graphics = this.add.graphics().setDepth(depth);
    graphics.save();
    graphics.translateCanvas(0, -top);
    paint({
      fillStyle: (colour, alpha) => graphics.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => graphics.lineStyle(width, colour, alpha),
      fillShape: (shape) => {
        this.fillShape(graphics, shape);
      },
      fillCircle: (x, y, radius) => graphics.fillCircle(x, y, radius),
      lineBetween: (ax, ay, bx, by) => graphics.lineBetween(ax, ay, bx, by),
    });
    graphics.restore();
    return graphics;
  }

  /**
   * The baked stone over a fallen stone beam's `footprint` (#4717), lifted
   * by `top`: a stone deck's tile through a stencil of it, at `depth`, so
   * it draws over the beam's roof and under its rim.
   */
  private overhangStone(
    footprint: RenderableShape,
    top: number,
    depth: number,
  ): Phaser.GameObjects.TileSprite | undefined {
    const lifted = shapeTriangles(footprint).map((corners) =>
      corners.map(({ x, y }) => ({ x, y: y - top })),
    );
    const box = boxOfPoints(...lifted);
    if (box === undefined) {
      return undefined;
    }
    const [x, y] = [Math.floor(box.left) - 1, Math.floor(box.top) - 1];
    const [w, h] = [Math.ceil(box.right) + 1 - x, Math.ceil(box.bottom) + 1 - y];
    this.stencilRegion(depth, 1, (g) => g.fillRect(x, y, w, h));
    this.stencilRegion(depth, 0, (g) => {
      for (const corners of lifted) {
        fillConvex(g, corners);
      }
    });
    const sprite = this.tiledSprite({ x, y, w, h }, this.surface().decks.stone, depth);
    this.stencilRegion(depth, 0, (g) => g.fillRect(x, y, w, h));
    return sprite;
  }

  /** Rings fixed on the map, for the docs' diagrams (#3557); unset in a match, and set, it is the only ring. */
  private fixedMarkers: readonly SceneMarker[] | undefined;

  /** Draws `markers` with the hover ring's own drawing, instead of waiting on a pointer. */
  setFixedMarkers(markers: readonly SceneMarker[]): void {
    this.fixedMarkers = markers;
  }

  /** Whether creatures stand as figures (#4171): off, the render bench's disc yardstick. */
  private creatureFigures = true;

  /** Draws creatures as figures, or keeps every one its disc. */
  setCreatureFigures(on: boolean): void {
    this.creatureFigures = on;
  }

  /** What the hover ring asks of a finger held still (#3878): below, once a release would long-press. */
  setHeldBelow(held: () => boolean): void {
    this.heldBelow = held;
  }

  /** Where a click would go, before it does (#2831): a ring off the ground (#2973), dashed on it. */
  private drawHoverMarker(g: Phaser.GameObjects.Graphics): void {
    for (const marker of this.fixedMarkers ?? []) {
      drawDiagramRing(g, marker);
    }
    const { structure, walls } = this.snapshot;
    const pointer = this.input.activePointer;
    if (structure.layerCount === 1 || !this.input.isOver || this.fixedMarkers !== undefined) {
      return;
    }
    const world = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const { layer } = pickSurface(
      structure,
      walls,
      world,
      this.alt?.held() === true || this.heldBelow(),
      selfLayer(this.snapshot),
    );
    drawRing(g, world.x, world.y, layer === structure.ground, 1);
  }

  /** Each lift's platform where the snapshot has it now (#3079), drawn afresh every frame. */
  private drawLifts(): void {
    for (const graphics of this.liftGraphics.values()) {
      graphics.clear();
    }
    const sun = this.snapshot.structure.lighting?.sun;
    this.liftFrames.forEach(({ frame, upperLayer }, at) => {
      // No state for it yet (the menu fight, a preview, the first frames):
      // the platform rests at its foot, never an empty pad (#4380).
      const lift = this.snapshot.lifts[at] ?? LIFT_AT_REST;
      const depth = renderOrder({ kind: "lift", upperLayer });
      let graphics = this.liftGraphics.get(depth);
      if (graphics === undefined) {
        graphics = this.add.graphics().setDepth(depth);
        this.liftGraphics.set(depth, graphics);
      }
      // Thrown from the top of its rise, as a deck one layer up throws its own (#4479).
      const shadow =
        sun === undefined ? { x: 0, y: 0 } : sunShadowOffset(sun, frame.head - frame.foot);
      liftPlatform(graphics, frame, lift, shadow);
    });
  }

  /**
   * A lift's landing pad (#4380): the baked paving stone over its box,
   * lit where it stands as its structure's colours are, under its rim and
   * frame. Dropped when the map is drawn again.
   */
  private drawLiftPad(
    frame: LiftFrame,
    upperLayer: number,
    transition: MapStructure["transitions"][number],
    lighting: MapLighting | undefined,
  ): void {
    const { left, top, right, bottom, foot } = frame;
    const pad = this.tiledSprite(
      { x: left, y: top - foot, w: right - left, h: bottom - top },
      this.surface().paving,
      renderOrder({ kind: "lift-pad", upperLayer }),
    );
    if (lighting !== undefined) {
      pad.setTint(structureTint(lighting, transition.area, transition.from));
    }
    this.liftPads.push(pad);
  }

  /** Drops the lifts' landing pads, if any. */
  private dropLiftPads(): void {
    for (const pad of this.liftPads) {
      pad.destroy();
    }
    this.liftPads = [];
  }

  /** The static graphics at `item`'s place in the draw order. */
  private structureAt(item: RenderItem): Phaser.GameObjects.Graphics {
    const depth = renderOrder(item);
    let graphics = this.structureGraphics.get(depth);
    if (graphics === undefined) {
      graphics = this.add.graphics().setDepth(depth);
      this.structureGraphics.set(depth, graphics);
    }
    return graphics;
  }

  /** A ramp sloping from its lower layer's height to its upper's, chevrons pointing uphill. */
  private drawRamp(
    structure: MapStructure,
    ramp: MapStructure["transitions"][number],
    line: number,
    lit: ArenaPalette,
  ): void {
    const upperLayer = Math.max(ramp.from, ramp.to);
    // A ramp up out of a pit draws in it, under the ground's near lip (#2973).
    const g = this.structureAt(
      upperLayer > structure.ground ? { kind: "ramp", upperLayer } : { kind: "pit" },
    );
    // It darkens from the rim to the pit's floor, no lit ramp in a hole (#5137).
    const inPit = Math.min(ramp.from, ramp.to) < structure.ground;
    const palette = inPit ? pitRampPalette(lit) : lit;
    const look = stairLook(structure, ramp);
    const drawing = rampDrawing(structure, ramp);
    g.fillStyle(palette.slab, 1);
    this.fillFan(g, drawing.side);
    g.fillStyle(palette.rampTop, 1);
    this.fillFan(g, drawing.slope);
    TRANSITION_ART[ramp.look](g, {
      drawing,
      frame: rampFrame(structure, ramp),
      line,
      palette,
      stair: inPit ? { ...look, tread: palette.rampTop, foot: palette.rampChevron } : look,
    });
  }

  /** Fills the convex outline `points`, as triangles from its first. */
  private fillFan(g: Phaser.GameObjects.Graphics, points: readonly Vec2[]): void {
    const [first] = points;
    if (first === undefined) {
      return;
    }
    for (let i = 1; i + 1 < points.length; i += 1) {
      const [b, c] = [points[i], points[i + 1]];
      if (b !== undefined && c !== undefined) {
        g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
      }
    }
  }

  /**
   * A deck at its layer's height, its side face reaching down one layer,
   * drawn as its look (#3067).
   */
  private drawDeck(
    structure: MapStructure,
    deck: MapStructure["decks"][number],
    walls: readonly RenderableWall[],
    line: number,
    palette: ArenaPalette,
    covers: readonly TunnelCoverBox[],
  ): void {
    const { ground } = structure;
    const art = DECK_ART[deck.look];
    const frame: DeckFrame = {
      footprint: deck.footprint,
      open: openEdges(structure, deck),
      top: elevationOf(deck.layer, ground),
      low: deckSideLow(deck, walls, ground),
      base: elevationOf(deck.layer - 1, ground),
      line,
      palette,
    };
    const pieces =
      deck.layer > ground
        ? coverPieces(shapeOutline(deck.footprint), EVERYWHERE, liftedCovers(covers, frame.top))
        : [];
    if (pieces.some(({ tunnel, outline }) => tunnel !== undefined && outlineArea(outline) > 0)) {
      this.drawDeckOverTunnels(structure, deck, frame, pieces);
      return;
    }
    const switched = deck.switched;
    if (switched !== null && !switched.up) {
      // Gone down (#3068): nothing spans it but what is left of it.
      const face = this.structureAt({ kind: "deck", deckLayer: deck.layer });
      face.save();
      face.translateCanvas(0, -frame.top);
      if (switched.hinge !== null) {
        SWITCHED_DECK_ART.raised(face, frame, switched.hinge);
      } else if (deck.look === "bridge-plank" && switched.afterCrossings === null) {
        SWITCHED_DECK_ART.cut(face, frame);
      } else {
        SWITCHED_DECK_ART.fallen(face, frame);
      }
      face.restore();
      return;
    }
    const side = this.structureAt({ kind: "side-face", deckLayer: deck.layer });
    this.drawColumn(side, deck.footprint, frame.low, frame.top, palette.slab, true);
    art.side(side, frame);
    const face = this.deckTop(deck, frame.top);
    face.save();
    face.translateCanvas(0, -frame.top);
    this.deckTexture(deck, frame.top, shapeTriangles(deck.footprint), undefined);
    face.lineStyle(line, palette.wallStroke, 1);
    const outline = shapeOutline(deck.footprint);
    outline.forEach((from, k) => {
      const to = outline[(k + 1) % outline.length] ?? from;
      if (!sharedDeckEdge(structure, deck, from, to)) {
        face.lineBetween(from.x, from.y, to.x, to.y);
      }
    });
    face.lineStyle(line * DECK_LIP_WIDTH, DECK_LIP, 1);
    for (const { from, to } of southFacingEdges(deck.footprint)) {
      face.lineBetween(from.x, from.y, to.x, to.y);
    }
    art.top(face, frame);
    if (switched !== null && switched.afterCrossings !== null && switched.cracks > 0) {
      SWITCHED_DECK_ART.cracks(face, frame, switched.cracks, switched.afterCrossings);
    }
    face.restore();
  }

  /**
   * A deck over a tunnel (#3352), drawn as `drawDeck` draws it but in
   * pieces: what is over each tunnel, its top and the stretch of its side
   * faces in front of it, in graphics of its own that fade with that
   * tunnel's cover; the rest where the deck would draw whole. Every piece
   * is the whole deck's art clipped to its box, so they meet with no seam.
   */
  private drawDeckOverTunnels(
    structure: MapStructure,
    deck: MapStructure["decks"][number],
    frame: DeckFrame,
    pieces: readonly CoverPiece[],
  ): void {
    const art = DECK_ART[deck.look];
    const { palette, line } = frame;
    const switched = deck.switched;
    const down = switched !== null && !switched.up;
    const tops = new Map<number | undefined, Phaser.GameObjects.Graphics>();
    const topOf = (tunnel: number | undefined): Phaser.GameObjects.Graphics => {
      let top = tops.get(tunnel);
      if (top === undefined) {
        top =
          tunnel === undefined
            ? down
              ? this.structureAt({ kind: "deck", deckLayer: deck.layer })
              : this.deckTop(deck, frame.top)
            : this.deckTopOverTunnel(deck, frame.top, tunnel, down);
        tops.set(tunnel, top);
      }
      return top;
    };
    for (const piece of pieces) {
      const face = topOf(piece.tunnel);
      const painter = clippedPainter(face, piece.box);
      face.save();
      face.translateCanvas(0, -frame.top);
      if (switched !== null && !switched.up) {
        if (switched.hinge !== null) {
          SWITCHED_DECK_ART.raised(painter, frame, switched.hinge);
        } else if (deck.look === "bridge-plank" && switched.afterCrossings === null) {
          SWITCHED_DECK_ART.cut(painter, frame);
        } else {
          SWITCHED_DECK_ART.fallen(painter, frame);
        }
        face.restore();
        continue;
      }
      const area: RenderableShape = { kind: "polygon", points: piece.outline };
      if (outlineArea(piece.outline) > 0) {
        this.deckTexture(deck, frame.top, shapeTriangles(area), piece.tunnel);
      }
      painter.lineStyle(line, palette.wallStroke, 1);
      for (const [from, to] of piece.shore) {
        if (sharedDeckEdge(structure, deck, from, to)) {
          continue;
        }
        painter.lineBetween(from.x, from.y, to.x, to.y);
      }
      painter.lineStyle(line * DECK_LIP_WIDTH, DECK_LIP, 1);
      for (const { from, to } of southFacingEdges(deck.footprint)) {
        painter.lineBetween(from.x, from.y, to.x, to.y);
      }
      art.top(painter, frame);
      if (switched !== null && switched.afterCrossings !== null && switched.cracks > 0) {
        SWITCHED_DECK_ART.cracks(painter, frame, switched.cracks, switched.afterCrossings);
      }
      face.restore();
    }
    if (down) {
      return;
    }
    for (const { tunnel, box } of sideStretches(deck.footprint, pieces)) {
      const side =
        tunnel === undefined
          ? this.structureAt({ kind: "side-face", deckLayer: deck.layer })
          : this.overTunnel(tunnel, { kind: "side-face", deckLayer: deck.layer });
      const painter = clippedPainter(side, box);
      painter.fillStyle(palette.slab, 1);
      for (const [a, b, c, d] of sweptEdges(deck.footprint, frame.low, frame.top)) {
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          painter.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
          painter.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        }
      }
      art.side(painter, frame);
    }
  }

  /**
   * The graphics the top of `deck` over `tunnel` draws in (#3352): faded
   * with the tunnel's cover, and as an overhang too for a top walked under.
   */
  private deckTopOverTunnel(
    deck: MapStructure["decks"][number],
    top: number,
    tunnel: number,
    down: boolean,
  ): Phaser.GameObjects.Graphics {
    const item: RenderItem = { kind: "deck", deckLayer: deck.layer };
    if (down || !FADING_TOP_LOOKS.has(deck.look)) {
      return this.overTunnel(tunnel, item);
    }
    const graphics = this.add.graphics().setDepth(renderOrder(item));
    this.coversDrawn.push({
      cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
      graphics,
      tunnel,
      overhang: 1,
    });
    return graphics;
  }

  /** New graphics at `item`'s place in the draw order, faded with `tunnel`'s cover (#3352). */
  private overTunnel(tunnel: number, item: RenderItem): Phaser.GameObjects.Graphics {
    const graphics = this.add.graphics().setDepth(renderOrder(item));
    const over = this.decksOverTunnels.get(tunnel) ?? [];
    over.push(graphics);
    this.decksOverTunnels.set(tunnel, over);
    return graphics;
  }

  /** Graphics of its own for a wall over `tunnel`, at its layer's wall depth (#4544). */
  private wallOverTunnel(tunnel: number, layer: number): Phaser.GameObjects.Graphics {
    const graphics = this.add.graphics().setDepth(renderOrder({ kind: "wall", layer }));
    this.wallsOverTunnels.set(tunnel, [...(this.wallsOverTunnels.get(tunnel) ?? []), graphics]);
    return graphics;
  }

  /**
   * The graphics `deck`'s top draws in: its layer's, or its own for a top
   * walked under, faded as an overhang is while a body is under it (#3312).
   */
  private deckTop(deck: MapStructure["decks"][number], top: number): Phaser.GameObjects.Graphics {
    const item: RenderItem = { kind: "deck", deckLayer: deck.layer };
    if (!FADING_TOP_LOOKS.has(deck.look)) {
      return this.structureAt(item);
    }
    const graphics = this.add.graphics().setDepth(renderOrder(item));
    this.coversDrawn.push({
      cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
      graphics,
      tunnel: undefined,
      overhang: 1,
    });
    return graphics;
  }

  /**
   * A drop-off (#3069) as a broken lip on its deck's edge: the crumbled
   * stretch you can step off, where the rest of the edge is whole.
   */
  private drawDropOff(
    dropOff: MapStructure["dropOffs"][number],
    ground: number,
    line: number,
  ): void {
    const face = this.structureAt({ kind: "deck", deckLayer: dropOff.layer });
    const lip = brokenLip(dropOff.from, dropOff.to, dropOff.deck);
    face.save();
    face.translateCanvas(0, -elevationOf(dropOff.layer, ground));
    face.lineStyle(line * DECK_LIP_WIDTH, DROP_OFF_CRACK, 1);
    face.strokePoints(lip.map((point) => new Phaser.Math.Vector2(point.x, point.y)));
    face.lineStyle(line, DECK_LIP, 1);
    face.strokePoints(lip.map((point) => new Phaser.Math.Vector2(point.x, point.y)));
    face.restore();
  }

  /**
   * Each pit sunk a step (#2973): its floor, its far wall with the mouths
   * of the tunnels leaving it, under whoever is in it. The ground in front
   * of it and over each tunnel then draws as a deck of the ground's layer,
   * so it covers them, each tunnel's seam over its paving (#3236).
   */
  private drawPits(structure: MapStructure, line: number, palette: ArenaPalette): void {
    for (const [at, { ground, seam }] of this.tunnelCovers) {
      if (at >= structure.tunnels.length) {
        ground.destroy();
        seam.destroy();
        this.tunnelCovers.delete(at);
      }
    }
    if (structure.pits.length === 0 && structure.tunnels.length === 0) {
      return;
    }
    const pit = this.structureAt({ kind: "pit" });
    // Over the ramp down into the pit, which runs into its tunnel (#4814).
    const mouths = this.structureAt({ kind: "pit-mouth" });
    const rim = this.structureAt({ kind: "pit-rim", deckLayer: structure.ground });
    // Under its cover, seen only while that is cut away (#3234); a pit draws over it.
    // A tunnel's floor is the ground's: its roof, and the light under it, make it dark (#3329).
    const tunnelGround = palette.floor ?? ARENA_BACKGROUND;
    pit.fillStyle(tunnelGround, 1);
    for (const tunnel of structure.tunnels) {
      this.fillFan(pit, tunnelFloor(structure, tunnel));
    }
    const floor = pitFloor(palette);
    for (const each of structure.pits) {
      const drawing = pitDrawing(structure, each);
      // A polygon pit's rim has coves: its floor and wall are not convex (#4703).
      const fill = (points: readonly Vec2[]): void => {
        if (each.footprint.kind === "polygon") {
          pit.fillPoints(
            points.map(({ x, y }) => new Phaser.Math.Vector2(x, y)),
            true,
          );
        } else {
          this.fillFan(pit, points);
        }
      };
      pit.fillStyle(pitWall(palette), 1);
      fill(drawing.farWall);
      pit.fillStyle(floor, 1);
      fill(drawing.floor);
      for (const mouth of drawing.mouths) {
        this.drawMouth(mouths, mouth);
      }
      // Where a tunnel runs on north, its floor shows, lit by its layer (#3329).
      pit.fillStyle(tunnelGround, 1);
      for (const passage of drawing.passages) {
        this.fillFan(pit, passage);
      }
      // Its near lip is env2's ground (#5094); its rim carries the lip (#5137):
      // the ground lit where the light falls on it, the dark edge on top.
      rim.fillStyle(pitLip(palette), 1);
      for (const band of pitLipBands(pitRim(structure, each), line * 3)) {
        rim.fillPoints(
          band.map(({ x, y }) => new Phaser.Math.Vector2(x, y)),
          true,
        );
      }
      rim.lineStyle(line, palette.wallStroke, 1);
      this.strokeShape(rim, each.footprint);
    }
    for (const [at, tunnel] of structure.tunnels.entries()) {
      let drawn = this.tunnelCovers.get(at);
      if (drawn === undefined) {
        const deckLayer = structure.ground;
        drawn = {
          ground: this.add.graphics().setDepth(renderOrder({ kind: "tunnel-cover", deckLayer })),
          seam: this.add
            .graphics()
            .setDepth(renderOrder({ kind: "tunnel-seam", deckLayer }))
            .setAlpha(0)
            .setVisible(false),
        };
        this.tunnelCovers.set(at, drawn);
      }
      drawn.ground.clear();
      drawn.seam.clear();
      // Its ground is env2's (#5094): this cover stays, unfilled, for the cut-away's alpha.
      this.drawTunnelSeam(drawn.seam, structure, tunnel, line, palette);
    }
  }

  /**
   * A tunnel's mouth in a pit (#4814): a soft shadow on the floor in front
   * of it, then `TUNNEL_MOUTH_STEPS` of black over the ramp, darkening from
   * that floor to the wall, each a band of `mouthBands`, and its jambs
   * darker still.
   */
  private drawMouth(g: Phaser.GameObjects.Graphics, mouth: PitMouth): void {
    const shadow = mouthShadow(mouth);
    const [far, near] = mouth.wall === "east" ? [0, MOUTH_SHADOW_ALPHA] : [MOUTH_SHADOW_ALPHA, 0];
    g.fillGradientStyle(0, 0, 0, 0, far, near, far, near).fillRect(
      shadow.left,
      shadow.top,
      shadow.right - shadow.left,
      shadow.bottom - shadow.top,
    );
    for (const [at, band] of mouthBands(mouth).entries()) {
      g.fillStyle(0x000000, TUNNEL_MOUTH_STEPS[at] ?? 1).fillRect(
        band.left,
        band.top,
        band.right - band.left,
        band.bottom - band.top,
      );
    }
    g.fillStyle(0x000000, MOUTH_JAMB_ALPHA);
    for (const jamb of mouth.jambs) {
      g.fillRect(jamb.left, jamb.top, jamb.right - jamb.left, jamb.bottom - jamb.top);
    }
  }

  /**
   * The outline a covered tunnel shows while Alt is held (#3236, #4402):
   * one line where a body in it is drawn, and grating slots along its
   * middle, in the biome's rock, so from above it reads as a passage
   * running under. Each hole its shafts go down by (#3329) is left open.
   */
  private drawTunnelSeam(
    g: Phaser.GameObjects.Graphics,
    structure: MapStructure,
    tunnel: MapStructure["tunnels"][number],
    line: number,
    palette: ArenaPalette,
  ): void {
    const seam = tunnelOutline(structure, tunnel);
    g.lineStyle(line * TUNNEL_OUTLINE_WIDTH, palette.wallLit, 1);
    for (const { from, to } of seam.edges) {
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
    for (const slot of seam.slots) {
      g.fillStyle(tunnelMouth(palette), 1);
      this.fillFan(g, slot);
      g.lineStyle(line * WALL_LIT_WIDTH, palette.wallFace, 1);
      const [nw, ne, se, sw] = slot;
      if (nw === undefined || ne === undefined || se === undefined || sw === undefined) {
        continue;
      }
      // Bars across the slot's long side, its south edge lit.
      const lengthwise = ne.x - nw.x < sw.y - nw.y;
      for (let bar = 1; bar <= GRATING_BARS; bar += 1) {
        const at = bar / (GRATING_BARS + 1);
        if (lengthwise) {
          const y = nw.y + (sw.y - nw.y) * at;
          g.lineBetween(nw.x, y, ne.x, y);
        } else {
          const x = nw.x + (ne.x - nw.x) * at;
          g.lineBetween(x, nw.y, x, sw.y);
        }
      }
      g.lineStyle(line, palette.wallLit, 1);
      g.lineBetween(sw.x, sw.y, se.x, se.y);
    }
  }

  /**
   * `shape` stacked from lift `low` up to `high`: a side face, or a pillar.
   * A `capped` column has `shape` drawn opaque at `high` after it, a deck
   * or a wall's top: its own top is all under that, so it is only its
   * south sides, swept the whole way up (#3162). Of an uncapped one's top,
   * what `hidden` covers is left out.
   */
  private drawColumn(
    g: Phaser.GameObjects.Graphics,
    shape: RenderableShape,
    low: number,
    high: number,
    colour: number,
    capped = false,
    hidden: readonly (readonly Vec2[])[] = [],
  ): void {
    if (high <= low) {
      return;
    }
    // Up to the last of the outlines it once stacked, so nothing it shows moves.
    const top = low + (Math.ceil((high - low) / SIDE_FACE_SLICE) - 1) * SIDE_FACE_SLICE;
    g.fillStyle(colour, 1);
    if (!capped) {
      g.save();
      g.translateCanvas(0, -top);
      this.fillShapeShown(
        g,
        shape,
        hidden.map((outline) => outline.map(({ x, y }) => ({ x, y: y + top }))),
      );
      g.restore();
    }
    // A parallelogram each: two triangles, never a path Phaser earcuts every frame.
    // A top cut round what is hidden meets its sides edge to part of an
    // edge, which leaves pixels between them: the sides reach into it.
    const reach = capped ? high : hidden.length > 0 ? top + 1 : top;
    for (const [a, b, c, d] of sweptEdges(shape, low, reach)) {
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
        g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
      }
    }
  }

  private drawFlatWall(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    line: number,
    palette: ArenaPalette,
  ): void {
    g.fillStyle(palette.wallTop, 1);
    g.lineStyle(line, palette.wallStroke, 1);
    this.fillShape(g, wall);
    this.strokeShape(g, wall);
  }

  /** A wall with height: its front face, its top, and a lit edge along the top's front. */
  private drawWallBox(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    base: number,
    line: number,
    palette: ArenaPalette,
  ): void {
    const top = base + WALL_HEIGHT;
    this.drawColumn(g, wall, base, top, palette.wallFace, true);
    g.save();
    g.translateCanvas(0, -top);
    this.drawFlatWall(g, wall, line, palette);
    g.lineStyle(line * WALL_LIT_WIDTH, palette.wallLit, 1);
    for (const { from, to } of southFacingEdges(wall)) {
      g.lineBetween(from.x, from.y, to.x, to.y);
    }
    g.restore();
  }

  /**
   * A wall box split by the tunnel covers it draws over (#3418): the art of
   * `drawWallBox`, lifts taken off, drawn once through each piece's box,
   * its part over a tunnel into graphics faded with that tunnel's cover.
   * A cut meets the next piece's exactly, so the wall shows no seam.
   */
  private drawWallBoxOverTunnels(
    g: Phaser.GameObjects.Graphics,
    wall: RenderableWall,
    base: number,
    line: number,
    palette: ArenaPalette,
    pieces: readonly WallPiece[],
  ): void {
    const top = base + WALL_HEIGHT;
    const triangles = shapeTriangles(wall);
    for (const { tunnel, box } of pieces) {
      const painter = clippedPainter(
        tunnel === undefined ? g : this.wallOverTunnel(tunnel, wall.layer),
        box,
      );
      painter.fillStyle(palette.wallFace, 1);
      for (const [a, b, c, d] of sweptEdges(wall, base, top)) {
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          painter.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
          painter.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        }
      }
      painter.fillStyle(palette.wallTop, 1);
      for (const [a, b, c] of triangles) {
        if (a !== undefined && b !== undefined && c !== undefined) {
          painter.fillTriangle(a.x, a.y - top, b.x, b.y - top, c.x, c.y - top);
        }
      }
      painter.lineStyle(line, palette.wallStroke, 1);
      const outline = shapeOutline(wall);
      outline.forEach((from, at) => {
        const to = outline[(at + 1) % outline.length] ?? from;
        painter.lineBetween(from.x, from.y - top, to.x, to.y - top);
      });
      painter.lineStyle(line * WALL_LIT_WIDTH, palette.wallLit, 1);
      for (const { from, to } of southFacingEdges(wall)) {
        painter.lineBetween(from.x, from.y - top, to.x, to.y - top);
      }
    }
  }

  /**
   * The biome's baked stone on the walls (#3808, #4310): per layer, its
   * faces as they show into the stencil, one tiled sprite of the face tile
   * through it, shaded darker to their foot and by each wall's light; then
   * its tops, one sprite of the top tile, each wall's light multiplied
   * over, and the top's stroke and lit edge drawn again over the texture.
   * A wall's pieces over a tunnel are a group of their own, faded with its
   * cover.
   */
  private drawWallTextures(
    layers: ReadonlyMap<number, readonly TexturedWall[]>,
    line: number,
    lighting: MapLighting | undefined,
  ): void {
    this.dropWallTextures();
    const { face, top } = this.surface();
    for (const [layer, walls] of layers) {
      // A piece over a tunnel draws after the whole layer, in graphics of its own.
      const ordered = [
        ...walls.filter(({ drawn }) => drawn.group === undefined),
        ...walls.filter(({ drawn }) => drawn.group !== undefined),
      ];
      const depth = renderOrder({ kind: "wall-texture", layer });
      const stone = ordered.filter(({ drawn }) => drawn.textured);
      for (const group of new Set(stone.map(({ drawn }) => drawn.group))) {
        const mine = stone.filter(({ drawn }) => drawn.group === group);
        const box = boxOfPoints(...mine.flatMap(({ drawn }) => [...drawn.faces, ...drawn.top]));
        if (box === undefined) {
          continue;
        }
        const [x, y] = [Math.floor(box.left) - 1, Math.floor(box.top) - 1];
        const [w, h] = [Math.ceil(box.right) + 1 - x, Math.ceil(box.bottom) + 1 - y];
        const region = (value: number, fill: (g: Phaser.GameObjects.Graphics) => void): void => {
          this.stencilRegion(depth, value, fill);
        };
        const sprites: Phaser.GameObjects.TileSprite[] = [];
        const faded: Phaser.GameObjects.Graphics[] = [];
        const textured = (part: "faces" | "top", tile: SurfaceTile): void => {
          region(1, (g) => g.fillRect(x, y, w, h));
          for (const step of stencilSteps(
            ordered.map(({ drawn }) => drawn),
            group,
            part,
          )) {
            region(step.open ? 0 : 1, (g) => {
              for (const polygon of step.polygons) {
                fillConvex(g, polygon);
              }
            });
          }
          sprites.push(this.tiledSprite({ x, y, w, h }, tile, depth));
        };
        textured("faces", face);
        const shade = this.add.graphics().setDepth(depth).setBlendMode(Phaser.BlendModes.MULTIPLY);
        for (const { drawn, shades, wall } of mine) {
          const light = lighting === undefined ? 0xffffff : structureTint(lighting, wall, layer);
          drawn.faces.forEach((polygon, at) => {
            const lit = (shades[at] ?? []).map((share) => multiplyColour(light, greyOf(share)));
            shadeFan(shade, polygon, lit);
          });
        }
        faded.push(shade);
        textured("top", top);
        if (lighting !== undefined) {
          const light = this.add
            .graphics()
            .setDepth(depth)
            .setBlendMode(Phaser.BlendModes.MULTIPLY);
          for (const { drawn, wall } of mine) {
            light.fillStyle(structureTint(lighting, wall, layer), 1);
            for (const polygon of drawn.top) {
              fillConvex(light, polygon);
            }
          }
          faded.push(light);
        }
        const edges = this.add.graphics().setDepth(depth);
        for (const { wall, top: lift, lit } of mine) {
          edges.save();
          edges.translateCanvas(0, -lift);
          edges.lineStyle(line, lit.wallStroke, 1);
          this.strokeShape(edges, wall);
          edges.lineStyle(line * WALL_LIT_WIDTH, lit.wallLit, 1);
          for (const { from, to } of southFacingEdges(wall)) {
            edges.lineBetween(from.x, from.y, to.x, to.y);
          }
          edges.restore();
        }
        faded.push(edges);
        region(0, (g) => g.fillRect(x, y, w, h));
        if (group === undefined) {
          this.wallTextures.push(...sprites, ...faded);
        } else {
          this.wallsOverTunnels.set(group, [...(this.wallsOverTunnels.get(group) ?? []), ...faded]);
          this.wallTexturesOverTunnels.set(group, [
            ...(this.wallTexturesOverTunnels.get(group) ?? []),
            ...sprites,
          ]);
        }
      }
    }
  }

  /**
   * A stencil step at `depth`: what `fill` covers set to `value`, 0 to let
   * the sprites after it show there, 1 to shut them out. Dropped with the
   * walls' textures.
   */
  private stencilRegion(
    depth: number,
    value: number,
    fill: (g: Phaser.GameObjects.Graphics) => void,
  ): void {
    const g = this.make.graphics({}, false);
    g.fillStyle(0xffffff, 1);
    fill(g);
    this.wallTextures.push(
      this.add
        .stencil(0, 0, [g], { stencilLayerMode: "clearRegion", stencilClearValue: value })
        .setDepth(depth),
    );
  }

  /**
   * `tile` over the box at (x, y) at `depth`, in world units and laid from
   * the world's origin, so the stones of two walls or decks meet (#4310).
   * A box drawn `lift` above where it stands is laid from where it stands,
   * so a top over the same stone a layer down does not read as glass (#4680).
   */
  private tiledSprite(
    box: { readonly x: number; readonly y: number; readonly w: number; readonly h: number },
    tile: SurfaceTile,
    depth: number,
    lift = 0,
  ): Phaser.GameObjects.TileSprite {
    const k = tile.scale / TILE;
    return this.add
      .tileSprite(box.x, box.y, box.w, box.h, tile.key)
      .setOrigin(0, 0)
      .setTileScale(k, k)
      .setTilePosition(box.x / k, (box.y + lift) / k)
      .setDepth(depth);
  }

  /**
   * The baked top of `deck` where `triangles` cover it: the deck stone
   * (#4310), or its look's boards, logs, tiles, earth or snow (#4713). A
   * tiled sprite through a stencil of them, under the deck's outline and
   * art. It fades with `tunnel`'s cover, and as an overhang for a top
   * walked under, as its art does.
   */
  private deckTexture(
    deck: MapStructure["decks"][number],
    top: number,
    triangles: readonly (readonly Vec2[])[],
    tunnel: number | undefined,
  ): void {
    const lifted = triangles.map((corners) => corners.map(({ x, y }) => ({ x, y: y - top })));
    const box = boxOfPoints(...lifted);
    if (box === undefined) {
      return;
    }
    const depth = renderOrder({ kind: "deck-texture", deckLayer: deck.layer });
    const [x, y] = [Math.floor(box.left) - 1, Math.floor(box.top) - 1];
    const [w, h] = [Math.ceil(box.right) + 1 - x, Math.ceil(box.bottom) + 1 - y];
    this.stencilRegion(depth, 1, (g) => g.fillRect(x, y, w, h));
    this.stencilRegion(depth, 0, (g) => {
      for (const corners of lifted) {
        fillConvex(g, corners);
      }
    });
    const sprite = this.tiledSprite(
      { x, y, w, h },
      this.surface().decks[deckTile(deck.look, deck.footprint)],
      depth,
      top,
    );
    this.stencilRegion(depth, 0, (g) => g.fillRect(x, y, w, h));
    if (FADING_TOP_LOOKS.has(deck.look)) {
      this.coversDrawn.push({
        cover: { layer: deck.layer, outline: shapeOutline(deck.footprint), top },
        graphics: sprite,
        tunnel,
        overhang: 1,
      });
    } else if (tunnel !== undefined) {
      this.deckTexturesOverTunnels.set(tunnel, [
        ...(this.deckTexturesOverTunnels.get(tunnel) ?? []),
        sprite,
      ]);
    } else {
      this.wallTextures.push(sprite);
    }
  }

  /** Drops the walls' and decks' textures drawn last, if any. */
  private dropWallTextures(): void {
    for (const object of this.wallTextures) {
      object.destroy();
    }
    this.wallTextures = [];
  }

  private fillShape(g: Phaser.GameObjects.Graphics, wall: RenderableShape): void {
    if (wall.kind === "rect") {
      g.fillRect(wall.x, wall.y, wall.width, wall.height);
      return;
    }
    for (const [a, b, c] of shapeTriangles(wall)) {
      if (a !== undefined && b !== undefined && c !== undefined) {
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
      }
    }
  }

  /**
   * `shape` filled but where `hidden`, in the same coordinates (#3162):
   * what decks drawn after it cover anyway, so the floor or a cliff under
   * a terrace does not cost a frame twice.
   */
  private fillShapeShown(
    g: Phaser.GameObjects.Graphics,
    shape: RenderableShape,
    hidden: readonly (readonly Vec2[])[],
  ): void {
    if (hidden.length === 0) {
      this.fillShape(g, shape);
      return;
    }
    const { boxes, pieces } = shownFill(
      shapeOutline(shape),
      shapeTriangles(shape),
      hidden,
      SHOWN_FILL_CELL,
      SHOWN_FILL_MARGIN,
    );
    for (const { x, y, width, height } of boxes) {
      g.fillRect(x, y, width, height);
    }
    for (const piece of pieces) {
      this.fillFan(g, piece);
    }
  }

  private strokeShape(g: Phaser.GameObjects.Graphics, wall: RenderableShape): void {
    if (wall.kind === "rect") {
      g.strokeRect(wall.x, wall.y, wall.width, wall.height);
      return;
    }
    const points = wall.points.map((p) => new Phaser.Math.Vector2(p.x, p.y));
    g.strokePoints(points, true);
  }

  /**
   * The floor's edge, under the water and the ward circles on it (#2984),
   * over the floor `drawGrain` lays in its material (#4309): the arena's
   * rectangle edged in `wall-stroke`, or on a map with a ground outline
   * (#3066) that outline traced. It is on `floorLines`, over the floor's
   * grain (#3484).
   */
  private drawFloor(line: number): void {
    const lines = this.floorLines;
    if (lines === undefined) {
      return;
    }
    lines.clear();
    const { bounds } = this.snapshot.structure;
    if (bounds.kind === "rect") {
      const { width, height } = this.arena;
      lines.lineStyle(line, WALL_STROKE, 1);
      lines.strokeRect(0, 0, width, height);
    } else {
      paintOutsideEdge(
        {
          lineStyle: (width, colour, alpha) => lines.lineStyle(width, colour, alpha),
          strokeOutline: (points) => {
            this.strokeShape(lines, { kind: "polygon", points });
          },
          strokeLine: (points) => {
            lines.strokePoints(
              points.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
              false,
            );
          },
          fillStyle: (colour, alpha) => lines.fillStyle(colour, alpha),
          fillPolygon: (points) => {
            lines.fillPoints(
              points.map((p) => new Phaser.Math.Vector2(p.x, p.y)),
              true,
            );
          },
        },
        bounds.outside,
        bounds.outline,
        bounds.rim,
      );
    }
  }

  /**
   * The land outside the ground's outline (#3066), under the floor: tiled
   * sprites over the rectangle where the floor leaves it showing (#3162),
   * lit there by the light map, and four round it, which no light map
   * covers, so tinted by the map's ambient and sun instead. Built once
   * per outline.
   */
  private drawOutside(bounds: MapBounds, lighting: MapLighting | undefined): void {
    if (this.outside?.bounds !== bounds) {
      this.dropOutside();
      if (bounds.kind === "outline") {
        this.outside = this.buildOutside(bounds);
      }
    }
    const tint = lighting === undefined ? 0xffffff : baseTint(lighting, false);
    for (const band of this.outside?.frame ?? []) {
      band.setTint(tint);
    }
  }

  /** The map's baked ground (#4309); drawing before `loadGround` baked it is a bug. */
  private surface(): GroundTextures {
    if (this.ground === undefined) {
      throw new Error("ground: drawn before loadGround baked it");
    }
    return this.ground;
  }

  private buildOutside(bounds: OutlineBounds): OutsideLand {
    const key = `outside-${bounds.outside}`;
    if (!this.textures.exists(key)) {
      const painter = this.make.graphics({}, false);
      paintOutsideTile(outsidePainter(painter), bounds.outside);
      painter.generateTexture(key, OUTSIDE_TILE, OUTSIDE_TILE);
      painter.destroy();
    }
    // Each tiled from the world's origin, so the four bands and the
    // rectangle meet without a seam.
    const tiled = (x: number, y: number, w: number, h: number): Phaser.GameObjects.TileSprite =>
      this.add
        .tileSprite(x, y, w, h, key)
        .setOrigin(0, 0)
        .setTilePosition(x, y)
        .setDepth(OUTSIDE_DEPTH);
    const { width, height } = this.arena;
    return {
      bounds,
      inside: outsideCover(bounds.outline, width, height).map((box) =>
        tiled(box.x, box.y, box.width, box.height),
      ),
      frame: outsideFrame(width, height).map((band) =>
        tiled(band.x, band.y, band.width, band.height),
      ),
    };
  }

  /** Drops the land outside the outline drawn last, if any. */
  private dropOutside(): void {
    if (this.outside === undefined) {
      return;
    }
    for (const band of [...this.outside.inside, ...this.outside.frame]) {
      band.destroy();
    }
    this.outside = undefined;
  }

  /**
   * The water's ripples (#2984), at render time; still under reduced
   * motion. Over them, the wakes and splashes of the bodies in it (#4061).
   * Only a piece near `view` is drawn (#5267).
   */
  private drawRipples(dt: number, view: Box): void {
    for (const { graphics } of this.rippleGraphics.values()) {
      graphics.clear();
    }
    for (const { ripples } of this.waterOverTunnels.values()) {
      ripples.clear();
    }
    const line = 1 / (this.view?.zoom ?? 1);
    const { ground } = this.snapshot.structure;
    for (const { shape, pieces } of this.waterShapes) {
      const lift = elevationOf(shape.layer, ground);
      // What is on screen, in the water's own unlifted coordinates.
      const seen = grownBy(viewOf(view, NO_OFFSET, lift), WATER_CULL_MARGIN);
      for (const piece of pieces) {
        if (!overlaps(piece.box, seen)) {
          continue;
        }
        const { graphics, painter } =
          piece.tunnel === undefined
            ? this.ripplesAt(shape.layer)
            : this.tunnelRipplesAt(piece.tunnel);
        graphics.save();
        graphics.translateCanvas(0, -lift);
        WATER_ART[waterArtKey(shape.depth)].ripples(
          painter,
          { ...shape, outline: piece.outline, ripples: piece.ripples },
          line,
          this.now,
          this.reducedMotion,
          seen,
        );
        graphics.restore();
      }
    }
    // Unlifted: a body in water stands on the water's own layer, drawn as it is.
    this.waterFx.step(this.snapshot.actors, this.waterAt, dt, this.reducedMotion);
    const { ripple } = WATER_LOOK.shallow;
    for (const [layer, { graphics }] of this.rippleGraphics) {
      const lift = elevationOf(layer, ground);
      graphics.save();
      graphics.translateCanvas(0, -lift);
      paintWaterFx(graphics, this.waterFx, layer, line, ripple, viewOf(view, NO_OFFSET, lift));
      graphics.restore();
    }
    for (const { graphics } of this.rippleGraphics.values()) {
      cullToView(graphics, view);
    }
    for (const { ripples } of this.waterOverTunnels.values()) {
      cullToView(ripples, view);
    }
  }

  /** The depth of the water at `at` on `layer` (#4061), or `undefined` on dry ground. */
  private readonly waterAt: WaterAt = (at, layer) => {
    for (const { shape } of this.waterShapes) {
      if (shape.layer === layer && pointInPolygon(at, shape.outline)) {
        return shape.depth;
      }
    }
    return undefined;
  };

  /**
   * Every standing body's ground aura and every footstep trail (ADR-0056
   * §4, #3578), each on its own layer under the wards, zones and bodies
   * there: a body under a deck has its aura covered with it.
   */
  private drawGroundCosmetics(dt: number, view: Box): void {
    for (const { graphics } of this.cosmeticGraphics.values()) {
      graphics.clear();
    }
    this.footsteps.step(this.drawnActors, dt, this.reducedMotion);
    for (const mote of this.footsteps.motes()) {
      paintMotes(this.cosmeticPainterOf(mote.layer), [mote]);
    }
    for (const actor of this.drawnActors) {
      this.drawReactionStyle(actor);
      const look = auraOf(actor);
      if (look !== undefined) {
        const { x, y } = actor.position;
        const painter = this.cosmeticPainterOf(actor.layer);
        paintAura(
          painter,
          x,
          y,
          actor.radius,
          look,
          this.now,
          cuePhase(actor.id),
          this.reducedMotion,
        );
      }
    }
    for (const { graphics } of this.cosmeticGraphics.values()) {
      cullToView(graphics, view);
    }
  }

  /** `actor`'s spawn-in style while it comes back, or its death dissolve while it falls (#3580). */
  private drawReactionStyle(actor: RenderableActor): void {
    const style = actor.dead ? dissolveStyleOf(actor) : spawnStyleOf(actor);
    if (style === undefined) {
      return;
    }
    const reaction = (actor.dead ? this.bodyDeaths : this.bodyRespawns).find(
      (each) => each.id === actor.id,
    );
    if (reaction === undefined) {
      return;
    }
    const { x, y } = actor.position;
    paintStyle(
      this.cosmeticPainterOf(actor.layer),
      style,
      x,
      y,
      actor.radius,
      reaction.ageSeconds,
      cuePhase(actor.id),
      this.reducedMotion,
    );
  }

  /** What paints `layer`'s ground cosmetics, made the first time one is drawn there. */
  private cosmeticPainterOf(layer: number): Painter {
    let drawn = this.cosmeticGraphics.get(layer);
    if (drawn === undefined) {
      const graphics = this.add
        .graphics()
        .setDepth(renderOrder({ kind: "cosmetic-ground", layer }));
      drawn = { graphics, painter: phaserPainter(graphics) };
      this.cosmeticGraphics.set(layer, drawn);
    }
    return drawn.painter;
  }

  /** The map's effect zones, lit or unlit: they are on the ground, as its water is. */
  private drawZones(view: Box): void {
    for (const graphics of this.zoneGraphicsAll()) {
      graphics.clear();
    }
    const line = 1 / (this.view?.zoom ?? 1);
    const { zones, ground } = this.snapshot.structure;
    const grounds = this.zoneGroundsOf(this.snapshot.structure);
    const { pieces: split, boxes } = this.zoneSplitOf(this.snapshot.structure);
    for (const [index, zone] of zones.entries()) {
      let g = this.zoneGraphics.get(zone.layer);
      if (g === undefined) {
        g = this.add
          .graphics()
          .setDepth(renderOrder({ kind: "zone", layer: zone.layer, part: "marks" }));
        this.zoneGraphics.set(zone.layer, g);
      }
      const look = ZONE_LOOK[zone.kind];
      const { clock } = this.snapshot;
      const moved = zoneOffsetAt(zone.path, clock);
      const lift = elevationOf(zone.layer, ground);
      const painted = grounds[index];
      if (painted !== undefined) {
        const { left, top } = painted.material.bounds;
        const alpha =
          painted.art === undefined
            ? 1
            : zoneGroundAlpha(painted.art, look, this.now, this.reducedMotion);
        for (const { tunnel, image, caustics } of painted.pieces) {
          const shown = alpha * this.cutAwayOf(tunnel);
          image.setPosition(left + moved.x, top + moved.y - lift).setAlpha(shown);
          if (caustics !== undefined) {
            caustics.shader.setPosition(caustics.at.x + moved.x, caustics.at.y + moved.y - lift);
            caustics.uniforms.time = this.reducedMotion ? 0 : this.now;
            caustics.uniforms.alpha = shown;
          }
        }
      }
      // Its marks are built only near the view (#5267), tested where it is
      // this frame: Phaser culls the images above itself.
      const box = boxes[index];
      if (box === undefined || !drawnInView(box, moved, lift, view, ZONE_CULL_MARGIN)) {
        continue;
      }
      // What of it is over a tunnel draws apart, to fade with its cover (#5068).
      const pieces = (split[index] ?? []).map(({ tunnel, box, outline }) => ({
        box,
        outline,
        graphics: tunnel === undefined ? g : this.zoneOverTunnel(tunnel, zone.layer),
      }));
      const drawnBy = [...new Set([g, ...pieces.map(({ graphics }) => graphics)])];
      for (const graphics of drawnBy) {
        graphics.save();
        graphics.translateCanvas(moved.x, moved.y - lift);
      }
      if (painted === undefined) {
        // Until its material is baked, or for good if the bake failed, a
        // zone stands in as its flat fill: never unseen lava (#4311).
        const fill = zoneFillAlpha(look, this.now, this.reducedMotion);
        if (pieces.length <= 1) {
          g.fillStyle(look.fill, fill);
          this.fillShape(g, zone.area);
        }
        for (const { outline, graphics } of pieces.length <= 1 ? [] : pieces) {
          if (outline.length >= 3) {
            graphics.fillStyle(look.fill, fill);
            this.fillShape(graphics, { kind: "polygon", points: outline });
          }
        }
      } else if (painted.art !== undefined) {
        const painter =
          pieces.length <= 1 ? this.zoneMotionPainter(g) : this.splitMotionPainter(pieces);
        paintZoneMotion(
          painter,
          painted.art,
          line,
          this.now,
          this.reducedMotion,
          grownBy(viewOf(view, moved, lift), ZONE_CULL_MARGIN),
        );
      }
      // A timed or moving hazard (#3029) is drawn by its phase on the match
      // clock, where its path has taken it: the host strikes by the same.
      // Its mark (#3053) stands under its ring, which tells its true reach.
      const hazard = hazardKindOf(zone);
      const phase = zonePhaseAt(zone, clock);
      if (hazard !== undefined) {
        HAZARD_ART[hazard](g, {
          area: zone.area,
          phase,
          // Still motion holds each phase at its end: shown by state, not by motion.
          progress: this.reducedMotion ? 1 : phaseProgressAt(zone.schedule, clock),
          now: this.reducedMotion ? 0 : this.now,
          line,
          ...pathMotionAt(zone.path, clock),
        });
      }
      // A zone ends in its material, with no line (Q224, #4311): only a
      // strike telegraphing or striking is ringed, as that ring is gameplay.
      const drawn: RenderableShape =
        painted === undefined ? zone.area : { kind: "polygon", points: painted.material.outline };
      if (zoneRinged(zone.kind, phase)) {
        // A boulder's edge stays faint: the rock is what is seen coming.
        g.lineStyle(
          ZONE_EDGE_WIDTH * strikeEdgeScale(phase) * line,
          look.edge,
          hazard === "boulder" ? 0.4 : 1,
        );
        this.strokeShape(g, drawn);
      }
      if (zone.kind === "draining-spire") {
        this.drawSpire(g, drawn, line);
      }
      for (const graphics of drawnBy) {
        graphics.restore();
      }
    }
  }

  /** Every graphics the zones draw their marks in (#5068): each layer's, and those over the tunnels. */
  private zoneGraphicsAll(): Phaser.GameObjects.Graphics[] {
    return [
      ...this.zoneGraphics.values(),
      ...[...this.zonesOverTunnels.values()].flatMap((byLayer) => [...byLayer.values()]),
    ];
  }

  /** The marks of the zones on `layer` over tunnel `at` (#5068), made the first time. */
  private zoneOverTunnel(at: number, layer: number): Phaser.GameObjects.Graphics {
    let byLayer = this.zonesOverTunnels.get(at);
    if (byLayer === undefined) {
      byLayer = new Map();
      this.zonesOverTunnels.set(at, byLayer);
    }
    let g = byLayer.get(layer);
    if (g === undefined) {
      g = this.add.graphics().setDepth(renderOrder({ kind: "zone", layer, part: "marks" }));
      byLayer.set(layer, g);
    }
    return g;
  }

  /** How far tunnel `at`'s cover is cut away (#3272): its alpha, 1 when none or none is given. */
  private cutAwayOf(at: number | undefined): number {
    return at === undefined ? 1 : (this.tunnelCovers.get(at)?.ground.alpha ?? 1);
  }

  /**
   * A zone's moving marks split by its `pieces` (#5068): each mark drawn
   * into the graphics of the piece its centre is in, whole. A mark is a
   * few world units wide, so one across a cut edge fades with one side.
   */
  private splitMotionPainter(
    pieces: readonly { readonly box: Box; readonly graphics: Phaser.GameObjects.Graphics }[],
  ): ZoneMotionPainter {
    const painters = pieces.map(({ box, graphics }) => ({
      box,
      painter: this.zoneMotionPainter(graphics),
    }));
    const [first] = painters;
    if (first === undefined) {
      throw new Error("zones: a zone split into no pieces");
    }
    const at = (x: number, y: number): ZoneMotionPainter =>
      (
        painters.find(
          ({ box }) => x >= box.left && x < box.right && y >= box.top && y < box.bottom,
        ) ?? first
      ).painter;
    const centre = (outline: readonly Vec2[]): ZoneMotionPainter => {
      const sum = outline.reduce((total, { x, y }) => ({ x: total.x + x, y: total.y + y }), {
        x: 0,
        y: 0,
      });
      return at(sum.x / Math.max(1, outline.length), sum.y / Math.max(1, outline.length));
    };
    return {
      fillStyle: (colour, alpha) => {
        painters.forEach(({ painter }) => {
          painter.fillStyle(colour, alpha);
        });
      },
      lineStyle: (width, colour, alpha) => {
        painters.forEach(({ painter }) => {
          painter.lineStyle(width, colour, alpha);
        });
      },
      fillCircle: (x, y, radius) => {
        at(x, y).fillCircle(x, y, radius);
      },
      strokeCircle: (x, y, radius) => {
        at(x, y).strokeCircle(x, y, radius);
      },
      lineBetween: (x1, y1, x2, y2) => {
        at((x1 + x2) / 2, (y1 + y2) / 2).lineBetween(x1, y1, x2, y2);
      },
      fillOutline: (outline) => {
        centre(outline).fillOutline(outline);
      },
      strokeOutline: (outline) => {
        centre(outline).strokeOutline(outline);
      },
    };
  }

  /**
   * The map's fog, plumes and weather (#3032). Its vents are stone on
   * the ground, as torches are.
   */
  private drawAtmosphere(dt: number, view: Box): void {
    for (const graphics of [
      ...this.fogGraphics.values(),
      ...this.plumeGraphics.values(),
      ...this.shaftGraphics.values(),
    ]) {
      graphics.clear();
    }
    this.weatherGraphics?.clear();
    const { atmosphere, ground, ascentAct, biome, lighting } = this.snapshot.structure;
    if (atmosphere === undefined) {
      this.atmosphereDrawn = undefined;
      return;
    }
    if (this.atmosphereDrawn?.atmosphere !== atmosphere) {
      this.atmosphereDrawn = {
        atmosphere,
        fog: atmosphere.fog.map(fogArtOf),
        particles: new AtmosphereParticles(atmosphere),
      };
    }
    const { fog, particles } = this.atmosphereDrawn;
    const line = 1 / (this.view?.zoom ?? 1);
    const worldView = this.cameras.main.worldView;
    particles.step(dt, worldView, { reducedMotion: this.reducedMotion });
    // Vents and shafts off the view are not drawn (#5267); fog skips its own.
    const near = grownBy(view, ATMOSPHERE_CULL_MARGIN);
    for (const plume of atmosphere.plumes) {
      const lift = elevationOf(plume.layer, ground);
      if (overlaps(ventBox(plume, lift), near)) {
        paintVent(this.fogAt(plume.layer), plume, lift, line);
      }
    }
    const tint = fogTintOf(ascentAct, biome);
    for (const art of fog) {
      paintFog(
        this.atmospherePainter(this.fogAt(art.layer), line),
        art,
        elevationOf(art.layer, ground),
        this.now,
        this.reducedMotion,
        view,
        tint,
      );
    }
    // A unit of height leans this far towards the sun: the sun's shadow, turned round.
    const shadow = lighting?.sun === undefined ? { x: 0, y: 0 } : sunShadowOffset(lighting.sun, 1);
    const toSun = { x: -shadow.x, y: -shadow.y };
    for (const shaft of atmosphere.shafts) {
      const lift = elevationOf(shaft.layer, ground);
      if (overlaps(shaftBox(shaft, lift, toSun), near)) {
        paintShaft(this.shaftAt(shaft.layer), shaft, lift, toSun);
      }
    }
    const weather = (this.weatherGraphics ??= this.add
      .graphics()
      .setDepth(renderOrder({ kind: "weather" })));
    if (atmosphere.weather !== null) {
      paintWeatherWash(weather, atmosphere.weather, worldView);
    }
    for (const particle of particles.particles) {
      if (particle.kind === "smoke" || particle.kind === "steam") {
        const band = characterBand(particle.layer);
        let g = this.plumeGraphics.get(band);
        if (g === undefined) {
          g = this.add.graphics().setDepth(renderOrder({ kind: "plume", band }));
          this.plumeGraphics.set(band, g);
        }
        paintParticle(g, particle, elevationOf(particle.layer, ground), line);
      } else {
        paintParticle(weather, particle, 0, line);
      }
    }
  }

  /** The graphics `layer`'s light shafts draw into: above its fog, added onto it. */
  private shaftAt(layer: number): Phaser.GameObjects.Graphics {
    let g = this.shaftGraphics.get(layer);
    if (g === undefined) {
      g = this.add
        .graphics()
        .setDepth(renderOrder({ kind: "fog", layer }))
        .setBlendMode(Phaser.BlendModes.ADD);
      this.shaftGraphics.set(layer, g);
    }
    return g;
  }

  /** The graphics `layer`'s fog banks and vents draw into. */
  private fogAt(layer: number): Phaser.GameObjects.Graphics {
    let g = this.fogGraphics.get(layer);
    if (g === undefined) {
      g = this.add.graphics().setDepth(renderOrder({ kind: "fog", layer }));
      this.fogGraphics.set(layer, g);
    }
    return g;
  }

  /** A draining spire (#3028): a faint violet ring on its edge; its obelisk stands in its painted ground. */
  private drawSpire(g: Phaser.GameObjects.Graphics, area: RenderableShape, line: number): void {
    g.lineStyle(ZONE_EDGE_WIDTH * 3 * line, SPIRE_LOOK.ring, SPIRE_LOOK.ringAlpha);
    this.strokeShape(g, area);
  }

  /**
   * `zones`' painted grounds (#3052), one canvas texture each, painted
   * once: a kind still drawn flat has none. Made again only when the map's
   * zones change.
   */
  private zoneGroundsOf(structure: MapStructure): readonly (ZoneGround | undefined)[] {
    const { zones, water, ground, tunnels } = structure;
    if (
      this.zoneGrounds?.zones === zones &&
      this.zoneGrounds.water === water &&
      this.zoneGrounds.tunnels === tunnels
    ) {
      return this.zoneGrounds.grounds;
    }
    this.dropZoneGrounds();
    const split = this.zonePiecesOf(structure);
    const grounds = zones.map((zone, index) => {
      const material = zoneMaterialOf(zone, index, structure.biome);
      const bake = this.zoneBakes.get(zoneMaterialKey(material));
      if (bake === undefined) {
        return undefined;
      }
      const art = zoneArtOf(zone, index, structure.biome);
      const depth = renderOrder({ kind: "zone", layer: zone.layer, part: "ground" });
      const { image, key } = this.materialGround(material, bake, depth);
      const pieces = this.zoneGroundPieces(
        { material, art, key, layer: zone.layer, scale: bake.scale },
        image,
        split[index] ?? [],
      );
      return { material, art, key, pieces };
    });
    // A bank is still and stays where its water is: placed once, on its layer.
    const shores = water.flatMap((body, index) => {
      const material = shoreMaterialOf(body, index, structure.biome);
      const bake =
        material === undefined ? undefined : this.zoneBakes.get(zoneMaterialKey(material));
      if (material === undefined || bake === undefined) {
        return [];
      }
      const depth = renderOrder({ kind: "water", layer: body.layer, part: "shore" });
      const shore = this.materialGround(material, bake, depth);
      shore.image.y -= elevationOf(body.layer, ground);
      return [shore];
    });
    this.zoneGrounds = { zones, water, tunnels, grounds, shores };
    return grounds;
  }

  /** `structure`'s zones split by the tunnel covers under them (#5068), split again when they change. */
  private zonePiecesOf(structure: MapStructure): readonly (readonly CoverPiece[])[] {
    return this.zoneSplitOf(structure).pieces;
  }

  /** `structure`'s zones split, and the box each one's marks may cover, made again when they change. */
  private zoneSplitOf(structure: MapStructure): NonNullable<ArenaScene["zoneSplit"]> {
    const { zones, tunnels } = structure;
    if (this.zoneSplit?.zones !== zones || this.zoneSplit.tunnels !== tunnels) {
      this.zoneSplit = {
        zones,
        tunnels,
        pieces: splitZones(structure),
        boxes: zones.map((zone) => zoneMarksBox(zone.area)),
      };
    }
    return this.zoneSplit;
  }

  /**
   * A zone's ground cut by its `pieces` (#5068), so what is over a tunnel
   * fades with its cover: `image` whole when it is one piece, else cropped
   * to the first piece it reaches and copied for each other, each with
   * caustics of its own cropped the same. A shader cannot be clipped to a
   * polygon, nor an image without a mask (#4078): a crop costs nothing.
   */
  private zoneGroundPieces(
    zone: {
      readonly material: ZoneMaterialArt;
      readonly art: ZoneArt | undefined;
      readonly key: string;
      readonly layer: number;
      readonly scale: number;
    },
    image: Phaser.GameObjects.Image,
    pieces: readonly CoverPiece[],
  ): readonly ZoneGroundPiece[] {
    const { material, art, key, layer, scale } = zone;
    const caustics = (crop: Box | undefined): ZoneCausticsDraw | undefined =>
      art === undefined ? undefined : this.zoneCausticsOf(art, material, layer, key, crop);
    if (pieces.length <= 1) {
      return [{ tunnel: undefined, image, caustics: caustics(undefined) }];
    }
    const { left, top, width, height } = material.bounds;
    const bounds = { left, top, right: left + width, bottom: top + height };
    const cut = pieces.flatMap(({ tunnel, box }) => {
      const crop = boxWithin(box, bounds);
      return crop === undefined ? [] : [{ tunnel, crop }];
    });
    return cut.map(({ tunnel, crop }, at) => {
      const piece =
        at === 0
          ? image
          : this.add
              .image(left, top, key)
              .setOrigin(0, 0)
              .setScale(image.scaleX)
              .setDepth(image.depth);
      piece.setCrop(
        (crop.left - left) * scale,
        (crop.top - top) * scale,
        (crop.right - crop.left) * scale,
        (crop.bottom - crop.top) * scale,
      );
      return { tunnel, image: piece, caustics: caustics(crop) };
    });
  }

  /**
   * A liquid zone's caustics (#4062): one shader quad over its bounds, its
   * ground's texture the mask, added. One draw a zone, no stencil and no
   * per-frame geometry, the cost #4078 found in masked sprites. None for a
   * non-liquid. Cropped to `crop` (#5068), it draws only that box of it.
   */
  private zoneCausticsOf(
    art: ZoneArt,
    material: ZoneMaterialArt,
    layer: number,
    ground: string,
    crop: Box | undefined,
  ): ZoneCausticsDraw | undefined {
    const liquid = liquidOf(art.painter);
    if (liquid === undefined) {
      return undefined;
    }
    const { colour, cell, strength } = ZONE_CAUSTICS[liquid];
    const { left, top, width, height } = material.bounds;
    const drawn = crop ?? { left, top, right: left + width, bottom: top + height };
    const uniforms = { time: 0, alpha: 1 };
    const shader = this.add
      .shader(
        {
          name: "zone-caustics",
          fragmentSource: CAUSTICS_FRAGMENT,
          setupUniforms: (
            setUniform: (name: string, value: number | readonly number[]) => void,
          ) => {
            setUniform("uGround", 0);
            setUniform("uBounds", [left, top, width, height]);
            setUniform("uCell", cell);
            setUniform("uTime", uniforms.time);
            setUniform("uColour", [
              ((colour >> 16) & 0xff) / 255,
              ((colour >> 8) & 0xff) / 255,
              (colour & 0xff) / 255,
            ]);
            setUniform("uAlpha", uniforms.alpha * strength);
          },
        },
        drawn.left,
        drawn.top,
        drawn.right - drawn.left,
        drawn.bottom - drawn.top,
        [ground],
      )
      .setOrigin(0, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(renderOrder({ kind: "zone", layer, part: "cells" }));
    if (crop !== undefined) {
      // In texture space, 0,0 bottom left: the ground's texture and the
      // world the cells move in, both read from them, are cropped alike.
      const [u0, u1] = [(crop.left - left) / width, (crop.right - left) / width];
      const [v0, v1] = [1 - (crop.top - top) / height, 1 - (crop.bottom - top) / height];
      shader.setTextureCoordinates(u0, v0, u1, v0, u0, v1, u1, v1);
    }
    return { shader, at: { x: drawn.left, y: drawn.top }, uniforms };
  }

  /** A zone's material, baked in the worker (#4311), as an image at `depth` over its bounds. */
  private materialGround(
    material: ZoneMaterialArt,
    bake: ZoneBake,
    depth: number,
  ): { readonly image: Phaser.GameObjects.Image; readonly key: string } {
    const key = `zone-ground-${String(zoneGroundTextures)}`;
    zoneGroundTextures += 1;
    const texture = this.textures.createCanvas(key, bake.width, bake.height);
    if (texture === null) {
      throw new Error("zones: could not create a zone's ground");
    }
    texture.context.putImageData(new ImageData(bake.data, bake.width, bake.height), 0, 0);
    texture.refresh();
    const image = this.add
      .image(material.bounds.left, material.bounds.top, key)
      .setOrigin(0, 0)
      .setScale(1 / bake.scale)
      .setDepth(depth);
    return { image, key };
  }

  /**
   * What a scene start must not inherit: Phaser reuses this instance on
   * restart, so a lever seen last match is first seen afresh (#3087).
   */
  private shutdown(): void {
    // A warmup's steps left paint nothing on a stopped scene (#4318).
    this.warmupGeneration += 1;
    // Nor does a ground still baking for it (#5040).
    this.groundLoads += 1;
    this.lightingPass?.destroy();
    this.lightingPass = undefined;
    this.vignette?.destroy();
    this.vignette = undefined;
    this.eliteGlow?.destroy();
    this.eliteGlow = undefined;
    // `create` listens for a restored context while it holds an atlas.
    if (this.stackAtlas !== undefined) {
      this.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.rebuildStackAtlas);
      this.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.endWarmup);
      this.stackAtlas.destroy();
      this.stackAtlas = undefined;
    }
    this.heldAtlas?.destroy();
    this.heldAtlas = undefined;
    this.heldImages.clear();
    this.dropOutside();
    this.dropZoneGrounds();
    this.dropWallTextures();
    this.dropLiftPads();
    this.environment?.destroy();
    this.environment = undefined;
    this.dropDecorBake();
    this.leverFlips.clear();
    this.gatesSeen.clear();
    this.footsteps.clear();
    this.waterFx.clear();
    this.alt?.dispose();
    this.alt = undefined;
  }

  /** Drops the painted grounds of the zones drawn last, and their textures. */
  private dropZoneGrounds(): void {
    for (const painted of this.zoneGrounds?.grounds ?? []) {
      for (const { image, caustics } of painted?.pieces ?? []) {
        image.destroy();
        caustics?.shader.destroy();
      }
      if (painted !== undefined) {
        this.textures.remove(painted.key);
      }
    }
    for (const shore of this.zoneGrounds?.shores ?? []) {
      shore.image.destroy();
      this.textures.remove(shore.key);
    }
    this.zoneGrounds = undefined;
  }

  /** `g` as fog is drawn through: its puffs with only the sides they need (#3162). */
  private atmospherePainter(g: Phaser.GameObjects.Graphics, line: number): AtmospherePainter {
    return {
      fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
      fillCircle: (x, y, radius) => {
        fillDisc(g, x, y, radius, line);
      },
      fillEllipse: (x, y, width, height) => g.fillEllipse(x, y, width, height),
      strokeEllipse: (x, y, width, height) => g.strokeEllipse(x, y, width, height),
      lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
      fillRect: (x, y, width, height) => g.fillRect(x, y, width, height),
    };
  }

  /** `g` as a zone's moving marks draw through it. */
  private zoneMotionPainter(g: Phaser.GameObjects.Graphics): ZoneMotionPainter {
    const line = 1 / (this.view?.zoom ?? 1);
    return {
      fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
      fillCircle: (x, y, radius) => {
        fillDisc(g, x, y, radius, line);
      },
      strokeCircle: (x, y, radius) => {
        strokeDisc(g, x, y, radius, line);
      },
      lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
      fillOutline: (outline) => {
        this.fillShape(g, { kind: "polygon", points: outline });
      },
      strokeOutline: (outline) => {
        this.strokeShape(g, { kind: "polygon", points: outline });
      },
    };
  }

  private ripplesAt(layer: number): {
    readonly graphics: Phaser.GameObjects.Graphics;
    readonly painter: WaterPainter;
  } {
    let ripples = this.rippleGraphics.get(layer);
    if (ripples === undefined) {
      const graphics = this.add
        .graphics()
        .setDepth(renderOrder({ kind: "water", layer, part: "ripples" }));
      ripples = { graphics, painter: this.waterPainter(graphics) };
      this.rippleGraphics.set(layer, ripples);
    }
    return ripples;
  }

  /** The surface and ripples of the water over tunnel `at` (#3350), made the first time. */
  private waterOverTunnel(at: number): WaterOverTunnel {
    let over = this.waterOverTunnels.get(at);
    if (over === undefined) {
      const layer = this.snapshot.structure.ground;
      const ripples = this.add
        .graphics()
        .setDepth(renderOrder({ kind: "water", layer, part: "ripples" }));
      over = {
        ripples,
        painter: this.waterPainter(ripples),
      };
      this.waterOverTunnels.set(at, over);
    }
    return over;
  }

  private tunnelRipplesAt(at: number): {
    readonly graphics: Phaser.GameObjects.Graphics;
    readonly painter: WaterPainter;
  } {
    const { ripples, painter } = this.waterOverTunnel(at);
    return { graphics: ripples, painter };
  }

  /** Splits `structure`'s water, unless it is what `waterShapes` were split from. */
  private splitWater(structure: MapStructure): void {
    const from = this.waterSplitFrom;
    if (from?.water !== structure.water || from.tunnels !== structure.tunnels) {
      this.waterShapes = splitWater(structure);
      this.waterSplitFrom = structure;
    }
  }

  /** `g` as water draws through it: outlines filled as triangles, as a wall's are. */
  private waterPainter(g: Phaser.GameObjects.Graphics): WaterPainter {
    return {
      fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
      fillOutline: (outline) => {
        this.fillShape(g, { kind: "polygon", points: outline });
      },
      lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
      strokeEllipse: (x, y, width, height) => g.strokeEllipse(x, y, width, height),
      shore: (outline) =>
        outline.map((a, k) => [a, outline[(k + 1) % outline.length] ?? a] as const),
    };
  }
}

/** Fills convex `polygon` as a fan of triangles. */
function fillConvex(g: Phaser.GameObjects.Graphics, polygon: readonly Vec2[]): void {
  const [first, ...rest] = polygon;
  if (first === undefined) {
    return;
  }
  for (let at = 0; at + 1 < rest.length; at += 1) {
    const [b, c] = [rest[at], rest[at + 1]];
    if (b !== undefined && c !== undefined) {
      g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
    }
  }
}

/**
 * Fills convex `polygon` as a fan of triangles, each corner in its own
 * colour of `colours`, blended across: a wall face's shade (#4310).
 */
function shadeFan(
  g: Phaser.GameObjects.Graphics,
  polygon: readonly Vec2[],
  colours: readonly number[],
): void {
  const [first, ...rest] = polygon;
  const [head = 0xffffff, ...tail] = colours;
  if (first === undefined) {
    return;
  }
  for (let at = 0; at + 1 < rest.length; at += 1) {
    const [b, c] = [rest[at], rest[at + 1]];
    if (b !== undefined && c !== undefined) {
      // A triangle takes the top-left, top-right and bottom-left colours, corner by corner.
      const [cb = head, cc = head] = [tail[at], tail[at + 1]];
      g.fillGradientStyle(head, cb, cc, cc, 1);
      g.fillTriangle(first.x, first.y, b.x, b.y, c.x, c.y);
    }
  }
}

/** The grey `share` of white. */
function greyOf(share: number): number {
  const v = Math.round(Math.max(0, Math.min(1, share)) * 255);
  return (v << 16) | (v << 8) | v;
}

/**
 * A wall as its textures need it (#3808, #4310): what it draws, how
 * bright each corner of each of its faces is, where its top is, and its
 * lit colours.
 */
interface TexturedWall {
  readonly drawn: DrawnWall;
  /** Per face in `drawn.faces`, per corner: `faceShades`. */
  readonly shades: readonly (readonly number[])[];
  readonly wall: RenderableWall;
  readonly top: number;
  readonly lit: ArenaPalette;
}

/**
 * What a wall standing from lift `base` to `top` draws, through `piece`'s
 * box when it is split over tunnels: its front faces, and its top.
 */
function texturedWall(
  wall: RenderableWall,
  base: number,
  top: number,
  lit: ArenaPalette,
  piece: WallPiece | undefined,
): TexturedWall {
  const cut = (polygons: readonly (readonly Vec2[])[]): readonly (readonly Vec2[])[] =>
    piece === undefined
      ? polygons
      : polygons.map((polygon) => clipToBox(polygon, piece.box)).filter((p) => p.length >= 3);
  // `sweptEdges` sweeps the south-facing edges, one face each, in their order.
  const edges = southFacingEdges(wall);
  const faces = (top === base ? [] : sweptEdges(wall, base, top)).flatMap((face, at) => {
    const edge = edges[at];
    return edge === undefined
      ? []
      : cut([face]).map((polygon) => ({ polygon, shades: faceShades(polygon, edge, base, top) }));
  });
  return {
    shades: faces.map(({ shades }) => shades),
    drawn: {
      group: piece?.tunnel,
      textured: true,
      faces: faces.map(({ polygon }) => polygon),
      top: cut(
        shapeTriangles(wall).map((corners) => corners.map(({ x, y }) => ({ x, y: y - top }))),
      ),
    },
    wall,
    top,
    lit,
  };
}

/**
 * `shape` as triangles, corner by corner. A polygon is triangulated here,
 * once per map, and filled as triangles: Phaser earcuts a `fillPoints`
 * path again on every frame it renders (#1353).
 */
function shapeTriangles(shape: RenderableShape): readonly (readonly Vec2[])[] {
  const points = shapeOutline(shape);
  const corners =
    shape.kind === "rect"
      ? [0, 1, 2, 0, 2, 3]
      : Phaser.Geom.Polygon.Earcut(points.flatMap((p) => [p.x, p.y]));
  const triangles: (readonly Vec2[])[] = [];
  for (let i = 0; i + 2 < corners.length; i += 3) {
    const triangle = [corners[i], corners[i + 1], corners[i + 2]].flatMap((index) => {
      const corner = index === undefined ? undefined : points[index];
      return corner === undefined ? [] : [corner];
    });
    if (triangle.length === 3) {
      triangles.push(triangle);
    }
  }
  return triangles;
}

/**
 * The rectangle `width` by `height` less `outline`, as triangles: the
 * outline is a hole in it (#3484).
 */
export function outsideTriangles(
  outline: readonly Vec2[],
  width: number,
  height: number,
): readonly (readonly [Vec2, Vec2, Vec2])[] {
  const points: Vec2[] = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
    ...outline,
  ];
  const corners = Phaser.Geom.Polygon.Earcut(
    points.flatMap((p) => [p.x, p.y]),
    [4],
  );
  const triangles: [Vec2, Vec2, Vec2][] = [];
  for (let i = 0; i + 2 < corners.length; i += 3) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]].map((index) =>
      index === undefined ? undefined : points[index],
    );
    if (a !== undefined && b !== undefined && c !== undefined) {
      triangles.push([a, b, c]);
    }
  }
  return triangles;
}

/** A map's bounds when they are an outline. */
type OutlineBounds = Extract<MapBounds, { readonly kind: "outline" }>;

/** The map's ground, baked off the main thread in one worker for the session (#4309). */
const bakeGroundOffThread = groundBaker();

/**
 * Map `mapId`'s env2 (#5206), its code a chunk loaded on demand. Rejects
 * for an unknown map, or one env2 has no material for yet (#5233).
 */
async function environmentFor(mapId: string): Promise<Environment2> {
  const { mapEnvironment2 } = await import("./environment/env2.js");
  return mapEnvironment2(mapId);
}

/** The land outside a ground outline (#3066), tiled. */
interface OutsideLand {
  readonly bounds: OutlineBounds;
  /** Over the rectangle where the floor leaves it showing (#3162), under the floor. */
  readonly inside: readonly Phaser.GameObjects.TileSprite[];
  /** Round the rectangle, out to the margin. */
  readonly frame: readonly Phaser.GameObjects.TileSprite[];
}

/** `g` as the painter an outside tile is drawn through. */
function outsidePainter(g: Phaser.GameObjects.Graphics): OutsidePainter {
  return {
    fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
    lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
    fillRect: (x, y, width, height) => g.fillRect(x, y, width, height),
    fillCircle: (x, y, radius) => g.fillCircle(x, y, radius),
    fillEllipse: (x, y, width, height) => g.fillEllipse(x, y, width, height),
    strokeEllipse: (x, y, width, height) => g.strokeEllipse(x, y, width, height),
    fillTriangle: (x1, y1, x2, y2, x3, y3) => g.fillTriangle(x1, y1, x2, y2, x3, y3),
    lineBetween: (x1, y1, x2, y2) => g.lineBetween(x1, y1, x2, y2),
  };
}

/** Each layer's painter, made once: a body is painted every frame. */
const painters = new WeakMap<Phaser.GameObjects.Graphics, Painter>();

/** `g` as the painter a body is drawn through (#1250). */
function phaserPainter(g: Phaser.GameObjects.Graphics): Painter {
  let painter = painters.get(g);
  if (painter === undefined) {
    painter = {
      fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
      lineStyle: (width, colour, alpha) => g.lineStyle(width, colour, alpha),
      fillCircle: (x, y, radius) => g.fillCircle(x, y, radius),
      strokeCircle: (x, y, radius) => g.strokeCircle(x, y, radius),
      beginPath: () => g.beginPath(),
      moveTo: (x, y) => g.moveTo(x, y),
      lineTo: (x, y) => g.lineTo(x, y),
      arc: (x, y, radius, from, to) => g.arc(x, y, radius, from, to),
      strokePath: () => g.strokePath(),
      fillPoints: (points) =>
        g.fillPoints(
          points.map((point) => new Phaser.Math.Vector2(point.x, point.y)),
          true,
        ),
    };
    painters.set(g, painter);
  }
  return painter;
}

/** A still decor prop's strokes to bake (#4017), as `paintDecor` takes them. */
export interface BakedDecor {
  readonly commands: readonly DecorCommand[];
  readonly tint: number | undefined;
  readonly lift: number;
}

/**
 * A decor prop's strokes (#4013), lifted to its layer, each but a flame in
 * `tint`. Exported for the visibility gate, which records what is baked.
 */
export function paintDecor(
  g: Phaser.GameObjects.Graphics,
  commands: readonly DecorCommand[],
  tint: number | undefined,
  lift: number,
): void {
  const lit = (colour: number, glow: boolean): number =>
    tint === undefined || glow ? colour : multiplyColour(colour, tint);
  g.save();
  g.translateCanvas(0, -lift);
  for (const command of commands) {
    switch (command.kind) {
      case "poly": {
        g.fillStyle(lit(command.colour, command.glow), command.alpha);
        // A triangle goes to the batch as it is (#4900): a path is cut into
        // triangles again every frame, and a ring is a hundred of them.
        const [a, b, c, ...more] = command.points;
        if (a !== undefined && b !== undefined && c !== undefined && more.length === 0) {
          g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
        } else {
          tracePath(g, command.points);
          g.fillPath();
        }
        break;
      }
      case "ellipse":
        g.fillStyle(lit(command.colour, command.glow), command.alpha);
        g.fillEllipse(command.at.x, command.at.y, command.rx * 2, command.ry * 2);
        break;
      case "line":
        g.lineStyle(command.width, lit(command.colour, false), command.alpha);
        g.lineBetween(command.from.x, command.from.y, command.to.x, command.to.y);
        break;
      case "outline":
        g.lineStyle(command.width, lit(command.colour, false), command.alpha);
        tracePath(g, command.points);
        g.strokePath();
        break;
    }
  }
  g.restore();
}

/** Begins a path along `points` on `g`, to fill or stroke: closed, unless `closed` is false. */
function tracePath(g: Phaser.GameObjects.Graphics, points: readonly Point[], closed = true): void {
  const [first, ...rest] = points;
  g.beginPath();
  if (first !== undefined) {
    g.moveTo(first.x, first.y);
    for (const point of rest) {
      g.lineTo(point.x, point.y);
    }
  }
  if (closed) {
    g.closePath();
  }
}

/**
 * Where a split deck's side faces draw (#3352): a side face stands in
 * front of the deck, lifted off its south edge, so it goes with the piece
 * that edge runs through, cut by x alone. Each south edge's stretch over a
 * tunnel is a band of the plane, top to bottom, for that tunnel's piece;
 * where two overlap the earlier owns it, and the rest is the deck's.
 */
function sideStretches(
  footprint: RenderableShape,
  pieces: readonly CoverPiece[],
): readonly { readonly tunnel: number | undefined; readonly box: Box }[] {
  const owned: Box[] = [];
  const over = pieces.flatMap(({ tunnel, box }) =>
    tunnel === undefined
      ? []
      : southFacingEdges(footprint).flatMap(({ from, to }) => {
          const share = segmentInBox(from, to, box);
          if (share === undefined) {
            return [];
          }
          const xs = share.map((t) => from.x + (to.x - from.x) * t);
          const band: Box = {
            left: Math.min(...xs),
            top: -Infinity,
            right: Math.max(...xs),
            bottom: Infinity,
          };
          if (band.right <= band.left) {
            return [];
          }
          const bands = boxWithout(band, owned).map((piece) => ({ tunnel, box: piece }));
          owned.push(band);
          return bands;
        }),
  );
  return [...over, ...boxWithout(EVERYWHERE, owned).map((box) => ({ tunnel: undefined, box }))];
}

/**
 * Whose layer and lift a signature strike takes: its first hit's, or its
 * caster's when it hit nobody (#5336), so Shockwave cast alone on a deck
 * plays on that deck.
 */
function strikeAnchor(strike: SignatureStrike): string {
  return strike.hits[0]?.id ?? strike.casterId;
}

/** The way `actor` faces, a unit vector (#5374): kept while it stands, as `facing` is. */
function facingOf(actor: RenderableActor): Point {
  return { x: Math.cos(actor.facing), y: Math.sin(actor.facing) };
}

/** What of `box` is in `within`, or `undefined` when none of it is. */
function boxWithin(box: Box, within: Box): Box | undefined {
  const left = Math.max(box.left, within.left);
  const top = Math.max(box.top, within.top);
  const right = Math.min(box.right, within.right);
  const bottom = Math.min(box.bottom, within.bottom);
  return left < right && top < bottom ? { left, top, right, bottom } : undefined;
}

/** The box of the ground over each of the map's tunnels, by its index. */
function tunnelCoverBoxes(structure: MapStructure): readonly TunnelCoverBox[] {
  return structure.tunnels.map((tunnel, at) => ({
    tunnel: at,
    box: tunnelCoverBox(structure, tunnel),
  }));
}

/**
 * The map's water, the ground's split by the tunnel covers under it
 * (#3350), so what is over a tunnel fades with its cover. Water on any
 * other layer is one piece.
 */
function splitWater(structure: MapStructure): readonly WaterSplit[] {
  const covers = tunnelCoverBoxes(structure);
  return structure.water.map(waterShapeOf).map((shape) => ({
    shape,
    pieces: waterPieces(shape, shape.layer === structure.ground ? covers : []),
  }));
}

export type {
  AreaFlash,
  ArenaSnapshot,
  FloatingText,
  PolygonRenderableWall,
  RectRenderableWall,
  RenderableActor,
  RenderableWall,
} from "./arena-snapshot.js";
export { EMPTY_SNAPSHOT, actorAtPoint, healthFraction, teamColour } from "./arena-snapshot.js";

/** Move a shot's sprite, its team part and its glow to `at`. */
function placeShot(
  shown: {
    readonly image: Phaser.GameObjects.Image;
    readonly team: Phaser.GameObjects.Image;
    readonly glow: { readonly image: Phaser.GameObjects.Image; readonly offset: Vec2 } | undefined;
  },
  at: Vec2,
): void {
  shown.image.setPosition(at.x, at.y);
  shown.team.setPosition(at.x, at.y);
  shown.glow?.image.setPosition(at.x + shown.glow.offset.x, at.y + shown.glow.offset.y);
}
