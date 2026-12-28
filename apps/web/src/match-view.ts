import type { DeckFootprint, FlagField, RelicField, Segment, Vec2 } from "@vibewars/game-core";
import {
  ELITE_ZAISHEN_MAP,
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  SKILL_BAR_SLOTS,
  polygonSides,
  sightOn,
  teamBubble,
  wallsByLayer,
} from "@vibewars/game-core";
import { allWallSegments } from "@vibewars/game-maps/geometry";
import {
  matchBreakables,
  matchGates,
  matchLayers,
  matchSwitchedDecks,
} from "@vibewars/game-maps/layers";
import type { MapShrine } from "@vibewars/game-maps/match-fields";
import type { GateLook, MapData } from "@vibewars/game-maps/schema";
import type {
  BreakableDescriptor,
  GateDescriptor,
  MapDescriptor,
  WallDescriptor,
  WireDeck,
  WireMatchChart,
} from "@vibewars/game-protocol";
import { parseWireEnded } from "@vibewars/game-protocol";
import { barRanks, slotRecharges } from "@vibewars/game-session";
import type {
  CombatMessage,
  MatchConnection,
  MatchSnapshot,
  ObserverConnection,
  ConnectionState,
  PlayerSnapshot,
} from "@vibewars/game-session";

import { attachMatchSounds } from "./audio/match-sounds.js";
import { worldPlacesOf } from "./audio/world-places.js";
import { onGlobalMute, setGlobalMute } from "./audio/global-mute.js";
import { soundPlayer } from "./audio/sound-player.js";
import { ownLook, seenCosmetics } from "./cosmetics/view.js";
import { t } from "./i18n/index.js";
import { attackKeyIntents, escapeIntent } from "./input/attack-key.js";
import { createDoubleClick } from "./input/double-click.js";
import { attachKeyboardMoveInput } from "./input/keyboard-move.js";
import { loadLayoutLabeller } from "./input/key-labels.js";
import { WEAPON_SET_ACTIONS, actionForEvent, isShiftedPlain } from "./input/keymap.js";
import { loadKeymap } from "./input/keymap-preference.js";
import {
  calledTargetIntent,
  callTargetCall,
  followPick,
  longPressIntents,
  middleClickAction,
  pingCall,
  primaryClickIntents,
  secondaryClickIntents,
  tapIntents,
} from "./input/mouse-intents.js";
import { attachNameReveal } from "./input/name-reveal.js";
import {
  closestTarget,
  createFollowing,
  nextTabTarget,
  selfTargetIntent,
} from "./input/tab-target.js";
import { skillSlotForKeyDown } from "./input/skill-keys.js";
import { weaponSetIntent } from "./input/weapon-set-keys.js";
import { attachMatchMusic } from "./music/match-music.js";
import { music } from "./music/play-music.js";
import { TRACKS } from "./music/tracks/index.js";
import {
  ACTOR_RADIUS,
  EMPTY_SNAPSHOT,
  withCalls,
  withNames,
  teamColour,
  teamSide,
  toRenderableGroundEffect,
  type ArenaSnapshot,
  type RenderableBreakableWall,
  type RenderableDoor,
  type RenderableWall,
  type MapStructure,
  placedDecks,
  FLAT_STRUCTURE,
  FORM_SCALE,
} from "./render/arena-snapshot.js";
import { attackCastOf, spellCastOf } from "./render/attack-clock.js";
import { CREATURE_ARMS } from "./render/creature-arms.js";
import { groundRequest } from "./render/texture-pack/ground-request.js";
import { CREATURE_DRAWN_RADIUS } from "./render/creature-shape.js";
import type { GoalMark } from "./render/goal-mark.js";
import { spawnBubbleContact, type SpawnBubble } from "./render/spawn-bubble.js";
import type { TutorialProp } from "./render/tutorial-props.js";
import type { SwitchTarget } from "./render/switch-link.js";
import { frameTiming, snapshotCadence } from "./render/frame-timing.js";
import { conditionCues } from "./render/body-conditions.js";
import { bodyFlags } from "./render/body-rings.js";
import { cursedBy } from "./render/ground-effect-look.js";
import { ashCape } from "./render/body-painter.js";
import { capeLook } from "./render/cape-shape.js";
import { castBadgeType } from "./render/cast-badge.js";
import { renderableBreakables, type BreakableTarget } from "./render/breakable-objects.js";
import { NoWebGlError, createArenaViewport, type ArenaViewport } from "./render/arena-viewport.js";
import { attachFollowCamera, type CameraLook } from "./render/follow-camera.js";
import { showCombatFeedback } from "./render/combat-feedback.js";
import { isSpellShot, projectileSprite } from "./render/projectiles.js";
import {
  createHud,
  describeRefusal,
  flashMessage,
  flashTargetCast,
  renderLeave,
  attachHudMenu,
  attachWarmup,
  renderKeyLabels,
  renderMute,
  refreshSkillBar,
  objectiveScoreToast,
  placeEnd,
  ghostLeaderToast,
  ghostNameplate,
  renderSkillBar,
  standBoostToast,
  updateFollowed,
  updateFollowedBar,
  updateHud,
  updateRecharges,
  type HudWarmup,
} from "./ui/hud.js";
import { labelWeaponSets, renderWeaponSets, weaponSetSlots } from "./ui/weapon-set-slots.js";
import {
  fileMap,
  mapFlagField,
  mapMode,
  mapAltarLayer,
  mapRelicField,
  mapShrines,
  mapStructure,
} from "./net/maps.js";
import {
  renderableCapturePoints,
  renderableGates,
  hiddenSwitches,
  renderableSwitches,
  renderableTeleports,
  renderableBundles,
  renderableStand,
  renderableAltar,
  renderableShrines,
} from "./render/flag-objects.js";
import { compassReach, createCompass } from "./ui/compass.js";
import {
  groundFailedNotice,
  noWebGlNotice,
  replayLoadingNotice,
  watchingNotice,
} from "./ui/arena-notice.js";
import { attachFullscreenButton, fullscreenTarget } from "./ui/fullscreen.js";
import { attachHelpWindow, isHelpOpen } from "./ui/help-screen.js";
import { attachJukeboxPopover } from "./ui/jukebox.js";
import { attachOptionsWindow, isOptionsWindowOpen } from "./ui/options-screen.js";
import type { OptionsOwner } from "./ui/options-sections.js";
import { createPartyWindow } from "./ui/party-window.js";
import {
  attachReconnectCountdown,
  holdUntilDrawn,
  mountReconnectOverlay,
} from "./ui/reconnect-overlay.js";
import { chartRoster, chartUsable, renderMatchCharts } from "./ui/match-charts.js";
import { renderSummary, summaryTables, type SummaryTable } from "./ui/match-summary.js";
import { flashSlot, slotFlashes } from "./ui/skill-slot-state.js";
import { createReplayBar } from "./ui/replay-bar.js";
import type { ReplayConnection } from "./replay/replay-connection.js";
import type { ReplaySpeed } from "./replay/replay-player.js";
import { endLineSetter, type EndLine } from "./ui/end-line.js";
import { captureEvents, captureTarget, exposeCaptureState, ownEvent } from "./capture-events.js";
import { captureClock, now } from "./capture-clock.js";
import { setToastHost, toast } from "./ui/kit.js";
import { signedText } from "./ui/player-label.js";
import { watchVisualViewport } from "./ui/visual-viewport.js";
import type { MatchRecordFields } from "./storage/match-history.js";

/** A phone, as styles.css's phone blocks tell it (#4754). */
const PHONE_CHAT_QUERY = "(pointer: coarse) and ((width <= 30rem) or (height <= 30rem))";
/** A phone's open chat box at its narrowest, rem, as styles.css sets it (#4754). */
const PHONE_CHAT_REM = 18;
/** The skill bar of a replay's player whose own has not come yet (#6135). */
const NO_SKILLS: readonly null[] = Array.from({ length: SKILL_BAR_SLOTS }, () => null);

/**
 * The in-match view: a Phaser viewport for the arena plus the DOM HUD,
 * wired to a live match connection.
 *
 * Owns its own teardown so the app shell can leave a match and come back
 * without leaking a Phaser game, a socket, or a keyboard listener.
 */

export interface MatchViewCallbacks {
  readonly onLeave: () => void;
  /** Leave Queue in ☰ during a warmup (#4416); a match that is never one has none. */
  readonly onLeaveQueue?: () => void;
  /** Surfaces connection trouble so the shell can tell the player. */
  readonly onConnectionChange?: (state: ConnectionState) => void;
  /** Once, on the first snapshot of the match finished (#881): how it ended for this player. */
  readonly onFinished?: (outcome: MatchOutcome) => void;
}

/** How a match ended, as `describeOutcome` reads it; `selfTeam` is undefined for a spectator. */
/**
 * Whether a finished match's outcome is all here: the Elite Zaishen
 * Battle's clock (#2692) comes on the `ended`, which can land a frame
 * after the snapshot that says "finished".
 */
export function outcomeArrived(mapId: string, match: Pick<MatchSnapshot, "summary">): boolean {
  return mapId !== ELITE_ZAISHEN_MAP || match.summary !== undefined;
}

export interface MatchOutcome {
  readonly winningTeam: number | undefined;
  readonly endReason: string | undefined;
  readonly selfTeam: number | undefined;
  /** Each team's, on a Guild Battle (#1226); `[]` on any other. */
  readonly aggression: readonly number[];
  /** This player's morale at the end (#2686), in percent; 0 for a spectator. */
  readonly selfMorale: number;
  /** Seconds on the Elite Zaishen Battle's clock (#2692); `undefined` in any other match. */
  readonly clearSeconds: number | undefined;
}

/**
 * Where the match comes from: a seat in a lobby's match over its
 * transport, or watching it from no team (#480), with no skill bar and
 * nothing to send. A watcher's `selfSessionId` is its own in the lobby,
 * which no body in the match has. A `tutorial` (#3221) lists only its
 * `party`, shows no scoreboard, and lays its `goals` on the ground.
 */
export type MatchViewOptions =
  | {
      readonly kind: "play";
      readonly connect: () => Promise<MatchConnection>;
      /** A ranked match (#3680), whose leave question says it counts as a loss. */
      readonly ranked: boolean;
      /**
       * A page back from a reload (#4329): the shell's rejoin overlay is up
       * until `firstSnapshot`, so this view says nothing of the link before.
       */
      readonly rejoining?: boolean;
      /**
       * Scenery the tutorial lays on the map (#3326), such as a sleeping
       * guard, and on its front (#4553), the blessing's rings.
       */
      readonly props?: () => readonly TutorialProp[];
      readonly tutorial?: {
        readonly party: readonly string[];
        readonly goals: () => readonly GoalMark[];
        /** Each press of the `target-called` key while the team has a call (#3331). */
        readonly onCalledTargeted: () => void;
        /** The relic the tutorial's simulation runs (#4631), which no map file declares. */
        readonly relicField?: RelicField | undefined;
      };
    }
  | {
      readonly kind: "observe";
      readonly selfSessionId: string;
      readonly connect: () => Promise<ObserverConnection>;
    }
  | {
      /** A kept replay (#6133), watched as a match is, from the body of who kept it. */
      readonly kind: "replay";
      readonly selfId: string;
      readonly connect: () => Promise<ReplayConnection>;
    };

/**
 * The match as the view draws it, played or watched (#480). `seat` is a
 * player's own connection, for everything a body of its own sends and
 * has; a watcher has none, and its match is `undefined` until the first
 * delayed snapshot comes.
 */
interface ViewedMatch {
  readonly map: MapDescriptor;
  readonly timeLimitSeconds: number | null;
  readonly selfSessionId: string;
  readonly seat: MatchConnection | undefined;
  /** A replay's playback (#6133); `undefined` for a match that is running. */
  readonly replay: ReplayConnection | undefined;
  /** How far behind the match this is, s: 0 for a seat. */
  readonly delaySeconds: number;
  getSnapshot(): MatchSnapshot | undefined;
  onCombat(handler: (message: CombatMessage) => void): void;
  /** A watcher is never reconnecting: its host gone, it is lost. */
  onConnectionChange(handler: (state: ConnectionState) => void): void;
  disconnect(): Promise<void>;
}

async function viewedMatch(options: MatchViewOptions): Promise<ViewedMatch> {
  if (options.kind === "play") {
    const seat = await options.connect();
    return {
      map: seat.map,
      timeLimitSeconds: seat.timeLimitSeconds,
      selfSessionId: seat.selfSessionId,
      seat,
      replay: undefined,
      delaySeconds: 0,
      getSnapshot: () => seat.getSnapshot(),
      onCombat: (handler) => {
        seat.onCombat(handler);
      },
      onConnectionChange: (handler) => {
        seat.onConnectionChange(handler);
      },
      disconnect: () => seat.disconnect(),
    };
  }
  const replay = options.kind === "replay" ? await options.connect() : undefined;
  const watched = options.kind === "observe" ? await options.connect() : replay;
  if (watched === undefined) {
    throw new Error("nothing to watch");
  }
  // No body in the match has it: a replay's own player is only whom it follows first.
  const selfSessionId = options.kind === "observe" ? options.selfSessionId : "";
  return {
    map: watched.map,
    timeLimitSeconds: watched.timeLimitSeconds,
    selfSessionId,
    seat: undefined,
    replay,
    delaySeconds: watched.delaySeconds,
    getSnapshot: () => {
      const snapshot = watched.getSnapshot();
      // Seen from no body: the spectator's view every part already has.
      // A watcher is sent no team's traps.
      return snapshot === undefined ? undefined : { ...snapshot, selfSessionId, traps: [] };
    },
    onCombat: (handler) => {
      watched.onCombat(handler);
    },
    onConnectionChange: (handler) => {
      watched.onConnectionChange(handler);
    },
    disconnect: () => watched.disconnect(),
  };
}

export interface MatchView {
  /** The match summary's tables once the host has sent them (#1057), for the queue screen. */
  summary(): readonly SummaryTable[] | undefined;
  /** The match's charts once the host has sent them all (#3564), for the queue screen. */
  chart(): WireMatchChart | undefined;
  /**
   * What Match history keeps of it (#3848), once the host's `ended` has
   * come: `undefined` before, and for a watcher or the tutorial.
   */
  record(): MatchRecordFields | undefined;
  /** Shows `line` over the result, or none. */
  setEndLine(line: EndLine | undefined): void;
  /** A warmup (#3899) as ☰ shows it (#4416), kept up until set to none. */
  setWarmup(warmup: HudWarmup | undefined): void;
  /** What the camera shows (#3222), or nothing before its first frame or without a canvas. */
  camera(): CameraLook | undefined;
  /** One splash on the water at `at` on `layer` (#4584), the tutorial's wash; none without a canvas. */
  splash(at: Vec2, layer: number): void;
  /** Settles once a snapshot of the match from the host is drawn (#4329); a seat's own body is in it. */
  firstSnapshot(): Promise<void>;
  dispose(): Promise<void>;
}

/** `wall` on `layer`, as one rock when `rock` (#4379): a gate or a breakable never is. */
export function toRenderableWall(
  wall: WallDescriptor,
  layer: number,
  rock = false,
): RenderableWall {
  const marked = rock ? { rock: true as const } : {};
  return wall.kind === "rect"
    ? {
        kind: "rect",
        x: wall.x,
        y: wall.y,
        width: wall.width,
        height: wall.height,
        layer,
        ...marked,
      }
    : { kind: "polygon", points: wall.points, layer, ...marked };
}

/**
 * The map's structure with its switched decks (#3068) as `decks` say
 * they stand, one object per combination, so the map layer redraws only
 * when a deck goes down or a floor cracks further.
 */
export function switchedStructure(
  structure: MapStructure,
): (decks: readonly WireDeck[]) => MapStructure {
  const known = new Map<string, MapStructure>();
  return (decks) => {
    const key = decks.map(({ up, cracks }) => `${up ? "u" : "d"}${String(cracks)}`).join("/");
    let set = known.get(key);
    if (set === undefined) {
      const all = [...structure.decks, ...structure.downDecks];
      set = {
        ...structure,
        ...placedDecks(
          all.map((deck) => {
            const state = deck.switched === null ? undefined : decks[deck.switched.at];
            return deck.switched === null || state === undefined
              ? deck
              : { ...deck, switched: { ...deck.switched, ...state } };
          }),
        ),
      };
      known.set(key, set);
    }
    return set;
  };
}

/**
 * The deck footprints that hide one layer from another (#4836, ADR-0051),
 * for how `decks` say the switched ones stand: the simulation's own list,
 * so the skill bar's hint and the host's refusal agree. A map the client
 * has no file for has none.
 */
export function sightDecks(
  map: MapData | undefined,
): (decks: readonly WireDeck[]) => readonly DeckFootprint[] {
  if (map === undefined) {
    return () => [];
  }
  const all = matchLayers(map).decks;
  const switched = matchSwitchedDecks(map);
  const known = new Map<string, readonly DeckFootprint[]>();
  return (decks) => {
    const key = decks.map(({ up }) => (up ? "u" : "d")).join("");
    let standing = known.get(key);
    if (standing === undefined) {
      const down = new Set(
        switched.filter((_, at) => decks[at]?.up === false).map(({ deck }) => deck),
      );
      standing = all.filter((_, at) => !down.has(at));
      known.set(key, standing);
    }
    return standing;
  };
}

/**
 * What stops sight on each layer for how the gates and breakable walls
 * stand (#4974): game-core's `wallsByLayer`, built as the host builds it,
 * so the skill bar's hint tests only the caster's layer's walls, as the
 * host's refusal does. Pick a layer's with `sightOn`. A map the client has
 * no file for has none, and the hint falls back to every wall.
 */
export function sightWalls(
  map: MapData | undefined,
): (open: readonly boolean[], health: readonly number[]) => readonly (readonly Segment[])[] {
  if (map === undefined) {
    return () => [];
  }
  const layers = matchLayers(map);
  const gates = matchGates(map);
  const breakables = matchBreakables(map);
  const outlineEdge = polygonSides(layers.outline?.polygon ?? []);
  const known = new Map<string, readonly (readonly Segment[])[]>();
  return (open, health) => {
    const now = {
      gates: gates.map((gate, at) => ({ ...gate, open: open[at] === true })),
      breakables: breakables.map((breakable, at) => ({
        ...breakable,
        health: health[at] ?? breakable.maxHealth,
      })),
    };
    const key = `${now.gates.map((gate) => (gate.open ? "o" : "c")).join("")}/${now.breakables.map(({ health }) => (health > 0 ? "s" : "r")).join("")}`;
    let byLayer = known.get(key);
    if (byLayer === undefined) {
      byLayer = wallsByLayer(
        {
          layerWalls: layers.walls,
          ground: layers.ground,
          outlineEdge,
          outlineBlocksSight: layers.outline?.blocksSight === true,
          ...now,
        },
        true,
      );
      known.set(key, byLayer);
    }
    return byLayer;
  };
}

/**
 * What blocks the eye and the compass for how the gates and breakable
 * walls stand (#2691, #3031): the map's walls, every closed stone gate's
 * and every standing breakable wall's, one array per combination, so the
 * map layer redraws only when a gate moves or a wall falls. A
 * closed energy barrier is none of them: sight passes it, and it draws
 * as a curtain of its own.
 */
export function gateWalls(
  gates: readonly GateDescriptor[],
  gateLayers: readonly number[],
  gateLooks: readonly GateLook[],
  walls: readonly RenderableWall[],
  segments: readonly Segment[],
  breakables: readonly BreakableDescriptor[],
): (
  open: readonly boolean[],
  health: readonly number[],
) => {
  walls: readonly RenderableWall[];
  segments: readonly Segment[];
} {
  const known = new Map<string, ReturnType<ReturnType<typeof gateWalls>>>();
  return (open, health) => {
    const up = breakables.map(({ maxHealth }, at) => (health[at] ?? maxHealth) > 0);
    const key = `${gates.map((_, at) => (open[at] === true ? "o" : "c")).join("")}/${up.map((stands) => (stands ? "s" : "r")).join("")}`;
    let set = known.get(key);
    if (set === undefined) {
      const shut = gates.flatMap((gate, at) =>
        open[at] === true || gate.blocks !== "all" ? [] : [{ gate, at }],
      );
      const doors: RenderableDoor[] = shut.map(({ gate, at }) => ({
        ...toRenderableWall(gate.wall, gateLayers[at] ?? 0),
        door: true,
        look: gateLooks[at] ?? "door",
      }));
      const standing = breakables.flatMap((breakable, at) =>
        up[at] === true ? [{ breakable }] : [],
      );
      const cracked: RenderableBreakableWall[] = standing.map(({ breakable }) => ({
        ...toRenderableWall(breakable.wall, breakable.layer),
        breakable: true,
      }));
      set = {
        walls: [...walls, ...doors, ...cracked],
        segments: [
          ...segments,
          ...allWallSegments([
            ...shut.map(({ gate }) => gate.wall),
            ...standing.map(({ breakable }) => breakable.wall),
          ]),
        ],
      };
      known.set(key, set);
    }
    return set;
  };
}

/** Every body's name by its id, for the names a Ghostly Hero's leader goes by (#1419). */
function playerNames(match: MatchSnapshot): ReadonlyMap<string, string> {
  return new Map(match.players.map((player) => [player.sessionId, player.name]));
}

/**
 * A map's gates, switches, teleports (#3030) and breakable walls (#3031),
 * and each gate's layer, which the wire does not carry.
 */
export interface GatedMap extends Pick<
  MapDescriptor,
  "gates" | "switches" | "teleports" | "breakables"
> {
  readonly gateLayers: readonly number[];
  readonly gateLooks: readonly GateLook[];
  readonly switchTargets: readonly (readonly SwitchTarget[])[];
  readonly breakableTargets: readonly (BreakableTarget | undefined)[];
  readonly breakableStatues: readonly boolean[];
}

/** A map's gates and switches where it has none. */
const UNGATED: GatedMap = {
  gates: [],
  switches: [],
  teleports: [],
  breakables: [],
  gateLayers: [],
  gateLooks: [],
  switchTargets: [],
  breakableTargets: [],
  breakableStatues: [],
};

/**
 * Each knocked-down body's knockdown length (#4286), by session id, for
 * one view. The wire carries only the time left, so the length is the
 * most seen, as `knockdownDrain` keeps it: a body already down cannot be
 * knocked down again. Each caller of `toArenaSnapshot` keeps its own, so
 * a menu fight's bodies never leak into a match.
 */
export class KnockdownLengths {
  private readonly lengths = new Map<string, number>();

  /** Forget every body not in `match`, so one that left while down falls again. */
  keepOnly(match: MatchSnapshot): void {
    const here = new Set(match.players.map((player) => player.sessionId));
    for (const id of this.lengths.keys()) {
      if (!here.has(id)) this.lengths.delete(id);
    }
  }

  /** How long the knockdown of `id` is, `remaining` seconds left, 0 standing. */
  total(id: string, remaining: number): number {
    if (remaining <= 0) {
      this.lengths.delete(id);
      return 0;
    }
    const total = Math.max(remaining, this.lengths.get(id) ?? 0);
    this.lengths.set(id, total);
    return total;
  }
}

/**
 * The arena as its match starts, with nobody in it (#4462): what a
 * watcher's scene builds while its delay fills. Its walls and structure
 * come out of the same `blocking` and `standing` as every snapshot's, and
 * its teleports, which the map's light reads, as they start: so the first
 * snapshot draws on what is built, unless a gate, a wall or a deck has
 * moved by then.
 */
export function startingArena(
  map: Pick<MapDescriptor, "gates" | "breakables" | "teleports">,
  teleportsOn: readonly boolean[],
  structure: MapStructure,
  blocking: ReturnType<typeof gateWalls>,
  standing: ReturnType<typeof switchedStructure>,
): ArenaSnapshot {
  const decks = [...structure.decks, ...structure.downDecks]
    .flatMap(({ switched }) => (switched === null ? [] : [switched]))
    .sort((a, b) => a.at - b.at)
    .map(({ up, cracks }) => ({ up, cracks }));
  const closed = map.gates.map(() => false);
  const whole = map.breakables.map(({ maxHealth }) => maxHealth);
  return {
    ...EMPTY_SNAPSHOT,
    walls: blocking(closed, whole).walls,
    structure: standing(decks),
    teleports: renderableTeleports(map.teleports, teleportsOn),
  };
}

/** Project the wire snapshot onto the renderer's own shape (ADR-0001). */
export function toArenaSnapshot(
  match: MatchSnapshot,
  knockdowns: KnockdownLengths,
  walls: readonly RenderableWall[],
  shrines: readonly MapShrine[],
  flagField: FlagField | undefined,
  relicField: RelicField | undefined,
  altarLayer: number | undefined,
  gated: GatedMap = UNGATED,
  structure: MapStructure = FLAT_STRUCTURE,
): ArenaSnapshot {
  knockdowns.keepOnly(match);
  const self = match.players.find((player) => player.sessionId === match.selfSessionId);
  const names = playerNames(match);
  // Drawn in the ally colour: your own side, or a watcher's team 1, as
  // the scoreboard reads it first (#1199, #480).
  const side = self?.team ?? 0;
  const groundEffects = [
    ...match.groundEffects.map((effect) => toRenderableGroundEffect(effect, self?.team, false)),
    ...match.traps.map((effect) => toRenderableGroundEffect(effect, self?.team, true)),
  ];

  return {
    walls,
    structure,
    flags: renderableBundles(
      { flags: match.flags, flagField, relics: match.relics, relicField },
      match.players,
      self?.team,
    ),
    stand: renderableStand(match.stand, flagField, self?.team),
    altar: renderableAltar(altarLayer, match.altar, match.altarHolder, self?.team),
    capturePoints: renderableCapturePoints(match.capturePoints, self?.team),
    gates: renderableGates(gated.gates, gated.gateLayers, gated.gateLooks, match.gates, self?.team),
    switches: renderableSwitches(gated.switches, match.switches, gated.switchTargets, match),
    hiddenSwitches: hiddenSwitches(gated.switches, match.switches),
    teleports: renderableTeleports(gated.teleports, match.teleports),
    breakables: renderableBreakables(
      gated.breakables,
      match.breakables,
      gated.breakableTargets,
      gated.breakableStatues,
    ),
    lifts: match.lifts,
    shrines: renderableShrines(shrines, self?.team),
    clock: match.elapsedSeconds,
    projectiles: match.projectiles.map((shot) => {
      const shooter = match.players.find((player) => player.sessionId === shot.attackerId);
      return {
        id: shot.id,
        skillId: shot.skillId,
        attackSkillId: shot.attackSkillId,
        sprite: projectileSprite(shooter?.weaponId, shot.skillId, shooter?.creature?.look),
        from: shot.from,
        to: shot.to,
        fromLayer: shot.fromLayer,
        toLayer: shot.toLayer,
        launchedAt: shot.launchedAt,
        flightSeconds: shot.flightSeconds,
        // Tinted by side; a shooter who has left counts as the other side.
        colour: teamColour(shooter?.team === side ? "ally" : "enemy"),
        spell: shot.skillId !== undefined && isSpellShot(shot.skillId),
      };
    }),
    groundEffects,
    // Render the target the *server* confirmed, not whatever was last
    // clicked — a click is only a request (brief §32).
    targetId: self?.targetSessionId,
    // Whose names show is the caller's to say (`withNames`, #253).
    hoverId: undefined,
    showAllNames: false,
    nameBoxes: new Map(),
    drawn: [],
    // Your team's calls are the caller's (`withCalls`, #443).
    calledId: undefined,
    pings: [],
    strokes: [],
    // Only the tutorial sets a goal (#3221).
    goals: [],
    spawnBubble: heldIn(match),
    actors: match.players.map((player) => {
      const statuses = player.statuses.map(({ id, endsAt, durationSeconds }) => ({
        id,
        endsAt,
        durationSeconds,
      }));
      // Rings and condition cues for what the statuses already say (#1117,
      // #1138); a corpse wears none.
      const living = player.dead ? [] : statuses;
      const rings = bodyFlags(living);
      const plate = ghostNameplate(player, self, match.players, names);
      return {
        id: player.sessionId,
        name: plate.name,
        nameLead: plate.lead,
        signet: plate.signet,
        // What it wears (ADR-0056): yours as you picked it, anyone else's as checked.
        cosmetics: player.sessionId === self?.sessionId ? ownLook() : seenCosmetics(player.worn),
        guildTag: player.guildTag,
        heroRank: player.heroRank,
        cape:
          player.guildCape === undefined
            ? undefined
            : rings.form === undefined
              ? capeLook(player.guildCape)
              : ashCape(capeLook(player.guildCape), rings.form),
        bot: player.bot,
        position: { x: player.x, y: player.y },
        layer: player.layer,
        facing: player.facing,
        // A creature carries what its look is armed with (#2047), or nothing.
        weaponId:
          player.creature === undefined
            ? player.weaponId
            : CREATURE_ARMS[player.creature.look]?.weapon,
        swingElapsed: player.swingElapsed,
        swingTotal: player.swingTotal,
        attackCast: attackCastOf(player.castingSkillId, player.castRemaining, player.castTotal),
        spellCast: spellCastOf(player.castingSkillId, player.castRemaining, player.castTotal),
        offhandId:
          player.creature === undefined
            ? player.offhandId
            : CREATURE_ARMS[player.creature.look]?.offHand,
        profession: player.primaryProfession,
        secondaryProfession: player.secondaryProfession,
        creatureLook: player.creature?.look,
        auraRadius: player.creature?.auraRadius ?? undefined,
        creatureSkillId: player.creature?.skillId ?? undefined,
        // A form draws the body bigger (#3229), not what it collides as.
        radius:
          (player.creature === undefined
            ? ACTOR_RADIUS
            : CREATURE_DRAWN_RADIUS[player.creature.look]) *
          (rings.form === undefined ? 1 : FORM_SCALE),
        team:
          player.sessionId === match.selfSessionId
            ? ("self" as const)
            : teamSide(player.team, side),
        health: player.health,
        maxHealth: player.maxHealth,
        healthPips: player.healthPips,
        ownerId: player.creature?.ownerId ?? undefined,
        dead: player.dead,
        exploited: player.corpseExploited,
        // From the snapshot, not the event, so a dropped event or a late
        // joiner still draws it right, and it stands up the moment it is 0.
        knockedDown: player.knockdownRemaining > 0,
        knockdownRemaining: Math.max(0, player.knockdownRemaining),
        knockdownTotal: knockdowns.total(player.sessionId, player.knockdownRemaining),
        castProgress:
          // The server's total, not the skill's activation time: dazed
          // doubles a cast, and the bar must fill over the real one.
          player.castingSkillId !== undefined && player.castTotal > 0
            ? Math.max(0, Math.min(1, 1 - player.castRemaining / player.castTotal))
            : undefined,
        castType: player.castTotal > 0 ? castBadgeType(player.castingSkillId) : undefined,
        castSkillId: player.castTotal > 0 ? player.castingSkillId : undefined,
        statuses,
        enchanted: rings.enchanted,
        stanced: rings.stanced,
        hexed: rings.hexed,
        formed: rings.form !== undefined,
        cursed:
          !player.dead &&
          cursedBy(
            { x: player.x, y: player.y },
            player.layer,
            teamSide(player.team, side),
            groundEffects,
          ),
        invulnerable: !player.dead && player.invulnerableSeconds > 0,
        teleportReadyAt: player.teleportReadyAt,
        conditionCues: conditionCues(living),
      };
    }),
  };
}

/**
 * Your team's bubble (#3909, #3930) while the match holds you in it, round
 * the spawns of your team's bodies, as the host holds it; a watcher has none.
 */
function heldIn(match: MatchSnapshot): SpawnBubble | undefined {
  const spawns = match.preMatch?.spawns ?? [];
  const own = spawns.find(({ id }) => id === match.selfSessionId);
  const self = match.players.find(({ sessionId }) => sessionId === match.selfSessionId);
  if (own === undefined || self === undefined) {
    return undefined;
  }
  const team = new Set(
    match.players
      .filter((player) => player.team === self.team && player.creature === undefined)
      .map(({ sessionId }) => sessionId),
  );
  return {
    bubble: teamBubble(spawns.filter(({ id }) => team.has(id)).map(({ x, y }) => ({ x, y }))),
    layer: own.layer,
  };
}

/** Whether this tab has said why its spawn bubble holds you (#3909): once a session. */
let heldToldThisSession = false;

/** Whether a key press is someone typing, which no match key may steal. */
function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target.isContentEditable)
  );
}

/**
 * Calls `handler` once per animation frame with the seconds since the
 * last, for a match with no arena to drive the frames (#655). Returns the
 * stop.
 */
function animationFrames(handler: (deltaSeconds: number) => void): () => void {
  let last: number | undefined;
  let request = 0;
  const frame = (timeMs: number): void => {
    handler(last === undefined ? 0 : (timeMs - last) / 1000);
    last = timeMs;
  };
  // `?capture=step` (#4006): the capture script drives the frames.
  if (captureClock.stepping) {
    return captureClock.onFrame(frame);
  }
  const step = (timeMs: number): void => {
    frame(timeMs);
    request = requestAnimationFrame(step);
  };
  request = requestAnimationFrame(step);
  return () => {
    cancelAnimationFrame(request);
  };
}

/**
 * Whether the match's ground baked, once `ground` settles. One that failed
 * is `say`d, unless the match was `left` meanwhile (#5814): its viewport is
 * the menu's and the next match's too.
 */
export async function groundBaked(
  ground: Promise<unknown>,
  left: () => boolean,
  say: () => void,
): Promise<boolean> {
  try {
    await ground;
    return true;
  } catch (error) {
    if (!left()) {
      console.error("[web] the ground did not bake", error);
      say();
    }
    return false;
  }
}

/** `owner` is whose Options window it is, over the match (#3235, #3989). */
export async function startMatchView(
  parent: HTMLElement,
  callbacks: MatchViewCallbacks,
  options: MatchViewOptions,
  owner: OptionsOwner,
): Promise<MatchView> {
  // With no WebGL there is no arena, said plainly where it would be
  // (#655). The match itself goes on: the HUD still shows it, and a host
  // keeps hosting for its peers.
  let viewport: ArenaViewport | undefined;
  let notice: HTMLElement | undefined;
  try {
    viewport = await createArenaViewport(parent);
  } catch (error) {
    if (!(error instanceof NoWebGlError)) {
      throw error;
    }
    console.warn("[web] no arena in this match", error);
    notice = noWebGlNotice();
    parent.appendChild(notice);
  }

  let viewed: ViewedMatch;
  try {
    viewed = await viewedMatch(options);
  } catch (error) {
    // Refused, or the host never answered: no arena to leave behind.
    void viewport?.destroy();
    notice?.remove();
    throw error;
  }
  // A watcher has none (#480): nothing below sends an intent without it.
  const { seat, replay } = viewed;
  const {
    structure,
    wallLayers,
    wallRocks,
    gateLayers,
    gateLooks,
    switchTargets,
    breakableTargets,
    breakableStatues,
  } = mapStructure(viewed.map.id);
  const walls = viewed.map.walls.map((wall, at) =>
    toRenderableWall(wall, wallLayers[at] ?? 0, wallRocks[at]),
  );
  // Once per match, for the skill bar's line-of-sight hint (#485).
  const wallSegments = allWallSegments(viewed.map.walls);
  const blocking = gateWalls(
    viewed.map.gates,
    gateLayers,
    gateLooks,
    walls,
    wallSegments,
    viewed.map.breakables,
  );
  const standing = switchedStructure(structure);
  const decksInSight = sightDecks(fileMap(viewed.map.id));
  const wallsInSight = sightWalls(fileMap(viewed.map.id));
  const mode = mapMode(viewed.map.id);
  const shrines = mapShrines(viewed.map.id, viewed.map.teamCount);
  viewport?.scene.setMatchMap(fileMap(viewed.map.id));
  // The map's stone bakes in a worker (#4309) as its env2 loads: nothing is
  // drawn, so the host's countdown does not start, until both are in.
  let groundIn = viewport === undefined;
  let disposed = false;
  if (viewport !== undefined) {
    void groundBaked(
      viewport.scene.loadGround(groundRequest(viewed.map.id, structure)),
      () => disposed,
      () => {
        notice = groundFailedNotice();
        parent.appendChild(notice);
      },
    ).then((baked) => {
      groundIn = baked;
    });
  }
  const flagField = mapFlagField(viewed.map.id);
  const relicField =
    (options.kind === "play" ? options.tutorial?.relicField : undefined) ??
    mapRelicField(viewed.map.id, viewed.map.teamCount);
  const altarLayer = mapAltarLayer(viewed.map.id);
  const camera =
    viewport === undefined
      ? undefined
      : attachFollowCamera(viewport, parent, viewed.map, () => viewport.size());

  const tutorial = options.kind === "play" ? options.tutorial : undefined;
  const props = options.kind === "play" ? options.props : undefined;
  const hud = createHud(
    parent,
    (targetId, status) => {
      seat?.sendIntent({ kind: "end-upkeep", targetId, status });
    },
    () => {
      seat?.sendIntent({ kind: "drop-bundle" });
    },
    // A click on the target frame, as the `call-target` key (#2737).
    () => {
      const call =
        seat === undefined
          ? undefined
          : callTargetCall(seat.getSnapshot(), latestArena?.breakables ?? []);
      if (call !== undefined) {
        seat?.sendCall(call);
      }
    },
    tutorial === undefined,
  );
  // A toast goes under the target frame (#1465): at the bottom centre it
  // would sit on the skill bar.
  setToastHost(hud.top);
  // Your team's health, right middle (#1055); a row's click targets its member.
  const partyWindow = createPartyWindow(
    parent,
    (targetSessionId) => {
      seat?.sendIntent({ kind: "target", targetSessionId });
      if (replay?.seats.has(targetSessionId) === true) {
        follow(targetSessionId);
      }
    },
    // Your pet's Guard, Fight and Heel (#1110).
    (creatureId, mode) => {
      seat?.sendIntent({ kind: "command", creatureId, order: { kind: "mode", mode } });
    },
    tutorial === undefined ? undefined : new Set(tutorial.party),
  );
  // The compass (#486), top right under the match controls; a click on it
  // pings, a drag draws for your team (#2391).
  const compass = createCompass(parent, compassReach(viewed.map), {
    onPing(at) {
      seat?.sendCall({ kind: "ping", x: at.x, y: at.y });
    },
    onStroke(call) {
      seat?.sendCall(call);
    },
  });
  // A watcher has none (#480), from the start, not only once it updates.
  compass.element.hidden = seat === undefined;
  // A watcher (#480) has no body: no bars, effects or skill bar of its
  // own, and says how late what it sees is, under the score.
  hud.root.hidden = seat === undefined;
  if (seat === undefined) {
    const watching = document.createElement("div");
    watching.className = "hud-watching";
    watching.textContent =
      replay === undefined
        ? t("matchView.watching", { seconds: viewed.delaySeconds })
        : t("replay.title");
    hud.top.insertBefore(watching, hud.carriers);
  }
  /** A replay's speed as it plays, and as its clocks and scene run (#6133): 0 while it is paused. */
  let replaySpeed: ReplaySpeed = 1;
  let replayPlaying = true;
  /** It plays once it can be seen: not before the map and the bodies are in. */
  let replaySeen = false;
  /** Its last tick has come, and a seek (#6134) holds what is shown. */
  let replayOver = false;
  let replaySeeking = false;
  /** A seek landed, and no frame has drawn it yet. */
  let replayLanded = false;
  const paceReplay = (): void => {
    // A match that ended runs out as a live one does; one cut short is held.
    const running = replayOver
      ? replay?.cutShort === true
        ? 0
        : 1
      : replayPlaying
        ? replaySpeed
        : 0;
    const pace = replaySeeking ? 0 : running;
    hud.clock.pace = pace;
    viewport?.scene.setPace(pace);
  };
  const replayBar =
    replay === undefined
      ? undefined
      : createReplayBar({
          totalSeconds: replay.totalSeconds,
          cutShort: replay.cutShort,
          onPlaying: (playing) => {
            replayPlaying = playing;
            paceReplay();
            if (!playing) {
              replay.pause();
            } else if (replaySeen) {
              replay.play();
            }
          },
          onSpeed: (speed) => {
            replaySpeed = speed;
            paceReplay();
            replay.setSpeed(speed);
          },
          onFreeCamera(free) {
            camera?.setLeashed(!free);
          },
          onSeek: (seconds) => {
            replaySeeking = true;
            paceReplay();
            replay.seek(replay.openTick + Math.round(seconds * RULESET.tickRateHz));
          },
        });
  if (replayBar !== undefined) {
    // The followed player's skill bar (#6135), on the strip: the HUD it is of stays hidden.
    replayBar.element.prepend(hud.skillRow);
    parent.appendChild(replayBar.element);
    parent.classList.add("is-replay");
  }
  replay?.onOver(() => {
    replayBar?.over();
    replayOver = true;
    paceReplay();
  });
  replay?.onProgress((done) => {
    replayBar?.seeking(done);
  });
  replay?.onLanded(() => {
    replayBar?.landed();
    replayOver = false;
    replaySeeking = false;
    paceReplay();
    leaveOldTime();
  });
  /** The deaths the timeline shows, marked again only when there are more. */
  let deathsMarked: ReplayConnection["deaths"] | undefined;
  const markDeaths = (): void => {
    if (replay === undefined || replay.deaths === deathsMarked) {
      return;
    }
    deathsMarked = replay.deaths;
    const ownTeam = options.kind === "replay" ? replay.seats.get(options.selfId)?.team : undefined;
    replayBar?.mark(
      deathsMarked.map(({ tick, id }) => {
        const seat = replay.seats.get(id);
        return {
          seconds: (tick - replay.openTick) / RULESET.tickRateHz,
          name: seat?.name ?? id,
          own: seat !== undefined && seat.team === ownTeam,
        };
      }),
    );
  };
  /** Whom a watcher's camera and target frame follow (#480). */
  const following = createFollowing(options.kind === "replay" ? options.selfId : undefined);
  /** Whom the replay was last told of. */
  let toldFollowed: string | null = null;
  const tellFollowed = (): void => {
    const id = following.id() ?? null;
    if (replay === undefined || id === toldFollowed) {
      return;
    }
    toldFollowed = id;
    replay.follow(id);
    replayBar?.following(id === null ? null : (replay.seats.get(id)?.name ?? id));
  };
  /** A watcher picked someone (#6135): the camera is theirs again. */
  const followPicked = (): void => {
    replayBar?.freeCamera(false);
    camera?.setLeashed(true);
    tellFollowed();
  };
  const follow = (id: string): void => {
    following.set(id);
    followPicked();
  };
  /** Whose skill bar is drawn in a replay: `null` for an empty one, `undefined` before any. */
  let barOf: string | null | undefined;
  const drawFollowedBar = (followed: PlayerSnapshot | undefined, match: MatchSnapshot): void => {
    if (replay === undefined) {
      return;
    }
    const bar = replay.bar();
    const slots = bar?.slots ?? NO_SKILLS;
    const id = bar?.id ?? null;
    if (id !== barOf) {
      barOf = id;
      renderSkillBar(
        hud,
        () => replay.bar()?.slots ?? NO_SKILLS,
        bar === null ? new Map() : barRanks(bar),
        null,
      );
    }
    updateFollowedBar(
      hud,
      slots,
      bar === null ? [] : slotRecharges(bar.recharge, slots.length, 0),
      bar?.recharge.queued ?? undefined,
      followed,
      match,
    );
  };
  // The arena's edge stops below the target frame and above the bars, not
  // under them (#440, #1042). From the bars, as the lines above them come
  // and go; to the frame's bottom, as its effects row grows.
  const measureCover = (): void => {
    // The chat panel (#479) sits just above the HUD, wherever its top is.
    parent.style.setProperty("--hud-height", `${String(hud.root.offsetHeight)}px`);
    // A replay's strip (#6135) keeps the party window, the chat and the end screen above it.
    if (replayBar !== undefined) {
      const room =
        parent.getBoundingClientRect().bottom - replayBar.element.getBoundingClientRect().top;
      parent.style.setProperty("--replay-room", `${String(room)}px`);
    }
    // The chat (#2390) sits at the bottom-left beside the HUD's centred
    // column when the room left of it holds its open box, above the HUD
    // when not: the column holds the bars and the skill bar rows, and is
    // watched through the bars, with the weapon sets hanging off the skill
    // bar's left end. Not the message above it: that keeps the width of
    // whatever it last said while it fades. A phone's open box is wider,
    // its bar's channel and input finger-sized (#4754).
    const column = hud.bars.parentElement;
    const lefts = [column, column?.querySelector(".weapon-sets")]
      .map((part) => part?.getBoundingClientRect())
      .filter((box): box is DOMRect => box !== undefined && box.width > 0)
      .map((box) => box.left);
    const room =
      lefts.length === 0
        ? parent.clientWidth
        : Math.min(...lefts) - parent.getBoundingClientRect().left;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const chatWidth = Math.max(0, room - 1.8 * rem);
    parent.style.setProperty("--chat-beside-hud-width", `${String(chatWidth)}px`);
    const fits = window.matchMedia(PHONE_CHAT_QUERY).matches ? PHONE_CHAT_REM : 14;
    parent.classList.toggle("is-chat-above-hud", chatWidth < fits * rem);
    // The compass and the party window, from the parent the canvas fills
    // (#1424). A hidden party window has no size and keeps nothing out; a
    // hidden compass keeps its box, so it keeps markers out either way and
    // nothing goes stale when it shows.
    const origin = parent.getBoundingClientRect();
    // A party window on the left, as the Training Ground's (#2390), caps
    // the chat's lines to the room below it.
    const party = partyWindow.element.getBoundingClientRect();
    if (party.height > 0 && party.left - origin.left < origin.width / 2) {
      parent.style.setProperty("--chat-room", `${String(origin.bottom - party.bottom)}px`);
    } else {
      parent.style.removeProperty("--chat-room");
    }
    // One centred on the right, as a phone's under the compass (#4523), keeps the
    // chat above the HUD to its left: its lines grow up beside the window.
    if (party.height > 0 && (party.left + party.right) / 2 - origin.left >= origin.width / 2) {
      // From the chat's 0.9rem inset to 0.4rem short of the window.
      const width = party.left - origin.left - 1.3 * rem;
      parent.style.setProperty("--chat-left-of-party-width", `${String(width)}px`);
    } else {
      parent.style.removeProperty("--chat-left-of-party-width");
    }
    placeEnd(hud);
    const keepOut = [compass.element, partyWindow.element]
      .map((element) => element.getBoundingClientRect())
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .map((rect) => ({
        left: rect.left - origin.left,
        top: rect.top - origin.top,
        right: rect.right - origin.left,
        bottom: rect.bottom - origin.top,
      }));
    camera?.setCover({
      top: hud.top.offsetTop + hud.top.offsetHeight,
      bottom: hud.root.offsetHeight - hud.bars.offsetTop,
      keepOut,
    });
  };
  const coverObserver = new ResizeObserver(measureCover);
  coverObserver.observe(hud.root);
  coverObserver.observe(hud.bars);
  coverObserver.observe(hud.top);
  if (replayBar !== undefined) {
    coverObserver.observe(replayBar.element);
  }
  // The parent is the viewport: a height-only resize re-centres the party
  // window without resizing it.
  coverObserver.observe(parent);
  // A phone's keyboard gone (#4488): the page back at its top, the arena
  // its whole parent again, not the half the keyboard left it.
  const stopSettling = watchVisualViewport(window, () => {
    viewport?.refreshScale();
  });
  // The party window grows with its members; the compass with the window.
  coverObserver.observe(compass.element);
  coverObserver.observe(partyWindow.element);
  const useSkill = (slot: number): void => {
    seat?.sendIntent({ kind: "use-skill", slot });
  };
  const weaponSets = weaponSetSlots((set) => {
    const action = WEAPON_SET_ACTIONS[set];
    const intent =
      action === undefined || seat === undefined
        ? undefined
        : weaponSetIntent(action, seat.weaponSets);
    if (intent !== undefined) {
      seat?.sendIntent(intent);
    }
  });
  // Read once per match: a keymap changed elsewhere applies from the next.
  const keymap = loadKeymap();
  if (seat !== undefined) {
    renderSkillBar(hud, () => seat.skillBar, seat.ranks, useSkill);
    hud.skillRow.prepend(weaponSets);
    renderKeyLabels(hud, keymap);
    labelWeaponSets(weaponSets, keymap);
    void loadLayoutLabeller().then((label) => {
      if (label !== undefined && !disposed) {
        renderKeyLabels(hud, keymap, label);
        labelWeaponSets(weaponSets, keymap, label);
      }
    });
  }

  const sounds = soundPlayer();
  // A watcher has no cast to be refused.
  const matchSounds = attachMatchSounds(
    seat ?? viewed,
    sounds,
    worldPlacesOf(viewed.map, gateLooks),
  );
  const matchMusic = attachMatchMusic(viewed, {
    screen: "match",
    menuDepth: null,
    menuTrackId: null,
    mode: () => music().mode(),
    tracks: TRACKS,
    onChange: (state, landOn) => {
      music().follow(state, landOn);
    },
    onSting: (id) => {
      music().sting(id);
    },
  });
  const toggleMute = (): void => {
    setGlobalMute(!sounds.muted);
  };
  // Also when the jukebox popover's Sound controls mute all (#424).
  const offMute = onGlobalMute((muted) => {
    renderMute(hud, muted);
  });
  renderMute(hud, sounds.muted);
  hud.mute.addEventListener("click", toggleMute);
  const jukebox = attachJukeboxPopover(hud.music, parent, true);
  // Esc cancels an attack now, so leaving is a button that asks first (#160).
  const leave = renderLeave(hud, callbacks.onLeave, options.kind === "play" && options.ranked);
  // Leave and the rest under one ☰ (#3923).
  const menu = attachHudMenu(hud, leave);
  const setWarmup = attachWarmup(hud, () => {
    callbacks.onLeaveQueue?.();
  });
  // Options over the match (#454), a window like the music's (#2386): the
  // match goes on underneath.
  const optionsWindow = attachOptionsWindow(hud.options, parent, owner);
  // Help over the match too (#1257), the same way.
  const helpWindow = attachHelpWindow(hud.help);
  const detachFullscreen = attachFullscreenButton(hud.fullscreen, fullscreenTarget());

  const detachMovement =
    seat === undefined
      ? undefined
      : attachKeyboardMoveInput(window, keymap, (direction) => {
          if (direction.x === 0 && direction.y === 0) {
            seat.sendIntent({ kind: "stop" });
          } else {
            seat.sendIntent({ kind: "move", dirX: direction.x, dirY: direction.y });
          }
        });

  /**
   * A watcher's keys (#480): Tab and Shift+Tab follow the next living
   * player, Esc leaves, and the mute key mutes; a replay has its bar's
   * (#6134). Nothing else is theirs.
   */
  const handleWatcherKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") {
      if (!event.repeat) {
        callbacks.onLeave();
      }
      return;
    }
    if (isTyping(event.target)) {
      return;
    }
    // A button in focus is pressed by Space, as anywhere.
    if (event.code === "Space" && event.target instanceof HTMLButtonElement) {
      return;
    }
    if (replayBar?.press(event) === true) {
      event.preventDefault();
      return;
    }
    const action = actionForEvent(keymap, event);
    if (action === undefined) {
      return;
    }
    if (action !== "show-names") {
      event.preventDefault();
    }
    if (event.repeat) {
      return;
    }
    if (action === "target-next") {
      following.next(viewed.getSnapshot()?.players ?? [], isShiftedPlain(keymap, event) ? -1 : 1);
      followPicked();
    } else if (action === "mute") {
      toggleMute();
    }
  };

  const handleKeyDown = (event: KeyboardEvent): void => {
    // Ctrl, Alt and Meta are the browser's: Ctrl+R, Ctrl+W and the rest
    // do what they always do (#302), unless a binding holds them (#4183).
    if (
      (event.ctrlKey || event.altKey || event.metaKey) &&
      actionForEvent(keymap, event) === undefined
    ) {
      return;
    }
    // F10, GW1's menu key, asks to leave (#221): the way out without a mouse.
    if (event.key === "F10") {
      // Some browsers focus their menu bar on F10.
      event.preventDefault();
      event.stopPropagation();
      // Not under Options (#454) or Help (#1257): their keys are their
      // own, so no question opens beneath them.
      if (!event.repeat && !isOptionsWindowOpen() && !isHelpOpen()) {
        if (leave.isOpen()) {
          leave.close();
        } else {
          // The question asks in ☰'s list (#3923), so the list opens first.
          menu.open();
          leave.open();
        }
      }
      return;
    }
    if (leave.isOpen()) {
      // While it asks, keys answer it and nothing else: Esc is "no" and
      // does not also cancel the attack, Tab moves between the answers,
      // and Enter or Space press the focused one, natively. No skill,
      // target or attack goes out. Movement keys still move.
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        leave.close();
      } else if (event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();
        leave.cycleFocus();
      } else if (event.key !== "Enter" && event.key !== " ") {
        event.stopPropagation();
      }
      return;
    }
    // Options or Help over the match (#454, #1257): keys are theirs, as for the leave
    // question. Its Esc closes it, on the screen bar's own listener, which
    // runs first, so an Esc it used is not also Cancel Action. Movement
    // keys still move.
    if (
      isOptionsWindowOpen() ||
      isHelpOpen() ||
      (event.key === "Escape" && event.defaultPrevented)
    ) {
      return;
    }
    // Esc puts ☰'s list away (#3923), and only that: no attack is cancelled.
    if (event.key === "Escape" && menu.isOpen()) {
      event.preventDefault();
      event.stopPropagation();
      menu.close();
      return;
    }
    if (seat === undefined) {
      handleWatcherKey(event);
      return;
    }
    const match = seat.getSnapshot();
    if (event.key === "Escape") {
      // Cancel Action (#300): the cast, the attack and a walk, whichever
      // run. With none, your target is let go (#1151).
      const intent = event.repeat ? undefined : escapeIntent(seat.getSnapshot());
      if (intent === "cancel") {
        seat.sendIntent({ kind: "cancel" });
      } else if (intent === "clear-target") {
        seat.sendIntent({ kind: "target", targetSessionId: null });
      }
      return;
    }
    if (isTyping(event.target)) {
      return;
    }
    const action = actionForEvent(keymap, event);
    if (action === undefined) {
      return;
    }
    if (action !== "show-names") {
      // A bound key is the game's: never the browser's focus cycle (#55),
      // nor a page scroll on the arrows or Space.
      event.preventDefault();
    }
    // Held keys auto-repeat; one press is one target, attack, toggle or
    // cast (#43, #160).
    if (event.repeat) {
      return;
    }
    if (action === "target-next") {
      const current = match.players.find(
        (player) => player.sessionId === seat.selfSessionId,
      )?.targetSessionId;
      const next = nextTabTarget(
        match.players,
        seat.selfSessionId,
        current,
        isShiftedPlain(keymap, event) ? -1 : 1,
      );
      if (next !== undefined && next !== current) {
        seat.sendIntent({ kind: "target", targetSessionId: next });
      }
    } else if (action === "target-closest") {
      const current = match.players.find(
        (player) => player.sessionId === seat.selfSessionId,
      )?.targetSessionId;
      const closest = closestTarget(match.players, seat.selfSessionId);
      if (closest !== undefined && closest !== current) {
        seat.sendIntent({ kind: "target", targetSessionId: closest });
      }
    } else if (action === "target-called") {
      const calls = seat.getCalls();
      const intent = calledTargetIntent(seat.getSnapshot(), calls);
      if (intent !== undefined) {
        seat.sendIntent(intent);
      }
      if (calls.target !== null) {
        tutorial?.onCalledTargeted();
      }
    } else if (action === "target-self") {
      const intent = selfTargetIntent(match.players, seat.selfSessionId);
      if (intent !== undefined) {
        seat.sendIntent(intent);
      }
    } else if (action === "attack") {
      for (const intent of attackKeyIntents(seat.getSnapshot())) {
        seat.sendIntent(intent);
      }
    } else if (action === "mute") {
      toggleMute();
    } else if (action === "drop-bundle") {
      seat.sendIntent({ kind: "drop-bundle" });
    } else if (WEAPON_SET_ACTIONS.includes(action)) {
      const intent = weaponSetIntent(action, seat.weaponSets);
      if (intent !== undefined) {
        seat.sendIntent(intent);
      }
    } else if (action === "call-target" || action === "ping") {
      // For a mouse without a wheel click (#443).
      const snapshot = seat.getSnapshot();
      const call =
        action === "call-target"
          ? callTargetCall(snapshot, latestArena?.breakables ?? [])
          : pingCall(snapshot, viewport?.pointerWorld());
      if (call !== undefined) {
        seat.sendCall(call);
      }
    } else {
      const slot = skillSlotForKeyDown(event, keymap, seat.skillBar);
      if (slot !== undefined) {
        useSkill(slot);
      }
    }
  };
  window.addEventListener("keydown", handleKeyDown);

  /** The match as the last frame drew it; a watcher's is `undefined` until its first (#480). */
  let latestMatch: MatchSnapshot | undefined;
  let latestArena: ArenaSnapshot | undefined;
  let knockdowns = new KnockdownLengths();
  // The names key shows every name; the cursor shows one (#253).
  const nameReveal = attachNameReveal(window, keymap);
  // While the match runs, closing or reloading the tab asks first: an
  // accidental Ctrl+W must not drop the player (#302). Not once the
  // result shows; then leaving is what they mean.
  const askBeforeUnload = (event: BeforeUnloadEvent): void => {
    event.preventDefault();
  };
  let guardingUnload = false;
  const guardUnload = (running: boolean): void => {
    if (running !== guardingUnload) {
      guardingUnload = running;
      if (running) {
        window.addEventListener("beforeunload", askBeforeUnload);
      } else {
        window.removeEventListener("beforeunload", askBeforeUnload);
      }
    }
  };
  const reconnectOverlay = mountReconnectOverlay(parent);
  const reconnectCountdown = attachReconnectCountdown(reconnectOverlay);
  // A page back from a reload (#4329): the shell's overlay is up until the
  // host's first snapshot is drawn. After, a drop is said.
  const reconnectSaid = holdUntilDrawn(reconnectCountdown);
  if (options.kind !== "play" || options.rejoining !== true) {
    reconnectSaid.drawn();
  }
  let drawn = false;
  let markDrawn: () => void = () => undefined;
  const firstDrawn = new Promise<void>((resolve) => {
    markDrawn = resolve;
  });
  viewed.onConnectionChange((state) => {
    reconnectSaid.connectionChanged(state);
    matchSounds.connectionChanged(state);
    matchMusic.connectionChanged(state);
    callbacks.onConnectionChange?.(state);
  });

  const captured = captureEvents(location.search);
  exposeCaptureState(location.search, () => {
    const self = latestMatch?.players.find((p) => p.sessionId === viewed.selfSessionId);
    return {
      position: self === undefined ? null : { x: self.x, y: self.y },
      layer: self?.layer ?? null,
      gatesOpen: latestMatch?.gates ?? [],
      target: captureTarget(latestMatch?.players ?? [], viewed.selfSessionId),
    };
  });
  viewed.onCombat((message) => {
    if (latestMatch === undefined) {
      return;
    }
    if (captured !== undefined) {
      const players = latestMatch.players;
      const self = players.find((p) => p.sessionId === viewed.selfSessionId);
      const caster = players.find((p) => p.sessionId === message.casterSessionId);
      /** How far `other` stood from the local seat; `Infinity` when either is unknown. */
      const from = (other: (typeof players)[number] | undefined): number =>
        self === undefined || other === undefined
          ? Number.POSITIVE_INFINITY
          : Math.hypot(other.x - self.x, other.y - self.y);
      for (const event of message.events) {
        const target = players.find((p) => p.sessionId === event.targetId);
        const range = Math.min(from(caster), from(target));
        captured.push({
          t: now(),
          kind: event.kind,
          skillId: message.skillId,
          own: ownEvent(viewed.selfSessionId, message.casterSessionId, event),
          layer: self?.layer ?? null,
          range: Number.isFinite(range) ? range : null,
        });
      }
    }
    if (viewport !== undefined) {
      showCombatFeedback(viewport.scene, message, latestMatch, structure.ground, {
        floatingText: true,
      });
    }
    // A cast of ours that never went off flashes its slot (#300).
    const buttons = hud.skillBar.querySelectorAll("button");
    for (const flash of seat === undefined
      ? []
      : slotFlashes(message.events, seat.selfSessionId, seat.skillBar)) {
      const button = buttons[flash.slot];
      if (button !== undefined) {
        flashSlot(button, flash.kind);
      }
    }
    // So does the target's, in the target frame (#484): a watcher's is
    // whom it follows.
    const self = latestMatch.players.find((p) => p.sessionId === viewed.selfSessionId);
    flashTargetCast(
      hud,
      message.events,
      seat === undefined ? following.id() : self?.targetSessionId,
    );
  });
  // A key that does nothing reads as a broken game; say why (issue #51).
  seat?.onCastRefused((message) => {
    flashMessage(hud, describeRefusal(message));
  });

  // Where the arena will be while a watcher's delay fills (#480). The
  // score and the target frame have nothing to show yet, so they wait
  // with it.
  let waiting: HTMLElement | undefined;
  let finished = false;
  /** The match as the last frame saw it, so an objective toasts once (#1226, #1387). */
  let lastMatch: MatchSnapshot | undefined;
  /** Frames the match has been in the scene, counted to the one that says it is drawn (#3852). */
  let sceneFrames = 0;
  /** The summary (#1057), drawn once under the result banner when the host's `ended` lands. */
  let summary:
    | {
        readonly tables: readonly SummaryTable[];
        readonly panel: HTMLElement;
        /** Its charts (#3790), mounted once, when the host's chart message lands. */
        charts: boolean;
      }
    | undefined;
  /** The end line (#1997), made the first time it is set. */
  const setEndLine = endLineSetter(hud.end);
  /**
   * A replay's seek landed (#6134): nothing heard or said of the time it
   * left stands. What is drawn goes with the next frame, which has the new.
   */
  const leaveOldTime = (): void => {
    replayLanded = true;
    // Combat is shown on a match that was drawn, and this one was not yet.
    latestMatch = undefined;
    matchSounds.reset();
    const at =
      replay === undefined ? 0 : replay.openTick + replay.elapsedSeconds() * RULESET.tickRateHz;
    matchMusic.reset({
      start: replay !== undefined && at > replay.startTick,
      firstBlood: replay?.deaths.some(({ tick }) => tick <= at) === true,
    });
    finished = false;
    summary?.panel.remove();
    summary = undefined;
    hud.root.classList.remove("is-ended");
    setEndLine(undefined);
  };
  /** The next frame draws a match met for the first time. */
  const forgetDrawn = (): void => {
    viewport?.scene.reset();
    camera?.snap();
    knockdowns = new KnockdownLengths();
    lastMatch = undefined;
    hud.clock.matchSeconds = Number.NaN;
    hud.targetCast.classList.remove("is-interrupted", "is-cancelled");
  };
  const stats = frameTiming();
  const cadence = stats === undefined ? undefined : snapshotCadence(stats, () => now());
  const showWaiting = (notice: HTMLElement): void => {
    waiting = notice;
    parent.appendChild(notice);
    hud.top.hidden = true;
  };
  const hideWaiting = (): void => {
    if (waiting !== undefined) {
      waiting.remove();
      waiting = undefined;
      hud.top.hidden = false;
    }
  };
  const onFrame = (deltaSeconds: number): void => {
    if (!groundIn) {
      return;
    }
    const match = viewed.getSnapshot();
    if (match === undefined) {
      if (waiting === undefined) {
        showWaiting(
          replay === undefined ? watchingNotice(viewed.delaySeconds) : replayLoadingNotice(),
        );
        // Its lighting, decor and shaders build now, while the delay
        // fills, not after it: ~10 s on software GL (#4462). In steps, as
        // the menu fight's (#4318), so the page answers meanwhile.
        viewport?.scene.setWarmup("steps");
        viewport?.scene.setSnapshot(
          startingArena(
            viewed.map,
            (fileMap(viewed.map.id)?.teleports ?? []).map(({ enabled }) => enabled),
            structure,
            blocking,
            standing,
          ),
        );
      }
      return;
    }
    if (replayLanded) {
      replayLanded = false;
      forgetDrawn();
    }
    if (waiting !== undefined && lastMatch === undefined) {
      // The bodies bake at once, as a player's do (#4400), and what is
      // left of the arena with them.
      viewport?.scene.setWarmup("now");
    }
    if (replay === undefined) {
      hideWaiting();
    } else if (!replaySeen && waiting === undefined) {
      // A replay stands still until it is drawn: it loads until then (#6133).
      showWaiting(replayLoadingNotice());
    }
    // Before the host's first, a seat's snapshot is an empty stand-in.
    if (
      !drawn &&
      (seat === undefined || match.players.some((p) => p.sessionId === viewed.selfSessionId))
    ) {
      drawn = true;
      reconnectSaid.drawn();
      markDrawn();
    }
    cadence?.(match.elapsedSeconds);
    latestMatch = match;
    const previous = lastMatch ?? match;
    lastMatch = match;
    // A watcher hears casts from the player it follows (#3298).
    matchSounds.snapshot(
      match,
      seat === undefined ? match.players.find((p) => p.sessionId === following.id()) : undefined,
    );
    matchMusic.snapshot(match);
    // A watcher leaving costs nobody anything.
    guardUnload(seat !== undefined && match.phase !== "finished");
    const self = match.players.find((p) => p.sessionId === viewed.selfSessionId);
    const objective =
      standBoostToast(previous, match, self?.team) ??
      objectiveScoreToast(previous, match, self?.team, mode);
    // Who your Ghostly Hero follows now (#1419): a toast, no sound.
    const leader = ghostLeaderToast(
      previous,
      match,
      viewed.selfSessionId,
      self?.team,
      playerNames(match),
    );
    if (leader !== undefined) {
      toast(signedText(leader.key, leader.params));
    }
    if (objective !== undefined) {
      toast(objective.text);
      sounds.play(objective.side === "ours" ? "objective-ours" : "objective-theirs");
    }
    // The first time you meet your spawn bubble's wall, say why (#3909).
    const held = heldIn(match);
    if (
      !heldToldThisSession &&
      held !== undefined &&
      self !== undefined &&
      spawnBubbleContact(held.bubble, self) !== undefined
    ) {
      heldToldThisSession = true;
      toast(t("hud.preMatchHeld"));
    }
    if (match.phase === "finished" && !finished && outcomeArrived(viewed.map.id, match)) {
      finished = true;
      callbacks.onFinished?.({
        winningTeam: match.winningTeam,
        endReason: match.endReason,
        selfTeam: self?.team,
        aggression: match.aggression,
        selfMorale: self?.morale ?? 0,
        // By the map played, not the wire: a host of any other match cannot claim the boost.
        clearSeconds: viewed.map.id === ELITE_ZAISHEN_MAP ? match.clearSeconds : undefined,
      });
    }
    // The snapshot that says "finished" may land a frame before the `ended` that carries it.
    if (match.phase === "finished" && summary === undefined && match.summary !== undefined) {
      const bots = new Set(
        match.players.filter((player) => player.bot).map((player) => player.sessionId),
      );
      const tables = summaryTables(
        match.summary,
        viewed.selfSessionId,
        self?.team,
        match.winningTeam,
        bots,
      );
      const panel = renderSummary(hud.end, tables);
      panel.classList.add("hud-summary");
      // Nothing is cast any more, and the summary reaches down to the bar (#3790).
      hud.root.classList.add("is-ended");
      // The summary takes the screen: no list left hanging over it (#3923).
      menu.close();
      summary = { tables, panel, charts: false };
    }
    // Training sends none, and a host may never send it: then the table stays alone.
    if (summary !== undefined && !summary.charts && chartUsable(match.chart)) {
      renderMatchCharts(summary.panel, match.chart, chartRoster(summary.tables));
      summary.charts = true;
    }
    // A watcher follows one player (#480), the first seat until it picks
    // another, and keeps to a body that died. One gone, it starts over.
    if (seat === undefined) {
      following.settle(match.players);
      tellFollowed();
    }
    const followed = match.players.find((p) => p.sessionId === following.id());
    camera?.frame(deltaSeconds, seat === undefined ? followed : self);
    // Hover is hit-tested every frame, through the camera as it is now, so
    // a body that walks under a still cursor, or a camera that moves under
    // it, shows the right name.
    partyWindow.update(match, replay === undefined ? undefined : following.id());
    const arena = withNames(
      toArenaSnapshot(
        match,
        knockdowns,
        blocking(match.gates, match.breakables).walls,
        shrines,
        flagField,
        relicField,
        altarLayer,
        {
          ...viewed.map,
          gateLayers,
          gateLooks,
          switchTargets,
          breakableTargets,
          breakableStatues,
        },
        standing(match.decks),
      ),
      viewport?.pointerWorld(),
      nameReveal.held(),
      viewport?.scene.nameTagBoxes() ?? EMPTY_SNAPSHOT.nameBoxes,
      viewport?.scene.drawnClickables() ?? EMPTY_SNAPSHOT.drawn,
    );
    // A watcher has no team, so nobody's calls.
    latestArena = seat === undefined ? arena : withCalls(arena, seat.getCalls());
    if (tutorial !== undefined) {
      latestArena = { ...latestArena, goals: tutorial.goals() };
    }
    viewport?.scene.setSnapshot(latestArena);
    // The countdown runs whether or not this view is baked (the host's join
    // timeout): from then the map shows as its tiles come (#4933).
    if (match.phase !== "waiting") {
      viewport?.scene.showMapUnbaked();
    }
    // Phaser draws after each step, so by the second the match's first
    // frame is on screen: the host's countdown waits for that (#3852),
    // and on an env2 map for its first view's tiles (#4933).
    if (sceneFrames < 2 && viewport?.scene.mapInView() !== false) {
      sceneFrames += 1;
      if (sceneFrames === 2) {
        seat?.sceneReady();
        replaySeen = true;
        hideWaiting();
        if (replayPlaying) {
          replay?.play();
        }
      }
    }
    if (props !== undefined) {
      viewport?.scene.setProps(props());
    }
    compass.update(latestArena, viewed.selfSessionId);
    // For the e2e specs: whom the scene rings as your target (#4413).
    const ringed = latestArena.targetId ?? "";
    if (parent.dataset.target !== ringed) {
      parent.dataset.target = ringed;
    }
    // And who your team has called.
    const called = latestArena.calledId ?? "";
    if (parent.dataset.called !== called) {
      parent.dataset.called = called;
    }
    // And how many pings and compass line segments it has up (#2391).
    const marks = `${String(latestArena.pings.length)}/${String(latestArena.strokes.length)}`;
    if (parent.dataset.calls !== marks) {
      parent.dataset.calls = marks;
    }
    // For the e2e specs: whether your spawn bubble is drawn (#3909).
    const bubble = viewport?.scene.spawnBubbleShown() === true;
    if (bubble !== (parent.dataset.spawnBubble !== undefined)) {
      parent.toggleAttribute("data-spawn-bubble", bubble);
    }

    replayBar?.update(replay?.elapsedSeconds() ?? 0);
    markDeaths();
    if (seat === undefined) {
      // No self: the scoreboard, clock and result alone, and the target
      // frame shows the followed player.
      updateHud(
        hud,
        undefined,
        undefined,
        [],
        [],
        null,
        () => undefined,
        blocking(match.gates, match.breakables).segments,
        decksInSight(match.decks),
        viewed.timeLimitSeconds,
        mode,
        flagField?.beacon === true,
        latestArena.switches,
        latestArena.breakables,
        match,
      );
      updateFollowed(hud, followed, match);
      drawFollowedBar(followed, match);
      return;
    }
    const target = match.players.find((p) => p.sessionId === self?.targetSessionId);
    // `match` carries the score, clock and outcome. Omitting it
    // here left the scoreboard, the match clock and the victory banner
    // permanently blank: the server tracked all three and the HUD could
    // draw all three, and nothing connected them.
    refreshSkillBar(hud, seat.skillBar);
    updateHud(
      hud,
      self,
      target,
      seat.skillBar,
      seat.getAdrenaline(),
      seat.getAdrenalineLossIn(),
      (targetId) => seat.getChainMark(targetId),
      // The caster's layer's walls alone (#4974), as the host tests the cast.
      self === undefined
        ? []
        : sightOn(
            wallsInSight(match.gates, match.breakables),
            self.layer,
            blocking(match.gates, match.breakables).segments,
          ),
      decksInSight(match.decks),
      seat.timeLimitSeconds,
      mode,
      flagField?.beacon === true,
      latestArena.switches,
      latestArena.breakables,
      match,
    );
    updateRecharges(hud, seat.skillBar, seat.getRecharges(), seat.getQueuedSlot());
    renderWeaponSets(weaponSets, seat.weaponSets);
  };
  const offFrame = viewport?.onFrame(onFrame) ?? animationFrames(onFrame);

  // A misclick must never move you (#438): a left click walks, bodies
  // included, and keeps the target; a double one attacks (#4745). The right
  // button only picks, on its release, so a later drag can pan instead. A
  // watcher's drag still pans. With Show names held (#2738), a left click
  // on a body or name attacks it. The mouse and a finger each have their
  // own double.
  const clickDouble = createDoubleClick();
  const tapDouble = createDoubleClick();
  const offPointer =
    seat === undefined
      ? undefined
      : viewport?.onButton(({ button, phase, world, altKey, screen }) => {
          if (button === "left" && phase === "down") {
            const intents = primaryClickIntents(
              seat.getSnapshot(),
              latestArena ?? EMPTY_SNAPSHOT,
              world,
              nameReveal.held(),
              altKey,
              clickDouble,
              now(),
              screen,
            );
            for (const intent of intents) {
              seat.sendIntent(intent);
              if (intent.kind === "walk-to") {
                viewport.scene.showWalkMarker(world);
              }
            }
          } else if (button === "middle" && phase === "down" && latestArena !== undefined) {
            // A wheel click calls a foe, or pings the point (#443, #1055).
            const action = middleClickAction(
              seat.getSnapshot(),
              latestArena,
              world,
              nameReveal.held(),
            );
            if (action.kind === "call") {
              seat.sendCall(action.call);
            }
          }
        });
  /** A replay's click or tap on a body follows it (#6135). */
  const followAt = (world: Vec2, slop?: number): void => {
    const picked =
      replay === undefined || latestArena === undefined
        ? undefined
        : followPick(latestArena, replay.seats, world, slop);
    if (picked !== undefined) {
      follow(picked);
    }
  };
  const offFollowClick =
    replay === undefined
      ? undefined
      : viewport?.onButton(({ button, phase, world }) => {
          if (button === "left" && phase === "down") {
            followAt(world);
          }
        });
  // An RMB drag pans; a click picks (#442).
  camera?.onSecondaryClick((world) => {
    if (seat === undefined || latestArena === undefined) {
      return;
    }
    const intents = secondaryClickIntents(
      seat.getSnapshot(),
      latestArena,
      world,
      nameReveal.held(),
    );
    for (const intent of intents) {
      seat.sendIntent(intent);
    }
  });
  // A finger taps the ground to walk, a body to pick it, twice to attack
  // (#3781); a watcher's finger only pans and zooms, and in a replay picks
  // whom to follow.
  camera?.onTap((world, slop) => {
    followAt(world, slop);
    if (seat === undefined || latestArena === undefined) {
      return;
    }
    const intents = tapIntents(seat.getSnapshot(), latestArena, world, tapDouble, now(), slop);
    for (const intent of intents) {
      seat.sendIntent(intent);
      if (intent.kind === "walk-to") {
        viewport?.scene.showWalkMarker(world);
      }
    }
  });
  // A long-press walks to the ground below, as Alt+click (#3878).
  camera?.onLongPress((world) => {
    if (seat === undefined || latestArena === undefined) {
      return;
    }
    for (const intent of longPressIntents(latestArena, world)) {
      seat.sendIntent(intent);
      if (intent.kind === "walk-to") {
        viewport?.scene.showWalkMarker(world);
      }
    }
  });

  return {
    firstSnapshot: () => firstDrawn,
    summary: () => summary?.tables,
    chart: () => lastMatch?.chart,
    record: () => {
      const match = lastMatch;
      const self = match?.players.find((p) => p.sessionId === viewed.selfSessionId);
      if (
        seat === undefined ||
        tutorial !== undefined ||
        match?.phase !== "finished" ||
        match.summary === undefined ||
        self === undefined
      ) {
        return undefined;
      }
      // Read back through the wire's check: the snapshot holds what `ended` said.
      const ended = parseWireEnded(
        {
          winningTeam: match.winningTeam ?? null,
          endReason: match.endReason,
          summary: match.summary,
          clearSeconds: match.clearSeconds ?? null,
          teams: match.teams,
        },
        viewed.map.teamCount,
      );
      return ended === undefined
        ? undefined
        : {
            mapId: viewed.map.id,
            teamCount: viewed.map.teamCount,
            selfId: viewed.selfSessionId,
            selfTeam: self.team,
            durationSeconds: Math.round(match.elapsedSeconds),
            bots: match.players.filter((player) => player.bot).map((player) => player.sessionId),
            ended,
            chart: match.chart ?? null,
          };
    },
    camera: () => camera?.look(),
    splash: (at, layer) => {
      viewport?.scene.splashAt(at, layer);
    },
    setEndLine,
    setWarmup,
    async dispose(): Promise<void> {
      // Order matters: stop listening before tearing down, so a late
      // event cannot touch a destroyed scene.
      disposed = true;
      offFrame();
      guardUnload(false);
      offPointer?.();
      offFollowClick?.();
      coverObserver.disconnect();
      stopSettling();
      camera?.dispose();
      partyWindow.dispose();
      compass.dispose();
      delete parent.dataset.called;
      delete parent.dataset.spawnBubble;
      delete parent.dataset.calls;
      parent.style.removeProperty("--hud-height");
      parent.style.removeProperty("--replay-room");
      parent.style.removeProperty("--chat-beside-hud-width");
      parent.style.removeProperty("--chat-room");
      parent.style.removeProperty("--chat-left-of-party-width");
      parent.classList.remove("is-chat-above-hud");
      parent.classList.remove("is-replay");
      replayBar?.element.remove();
      nameReveal.detach();
      window.removeEventListener("keydown", handleKeyDown);
      detachMovement?.();
      matchSounds.dispose();
      matchMusic.dispose();
      reconnectCountdown.dispose();
      reconnectOverlay.destroy();
      // The scoreboard and target frame, the end-of-match column (result,
      // end line, summary) and mute button sit beside the HUD root, in the
      // shared viewport, so they go one by one or pile up per match.
      hud.root.remove();
      hud.slotTips.dispose();
      hud.effects.dispose();
      setToastHost(null);
      hud.top.remove();
      hud.end.remove();
      waiting?.remove();
      offMute();
      jukebox.dispose();
      optionsWindow.dispose();
      helpWindow.dispose();
      menu.dispose();
      detachFullscreen();
      hud.controls.remove();
      void viewport?.destroy();
      notice?.remove();
      await viewed.disconnect();
    },
  };
}
