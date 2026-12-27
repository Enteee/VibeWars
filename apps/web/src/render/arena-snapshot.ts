import {
  Vec,
  groundReach,
  type CreatureLook,
  type GroundReach,
  type LiftPhase,
  type OffhandId,
  type ProfessionId,
  type SkillType,
  type Uphill,
  type Vec2,
  type ZoneKind,
  type ZonePath,
  type ZoneSchedule,
} from "@vibewars/game-core";
import type {
  DeckLook,
  OverhangLook,
  GateLook,
  SwitchedDeckData,
  TransitionLift,
  TransitionLook,
} from "@vibewars/game-maps/schema";

import type { CallsSnapshot, GroundEffectSnapshot } from "@vibewars/game-session";
import type {
  AscentAct,
  Biome,
  MapAtmosphere,
  MapBounds,
  MapLighting,
  MapPaving,
} from "@vibewars/game-maps/schema";

import { PROFESSION_GLYPH_SIZE } from "./arena-atlas.js";
import type { AttackCast, SpellCast } from "./attack-clock.js";
import type { ConditionCue } from "./body-conditions.js";
import type { RenderableBreakable } from "./breakable-objects.js";
import type { CapeLook } from "./cape-shape.js";
import { CREATURE_DEFINITIONS } from "./character/registry.js";
import { isSpiritLook } from "./creature-shape.js";
import {
  LYING_LIFTS,
  LYING_PIVOT,
  STACK_HEIGHT,
  STACK_STEP,
  bucketFacing,
  creatureSlices,
  creatureStack,
  headingBucket,
  stackBadge,
  stackLifts,
  stackOverheadRise,
} from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";
import type { MapDecor } from "./decor-art.js";
import type { RenderablePing } from "./call-marks.js";
import { FOE_COLOUR, FRIEND_COLOUR } from "./colour-wheel.js";
import type {
  RenderableCapturePoint,
  RenderableGate,
  RenderableSwitch,
  RenderableTeleport,
  RenderableAltar,
  RenderableFlag,
  RenderableShrine,
  RenderableStand,
} from "./flag-objects.js";
import type { OutsideRim } from "./outside-land.js";
import type { GoalMark } from "./goal-mark.js";
import type { SpawnBubble } from "./spawn-bubble.js";
import { harmsViewer } from "./ground-effect-look.js";
import { nearestWithin, pickAt, type ClickableKind, type DrawnClickable } from "./pick.js";
import { professionGlyphTint } from "./profession-colours.js";
import type { RenderableProjectile } from "./projectiles.js";
import { screenPx } from "./screen-text.js";
import type { WornCosmetics } from "../cosmetics/selection.js";

/**
 * The renderer's own data shape and its pure helpers (team colour lookup,
 * click hit-testing). Deliberately has zero dependency on Phaser — the
 * actual drawing lives in `arena-scene.ts`, which imports Phaser and so
 * cannot be imported from a plain-Node test (Phaser probes for browser
 * globals at module load time and throws outside one). Keeping this file
 * Phaser-free is what lets these helpers be unit-tested headlessly,
 * consistent with ADR-0001's "the domain never depends on the renderer" —
 * the same separation, one layer over.
 */

/**
 * One status on a body, as the renderer reads it (#5283): its id, and the
 * match clock it runs out at with the length of the application that set
 * it, both `null` for one with no end, as `StatusSnapshot` has them.
 */
export interface ActorStatus {
  readonly id: string;
  readonly endsAt: number | null;
  readonly durationSeconds: number | null;
}

export interface RenderableActor {
  readonly id: string;
  /** Drawn above the actor, so a player can tell who is who. */
  readonly name: string;
  /**
   * Drawn before the signet and the name (#3252): a following Ghostly
   * Hero's "Ghostly Hero ›", whose name and signet are its leader's;
   * `undefined` for none.
   */
  readonly nameLead: string | undefined;
  /** The player's guild tag (#1406), after the name on its plate; `undefined` for none. */
  readonly guildTag: string | undefined;
  /** Beside the name on its plate (#2702); 0 for none. */
  readonly heroRank: number;
  /**
   * The player key's signet bits (#2805), drawn just left of the name
   * wherever the name shows; `undefined` for none, as for a bot.
   */
  readonly signet: number | undefined;
  /** What it wears (ADR-0056), as this page checked it: `{}`, the default, for most. */
  readonly cosmetics: WornCosmetics;
  /** The player's guild cape (#1422), drawn behind a standing body; `undefined` for none. */
  readonly cape: CapeLook | undefined;
  /** A lobby's bot (#1194): its name plate wears the BOT tag. */
  readonly bot: boolean;
  readonly position: Vec2;
  /** The discrete layer it stands on (ADR-0051): how high and in what order it draws. */
  readonly layer: number;
  /** Radians, `atan2` convention, 0 = +x (#187). Not drawn yet. */
  readonly facing: number;
  /** Picks the weapon mark's tip (#188); `undefined` draws none. */
  readonly weaponId: string | undefined;
  /** The host's swing timer, which the weapon mark's pose follows (#560); `swingTotal` 0: not attacking. */
  readonly swingElapsed: number;
  readonly swingTotal: number;
  /** The host's cast timer while an attack skill winds up (#562), which the pose follows instead. */
  readonly attackCast: AttackCast | undefined;
  /** The host's cast timer while anything else with a cast time is cast (#3320): the weapon raises, the hand glows. */
  readonly spellCast: SpellCast | undefined;
  /** Picks the off-hand mark (#276); `undefined` draws none. */
  readonly offhandId: OffhandId | undefined;
  /** The primary profession, whose glyph leads the name (#281); `undefined` draws none. */
  readonly profession: ProfessionId | undefined;
  /** The secondary profession, whose accent its outfit carries (#4175); `undefined`: none. */
  readonly secondaryProfession: ProfessionId | undefined;
  /** A creature's shape and kind glyph (#1162); `undefined`: a player or a dummy, a disc. */
  readonly creatureLook: CreatureLook | undefined;
  /** How far a creature's aura reaches (#3306): a spirit's range ring; `undefined` for none. */
  readonly auraRadius: number | undefined;
  /**
   * The skill that summoned the body, picks a binding spirit's stance and
   * mark (#5511); `undefined` for a body no skill summoned.
   */
  readonly creatureSkillId: string | undefined;
  readonly radius: number;
  readonly team: "ally" | "enemy" | "third" | "self";
  readonly health: number;
  readonly maxHealth: number;
  /** Its net health regeneration (+) or degeneration (−), in pips (#504): a minion's rot drips by it (#5407). */
  readonly healthPips: number;
  /** Whom it answers to (#5408): its master, for a minion; `undefined` for a player or a masterless creature. */
  readonly ownerId: string | undefined;
  readonly dead: boolean;
  /** A corpse a skill has exploited (#466): drawn darker. */
  readonly exploited: boolean;
  /**
   * Lying down from a knockdown (#545): a body's figure on its back
   * (#4286), a creature flattened, the weapon dropped beside it.
   */
  readonly knockedDown: boolean;
  /** Seconds left of its knockdown (#4286), which its fall and its rise follow; 0 standing. */
  readonly knockdownRemaining: number;
  /**
   * How long its knockdown is (#4286), the wire carrying only the time
   * left: the first `knockdownRemaining` seen for it; 0 standing.
   */
  readonly knockdownTotal: number;
  /** Fraction of the current cast done, 0 … 1, or `undefined`. */
  readonly castProgress: number | undefined;
  /** The casting skill's type, for the badge by the cast bar (#1125); only with `castProgress`. */
  readonly castType: SkillType | undefined;
  /** The casting skill's id (#5436): a vow flares for a Monk spell's cast; only with `castProgress`. */
  readonly castSkillId: string | undefined;
  readonly statuses: readonly ActorStatus[];
  /** Wears the brass enchantment ring and its motes (#1117, #3226); never a corpse. */
  readonly enchanted: boolean;
  /** Wears the steel stance band, streaking while it moves (#3226); never a corpse. */
  readonly stanced: boolean;
  /** Wears the violet hex halo over its health bar (#1117, #3226); never a corpse. */
  readonly hexed: boolean;
  /**
   * In a form (#3229): `radius` is already `FORM_SCALE` times its own,
   * and it wears an ash cape and a cold aura; never a corpse.
   */
  readonly formed: boolean;
  /**
   * Stands in skill ground that can hurt it and the viewer's side (#3283):
   * a small curse mark at its feet; never a corpse.
   */
  readonly cursed: boolean;
  /** Shimmers, a shrine raise's invulnerability (#1233); never a corpse. */
  readonly invulnerable: boolean;
  /** The match clock (`clock`) from which it may take a teleport again (#3030); 0 if it never took one. */
  readonly teleportReadyAt: number;
  /** Flames, drops or bubbles on the body (#1138), two at most; never a corpse. */
  readonly conditionCues: readonly ConditionCue[];
}

export interface RectRenderableWall {
  readonly kind: "rect";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PolygonRenderableWall {
  readonly kind: "polygon";
  readonly points: readonly Vec2[];
}

export type RenderableWall = (RectRenderableWall | PolygonRenderableWall) & {
  /** The layer it stands on (ADR-0051). */
  readonly layer: number;
  /** Drawn as one rock, not built stone (#4379). */
  readonly rock?: true;
};

/** A shut gate's door (#3061): it blocks as a wall does, and draws as a door. */
export type RenderableDoor = RenderableWall & { readonly door: true; readonly look: GateLook };

/** The layer the local player's body stands on; `undefined` for a spectator (#3234). */
export function selfLayer(arena: Pick<ArenaSnapshot, "actors">): number | undefined {
  return arena.actors.find(({ team }) => team === "self")?.layer;
}

export function isDoor(wall: RenderableWall): wall is RenderableDoor {
  return "door" in wall;
}

/**
 * A standing breakable wall (#3031): it blocks as a wall does, and draws
 * on its own as its health changes (#3370), not with the map.
 */
export type RenderableBreakableWall = RenderableWall & { readonly breakable: true };

export function isBreakableWall(wall: RenderableWall): wall is RenderableBreakableWall {
  return "breakable" in wall;
}

/** A deck's or ramp's outline, as a wall's without a layer. */
export type RenderableShape = RectRenderableWall | PolygonRenderableWall;

/** A body of water on one layer (#2983, #2984): how deep, and its shore. */
export interface MapWater {
  readonly layer: number;
  readonly depth: "deep" | "shallow";
  /** A built basin (#4381): a stone rim, a centre piece and a spout, no shore. */
  readonly basin?: true;
  readonly area: RenderableShape;
}

/**
 * An effect zone on one layer (ADR-0053, #3024): its kind and its area,
 * and a timed one's beat or a moving one's way (#3029), drawn off the match clock.
 */
export interface MapZone {
  readonly kind: ZoneKind;
  readonly layer: number;
  readonly area: RenderableShape;
  readonly schedule?: ZoneSchedule;
  readonly path?: ZonePath;
}

/**
 * A switched deck (#3068) as it stands: up, it is walked; down, a
 * drawbridge stands at its hinge, or what fell hangs or lies in pieces.
 * `cracks` are the bodies that have stepped onto a collapsing floor.
 */
export interface RenderableSwitchedDeck extends Pick<
  SwitchedDeckData,
  "whenDown" | "hinge" | "afterCrossings"
> {
  /** Its place among the map's switched decks: the snapshot's `decks` index. */
  readonly at: number;
  readonly up: boolean;
  readonly cracks: number;
}

/** A lift (#3079) as it stands: resting at a layer or on its way, and how high, 0 to 1. */
export interface RenderableLift {
  readonly phase: LiftPhase;
  readonly progress: number;
}

/** A deck of a map (#3067). */
export interface MapDeck {
  readonly layer: number;
  readonly footprint: RenderableShape;
  readonly look: DeckLook;
  /** How it comes and goes (#3068) and how it stands now; `null` for a deck always there. */
  readonly switched: RenderableSwitchedDeck | null;
}

/** An overhang of a map (#3293): a roof nobody stands on, faded over whoever is under it. */
export interface MapOverhang {
  readonly id: string;
  readonly layer: number;
  readonly footprint: RenderableShape;
  readonly look: OverhangLook;
}

/** A map's ground as drawn: its rectangle, or its outline with the edge's rim seeded from the map (#4304). */
export type StructureBounds =
  | Extract<MapBounds, { readonly kind: "rect" }>
  | (Extract<MapBounds, { readonly kind: "outline" }> & { readonly rim: OutsideRim });

/** A map's floors above and below the ground (ADR-0051), its water and zones, from its file: never per tick. */
export interface MapStructure {
  readonly layerCount: number;
  /** What it is drawn in (#3172); a map of one layer is drawn flat whatever its biome. */
  readonly biome: Biome;
  /** Its act of the Ascent's look (#3589), which tints its fog; `null` off the Ascent. */
  readonly ascentAct: AscentAct | null;
  /** Its ground: its rectangle, or an outline with natural land outside (#3066) and the rim between. */
  readonly bounds: StructureBounds;
  /** The ground's layer: 1 on a map with pits and tunnels under it (#2973). */
  readonly ground: number;
  /** How it is lit (ADR-0052); a map without it is lit flat. */
  readonly lighting?: MapLighting;
  /** Its fog, smoke, steam and weather (#3032); a map without it has none. */
  readonly atmosphere?: MapAtmosphere;
  /** Its roads, squares and tracks (#3210), drawn on their layer's floor; a map without it has none. */
  readonly paving?: readonly MapPaving[];
  /** The render bench's reference map in its build (#4129): drawn with no whole-screen pass. */
  readonly bare?: true;
  /** Each deck there is now, drawn as its `look` (#3067): a tower, a wall-walk, a bridge. */
  readonly decks: readonly MapDeck[];
  /** Each switched deck that is down (#3068): drawn as what is left of it, and nothing more. */
  readonly downDecks: readonly MapDeck[];
  /** Its awnings, lean-tos and canopies (#3293): over bodies, never walked. */
  readonly overhangs: readonly MapOverhang[];
  /** Its braziers, crates, trees and ferns (#4013): scenery, walked through. */
  readonly decor: readonly MapDecor[];
  /**
   * Stretches of a raised edge you step off onto `layer - 1`, never climb
   * (#3069), each with `deck`, the unit vector from its edge onto its
   * layer, or `undefined` for a malformed one that is no edge of it.
   */
  readonly dropOffs: readonly {
    readonly layer: number;
    readonly from: Vec2;
    readonly to: Vec2;
    readonly deck: Vec2 | undefined;
  }[];
  /** Holes in the ground, their floor on `ground - 1` (#2973). */
  readonly pits: readonly { readonly footprint: RenderableShape }[];
  /** Floors under the ground, on `ground - 1`, the ground over them (#2973). */
  readonly tunnels: readonly { readonly footprint: RenderableShape }[];
  readonly transitions: readonly {
    readonly from: number;
    readonly to: number;
    readonly area: RenderableShape;
    readonly uphill: Uphill;
    readonly look: TransitionLook;
    /** How it runs if it is a lift (#3079); `null` for one walked up and down. */
    readonly lift: TransitionLift | null;
  }[];
  readonly water: readonly MapWater[];
  readonly zones: readonly MapZone[];
}

/** A rectangular map with one layer: no deck, no pit, no ramp, no water, no zone. */
export const FLAT_STRUCTURE: MapStructure = {
  layerCount: 1,
  biome: "hall",
  ascentAct: null,
  bounds: { kind: "rect" },
  ground: 0,
  decks: [],
  dropOffs: [],
  downDecks: [],
  overhangs: [],
  decor: [],
  pits: [],
  tunnels: [],
  transitions: [],
  water: [],
  zones: [],
};

/** A short-lived floating number or label above an actor. */
export interface FloatingText {
  readonly id: number;
  /** The actor it floats over; only texts over the same actor make room for each other. */
  readonly anchorId: string;
  readonly text: string;
  /** Where it starts, in the world; it rises from here as it ages. */
  readonly position: Vec2;
  /**
   * Screen px it starts above `position`, to clear the texts already over
   * the same actor (#54). Screen px, as the text is (#456).
   */
  readonly lift: number;
  readonly colour: number;
  /**
   * `"light"` for weapon swings: smaller and fainter, so a stream of
   * them never drowns a skill's number (#160). `"critical"` for a
   * critical hit: larger and bold, so it stands out of that stream (#533).
   */
  readonly weight: "normal" | "light" | "critical";
  /**
   * Which end of the text sits on `position`: `"start"`, growing rightward,
   * as for most bodies; `"end"`, growing leftward, for an owned body whose
   * owner stands to its right, so it never lies over the owner (#5641).
   */
  readonly align: "start" | "end";
  /** Seconds of life remaining; the scene fades and removes it. */
  remainingSeconds: number;
}

export const FLOATING_TEXT_SECONDS = 1.2;
const FLOATING_TEXT_RISE_PER_SECOND = 24;
/** A 13px line of text, plus a pixel so neighbours never touch; screen px, as the rise is. */
export const FLOATING_TEXT_LINE = 14;
/** The most texts one actor carries at once; a steady stream would otherwise build a tower. */
export const FLOATING_TEXT_STACK = 4;

/** How far a floating text is above its `position` by now, screen px (#456). */
function floatingTextRise(text: FloatingText): number {
  const age = FLOATING_TEXT_SECONDS - text.remainingSeconds;
  return text.lift + FLOATING_TEXT_RISE_PER_SECOND * age;
}

/** Where a floating text is by now, in world y at camera `zoom`. */
export function floatingTextY(text: FloatingText, zoom: number): number {
  return text.position.y - screenPx(floatingTextRise(text), zoom);
}

/**
 * Where a new floating text starts so it covers none already over the
 * same actor (#54). Several hits landing together used to draw on one
 * spot as an unreadable smear. Each one that would overlap lifts the new
 * text a line above it, so a burst reads as a short column of numbers.
 *
 * Nothing, once the actor already carries `FLOATING_TEXT_STACK` texts:
 * the new one is dropped rather than stacked out of sight.
 *
 * @param zoom the camera's: texts are screen-sized (#456), so a line apart
 *   is screen px
 */
export function placeFloatingText(
  existing: readonly FloatingText[],
  incoming: FloatingText,
  zoom: number,
): FloatingText | undefined {
  const sameAnchor = existing.filter((text) => text.anchorId === incoming.anchorId);
  if (sameAnchor.length >= FLOATING_TEXT_STACK) {
    return undefined;
  }
  // In screen px, where the line is. Lowest first: lifting past one can
  // only reach those above it.
  const screenY = (text: FloatingText): number => floatingTextY(text, zoom) * zoom;
  const ys = sameAnchor.map(screenY).sort((a, b) => b - a);
  let y = screenY(incoming);
  for (const other of ys) {
    if (Math.abs(other - y) < FLOATING_TEXT_LINE) {
      y = other - FLOATING_TEXT_LINE;
    }
  }
  return { ...incoming, lift: incoming.lift + screenY(incoming) - y };
}

/**
 * Where an area skill landed (#5): a ring at its true radius in the
 * caster's side's colour, fading out (docs/art/art-direction.md).
 */
export interface AreaFlash {
  readonly id: number;
  readonly position: Vec2;
  readonly radius: number;
  readonly colour: number;
  /** Seconds of life remaining. */
  readonly remainingSeconds: number;
}

/** How long a flash takes to fade from full to nothing. */
export const AREA_FLASH_SECONDS = 0.4;

/** Every flash `dt` seconds older, the faded ones gone. */
export function decayAreaFlashes(flashes: readonly AreaFlash[], dt: number): AreaFlash[] {
  return flashes
    .map((flash) => ({ ...flash, remainingSeconds: flash.remainingSeconds - dt }))
    .filter((flash) => flash.remainingSeconds > 0);
}

/** A flash's opacity: 1 when it lands, 0 when it is gone. */
export function areaFlashAlpha(flash: AreaFlash): number {
  return Math.max(0, Math.min(1, flash.remainingSeconds / AREA_FLASH_SECONDS));
}

/**
 * A melee swing (#161): a 90° arc around the attacker, toward its target,
 * in the attacker's side's colour, fading out (docs/art/art-direction.md
 * "Swing flash"). It hugs the attacker, so it never reads as the target ring.
 * A melee attack skill's is a thick warm arc instead (#3292), the same for
 * both sides, held a little longer.
 */
export interface SwingFlash {
  readonly id: number;
  readonly kind: "swing" | "skill";
  /** The attacker's centre when it swung. */
  readonly centre: Vec2;
  /** The attacker's layer: the arc draws on its band, under that band's health bars (#3292). */
  readonly layer: number;
  /** Toward the target, in radians. */
  readonly angle: number;
  readonly radius: number;
  readonly colour: number;
  /** Your own swing, which gets an `ink` line along its outer edge. */
  readonly own: boolean;
  /** Seconds of life remaining. */
  readonly remainingSeconds: number;
}

/** A player's radius, as drawn: the ruleset's collision radius. */
export const ACTOR_RADIUS = 14;

/**
 * The target ring's radius past the body's edge (operator Q26), and its width:
 * it spans r + 8 … r + 10, clear of the weapon mark (r + 7.5) and the off-hand
 * mark (inside r + 7).
 */
export const TARGET_RING_OFFSET = 9;
export const TARGET_RING_WIDTH = 2;

/** A creature's (#1052), as drawn: the ruleset's `creatureRadius`. */
export const CREATURE_RADIUS = 10;

/**
 * Where a damage or heal number starts, from the body's centre: right of
 * the health bar, clear of the name ("Damage and heal numbers" in
 * docs/art/art-direction.md, #262). Here rather than with the other
 * floating-text constants, because it needs `ACTOR_RADIUS` declared first.
 */
export const FLOATING_TEXT_OFFSET_X = ACTOR_RADIUS + 4;
export const FLOATING_TEXT_OFFSET_Y = 8;

/** Short, so a dagger's rapid hits read as separate flashes, never a standing ring. */
export const SWING_FLASH_SECONDS = 0.12;
/** An attack skill's arc (#3292): long enough to read as a blow, not a swing. */
export const SKILL_ARC_SECONDS = 0.2;
/** Its colour, whatever the side, and its width, three times a swing's. */
export const SKILL_ARC_COLOUR = 0xff8a3d;
export const SKILL_ARC_WIDTH = 6;
/** Outside the body: the attacker's radius plus this. */
export const SWING_FLASH_GAP = 6;

/** Every swing `dt` seconds older, the faded ones gone. */
export function decaySwingFlashes(flashes: readonly SwingFlash[], dt: number): SwingFlash[] {
  return flashes
    .map((flash) => ({ ...flash, remainingSeconds: flash.remainingSeconds - dt }))
    .filter((flash) => flash.remainingSeconds > 0);
}

/**
 * A flash's opacity: 1 when it swings, 0 when it is gone; held whole under
 * `reducedMotion`. An attack skill's arc holds whole for its first half,
 * so its colour reads before it fades (#3292).
 */
export function swingFlashAlpha(flash: SwingFlash, reducedMotion: boolean): number {
  if (flash.kind === "swing") {
    return Math.max(0, Math.min(1, flash.remainingSeconds / SWING_FLASH_SECONDS));
  }
  if (reducedMotion) {
    return 1;
  }
  return Math.max(0, Math.min(1, (2 * flash.remainingSeconds) / SKILL_ARC_SECONDS));
}

/**
 * The Storm Beacon's strike (#2694): a jagged bolt from the beacon to the
 * body it hit, the same for both teams. It is what teaches the rule.
 */
export interface BeaconBolt {
  readonly id: number;
  readonly from: Vec2;
  readonly to: Vec2;
  /** Seconds of life remaining. */
  readonly remainingSeconds: number;
}

/** Long enough to follow back to the beacon; a strike comes every 2.5 s. */
export const BEACON_BOLT_SECONDS = 0.35;
const BEACON_BOLT_SEGMENTS = 8;
/** How far a joint strays sideways from the straight line. */
const BEACON_BOLT_JITTER = 14;

/** Every bolt `dt` seconds older, the faded ones gone. */
export function decayBeaconBolts(bolts: readonly BeaconBolt[], dt: number): BeaconBolt[] {
  return bolts
    .map((bolt) => ({ ...bolt, remainingSeconds: bolt.remainingSeconds - dt }))
    .filter((bolt) => bolt.remainingSeconds > 0);
}

export function beaconBoltAlpha(bolt: BeaconBolt): number {
  return Math.max(0, Math.min(1, bolt.remainingSeconds / BEACON_BOLT_SECONDS));
}

/**
 * The bolt's joints, ends exact. The zig-zag comes from its id, so a bolt
 * keeps its shape while it fades.
 */
export function beaconBoltPoints(bolt: Pick<BeaconBolt, "id" | "from" | "to">): Vec2[] {
  const dx = bolt.to.x - bolt.from.x;
  const dy = bolt.to.y - bolt.from.y;
  const length = Math.hypot(dx, dy) || 1;
  return Array.from({ length: BEACON_BOLT_SEGMENTS + 1 }, (_, joint) => {
    const along = joint / BEACON_BOLT_SEGMENTS;
    const side =
      joint === 0 || joint === BEACON_BOLT_SEGMENTS
        ? 0
        : (joint % 2 === 0 ? 1 : -1) *
          BEACON_BOLT_JITTER *
          (0.4 + 0.6 * Math.abs(Math.sin(bolt.id * 12.9898 + joint * 78.233)));
    return {
      x: bolt.from.x + dx * along - (dy / length) * side,
      y: bolt.from.y + dy * along + (dx / length) * side,
    };
  });
}

/**
 * Skill-made ground (#1087, #1105, #3283): a ward, a well, a storm or a
 * trap, in violet whoever owns it, its skill's icon at the centre.
 */
export interface RenderableGroundEffect {
  readonly id: number;
  readonly skillId: string;
  readonly position: Vec2;
  /** The layer it lies on (ADR-0051): drawn on that layer's deck. */
  readonly layer: number;
  readonly radius: number;
  /** Whom it reaches, relative to its owner. */
  readonly reach: GroundReach;
  /** Its owner's side, as the viewer reads it: the owner pip's colour. */
  readonly owner: "ally" | "enemy" | "third";
  /** It can hurt the viewer's side (`harmsViewer`): a dashed edge. */
  readonly dashed: boolean;
  /** The match clock it ends at, and how long it lasts in all. */
  readonly endsAt: number;
  readonly durationSeconds: number;
  /**
   * It came in the viewer's team's own trap list (#5583), not the ground
   * everyone sees: a trap still waiting, whose laid thing only its team may see.
   */
  readonly armed: boolean;
}

/**
 * `effect` as the arena draws it, for a viewer on `selfTeam`, or a
 * watcher, who reads sides as team 0's (`toArenaSnapshot`); `armed` if it
 * came in the team's own trap list.
 */
export function toRenderableGroundEffect(
  effect: GroundEffectSnapshot,
  selfTeam: number | undefined,
  armed: boolean,
): RenderableGroundEffect {
  const reach = groundReach(effect.skillId);
  const owner = teamSide(effect.team, selfTeam ?? 0);
  return {
    id: effect.id,
    skillId: effect.skillId,
    position: { x: effect.x, y: effect.y },
    layer: effect.layer,
    radius: effect.radius,
    reach,
    owner,
    dashed: harmsViewer(reach, owner, selfTeam === undefined),
    endsAt: effect.endsAt,
    durationSeconds: effect.durationSeconds,
    armed,
  };
}

/** How far a shrine's ring reaches round it, world units (#1199). */
export const SHRINE_RADIUS = 40;

/** A team's resurrection shrine on the ground (#1199), in its side's colour. */
export interface ArenaSnapshot {
  readonly actors: readonly RenderableActor[];
  readonly walls: readonly RenderableWall[];
  readonly structure: MapStructure;
  /** The map's resurrection shrines (#1199), their priests alive or not. */
  readonly shrines: readonly RenderableShrine[];
  /**
   * A Guild Battle's flags (#1225), or a Relic Run's relics (#1374), as
   * flags, wherever each is; `[]` on any other map.
   */
  readonly flags: readonly RenderableFlag[];
  /** A Guild Battle's flag stand (#1225); `undefined` on any other map. */
  readonly stand: RenderableStand | undefined;
  /** A Relic Run or King of the Hill altar (#1374, #1377); `undefined` on any other map. */
  readonly altar: RenderableAltar | undefined;
  /** Capture Points' shrines (#1378); `[]` on any other map. */
  readonly capturePoints: readonly RenderableCapturePoint[];
  /** The map's gates and their plates (#2691); `[]` on a map without them. */
  readonly gates: readonly RenderableGate[];
  /** The map's switches (#3025); `[]` on a map without them. */
  readonly switches: readonly RenderableSwitch[];
  /** The target ids of the switches still hidden (#4581), which `switches` leaves out. */
  readonly hiddenSwitches: readonly string[];
  /** The map's portals (#3030), on or off; `[]` on a map without them. */
  readonly teleports: readonly RenderableTeleport[];
  /**
   * The map's breakable walls (#3031), standing or crumbled; `[]` on a map
   * without them. A standing one is also among `walls`, which draw it.
   */
  readonly breakables: readonly RenderableBreakable[];
  /**
   * Each of the map's lifts (#3079), in its transitions' order: where it is
   * and how high; `[]` on a map without them.
   */
  readonly lifts: readonly RenderableLift[];
  readonly targetId: string | undefined;
  /** Weapon shots in flight (#161). */
  readonly projectiles: readonly RenderableProjectile[];
  /** Wards on the ground, oldest first (#1087), then your team's traps (#1105). */
  readonly groundEffects: readonly RenderableGroundEffect[];
  /** The match clock (`elapsedSeconds`), which projectiles fly against. */
  readonly clock: number;
  /**
   * The living body under the mouse cursor, whose name shows (#253), or
   * else the standing breakable wall (#3031), whose health bar shows.
   */
  readonly hoverId: string | undefined;
  /** The names key is held (Shift by default, #302): every name shows (#253). */
  readonly showAllNames: boolean;
  /**
   * Each drawn name tag's box (#2738), in world units, by actor id: while
   * `showAllNames`, a click on a name hits its actor.
   */
  readonly nameBoxes: ReadonlyMap<string, Rect>;
  /**
   * Every clickable the scene drew last frame (#3634), where it showed:
   * what a click or hover picks. Empty before the first frame.
   */
  readonly drawn: readonly DrawnClickable[];
  /** The foe your team has called (#443): a chevron over it. */
  readonly calledId: string | undefined;
  /** Your team's pings on the floor (#443). */
  readonly pings: readonly RenderablePing[];
  /** Your team's lines on the compass (#2391), oldest first; the arena does not draw them. */
  readonly strokes: readonly RenderableStroke[];
  /** Goals on the ground that only you see (#3221), such as the tutorial's walk mark. */
  readonly goals: readonly GoalMark[];
  /** Your spawn bubble while you are held in it before the start (#3909); `undefined` once started, or for a watcher. */
  readonly spawnBubble: SpawnBubble | undefined;
}

/** One segment of a line drawn on the compass (#2391), in world units. */
export interface RenderableStroke {
  readonly points: readonly Vec2[];
  /** Seconds left of it. */
  readonly remaining: number;
}

export const EMPTY_SNAPSHOT: ArenaSnapshot = {
  actors: [],
  walls: [],
  shrines: [],
  flags: [],
  structure: FLAT_STRUCTURE,
  stand: undefined,
  altar: undefined,
  capturePoints: [],
  gates: [],
  switches: [],
  hiddenSwitches: [],
  teleports: [],
  breakables: [],
  lifts: [],
  targetId: undefined,
  projectiles: [],
  groundEffects: [],
  clock: 0,
  hoverId: undefined,
  showAllNames: false,
  nameBoxes: new Map(),
  drawn: [],
  calledId: undefined,
  pings: [],
  strokes: [],
  goals: [],
  spawnBubble: undefined,
};

/** `snapshot` with your team's calls on it (#443). */
export function withCalls(snapshot: ArenaSnapshot, calls: CallsSnapshot): ArenaSnapshot {
  return {
    ...snapshot,
    calledId: calls.target?.targetId,
    pings: calls.pings.map((ping) => ({
      id: ping.id,
      position: { x: ping.x, y: ping.y },
      remaining: ping.remaining,
    })),
    strokes: calls.strokes.map((stroke) => ({
      points: stroke.points.map(([x, y]) => ({ x, y })),
      remaining: stroke.remaining,
    })),
  };
}

/**
 * Two hues, for two sides (docs/art/art-direction.md): `friend` blue and
 * `foe` red, which stay apart under every common colour-vision deficiency,
 * where the old green allies did not. You are drawn in your team's blue;
 * what marks you out is the ink rim the scene adds, not a hue of your own.
 * A three-team match's second foe is a lemon-lime: it stays apart from the
 * ally blue and the foe red under deuteranopia, protanopia and tritanopia
 * (simulated ΔE76 ≥ 45, #2755), and its tags carry a ◆ as well (`teamMark`).
 */
const TEAM_COLOURS: Record<RenderableActor["team"], number> = {
  self: FRIEND_COLOUR,
  ally: FRIEND_COLOUR,
  enemy: FOE_COLOUR,
  third: 0xf0ff40,
};

/**
 * The colour team `team` wears to someone on team `ours` (#2684): ours
 * the ally's, the lowest other team the enemy's, and a third team, if
 * any, yellow. A watcher sees from team 1's side, as the scoreboard does.
 */
export function teamSide(team: number, ours: number): "ally" | "enemy" | "third" {
  if (team === ours) {
    return "ally";
  }
  const firstFoe = ours === 0 ? 1 : 0;
  return team === firstFoe ? "enemy" : "third";
}

/** The glyph the third team's tags and rows carry, so colour is never the only cue (#2755). */
export const THIRD_TEAM_MARK = "◆";

/** `text` with the third team's ◆ before it; any other side's text as it is. */
export function markedForTeam(side: "ally" | "enemy" | "third" | "self", text: string): string {
  return side === "third" ? `${THIRD_TEAM_MARK} ${text}` : text;
}

/** Edges every living body, darker than the grid and walls, so no body blends into what it stands on. */
export const BODY_EDGE = 0x0b0f14;
/** A corpse's hollow circle, and the glyph inside it. */
export const DEAD_COLOUR = 0x4a5464;
/** An exploited corpse's circle and glyph (#466): darker than a fresh one. */
export const EXPLOITED_CORPSE_COLOUR = 0x262b33;

/** Colour lookup must stay total over the team union. */
export function teamColour(team: RenderableActor["team"]): number {
  return TEAM_COLOURS[team];
}

/** Record `actor` in `out` as drawn this frame (#3634): where it shows, lifted and eased. */
export function recordBody(out: DrawnClickable[], actor: RenderableActor, depth: number): void {
  const { x, y } = actor.position;
  const hit =
    actor.knockedDown && !actor.dead && actor.creatureLook === undefined
      ? { polygon: lyingHit(actor) }
      : { circle: { x, y, r: hitRadius(actor) } };
  out.push({ kind: "body", id: actor.id, hit, depth });
}

/**
 * Where on the ground the middle of `actor`'s lying figure is (#4286),
 * lying along `facing`: `LYING_PIVOT` stations behind its feet, `stretch`
 * times further as it tips over. The scene draws it here, and a click
 * finds it round here.
 */
export function lyingMiddle(actor: RenderableActor, facing: number, stretch: number): Vec2 {
  const back = LYING_PIVOT * STACK_STEP * actor.radius * stretch;
  return {
    x: actor.position.x - Math.cos(facing) * back,
    y: actor.position.y - Math.sin(facing) * back * VIEW_SQUASH,
  };
}

/** How many points each round end of a lying body's hit has. */
const LYING_HIT_CAP = 6;

/**
 * Where a click finds the knocked-down `actor` (#4286): a capsule of its
 * hit radius from its feet to its head, along the heading its figure is
 * drawn at, so the head and torso pick it as the feet do.
 */
export function lyingHit(actor: RenderableActor): readonly Vec2[] {
  const facing = bucketFacing(headingBucket(actor.facing));
  const feet = actor.position;
  const middle = lyingMiddle(actor, facing, 1);
  const head = { x: 2 * middle.x - feet.x, y: 2 * middle.y - feet.y };
  const along = Math.atan2(head.y - feet.y, head.x - feet.x);
  const r = hitRadius(actor);
  const cap = (centre: Vec2, from: number): Vec2[] =>
    Array.from({ length: LYING_HIT_CAP + 1 }, (_, at) => {
      const angle = from + (Math.PI * at) / LYING_HIT_CAP;
      return { x: centre.x + Math.cos(angle) * r, y: centre.y + Math.sin(angle) * r };
    });
  return [...cap(head, along - Math.PI / 2), ...cap(feet, along + Math.PI / 2)];
}

/**
 * What a click at `point` picks among what was drawn there (#3634): the
 * one on top among living bodies and the `objects` kinds. A body `under`
 * them (yours, #1299: you stand on the stand to plant) never hides them,
 * but is picked when nothing else is. With nothing living, an ally's
 * corpse is picked, so a resurrection has something to aim at (#812). A
 * foe's corpse never is.
 *
 * With `tagBoxes` (#2738: while Show names is held), a body is also hit
 * anywhere in the column from its name tag's top down to its drawn
 * body's bottom, as wide as the wider of the two. A body or object under
 * the point still wins; among columns, the nearest body centre does.
 *
 * With `slop` (#3781: a tap), a point that hits nothing, or only the body
 * `under`, takes the nearest living body or `objects` kind drawn within
 * `slop` world units of it, else the nearest ally's corpse. An exact hit
 * always beats one in the slop.
 */
export function clickableAt(
  snapshot: ArenaSnapshot,
  point: Vec2,
  {
    objects = [],
    under,
    tagBoxes,
    slop,
  }: {
    readonly objects?: readonly ClickableKind[];
    readonly under?: string | undefined;
    readonly tagBoxes?: ReadonlyMap<string, Rect> | undefined;
    readonly slop?: number | undefined;
  } = {},
): DrawnClickable | undefined {
  const actors = new Map(snapshot.actors.map((actor) => [actor.id, actor]));
  const living = (clickable: DrawnClickable): boolean =>
    clickable.kind === "body" && actors.get(clickable.id)?.dead === false;
  const allyCorpse = (clickable: DrawnClickable): boolean => {
    const actor = clickable.kind === "body" ? actors.get(clickable.id) : undefined;
    return actor?.dead === true && actor.team === "ally";
  };
  const { drawn } = snapshot;
  const over = (clickable: DrawnClickable): boolean =>
    (living(clickable) && clickable.id !== under) || objects.includes(clickable.kind);
  const exact =
    pickAt(drawn, point, over) ??
    inColumn(drawn, point, over, tagBoxes) ??
    pickAt(drawn, point, living) ??
    pickAt(drawn, point, allyCorpse) ??
    inColumn(drawn, point, allyCorpse, tagBoxes);
  if (slop === undefined || (exact !== undefined && exact.id !== under)) {
    return exact;
  }
  return (
    nearestWithin(drawn, point, slop, over) ??
    nearestWithin(drawn, point, slop, allyCorpse) ??
    exact
  );
}

/** The body `clickableAt` picks at `point`, nothing else: click-to-target (brief §5). */
export function actorAtPoint(
  snapshot: ArenaSnapshot,
  point: Vec2,
  tagBoxes?: ReadonlyMap<string, Rect>,
): RenderableActor | undefined {
  const hit = clickableAt(snapshot, point, { tagBoxes });
  return hit === undefined ? undefined : snapshot.actors.find((actor) => actor.id === hit.id);
}

/** An axis-aligned box, in world units. */
export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * The drawn body that `accepts` whose name-and-body column holds
 * `point`, nearest by body centre; nothing without `tagBoxes`, or for an
 * actor with no tag drawn (yourself).
 */
function inColumn(
  drawn: readonly DrawnClickable[],
  point: Vec2,
  accepts: (clickable: DrawnClickable) => boolean,
  tagBoxes: ReadonlyMap<string, Rect> | undefined,
): DrawnClickable | undefined {
  if (tagBoxes === undefined) {
    return undefined;
  }
  let best: DrawnClickable | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const clickable of drawn) {
    const tag = tagBoxes.get(clickable.id);
    const body = bodyBounds(clickable);
    if (tag === undefined || body === undefined || !accepts(clickable)) {
      continue;
    }
    const inside =
      point.x >= Math.min(tag.left, body.left) &&
      point.x <= Math.max(tag.right, body.right) &&
      point.y >= tag.top &&
      point.y <= body.bottom;
    const d = Vec.distance(body.centre, point);
    if (inside && d < bestDistance) {
      best = clickable;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * How far a drawn body reaches left, right and down, and its centre;
 * nothing for a wall's column, which no body is.
 */
function bodyBounds(clickable: DrawnClickable):
  | {
      readonly left: number;
      readonly right: number;
      readonly bottom: number;
      readonly centre: Vec2;
    }
  | undefined {
  const { hit } = clickable;
  if ("circle" in hit) {
    const { x, y, r } = hit.circle;
    return { left: x - r, right: x + r, bottom: y + r, centre: { x, y } };
  }
  if ("polygon" in hit) {
    const xs = hit.polygon.map((corner) => corner.x);
    const ys = hit.polygon.map((corner) => corner.y);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    return { left, right, bottom, centre: { x: (left + right) / 2, y: (top + bottom) / 2 } };
  }
  return undefined;
}

/** How much bigger a body in a form draws (#3229, docs/art/3191-skill-visuals.md). */
export const FORM_SCALE = 1.35;

/**
 * The radius a click finds `actor` within: a form draws the body bigger
 * (#3229) but targets it as before.
 */
export function hitRadius(actor: RenderableActor): number {
  return actor.formed ? actor.radius / FORM_SCALE : actor.radius;
}

/**
 * `snapshot` with whose names show this frame (#253): the body under
 * `pointer` (in world units, `undefined` once the cursor left the
 * arena), hit-tested like a click, so a foe's corpse is never picked, and
 * every name while `showAllNames`. Then a name is part of the hit
 * (#2738): `nameBoxes` are the tags the scene drew last frame, and
 * `drawn` what it drew to be picked (#3634): a switch or a breakable
 * wall drawn over a body is the one hovered.
 */
export function withNames(
  snapshot: ArenaSnapshot,
  pointer: Vec2 | undefined,
  showAllNames: boolean,
  nameBoxes: ReadonlyMap<string, Rect>,
  drawn: readonly DrawnClickable[],
): ArenaSnapshot {
  const picked = { ...snapshot, drawn };
  const hoverId =
    pointer === undefined
      ? undefined
      : clickableAt(picked, pointer, {
          objects: ["switch", "breakable"],
          tagBoxes: showAllNames ? nameBoxes : undefined,
        })?.id;
  return { ...picked, hoverId, showAllNames, nameBoxes };
}

/**
 * Whether `actor`'s name label is drawn (#253): only your target's, the
 * body's under the cursor, and everyone's while the names key is held. Eleven
 * pixel names over every body smeared together as soon as two stood
 * close. Never your own: the ink rim marks you.
 */
export function nameShown(snapshot: ArenaSnapshot, actor: RenderableActor): boolean {
  if (actor.team === "self") {
    return false;
  }
  return snapshot.showAllNames || actor.id === snapshot.targetId || actor.id === snapshot.hoverId;
}

/** A spirit's range ring's alpha (#3306): faint, and stronger while you target or hover it. */
export const SPIRIT_RING_ALPHA = 0.18;
export const SPIRIT_RING_FOCUS_ALPHA = 0.45;
export const SPIRIT_RING_WIDTH = 1.5;

/**
 * The alpha of a living spirit's range ring (#3306), a solid circle at
 * `auraRadius` on the ground under the bodies. Solid, because its area is
 * not a harmful ground effect, whatever it does. `undefined`, no ring, for
 * any other body, a dead spirit, and a spirit with no aura.
 */
export function spiritRingAlpha(
  snapshot: Pick<ArenaSnapshot, "targetId" | "hoverId">,
  actor: RenderableActor,
): number | undefined {
  if (!isSpiritLook(actor.creatureLook) || actor.dead || actor.auraRadius === undefined) {
    return undefined;
  }
  const focused = actor.id === snapshot.targetId || actor.id === snapshot.hoverId;
  return focused ? SPIRIT_RING_FOCUS_ALPHA : SPIRIT_RING_ALPHA;
}

/** Health as a 0..1 fraction, clamped — the shape a health bar needs. */
export function healthFraction(actor: RenderableActor): number {
  if (actor.maxHealth <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, actor.health / actor.maxHealth));
}

/** The cast bar's top, in world units above a living body's edge. */
const CAST_BAR_TOP = 19;
/** Screen px between a name and the cast bar, or a corpse's edge, under it (#456). */
const NAME_GAP_LIVING = 3;
const NAME_GAP_DEAD = 4;
/** A name label's height, screen px: its 11 px text (#456). */
export const NAME_LABEL_HEIGHT = 11;

/**
 * Where an actor's name label sits: its bottom edge, in world y (#53), at
 * camera `zoom`. The label is screen-sized (#456), so the gap under it is
 * screen px at every zoom.
 *
 * Clear of the cast bar whether or not one is showing, so a name does not
 * jump every time its owner starts casting. A corpse has no bars, so its
 * name sits just over the circle.
 */
export function nameLabelBottom(actor: RenderableActor, zoom: number): number {
  const { y } = actor.position;
  if (actor.dead) {
    return y - actor.radius - screenPx(NAME_GAP_DEAD, zoom);
  }
  return y - actor.radius - overheadRise(actor) - CAST_BAR_TOP - screenPx(NAME_GAP_LIVING, zoom);
}

/**
 * Whether `actor` is drawn as a stacked figure (ADR-0057, #4031): a living
 * body, on its feet or knocked down on its back (#4286). A creature and a
 * corpse stay flat.
 */
export function isStackedFigure(actor: RenderableActor): boolean {
  return !actor.dead && actor.creatureLook === undefined;
}

/**
 * How far over a flat body the health bar, the cast bar and badge, and
 * the name rise for `actor`: a figure's height and its glyph badge, so
 * they clear both (ADR-0057). 0 for a flat body.
 */
export function overheadRise(actor: RenderableActor): number {
  return standsAsFigure(actor) ? stackOverheadRise(actor.radius, figureTall(actor)) : 0;
}

/**
 * Whether `actor` stands as a figure with its glyph on a badge on top
 * (ADR-0057): a body, or a standing creature whose figure turns as a
 * body's does, the Ghostly Hero (#4171) or a minion (#4172), so its glyph
 * would hide it and its bar cut its head. A spirit wears none: a
 * nature spirit's wisp is its glyph, and a binding spirit's ghost
 * (#4428) has none, so a badge would only hide its pale head.
 */
export function wearsFigureBadge(actor: RenderableActor): boolean {
  return standsAsFigure(actor) && !isSpiritLook(actor.creatureLook);
}

/**
 * Whether `actor` stands as a figure its bars must clear: a body, or a
 * standing creature whose figure turns as a body's does.
 */
function standsAsFigure(actor: RenderableActor): boolean {
  if (actor.creatureLook === undefined) {
    return isStackedFigure(actor);
  }
  return (
    !actor.dead && !actor.knockedDown && (creatureStack(actor.creatureLook)?.headings ?? 0) > 1
  );
}

/**
 * How tall `actor` stands, px, for what rises up it (#4662): its figure,
 * or a flat body's disc.
 */
export function bodyTall(actor: RenderableActor): number {
  return isStackedFigure(actor) ? figureTall(actor) * actor.radius : actor.radius;
}

/** Each creature look's standing figure height, radii, once worked out. */
const creatureTalls = new Map<CreatureLook, number>();

/**
 * How tall `actor`'s figure stands, radii: a body's standing
 * height, or lying on its back, as high as its head lies (#4286); or its
 * creature's own (#4172), a body's for one a character definition draws (#5191).
 */
export function figureTall(actor: RenderableActor): number {
  const look = actor.creatureLook;
  if (look === undefined) {
    return actor.knockedDown ? LYING_LIFTS * STACK_STEP : STACK_HEIGHT;
  }
  let tall = creatureTalls.get(look);
  if (tall === undefined) {
    tall = CREATURE_DEFINITIONS.has(look)
      ? STACK_HEIGHT
      : stackLifts(creatureSlices(look, "stand") ?? []) * STACK_STEP;
    creatureTalls.set(look, tall);
  }
  return tall;
}

/** The shield: an arc on the body's centre, 45° to 105° left of the facing, at r + 3.5 (#275). */
const SHIELD_FROM = (45 * Math.PI) / 180;
const SHIELD_TO = (105 * Math.PI) / 180;
/** The focus: a ring of radius 1.75 centred 75° left of the facing, at r + 3.5 (#275). */
export const FOCUS_ANGLE = (75 * Math.PI) / 180;
const FOCUS_RADIUS = 1.75;
/** Both off-hand marks' centrelines sit this far past the body's edge. */
const OFFHAND_REACH = 3.5;

/**
 * The off-hand mark (#276, docs/art/art-direction.md "Player mark"), cased
 * like the weapon mark: an `edge` stroke `casing` px wide under an `ink`
 * stroke `core` px wide, both along the same centreline.
 */
export type OffhandMarkLayout =
  /** The shield: a circular arc on the body's centre, clockwise from `from` to `to`. */
  | {
      readonly kind: "arc";
      readonly x: number;
      readonly y: number;
      readonly radius: number;
      readonly from: number;
      readonly to: number;
      readonly casing: number;
      readonly core: number;
    }
  /** The focus: a small ring off the body. */
  | {
      readonly kind: "ring";
      readonly x: number;
      readonly y: number;
      readonly radius: number;
      readonly casing: number;
      readonly core: number;
    };

/**
 * The off-hand mark of a body of radius `r` at (`x`, `y`), facing `facing`
 * radians, on its left: in screen coordinates, y down, that is the facing
 * minus the angle. `undefined` for no off-hand: nothing to draw.
 */
export function offhandMarkLayout(
  x: number,
  y: number,
  r: number,
  facing: number,
  offhandId: OffhandId | undefined,
): OffhandMarkLayout | undefined {
  switch (offhandId) {
    case undefined:
      return undefined;
    case "shield":
      return {
        kind: "arc",
        x,
        y,
        radius: r + OFFHAND_REACH,
        from: facing - SHIELD_TO,
        to: facing - SHIELD_FROM,
        casing: 5,
        core: 3,
      };
    case "focus": {
      const angle = facing - FOCUS_ANGLE;
      return {
        kind: "ring",
        x: x + Math.cos(angle) * (r + OFFHAND_REACH),
        y: y + Math.sin(angle) * (r + OFFHAND_REACH),
        radius: FOCUS_RADIUS,
        casing: 3,
        core: 1.5,
      };
    }
  }
}

/** Between the glyph and the name. */
const PROFESSION_GLYPH_GAP = 2;

/** A player's signet on its name plate (#2805), screen px, and the gap after it. */
export const NAMEPLATE_SIGNET_SIZE = 16;
const NAMEPLATE_SIGNET_GAP = 2;
/** After a name's lead (#3252), screen px: a space's width in the plate's 11 px Alegreya Sans, rounded up. */
const NAMEPLATE_LEAD_GAP = 3;

/** The arena's texture for `bits`' signet (#2805), one per bits. */
export function signetTextureKey(bits: number): string {
  return `signet-${String(bits)}`;
}

/**
 * Where a name, its profession glyph, its lead and its signet go: centre
 * x of each, and their shared bottom, in world units.
 */
export interface NameplateLayout {
  /** `undefined`: the actor has no profession, so no glyph. */
  readonly glyphX: number | undefined;
  /** `undefined`: the name has no lead (#3252). */
  readonly leadX: number | undefined;
  /** `undefined`: no signet drawn (#2805), and no gap left for one. */
  readonly signetX: number | undefined;
  readonly textX: number;
  readonly bottom: number;
}

/**
 * Lay out an actor's name, the glyph before it (#281), its lead after
 * the glyph (#3252) and its signet just left of the name (#2805): all
 * centred together on the body, so a long name pushes the others left
 * with it, and all sit on `nameLabelBottom`. Each is screen-sized (#456), so their widths are
 * screen px, laid out in world units at `zoom`.
 *
 * @param textWidth the label's measured width, screen px, never a
 *   character count: a name can be any script (#192)
 * @param signetDrawn whether the actor's signet texture is ready to draw;
 *   until it is, the plate leaves no gap for one
 * @param leadWidth the lead's measured width, screen px; 0 for none
 */
export function nameplateLayout(
  actor: RenderableActor,
  textWidth: number,
  zoom: number,
  signetDrawn: boolean,
  leadWidth = 0,
): NameplateLayout {
  const bottom = nameLabelBottom(actor, zoom);
  const { x } = actor.position;
  const glyph = screenPx(PROFESSION_GLYPH_SIZE, zoom);
  const glyphRun =
    actor.profession === undefined ? 0 : glyph + screenPx(PROFESSION_GLYPH_GAP, zoom);
  const signet = screenPx(NAMEPLATE_SIGNET_SIZE, zoom);
  const withSignet = signetDrawn && actor.signet !== undefined;
  const signetRun = withSignet ? signet + screenPx(NAMEPLATE_SIGNET_GAP, zoom) : 0;
  const lead = screenPx(leadWidth, zoom);
  const leadRun = leadWidth > 0 ? lead + screenPx(NAMEPLATE_LEAD_GAP, zoom) : 0;
  const text = screenPx(textWidth, zoom);
  const left = x - (glyphRun + leadRun + signetRun + text) / 2;
  return {
    glyphX: actor.profession === undefined ? undefined : left + glyph / 2,
    leadX: leadWidth > 0 ? left + glyphRun + lead / 2 : undefined,
    signetX: withSignet ? left + glyphRun + leadRun + signet / 2 : undefined,
    textX: left + glyphRun + leadRun + signetRun + text / 2,
    bottom,
  };
}

/**
 * The box an actor's drawn name tag covers (#2738): glyph, lead, signet
 * and label laid out by `nameplateLayout`, as tall as the tallest. World
 * units, so the hit it makes does not change with zoom.
 *
 * @param textWidth the label's width, screen px, as `nameplateLayout`'s
 * @param textHeight its height, screen px
 * @param leadWidth the lead's width, screen px, as `nameplateLayout`'s
 */
export function nameTagBox(
  actor: RenderableActor,
  textWidth: number,
  textHeight: number,
  zoom: number,
  signetDrawn: boolean,
  leadWidth = 0,
): Rect {
  const layout = nameplateLayout(actor, textWidth, zoom, signetDrawn, leadWidth);
  const text = screenPx(textWidth, zoom);
  const right = layout.textX + text / 2;
  const left =
    layout.glyphX !== undefined
      ? layout.glyphX - screenPx(PROFESSION_GLYPH_SIZE, zoom) / 2
      : layout.leadX !== undefined
        ? layout.leadX - screenPx(leadWidth, zoom) / 2
        : layout.signetX !== undefined
          ? layout.signetX - screenPx(NAMEPLATE_SIGNET_SIZE, zoom) / 2
          : layout.textX - text / 2;
  const height = screenPx(
    Math.max(
      textHeight,
      layout.glyphX === undefined ? 0 : PROFESSION_GLYPH_SIZE,
      layout.signetX === undefined ? 0 : NAMEPLATE_SIGNET_SIZE,
    ),
    zoom,
  );
  return { left, top: layout.bottom - height, right, bottom: layout.bottom };
}

/** The primary profession's glyph inside the body (#1037, Q105 B), world units. */
export const BODY_GLYPH_SIZE = 13;
export const BODY_GLYPH_ALPHA = 0.6;

/**
 * A creature's kind glyph (#1162): the study's glyph scale (0.95) over the
 * icon's 14-unit box, at `CREATURE_RADIUS`, scaled with the drawn radius.
 * Opaque, as the study draws it.
 */
export const CREATURE_GLYPH_SIZE = 13.3;
/** A Ghostly Hero's glyph (#1377): the priest's, pale, until its own is drawn. */
export const GHOST_GLYPH_TINT = 0xdfe8f2;

/** What a body glyph shows: its primary profession, or a creature's kind (#1162). */
export type BodyGlyph =
  | { readonly kind: "profession"; readonly profession: ProfessionId }
  | { readonly kind: "creature"; readonly look: CreatureLook };

export interface BodyGlyphLayout {
  readonly glyph: BodyGlyph;
  readonly x: number;
  readonly y: number;
  /** World units, square. */
  readonly size: number;
  /** Tint colour and alpha: edge at 60 % alive, dead grey at 1 on a corpse. */
  readonly tint: number;
  readonly alpha: number;
}

/**
 * The glyph inside `actor`'s body (#1037): upright, centred, a dark mark
 * on the team colour, under the weapon mark. World sized, so it scales
 * with the body at every zoom. A player's is its primary profession's: on
 * the badge on top of its figure, opaque, in its secondary profession's
 * colour or pale with none (#4506), standing (ADR-0057) or lying on its
 * back (#4286); a creature's
 * is its kind's (#1162), opaque, and its shape never lies down; a
 * Ghostly Hero's on its badge as a player's, its figure being a body's
 * (#4171), and pale when knocked down (#1377). A corpse greys it.
 *
 * `undefined`: neither a profession nor a creature, so no glyph; and a
 * living spirit, whose wisp is its glyph and whose core it would hide (#3306).
 */
export function bodyGlyphLayout(actor: RenderableActor): BodyGlyphLayout | undefined {
  if (isSpiritLook(actor.creatureLook) && !actor.dead) {
    return undefined;
  }
  const creature = actor.creatureLook !== undefined;
  const glyph: BodyGlyph | undefined =
    actor.creatureLook !== undefined
      ? { kind: "creature", look: actor.creatureLook }
      : actor.profession !== undefined
        ? { kind: "profession", profession: actor.profession }
        : undefined;
  if (glyph === undefined) {
    return undefined;
  }
  const { x, y } = actor.position;
  // A creature's glyph grows with its drawn radius (#2047).
  const size = creature ? (CREATURE_GLYPH_SIZE * actor.radius) / CREATURE_RADIUS : BODY_GLYPH_SIZE;
  if (actor.dead) {
    return {
      glyph,
      x,
      y,
      size,
      tint: actor.exploited ? EXPLOITED_CORPSE_COLOUR : DEAD_COLOUR,
      alpha: 1,
    };
  }
  if (wearsFigureBadge(actor)) {
    // On its badge on top of the figure, on the dark disc (ADR-0057): the
    // shape says the primary, the colour the secondary (#4506).
    return {
      glyph,
      x,
      y: y - stackBadge(actor.radius, figureTall(actor)).rise,
      size,
      tint: professionGlyphTint(actor.secondaryProfession),
      alpha: 1,
    };
  }
  return {
    glyph,
    x,
    y,
    size,
    tint: actor.creatureLook === "ghostly-hero" ? GHOST_GLYPH_TINT : BODY_EDGE,
    alpha: creature ? 1 : BODY_GLYPH_ALPHA,
  };
}

/** `decks` as a structure holds them (#3068): those standing, and the switched ones that are down. */
export function placedDecks(decks: readonly MapDeck[]): Pick<MapStructure, "decks" | "downDecks"> {
  return {
    decks: decks.filter(({ switched }) => switched === null || switched.up),
    downDecks: decks.filter(({ switched }) => switched !== null && !switched.up),
  };
}
