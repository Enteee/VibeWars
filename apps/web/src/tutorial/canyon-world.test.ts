import {
  MINIMAL_GW_INSPIRED_PVP_V1,
  pointInPolygon,
  polygonCentre,
  relicId,
  vec2,
  type MatchSimulation,
  type Vec2,
} from "@vibewars/game-core";
import { pointInShape, shapeVertices } from "@vibewars/game-maps/geometry";
import { describe, expect, it } from "vitest";

import { CANYON_ARRIVAL, TUTORIAL_CANYON } from "./canyon-map.js";
import {
  BRIDGE,
  STATUES,
  REACH_STEP,
  WASH,
  BAD_GROUND,
  CHAMBER,
  CLEARING,
  CRACKED_WALL,
  DODGE_MARK,
  GHOST_ID,
  LEDGE,
  LEVER,
  RAT_AGGRO,
  RAT_POCKET,
  badGroundTutor,
  bridgeAcrossStart,
  bridgeTutor,
  type CanyonStart,
  canyonWorld,
  clearingTutor,
  hallStart,
  highTutor,
  leverShown,
  leverStart,
  leverTutor,
  chamberRelic,
  pocketStart,
  reachableNear,
  ratPocket,
  ledgeFootStart,
  wallStart,
  statueDoorOpen,
  statuesStart,
  statueTutor,
  teleporterOn,
  throughTheTeleporter,
  tutorBlind,
  tutorInWater,
  wallTutor,
  washTutor,
  type LeverTutor,
} from "./canyon-world.js";
import { DODGE_REACH } from "./dodge-count.js";
import { BAND } from "./minion-band.js";
import { createRatWatch, type RatTally, type RatWatch } from "./rat-watch.js";
import { NEAR_THE_TUTOR } from "./stations.js";
import { PLAYER_PROFESSION, SELF_ID, TUTOR_ID, houseBuild } from "./tutorial-world.js";

const TICK = 1 / MINIMAL_GW_INSPIRED_PVP_V1.tickRateHz;
/** How near a spot a body counts as at it, in world units. */
const REACH = 40;

/** One step, its log fed to `watch` as the connection would deliver it. */
const stepWatched = (simulation: MatchSimulation, watch: RatWatch): void => {
  for (const entry of simulation.step(TICK).log) {
    watch.observe({
      casterSessionId: entry.sourceId ?? "",
      cause: entry.cause,
      skillId: entry.skillId ?? "",
      weaponId: entry.weaponId ?? "",
      attributeId: entry.attributeId ?? "",
      doubleStrike: entry.doubleStrike,
      events: entry.events,
    });
  }
};

describe("canyonWorld (#3247)", () => {
  const build = houseBuild(PLAYER_PROFESSION);

  it("holds the pair, the rats of station 8 and the hall's ghost (#4586), the player on the arrival and the tutor beside", () => {
    const world = canyonWorld("canyon-test", build, build);
    const self = world.simulation.get(SELF_ID);
    const tutor = world.simulation.get(TUTOR_ID);
    expect([...world.simulation.participants()].map(({ id }) => id).sort()).toEqual(
      [SELF_ID, TUTOR_ID, ...RAT_POCKET.rats.map(({ id }) => id), GHOST_ID].sort(),
    );
    expect(self?.position).toEqual(CANYON_ARRIVAL.position);
    expect(self?.layer).toBe(CANYON_ARRIVAL.layer);
    expect(tutor?.layer).toBe(CANYON_ARRIVAL.layer);
    expect(world.map.id).toBe(TUTORIAL_CANYON.id);
    expect(world.zones.filter(({ kind }) => kind === "rockfall").length).toBeGreaterThanOrEqual(3);
  });

  it("starts the pair at the foot of the high ground's ramp, with station 8's rats slain, for a seeded high ground or bridge (#3383, #4591)", () => {
    const world = canyonWorld("canyon-test", build, build, ledgeFootStart());
    const { simulation } = world;
    for (let elapsed = 0; elapsed < 1; elapsed += TICK) {
      simulation.step(TICK);
    }
    const ids = [...simulation.participants()].map(({ id }) => id);
    for (const { id } of RAT_POCKET.rats) {
      expect(ids).not.toContain(id);
    }
    for (const id of [SELF_ID, TUTOR_ID]) {
      expect(simulation.get(id)?.layer).toBe(LEDGE.lower);
    }
    expect(simulation.get(SELF_ID)?.position).toEqual(LEDGE.foot);
  });

  it("starts the pair on station 4's mark, the wall still whole, for a seeded station 5 (#3383)", () => {
    const { simulation } = canyonWorld("canyon-test", build, build, wallStart());
    expect(simulation.get(SELF_ID)?.position).toEqual(DODGE_MARK.position);
    for (const id of [SELF_ID, TUTOR_ID]) {
      expect(simulation.get(id)?.layer).toBe(DODGE_MARK.layer);
    }
    const wall = simulation.breakables.find(({ id }) => id === CRACKED_WALL.id);
    expect(wall?.health).toBe(CRACKED_WALL.maxHealth);
  });

  it("puts station 4's mark where the player walks to, on the trail past the boulder run", () => {
    const world = canyonWorld("canyon-test", build, build);
    const { simulation } = world;
    const landings = world.zones.filter(({ id }) => id.startsWith("boulder-run-"));
    expect(landings).toHaveLength(3);
    const east = Math.max(...landings.flatMap(({ polygon }) => polygon.map(({ x }) => x)));
    expect(DODGE_MARK.position.x).toBeGreaterThan(east);
    simulation.walkTo(SELF_ID, DODGE_MARK.position, DODGE_MARK.layer);
    for (let elapsed = 0; elapsed < 30; elapsed += TICK) {
      simulation.step(TICK);
    }
    const self = simulation.get(SELF_ID);
    expect(self?.layer).toBe(DODGE_MARK.layer);
    expect(
      Math.hypot(
        (self?.position.x ?? 0) - DODGE_MARK.position.x,
        (self?.position.y ?? 0) - DODGE_MARK.position.y,
      ),
    ).toBeLessThanOrEqual(REACH);
  });

  it("keeps the mark within the last landing's DODGE_REACH, so a dodge there counts", () => {
    const world = canyonWorld("canyon-test", build, build);
    const last = world.zones.find(({ id }) => id === "boulder-run-3");
    if (last === undefined) {
      throw new Error("no boulder-run-3");
    }
    const centre = polygonCentre(last.polygon);
    const fromCentre = Math.hypot(
      DODGE_MARK.position.x - centre.x,
      DODGE_MARK.position.y - centre.y,
    );
    // Anywhere the player counts as on the mark is in reach, and outside the ring.
    expect(fromCentre + REACH).toBeLessThan(DODGE_REACH);
    expect(last.polygon.some(({ x }) => x >= DODGE_MARK.position.x - REACH)).toBe(false);
  });
});

describe("wallTutor (#3302)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  const wallHealth = (world: ReturnType<typeof canyonWorld>): number | undefined =>
    world.simulation.breakables.find(({ id }) => id === CRACKED_WALL.id)?.health;

  it("waits by the wall until the player's first blow lands, then strikes it too", () => {
    const world = canyonWorld("canyon-test", build, build);
    const { simulation } = world;
    simulation.walkTo(SELF_ID, CRACKED_WALL.face, CRACKED_WALL.layer);
    const tutor = wallTutor(simulation);
    for (let elapsed = 0; elapsed < 40; elapsed += TICK) {
      simulation.step(TICK);
      tutor.step();
    }
    expect(wallHealth(world)).toBe(CRACKED_WALL.maxHealth);
    expect(simulation.get(TUTOR_ID)?.combatant.attack).toBeUndefined();

    expect(simulation.setTarget(SELF_ID, CRACKED_WALL.targetId)).toBe(true);
    expect(simulation.requestAttack(SELF_ID, CRACKED_WALL.targetId)?.ok).toBe(true);
    let struckAt: number | undefined;
    let elapsed = 0;
    for (; elapsed < 60 && (wallHealth(world) ?? 0) > 0; elapsed += TICK) {
      simulation.step(TICK);
      tutor.step();
      if (struckAt === undefined && (wallHealth(world) ?? 0) < CRACKED_WALL.maxHealth) {
        struckAt = elapsed;
        expect(simulation.get(TUTOR_ID)?.combatant.attack?.targetId).toBe(CRACKED_WALL.targetId);
      }
    }
    expect(wallHealth(world)).toBe(0);
  });
});

describe("clearingTutor (#3303)", () => {
  const build = houseBuild(PLAYER_PROFESSION);

  it("stays in the rockfall until half its health is gone, then bleeds east of it until healed", () => {
    const world = canyonWorld("canyon-test", build, build);
    const { simulation } = world;
    const rockfall = world.zones.find(({ id }) => id === CLEARING.zoneId);
    if (rockfall === undefined) {
      throw new Error(`no ${CLEARING.zoneId}`);
    }
    expect(pointInPolygon(CLEARING.centre, rockfall.polygon)).toBe(true);
    expect(pointInPolygon(CLEARING.east, rockfall.polygon)).toBe(false);
    // The wall down first, as station 5 leaves it.
    simulation.walkTo(SELF_ID, CRACKED_WALL.face, CRACKED_WALL.layer);
    simulation.walkTo(TUTOR_ID, CRACKED_WALL.besideFace, CRACKED_WALL.layer);
    let elapsed = 0;
    const wallHealth = (): number =>
      simulation.breakables.find(({ id }) => id === CRACKED_WALL.id)?.health ?? 0;
    for (; elapsed < 120 && wallHealth() > 0; elapsed += TICK) {
      simulation.step(TICK);
      simulation.requestAttack(SELF_ID, CRACKED_WALL.targetId);
      simulation.requestAttack(TUTOR_ID, CRACKED_WALL.targetId);
    }
    expect(wallHealth()).toBe(0);

    const tutor = clearingTutor(simulation);
    const body = () => {
      const found = simulation.get(TUTOR_ID);
      if (found === undefined) {
        throw new Error("no tutor");
      }
      return found;
    };
    const fraction = (): number => body().combatant.health / body().combatant.maxHealth;
    const bleeding = (): boolean =>
      body().combatant.statuses.active.some(({ id }) => id === "bleeding");
    const fromCentre = (): number =>
      Math.hypot(body().position.x - CLEARING.centre.x, body().position.y - CLEARING.centre.y);
    for (let walked = 0; walked < 40 && fromCentre() > REACH; walked += TICK) {
      simulation.step(TICK);
      tutor.step(false, false);
    }
    expect(fromCentre()).toBeLessThanOrEqual(REACH);
    expect(pointInPolygon(body().position, rockfall.polygon)).toBe(true);

    const before = body().combatant.health;
    let waited = 0;
    for (; waited < 3.5 && body().combatant.health >= before; waited += TICK) {
      simulation.step(TICK);
      tutor.step(false, false);
    }
    expect(body().combatant.health).toBeLessThan(before);
    expect(bleeding()).toBe(false);

    // Struck and bleeding, it stays in the ring until half its health is gone.
    let hurt = 0;
    for (; hurt < 20 && fraction() > 0.5; hurt += TICK) {
      simulation.step(TICK);
      tutor.step(true, false);
      expect(bleeding() || fraction() <= 0.4).toBe(true);
    }
    expect(fraction()).toBeLessThanOrEqual(0.5);
    // Then out, and low, for as long as nobody heals it.
    for (let after = 0; after < 40; after += TICK) {
      simulation.step(TICK);
      tutor.step(true, false);
      if (after > 4) {
        expect(pointInPolygon(body().position, rockfall.polygon)).toBe(false);
        expect(fraction()).toBeGreaterThan(0.3);
        expect(fraction()).toBeLessThanOrEqual(0.5);
      }
    }
    expect(
      Math.hypot(body().position.x - CLEARING.east.x, body().position.y - CLEARING.east.y),
    ).toBeLessThanOrEqual(REACH);
    // Healed, it bleeds no more, and natural regeneration takes it back up.
    const healed = body().combatant.health;
    for (let after = 0; after < 15; after += TICK) {
      simulation.step(TICK);
      tutor.step(true, true);
    }
    expect(bleeding()).toBe(false);
    expect(body().combatant.health).toBeGreaterThan(healed);
  });
});

describe("badGroundTutor (#3310)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  /** The canyon with its cracked wall down, as station 5 leaves it, the pair at its face. */
  const pastTheWall = (): ReturnType<typeof canyonWorld> => {
    const world = canyonWorld("canyon-test", build, build);
    const { simulation } = world;
    simulation.walkTo(SELF_ID, CRACKED_WALL.face, CRACKED_WALL.layer);
    simulation.walkTo(TUTOR_ID, CRACKED_WALL.besideFace, CRACKED_WALL.layer);
    const wallHealth = (): number =>
      simulation.breakables.find(({ id }) => id === CRACKED_WALL.id)?.health ?? 0;
    for (let elapsed = 0; elapsed < 120 && wallHealth() > 0; elapsed += TICK) {
      simulation.step(TICK);
      simulation.requestAttack(SELF_ID, CRACKED_WALL.targetId);
      simulation.requestAttack(TUTOR_ID, CRACKED_WALL.targetId);
    }
    expect(wallHealth()).toBe(0);
    return world;
  };
  const badGround = (world: ReturnType<typeof canyonWorld>) =>
    world.zones.filter(({ id }) => id.startsWith("bad-ground-"));

  it("puts the way back in past the mire, in no zone, the straight way to it through the mud", () => {
    const world = canyonWorld("canyon-test", build, build);
    const zones = badGround(world);
    expect(zones.map(({ kind }) => kind).sort()).toEqual(["mire", "molten"]);
    const mire = zones.find(({ kind }) => kind === "mire");
    if (mire === undefined) {
      throw new Error("no mire");
    }
    for (const zone of world.zones) {
      expect(pointInPolygon(BAD_GROUND.beyond, zone.polygon)).toBe(false);
      expect(pointInPolygon(BAD_GROUND.start, zone.polygon)).toBe(false);
    }
    const { start, beyond } = BAD_GROUND;
    const through = Array.from({ length: 21 }, (_, k) => ({
      x: start.x + ((beyond.x - start.x) * k) / 20,
      y: start.y + ((beyond.y - start.y) * k) / 20,
    })).some((point) => pointInPolygon(point, mire.polygon));
    expect(through).toBe(true);
  });

  it("ends station 7 in the trail's full width past the bad ground, clear of every zone (#4587)", () => {
    const world = canyonWorld("canyon-test", build, build);
    const { past, beyond, start, tutorRoute } = BAD_GROUND;
    if (past.kind !== "rect") {
      throw new Error("station 7's area is a rect");
    }
    expect(pointInShape(beyond, past)).toBe(true);
    expect(pointInShape(start, past)).toBe(false);
    expect(pointInShape(tutorRoute[tutorRoute.length - 1] ?? start, past)).toBe(true);
    // Wall to wall: a step past either side is off the map.
    const bounds = TUTORIAL_CANYON.bounds;
    if (bounds.kind !== "outline") {
      throw new Error("the canyon has an outline");
    }
    const outline = { kind: "polygon", points: bounds.outline } as const;
    expect(pointInShape(vec2(past.x + 1, beyond.y), outline)).toBe(true);
    expect(pointInShape(vec2(past.x - 1, beyond.y), outline)).toBe(false);
    expect(pointInShape(vec2(past.x + past.width - 1, beyond.y), outline)).toBe(true);
    expect(pointInShape(vec2(past.x + past.width + 1, beyond.y), outline)).toBe(false);
    const corners = [
      vec2(past.x, past.y),
      vec2(past.x + past.width, past.y),
      vec2(past.x, past.y + past.height),
      vec2(past.x + past.width, past.y + past.height),
    ];
    for (const zone of world.zones) {
      for (const corner of corners) {
        expect(pointInPolygon(corner, zone.polygon), zone.id).toBe(false);
      }
      expect(
        zone.polygon.filter((point) => pointInShape(point, past)),
        zone.id,
      ).toEqual([]);
    }
  });

  it("walks the tutor round the bad ground, never into it, to wait past it", () => {
    const world = pastTheWall();
    const { simulation } = world;
    const zones = badGround(world);
    const tutor = badGroundTutor(simulation);
    const body = () => {
      const found = simulation.get(TUTOR_ID);
      if (found === undefined) {
        throw new Error("no tutor");
      }
      return found;
    };
    const waiting = BAD_GROUND.tutorRoute[BAD_GROUND.tutorRoute.length - 1] ?? BAD_GROUND.beyond;
    const away = (): number =>
      Math.hypot(body().position.x - waiting.x, body().position.y - waiting.y);
    for (let elapsed = 0; elapsed < 60; elapsed += TICK) {
      simulation.step(TICK);
      tutor.step();
      expect(zones.filter((zone) => pointInPolygon(body().position, zone.polygon))).toEqual([]);
    }
    expect(away()).toBeLessThanOrEqual(REACH);
  });

  it("lets the player walk the molten strip's length and live", () => {
    const world = pastTheWall();
    const { simulation } = world;
    const molten = world.zones.find(({ id }) => id === "bad-ground-molten");
    if (molten === undefined) {
      throw new Error("no molten strip");
    }
    const ys = molten.polygon.map(({ y }) => y);
    const x = polygonCentre(molten.polygon).x;
    const self = () => {
      const found = simulation.get(SELF_ID);
      if (found === undefined) {
        throw new Error("no player");
      }
      return found;
    };
    // Up to its south end, then along all of it, crippled, at full health.
    simulation.walkTo(SELF_ID, { x, y: Math.max(...ys) + 60 }, molten.layer);
    for (let elapsed = 0; elapsed < 60 && self().position.y < Math.max(...ys); elapsed += TICK) {
      simulation.step(TICK);
    }
    self().combatant.health = self().combatant.maxHealth;
    simulation.walkTo(SELF_ID, { x, y: Math.min(...ys) - 60 }, molten.layer);
    let lowest = self().combatant.health;
    for (let elapsed = 0; elapsed < 30; elapsed += TICK) {
      simulation.step(TICK);
      lowest = Math.min(lowest, self().combatant.health);
    }
    expect(lowest).toBeLessThan(self().combatant.maxHealth);
    expect(lowest).toBeGreaterThan(0);
  });
});

describe("ratPocket (#3316)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  const ids = RAT_POCKET.rats.map(({ id }) => id);
  it("places three rats at the pocket, on team 1, the big one at 240", () => {
    const { simulation } = canyonWorld("rats-test", build, build);
    for (const id of ids) {
      const rat = simulation.get(id);
      expect(rat?.combatant.team).toBe(1);
      expect(rat?.layer).toBe(RAT_POCKET.layer);
      expect(rat?.creature?.look).toBe("rat");
      const { x, y } = rat?.position ?? vec2(0, 0);
      expect(Math.hypot(x - RAT_POCKET.pocket.x, y - RAT_POCKET.pocket.y)).toBeLessThan(400);
      expect(simulation.standable(vec2(x, y), RAT_POCKET.layer)).toBe(true);
    }
    expect(simulation.get(ids[1] ?? "")?.combatant.maxHealth).toBe(240);
    expect(simulation.get(ids[0] ?? "")?.combatant.maxHealth).toBe(120);
    expect(simulation.get(ids[0] ?? "")?.combatant.team).not.toBe(
      simulation.get(SELF_ID)?.combatant.team,
    );
  });

  it("has the tutor wait out of every rat's aggro, where it can stand", () => {
    const world = canyonWorld("rats-test", build, build, pocketStart());
    const spot = RAT_POCKET.tutorSpot;
    expect(world.simulation.standable(spot, RAT_POCKET.layer)).toBe(true);
    for (const post of [...RAT_POCKET.rats.map((rat) => rat.post), RAT_POCKET.extra]) {
      expect(Math.hypot(spot.x - post.x, spot.y - post.y)).toBeGreaterThanOrEqual(RAT_AGGRO + 50);
    }
    // Gone on ahead, it stands there unbitten however long the player takes.
    world.simulation.walkTo(TUTOR_ID, spot, RAT_POCKET.layer);
    for (let t = 0; t < 60; t += TICK) {
      world.simulation.step(TICK);
    }
    const tutor = world.simulation.get(TUTOR_ID);
    expect(
      Math.hypot((tutor?.position.x ?? 0) - spot.x, (tutor?.position.y ?? 0) - spot.y),
    ).toBeLessThan(4);
    expect(tutor?.combatant.health).toBe(tutor?.combatant.maxHealth);
  });

  it("runs the runner off when the player hits it, the tutor joining only once it is hit", () => {
    const { simulation } = canyonWorld("rats-test", build, build, pocketStart());
    const [runnerId = ""] = ids;
    const watch = createRatWatch(SELF_ID, ids, build.skillBar);
    const pocket = ratPocket(simulation, watch, undefined);
    const runner = (): Vec2 => simulation.get(runnerId)?.position ?? vec2(0, 0);
    const post = runner();
    // The player walks in to its first blow.
    simulation.requestAttack(SELF_ID, runnerId);
    const hit = (): boolean => watch.tally().hitByPlayer.has(runnerId);
    for (let walked = 0; walked < 30 && !hit(); walked += TICK) {
      stepWatched(simulation, watch);
      if (!hit()) {
        pocket.step(watch.tally());
        // The tutor waits for the player's first blow.
        expect(simulation.get(TUTOR_ID)?.combatant.attack).toBeUndefined();
      }
    }
    expect(watch.tally().hitByPlayer.has(runnerId)).toBe(true);
    pocket.step(watch.tally());
    expect(pocket.fled()).toBe(true);
    expect(simulation.get(SELF_ID)?.combatant.attack?.targetId).toBe(runnerId);
    expect(simulation.get(TUTOR_ID)?.combatant.attack?.targetId).toBe(runnerId);
    for (let ran = 0; ran < 2; ran += TICK) {
      stepWatched(simulation, watch);
      pocket.step(watch.tally());
    }
    // West, away from where it stood, though the player is beside it.
    expect(runner().x).toBeLessThan(post.x - 150);
    expect(pocket.alive()).toBe(3);
    expect(watch.tally().skillsOnRats.size).toBe(0);
  });

  it("brings one more rat once all are dead with too few skills, and no more after two", () => {
    const { simulation } = canyonWorld("rats-test", build, build, pocketStart());
    const watch = createRatWatch(SELF_ID, ids, build.skillBar);
    const pocket = ratPocket(simulation, watch, undefined);
    const none: RatTally = {
      hitByPlayer: new Set(),
      skillsOnRats: new Set(),
      knockedDown: new Set(),
    };
    for (const id of ids) {
      simulation.remove(id);
    }
    expect(pocket.alive()).toBe(0);
    pocket.step(none);
    expect(pocket.extra()).toBe(true);
    expect(pocket.alive()).toBe(1);
    const extra = simulation.get("tutorial-rat-4");
    expect(extra?.position).toEqual(RAT_POCKET.extra);
    expect(extra?.combatant.team).toBe(1);
    simulation.remove("tutorial-rat-4");
    pocket.step({ ...none, skillsOnRats: new Set(["warrior.hammer-bash", "warrior.sprint"]) });
    expect(pocket.alive()).toBe(0);
    expect(simulation.get("tutorial-rat-5")).toBeUndefined();
  });
});

describe("highTutor (#4591)", () => {
  const build = houseBuild(PLAYER_PROFESSION);

  it("shoots the drawbridge's target from the deck's west end, in line with it, not the wide deck's middle", () => {
    const target = TUTORIAL_CANYON.breakables?.find(({ id }) => id === BRIDGE.targetBreakable);
    expect(target?.wall.kind).toBe("rect");
    const centre = target?.wall.kind === "rect" ? target.wall.y + target.wall.height / 2 : NaN;
    expect(pointInShape(BRIDGE.shootFrom, LEDGE.footprint)).toBe(true);
    expect(BRIDGE.shootFrom.y).toBe(centre);
  });

  it("walks the tutor in by the low entry, under the deck's middle, off the ramp; the player comes down to it", () => {
    const { simulation } = canyonWorld("high-test", build, build, ledgeFootStart());
    // Only the pair: no rat bites on the way.
    for (const { id } of RAT_POCKET.rats) {
      simulation.remove(id);
    }
    const { footprint, ramp, upper, lower, under } = LEDGE;
    const body = (id: string) => {
      const found = simulation.get(id);
      if (found === undefined) {
        throw new Error(`no ${id}`);
      }
      return found;
    };
    const run = (seconds: number): void => {
      for (let elapsed = 0; elapsed < seconds; elapsed += TICK) {
        simulation.step(TICK);
        // On the ground all the way: never up the ramp.
        expect(body(TUTOR_ID).layer).toBe(lower);
      }
    };
    highTutor(simulation);
    // The player up the ramp onto the deck, over the tutor's spot.
    simulation.walkTo(SELF_ID, under, upper);
    run(40);
    expect(body(SELF_ID).layer).toBe(upper);
    const tutorAt = body(TUTOR_ID).position;
    expect(Math.hypot(tutorAt.x - under.x, tutorAt.y - under.y)).toBeLessThanOrEqual(4);
    expect(pointInShape(tutorAt, footprint)).toBe(true);
    expect(pointInShape(tutorAt, ramp)).toBe(false);
    // Well in from the deck's east end, where the low entry is.
    const east = Math.max(...shapeVertices(footprint).map(({ x }) => x));
    expect(east - tutorAt.x).toBeGreaterThan(200);
    // An Alt walk: the same point, the ground under it, beside the tutor.
    simulation.walkTo(SELF_ID, vec2(under.x + 40, under.y), lower);
    run(40);
    expect(body(SELF_ID).layer).toBe(lower);
    const selfAt = body(SELF_ID).position;
    expect(Math.hypot(selfAt.x - tutorAt.x, selfAt.y - tutorAt.y)).toBeLessThanOrEqual(
      NEAR_THE_TUTOR,
    );
  });
});

describe("the wash (#4584)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  const run = (simulation: MatchSimulation, seconds: number, each: () => void): void => {
    for (let t = 0; t < seconds; t += TICK) {
      each();
      simulation.step(TICK);
    }
  };

  it("blinds the tutor as the drawbridge lands, and not before", () => {
    const { simulation } = canyonWorld("wash-test", build, build, bridgeAcrossStart());
    const atBridge = bridgeTutor(simulation);
    atBridge.step();
    expect(tutorBlind(simulation)).toBe(false);
    // From across, the player walks to the target and strikes it down.
    simulation.requestAttack(SELF_ID, BRIDGE.targetId);
    run(simulation, 20, () => {
      atBridge.step();
    });
    expect(simulation.gates[BRIDGE.gate]?.open).toBe(true);
    expect(tutorBlind(simulation)).toBe(true);
  });

  it("walks the blind tutor to the newest ping, and cures it in the pool, not elsewhere", () => {
    const { simulation } = canyonWorld("wash-test", build, build, bridgeAcrossStart());
    const splashes: { at: Vec2; layer: number }[] = [];
    const washing = washTutor(simulation, (at, layer) => {
      splashes.push({ at, layer });
    });
    expect(tutorBlind(simulation)).toBe(true);
    // Targeted, so its Blind shows in the target frame's effects row.
    expect(simulation.get(SELF_ID)?.targetId).toBe(TUTOR_ID);
    const tutorAt = (): Vec2 => simulation.get(TUTOR_ID)?.position ?? vec2(0, 0);
    const start = tutorAt();
    // Unpinged, it goes nowhere.
    run(simulation, 2, () => {
      washing.step(undefined);
    });
    expect(Math.hypot(tutorAt().x - start.x, tutorAt().y - start.y)).toBeLessThan(5);
    // Pinged away from the water, then to it: the newest wins.
    const astray = vec2(start.x - 40, start.y + 60);
    run(simulation, 0.5, () => {
      washing.step(astray);
    });
    run(simulation, 6, () => {
      washing.step(astray);
    });
    expect(Math.hypot(tutorAt().x - astray.x, tutorAt().y - astray.y)).toBeLessThan(20);
    expect(tutorInWater(simulation)).toBe(false);
    expect(tutorBlind(simulation)).toBe(true);
    expect(splashes).toEqual([]);
    run(simulation, 15, () => {
      washing.step(WASH.middle);
    });
    expect(tutorInWater(simulation)).toBe(true);
    expect(tutorBlind(simulation)).toBe(false);
    // Washed well in, by the middle, not at the pool's edge.
    expect(Math.hypot(tutorAt().x - WASH.middle.x, tutorAt().y - WASH.middle.y)).toBeLessThan(40);
    // One splash, the cure's, where it washed.
    expect(splashes).toHaveLength(1);
    expect(splashes[0]?.layer).toBe(WASH.layer);
    expect(pointInShape(splashes[0]?.at ?? vec2(0, 0), WASH.pool)).toBe(true);
  });

  it("walks the blind tutor as near as it can stand to a ping off its ground, the wall or the gorge", () => {
    const north = TUTORIAL_CANYON.bounds;
    const gorge = TUTORIAL_CANYON.pits.find(({ id }) => id === "lower-gorge")?.footprint;
    // Past the canyon's north wall, off the map; and in the gorge south of the pool.
    const wall = vec2(WASH.middle.x, WASH.middle.y - 280);
    const chasm = vec2(WASH.middle.x, 2950);
    expect(north.kind === "outline" && pointInPolygon(wall, north.outline)).toBe(false);
    expect(gorge !== undefined && pointInShape(chasm, gorge)).toBe(true);
    for (const ping of [wall, chasm]) {
      const { simulation } = canyonWorld("wash-test", build, build, bridgeAcrossStart());
      const washing = washTutor(simulation, () => undefined);
      const from = (): number => {
        const at = simulation.get(TUTOR_ID)?.position ?? vec2(0, 0);
        return Math.hypot(at.x - ping.x, at.y - ping.y);
      };
      const start = from();
      run(simulation, 8, () => {
        washing.step(ping);
      });
      expect(from()).toBeLessThan(start - 40);
      expect(simulation.get(TUTOR_ID)?.layer).toBe(WASH.layer);
    }
  });

  it("finds the point a ping stands the tutor at with one flood, as one search per point did (#4606)", () => {
    const { simulation } = canyonWorld("wash-test", build, build, bridgeAcrossStart());
    // The scan as it was: one search for each point tried.
    const oracle = (ping: Vec2): Vec2 => {
      const from = simulation.get(TUTOR_ID)?.position ?? ping;
      const steps = Math.ceil(Math.hypot(from.x - ping.x, from.y - ping.y) / REACH_STEP);
      for (let step = 0; step < steps; step += 1) {
        const toward = step / steps;
        const point = vec2(
          ping.x + (from.x - ping.x) * toward,
          ping.y + (from.y - ping.y) * toward,
        );
        if (simulation.canWalkTo(TUTOR_ID, point, WASH.layer)) {
          return simulation.standableNear(point, WASH.layer);
        }
      }
      return from;
    };
    const pings = [
      // In the pool, and beyond it.
      WASH.middle,
      vec2(WASH.middle.x - 300, WASH.middle.y),
      // Past the north wall, off the map; in the gorge.
      vec2(WASH.middle.x, WASH.middle.y - 280),
      vec2(WASH.middle.x, 2950),
      // A spread round the wash, near and far.
      ...[-600, -200, 200, 600].flatMap((dx) =>
        [-400, 0, 400].map((dy) => vec2(WASH.middle.x + dx, WASH.middle.y + dy)),
      ),
    ];
    for (const ping of pings) {
      expect(reachableNear(simulation, ping)).toEqual(oracle(ping));
    }
  });

  it("lies on the trail past the drawbridge, on its ground", () => {
    expect(WASH.layer).toBe(BRIDGE.lower);
    expect(WASH.middle.x).toBeLessThan(BRIDGE.across.x);
    expect(pointInShape(WASH.middle, WASH.pool)).toBe(true);
  });
});

describe("the statue door (#4585)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  const [shield, spear] = STATUES.statues;
  if (shield === undefined || spear === undefined) throw new Error("no statues");
  const run = (simulation: MatchSimulation, seconds: number, each: () => void): void => {
    for (let t = 0; t < seconds; t += TICK) {
      each();
      simulation.step(TICK);
    }
  };
  const tutorOn = (simulation: MatchSimulation): string | undefined =>
    simulation.get(TUTOR_ID)?.combatant.attack?.targetId;

  it("has the tutor wait while nothing is called, then strike the called statue, which alone opens nothing", () => {
    const { simulation } = canyonWorld("statues-test", build, build, statuesStart());
    const atDoor = statueTutor(simulation);
    run(simulation, 3, () => {
      atDoor.step(undefined);
    });
    expect(tutorOn(simulation)).toBeUndefined();
    // A call on the player's own tutor is no statue's: it strikes nothing.
    run(simulation, 1, () => {
      atDoor.step(TUTOR_ID);
    });
    expect(tutorOn(simulation)).toBeUndefined();
    run(simulation, 10, () => {
      atDoor.step(shield);
    });
    expect(tutorOn(simulation)).toBe(shield);
    expect(statueDoorOpen(simulation)).toBe(false);
    // The call moved: so does the tutor.
    run(simulation, 1, () => {
      atDoor.step(spear);
    });
    expect(tutorOn(simulation)).toBe(spear);
    expect(statueDoorOpen(simulation)).toBe(false);
  });

  it("opens the door once the player strikes the other statue, and the tutor stops", () => {
    const { simulation } = canyonWorld("statues-test", build, build, statuesStart());
    const atDoor = statueTutor(simulation);
    simulation.requestAttack(SELF_ID, spear);
    run(simulation, 15, () => {
      atDoor.step(shield);
    });
    expect(statueDoorOpen(simulation)).toBe(true);
    expect(tutorOn(simulation)).toBeUndefined();
  });

  it("is a door in a cross-wall west of the wash, its statues east of it", () => {
    expect(STATUES.layer).toBe(WASH.layer);
    expect(STATUES.front.x).toBeLessThan(WASH.middle.x);
    expect(STATUES.statues).toHaveLength(2);
  });
});

describe("the holy hall's relic (#4553, #4586, #4631)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  const at = (position: Vec2): CanyonStart => ({ position, layer: CHAMBER.layer, ratsSlain: true });
  /** Steps `simulation` until `done`, or `seconds` at most. */
  const runUntil = (simulation: MatchSimulation, seconds: number, done: () => boolean): void => {
    for (let elapsed = 0; elapsed < seconds && !done(); elapsed += TICK) {
      simulation.step(TICK);
    }
  };

  it("is a match's relic: walked over it stays, and Space takes it up", () => {
    const { simulation } = canyonWorld("chamber-test", build, build, at(CHAMBER.relic));
    runUntil(simulation, 1, () => false);
    expect(chamberRelic(simulation)?.kind).toBe("spawn");
    simulation.requestAttack(SELF_ID, relicId(0));
    runUntil(simulation, 2, () => chamberRelic(simulation)?.kind === "carried");
    expect(chamberRelic(simulation)).toEqual({ kind: "carried", carrierId: SELF_ID });
    expect(simulation.carriesBundle(SELF_ID)).toBe(true);
  });

  it("is dropped where the player stands, and lies there until taken again", () => {
    const { simulation } = canyonWorld("chamber-test", build, build, at(CHAMBER.relic));
    simulation.requestAttack(SELF_ID, relicId(0));
    runUntil(simulation, 2, () => chamberRelic(simulation)?.kind === "carried");
    simulation.walkTo(SELF_ID, vec2(CHAMBER.relic.x - 200, CHAMBER.relic.y), CHAMBER.layer);
    runUntil(simulation, 0.5, () => false);
    simulation.dropBundle(SELF_ID);
    const dropped = chamberRelic(simulation);
    expect(dropped?.kind).toBe("ground");
    runUntil(simulation, 2, () => false);
    expect(chamberRelic(simulation)).toEqual(dropped);
    simulation.requestAttack(SELF_ID, relicId(0));
    runUntil(simulation, 3, () => chamberRelic(simulation)?.kind === "carried");
    expect(chamberRelic(simulation)?.kind).toBe("carried");
  });

  it("rests on the shrine for good once carried onto it", () => {
    const { simulation } = canyonWorld("chamber-test", build, build, at(CHAMBER.relic));
    simulation.requestAttack(SELF_ID, relicId(0));
    runUntil(simulation, 2, () => chamberRelic(simulation)?.kind === "carried");
    simulation.walkTo(SELF_ID, CHAMBER.shrineAt, CHAMBER.layer);
    runUntil(simulation, 30, () => chamberRelic(simulation)?.kind === "altar");
    expect(chamberRelic(simulation)).toEqual({ kind: "altar" });
    expect(simulation.carriesBundle(SELF_ID)).toBe(false);
    expect(simulation.requestAttack(SELF_ID, relicId(0))).toMatchObject({ ok: false });
  });

  it("is never taken by the tutor standing on it", () => {
    // The tutor starts 80 north of the player: on the relic, the player well off it.
    const start = at(vec2(CHAMBER.relic.x, CHAMBER.relic.y + 80));
    const { simulation } = canyonWorld("chamber-test", build, build, start);
    const tutor = simulation.get(TUTOR_ID)?.position;
    expect(
      Math.hypot((tutor?.x ?? 0) - CHAMBER.relic.x, (tutor?.y ?? 0) - CHAMBER.relic.y),
    ).toBeLessThan(10);
    runUntil(simulation, 1, () => false);
    expect(chamberRelic(simulation)?.kind).toBe("spawn");
  });

  it("lies inside the hall by the ghost, the shrine 1000 u and more away at its far end", () => {
    // A seeded start there stands the pair just in from the statue door.
    for (const point of [CHAMBER.relic, CHAMBER.shrineAt, CHAMBER.ghost, hallStart().position]) {
      expect(pointInShape(point, CHAMBER.floor)).toBe(true);
    }
    expect(pointInShape(CHAMBER.shrineAt, CHAMBER.shrine)).toBe(true);
    expect(
      Math.hypot(CHAMBER.relic.x - CHAMBER.ghost.x, CHAMBER.relic.y - CHAMBER.ghost.y),
    ).toBeLessThan(100);
    expect(CHAMBER.relic.x - CHAMBER.shrineAt.x).toBeGreaterThan(1000);
  });
});

describe("the holy hall's ghost, lever and teleporter (#4586)", () => {
  const build = houseBuild(PLAYER_PROFESSION);
  /** Steps `simulation` and the lever's tutor for `seconds`. */
  const run = (simulation: MatchSimulation, tutor: LeverTutor, seconds: number): void => {
    for (let elapsed = 0; elapsed < seconds; elapsed += TICK) {
      simulation.step(TICK);
      tutor.step();
    }
  };
  /** Steps until `done`, or for at most `seconds`. */
  const runUntil = (
    simulation: MatchSimulation,
    tutor: LeverTutor,
    done: () => boolean,
    seconds: number,
  ): void => {
    for (let elapsed = 0; elapsed < seconds && !done(); elapsed += TICK) {
      simulation.step(TICK);
      tutor.step();
    }
  };
  const band = (simulation: MatchSimulation) =>
    [...simulation.participants()].filter(({ creature }) => creature?.leaderId === TUTOR_ID);
  const off = (at: Vec2 | undefined, to: Vec2): number =>
    at === undefined ? Number.POSITIVE_INFINITY : Math.hypot(at.x - to.x, at.y - to.y);

  it("is a ghostly hero in the match, on the player's team, at its mark by the relic", () => {
    const { simulation } = canyonWorld("hall-test", build, build, leverStart());
    const ghost = simulation.get(GHOST_ID);
    expect(ghost?.creature?.kind).toBe("ghostly-hero");
    expect(ghost?.creature?.look).toBe("ghostly-hero");
    expect(ghost?.combatant.team).toBe(simulation.get(SELF_ID)?.combatant.team);
    expect(ghost?.position).toEqual(CHAMBER.ghost);
    expect(ghost?.layer).toBe(CHAMBER.layer);
    // Its own team's: the player's attack on it does it no harm, and it stays where it is.
    simulation.requestAttack(SELF_ID, GHOST_ID);
    run(simulation, { step: () => undefined }, 3);
    expect(simulation.get(GHOST_ID)?.combatant.health).toBe(ghost?.combatant.maxHealth);
    expect(off(simulation.get(GHOST_ID)?.position, CHAMBER.ghost)).toBeLessThan(10);
  });

  it("takes standing on the teleporter's exit, on the way to the bridge, for no passage", () => {
    const start = { position: LEVER.exit, layer: LEVER.exitLayer, ratsSlain: false };
    const { simulation } = canyonWorld("exit-test", build, build, start);
    run(simulation, { step: () => undefined }, 1);
    expect(off(simulation.get(SELF_ID)?.position, LEVER.exit)).toBeLessThan(10);
    expect(throughTheTeleporter(simulation)).toBe(false);
  });

  it("hides the lever, and keeps the teleporter off, until the ghost has run to it", () => {
    const { simulation } = canyonWorld("hall-test", build, build, leverStart());
    run(simulation, { step: () => undefined }, 2);
    expect(leverShown(simulation)).toBe(false);
    expect(teleporterOn(simulation)).toBe(false);
    // Hidden, it cannot be pulled; a walk into the dormant teleporter takes nobody.
    expect(simulation.requestAttack(SELF_ID, LEVER.leverTargetId)?.ok).not.toBe(true);
    simulation.walkTo(SELF_ID, LEVER.portal, LEVER.layer);
    run(simulation, { step: () => undefined }, 8);
    expect(throughTheTeleporter(simulation)).toBe(false);
    expect(off(simulation.get(GHOST_ID)?.position, CHAMBER.ghost)).toBeLessThan(10);
    // Once blessed, the ghost runs to the lever, which then shows.
    const tutor = leverTutor(simulation);
    run(simulation, tutor, 1);
    expect(leverShown(simulation)).toBe(false);
    runUntil(simulation, tutor, () => leverShown(simulation), 20);
    expect(leverShown(simulation)).toBe(true);
    expect(off(simulation.get(GHOST_ID)?.position, LEVER.ghostPost)).toBeLessThan(50);
    expect(teleporterOn(simulation)).toBe(false);
    expect(band(simulation)).toEqual([]);
  });

  it("turns the teleporter on at the lever, raising exactly the band of 8 on the player's team, once", () => {
    const { simulation } = canyonWorld("hall-test", build, build, leverStart());
    const tutor = leverTutor(simulation);
    runUntil(simulation, tutor, () => leverShown(simulation), 20);
    expect(simulation.requestAttack(SELF_ID, LEVER.leverTargetId)?.ok).toBe(true);
    runUntil(simulation, tutor, () => teleporterOn(simulation), 10);
    expect(teleporterOn(simulation)).toBe(true);
    run(simulation, tutor, TICK);
    const risen = band(simulation);
    expect(risen.map(({ creature }) => creature?.look)).toEqual(BAND);
    for (const { combatant, creature } of risen) {
      expect(combatant.team).toBe(0);
      expect(creature?.ownerId).toBeUndefined();
    }
    // Pulled again, it goes off; the tutor pulls it back on, and no more rise.
    simulation.walkTo(TUTOR_ID, LEVER.lever, LEVER.layer);
    run(simulation, tutor, 2);
    expect(simulation.requestAttack(SELF_ID, LEVER.leverTargetId)?.ok).toBe(true);
    runUntil(simulation, tutor, () => !teleporterOn(simulation), 5);
    runUntil(simulation, tutor, () => teleporterOn(simulation), 15);
    expect(teleporterOn(simulation)).toBe(true);
    expect(band(simulation)).toHaveLength(BAND.length);
  });

  it("takes the player through the teleporter, and the tutor walks in with its band behind", () => {
    const { simulation } = canyonWorld("hall-test", build, build, leverStart());
    const tutor = leverTutor(simulation);
    runUntil(simulation, tutor, () => leverShown(simulation), 20);
    simulation.requestAttack(SELF_ID, LEVER.leverTargetId);
    runUntil(simulation, tutor, () => teleporterOn(simulation), 10);
    // The player steps in first: through, whatever the tutor is doing.
    simulation.walkTo(SELF_ID, LEVER.portal, LEVER.layer);
    runUntil(simulation, tutor, () => throughTheTeleporter(simulation), 15);
    expect(throughTheTeleporter(simulation)).toBe(true);
    expect(simulation.get(SELF_ID)?.layer).toBe(LEVER.exitLayer);
    runUntil(
      simulation,
      tutor,
      () => off(simulation.get(TUTOR_ID)?.position, LEVER.exit) < 100,
      20,
    );
    expect(off(simulation.get(TUTOR_ID)?.position, LEVER.exit)).toBeLessThan(100);
    expect(band(simulation)).toHaveLength(BAND.length);
  });

  it("lies in the hall: its lever by the north wall near the shrine, its teleporter at the far end", () => {
    expect(pointInShape(LEVER.lever, CHAMBER.floor)).toBe(true);
    expect(pointInShape(LEVER.ghostPost, CHAMBER.floor)).toBe(true);
    expect(pointInShape(LEVER.portal, CHAMBER.floor)).toBe(true);
    expect(pointInShape(leverStart().position, CHAMBER.floor)).toBe(true);
    expect(LEVER.lever.x).toBeLessThan(CHAMBER.shrineAt.x);
    expect(LEVER.portal.x).toBeLessThan(CHAMBER.shrineAt.x);
    expect(LEVER.fallen.length).toBeGreaterThanOrEqual(BAND.length);
    expect(pointInShape(LEVER.exit, CHAMBER.floor)).toBe(false);
  });
});
