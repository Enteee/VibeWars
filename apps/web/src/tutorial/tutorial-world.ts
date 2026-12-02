import {
  BOT_REACTION,
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
  NO_UPGRADES,
  PROFESSIONS,
  createRng,
  STARTER_BUILDS,
  createPathFinder,
  getSkill,
  isStandable,
  loadoutOf,
  loadoutSpec,
  nearestStandable,
  normalize,
  pointInPolygon,
  resolveLoadout,
  seedFromString,
  vec2,
  type Behaviour,
  type MatchRules,
  type NavGraph,
  type ParticipantSpec,
  type PlayerBuild,
  type ProfessionId,
  type ResolvedLoadout,
  type StepResult,
  type Vec2,
  type WeaponSetIndex,
} from "@vibewars/game-core";

import { mapMatchRules } from "@vibewars/game-maps/match-fields";

import { toRenderableWall } from "../match-view.js";
import { arenaMap, hostMap, mapStructure } from "../net/maps.js";
import { DEFAULT_STEP, VIEW_ASPECT, VIEW_STEPS, type Size } from "../render/camera-rig.js";
import { pickSurface, shapeOutline } from "../render/layer-surfaces.js";
import { elevationOf } from "../render/render-order.js";
import type { MapStructure, RenderableWall } from "../render/arena-snapshot.js";
import type { Professions } from "../training/local-connection.js";
import {
  SPLASH_RULES,
  splashGraph,
  splashParticipants,
  splashSpawn,
  type SplashMap,
} from "../ui/splash-fight.js";

import { bandRows, minionBand, type BandMinion } from "./minion-band.js";
import { inwardStart, teleporterSpot } from "./tutorial-start.js";

/** The player's profession: a Warrior, the plainest to learn on. */
export const PLAYER_PROFESSION: ProfessionId = "warrior";
/** What the tutor may be (Q69): any profession but the player's, so the two never look alike. */
export const TUTOR_PROFESSIONS: readonly ProfessionId[] = (
  Object.keys(PROFESSIONS) as ProfessionId[]
).filter((profession) => profession !== PLAYER_PROFESSION);

/** The tutor's profession for one run (#3222), drawn afresh each time from `random` in [0, 1). */
export function drawTutorProfession(random: () => number): ProfessionId {
  const drawn = TUTOR_PROFESSIONS[Math.floor(random() * TUTOR_PROFESSIONS.length)];
  if (drawn === undefined) {
    throw new Error("no profession for the tutor");
  }
  return drawn;
}

export const SELF_ID = "tutorial-you";
export const TUTOR_ID = "tutorial-tutor";
/** Where the tutor stands, from the player's start. */
const TUTOR_POST = vec2(160, 0);
/** Where the mark glows, from the tutor's post. */
const MARK_OFFSET = vec2(0, 70);
/** Where the tutor waits by the teleporter (#3222), from its pad. */
const BESIDE_PAD = vec2(70, 0);
/** The default view's half, in world units: how far the start keeps from every edge. */
const HALF_VIEW = vec2(
  (VIEW_STEPS[DEFAULT_STEP].height * VIEW_ASPECT) / 2,
  VIEW_STEPS[DEFAULT_STEP].height / 2,
);
/**
 * A foe in the tutorial (#3221) goes no nearer the start, the tutor's
 * post or the mark than this, and picks a fight no further than
 * `FOE_AGGRO_PAST_LEASH` past where it stops.
 */
export const FOE_KEEP_OFF = 700;
const FOE_AGGRO_PAST_LEASH = 200;
/**
 * How far ahead of the pair, towards the centre, their side's bots start
 * and come back (#3221), so none walks over the pair or the mark.
 */
const ALLY_AHEAD = 400;
/** The longest the front (#4524) lasts, won or not: its rules' time limit. */
export const TUTORIAL_FRONT_SECONDS = 120;
/**
 * The sim time an unwon front ends at: the start of the tick that would
 * reach `TUTORIAL_FRONT_SECONDS`, less half a tick, as summed ticks land a
 * hair either side of it. The HUD clock counts down to it, so the draw
 * reads 0:00, not the 0:01 that last tick rounds up to.
 */
const FRONT_ENDS_AT = TUTORIAL_FRONT_SECONDS - 1.5 / RULESET.tickRateHz;
/** How far round a body the sky must be open, so no deck edge cuts it. */
const OPEN_CLEARANCE = 40;
/** The rings searched for an open start, outward from the first pick. */
const OPEN_SEARCH_STEP = 60;
const OPEN_SEARCH_RINGS = 20;
const OPEN_SEARCH_ANGLES = 16;
/** World units between the samples down a deck's drawn side. */
const SIDE_SAMPLE = 8;
/** What a tutorial foe never casts: a body of its own, or a step past its leash. */
const FOE_BANNED_EFFECTS: ReadonlySet<string> = new Set(["summon", "shadow-step"]);

/** The tutorial's fight, built and not yet stepped. */
export interface TutorialWorld {
  readonly map: SplashMap;
  readonly simulation: MatchSimulation;
  readonly playerBuild: PlayerBuild;
  readonly tutorBuild: PlayerBuild;
  /** Where the tutor stands for station 1, beside the mark. */
  readonly post: Vec2;
  /** Where station 1 sends the player. */
  readonly mark: Vec2;
  /** The teleporter's pad (#3222), north of the start: found in station 2, stepped on in 3. */
  readonly teleporter: Vec2;
  /** Where the tutor walks for station 3, beside the pad. */
  readonly besidePad: Vec2;
  /** The layer the pair and the mark stand on. */
  readonly ground: number;
  /** Each foe's guard (#3257): its post and leash, which keep it off the pair's places. */
  readonly foes: readonly Guard[];
}

/** A tutorial foe's behaviour. */
export type Guard = Extract<Behaviour, { kind: "guard" }>;

/**
 * A foe's in the tutorial (#3221): it guards `post`, its spawn, on a leash
 * that reaches the centre, or `FOE_KEEP_OFF` short of the nearest of the
 * pair's places if that is nearer, so it meets the fight in the middle and
 * never comes to the pair.
 */
function guarding(post: Vec2, centre: Vec2, pair: readonly Vec2[]): Guard {
  const reach = Math.max(
    0,
    Math.min(
      Math.hypot(centre.x - post.x, centre.y - post.y),
      ...pair.map((at) => Math.hypot(at.x - post.x, at.y - post.y) - FOE_KEEP_OFF),
    ),
  );
  return {
    kind: "guard",
    post,
    aggroUnits: reach + FOE_AGGRO_PAST_LEASH,
    leashUnits: reach,
    rooted: false,
    thinkSeconds: 0.25,
  };
}

/**
 * Whether `value`, a skill or anything in it, holds an effect of one of
 * `kinds`, however deep in a condition it sits. It matches `kind` on
 * any object in the tree, so a nested object that is not an effect but
 * shares one of those kinds would match too; no skill has one today.
 */
function holdsEffect(value: unknown, kinds: ReadonlySet<string>): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => holdsEffect(item, kinds));
  }
  if (typeof value !== "object" || value === null) {
    return false;
  }
  if ("kind" in value && typeof value.kind === "string" && kinds.has(value.kind)) {
    return true;
  }
  return Object.values(value).some((item) => holdsEffect(item, kinds));
}

/**
 * The builds a tutorial foe may play (#3221): none that raises a body or
 * keeps a pet, which follows no leash of its owner's post, or steps
 * through shadow past its own.
 */
const FOE_BUILDS = STARTER_BUILDS.filter((build) =>
  build.skillBar.every((id) => {
    const skill = id === null ? undefined : getSkill(id);
    return skill?.companion === undefined && !holdsEffect(skill, FOE_BANNED_EFFECTS);
  }),
);

/** The starter build of `profession`: what the player and the tutor play. */
export function houseBuild(profession: ProfessionId): PlayerBuild {
  const build = STARTER_BUILDS.find((candidate) => candidate.primaryProfession === profession);
  if (build === undefined) {
    throw new Error(`no starter build for ${profession}`);
  }
  return build;
}

/** The heal the player's build carries for station 6 (#3303), and its slot: the eighth. */
export const TUTORIAL_HEAL = "monk.heal-other";
export const TUTORIAL_HEAL_SLOT = 7;

/** The bow the tutor hands over at the high ground (#4591), for station 10 to shoot (#4527). */
export const TUTORIAL_BOW = "flatbow";
/** The weapon set it goes in: the second. */
export const TUTORIAL_BOW_SET: WeaponSetIndex = 1;

/**
 * The player's build for the whole tutorial (#3303): the Warrior starter,
 * with Monk as its secondary and `TUTORIAL_HEAL` in the eighth slot, so
 * there is an ally's heal to teach, and its second weapon set empty until
 * the tutor hands over the bow (#4591). Non-elite, so the build stays legal.
 */
export function tutorialPlayerBuild(): PlayerBuild {
  const starter = houseBuild(PLAYER_PROFESSION);
  const [first, , third, fourth] = starter.equipment.weaponSets;
  return {
    ...starter,
    equipment: { ...starter.equipment, weaponSets: [first, null, third, fourth] },
    secondaryProfession: "monk",
    skillBar: starter.skillBar.map((id, slot) =>
      slot === TUTORIAL_HEAL_SLOT ? TUTORIAL_HEAL : id,
    ),
  };
}

/** `build` with `TUTORIAL_BOW` in its second weapon set (#4591): what the high ground hands over. */
export function withBow(build: PlayerBuild): PlayerBuild {
  const [first, , third, fourth] = build.equipment.weaponSets;
  return {
    ...build,
    equipment: {
      ...build.equipment,
      weaponSets: [
        first,
        {
          mainHand: { weaponId: TUTORIAL_BOW, requirementAttributeId: null, upgrades: NO_UPGRADES },
          offHand: null,
        },
        third,
        fourth,
      ],
    },
  };
}
/** `build` resolved as a match does. */
function resolved(build: PlayerBuild): ResolvedLoadout {
  const loadout = loadoutOf(build);
  return resolveLoadout(
    {
      primaryProfession: loadout.primaryProfession,
      secondaryProfession: loadout.secondaryProfession,
      allocatedRanks: loadout.attributeRanks,
      equipment: loadout.equipment,
    },
    RULESET.combat,
  );
}

/**
 * The tutor hands `id`, whose build is `build`, the bow (#4591): into
 * its empty second set, the body left as it is, mid-tutorial.
 */
export function handBow(simulation: MatchSimulation, id: string, build: PlayerBuild): void {
  const set = resolved(withBow(build)).weaponSets[TUTORIAL_BOW_SET];
  simulation.armWeaponSet(id, TUTORIAL_BOW_SET, set);
}

/** One of the tutorial's bodies on the pair's side, `build` resolved as a match does. */
export function body(
  id: string,
  build: PlayerBuild,
  spawn: Vec2,
  behaviour: Behaviour | undefined,
): ParticipantSpec {
  return {
    id,
    team: 0,
    skillBar: loadoutOf(build).skillBar,
    ...loadoutSpec(resolved(build)),
    spawn,
    facing: 0,
    ...(behaviour === undefined ? {} : { behaviour }),
  };
}

/**
 * The player's start, the tutor's post and the mark, laid out from
 * `from`; `undefined` when the post or the mark is not standable where it
 * belongs (#4352): snapped out of a wall, both went to one spot, the tutor
 * stood on the mark, and a tap on the mark targeted the tutor.
 */
function placesFrom(graph: NavGraph, from: Vec2): readonly [Vec2, Vec2, Vec2] | undefined {
  const start = nearestStandable(graph, from);
  const post = vec2(start.x + TUTOR_POST.x, start.y + TUTOR_POST.y);
  const mark = vec2(post.x + MARK_OFFSET.x, post.y + MARK_OFFSET.y);
  return isStandable(graph, post) && isStandable(graph, mark) ? [start, post, mark] : undefined;
}

/**
 * Whether the ground at `at` is drawn in plain view (#3221): not on a
 * ramp, no deck or ramp over it, nor its lifted top or the side it draws
 * down to the ground in front of it, and a click on it names the ground
 * there, not a floor drawn over it.
 */
export function inOpenView(
  structure: MapStructure,
  walls: readonly RenderableWall[],
  at: Vec2,
): boolean {
  const { ground } = structure;
  if (pickSurface(structure, walls, at, false).layer !== ground) {
    return false;
  }
  if (structure.transitions.some((ramp) => pointInPolygon(at, shapeOutline(ramp.area)))) {
    return false;
  }
  // A ramp is drawn up to its top layer, as a deck is (#3222): a spot on
  // canyon's arch ramp read as open, and its pad hid under the arch.
  const raised = [
    ...structure.decks.map((deck) => ({ layer: deck.layer, shape: deck.footprint })),
    ...structure.transitions.map((ramp) => ({
      layer: Math.max(ramp.from, ramp.to),
      shape: ramp.area,
    })),
  ];
  return !raised.some(({ layer, shape }) => {
    if (layer <= ground) {
      return false;
    }
    const outline = shapeOutline(shape);
    const lift = elevationOf(layer, ground);
    for (let rise = 0; rise <= lift; rise += SIDE_SAMPLE) {
      if (pointInPolygon(vec2(at.x, at.y + rise), outline)) {
        return true;
      }
    }
    return pointInPolygon(vec2(at.x, at.y + lift), outline);
  });
}

/** Whether a body at `at` stands under open sky, `OPEN_CLEARANCE` all round. */
function openAround(covered: (at: Vec2) => boolean): (at: Vec2) => boolean {
  return (at) =>
    !covered(at) &&
    [0, 1, 2, 3].every(
      (quarter) =>
        !covered(
          vec2(
            at.x + Math.cos((quarter * Math.PI) / 2) * OPEN_CLEARANCE,
            at.y + Math.sin((quarter * Math.PI) / 2) * OPEN_CLEARANCE,
          ),
        ),
    );
}

/**
 * The pair's places nearest `from` with open sky over all three (#3221):
 * a first-timer's first look at their body is never a ghost under a deck.
 * Throws when nothing in reach is open and laid out whole (#4352); the
 * test over every map keeps that from shipping.
 */
function openPlaces(
  graph: NavGraph,
  from: Vec2,
  open: (at: Vec2) => boolean,
): readonly [Vec2, Vec2, Vec2] {
  for (let ring = 0; ring <= OPEN_SEARCH_RINGS; ring += 1) {
    const angles = ring === 0 ? 1 : OPEN_SEARCH_ANGLES;
    for (let index = 0; index < angles; index += 1) {
      const angle = (index / angles) * Math.PI * 2;
      const radius = ring * OPEN_SEARCH_STEP;
      const places = placesFrom(
        graph,
        vec2(from.x + Math.cos(angle) * radius, from.y + Math.sin(angle) * radius),
      );
      if (places?.every(open) === true) {
        return places;
      }
    }
  }
  throw new Error(`no open places for the tutorial near ${String(from.x)},${String(from.y)}`);
}

/**
 * The first-time tutorial's fight (#3218, #3221): the menu's bots on
 * `mapId`, the foes held off the pair, the player inward from their side's
 * spawn under open sky, and the tutor, a `tutorProfession`, walking in
 * from the row behind. The teleporter (#3222) stands north of the mark,
 * just past the default view on a canvas of `viewport`.
 */
export function tutorialWorld(
  mapId: string,
  teamSize: number,
  seed: string,
  tutorProfession: ProfessionId,
  viewport: Size,
): TutorialWorld {
  // Two sides, as the front has: a third team's spawn and objectives go (#4356).
  const map = hostMap(mapId, 2);
  if (map === undefined) {
    throw new Error(`no map ${mapId} for the tutorial`);
  }
  const fight = { mapId, teamSize, still: false } as const;
  const graph = splashGraph(map);
  const { structure, wallLayers, wallRocks } = mapStructure(mapId);
  const walls = map.descriptor.walls.map((wall, at) =>
    toRenderableWall(wall, wallLayers[at] ?? 0, wallRocks[at]),
  );
  const ground = structure.ground;
  // Inward from the background's spawn, so the view is filled.
  const edge = splashSpawn(graph, map, fight, 0, teamSize);
  const open = openAround((at) => !inOpenView(structure, walls, at));
  const [spawn, post, mark] = openPlaces(graph, inwardStart(edge, map.descriptor, HALF_VIEW), open);
  const standable = (at: Vec2): Vec2 => nearestStandable(graph, at);
  // Measured from the mark, where the player stands when they look
  // (#3970): the look counts only while it is the current station.
  const paths = createPathFinder(graph);
  const walk = (to: Vec2): number | undefined => {
    const path = paths.find(mark, to);
    if (path === undefined) {
      return undefined;
    }
    let length = 0;
    let from = mark;
    for (const point of path) {
      length += Math.hypot(point.x - from.x, point.y - from.y);
      from = point;
    }
    return length;
  };
  const teleporter = teleporterSpot(mark, viewport, standable, open, walk);
  const besidePad = standable(vec2(teleporter.x + BESIDE_PAD.x, teleporter.y + BESIDE_PAD.y));
  // The tutor walks in from the row behind, moved as far.
  const behind = splashSpawn(graph, map, fight, 0, teamSize + 1);
  const tutorSpawn = nearestStandable(
    graph,
    vec2(behind.x + spawn.x - edge.x, behind.y + spawn.y - edge.y),
  );
  const centre = vec2(map.descriptor.width / 2, map.descriptor.height / 2);
  // Their side's bots, moved as far as the pair and then ahead of it,
  // the way their side faces. They hold that front rather than escort
  // the pair (#3833), or they would follow the tutor onto the mark.
  const forward = Math.hypot(centre.x - edge.x, centre.y - edge.y);
  const ahead = (from: Vec2): Vec2 =>
    forward === 0
      ? from
      : vec2(
          from.x + spawn.x - edge.x + ((centre.x - edge.x) / forward) * ALLY_AHEAD,
          from.y + spawn.y - edge.y + ((centre.y - edge.y) / forward) * ALLY_AHEAD,
        );
  const playerBuild = tutorialPlayerBuild();
  const tutorBuild = houseBuild(tutorProfession);
  const foes: Guard[] = [];
  const { simulation } = fightOn(
    map,
    fight,
    graph,
    seed,
    "battlefield",
    (bot) => {
      if (bot.team === 0) {
        const spot = nearestStandable(graph, ahead(bot.spawn));
        return bot.behaviour?.kind === "play-build"
          ? { ...bot, spawn: spot, behaviour: { ...bot.behaviour, escort: false } }
          : { ...bot, spawn: spot };
      }
      const guard = guarding(bot.spawn, centre, [spawn, post, mark, teleporter, besidePad]);
      foes.push(guard);
      return { ...bot, behaviour: guard };
    },
    [
      body(SELF_ID, playerBuild, spawn, undefined),
      // Walked as a player is, so the session can send it on (#3222):
      // a behaviour would take its walk back every tick.
      body(TUTOR_ID, tutorBuild, tutorSpawn, undefined),
    ],
  );
  // The tutor walks over and stays by the mark.
  simulation.walkTo(TUTOR_ID, post, ground);
  return {
    map,
    simulation,
    playerBuild,
    tutorBuild,
    post,
    mark,
    ground,
    teleporter,
    besidePad,
    foes,
  };
}

/**
 * The front's match (#4524): it lasts `TUTORIAL_FRONT_SECONDS` of sim
 * time at most. At `FRONT_ENDS_AT`, before the step that would reach it,
 * a match nobody has won ends a draw, so the mode's own time-up never
 * decides: not annihilation's defeat, not kill-count's sudden death.
 */
class FrontSimulation extends MatchSimulation {
  public override step(dt: number): StepResult {
    if (this.elapsedSeconds >= FRONT_ENDS_AT) {
      this.endInDraw();
    }
    return super.step(dt);
  }
}
/** Where a tutorial fight stands (#3334): the battlefield it begins on, or the front it ends at. */
type FightKind = "battlefield" | "front";

/**
 * The menu's bots on `map`, `fight.teamSize` a side, their builds drawn
 * from `seed`, each placed by `place`, then `pair`. On the battlefield
 * the foes play only `FOE_BUILDS`, nobody wins and none of the map's
 * objectives stand; the front (#3334) is the map's mode, whole, on every
 * starter build.
 */
function fightOn(
  map: SplashMap,
  fight: { readonly mapId: string; readonly teamSize: number; readonly still: false },
  graph: NavGraph,
  seed: string,
  kind: FightKind,
  place: (bot: ParticipantSpec) => ParticipantSpec,
  pair: readonly ParticipantSpec[],
): {
  readonly simulation: MatchSimulation;
  readonly professions: ReadonlyMap<string, Professions>;
  readonly rules: MatchRules;
} {
  const builds = createRng(seedFromString(`builds-${seed}`));
  const bots = splashParticipants(
    map,
    fight,
    graph,
    (team) => (team === 0 || kind === "front" ? STARTER_BUILDS : FOE_BUILDS),
    // The bots' builds follow the seed too, so a seed is one whole world.
    () => builds.nextFloat(),
  );
  const participants = [...bots.participants.map(place), ...pair];
  const rules: MatchRules =
    kind === "battlefield"
      ? SPLASH_RULES
      : {
          ...mapMatchRules(arenaMap(fight.mapId), map.mode),
          timeLimitSeconds: TUTORIAL_FRONT_SECONDS,
        };
  const simulation =
    kind === "battlefield"
      ? new MatchSimulation({
          seed,
          ruleset: RULESET,
          matchRules: rules,
          teamCount: map.descriptor.teamCount,
          walls: map.walls,
          bounds: map.bounds,
          // Its layers, as a match has them: a walk on a map whose ground is not
          // its lowest layer names that layer, which a flat world refuses.
          layers: map.layers,
          participants,
        })
      : new FrontSimulation({
          seed,
          ruleset: RULESET,
          matchRules: rules,
          teamCount: map.descriptor.teamCount,
          walls: map.walls,
          gates: map.gates,
          switches: map.switches,
          teleports: map.teleports,
          breakables: map.breakables,
          switchedDecks: map.switchedDecks,
          bounds: map.bounds,
          layers: map.layers,
          zones: map.zones,
          shrines: map.shrines,
          guildLords: map.guildLords,
          flagField: map.flagField,
          relicField: map.relicField,
          ghostField: map.ghostField,
          capturePoints: map.capturePoints,
          startLine: map.startLine,
          guards: map.guards,
          participants,
        });
  return { simulation, professions: bots.professions, rules };
}

/** Where the tutor stands beside the player as they arrive at the front. */
const TUTOR_BESIDE = vec2(0, 70);

/** The tutorial's last fight (#3334), built and not yet stepped. */
export interface FrontWorld {
  readonly map: SplashMap;
  readonly simulation: MatchSimulation;
  /** Each bot's, as a match's snapshot carries them. */
  readonly professions: ReadonlyMap<string, Professions>;
  /** Where the pair arrive: their own side's spawn. */
  readonly arrival: Vec2;
  readonly ground: number;
  /** The rules its match plays by: the map mode's, ended at `TUTORIAL_FRONT_SECONDS` (#4524). */
  readonly rules: MatchRules;
  /** The match clock the HUD counts down (#4524): to the moment an unwon front ends. */
  readonly timeLimitSeconds: number;
}

/**
 * Back to the front (#3334): a fresh fight of the menu's bots on `mapId`,
 * `teamSize` a side, played as the map's mode to its end. The pair are
 * on the side they stood with on the battlefield, the tutor now one of
 * its bots on `tutorBuild`. They arrive at their own side's spawn, with
 * its bots as the match starts: behind the foes, the foes still stood on
 * their spawn with nobody else to fight, was a death in seconds, the
 * tutorial's last impression. The `band` of minions still standing as
 * they left the canyon (#4554) comes too, following the tutor, in rows
 * behind it, off the foes' side (#4580): round it, they boxed it in.
 */
export function frontWorld(
  seed: string,
  mapId: string,
  teamSize: number,
  playerBuild: PlayerBuild,
  tutorBuild: PlayerBuild,
  band: readonly BandMinion[],
): FrontWorld {
  // Two sides, as the battlefield has: a third team's objectives go.
  const map = hostMap(mapId, 2);
  if (map === undefined) {
    throw new Error(`no map ${mapId} for the tutorial's front`);
  }
  const fight = { mapId, teamSize, still: false } as const;
  const graph = splashGraph(map);
  const { structure } = mapStructure(mapId);
  const middle = (teamSize - 1) / 2;
  const arrival = splashSpawn(graph, map, fight, 0, middle);
  const tutorAt = nearestStandable(
    graph,
    vec2(arrival.x + TUTOR_BESIDE.x, arrival.y + TUTOR_BESIDE.y),
  );
  const bot = { kind: "play-build", reaction: BOT_REACTION } as const;
  const { simulation, professions, rules } = fightOn(
    map,
    fight,
    graph,
    seed,
    "front",
    (spec) => spec,
    [body(SELF_ID, playerBuild, arrival, undefined), body(TUTOR_ID, tutorBuild, tutorAt, bot)],
  );
  const foesAt = splashSpawn(graph, map, fight, 1, middle);
  const away = normalize(vec2(tutorAt.x - foesAt.x, tutorAt.y - foesAt.y));
  const spots = bandRows(tutorAt, away, band.length).map((at) => nearestStandable(graph, at));
  for (const spec of minionBand(spots, structure.ground, TUTOR_ID, band)) {
    simulation.add(spec);
  }
  return {
    map,
    simulation,
    professions,
    arrival,
    ground: structure.ground,
    rules,
    timeLimitSeconds: FRONT_ENDS_AT,
  };
}

/**
 * The tutor's charge at the front (#4580): it storms off toward the
 * nearest living foe, its band at its heels, and its bot fights from
 * wherever that brings it. With no foe standing, it stays put.
 */
export function chargeAtFront(simulation: MatchSimulation): void {
  const tutor = simulation.get(TUTOR_ID);
  if (tutor === undefined) {
    return;
  }
  const foes = [...simulation.participants()].filter(
    ({ combatant }) => combatant.team !== tutor.combatant.team && !combatant.dead,
  );
  const off = (at: Vec2): number => Math.hypot(at.x - tutor.position.x, at.y - tutor.position.y);
  const nearest = foes.reduce<(typeof foes)[number] | undefined>(
    (best, foe) => (best === undefined || off(foe.position) < off(best.position) ? foe : best),
    undefined,
  );
  if (nearest !== undefined) {
    simulation.walkTo(TUTOR_ID, nearest.position, nearest.layer);
  }
}
