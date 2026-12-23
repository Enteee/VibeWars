import {
  flagFieldOf,
  mapSimulationFields,
  relicFieldOf,
  seatedObjectives,
  shrinesOf,
  type MapShrine,
} from "@vibewars/game-maps/match-fields";
import { pointInShape, shapeVertices } from "@vibewars/game-maps/geometry";
import { polygonCentre } from "@vibewars/game-core";
import { dropOffOutward, type GateLook, type MapData } from "@vibewars/game-maps/schema";
import arenaCards from "./arena-cards.json" with { type: "json" };
import { bundledMaps } from "./bundled-maps.js";
import type { BreakableTarget } from "../render/breakable-objects.js";
import { linkTargets, type SwitchTarget } from "../render/switch-link.js";
import { warmFireLights } from "../render/lighting-model.js";
import { outsideRim } from "../render/outside-land.js";
import { roughPavings } from "./rough-pavings.js";
import benchFlat from "@vibewars/game-maps/bench/flat-map.json" with { type: "json" };
import benchReference from "@vibewars/game-maps/bench/reference-map.json" with { type: "json" };
import tutorialCanyon from "@vibewars/game-maps/tutorial/tutorial-canyon/map.json" with { type: "json" };
import type { FlagField, MatchMode, RelicField } from "@vibewars/game-core";
import { ELITE_ZAISHEN_MAP } from "@vibewars/game-core";
import {
  isTeamArena,
  teamSizeOf,
  type LobbyMode,
  type QueueMode,
  type WireTeamCount,
  type GateDescriptor,
  type SwitchDescriptor,
  type TeleportDescriptor,
  type BreakableDescriptor,
  type WallDescriptor,
} from "@vibewars/game-protocol";
import type { HostMap, LobbySnapshot } from "@vibewars/game-session";
import {
  FLAT_STRUCTURE,
  placedDecks,
  type MapDeck,
  type MapStructure,
} from "../render/arena-snapshot.js";
import { BARE_REFERENCE } from "../render/whole-screen-passes.js";
import { TRAINING_MAPS } from "../training/maps.js";
import { TUTORIAL_CANYON } from "../tutorial/canyon-map.js";

/**
 * The arenas a lobby can be played on (#403), as the host's browser
 * builds them: the server used to load these from disk and serve the list
 * at `/api/maps`.
 *
 * The page starts with their cards, `arena-cards.json`, and loads an arena's
 * file when it is to be played or drawn (#5798): `loadArenaMap`. CI validates
 * the JSON, not the page (`bundledMaps`, #3679).
 */
/**
 * The render bench's yardstick (#3255), its flat baseline, which the
 * tutorial's e2e also walks (#3444), and the tutorial's canyon it measures
 * (#3245): in its build only. A player build folds this to false and drops
 * the JSON, ids and all; Node (vitest, e2e) has no define.
 */
const BENCH_MAPS =
  typeof __VIBEWARS_BENCH_REFERENCE__ !== "undefined" && __VIBEWARS_BENCH_REFERENCE__
    ? bundledMaps([benchReference, benchFlat, tutorialCanyon])
    : [];

/** What the menus and the queue need of an arena, known before its file is loaded (#5798). */
export interface MapCard {
  readonly id: string;
  readonly name: string;
  readonly mode: MatchMode;
  readonly teamSizes: readonly number[];
  readonly teams: MapData["teams"];
  readonly width: number;
  readonly height: number;
  readonly relicCarry?: NonNullable<MapData["relicCarry"]>;
  /** Whether it is one of the Hall of Heroes' (#2700). */
  readonly halls: boolean;
  /** Whether it plays by the Threefold Keep's rules. */
  readonly keep: boolean;
}

/** `map`'s card, as `scripts/maps/arena-cards.mjs` writes it to `arena-cards.json`. */
export function cardOf(map: MapData): MapCard {
  return {
    id: map.id,
    name: map.name,
    mode: map.mode,
    teamSizes: map.teamSizes,
    teams: map.teams,
    width: map.width,
    height: map.height,
    ...(map.relicCarry === undefined ? {} : { relicCarry: map.relicCarry }),
    halls: map.halls === true,
    keep: map.keep === true,
  };
}

/** The arenas in the order every list and draw keeps. */
const ARENA_ORDER: readonly string[] = [
  // Kill Count's and Priest Annihilation's, then the Annihilation arenas, smallest first.
  "ember-pits",
  "jungle-ruins",
  "arena-crossroads",
  "arena-canyon",
  "arena-long-hall",
  // The medium arenas (#2604, #2605).
  "sandstone-steps",
  "frozen-crossing",
  "ashen-courtyard",
  "moss-vale",
  // The large arenas (#2607, #2609).
  "canthan-terraces",
  "sunken-bastion",
  "shiverpeak-pass",
  "elonian-plateau",
  // The Guild Battle's (#1222).
  "guild-hall-isle",
  // The Relic Run's (#1374, #2551).
  "cinder-sanctum",
  "broken-tower",
  // King of the Hill's (#1377, #2552).
  "threefold-keep",
  // The Heroes' Ascent's last round (#1995): a Hosted Game's pick until the progression places it.
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
  "hall-of-heroes-capture",
  // The Heroes' Ascent's own (#2694), and a Hosted Game's pick.
  "barrow-field",
  "elite-zaishen-battle",
  // The Heroes' Ascent's own (#2693): a Hosted Game's pick until the progression places them.
  "hollow-deep",
  "blackwater-ford",
  "mosslit-cairns",
  "wardens-gallery",
  // The Heroes' Ascent's own, in Golden Gates' slot (#2697).
  "brazen-causeway",
  // Capture Points' (#1378, #2551).
  "scarred-earth",
];

const CARDS_BY_ID: ReadonlyMap<string, MapCard> = new Map(
  (arenaCards as readonly MapCard[]).map((card) => [card.id, card]),
);

/** Every arena's card, in `ARENA_ORDER`, the bench's last. */
export const ARENA_CARDS: readonly MapCard[] = [
  ...ARENA_ORDER.map((id) => {
    const card = CARDS_BY_ID.get(id);
    if (card === undefined) {
      throw new Error(`no card for ${id}: run pnpm run regen`);
    }
    return card;
  }),
  ...BENCH_MAPS.map(cardOf),
];

/** The card of the arena `mapId` names, `undefined` for none. */
export function arenaMap(mapId: string): MapCard | undefined {
  return ARENA_CARDS.find((candidate) => candidate.id === mapId);
}

/**
 * Each arena's file, a chunk of its own: its directory is its id (`maps.test.ts`). A function,
 * since the e2e specs import this module in Node, which has no `import.meta.glob`.
 */
const mapFiles = (): ReadonlyMap<string, () => Promise<MapData>> =>
  new Map(
    Object.entries(
      import.meta.glob<MapData>("../../../../packages/game-maps/maps/*/map.json", {
        import: "default",
      }),
    ),
  );

/** The arena files this page has loaded, the bench's from the start. */
const loaded = new Map<string, MapData>(BENCH_MAPS.map((map) => [map.id, map]));

/** An arena read before `loadArenaMap` brought its file: a forgotten await. */
export class MapNotLoaded extends Error {
  constructor(mapId: string) {
    super(`the map ${mapId} is not loaded yet`);
    this.name = "MapNotLoaded";
  }
}

/** Load the arena `mapId`'s file, once a page; rejects for no such arena. */
export async function loadArenaMap(mapId: string): Promise<MapData> {
  const known = loaded.get(mapId);
  if (known !== undefined) {
    return known;
  }
  // Keyed by our own card's id, never by the caller's string.
  const card = arenaMap(mapId);
  const load = card && mapFiles().get(`../../../../packages/game-maps/maps/${card.id}/map.json`);
  if (load === undefined) {
    throw new Error(`no arena named ${JSON.stringify(mapId)}`);
  }
  const map = await load();
  loaded.set(mapId, map);
  return map;
}

/** Load each of the arenas `mapIds`. */
export async function loadArenaMaps(mapIds: readonly string[]): Promise<void> {
  await Promise.all(mapIds.map(loadArenaMap));
}

/** The arena a new lobby starts on, the server's default before (#403). */
export const DEFAULT_ARENA_ID = "arena-crossroads";

/** The lobby's map ids, the default first, as `createLobbyHost` wants them. */
export function arenaIds(): string[] {
  return [
    DEFAULT_ARENA_ID,
    ...ARENA_CARDS.map((map) => map.id).filter((id) => id !== DEFAULT_ARENA_ID),
  ];
}

/**
 * The match modes a lobby of each mode plays (#1453, #1526); `undefined`
 * for every map. Random Arena's lobby never starts a coded match, so its
 * maps do not matter.
 */
export const LOBBY_MODE_MATCH_MODES: Readonly<Record<LobbyMode, readonly MatchMode[] | undefined>> =
  {
    "random-arena": undefined,
    "team-arena": ["annihilation", "kill-count", "priest-annihilation"],
    "heroes-ascent": [
      "annihilation",
      "priest-annihilation",
      "relic-run",
      "king-of-the-hill",
      "capture-points",
    ],
    gvg: ["guild-battle"],
    "hosted-game": undefined,
  };

/** The Hall of Heroes (#2700): one map per mode, so the map draw is the mode draw. */
export const HALL_OF_HEROES_MAPS: readonly string[] = [
  "hall-of-heroes-king",
  "hall-of-heroes-relic",
  "hall-of-heroes-capture",
];

/**
 * Maps only a queued Heroes' Ascent's last round plays (#1996): a coded
 * Ascent lobby never draws the Hall of Heroes (#1995).
 */
const ASCENT_FINALE_ONLY: readonly string[] = HALL_OF_HEROES_MAPS;

/** Heroes' Ascent maps (#2693, #2694) whose modes Random and Team Arena also play: neither draws them. */
const ASCENT_ONLY: readonly string[] = [
  "barrow-field",
  "hollow-deep",
  "blackwater-ford",
  "mosslit-cairns",
  "wardens-gallery",
  "brazen-causeway",
  ELITE_ZAISHEN_MAP,
];

/**
 * The bench's maps' ids: the Hosted lobby offers them, which is how the
 * bench picks one, but no draw ever does. The e2e build is a bench build too,
 * so its Random Arena still draws from the player's pool. Read from the maps,
 * so a player build holds no bench id (ci.yml checks).
 */
const BENCH_ONLY: readonly string[] = BENCH_MAPS.map(({ id }) => id);

/**
 * Each lobby mode's map ids (#1526), in `arenaIds`' order, as `createLobbyHost` wants them: a
 * team mode's only those that suit its team size (#2108), so its draw never seats 8 on a map
 * for 4. A Hosted Game's and a Team Arena's are every one of every size: the lobby keeps those
 * of the size its host picks (#2104, #2107).
 */
export function modeMapIds(): Record<LobbyMode, string[]> {
  const of = (mode: LobbyMode, size?: number): string[] => {
    const modes = LOBBY_MODE_MATCH_MODES[mode];
    return arenaIds().filter(
      (id) =>
        id !== ELITE_ZAISHEN_MAP &&
        (mode === "hosted-game" || (!ASCENT_ONLY.includes(id) && !BENCH_ONLY.includes(id))) &&
        (modes === undefined || modes.includes(mapMode(id))) &&
        (size === undefined || suits(id, size)),
    );
  };
  return {
    "random-arena": of("random-arena"),
    "team-arena": of("team-arena"),
    "heroes-ascent": ASCENT_PROGRESSION.filter((id) => !ASCENT_FINALE_ONLY.includes(id)),
    gvg: of("gvg", teamSizeOf("gvg")),
    "hosted-game": of("hosted-game"),
  };
}

/** Team Arena's map ids at `size` a side (#2107), in `arenaIds`' order: its modes' maps that suit it (#2108). */
export function teamArenaMapIds(size: number): string[] {
  const modes = LOBBY_MODE_MATCH_MODES["team-arena"] ?? [];
  return arenaIds().filter(
    (id) =>
      !ASCENT_ONLY.includes(id) &&
      !BENCH_ONLY.includes(id) &&
      modes.includes(mapMode(id)) &&
      suits(id, size),
  );
}

/** The arenas among `maps` that suit a side of `size` (#2108), in their order. */
export function mapsForSize(maps: readonly MapCard[], size: number): MapCard[] {
  return maps.filter((map) => map.teamSizes.some((each) => each === size));
}

/** The team sizes each arena suits (#2108), for a lobby host to pick by (#2104). */
export function mapTeamSizes(): Record<string, readonly number[]> {
  return Object.fromEntries(ARENA_CARDS.map((map) => [map.id, map.teamSizes]));
}

/** Whether the arena `mapId` suits a side of `size` (#2108); no map this build lacks does. */
function suits(mapId: string, size: number): boolean {
  return mapsForSize(ARENA_CARDS, size).some((map) => map.id === mapId);
}

/**
 * The arenas a Random Arena of `mode` is drawn from (#854 A2): every one
 * that suits its team size (#2108), so a map added later joins by the
 * sizes it declares and not by a list. Never a Guild Battle's (#1222): a 28-minute
 * siege is not a Random Arena; nor a Relic Run's (#1374) or King of the
 * Hill's (#1377), Heroes' Ascent modes. In `ARENA_CARDS`' order, as `formGroups` wants the same
 * pool on every client.
 */
export function randomArenaMapPool(mode: QueueMode): string[] {
  return mapsForSize(ARENA_CARDS, teamSizeOf(mode))
    .filter(
      (map) =>
        !NOT_RANDOM.includes(map.mode) &&
        !ASCENT_ONLY.includes(map.id) &&
        !BENCH_ONLY.includes(map.id),
    )
    .map((map) => map.id);
}

/**
 * Heroes' Ascent's run in order (#1996, #2686), one map each: a side that
 * wins moves on to the next, up to the Hall, and a loss ends the run.
 * GW1's order is Elite Zaishen Battle, The Underworld, Fetid River,
 * Burial Mounds, Unholy Temples, Forgotten Shrines, Golden Gates, The
 * Courtyard, Antechamber, (The Vault,) Hall of Heroes. A map not built
 * yet is absent until its card adds it, and cinder-sanctum stands in for
 * Unholy Temples (#2695). Never longer than `ASCENT_ROUNDS`.
 */
export const ASCENT_PROGRESSION: readonly string[] = [
  "hollow-deep",
  "blackwater-ford",
  "barrow-field",
  // Unholy Temples' slot.
  "cinder-sanctum",
  "mosslit-cairns",
  // Golden Gates' slot.
  "brazen-causeway",
  "threefold-keep",
  "wardens-gallery",
  "hall-of-heroes-king",
];

/** The round Heroes' Ascent plays `mapId` at (#2687); every map of a drawn pool is that pool's round. */
export function ascentRoundOf(mapId: string): number {
  const round = ASCENT_PROGRESSION.findIndex((_, at) => ascentMapPool(at).includes(mapId));
  if (round < 0) {
    throw new RangeError(`no Heroes' Ascent round plays ${mapId}`);
  }
  return round;
}

/** The id of the map Heroes' Ascent plays at `round` (#1996). */
export function ascentMapId(round: number): string {
  const id = ASCENT_PROGRESSION[round];
  if (id === undefined) {
    throw new RangeError(`no Heroes' Ascent round ${String(round)}`);
  }
  return id;
}

/** The maps Heroes' Ascent draws from at `round` (#2700): the Hall's three, else the round's one. */
export function ascentMapPool(round: number): string[] {
  const id = ascentMapId(round);
  return HALL_OF_HEROES_MAPS.includes(id) ? [...HALL_OF_HEROES_MAPS] : [id];
}

/**
 * The arenas a queued match of `mode` is drawn from: a team mode's are
 * its lobby mode's (#1766), which suit its size (#2108), a Random
 * Arena's its own pool, and a Heroes' Ascent's the one map of
 * `ascentRound` (#1996), each made for 8 a side; `null` in other modes.
 */
export function queueMapPool(mode: QueueMode, ascentRound: number | null): string[] {
  switch (mode) {
    case "heroes-ascent":
      if (ascentRound === null) {
        throw new RangeError("a Heroes' Ascent queue has a round");
      }
      return ascentMapPool(ascentRound);
    case "gvg":
      return modeMapIds()[mode];
    default:
      return isTeamArena(mode) ? teamArenaMapIds(teamSizeOf(mode)) : randomArenaMapPool(mode);
  }
}

/**
 * The most teams a queued match of `mode` seats (#2683): a Heroes'
 * Ascent round's, three when its map is made for three, else two.
 */
export function queueTeamCount(mode: QueueMode, ascentRound: number | null): WireTeamCount {
  if (mode !== "heroes-ascent" || ascentRound === null) {
    return 2;
  }
  return arenaMap(ascentMapId(ascentRound))?.teams ?? 2;
}

/**
 * Whether a side at `round` may skip ahead, or be skipped to (#2687):
 * every Heroes' Ascent round between The Underworld and the Hall.
 */
export function queueSkipping(mode: QueueMode, round: number | null): boolean {
  return (
    mode === "heroes-ascent" && round !== null && round > 0 && round < ASCENT_PROGRESSION.length - 1
  );
}

/** Whether `round` forms only in a Hall slot (#2701): Heroes' Ascent's last, the Hall. */
export function queueSlotted(mode: QueueMode, round: number | null): boolean {
  return mode === "heroes-ascent" && round === ASCENT_PROGRESSION.length - 1;
}

/** The modes a Random Arena never plays. */
const NOT_RANDOM: readonly MatchMode[] = [
  "guild-battle",
  "relic-run",
  "king-of-the-hill",
  "capture-points",
];

/**
 * The file this build has for `mapId`: an arena, a training ground or
 * the tutorial's canyon (#3247), which no lobby lists but which is drawn
 * as any map is; `undefined` for one it does not have. Throws
 * `MapNotLoaded` for an arena `loadArenaMap` has not brought yet.
 */
export function fileMap(mapId: string): MapData | undefined {
  const map =
    loaded.get(mapId) ??
    TRAINING_MAPS.get(mapId) ??
    (TUTORIAL_CANYON.id === mapId ? TUTORIAL_CANYON : undefined);
  if (map === undefined && arenaMap(mapId) !== undefined) {
    throw new MapNotLoaded(mapId);
  }
  return map;
}

/** `fileMap`, an arena's file loaded first. */
export async function loadFileMap(mapId: string): Promise<MapData | undefined> {
  return arenaMap(mapId) === undefined ? fileMap(mapId) : loadArenaMap(mapId);
}

/**
 * The arenas a lobby may start a match on next, for `loadArenaMaps` to bring
 * ahead: its host builds a match in one step and cannot wait for a file. A
 * Hosted Game's is its pick; a team mode's, once its party is past the menu,
 * those its warmup draws from (#3899) or the Elite Zaishen Battle (#2692).
 */
export function lobbyMapsAhead({
  mode,
  mapId,
  teamSize,
  phase,
}: Pick<LobbySnapshot, "mode" | "mapId" | "teamSize" | "phase">): string[] {
  if (mode !== "hosted-game" && phase === "waiting") {
    return [];
  }
  const drawn =
    mode === "team-arena"
      ? teamArenaMapIds(teamSize)
      : mode === "gvg"
        ? modeMapIds().gvg
        : mode === "heroes-ascent"
          ? [ELITE_ZAISHEN_MAP]
          : [];
  // Another build's host may name an arena this one lacks.
  return [...new Set([mapId, ...drawn])].filter((id) => arenaMap(id) !== undefined);
}

/**
 * The mode a match on `mapId` plays (#476), from the same map file the
 * host plays it by: what a joining peer's scoreboard counts (#1200). An
 * arena or a training ground; a map this build does not have gets
 * Annihilation's. An arena's is on its card, so its file need not be loaded.
 */
export function mapMode(mapId: string): MatchMode {
  return (arenaMap(mapId) ?? fileMap(mapId))?.mode ?? "annihilation";
}

/**
 * The resurrection shrines on `mapId` (#1199), from the same map file the
 * host plays it by, as `mapMode` reads the mode: none on a map without
 * them, or one this build does not have.
 */
export function mapShrines(mapId: string, teamCount: number): readonly MapShrine[] {
  const map = fileMap(mapId);
  return shrinesOf(seatedObjectives(map?.objectives ?? [], teamCount));
}

/** A map's floors, and each wall's layer in the order of its `walls` (ADR-0051). */
export interface LoadedStructure {
  readonly structure: MapStructure;
  readonly wallLayers: readonly number[];
  /** Whether each wall draws as one rock (#4379), in the order of its `walls`. */
  readonly wallRocks: readonly boolean[];
  /** Each gate's layer, in the map's order: the wire's gates carry none. */
  readonly gateLayers: readonly number[];
  /** Each gate's look while shut (#3068), in the map's order. */
  readonly gateLooks: readonly GateLook[];
  /** What each switch works (#3236), in the map's order: the wire's switches carry no targets. */
  readonly switchTargets: readonly (readonly SwitchTarget[])[];
  /** Which breakables are targets (#4527), in the map's order, and where each is roped to. */
  readonly breakableTargets: readonly (BreakableTarget | undefined)[];
  /** Which breakables are statues (#4581), in the map's order. */
  readonly breakableStatues: readonly boolean[];
}

/** `map`'s decks, each switched one (#3068) as it starts, uncracked. */
function mapDecks(map: MapData): MapDeck[] {
  return map.decks.map(({ layer, footprint, look, switched }, index) => ({
    layer,
    footprint,
    look,
    switched:
      switched === null
        ? null
        : {
            at: map.decks.slice(0, index).filter((deck) => deck.switched !== null).length,
            whenDown: switched.whenDown,
            hinge: switched.hinge,
            afterCrossings: switched.afterCrossings,
            up: switched.startsUp,
            cracks: 0,
          },
  }));
}

/** What the renderer needs of a map's layers, its water and its zones, from its file. */
export function structureOf(map: MapData): LoadedStructure {
  const water = (map.water ?? []).map(({ layer, depth, basin, area }) => ({
    layer,
    depth,
    ...(basin === undefined ? {} : { basin }),
    area,
  }));
  const zones = (map.zones ?? []).map(({ kind, layer, area, schedule, path }) => ({
    kind,
    layer,
    area,
    ...(schedule === undefined ? {} : { schedule }),
    ...(path === undefined ? {} : { path }),
  }));
  return {
    structure:
      map.bounds.kind === "rect" &&
      map.layers === 1 &&
      map.lighting === undefined &&
      map.atmosphere === undefined &&
      map.paving === undefined &&
      water.length === 0 &&
      zones.length === 0 &&
      map.decor.length === 0
        ? FLAT_STRUCTURE
        : {
            layerCount: map.layers,
            biome: map.biome,
            ascentAct: map.ascentAct,
            bounds:
              map.bounds.kind === "outline"
                ? { ...map.bounds, rim: outsideRim(map.id, map.bounds.outside, map.bounds.outline) }
                : map.bounds,
            ground: map.groundLayer,
            ...placedDecks(mapDecks(map)),
            overhangs: map.overhangs,
            decor: map.decor.map(({ kind, at, layer, rotation, scale, variant }) => ({
              kind,
              at,
              layer,
              rotation,
              scale,
              variant,
              wading: water.some(
                (body) =>
                  body.depth === "shallow" && body.layer === layer && pointInShape(at, body.area),
              ),
            })),
            dropOffs: map.dropOffs.map((dropOff) => {
              const outward = dropOffOutward(map, dropOff);
              return {
                ...dropOff,
                deck: outward === undefined ? undefined : { x: -outward.x, y: -outward.y },
              };
            }),
            pits: map.pits,
            tunnels: map.tunnels,
            transitions: map.transitions,
            water,
            zones,
            ...(map.lighting === undefined ? {} : { lighting: warmFireLights(map.lighting) }),
            ...(map.atmosphere === undefined ? {} : { atmosphere: map.atmosphere }),
            ...(map.paving === undefined ? {} : { paving: roughPavings(map, map.paving) }),
            ...(BARE_REFERENCE && map.id === benchReference.id ? { bare: true } : {}),
          },
    wallLayers: map.walls.map((wall) => wall.layer),
    wallRocks: map.walls.map((wall) => wall.rock === true),
    gateLayers: map.gates.map((gate) => gate.wall.layer),
    gateLooks: map.gates.map((gate) => gate.look),
    switchTargets: (map.switches ?? []).map((lever) => linkTargets(lever.id, map)),
    breakableTargets: (map.breakables ?? []).map(({ id, target }) => {
      if (target !== true) {
        return undefined;
      }
      const opens = map.gates.find(
        ({ opener }) => opener.kind === "breakable" && opener.breakable === id,
      )?.wall;
      return { rope: opens === undefined ? undefined : polygonCentre(shapeVertices(opens)) };
    }),
    breakableStatues: (map.breakables ?? []).map(({ statue }) => statue === true),
  };
}

/** A map the client has no file for has one layer, as the rest of this file assumes. */
const NO_STRUCTURE: LoadedStructure = {
  structure: FLAT_STRUCTURE,
  wallLayers: [],
  wallRocks: [],
  gateLayers: [],
  gateLooks: [],
  switchTargets: [],
  breakableTargets: [],
  breakableStatues: [],
};
const structures = new Map<string, LoadedStructure>();

/** `structureOf` by map id, one object per map: the scene redraws when it changes. */
export function mapStructure(mapId: string): LoadedStructure {
  let known = structures.get(mapId);
  if (known === undefined) {
    const map = fileMap(mapId);
    known = map === undefined ? NO_STRUCTURE : structureOf(map);
    structures.set(mapId, known);
  }
  return known;
}

/** `gate` as the wire carries it (#2691, #3025). */
export function gateDescriptor(gate: MapData["gates"][number]): GateDescriptor {
  const { wall, opener, blocks } = gate;
  return {
    wall: wallDescriptor(wall),
    blocks,
    opener:
      opener.kind === "plate"
        ? {
            kind: "plate",
            plate: opener.plate,
            team: opener.team === 0 || opener.team === 1 || opener.team === 2 ? opener.team : null,
          }
        : { kind: "switch" },
  };
}

/** `map`'s switches as the wire carries them (#3025), in its order. */
export function switchDescriptors(map: MapData): SwitchDescriptor[] {
  return (map.switches ?? []).map(({ id, layer, position }) => ({ id, layer, position }));
}

/** `wall` as the wire carries it: its shape, without its layer. */
export function wallDescriptor(wall: MapData["walls"][number]): WallDescriptor {
  return wall.kind === "rect"
    ? { kind: "rect", x: wall.x, y: wall.y, width: wall.width, height: wall.height }
    : { kind: "polygon", points: wall.points };
}

/** `map`'s breakable walls as the wire carries them (#3031), in its order. */
export function breakableDescriptors(map: MapData): BreakableDescriptor[] {
  return (map.breakables ?? []).map(({ id, wall, health }) => ({
    id,
    layer: wall.layer,
    wall: wallDescriptor(wall),
    maxHealth: health,
  }));
}

/** `map`'s teleports as the wire carries them (#3030), in its order. */
export function teleportDescriptors(map: MapData): TeleportDescriptor[] {
  return (map.teleports ?? []).map(({ id, from, to }) => ({
    id,
    from: { layer: from.layer, area: { kind: "polygon", points: from.area.points } },
    to,
  }));
}

/** The flag stand and spawns on `mapId` (#1225), for the renderer: as `mapShrines`. */
export function mapFlagField(mapId: string): FlagField | undefined {
  const map = fileMap(mapId);
  return flagFieldOf(map?.objectives ?? []);
}

/**
 * The layer of `mapId`'s altar (#4387), whatever its mode: a King of the
 * Hill altar too, which has no relic field. `undefined` for no altar.
 */
export function mapAltarLayer(mapId: string): number | undefined {
  return fileMap(mapId)?.objectives.find((objective) => objective.kind === "altar")?.layer;
}

/** The altar and relic spawns on `mapId` (#1374), for the renderer: as `mapFlagField`. */
export function mapRelicField(mapId: string, teamCount: number): RelicField | undefined {
  const map = fileMap(mapId);
  return relicFieldOf(map, seatedObjectives(map?.objectives ?? [], teamCount));
}

/**
 * The map `mapId` names, built for a `MatchHost` of `teamCount` teams, its
 * file's unless told otherwise; `undefined` for no such arena. Its file is
 * loaded by now (`fileMap`).
 */
export function hostMap(mapId: string, teamCount?: WireTeamCount): HostMap | undefined {
  const map = arenaMap(mapId) === undefined ? undefined : fileMap(mapId);
  return map === undefined ? undefined : hostMapOf(map, teamCount);
}

/** `map` built for a `MatchHost` of `teamCount` teams, its file's unless told otherwise. */
export function hostMapOf(map: MapData, teamCount?: WireTeamCount): HostMap {
  const seated = teamCount ?? map.teams;
  return {
    descriptor: {
      id: map.id,
      name: map.name,
      width: map.width,
      height: map.height,
      bounds: map.bounds,
      teamCount: seated,
      walls: map.walls.map((wall) =>
        wall.kind === "rect"
          ? { kind: "rect", x: wall.x, y: wall.y, width: wall.width, height: wall.height }
          : { kind: "polygon", points: wall.points },
      ),
      gates: map.gates.map(gateDescriptor),
      switches: switchDescriptors(map),
      teleports: teleportDescriptors(map),
      breakables: breakableDescriptors(map),
    },
    mode: map.mode,
    ...mapSimulationFields(map, seated),
    spawns: map.spawnPoints.filter((spawn) => spawn.team < seated),
  };
}
