import {
  MINIMAL_GW_INSPIRED_PVP_V1,
  createPathFinder,
  getSkill,
  isStandable,
  validatePlayerBuild,
  type Vec2,
} from "@vibewars/game-core";
import { describe, expect, it, vi } from "vitest";
import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import { t } from "../i18n/index.js";
import { toRenderableWall } from "../match-view.js";
import { arenaIds, arenaMap, hostMap, mapStructure, teamArenaMapIds } from "../net/maps.js";
import { ACTOR_RADIUS, type RenderableWall } from "../render/arena-snapshot.js";
import { DEFAULT_STEP, zoomFor } from "../render/camera-rig.js";
import { pickSurface } from "../render/layer-surfaces.js";
import { describeOutcome, scoreboardParts } from "../ui/hud.js";
import { splashGraph, splashSpawn } from "../ui/splash-fight.js";

import { LEVER, canyonWorld, leverStart, leverTutor, teleporterOn } from "./canyon-world.js";
import { BAND, bandSurvivors } from "./minion-band.js";
import { MARK_REACH } from "./stations.js";
import { teleporterReach } from "./tutorial-start.js";
import {
  PLAYER_PROFESSION,
  SELF_ID,
  TUTOR_ID,
  TUTOR_PROFESSIONS,
  TUTORIAL_BOW,
  TUTORIAL_BOW_SET,
  TUTORIAL_HEAL,
  TUTORIAL_FRONT_SECONDS,
  TUTORIAL_HEAL_SLOT,
  FOE_KEEP_OFF,
  body,
  chargeAtFront,
  drawTutorProfession,
  frontWorld,
  handBow,
  inOpenView,
  tutorialPlayerBuild,
  tutorialWorld,
  withBow,
} from "./tutorial-world.js";

// The catalog as the e2e's bench build has it (#4352): bench-flat, where
// the tutor stood on the mark, is in no other build.
vi.stubGlobal("__VIBEWARS_BENCH_REFERENCE__", true);
vi.resetModules();
const benchMaps = await import("../net/maps.js");
const benchWorld = await import("./tutorial-world.js");
vi.unstubAllGlobals();

const TICK = 1 / MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;
const WALK_SPEED = MINIMAL_GW_INSPIRED_PVP_V1.movement.maxSpeedUnitsPerSecond;
/** The card's rule (#3221): no foe nearer the pair than this. */
const FOE_RULE = 600;
const SECONDS = 120;
/** The PR screenshot's canvas (#3222). */
const VIEWPORT = { width: 1000, height: 700 };
/** An upright phone (#3970). */
const PHONE = { width: 412, height: 915 };
/** How long, and how wide, the mark stays clear of every body but the pair. */
const MARK_SECONDS = 30;
const MARK_CLEAR = 150;
/** How long the front plays before its foes must have left their spawn for the centre. */
const FRONT_SECONDS = 60;
/** How soon the charging tutor strikes a foe at the front (#4580). */
const CHARGE_SECONDS = 20;

/** `mapId`'s walls, as the scene draws them. */
function wallsOf(mapId: string): readonly RenderableWall[] {
  const map = hostMap(mapId);
  const { wallLayers } = mapStructure(mapId);
  return (map?.descriptor.walls ?? []).map((wall, at) =>
    toRenderableWall(wall, wallLayers[at] ?? 0),
  );
}

describe("tutorialWorld (#3221)", () => {
  it("gives the bots the same builds for the same seed, so a seed is one world", () => {
    const bars = (seed: string): string[] =>
      [...tutorialWorld("arena-canyon", 4, seed, "monk", VIEWPORT).simulation.participants()].map(
        (body) => `${body.combatant.id}:${body.combatant.skillBar.join("/")}`,
      );
    expect(bars("same")).toEqual(bars("same"));
  });

  it.each(["arena-canyon", "arena-crossroads"])(
    "keeps every foe 600 units off the pair for two minutes on %s",
    (mapId) => {
      const { simulation } = tutorialWorld(mapId, 4, `keep-off-${mapId}`, "monk", VIEWPORT);
      let nearest = Number.POSITIVE_INFINITY;
      for (let tick = 0; tick < SECONDS / TICK; tick += 1) {
        simulation.step(TICK);
        const pair = [simulation.get(SELF_ID), simulation.get(TUTOR_ID)];
        for (const foe of simulation.participants()) {
          if (foe.combatant.team === 0 || foe.combatant.dead) {
            continue;
          }
          for (const body of pair) {
            if (body !== undefined) {
              nearest = Math.min(
                nearest,
                Math.hypot(foe.position.x - body.position.x, foe.position.y - body.position.y),
              );
            }
          }
        }
      }
      expect(nearest).toBeGreaterThanOrEqual(FOE_RULE);
    },
    120_000,
  );

  // A click on the mark that lands on a body targets it, and walks nowhere.
  it.each(teamArenaMapIds(8))(
    "lets nobody but the player walk over the mark on %s",
    (mapId) => {
      const { simulation, mark } = tutorialWorld(mapId, 8, `mark-${mapId}`, "monk", VIEWPORT);
      let nearest = Number.POSITIVE_INFINITY;
      for (let tick = 0; tick < MARK_SECONDS / TICK; tick += 1) {
        simulation.step(TICK);
        for (const other of simulation.participants()) {
          if (other.id !== SELF_ID && other.id !== TUTOR_ID && !other.combatant.dead) {
            nearest = Math.min(
              nearest,
              Math.hypot(other.position.x - mark.x, other.position.y - mark.y),
            );
          }
        }
      }
      expect(nearest).toBeGreaterThanOrEqual(MARK_CLEAR);
    },
    // Simulates 30 s of a 16-body fight per map, ~5 s on a loaded runner;
    // the property needs the whole half-minute (#3257).
    30_000,
  );

  // The foes' half of the rule above, without a step (#3257): each one's
  // leash stops it FOE_KEEP_OFF short of every place the pair uses.
  it.each(teamArenaMapIds(8))("leashes every foe off the pair's places on %s", (mapId) => {
    const { simulation, mark, teleporter, besidePad, foes } = tutorialWorld(
      mapId,
      8,
      `leash-${mapId}`,
      "monk",
      VIEWPORT,
    );
    const self = simulation.get(SELF_ID);
    if (self === undefined) {
      throw new Error("no player in the tutorial");
    }
    expect(foes).toHaveLength(8);
    for (const { post, leashUnits } of foes) {
      for (const place of [self.position, mark, teleporter, besidePad]) {
        expect(Math.hypot(place.x - post.x, place.y - post.y) - leashUnits).toBeGreaterThanOrEqual(
          FOE_KEEP_OFF,
        );
      }
    }
  });

  it.each(teamArenaMapIds(8))(
    "starts the pair and the mark in plain view on %s, and a click on the mark walks there",
    (mapId) => {
      const { map, simulation, mark, ground } = tutorialWorld(
        mapId,
        8,
        "open-sky",
        "monk",
        VIEWPORT,
      );
      const { structure } = mapStructure(mapId);
      const walls = wallsOf(mapId);
      const self = simulation.get(SELF_ID);
      if (self === undefined) {
        throw new Error("no player in the tutorial");
      }
      expect(inOpenView(structure, walls, self.position)).toBe(true);
      expect(inOpenView(structure, walls, mark)).toBe(true);
      // QA on Canyon (#3221): the click named a terrace's top, not the mark.
      expect(pickSurface(structure, walls, mark, false)).toEqual({ layer: ground, point: mark });
      expect(createPathFinder(splashGraph(map)).find(self.position, mark)).toBeDefined();
    },
  );

  it.each(teamArenaMapIds(8))(
    "stands the teleporter north in plain view on %s, a walk away, with the tutor's spot beside it",
    (mapId) => {
      const { map, simulation, teleporter, besidePad, ground } = tutorialWorld(
        mapId,
        8,
        "teleporter",
        "monk",
        VIEWPORT,
      );
      const { structure } = mapStructure(mapId);
      const walls = wallsOf(mapId);
      const self = simulation.get(SELF_ID);
      if (self === undefined) {
        throw new Error("no player in the tutorial");
      }
      expect(teleporter.y).toBeLessThan(self.position.y);
      expect(inOpenView(structure, walls, teleporter)).toBe(true);
      // A click on the pad names the ground, and a point the walk there
      // counts as on the pad: by a ramp's foot that is not the pad's own
      // point (Canyon, 8v8).
      const picked = pickSurface(structure, walls, teleporter, false);
      expect(picked.layer).toBe(ground);
      expect(
        Math.hypot(picked.point.x - teleporter.x, picked.point.y - teleporter.y),
      ).toBeLessThanOrEqual(MARK_REACH / 2);
      const paths = createPathFinder(splashGraph(map));
      expect(paths.find(self.position, teleporter)).toBeDefined();
      expect(paths.find(self.position, besidePad)).toBeDefined();
    },
  );

  // #3970: the look is done the moment the pad shows, so it must not show
  // from where the walk to the mark leaves the player. On these two no
  // ground in reach north is open, so it stands in view as it always has.
  const inViewAnyway = new Set(["arena-canyon", "jungle-ruins"]);
  it.each(teamArenaMapIds(8).filter((mapId) => !inViewAnyway.has(mapId)))(
    "stands the teleporter out of the default view from the mark on %s",
    (mapId) => {
      for (const viewport of [VIEWPORT, PHONE]) {
        const { mark, teleporter } = tutorialWorld(mapId, 8, "teleporter", "monk", viewport);
        const half = viewport.height / 2 / zoomFor(DEFAULT_STEP, viewport);
        expect(mark.y - teleporter.y).toBeGreaterThan(half);
      }
    },
  );

  // #3970: and a right-drag to the leash from the mark shows it, at the
  // default zoom, on every map.
  it.each(teamArenaMapIds(8))(
    "stands the teleporter in a drag's reach of the mark on %s",
    (mapId) => {
      for (const viewport of [VIEWPORT, PHONE]) {
        const { mark, teleporter } = tutorialWorld(mapId, 8, "teleporter", "monk", viewport);
        expect(mark.y - teleporter.y).toBeLessThanOrEqual(teleporterReach(viewport).far);
      }
    },
  );

  // CI (#3222): on Crossroads, whose ground is its layer 1, a flat world
  // refused every walk that named it, the player's click and the tutor's.
  it.each(teamArenaMapIds(8))(
    "walks the player to the mark, and the tutor off to its post, on %s",
    (mapId) => {
      const { simulation, mark, ground } = tutorialWorld(mapId, 8, "walk", "monk", VIEWPORT);
      const tutorFrom = { ...simulation.get(TUTOR_ID)?.position };
      simulation.walkTo(SELF_ID, mark, ground);
      let reached = false;
      for (let t = 0; t < 10 && !reached; t += TICK) {
        simulation.step(TICK);
        const self = simulation.get(SELF_ID)?.position;
        reached = self !== undefined && Math.hypot(self.x - mark.x, self.y - mark.y) <= MARK_REACH;
      }
      expect(reached).toBe(true);
      expect(simulation.get(TUTOR_ID)?.position).not.toEqual(tutorFrom);
    },
  );

  // QA (#3222): canyon's arch ramp, 845-965 by 710-790, rises to the arch
  // on layer 1; its pad stood on it, drawn under the arch.
  it("counts no spot on a ramp as open", () => {
    const { structure } = mapStructure("arena-canyon");
    const walls = wallsOf("arena-canyon");
    expect(inOpenView(structure, walls, { x: 905, y: 750 })).toBe(false);
  });

  // QA (#3222): on canyon the pad stood on the arch's ramp, drawn under the
  // arch, and a walk to it ended on the floor below, at its x and y.
  it.each(teamArenaMapIds(8))("walks the player onto the teleporter's pad on %s", (mapId) => {
    const { simulation, teleporter, ground } = tutorialWorld(
      mapId,
      8,
      "teleporter",
      "monk",
      VIEWPORT,
    );
    const { structure } = mapStructure(mapId);
    const walls = wallsOf(mapId);
    const picked = pickSurface(structure, walls, teleporter, false);
    simulation.walkTo(SELF_ID, picked.point, picked.layer);
    let reached = false;
    for (let t = 0; t < 20 && !reached; t += TICK) {
      simulation.step(TICK);
      const self = simulation.get(SELF_ID);
      reached =
        self?.layer === ground &&
        Math.hypot(self.position.x - teleporter.x, self.position.y - teleporter.y) <= MARK_REACH;
    }
    expect(picked.layer).toBe(ground);
    expect(reached).toBe(true);
  });

  // QA (#3970): on Crossroads the pad stood straight north of the mark,
  // behind the raised deck, and the walk round the deck was a long detour.
  // From the mark, the pad is at most half again the straight line away.
  it.each(teamArenaMapIds(8))("walks the player from the mark to the pad on %s", (mapId) => {
    const { simulation, mark, teleporter, ground } = tutorialWorld(
      mapId,
      8,
      "teleporter",
      "monk",
      VIEWPORT,
    );
    const walk = (to: Vec2, seconds: number): boolean => {
      simulation.walkTo(SELF_ID, to, ground);
      for (let t = 0; t < seconds; t += TICK) {
        simulation.step(TICK);
        const self = simulation.get(SELF_ID);
        if (
          self?.layer === ground &&
          Math.hypot(self.position.x - to.x, self.position.y - to.y) <= MARK_REACH
        ) {
          return true;
        }
      }
      return false;
    };
    expect(walk(mark, 10)).toBe(true);
    // At walking speed, a straight walk and a little for the bodies about.
    const straight = Math.hypot(teleporter.x - mark.x, teleporter.y - mark.y);
    expect(walk(teleporter, (straight * 1.5) / WALK_SPEED)).toBe(true);
  });

  // #4352: on bench-flat a wall snapped the post and the mark to one
  // spot, the tutor stood on the mark, and a tap there targeted the tutor.
  // Every two-team arena of the bench build, at every size it seats: the
  // tutorial fights two sides.
  it.each(
    benchMaps
      .arenaIds()
      .flatMap((mapId) =>
        benchMaps.hostMap(mapId)?.descriptor.teamCount !== 2
          ? []
          : (benchMaps.arenaMap(mapId)?.teamSizes ?? []).map(
              (teamSize) => [mapId, teamSize] as const,
            ),
      ),
  )("keeps the tutor's post out of a tap's reach of the mark on %s, %i a side", (mapId, size) => {
    const { map, post, mark } = benchWorld.tutorialWorld(mapId, size, "post", "monk", VIEWPORT);
    const graph = splashGraph(map);
    expect(isStandable(graph, post)).toBe(true);
    expect(isStandable(graph, mark)).toBe(true);
    // The player on the mark stands MARK_REACH off it, and the tutor's
    // body is found ACTOR_RADIUS round the post.
    expect(Math.hypot(mark.x - post.x, mark.y - post.y)).toBeGreaterThan(MARK_REACH + ACTOR_RADIUS);
  });
});

describe("tutorialPlayerBuild (#3303)", () => {
  it("is a legal Warrior/Monk with Heal Other in slot 8, resolved as the player's body", () => {
    const build = tutorialPlayerBuild();
    expect(build.primaryProfession).toBe(PLAYER_PROFESSION);
    expect(build.secondaryProfession).toBe("monk");
    expect(build.skillBar[TUTORIAL_HEAL_SLOT]).toBe(TUTORIAL_HEAL);
    expect(getSkill(TUTORIAL_HEAL)?.elite).toBe(false);
    expect(validatePlayerBuild(build, MINIMAL_GW_INSPIRED_PVP_V1.attributes)).toEqual([]);
    const { simulation } = tutorialWorld("arena-canyon", 4, "heal", "monk", VIEWPORT);
    expect(simulation.get(SELF_ID)?.skillBar[TUTORIAL_HEAL_SLOT]).toBe(TUTORIAL_HEAL);
  });
});

describe("the bow at the high ground (#4591)", () => {
  it("starts with the second weapon set empty, so its key does nothing", () => {
    const build = tutorialPlayerBuild();
    expect(build.equipment.weaponSets[TUTORIAL_BOW_SET]).toBeNull();
    const { simulation } = tutorialWorld("arena-canyon", 4, "bow", "monk", VIEWPORT);
    expect(simulation.requestWeaponSet(SELF_ID, TUTORIAL_BOW_SET)).toEqual({
      kind: "refused",
      reason: "empty-set",
    });
  });

  it("is a legal build with the flatbow in its second set", () => {
    const build = withBow(tutorialPlayerBuild());
    expect(build.equipment.weaponSets[TUTORIAL_BOW_SET]?.mainHand.weaponId).toBe(TUTORIAL_BOW);
    expect(build.equipment.weaponSets[0]).toEqual(tutorialPlayerBuild().equipment.weaponSets[0]);
    expect(validatePlayerBuild(build, MINIMAL_GW_INSPIRED_PVP_V1.attributes)).toEqual([]);
  });

  it("is handed over into the second set, health, energy and statuses kept, set 1 in hand", () => {
    const { simulation, playerBuild } = tutorialWorld("arena-canyon", 4, "bow", "monk", VIEWPORT);
    const self = simulation.get(SELF_ID);
    if (self === undefined) throw new Error("no player");
    const { combatant, position } = self;
    combatant.health = combatant.maxHealth / 2;
    combatant.energy = 7;
    combatant.statuses.apply("bleeding", 10, TUTOR_ID, new Map());
    handBow(simulation, SELF_ID, playerBuild);
    const after = simulation.get(SELF_ID);
    expect(after?.combatant).toBe(combatant);
    expect(after?.position).toEqual(position);
    expect(combatant.health).toBe(combatant.maxHealth / 2);
    expect(combatant.energy).toBe(7);
    expect(combatant.statuses.has("bleeding")).toBe(true);
    expect(after?.activeWeaponSet).toBe(0);
    expect(simulation.requestWeaponSet(SELF_ID, TUTORIAL_BOW_SET)).toEqual({ kind: "swapped" });
    expect(simulation.get(SELF_ID)?.combatant.equipment.mainHand.weapon.id).toBe(TUTORIAL_BOW);
  });
});

describe("drawTutorProfession (Q69)", () => {
  it("never draws the player's profession, and can draw every other", () => {
    const drawn = new Set(
      Array.from({ length: TUTOR_PROFESSIONS.length * 4 }, (_, index) =>
        drawTutorProfession(() => index / (TUTOR_PROFESSIONS.length * 4)),
      ),
    );
    expect(drawn.has(PLAYER_PROFESSION)).toBe(false);
    expect([...drawn].sort()).toEqual([...TUTOR_PROFESSIONS].sort());
  });
});

// #3234: a click in a tunnel, from in it, goes along it, not up to the ground over it.
describe("a walk along Crossroads' cellar-west (#3234)", () => {
  /** Steps until the player is on `layer` within `MARK_REACH` of `point`, up to `seconds`. */
  const reaches = (
    simulation: ReturnType<typeof tutorialWorld>["simulation"],
    point: { x: number; y: number },
    layer: number,
    seconds: number,
  ): boolean => {
    for (let t = 0; t < seconds; t += TICK) {
      simulation.step(TICK);
      const self = simulation.get(SELF_ID);
      if (
        self?.layer === layer &&
        Math.hypot(self.position.x - point.x, self.position.y - point.y) <= MARK_REACH
      ) {
        return true;
      }
    }
    return false;
  };

  it("takes a plain click from in the tunnel 300 further along it", () => {
    const { simulation, ground } = tutorialWorld("arena-crossroads", 8, "tunnel", "monk", VIEWPORT);
    const { structure } = mapStructure("arena-crossroads");
    const walls = wallsOf("arena-crossroads");
    // Into it first: Alt over its cover, from the ground.
    const into = pickSurface(structure, walls, { x: 1815, y: 1350 + ELEVATION_STEP }, true, ground);
    expect(into.layer).toBe(ground - 1);
    simulation.walkTo(SELF_ID, into.point, into.layer);
    expect(reaches(simulation, into.point, ground - 1, 60)).toBe(true);
    const along = pickSurface(
      structure,
      walls,
      { x: 1815, y: 1650 + ELEVATION_STEP },
      false,
      ground - 1,
    );
    expect(along).toEqual({ layer: ground - 1, point: { x: 1815, y: 1650 } });
    simulation.walkTo(SELF_ID, along.point, along.layer);
    expect(reaches(simulation, along.point, ground - 1, 15)).toBe(true);
  });
});

describe("frontWorld (#3334)", () => {
  const front = (mapId: string, seed: string): ReturnType<typeof frontWorld> =>
    frontWorld(seed, mapId, 4, tutorialPlayerBuild(), tutorialPlayerBuild(), []);

  it("puts the pair on the side they fought with, the tutor one of its bots", () => {
    const { simulation } = front("arena-canyon", "sides");
    const teams = [...simulation.participants()].map((body) => body.combatant.team);
    expect(simulation.get(SELF_ID)?.combatant.team).toBe(0);
    expect(simulation.get(TUTOR_ID)?.combatant.team).toBe(0);
    expect(teams.filter((team) => team === 0)).toHaveLength(6);
    expect(teams.filter((team) => team === 1)).toHaveLength(4);
  });

  it.each(teamArenaMapIds(8))("lands the pair at their own side's spawn on %s", (mapId) => {
    const { map, simulation, arrival } = front(mapId, `arrival-${mapId}`);
    const fight = { mapId, teamSize: 4, still: false };
    expect(arrival).toEqual(splashSpawn(splashGraph(map), map, fight, 0, 1.5));
    expect(simulation.get(SELF_ID)?.position).toEqual(arrival);
  });

  // #4580: centred on the tutor, four of the band stood inside its body,
  // and the solid allies kept it from ever reaching a foe.
  it.each(teamArenaMapIds(8))("stands the whole band clear of the pair on %s", (mapId) => {
    const { simulation } = frontWorld(
      `band-${mapId}`,
      mapId,
      4,
      tutorialPlayerBuild(),
      tutorialPlayerBuild(),
      BAND,
    );
    const pair = [SELF_ID, TUTOR_ID].flatMap((id) => simulation.get(id) ?? []);
    const band = [...simulation.participants()].filter(({ id }) => id.startsWith("band/"));
    expect(band).toHaveLength(BAND.length);
    for (const minion of band) {
      for (const one of pair) {
        const apart = Math.hypot(
          minion.position.x - one.position.x,
          minion.position.y - one.position.y,
        );
        expect(apart, `${minion.id} from ${one.id}`).toBeGreaterThan(24);
      }
    }
  });

  it("receives the band still standing as the player leaves the hall's teleporter (#4586)", () => {
    const build = tutorialPlayerBuild();
    const { simulation: canyon } = canyonWorld("survivors", build, build, leverStart());
    const hall = leverTutor(canyon);
    for (let elapsed = 0; elapsed < 30 && !teleporterOn(canyon); elapsed += TICK) {
      canyon.step(TICK);
      hall.step();
      canyon.requestAttack(SELF_ID, LEVER.leverTargetId);
    }
    canyon.step(TICK);
    hall.step();
    // Two of the band fall before the player is through.
    for (const id of ["band/0", "band/7"]) {
      const minion = canyon.get(id);
      if (minion === undefined) {
        throw new Error(`no ${id} risen`);
      }
      minion.combatant.dead = true;
    }
    const survivors = bandSurvivors(canyon, TUTOR_ID);
    expect(survivors).toEqual(BAND.slice(1, 7));
    const { simulation } = frontWorld("survivors", "arena-canyon", 4, build, build, survivors);
    const band = [...simulation.participants()].filter(({ id }) => id.startsWith("band/"));
    expect(band.map(({ creature }) => creature?.look)).toEqual(survivors);
    for (const { combatant, creature } of band) {
      expect(combatant.team).toBe(0);
      expect(creature?.leaderId).toBe(TUTOR_ID);
    }
  });

  it("sends the tutor charging in with its band of eight, to strike a foe", () => {
    const { map, simulation } = frontWorld(
      "charge",
      "arena-canyon",
      4,
      tutorialPlayerBuild(),
      tutorialPlayerBuild(),
      BAND,
    );
    const foesAt = splashSpawn(
      splashGraph(map),
      map,
      {
        mapId: "arena-canyon",
        teamSize: 4,
        still: false,
      },
      1,
      (4 - 1) / 2,
    );
    const toFoes = (): number => {
      const at = simulation.get(TUTOR_ID)?.position ?? { x: 0, y: 0 };
      return Math.hypot(at.x - foesAt.x, at.y - foesAt.y);
    };
    const start = toFoes();
    chargeAtFront(simulation);
    let struck = false;
    let closest = start;
    for (let tick = 0; tick < CHARGE_SECONDS / TICK && !struck; tick += 1) {
      struck = simulation
        .step(TICK)
        .log.some(({ cause, sourceId }) => cause === "weapon" && sourceId === TUTOR_ID);
      closest = Math.min(closest, toFoes());
    }
    expect(start - closest).toBeGreaterThanOrEqual(100);
    expect(struck).toBe(true);
  });

  // QA (#3334): landed behind the foes on Crossroads, the pair stood among
  // eight bots with nobody else to fight, and died by 0:19 untouched.
  it.each(teamArenaMapIds(8))("leaves the idle pair unhit for 5 s on %s", (mapId) => {
    const { simulation } = front(mapId, `unhit-${mapId}`);
    const health = (id: string): number | undefined => simulation.get(id)?.combatant.health;
    const full = [health(SELF_ID), health(TUTOR_ID)];
    for (let tick = 0; tick < 5 / TICK; tick += 1) {
      simulation.step(TICK);
    }
    expect([health(SELF_ID), health(TUTOR_ID)]).toEqual(full);
  });

  // On the battlefield a leash keeps the foes off the pair's places; at
  // the front they are the menu's bots, and they push for the centre.
  // A minute of a 10-body match, ~8 s on a loaded runner.
  it("sends the foes over to the centre, guarding nothing", () => {
    const { map, simulation } = front("arena-canyon", "no-guards");
    const centre = { x: map.descriptor.width / 2, y: map.descriptor.height / 2 };
    const off = (at: { readonly x: number; readonly y: number }): number =>
      Math.hypot(at.x - centre.x, at.y - centre.y);
    const foes = (): Iterable<{ readonly position: { readonly x: number; readonly y: number } }> =>
      [...simulation.participants()].filter(
        (body) => body.combatant.team === 1 && !body.combatant.dead,
      );
    const start = Math.min(...[...foes()].map((foe) => off(foe.position)));
    let nearest = start;
    for (let tick = 0; tick < FRONT_SECONDS / TICK; tick += 1) {
      simulation.step(TICK);
      for (const foe of foes()) {
        nearest = Math.min(nearest, off(foe.position));
      }
    }
    expect(nearest).toBeLessThan(start / 2);
  }, 60_000);
  // #4524: nobody able to win, as two idle bodies, the front still ends at
  // 2:00 of sim time, a draw, whatever the map's mode: never annihilation's
  // defeat at time, never kill-count's sudden death. ~2,400 ticks of two
  // bodies on every map the menu can pin (#4356), at its largest: guild-battle too.
  const capped = arenaIds().flatMap((mapId) => {
    const sizes = arenaMap(mapId)?.teamSizes ?? [];
    return sizes.length === 0 ? [] : [{ mapId, size: Math.max(...sizes) }];
  });
  /** `mapId`'s front with only the player and one idle foe: nobody can win. */
  const idleFront = (mapId: string, size: number) => {
    const front = frontWorld(
      `capped-${mapId}`,
      mapId,
      size,
      tutorialPlayerBuild(),
      tutorialPlayerBuild(),
      [],
    );
    const { simulation } = front;
    const foe = [...simulation.participants()].find((each) => each.combatant.team === 1);
    for (const each of [...simulation.participants()]) {
      // A map's own creatures, a Guild Lord and its guards, stay: without its lord a side loses.
      if (each.id !== SELF_ID && each.creature === undefined) {
        simulation.remove(each.id);
      }
    }
    simulation.add({
      ...body("idle-foe", tutorialPlayerBuild(), foe?.position ?? { x: 0, y: 0 }, undefined),
      team: 1,
    });
    return front;
  };
  it.each(capped)(
    "ends a draw at its time limit on $mapId",
    ({ mapId, size }) => {
      const { map, simulation, rules, timeLimitSeconds } = idleFront(mapId, size);
      expect(rules.timeLimitSeconds).toBe(TUTORIAL_FRONT_SECONDS);
      // The HUD clock, as the scoreboard ends: from 2:00 at the start to 0:00 at the draw.
      const clock = () =>
        scoreboardParts([], 0, simulation.elapsedSeconds, timeLimitSeconds, map.mode, {
          phase: simulation.phase,
          score: [0, 0],
          stand: undefined,
          aggression: [],
          altarHolder: undefined,
          altarHeldSeconds: 0,
        }).at(-1);
      expect(clock()).toEqual({ kind: "text", text: "2:00" });
      while (
        simulation.phase === "active" &&
        simulation.elapsedSeconds < 2 * TUTORIAL_FRONT_SECONDS
      ) {
        simulation.step(TICK);
      }
      expect(simulation.outcome).toEqual({
        phase: "finished",
        winningTeam: undefined,
        reason: "time",
      });
      expect(clock()).toEqual({ kind: "text", text: "0:00" });
      expect(simulation.elapsedSeconds).toBeLessThan(TUTORIAL_FRONT_SECONDS);
      expect(describeOutcome(undefined, simulation.outcome.reason, 0, [])).toBe(
        t("hud.outcomeWithReason", { result: t("hud.outcomeDraw"), reason: t("hud.outcomeTime") }),
      );
      const tick = simulation.tick;
      simulation.step(TICK);
      expect(simulation.tick).toBe(tick);
    },
    60_000,
  );

  it("keeps a win in the last second before the cap", () => {
    const [first] = capped;
    if (first === undefined) {
      throw new Error("no map to pin");
    }
    const { simulation } = idleFront(first.mapId, first.size);
    while (simulation.elapsedSeconds < TUTORIAL_FRONT_SECONDS - 1) {
      simulation.step(TICK);
    }
    simulation.forfeit(1, new Set([0, 1]));
    while (simulation.elapsedSeconds < TUTORIAL_FRONT_SECONDS + 1) {
      simulation.step(TICK);
      if (simulation.phase === "finished") {
        break;
      }
    }
    expect(simulation.outcome).toEqual({
      phase: "finished",
      winningTeam: 0,
      reason: "annihilation",
    });
  });
});

describe("the tutorial on every map the menu background pins (#4356)", () => {
  // As `pinnedChoice` takes it: a map with a size, at its largest.
  const pinned = arenaIds().flatMap((mapId) => {
    const map = arenaMap(mapId);
    return map === undefined || map.teamSizes.length === 0
      ? []
      : [{ mapId, teams: map.teams, size: Math.max(...map.teamSizes) }];
  });

  it("pins a three-team map", () => {
    expect(pinned.some(({ teams }) => teams === 3)).toBe(true);
  });

  it.each(pinned)("seats two sides on $mapId ($teams teams), and steps", ({ mapId, size }) => {
    const worlds = [
      tutorialWorld(mapId, size, `pinned-${mapId}`, "monk", VIEWPORT).simulation,
      frontWorld(`pinned-${mapId}`, mapId, size, tutorialPlayerBuild(), tutorialPlayerBuild(), [])
        .simulation,
    ];
    for (const simulation of worlds) {
      const teams = new Set([...simulation.participants()].map((body) => body.combatant.team));
      expect([...teams].sort(), mapId).toEqual([0, 1]);
      for (let tick = 0; tick < 10; tick += 1) {
        simulation.step(TICK);
      }
    }
  });
});
