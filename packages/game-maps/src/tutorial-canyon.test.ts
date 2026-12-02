import {
  breakableTargetId,
  hasLineOfSight,
  MatchSimulation,
  MINIMAL_GW_INSPIRED_PVP_V1,
  STARTER_BUILDS,
  loadoutOf,
  resolveLoadout,
  switchTargetId,
  type Vec2,
} from "@vibewars/game-core";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { pointInShape, shapeVertices, wallToSegments } from "./geometry.js";
import { layeredFinder } from "./layered-finder.test-support.js";
import { mapSimulationFields } from "./match-fields.js";
import { unlinkedTransitions } from "./nav-graphs.js";
import { MAX_LIGHTS, validateMapData, type MapData } from "./schema.js";

/**
 * The tutorial canyon (#3245): one trail from the arrival pad past every
 * station site, shut by station 5's wall until it falls, on one map
 * (#3792), over the drawbridge and through the statue door into the holy
 * hall (#4586), where a hidden lever turns on the teleporter out.
 */

const RULESET = MINIMAL_GW_INSPIRED_PVP_V1;
const RADIUS = RULESET.collision.playerRadius;

const root = fileURLToPath(new URL("../tutorial/", import.meta.url));
const maps = readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => ({
    dir: entry.name,
    map: validateMapData(JSON.parse(readFileSync(join(root, entry.name, "map.json"), "utf8"))),
  }));
/** The canyon map `id`. */
function canyon(id: string): MapData {
  const found = maps.find(({ map }) => map.id === id)?.map;
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
}

const CANYON = canyon("tutorial-canyon");

/** The paving `id` marks a site with on `of`. */
function marked(of: MapData, id: string) {
  const paving = of.paving?.find((each) => each.id === id);
  if (paving === undefined) throw new Error(`${of.id}: no site ${id}`);
  return paving;
}

/** The layer of the site `id` on `of`. */
function layerOf(of: MapData, id: string): number {
  return marked(of, id).layer;
}

/** The centre of the site `id` on `of`'s box, the point canyon-map.ts gives the tutorial. */
function site(of: MapData, id: string): Vec2 {
  const corners = shapeVertices(marked(of, id).area);
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** The trail (#4586): the arrival, every site, the relic by the hall's door, the shrine at its far end. */
const TRAIL = [
  "arrival",
  ...[4, 5, 6, 7, 8, 9].map((station) => `site-${String(station)}`),
  "hall-relic",
  "hall-shrine",
];

/** The trail's legs, site to next site. */
const LEGS = TRAIL.slice(1).map((id, k) => [TRAIL[k] ?? "", id] as const);

/** Where team 1 spawns, out of the way at the corridor's east end (#4586). */
function foeSpawn(of: MapData): { at: Vec2; layer: number } {
  const spawn = of.spawnPoints.find(({ team }) => team === 1);
  if (spawn === undefined) throw new Error(`${of.id}: no team 1 spawn`);
  return { at: spawn.position, layer: spawn.layer };
}

/** How far `point` is from the segment `a`–`b`. */
function toSegment(point: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(
    0,
    Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy));
}

/** The sides of a closed outline. */
function sides(corners: readonly Vec2[]): (readonly [Vec2, Vec2])[] {
  return corners.map((corner, k) => [corner, corners[(k + 1) % corners.length] ?? corner] as const);
}

/** `map` as it stands before station 5: its cracked wall is a wall. */
function walled(of: MapData): MapData {
  return { ...of, walls: [...of.walls, ...(of.breakables ?? []).map(({ wall }) => wall)] };
}

/** `map` with every gate a wall: station 10's drawbridge raised (#4527). */
function gated(of: MapData): MapData {
  return { ...of, walls: [...of.walls, ...of.gates.map(({ wall }) => wall)] };
}

/** Station 10's drawbridge, and the middle of the target that lowers it (#4527). */
function bridge(of: MapData) {
  const gate = of.gates.find(({ id }) => id === "drawbridge");
  const target = of.breakables?.find(({ id }) => id === "bridge-target");
  if (gate === undefined || target?.wall.kind !== "rect")
    throw new Error(`${of.id}: no drawbridge`);
  const { x, y, width, height } = target.wall;
  return { gate, target, middle: { x: x + width / 2, y: y + height / 2 } };
}

/** A starter `profession` body for `MatchSimulation`, with its first weapon set. */
function starter(profession: string, id: string, at: Vec2, layer: number, team: number) {
  const build = STARTER_BUILDS.find(({ primaryProfession }) => primaryProfession === profession);
  if (build === undefined) throw new Error(`no starter ${profession}`);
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
    layer,
    skillBar: [],
    attributeRanks: resolved.attributeRanks,
    equipment: resolved.weaponSets[0].equipment,
    baseEnergyPips: resolved.weaponSets[0].baseEnergyPips,
    maxHealth: 1e6,
    spawn: at,
    facing: 0,
  };
}

/** Whether a body of `radius` walks from site `from` to site `to` on `of`. */
function walks(of: MapData, from: string, to: string, radius = RADIUS): boolean {
  return (
    layeredFinder(of, radius).find(
      site(of, from),
      layerOf(of, from),
      site(of, to),
      layerOf(of, to),
    ) !== undefined
  );
}

describe("every tutorial map (#3245)", () => {
  it("is named for its directory and joins every transition it has", () => {
    for (const { dir, map: each } of maps) {
      expect(each.id).toBe(dir);
      expect(unlinkedTransitions(each, RADIUS), each.id).toEqual([]);
    }
  });
});

describe("the tutorial canyon (#3245)", () => {
  it("marks the arrival pad, stations 4 to 9's sites and the hall's floor, relic, ghost and shrine", () => {
    for (const id of [...TRAIL, "hall-floor", "hall-ghost"]) {
      expect(
        CANYON.paving?.some((paving) => paving.id === id),
        id,
      ).toBe(true);
    }
    // No tunnel, junction or mist gate past the hall (#4586).
    for (const id of ["site-10", "site-11", "site-12", "site-13", "site-14", "exit"]) {
      expect(
        CANYON.paving?.some((paving) => paving.id === id),
        id,
      ).toBe(false);
    }
    expect(CANYON.tunnels).toEqual([]);
  });

  it("walks from the arrival through every site in order to the hall's shrine once the wall is down", () => {
    for (const [from, to] of LEGS) {
      expect(walks(CANYON, from, to), `${from} → ${to}`).toBe(true);
    }
  });

  it("does not pass station 5 while its wall stands", () => {
    const shut = walled(CANYON);
    expect(walks(shut, "arrival", "site-4")).toBe(true);
    expect(walks(shut, "site-4", "site-6")).toBe(false);
    expect(walks(shut, "arrival", "hall-shrine")).toBe(false);
  });

  it("does not pass station 10's drawbridge while it is raised (#4527)", () => {
    const { gate } = bridge(CANYON);
    expect(gate).toMatchObject({ blocks: "all", look: "drawbridge" });
    const raised = gated(CANYON);
    expect(walks(raised, "site-8", "site-9")).toBe(true);
    expect(walks(raised, "site-9", "hall-relic")).toBe(false);
  });

  it("shows station 10's target from the ledge, and from no ground on this side of its wall (#4527)", () => {
    const { gate, target, middle } = bridge(CANYON);
    const ledge = CANYON.decks.find(({ id }) => id === "ledge");
    if (ledge?.footprint.kind !== "rect" || gate.wall.kind !== "rect") throw new Error("no ledge");
    if (CANYON.bounds.kind !== "outline") throw new Error("the canyon has an outline");
    const outline = { kind: "polygon" as const, points: CANYON.bounds.outline };
    // The ground's sight: its walls, the raised bridge, the basalt round the canyon.
    const ground = CANYON.groundLayer;
    const sight = [
      ...CANYON.walls.filter(({ layer }) => layer === ground).flatMap(wallToSegments),
      ...wallToSegments(gate.wall),
      ...sides(shapeVertices(outline)).map(([a, b]) => ({ a, b })),
    ];
    const near = gate.wall.x + gate.wall.width;
    const reach = 800;
    let seen = 0;
    for (let x = near + 16; x <= middle.x + reach; x += 32) {
      for (let y = middle.y - reach; y <= middle.y + reach; y += 32) {
        const at = { x, y };
        if (Math.hypot(x - middle.x, y - middle.y) > reach || !pointInShape(at, outline)) {
          continue;
        }
        expect(hasLineOfSight(at, middle, sight), `${String(x)},${String(y)}`).toBe(false);
        seen += 1;
      }
    }
    expect(seen).toBeGreaterThan(100);
    // From the ledge's end nearest it, nothing on the ledge's layer is in the way.
    const { x, y, height } = ledge.footprint;
    const upper = CANYON.walls.filter(({ layer }) => layer === ledge.layer).flatMap(wallToSegments);
    expect(hasLineOfSight({ x: x + 30, y: y + height / 2 }, middle, upper)).toBe(true);
    expect(target.health).toBe(1);
  });

  it("lowers station 10's drawbridge when an arrow from the ledge fells its target (#4527)", () => {
    const { middle } = bridge(CANYON);
    const ledge = CANYON.decks.find(({ id }) => id === "ledge");
    if (ledge?.footprint.kind !== "rect") throw new Error("no ledge");
    const { x, y, height } = ledge.footprint;
    const sim = new MatchSimulation({
      seed: "tutorial-canyon:bridge",
      ruleset: RULESET,
      ...mapSimulationFields(CANYON, CANYON.teams),
      participants: [
        starter("ranger", "archer", { x: x + 30, y: y + height / 2 }, ledge.layer, 0),
        starter("warrior", "foe", foeSpawn(CANYON).at, foeSpawn(CANYON).layer, 1),
      ],
    });
    const DT = 1 / RULESET.tickRateHz;
    const run = (seconds: number): void => {
      for (let t = 0; t < seconds; t += DT) sim.step(DT);
    };
    const open = (): boolean | undefined =>
      sim.gates.find((_, at) => CANYON.gates[at]?.id === "drawbridge")?.open;
    run(1);
    expect(open()).toBe(false);
    expect(sim.requestAttack("archer", breakableTargetId("bridge-target"))?.ok).toBe(true);
    run(4);
    expect(sim.breakables.find(({ id }) => id === "bridge-target")?.health).toBe(0);
    expect(open()).toBe(true);
    expect(middle.x).toBeLessThan(x);
  });

  it("keeps the hall's teleporter dark until its hidden lever is shown and pulled (#4586)", () => {
    const lever = CANYON.switches?.find(({ id }) => id === "hall-lever");
    const portal = CANYON.teleports?.find(({ id }) => id === "hall-teleport");
    const floor = marked(CANYON, "hall-floor").area;
    if (lever === undefined || portal === undefined) throw new Error("no hall lever or teleport");
    expect(lever.hidden).toBe(true);
    expect(lever.targets).toEqual(["hall-teleport"]);
    expect(portal.enabled).toBe(false);
    // Both in the hall, at its far end from the statue door.
    expect(pointInShape(lever.position, floor)).toBe(true);
    for (const corner of shapeVertices(portal.from.area)) {
      expect(pointInShape(corner, floor)).toBe(true);
    }
    const sim = new MatchSimulation({
      seed: "tutorial-canyon:hall-lever",
      ruleset: RULESET,
      ...mapSimulationFields(CANYON, CANYON.teams),
      participants: [
        starter("warrior", "player", site(CANYON, "hall-shrine"), lever.layer, 0),
        starter("warrior", "foe", foeSpawn(CANYON).at, foeSpawn(CANYON).layer, 1),
      ],
    });
    const DT = 1 / RULESET.tickRateHz;
    const run = (seconds: number): void => {
      for (let t = 0; t < seconds; t += DT) sim.step(DT);
    };
    const entry = shapeVertices(portal.from.area);
    const into = {
      x: entry.reduce((sum, { x }) => sum + x, 0) / entry.length,
      y: entry.reduce((sum, { y }) => sum + y, 0) / entry.length,
    };
    const player = () => sim.get("player");
    // Dark, the teleporter is floor: the player stands in it and stays in the hall.
    sim.walkTo("player", into, portal.from.layer);
    run(6);
    expect(pointInShape(player()?.position ?? { x: 0, y: 0 }, floor)).toBe(true);
    // Hidden, the lever cannot be pulled; shown, it turns the teleporter on.
    expect(sim.requestAttack("player", switchTargetId(lever.id))?.ok).not.toBe(true);
    expect(sim.revealSwitch(lever.id)).toBe(true);
    expect(sim.requestAttack("player", switchTargetId(lever.id))?.ok).toBe(true);
    run(6);
    sim.walkTo("player", site(CANYON, "hall-shrine"), lever.layer);
    run(4);
    sim.walkTo("player", into, portal.from.layer);
    run(6);
    const at = player()?.position ?? { x: 0, y: 0 };
    expect(Math.hypot(at.x - portal.to.position.x, at.y - portal.to.position.y)).toBeLessThan(80);
    expect(player()?.layer).toBe(portal.to.layer);
  });

  it("walks down from the ledge at station 9 to the trail under it", () => {
    const map = CANYON;
    const ledge = map.decks.find(({ id }) => id === "ledge");
    if (ledge?.footprint.kind !== "rect") throw new Error("no ledge");
    const { x, y, width, height } = ledge.footprint;
    const start = { x: x + width / 2, y: y + height / 2 };
    const under = { x: x + width / 2, y: y + height / 2 + 30 };
    const route = layeredFinder(map, RADIUS).find(start, ledge.layer, under, map.groundLayer);
    expect(route).toBeDefined();

    const build = STARTER_BUILDS[0];
    if (build === undefined) throw new Error("no starter build");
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
    const body = (id: string, at: Vec2, layer: number, team: number) => ({
      id,
      team,
      layer,
      skillBar: [],
      attributeRanks: resolved.attributeRanks,
      equipment: resolved.weaponSets[0].equipment,
      baseEnergyPips: resolved.weaponSets[0].baseEnergyPips,
      maxHealth: 1e6,
      spawn: at,
      facing: 0,
    });
    const sim = new MatchSimulation({
      seed: "tutorial-canyon:ledge",
      ruleset: RULESET,
      ...mapSimulationFields(map, map.teams),
      participants: [
        body("walker", start, ledge.layer, 0),
        body("foe", foeSpawn(map).at, foeSpawn(map).layer, 1),
      ],
    });
    sim.walkTo("walker", under, map.groundLayer);
    const DT = 1 / RULESET.tickRateHz;
    for (let t = 0; t < 10; t += DT) sim.step(DT);
    const walker = sim.get("walker");
    expect(walker?.layer).toBe(map.groundLayer);
    expect(
      Math.hypot((walker?.position.x ?? 0) - under.x, (walker?.position.y ?? 0) - under.y),
    ).toBeLessThanOrEqual(4);
  });

  it("spans the corridor with the high ground, a ramp up onto it and a low entry under it (#4591)", () => {
    const map = CANYON;
    const ledge = map.decks.find(({ id }) => id === "ledge");
    const ramp = map.transitions.find(({ id }) => id === "ledge-ramp");
    if (ledge?.footprint.kind !== "rect" || ramp?.area.kind !== "rect") throw new Error("no ledge");
    expect(ramp).toMatchObject({ look: "ramp", from: map.groundLayer, to: ledge.layer });
    const { x, y, width, height } = ledge.footprint;
    // Wall to wall: no ground beside the deck to walk round it by.
    expect([y, y + height]).toEqual([1800, 2400]);
    const middle = { x: x + width / 2, y: y + height / 2 };
    const east = ramp.area.x + ramp.area.width + 150;
    // Up the ramp, from the trail east of it, onto the deck; with no ramp, no way up.
    const up = { x: east, y: ramp.area.y + ramp.area.height / 2 };
    expect(layeredFinder(map, RADIUS).find(up, map.groundLayer, middle, ledge.layer)).toBeDefined();
    const rampless = { ...map, transitions: map.transitions.filter((each) => each !== ramp) };
    expect(
      layeredFinder(rampless, RADIUS).find(up, map.groundLayer, middle, ledge.layer),
    ).toBeUndefined();
    // In by the low entry beside it, under the deck's middle, on the ground all the way.
    const low = { x: east, y: (ramp.area.y + ramp.area.height + y + height) / 2 };
    const under = { x: middle.x, y: low.y };
    const route = layeredFinder(map, RADIUS).find(low, map.groundLayer, under, map.groundLayer);
    expect(route).toBeDefined();
    expect(route?.every(({ layer }) => layer === map.groundLayer)).toBe(true);
  });

  it("runs its lava streams in rock, a body's radius and more from anywhere a body stands", () => {
    const map = CANYON;
    {
      if (map.bounds.kind !== "outline") throw new Error("the canyon has an outline");
      const ground = { kind: "polygon" as const, points: map.bounds.outline };
      // Every floor: the ground inside the outline, and every deck on it.
      const floors = [ground, ...map.decks.map(({ footprint }) => footprint)];
      const streams = (map.paving ?? []).filter(({ look }) => look === "lava");
      expect(streams).toHaveLength(3);
      for (const stream of streams) {
        const lava = shapeVertices(stream.area);
        for (const floor of floors) {
          const edge = shapeVertices(floor);
          const near = Math.min(
            ...lava.flatMap((point) => sides(edge).map(([a, b]) => toSegment(point, a, b))),
            ...edge.flatMap((point) => sides(lava).map(([a, b]) => toSegment(point, a, b))),
          );
          expect(near, stream.id).toBeGreaterThanOrEqual(RADIUS);
          expect(
            lava.some((point) => pointInShape(point, floor)),
            stream.id,
          ).toBe(false);
          expect(
            edge.some((point) => pointInShape(point, stream.area)),
            stream.id,
          ).toBe(false);
        }
      }
    }
  });

  it("holds at most half of MAX_LIGHTS, so zone glow and teleport lights fit (visual-style §2)", () => {
    expect(CANYON.lighting?.lights.length ?? 0).toBeLessThanOrEqual(MAX_LIGHTS / 2);
  });

  it("is at least 340 wide at every pinch but the statue door, so the tutor and the player pass", () => {
    // The statue door (#4585) is the hall's one way in, 120 wide by design:
    // its cross-wall aside, the trail keeps the width.
    const door = CANYON.gates.find(({ id }) => id === "statue-door")?.wall;
    if (door?.kind !== "rect") throw new Error("no statue door");
    const open: MapData = {
      ...CANYON,
      walls: CANYON.walls.filter(
        (wall) => wall.kind !== "rect" || wall.x !== door.x || wall.width !== door.width,
      ),
    };
    expect(open.walls).toHaveLength(CANYON.walls.length - 2);
    for (const [from, to] of LEGS) {
      expect(walks(open, from, to, 170), `${from} → ${to}`).toBe(true);
    }
    // Through the door one at a time: it is 120 wide.
    expect(walks(CANYON, "site-9", "hall-relic", 50)).toBe(true);
    expect(walks(CANYON, "site-9", "hall-relic", 70)).toBe(false);
  });

  it("dresses the holy hall: 1500 by 800, eight pillars round a clear aisle, twelve fallen (#4586)", () => {
    const floor = marked(CANYON, "hall-floor").area;
    expect(floor).toEqual({ kind: "rect", x: 900, y: 1600, width: 1500, height: 800 });
    const pillars = CANYON.walls.filter(
      (wall) =>
        wall.kind === "rect" &&
        wall.width === 24 &&
        wall.height === 24 &&
        pointInShape({ x: wall.x + 12, y: wall.y + 12 }, floor),
    );
    expect(pillars).toHaveLength(8);
    const fallen = CANYON.decor.filter(({ kind }) => kind === "fallen-body");
    expect(fallen).toHaveLength(12);
    // The aisle between the rows is clear: every body lies in it, off every pillar.
    const top = Math.max(
      ...pillars.map((wall) => (wall.kind === "rect" ? wall.y + 24 : 0)).filter((y) => y < 2000),
    );
    const bottom = Math.min(
      ...pillars.map((wall) => (wall.kind === "rect" ? wall.y : 0)).filter((y) => y > 2000),
    );
    expect(bottom - top).toBeGreaterThanOrEqual(456);
    for (const { at, id } of fallen) {
      expect(pointInShape(at, floor), id).toBe(true);
      expect(at.y > top && at.y < bottom, id).toBe(true);
    }
  });
});
