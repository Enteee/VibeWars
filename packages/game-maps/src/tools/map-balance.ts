import {
  BOT_REACTION,
  MatchSimulation,
  MINIMAL_GW_INSPIRED_PVP_V1,
  STARTER_BUILDS,
  costZone,
  distancePointToSegment,
  loadoutOf,
  loadoutSpec,
  onCapturePoint,
  onHill,
  pointInPolygon,
  resolveLoadout,
  segment,
  segmentsIntersect,
  shallowWaterZones,
  spawnFacing,
  vec2,
  walkCost,
  type GhostField,
  type LayeredPathFinder,
  type Participant,
  type ParticipantSpec,
  type RouteWaypoint,
  type Segment,
  type PlayerBuild,
  type Vec2,
  distanceSegmentToSegment,
} from "@vibewars/game-core";

import { pointInShape, shapesOverlap, shapeVertices, wallToSegments } from "../geometry.js";
import { matchLayers } from "../layers.js";
import { layeredFinder } from "../layered-finder.test-support.js";
import { mapMatchRules, mapSimulationFields } from "../match-fields.js";
import { mapNavGraphs } from "../nav-graphs.js";
import type { MapData, Shape, SpawnPoint, Transition } from "../schema.js";
import { StuckMeter, topStuckCells, type StuckCell, type StuckTotals } from "./stuck-meter.js";

/**
 * The map balance bench (#3065): bot-vs-bot matches on a real map, every
 * wall, gate, layer, zone and objective of it and its mode's own rules,
 * both teams playing the same builds. The only difference between the
 * teams is their side of the map, so a fair map is won about as often
 * from each. Deterministic: the same options give the same result.
 */

const RULESET = MINIMAL_GW_INSPIRED_PVP_V1;
const DT = 1 / RULESET.tickRateHz;

/**
 * The least a team's share of the decided matches may stray from fair:
 * however many matches are played, ±10 points off fair is lopsided.
 */
const FAIR_FLOOR = 0.1;
/**
 * How many standard deviations of a fair share the band spans above the
 * floor. A fair map's share is binomial, σ = √(fair·(1−fair)/decided): at
 * 96 decided matches that is about 5 points, so a fixed ±10 band was only
 * 2σ, checked on every team of up to three mode rows, and a fair map failed
 * about a third of runs by chance (#3739). At 3σ a fair share strays out
 * about 0.3 % of the time, and a really lopsided one still fails.
 */
const FAIR_SIGMAS = 3;
/**
 * The most matches that may end undecided: beyond a quarter, the map is
 * mostly not fought on, and a share of the rest says little.
 */
const MAX_DRAW_SHARE = 0.25;
/** Past its time limit, a match ends on its own; the margin only guards against a mode that would not. */
const TIME_LIMIT_MARGIN_SECONDS = 1;
/**
 * How long a kill-count match tied at time plays on in sudden death
 * (#4069), which has no limit in the game: the bench stops there and
 * counts it a draw, so every run ends.
 */
const SUDDEN_DEATH_CAP_SECONDS = 300;

export interface MapBalanceOptions {
  readonly map: MapData;
  /** Players a team. */
  readonly size: number;
  /** How many seeds (`benchSeeds`); each is played twice, the second time with the builds rotated. */
  readonly seeds: number;
  /**
   * Each team on the next team's spawns (#3596): what a side wins apart
   * from what a team does.
   */
  readonly swapSides?: boolean;
}

export interface MapBalanceResult {
  /** Matches each team won, by team. */
  readonly wins: readonly number[];
  /** Matches the mode's time limit ended undecided. */
  readonly draws: number;
  /** Simulated seconds a match lasted, on average over all of them. */
  readonly meanSeconds: number;
  /** The share of living-bot seconds a bot spent stuck (#3354). */
  readonly stuckShare: number;
  /** The share of stuck seconds when the nearest living foe was on another layer. */
  readonly apartShare: number;
  /** The cells where bots were stuck most, over all matches. */
  readonly stuckCells: readonly StuckCell[];
}

/** How many cells `stuckCells` lists. */
const STUCK_CELLS = 5;

export type BalanceVerdict =
  { readonly pass: true } | { readonly pass: false; readonly reason: string };

/** The seed space a full run covers: the manual run's 100 seeds. */
const SEED_SPACE = 100;

/**
 * The `count` seeds a run plays, spread evenly over 0..99 (#3694): a short
 * run samples the whole space a full one plays, not only its first seeds,
 * which are a fast build-mix regime. More than 100 are 0..count-1.
 */
export function benchSeeds(count: number): number[] {
  return Array.from({ length: count }, (_, i) =>
    count > SEED_SPACE ? i : Math.floor((i * SEED_SPACE) / count),
  );
}

/** The gap between `benchSeeds(count)`'s seeds, for a table to name its set. */
export function seedStride(count: number): number {
  return count > SEED_SPACE ? 1 : Number((SEED_SPACE / count).toFixed(2));
}

/** `benchSeeds(seeds)` of mirror matches on `map`, `size` a team, each played twice. */
export function runMapBalance({
  map,
  size,
  seeds,
  swapSides = false,
}: MapBalanceOptions): MapBalanceResult {
  const wins: number[] = Array.from({ length: map.teams }, () => 0);
  let draws = 0;
  let seconds = 0;
  const stuck: StuckTotals[] = [];
  for (const seed of benchSeeds(seeds)) {
    // Rotated by one, so no build keeps one spawn, and a 1v1 plays a second build.
    for (const rotation of [0, 1]) {
      const {
        winningTeam,
        elapsedSeconds,
        stuck: totals,
      } = playMatch(map, size, seed, rotation, swapSides);
      stuck.push(totals);
      if (winningTeam === undefined) {
        draws += 1;
      } else {
        wins[winningTeam] = (wins[winningTeam] ?? 0) + 1;
      }
      seconds += elapsedSeconds;
    }
  }
  const living = stuck.reduce((sum, t) => sum + t.livingSeconds, 0);
  const stuckSeconds = stuck.reduce((sum, t) => sum + t.stuckSeconds, 0);
  const apart = stuck.reduce((sum, t) => sum + t.apartSeconds, 0);
  return {
    wins,
    draws,
    meanSeconds: seconds / (seeds * 2),
    stuckShare: living === 0 ? 0 : stuckSeconds / living,
    apartShare: stuckSeconds === 0 ? 0 : apart / stuckSeconds,
    stuckCells: topStuckCells(
      stuck.map((t) => t.cells),
      STUCK_CELLS,
    ),
  };
}

/**
 * PASS when every team's share of the decided matches is within
 * max(`FAIR_FLOOR`, `FAIR_SIGMAS`·σ) of fair and few are draws.
 */
export function balanceVerdict({ wins, draws }: MapBalanceResult): BalanceVerdict {
  const decided = wins.reduce((sum, count) => sum + count, 0);
  if (decided === 0) {
    return { pass: false, reason: "no contact" };
  }
  const fair = 1 / wins.length;
  const band = Math.max(FAIR_FLOOR, FAIR_SIGMAS * Math.sqrt((fair * (1 - fair)) / decided));
  const shares = wins.map((count) => count / decided);
  if (shares.some((share) => Math.abs(share - fair) > band)) {
    const favoured = shares.indexOf(Math.max(...shares));
    return {
      pass: false,
      reason: `team ${String(favoured)} favoured (${percent(shares[favoured] ?? 0)} of decided, band ±${String(Math.round(band * 100))} pts)`,
    };
  }
  const drawShare = draws / (decided + draws);
  return drawShare > MAX_DRAW_SHARE
    ? { pass: false, reason: `${percent(drawShare)} draws` }
    : { pass: true };
}

/** One played row: what `failingRows` needs to name it. */
export interface BalanceRow {
  readonly map: string;
  readonly size: number;
  readonly verdict: BalanceVerdict;
}

/** The failing rows as `map size: reason` lines (#3711): empty when every row passes. */
export function failingRows(rows: readonly BalanceRow[]): string[] {
  return rows.flatMap(({ map, size, verdict }) =>
    verdict.pass ? [] : [`${map} ${String(size)}v${String(size)}: ${verdict.reason}`],
  );
}

/** A bot playing `build` (#1189): what a seated bot is, without a lobby. */
export function playBuildBot(
  build: PlayerBuild,
  id: string,
  team: number,
  spawn: Pick<SpawnPoint, "position" | "layer">,
  facing: number,
): ParticipantSpec {
  const loadout = loadoutOf(build);
  const resolved = resolveLoadout(
    {
      primaryProfession: loadout.primaryProfession,
      secondaryProfession: loadout.secondaryProfession,
      allocatedRanks: loadout.attributeRanks,
      equipment: loadout.equipment,
    },
    RULESET.combat,
  );
  return {
    id,
    team,
    skillBar: loadout.skillBar,
    ...loadoutSpec(resolved),
    spawn: spawn.position,
    layer: spawn.layer,
    facing,
    behaviour: { kind: "play-build", reaction: BOT_REACTION },
  };
}

/**
 * The mirror match `playMatch` plays on `map`, `size` a team, ready to
 * step; `swapSides`, each team on the next team's spawns.
 */
export function mirrorMatch(
  map: MapData,
  size: number,
  seed: number,
  rotation: number,
  swapSides: boolean,
): { readonly sim: MatchSimulation; readonly playUntilSeconds: number } {
  const rules = mapMatchRules(map, map.mode);
  const participants = Array.from({ length: map.teams }, (_, team) => {
    const side = swapSides ? (team + 1) % map.teams : team;
    const spawns = map.spawnPoints.filter((spawn) => spawn.team === side);
    const others = map.spawnPoints.filter((spawn) => spawn.team !== side);
    return Array.from({ length: size }, (_, k) => {
      // As the host seats them: each teammate on the team's next spawn.
      const spawn = spawns[k % spawns.length];
      const build = STARTER_BUILDS[(seed + k + rotation) % STARTER_BUILDS.length];
      if (spawn === undefined || build === undefined) {
        throw new Error(`${map.id} has no spawn for team ${String(team)}, or no built-in builds`);
      }
      const facing = spawnFacing(
        spawn.position,
        others.map((point) => point.position),
        map.spawnPoints.map((point) => point.position),
      );
      return playBuildBot(build, `${String(team)}-${String(k)}`, team, spawn, facing);
    });
  }).flat();
  const sim = new MatchSimulation({
    seed: `${map.id}:${String(size)}:${String(seed)}:${String(rotation)}`,
    ruleset: RULESET,
    matchRules: rules,
    teamCount: map.teams,
    ...mapSimulationFields(map, map.teams),
    participants,
  });
  return {
    sim,
    playUntilSeconds:
      rules.timeLimitSeconds +
      (rules.victory === "kill-count" ? SUDDEN_DEATH_CAP_SECONDS : TIME_LIMIT_MARGIN_SECONDS),
  };
}

/**
 * Whether `body` holds an objective, standing still on purpose (#3689):
 * on a capture point its team does not fully own, as the `shrines` bot
 * rule keeps it, or on the altar its team holds.
 */
function holding(
  sim: MatchSimulation,
  ghostField: GhostField | undefined,
  body: Participant,
): boolean {
  const team = body.combatant.team;
  return (
    sim.capturePoints.some(
      (point) => onCapturePoint(point, body) && (point.owner !== team || point.progress < 1),
    ) ||
    (ghostField?.altar !== undefined &&
      sim.altarState.holder === team &&
      onHill(ghostField.altar, ghostField.altarLayer, body))
  );
}

/** One match to its end, or its time limit's; one still on by then counts as a draw. */
function playMatch(
  map: MapData,
  size: number,
  seed: number,
  rotation: number,
  swapSides: boolean,
): {
  readonly winningTeam: number | undefined;
  readonly elapsedSeconds: number;
  readonly stuck: StuckTotals;
} {
  const { sim, playUntilSeconds } = mirrorMatch(map, size, seed, rotation, swapSides);
  const meter = new StuckMeter(RULESET.tickRateHz);
  const { ghostField } = mapSimulationFields(map, map.teams);
  while (sim.phase === "active" && sim.elapsedSeconds < playUntilSeconds) {
    const { log } = sim.step(DT);
    const active = new Set<string>();
    for (const entry of log) {
      if (entry.sourceId !== undefined) active.add(entry.sourceId);
      for (const event of entry.events) {
        if (event.kind === "damage" || event.kind === "heal") active.add(event.targetId);
      }
    }
    const bodies = [...sim.participants()];
    meter.feed(
      bodies
        .filter((body) => body.creature === undefined)
        .map((body) => {
          const foes = bodies.filter(
            (other) => other.combatant.team !== body.combatant.team && !other.combatant.dead,
          );
          let nearest: (typeof foes)[number] | undefined;
          let nearestDistance = Infinity;
          for (const foe of foes) {
            const distance = Math.hypot(
              foe.position.x - body.position.x,
              foe.position.y - body.position.y,
            );
            if (distance < nearestDistance) {
              nearest = foe;
              nearestDistance = distance;
            }
          }
          return {
            id: body.id,
            x: body.position.x,
            y: body.position.y,
            layer: body.layer,
            counts: !body.combatant.dead && nearest !== undefined,
            active: active.has(body.id),
            holding: holding(sim, ghostField, body),
            nearestFoeLayer: nearest?.layer,
          };
        }),
    );
  }
  return {
    winningTeam: sim.outcome.winningTeam,
    elapsedSeconds: sim.elapsedSeconds,
    stuck: meter.totals(),
  };
}

/**
 * How long each of `ticks` host ticks of a bot mirror match on `map` took,
 * in ms by `now` (#3240): every wall, layer, structure and objective of the
 * map, stepped as the host steps it. Stops early if the match ends.
 */
export function timeMatchTicks(
  map: MapData,
  size: number,
  ticks: number,
  now: () => number,
): number[] {
  const { sim } = mirrorMatch(map, size, 0, 0, false);
  const tickMs: number[] = [];
  while (tickMs.length < ticks && sim.phase === "active") {
    const start = now();
    sim.step(DT);
    tickMs.push(now() - start);
  }
  return tickMs;
}

function percent(share: number): string {
  return `${String(Math.round(share * 100))} %`;
}

/** How far apart the points are that `highGround` measures a map's decks by. */
const HIGH_GROUND_STEP = 20;

/** The spawn of `team` nearest the middle of its spawns: where its walks start, on its layer (#3344). */
function homeSpawn(map: MapData, team: number): SpawnPoint {
  const own = map.spawnPoints.filter((spawn) => spawn.team === team);
  const centre = {
    x: own.reduce((sum, { position }) => sum + position.x, 0) / own.length,
    y: own.reduce((sum, { position }) => sum + position.y, 0) / own.length,
  };
  const away = (point: Vec2): number => Math.hypot(point.x - centre.x, point.y - centre.y);
  const [home] = [...own].sort((a, b) => away(a.position) - away(b.position));
  if (home === undefined) throw new Error(`${map.id} has no spawn for team ${String(team)}`);
  return home;
}

/**
 * How far each team walks from its spawn to the map's centre on the ground
 * (#3070), by team: an asymmetric map keeps them within 10 % of each other.
 */
export function walksToCentre(map: MapData): number[] {
  return walksTo(map, { x: map.width / 2, y: map.height / 2 }, map.groundLayer);
}

/**
 * How far each team walks from its spawn to `to` on `layer`, by team: for a
 * map whose centre is not on the ground, such as a sunken court (#3287).
 */
export function walksTo(map: MapData, to: Vec2, layer: number): number[] {
  const finder = layeredFinder(map, RULESET.collision.playerRadius);
  return Array.from({ length: map.teams }, (_, team) =>
    pathLength(pathTo(map, finder, team, to, layer, "")),
  );
}

/**
 * A named way to the centre (#3415): the transitions that make it that
 * route, the ones taken off the map so it cannot go another way, and the
 * breakables that are down for it.
 */
export interface Route {
  /** Transition ids the walk must pass through, in any order: what makes it this route. */
  readonly through: readonly string[];
  /** Transition ids taken off the map for this walk, so it cannot take another way. */
  readonly shut?: readonly string[];
  /** Breakable ids that are down for this walk; every other breakable stands as a wall. */
  readonly broken?: readonly string[];
}

/**
 * Each team's walk from its home spawn to `to` on `layer` along `route`,
 * by team (#3415). `route` may differ by team, such as a route that shuts
 * the team's own ramp so it climbs the far one. Throws, naming the map,
 * team and route, when a team cannot get there (the route is sealed), when
 * its path misses a `through` transition (it went another way: `shut` is
 * incomplete), or when the route names an id the map lacks.
 */
export function walksByRoute(
  map: MapData,
  to: Vec2,
  layer: number,
  route: Route | ((team: number) => Route),
): number[] {
  return Array.from({ length: map.teams }, (_, team) =>
    pathLength(pathByRoute(map, team, to, layer, route, false)),
  );
}

/**
 * Each team's walk time in seconds along `route`, as `walksByRoute` walks
 * it but round harmful zones as a bot goes, counting shallow water at
 * `SHALLOW_WATER_PACE` (#3521): the marsh is slower than its length says.
 */
export function walkSecondsByRoute(
  map: MapData,
  to: Vec2,
  layer: number,
  route: Route | ((team: number) => Route),
): number[] {
  const zones = shallowWaterZones(matchLayers(map).shallowWater);
  return Array.from({ length: map.teams }, (_, team) => {
    const path = pathByRoute(map, team, to, layer, route, true);
    const units = path.reduce((walked, point, index) => {
      const from = path[index - 1] ?? point;
      const wet = zones.filter((zone) => zone.layer === point.layer).map(costZone);
      return walked + walkCost(wet, from, point);
    }, 0);
    return units / RULESET.movement.maxSpeedUnitsPerSecond;
  });
}

/** `team`'s path along `route`, as `walksByRoute` describes it, the spawn first; round harmful zones if `harmful`. */
function pathByRoute(
  map: MapData,
  team: number,
  to: Vec2,
  layer: number,
  route: Route | ((team: number) => Route),
  harmful: boolean,
): RouteWaypoint[] {
  const { through, shut = [], broken = [] } = typeof route === "function" ? route(team) : route;
  const by = ` by the route through ${through.join(", ")}`;
  const transition = (id: string): Transition | undefined =>
    map.transitions.find((each) => each.id === id);
  const unknown = [
    ...[...through, ...shut].filter((id) => transition(id) === undefined),
    ...broken.filter((id) => !(map.breakables ?? []).some((each) => each.id === id)),
  ];
  if (unknown.length > 0) throw new Error(`${map.id}: no ${unknown.join(", ")} on the map${by}`);
  const walked: MapData = {
    ...map,
    transitions: map.transitions.filter(({ id }) => !shut.includes(id)),
    walls: [
      ...map.walls,
      ...(map.breakables ?? []).filter(({ id }) => !broken.includes(id)).map(({ wall }) => wall),
    ],
  };
  const finder = layeredFinder(walked, RULESET.collision.playerRadius, { harmful });
  const path = pathTo(walked, finder, team, to, layer, by);
  const missed = through.filter((id) => {
    const area = transition(id)?.area;
    return area === undefined || !crosses(path, area);
  });
  if (missed.length > 0)
    throw new Error(`${map.id}: team ${String(team)} did not pass ${missed.join(", ")}${by}`);
  return path;
}

/**
 * The ids of the transitions each team's shortest walk from its home spawn
 * to its own `to[team]` on `layer` passes, by team (#3549).
 */
export function transitionsWalked(map: MapData, to: readonly Vec2[], layer: number): string[][] {
  const finder = layeredFinder(map, RULESET.collision.playerRadius);
  return Array.from({ length: map.teams }, (_, team) => {
    const point = to[team];
    if (point === undefined) throw new Error(`${map.id}: no point for team ${String(team)}`);
    const path = pathTo(map, finder, team, point, layer, "");
    return map.transitions.filter(({ area }) => crosses(path, area)).map(({ id }) => id);
  });
}

/** How far apart the points are that `narrowestWalks` measures a walk's width at. */
const WIDTH_STEP = 16;

/** The narrowest place on a team's walk (#3688): how wide the way is there, and where. */
export interface Narrowest {
  readonly width: number;
  readonly at: RouteWaypoint;
}

/**
 * The narrowest place on each team's shortest walk from its home spawn to
 * `to` on `layer` (#3688), by team, along `route` if given, as
 * `walksByRoute` walks it. Every `WIDTH_STEP` along the walk the
 * way is measured across it, wall to wall on the walk's layer: the walk
 * hugs every corner it turns, so its distance to the nearest wall says
 * how close it cuts, not how wide the way is. On a leg from one layer
 * onto another, the wider of the two counts. A stair or ramp is as wide
 * as it was built, the same for every team, so the walk on it, and a
 * body's width either side of it, is not measured: the ground between
 * them is.
 */
export function narrowestWalks(
  map: MapData,
  to: Vec2,
  layer: number,
  route?: Route | ((team: number) => Route),
): Narrowest[] {
  const radius = RULESET.collision.playerRadius;
  const finder = layeredFinder(map, radius);
  const graphs = mapNavGraphs(map, radius);
  const corners = [
    { x: 0, y: 0 },
    { x: map.width, y: 0 },
    { x: map.width, y: map.height },
    { x: 0, y: map.height },
  ];
  const edges = corners.map((corner, at) => segment(corner, corners[(at + 1) % 4] ?? corner));
  const across = (point: Vec2, direction: Vec2, on: number): number => {
    const graph = graphs[on];
    if (graph === undefined) return 0;
    if (graph.walkable.length > 0 && !graph.walkable.some((area) => pointInPolygon(point, area)))
      return 0;
    const side = { x: -direction.y, y: direction.x };
    const reach = (sign: number): number =>
      Math.min(...[...graph.walls, ...edges].map((wall) => rayToSegment(point, side, sign, wall)));
    return reach(1) + reach(-1);
  };
  const stairs = map.transitions.map(({ area }) => ({ area, sides: wallToSegments(area) }));
  const onStair = (point: Vec2): boolean =>
    stairs.some(
      ({ area, sides }) =>
        pointInShape(point, area) ||
        sides.some((side) => distancePointToSegment(point, side) < 2 * radius),
    );
  return Array.from({ length: map.teams }, (_, team) => {
    const path =
      route === undefined
        ? pathTo(map, finder, team, to, layer, "")
        : pathByRoute(map, team, to, layer, route, false);
    let narrowest: Narrowest | undefined;
    path.forEach((point, index) => {
      const from = path[index - 1];
      if (from === undefined) return;
      const length = Math.hypot(point.x - from.x, point.y - from.y);
      if (length === 0) return;
      const direction = { x: (point.x - from.x) / length, y: (point.y - from.y) / length };
      for (let walked = 0; walked < length; walked += WIDTH_STEP) {
        const at = { x: from.x + direction.x * walked, y: from.y + direction.y * walked };
        if (onStair(at)) continue;
        const width = Math.max(
          across(at, direction, from.layer),
          across(at, direction, point.layer),
        );
        if (narrowest === undefined || width < narrowest.width)
          narrowest = {
            width,
            at: { ...at, layer: walked < length / 2 ? from.layer : point.layer },
          };
      }
    });
    if (narrowest === undefined) throw new Error(`${map.id}: team ${String(team)} walks nowhere`);
    return narrowest;
  });
}

/** How far from `point` along `direction` × `sign` the ray meets `wall`; `Infinity` if it never does. */
function rayToSegment(point: Vec2, direction: Vec2, sign: number, wall: Segment): number {
  const ray = { x: direction.x * sign, y: direction.y * sign };
  const along = { x: wall.b.x - wall.a.x, y: wall.b.y - wall.a.y };
  const denominator = ray.x * along.y - ray.y * along.x;
  if (denominator === 0) return Infinity;
  const offset = { x: wall.a.x - point.x, y: wall.a.y - point.y };
  const distance = (offset.x * along.y - offset.y * along.x) / denominator;
  const share = (offset.x * ray.y - offset.y * ray.x) / denominator;
  return distance >= 0 && share >= 0 && share <= 1 ? distance : Infinity;
}

/** `team`'s path from its home spawn to `to` on `layer`, the spawn first; throws if there is none. */
function pathTo(
  map: MapData,
  finder: LayeredPathFinder,
  team: number,
  to: Vec2,
  layer: number,
  by: string,
): RouteWaypoint[] {
  const start = homeSpawn(map, team);
  const route = finder.find(start.position, start.layer, to, layer);
  if (route === undefined)
    throw new Error(
      `${map.id}: team ${String(team)} cannot reach (${String(to.x)},${String(to.y)})${by}`,
    );
  return [{ ...start.position, layer: start.layer }, ...route];
}

function pathLength(path: readonly Vec2[]): number {
  return path.reduce((walked, point, index) => {
    const from = path[index - 1] ?? point;
    return walked + Math.hypot(point.x - from.x, point.y - from.y);
  }, 0);
}

/** Whether `path` enters `area`: a point inside it, or a leg across one of its sides (the finder can step over a narrow ramp). */
function crosses(path: readonly Vec2[], area: Shape): boolean {
  const sides = wallToSegments(area);
  return path.some(
    (point, index) =>
      pointInShape(point, area) ||
      (index > 0 &&
        sides.some((side) => segmentsIntersect(segment(path[index - 1] ?? point, point), side))),
  );
}

/**
 * The area of the decks each team walks onto from its spawn without
 * crossing the middle (#3070), by team, of a two-team map: the line half
 * way between the teams' spawns cuts every layer, so high ground counts
 * for a team only when it climbs it on its own side. An asymmetric map
 * keeps them within 25 % of each other.
 */
export function highGround(map: MapData): number[] {
  const [home0, home1] = [homeSpawn(map, 0), homeSpawn(map, 1)];
  const across =
    Math.abs(home1.position.x - home0.position.x) >= Math.abs(home1.position.y - home0.position.y);
  const middle = across
    ? { kind: "rect" as const, x: map.width / 2 - 1, y: 0, width: 2, height: map.height }
    : { kind: "rect" as const, x: 0, y: map.height / 2 - 1, width: map.width, height: 2 };
  const halved: MapData = {
    ...map,
    walls: [
      ...map.walls,
      ...Array.from({ length: map.layers }, (_, layer) => ({ ...middle, layer })),
    ],
  };
  const finder = layeredFinder(halved, RULESET.collision.playerRadius);
  const cell = HIGH_GROUND_STEP * HIGH_GROUND_STEP;
  const side = (point: Vec2): boolean =>
    across ? point.x < map.width / 2 : point.y < map.height / 2;
  return [home0, home1].map((home) => {
    let area = 0;
    for (let x = HIGH_GROUND_STEP / 2; x < map.width; x += HIGH_GROUND_STEP) {
      for (let y = HIGH_GROUND_STEP / 2; y < map.height; y += HIGH_GROUND_STEP) {
        const point = { x, y };
        // Beyond the middle is walled off: no walk gets there.
        if (side(point) !== side(home.position)) continue;
        const layers = new Set(
          map.decks
            .filter((deck) => deck.switched === null && pointInShape(point, deck.footprint))
            .map(({ layer }) => layer),
        );
        for (const layer of layers) {
          if (finder.find(home.position, home.layer, point, layer) !== undefined) area += cell;
        }
      }
    }
    return area;
  });
}

/** What a balance check measured on a map, and whether the map meets it. */
export interface CheckResult {
  readonly pass: boolean;
  /** The numbers it measured, for a failure message: e.g. "walks 2227 / 2108, 5.3 % apart, at most 10 %". */
  readonly measured: string;
}

/** A balance check one of map-balance.test.ts's tests runs on a map's shapes. */
export interface BalanceCheck {
  /** The test's title. */
  readonly name: string;
  readonly run: (map: MapData) => CheckResult;
}

/** `share` as a percentage, to one place. */
const percentOf = (share: number): string => (share * 100).toFixed(1);

/**
 * The check `name`, measuring with `measure`: a walk that throws, such as
 * one along a route a candidate's shapes sealed, fails it with the reason.
 */
function check(name: string, measure: (map: MapData) => CheckResult): BalanceCheck {
  return {
    name,
    run: (map) => {
      try {
        return measure(map);
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        return { pass: false, measured: error.message };
      }
    },
  };
}

/** Whether the first two teams' `what` are within `share` of each other, the first more than 0. */
function within(
  what: string,
  [first = 0, second = 0]: readonly number[],
  share: number,
): CheckResult {
  const apart = Math.abs(first - second) / Math.max(first, second);
  return {
    pass: first > 0 && apart <= share,
    measured: `${what} ${first.toFixed(0)} / ${second.toFixed(0)}, ${percentOf(apart)} % apart, at most ${String(Math.round(share * 100))} %`,
  };
}

/** Whether every one of `walks` takes under `limit` seconds at full speed. */
function under(walks: readonly number[], limit: number): CheckResult {
  const times = walks.map((walk) => walk / RULESET.movement.maxSpeedUnitsPerSecond);
  return {
    pass: times.every((time) => time < limit),
    measured: `${times.map((time) => time.toFixed(1)).join(" / ")} s, under ${String(limit)} s`,
  };
}

/** Whether `walk` is more than 0. */
function walked(what: string, walk: number | undefined): CheckResult {
  return { pass: (walk ?? 0) > 0, measured: `${what} ${(walk ?? 0).toFixed(0)}` };
}

/** Whether `walk` throws, with a message matching `reason` if given: a way that must be shut. */
function refused(what: string, walk: () => unknown, reason?: RegExp): CheckResult {
  try {
    walk();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { pass: reason?.test(message) ?? true, measured: `${what}: ${message}` };
  }
  return { pass: false, measured: `${what}: walked` };
}

/** All of `results`: passes when every one does, measuring the failing ones if any fail. */
function every(...results: readonly CheckResult[]): CheckResult {
  const failing = results.filter(({ pass }) => !pass);
  return {
    pass: failing.length === 0,
    measured: (failing.length > 0 ? failing : results).map(({ measured }) => measured).join("; "),
  };
}

/** `map` with every gate's wall standing: its doors shut. */
const gatesShut = (map: MapData): MapData => ({
  ...map,
  walls: [...map.walls, ...map.gates.map(({ wall }) => wall)],
});

/** The high ground check of an asymmetric map (#3070). */
const HIGH_GROUND_CHECK = check("gives the teams high ground within 25 % of each other", (map) =>
  within("high ground", highGround(map), 0.25),
);

/** The 2.5D rebuilds' checks (#3064): asymmetric, so proven by numbers. */
const REBUILD_CHECKS: readonly BalanceCheck[] = [
  check("walks each team from its spawn to the centre within 10 % of the other", (map) =>
    within("walks", walksToCentre(map), 0.1),
  ),
  HIGH_GROUND_CHECK,
];

/**
 * Cinder Sanctum's checks. The walks here read no zone costs, but a bot
 * wades lava at three times the cost (HARMFUL_ZONE_COST) and takes a
 * bridge: a route is a bridge, so the rivers are walls.
 */
function cinderSanctumChecks(): BalanceCheck[] {
  const sanctum = { x: 2812, y: 1400 };
  const relics = [
    { x: 900, y: 1400 },
    { x: 4724, y: 1400 },
  ];
  const ghosts = [
    { x: 700, y: 860 },
    { x: 4924, y: 1940 },
  ];
  /** `loaded` with its molten rivers as walls. */
  const bridged = (loaded: MapData): MapData => ({
    ...loaded,
    walls: [
      ...loaded.walls,
      ...(loaded.zones ?? [])
        .filter((zone) => zone.kind === "molten")
        .map(({ area, layer }) => ({ ...area, layer })),
    ],
  });
  /** The map with each team's seats moved onto the foe's relic spawn: the carrier's walk. */
  const carrier = (on: MapData): MapData => ({
    ...on,
    spawnPoints: relics.map((_, team) => ({
      team,
      layer: 1,
      position: relics[1 - team] ?? sanctum,
    })),
  });
  /** Each team's walk to its own `to` on `layer`, by a route of its own. */
  const walks = (
    on: MapData,
    to: readonly Vec2[],
    layer: number,
    route: (team: number) => Route,
  ): number[] =>
    [0, 1].map(
      (team) =>
        walksByRoute(on, to[team] ?? sanctum, layer, (other) =>
          other === team ? route(team) : { through: [] },
        )[team] ?? 0,
    );
  const toRelics = [relics[1] ?? sanctum, relics[0] ?? sanctum];
  // Every bank stair of both rivers, and the passage: a route opens only its own.
  const banks = {
    north: ["north-bridge-west-bank", "north-bridge-east-bank"],
    causeway: ["causeway-west-bank", "causeway-east-bank"],
    south: ["south-bridge-west-bank", "south-bridge-east-bank"],
  };
  const passage = ["passage-north-steps", "passage-south-steps"];
  const allBanks = Object.values(banks).flat();
  /**
   * Team 1's route over `bridge`, and team 2's turned: the study's north bridge is team 1's
   * north and, turned half round, team 2's south.
   */
  const over = (bridge: keyof typeof banks) => {
    const turned = { north: "south", causeway: "causeway", south: "north" } as const;
    return (team: number): Route => {
      const through = banks[team === 0 ? bridge : turned[bridge]];
      return { through, shut: [...allBanks.filter((id) => !through.includes(id)), ...passage] };
    };
  };
  const routes = [
    ["the causeway", over("causeway")],
    ["the north bridge", over("north")],
    ["the south bridge", over("south")],
  ] as const;
  return [
    ...routes.map(([by, route]) =>
      check(
        `walks each team to the sanctum by ${by} within 10 % of the other, in under 25 s`,
        (loaded) => {
          // To the sanctum a team crosses its own river only.
          const own = (team: number): Route => {
            const { through, shut: closed = [] } = route(team);
            const mine = through.filter((id) => id.includes(team === 0 ? "west" : "east"));
            return { through: mine, shut: closed };
          };
          const sanctumWalks = walks(bridged(loaded), [sanctum, sanctum], 3, own);
          return every(within("walks", sanctumWalks, 0.1), under(sanctumWalks, 25));
        },
      ),
    ),
    ...routes.map(([by, route]) =>
      check(`walks each thief to the foe's relic by ${by} within 10 % of the other`, (loaded) =>
        within("walks", walks(bridged(loaded), toRelics, 1, route), 0.1),
      ),
    ),
    ...routes.map(([by, route]) =>
      check(
        `walks each carrier from the foe's relic to its own ghost by ${by} within 10 % of the other`,
        (loaded) => within("walks", walks(carrier(bridged(loaded)), ghosts, 1, route), 0.1),
      ),
    ),
    check("walks each team to its own relic spawn within 10 % of the other", (loaded) => {
      const map = bridged(loaded);
      return within(
        "walks",
        [0, 1].map((team) => walksTo(map, relics[team] ?? sanctum, 1)[team] ?? 0),
        0.1,
      );
    }),
    check(
      "keeps all three bridges for every thief and carrier with the passage doors shut, and the passage shut with them",
      (loaded) => {
        const map = bridged(loaded);
        const shut = gatesShut(map);
        // From the north mouth's landing to the south one's: under the sanctum while the doors are open.
        const atMouth = (on: MapData): MapData => ({
          ...on,
          spawnPoints: [0, 1].map((team) => ({ team, layer: 1, position: { x: 2812, y: 680 } })),
        });
        const south = { x: 2812, y: 2120 };
        return every(
          ...routes.flatMap(([by, route]) => [
            within(`thieves by ${by}`, walks(shut, toRelics, 1, route), 0.1),
            within(`carriers by ${by}`, walks(carrier(shut), ghosts, 1, route), 0.1),
          ]),
          walked(
            "the passage, doors open",
            walksByRoute(atMouth(map), south, 1, { through: passage })[0],
          ),
          refused("the passage, doors shut", () =>
            walksByRoute(atMouth(shut), south, 1, { through: passage }),
          ),
        );
      },
    ),
    check("keeps the walks within 10 % with the doors open and the ash walls broken", (loaded) => {
      const map = bridged(loaded);
      const broken = ["south-west-ash-wall", "north-east-ash-wall"];
      return every(
        within("walks to the sanctum", walksByRoute(map, sanctum, 3, { through: [], broken }), 0.1),
        within(
          "carriers",
          walks(carrier(map), ghosts, 1, () => ({ through: [], broken })),
          0.1,
        ),
      );
    }),
    check("gives the teams high ground within 25 % of each other", (loaded) =>
      within("high ground", highGround(bridged(loaded)), 0.25),
    ),
  ];
}

/**
 * Scarred Earth's checks (#3440): mirrored east to west, so every walk is
 * the same both ways. The centre is on the great deck (layer 3), up the
 * great hulk's own-side stair, then the deck's.
 */
function scarredEarthChecks(): BalanceCheck[] {
  const centre = { x: 2700, y: 1400 };
  const own = ["west", "east"];
  /** A team's own side, and the far one. */
  const side = (team: number, far = false): string => own[far ? 1 - team : team] ?? "";
  /** Up the great hulk's stair on `face` and the deck's on the same face, the other face shut. */
  const up = (face: (team: number) => string) => (team: number) => {
    const other = face(team) === "west" ? "east" : "west";
    return {
      through: [`great-hulk-${face(team)}-stair`, `great-deck-${face(team)}-stair`],
      shut: [`great-hulk-${other}-stair`, `great-deck-${other}-stair`],
    };
  };
  /**
   * A cut across each half of the field, on the ground and the crater floors under it, from the
   * north or south edge to the middle of the field: the walk to the great hulk goes round its
   * open end, along the other lane.
   */
  const cut = (map: MapData, north: boolean): MapData => ({
    ...map,
    walls: [
      ...map.walls,
      ...[1700, map.width - 1720].flatMap((x) =>
        [0, 1].map((layer) => ({
          kind: "rect" as const,
          x,
          y: north ? 1100 : 0,
          width: 20,
          height: north ? map.height - 1100 : 1700,
          layer,
        })),
      ),
    ],
  });
  /** A hulk point's walk by the stair on `face` of `hulk`, its other stair shut. */
  const byLane =
    (hulk: (team: number) => string, face: "north" | "south") =>
    (team: number): Route => ({
      through: [`${hulk(team)}-${face}-stair`],
      shut: [`${hulk(team)}-${face === "north" ? "south" : "north"}-stair`],
    });
  const points = [
    ["own north", (team: number) => `north-${side(team)}-hulk`, { x: 1750, y: 640 }],
    ["own south", (team: number) => `south-${side(team)}-hulk`, { x: 1750, y: 2160 }],
    ["far north", (team: number) => `north-${side(team, true)}-hulk`, { x: 1750, y: 640 }],
    ["far south", (team: number) => `south-${side(team, true)}-hulk`, { x: 1750, y: 2160 }],
  ] as const;
  /** Where team `team` finds a point given by its west image on `map`: its own, or the far team's. */
  const at = (map: MapData, team: number, point: Vec2, far: boolean): Vec2 => {
    const west = team === 0 ? !far : far;
    return west ? point : { x: map.width - point.x, y: point.y };
  };
  /** Each team's walk to its own image of `point` by `route`. */
  const toPoint = (
    on: MapData,
    point: Vec2,
    far: boolean,
    route: (team: number) => Route,
  ): number[] =>
    [0, 1].map(
      (team) =>
        walksByRoute(on, at(on, team, point, far), 2, (other) =>
          other === team ? route(team) : { through: [] },
        )[team] ?? 0,
    );
  const approaches = [
    ["the west approach", (map: MapData) => map],
    ["the north lane", (map: MapData) => cut(map, false)],
    ["the south lane", (map: MapData) => cut(map, true)],
  ] as const;
  return [
    ...approaches.map(([by, on]) =>
      check(
        `walks each team to the centre by ${by} within 10 % of the other, in under 25 s`,
        (map) => {
          const walks = walksByRoute(
            on(map),
            centre,
            3,
            up((team) => side(team)),
          );
          return every(within("walks", walks, 0.1), under(walks, 25));
        },
      ),
    ),
    check("walks each team to the centre round by the far stair within 10 % of the other", (map) =>
      within(
        "walks",
        walksByRoute(
          map,
          centre,
          3,
          up((team) => side(team, true)),
        ),
        0.1,
      ),
    ),
    ...points.flatMap(([name, hulk, point]) =>
      (["north", "south"] as const).map((face) => {
        const outer = name.endsWith("north") === (face === "north");
        return check(
          `walks each team to the ${name} point by the ${outer ? "outer" : "inner"} lane within 10 % of the other`,
          (map) =>
            within("walks", toPoint(map, point, name.startsWith("far"), byLane(hulk, face)), 0.1),
        );
      }),
    ),
    check("walks each team to the centre and every point within 10 % of the other", (map) =>
      every(
        within("walks to the centre", walksTo(map, centre, 3), 0.1),
        ...points.map(([name, , point]) => {
          const far = name.startsWith("far");
          return within(
            `walks to the ${name} point`,
            [0, 1].map((team) => walksTo(map, at(map, team, point, far), 2)[team] ?? 0),
            0.1,
          );
        }),
      ),
    ),
    check(
      "keeps every walk within 10 % as loaded, the trench gates shut and the palisades standing",
      (map) => {
        const shut = gatesShut(map);
        return every(
          within(
            "walks to the centre",
            walksByRoute(
              shut,
              centre,
              3,
              up((team) => side(team)),
            ),
            0.1,
          ),
          ...points.flatMap(([name, hulk, point]) =>
            (["north", "south"] as const).map((face) =>
              within(
                `walks to the ${name} point by the ${face} stair`,
                toPoint(shut, point, name.startsWith("far"), byLane(hulk, face)),
                0.1,
              ),
            ),
          ),
        );
      },
    ),
    check("keeps the walks within 10 % with the gates open and the palisades broken", (map) => {
      const broken = ["west-palisade", "east-palisade"];
      return within("walks", walksByRoute(map, centre, 3, { through: [], broken }), 0.1);
    }),
    HIGH_GROUND_CHECK,
  ];
}

/**
 * Guild Hall Isle's checks (#3445): team 1's half is team 0's turned 180°
 * about the flag dais, so every walk is the same both ways. Out of a base
 * three ways: under the rampart by the gatehouse, over it by its stairs,
 * or round its end, dry along a pier or wading the inlet.
 */
function guildHallIsleChecks(): BalanceCheck[] {
  const stand = { x: 3000, y: 1300 };
  /** Team `team`'s own `id`, named as team 0's: team 1's is its turn, west for east, north for south. */
  const own = (team: number, id: string): string =>
    team === 0
      ? id
      : id
          .replace(/west/g, "@")
          .replace(/east/g, "west")
          .replace(/@/g, "east")
          .replace(/north/g, "@")
          .replace(/south/g, "north")
          .replace(/@/g, "south");
  const gatehouse = ["west-gatehouse-west-steps", "west-gatehouse-east-steps"];
  const rampart = ["west-rampart-west-stair", "west-rampart-east-stair"];
  const northPier = ["north-west-pier-west-stair", "north-west-pier-east-stair"];
  const southPier = ["south-west-pier-west-stair", "south-west-pier-east-stair"];
  const ways = [gatehouse, rampart, northPier, southPier];
  /** The inlet a pier crosses, team 0's: wading it is the wet way round that end. */
  const inlets = new Map<readonly string[], string>([
    [northPier, "north-west-pier-inlet"],
    [southPier, "south-west-pier-inlet"],
  ]);
  /**
   * Through `way`, every other way out of the team's base shut. Round an end, the walk may
   * take the pier or wade the inlet under it, so it need pass none of the pier's stairs.
   */
  const by =
    (way: readonly string[]) =>
    (team: number): Route => ({
      through: way === northPier || way === southPier ? [] : way.map((id) => own(team, id)),
      shut: ways.filter((each) => each !== way).flatMap((each) => each.map((id) => own(team, id))),
    });
  /**
   * Each team's walk to the stand by `way` on `on`. Round an end, the other end's inlet is
   * made deep, so the walk goes round this end, by its pier or its wade.
   */
  const walksBy = (on: MapData, way: readonly string[]): number[] =>
    [0, 1].map((team) => {
      const other = [...inlets].filter(([end]) => end !== way).map(([, id]) => own(team, id));
      const walled: MapData = {
        ...on,
        water: (on.water ?? []).map((each) =>
          inlets.has(way) && other.includes(each.id) ? { ...each, depth: "deep" as const } : each,
        ),
      };
      return walksByRoute(walled, stand, 2, by(way))[team] ?? 0;
    });
  return [
    ...(
      [
        ["the gatehouse", gatehouse],
        ["the rampart", rampart],
        ["the north end", northPier],
        ["the south end", southPier],
      ] as const
    ).map(([name, way]) =>
      check(
        `walks each team to the flag stand by ${name} within 10 % of the other, in under 30 s`,
        (map) => {
          const walks = walksBy(map, way);
          return every(within("walks", walks, 0.1), under(walks, 30));
        },
      ),
    ),
    check("walks each team to the enemy Guild Lord within 10 % of the other", (map) =>
      within(
        "walks",
        [0, 1].map((team) => {
          const lord = map.objectives
            .flatMap((objective) => (objective.kind === "guild-lord" ? [objective] : []))
            .find((each) => each.team !== team);
          if (lord === undefined) throw new Error("no enemy lord");
          return walksTo(map, lord.position, lord.layer)[team] ?? 0;
        }),
        0.1,
      ),
    ),
    check("walks each team to its own flag within 10 % of the other", (map) =>
      within(
        "walks",
        [0, 1].map((team) => {
          const flag = map.objectives
            .flatMap((objective) => (objective.kind === "flag-spawn" ? [objective] : []))
            .find((each) => each.team === team);
          if (flag === undefined) throw new Error("no flag");
          return walksTo(map, flag.position, flag.layer)[team] ?? 0;
        }),
        0.1,
      ),
    ),
    check("keeps the rampart and the ends open with the gatehouse doors shut", (map) => {
      const shut = gatesShut(map);
      return every(
        within("walks by the rampart", walksBy(shut, rampart), 0.1),
        within("walks by the north end", walksBy(shut, northPier), 0.1),
        within("walks by the south end", walksBy(shut, southPier), 0.1),
        // The shut doors turn the walk away from the gatehouse: it wades round an end instead.
        refused(
          "walks by the gatehouse",
          () => walksByRoute(shut, stand, 2, by(gatehouse)),
          /did not pass west-gatehouse-west-steps, west-gatehouse-east-steps/,
        ),
      );
    }),
    HIGH_GROUND_CHECK,
  ];
}

/**
 * The Brazen Causeway's checks (#3435, #3521). The marsh is the slow way
 * to the foe: wading its reed pools is at least 2.5 s slower than the
 * causeway, and its slow ground starts where a player can see it start,
 * never under a foot coming off a stair, at a lever, at the beacon or at
 * a gatehouse, and never under the causeway.
 */
function brazenCausewayChecks(): BalanceCheck[] {
  const centre = { x: 2800, y: 1400 };
  const spawns = [
    { x: 500, y: 1765 },
    { x: 5124, y: 1019 },
  ];
  const shrines = [
    { x: 800, y: 1100 },
    { x: 4824, y: 1684 },
  ];
  const onto = [
    "west-end-south-stair",
    "west-end-north-stair",
    "centre-north-stair",
    "centre-south-stair",
    "east-end-north-stair",
    "east-end-south-stair",
    "west-lever-stair",
    "east-lever-stair",
  ];
  /** A route through `through`, every other stair onto the causeway shut. */
  const only = (through: readonly string[]): Route => ({
    through,
    shut: onto.filter((id) => !through.includes(id)),
  });
  /** Each team's own walk time to `to[team]` by `route(team)`. */
  const seconds = (map: MapData, to: readonly Vec2[], route: (team: number) => Route): number[] =>
    [0, 1].map(
      (team) =>
        walkSecondsByRoute(map, to[team] ?? centre, 1, (each) =>
          each === team ? route(team) : { through: [] },
        )[team] ?? 0,
    );
  /** Whether each team's `across` takes at least `margin` seconds longer than its `along`. */
  const slower = (
    across: readonly number[],
    along: readonly number[],
    margin: number,
  ): CheckResult => {
    const gaps = [0, 1].map((team) => (across[team] ?? 0) - (along[team] ?? 0));
    return {
      pass: gaps.every((gap) => gap >= margin),
      measured: `marsh slower by ${gaps.map((gap) => gap.toFixed(2)).join(" / ")} s, at least ${String(margin)} s`,
    };
  };
  /** How far apart `a` and `b` are: 0 if they touch or overlap. */
  const gap = (a: Shape, b: Shape): number => {
    if (
      shapeVertices(a).some((point) => pointInShape(point, b)) ||
      shapeVertices(b).some((point) => pointInShape(point, a))
    ) {
      return 0;
    }
    const sides = wallToSegments(b);
    return Math.min(
      ...wallToSegments(a).flatMap((side) =>
        sides.map((other) => distanceSegmentToSegment(side, other)),
      ),
    );
  };
  /** A point as a tiny square, so it measures as a shape. */
  const spot = ({ x, y }: Vec2): Shape => ({
    kind: "rect",
    x: x - 0.5,
    y: y - 0.5,
    width: 1,
    height: 1,
  });
  return [
    ...(
      [
        [
          "foe's spawn",
          [spawns[1] ?? centre, spawns[0] ?? centre],
          ["east-end-north-stair", "west-end-south-stair"],
        ],
        [
          "foe's shrine",
          [shrines[1] ?? centre, shrines[0] ?? centre],
          ["east-end-south-stair", "west-end-north-stair"],
        ],
      ] as const
    ).map(([name, to, down]) =>
      check(
        `makes the marsh to the ${name} at least 2.5 s slower than the causeway, gates open, each within 10 %`,
        (map) => {
          // Up the causeway's near end, down its far end on the side of `to`.
          const along = seconds(map, to, (team) =>
            only([team === 0 ? "west-end-south-stair" : "east-end-north-stair", down[team] ?? ""]),
          );
          const across = seconds(map, to, () => only([]));
          return every(
            within("causeway seconds", along, 0.1),
            within("marsh seconds", across, 0.1),
            slower(across, along, 2.5),
          );
        },
      ),
    ),
    check(
      "keeps every reed pool and mire clear of the stairs, levers, beacon, gatehouses and causeway",
      (map) => {
        const clear = 2 * RULESET.collision.playerRadius;
        const slow = [
          ...(map.water ?? []).filter(({ depth }) => depth === "shallow"),
          ...(map.zones ?? []).filter(({ kind }) => kind === "mire"),
        ];
        const beacon = map.objectives.find(({ kind }) => kind === "storm-beacon");
        if (beacon === undefined || !("position" in beacon)) throw new Error("no storm beacon");
        const keepOff: { readonly id: string; readonly area: Shape }[] = [
          ...map.transitions.map(({ id, area }) => ({ id, area })),
          ...(map.switches ?? []).map(({ id, position }) => ({ id, area: spot(position) })),
          { id: "storm-beacon", area: spot(beacon.position) },
          ...map.decks
            .filter(({ id }) => id.endsWith("-gatehouse"))
            .map(({ id, footprint }) => ({ id, area: footprint })),
        ];
        const causeway = map.decks.find(({ id }) => id === "causeway");
        if (causeway?.footprint.kind !== "polygon") throw new Error("no causeway");
        // Its foot may be a bank of the marsh; a hair inside it is under it.
        const under: Shape = {
          kind: "polygon",
          points: causeway.footprint.points.map(({ x, y }) => ({
            x: x + Math.sign(centre.x - x) * 2,
            y: y + Math.sign(centre.y - y) * 2,
          })),
        };
        const near = slow.flatMap(({ id, area }) => [
          ...keepOff.flatMap((each) => {
            const apart = gap(area, each.area);
            return apart < clear ? [`${id} ${apart.toFixed(0)} from ${each.id}`] : [];
          }),
          ...(shapesOverlap(area, under) ? [`${id} under the causeway`] : []),
        ]);
        return {
          pass: near.length === 0,
          measured:
            near.length === 0
              ? `all at least ${String(clear)} clear`
              : `${near.join("; ")}, at least ${String(clear)}`,
        };
      },
    ),
  ];
}

/** Each map's own balance checks, by map id (#4411). */
export const MAP_BALANCE_CHECKS: Readonly<Record<string, readonly BalanceCheck[]>> = {
  "arena-canyon": REBUILD_CHECKS,
  "arena-crossroads": REBUILD_CHECKS,
  "ember-pits": REBUILD_CHECKS,
  "sandstone-steps": REBUILD_CHECKS,
  "frozen-crossing": REBUILD_CHECKS,
  "canthan-terraces": REBUILD_CHECKS,
  "cinder-sanctum": cinderSanctumChecks(),
  "scarred-earth": scarredEarthChecks(),
  "guild-hall-isle": guildHallIsleChecks(),
  "brazen-causeway": brazenCausewayChecks(),
};

/** Where a map without a shared objective is fought over: the point its walk tests walk to. */
const FOUGHT_OVER: Readonly<Record<string, { readonly at: Vec2; readonly layer: number }>> = {
  "ashen-courtyard": { at: { x: 2320, y: 2000 }, layer: 0 },
  "canthan-terraces": { at: { x: 1200, y: 1050 }, layer: 1 },
  "cinder-sanctum": { at: { x: 2812, y: 1400 }, layer: 3 },
  "elonian-plateau": { at: { x: 2270, y: 820 }, layer: 2 },
  "hollow-deep": { at: { x: 3100, y: 1200 }, layer: 3 },
  "moss-vale": { at: { x: 2500, y: 1300 }, layer: 2 },
  "shiverpeak-pass": { at: { x: 2635, y: 1260 }, layer: 2 },
  "sunken-bastion": { at: { x: 1350, y: 905 }, layer: 2 },
};

/** Where `map` is fought over: its own point, else its shared objective nearest the centre, else its centre. */
function foughtOver(map: MapData): { readonly at: Vec2; readonly layer: number } {
  const own = FOUGHT_OVER[map.id];
  if (own !== undefined) return own;
  const centre = vec2(map.width / 2, map.height / 2);
  const away = (point: Vec2): number => Math.hypot(point.x - centre.x, point.y - centre.y);
  const [shared] = map.objectives
    .flatMap((objective) =>
      "team" in objective || !("position" in objective)
        ? []
        : [{ at: objective.position, layer: objective.layer }],
    )
    .sort((a, b) => away(a.at) - away(b.at));
  return shared ?? { at: centre, layer: map.groundLayer };
}

/** The #3688 check every map gets. */
export const WAYS_IN_CHECK: BalanceCheck = check(
  "the teams' narrowest ways to where the map is fought over are within 25 % of each other",
  (map) => {
    const { at, layer } = foughtOver(map);
    const widths = narrowestWalks(map, at, layer).map(({ width }) => width);
    const spread = (Math.max(...widths) - Math.min(...widths)) / Math.max(...widths);
    return {
      // A way two bodies wide is no choke, however much wider another team's is.
      pass: spread <= 0.25 || Math.min(...widths) >= 160,
      measured: `widths ${widths.map((width) => width.toFixed(0)).join(" / ")}, ${percentOf(spread)} % apart, at most 25 % unless every one is at least 160`,
    };
  },
);

/** Every balance check of `mapId`'s: its own, then the ways in. */
export function balanceChecksOf(mapId: string): readonly BalanceCheck[] {
  return [...(MAP_BALANCE_CHECKS[mapId] ?? []), WAYS_IN_CHECK];
}
