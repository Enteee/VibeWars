import {
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
  NO_RANKS,
  breakableTargetId,
  critterSpec,
  getSkill,
  ghostSpec,
  polygonCentre,
  stayBehaviour,
  switchTargetId,
  vec2,
  type MatchZone,
  type ParticipantSpec,
  type PlayerBuild,
  type Vec2,
} from "@vibewars/game-core";
import { allWallSegments, pointInShape, shapeVertices } from "@vibewars/game-maps/geometry";
import {
  matchBreakables,
  matchGates,
  matchLayers,
  matchLifts,
  matchSwitchedDecks,
  matchSwitches,
  matchTeleports,
  matchZones,
} from "@vibewars/game-maps/layers";
import type { MapData, Shape } from "@vibewars/game-maps/schema";
import type { MapDescriptor } from "@vibewars/game-protocol";

import { toMapDescriptor } from "../training/scenario-setup.js";
import { SPLASH_RULES } from "../ui/splash-fight.js";

import {
  CANYON_ARRIVAL,
  CANYON_SITES,
  HALL_GHOST,
  HALL_RELIC,
  HALL_SHRINE,
  TUTORIAL_CANYON,
  type CanyonPoint,
} from "./canyon-map.js";
import { minionBand } from "./minion-band.js";
import type { RatTally, RatWatch } from "./rat-watch.js";
import { SKILLS_ON_RATS, shapeCentre, type RelicPlace } from "./stations.js";
import { SELF_ID, TUTOR_ID, body } from "./tutorial-world.js";

/** Where the tutor stands as the pair arrives: beside the player, to the north. */
const TUTOR_BESIDE = vec2(0, -80);
/** Station 4's mark (#3247): this far east of the boulder run's last landing, inside its `DODGE_REACH`. */
const MARK_PAST = 100;
/** Where the tutor waits for the player there, from the mark. */
const TUTOR_AT_MARK = vec2(0, -90);
/** The boulder run's last landing, the one the mark is past. */
const LAST_LANDING = "boulder-run-3";

/** Station 4's mark (#3247): east of the boulder run's last landing, on the trail. */
export const DODGE_MARK: CanyonPoint = ((): CanyonPoint => {
  const map = TUTORIAL_CANYON;
  const landing = map.zones?.find((zone) => zone.id === LAST_LANDING);
  if (landing?.area.kind !== "polygon") {
    throw new Error(`${map.id}: no ${LAST_LANDING} to put station 4's mark past`);
  }
  const xs = landing.area.points.map(({ x }) => x);
  const ys = landing.area.points.map(({ y }) => y);
  return {
    position: vec2(Math.max(...xs) + MARK_PAST, (Math.min(...ys) + Math.max(...ys)) / 2),
    layer: landing.layer,
  };
})();

/** Where the trail meets station 5's wall (#3302): this far west of its west face. */
const MARK_BEFORE_WALL = 60;
/** Where the tutor waits by the wall, from `face`. */
const TUTOR_AT_WALL = vec2(0, -90);

/** Station 5's wall (#3302): the breakable that shuts the trail east of the boulder run. */
export interface CanyonWall {
  readonly id: string;
  /** What a body targets to strike it. */
  readonly targetId: string;
  /** Just west of its west face, where the trail meets it. */
  readonly face: Vec2;
  readonly layer: number;
  readonly maxHealth: number;
  /** Where the tutor waits by it. */
  readonly besideFace: Vec2;
}

export const CRACKED_WALL: CanyonWall = ((): CanyonWall => {
  const map = TUTORIAL_CANYON;
  const id = "cracked-wall";
  const breakable = map.breakables?.find((entry) => entry.id === id);
  if (breakable?.wall.kind !== "rect") {
    throw new Error(`${map.id}: no ${id} for station 5`);
  }
  const { x, y, height, layer } = breakable.wall;
  const face = vec2(x - MARK_BEFORE_WALL, y + height / 2);
  return {
    id,
    targetId: breakableTargetId(id),
    face,
    layer,
    maxHealth: breakable.health,
    besideFace: vec2(face.x + TUTOR_AT_WALL.x, face.y + TUTOR_AT_WALL.y),
  };
})();

/** How far east of the clearing's rockfall the tutor waits once it has been hit (#3303). */
const CLEAR_OF_ROCKFALL = 50;

/** Station 6's clearing (#3303): its rockfall, and where the tutor stands in and beside it. */
export interface CanyonClearing {
  /** The rockfall's zone id, as its strikes name their source. */
  readonly zoneId: string;
  readonly layer: number;
  /** The rockfall's centre, where the tutor waits to be hit. */
  readonly centre: Vec2;
  /** East of the rockfall, out of its reach, where the tutor waits to be healed. */
  readonly east: Vec2;
}

export const CLEARING: CanyonClearing = ((): CanyonClearing => {
  const map = TUTORIAL_CANYON;
  const zoneId = "clearing-rockfall";
  const zone = map.zones?.find((entry) => entry.id === zoneId);
  if (zone?.area.kind !== "polygon") {
    throw new Error(`${map.id}: no ${zoneId} for station 6`);
  }
  const { points } = zone.area;
  const centre = polygonCentre(points);
  return {
    zoneId,
    layer: zone.layer,
    centre,
    east: vec2(Math.max(...points.map(({ x }) => x)) + CLEAR_OF_ROCKFALL, centre.y),
  };
})();

/** The canyon past the teleporter (#3247), either of its maps, built and not yet stepped. */
export interface CanyonWorld {
  readonly map: MapDescriptor;
  readonly simulation: MatchSimulation;
  /** Its zones, as the simulation strikes with them. */
  readonly zones: readonly MatchZone[];
  /** The layer the trail runs on. */
  readonly ground: number;
  /** Where the tutor goes on ahead to: by station 4's mark, or by the rat pocket (#3316). */
  readonly besideMark: Vec2;
}

/** Where the pair stand as a canyon map is built (#3383), and whether its rat pocket is cleared. */
export interface CanyonStart {
  readonly position: Vec2;
  readonly layer: number;
  readonly ratsSlain: boolean;
}

/**
 * The canyon entered at station 5 (#3383), which only an e2e
 * build's seeded start does: the pair on station 4's mark, where its
 * dodges leave them.
 */
export function wallStart(): CanyonStart {
  return { position: DODGE_MARK.position, layer: DODGE_MARK.layer, ratsSlain: false };
}

/**
 * The canyon entered at station 8 (#3383), which only an e2e build's
 * seeded start does: the pair past station 7's bad ground, where it leaves them.
 */
export function pocketStart(): CanyonStart {
  return { position: BAD_GROUND.beyond, layer: BAD_GROUND.layer, ratsSlain: false };
}

/**
 * The canyon entered at station 9 or 11 (#3383, #3878), which only an
 * e2e build's seeded start does: the pair at the foot of station 9's
 * ledge, on the trail where station 9 leaves them, and station 8's
 * rats slain.
 */
export function ledgeFootStart(): CanyonStart {
  return { position: LEDGE.foot, layer: LEDGE.lower, ratsSlain: true };
}

/**
 * The tutorial canyon (#3245), one map (#3792), as a world for the pair:
 * no bots, only its zones, which strike on their own clock, the rats of
 * station 8 (#3316) and the holy hall's ghost (#4586). The player stands
 * on `start`, the arrival unless a seeded start says otherwise, the tutor beside them;
 * both play the builds they played on the battlefield.
 */
export function canyonWorld(
  seed: string,
  playerBuild: PlayerBuild,
  tutorBuild: PlayerBuild,
  start: CanyonStart = {
    position: CANYON_ARRIVAL.position,
    layer: CANYON_ARRIVAL.layer,
    ratsSlain: false,
  },
): CanyonWorld {
  const data = TUTORIAL_CANYON;
  const ground = CANYON_ARRIVAL.layer;
  const { position: arrival, layer } = start;
  const rats = start.ratsSlain ? [] : RAT_POCKET.rats.map(ratAt);
  const zones = matchZones(data);
  const simulation = new MatchSimulation({
    seed,
    ruleset: RULESET,
    matchRules: SPLASH_RULES,
    teamCount: data.teams,
    walls: allWallSegments(data.walls),
    bounds: { width: data.width, height: data.height },
    layers: matchLayers(data),
    zones,
    gates: matchGates(data),
    switches: matchSwitches(data),
    teleports: matchTeleports(data),
    breakables: matchBreakables(data),
    switchedDecks: matchSwitchedDecks(data),
    lifts: matchLifts(data),
    participants: [
      { ...body(SELF_ID, playerBuild, arrival, undefined), layer },
      {
        ...body(
          TUTOR_ID,
          tutorBuild,
          vec2(arrival.x + TUTOR_BESIDE.x, arrival.y + TUTOR_BESIDE.y),
          undefined,
        ),
        layer,
      },
      ...rats,
      ghostAt(CHAMBER.ghost, CHAMBER.ghost),
    ],
  });
  return {
    map: toMapDescriptor(data),
    simulation,
    zones,
    ground,
    besideMark: vec2(
      DODGE_MARK.position.x + TUTOR_AT_MARK.x,
      DODGE_MARK.position.y + TUTOR_AT_MARK.y,
    ),
  };
}

/** The tutor at the cracked wall (#3302), stepped once a frame. */
export interface WallTutor {
  readonly step: () => void;
}

/**
 * Sends the tutor to wait by the cracked wall, and has it strike the wall
 * once the player's first blow has landed: the wall below its full health,
 * which only the player can do before then. It never breaks the wall alone.
 */
export function wallTutor(simulation: MatchSimulation): WallTutor {
  simulation.walkTo(TUTOR_ID, CRACKED_WALL.besideFace, CRACKED_WALL.layer);
  let striking = false;
  return {
    step: () => {
      const wall = simulation.breakables.find(({ id }) => id === CRACKED_WALL.id);
      if (striking || wall === undefined || wall.health >= wall.maxHealth || wall.health <= 0) {
        return;
      }
      striking = simulation.requestAttack(TUTOR_ID, CRACKED_WALL.targetId)?.ok === true;
    },
  };
}

/** The tutor in the clearing (#3303), stepped once a frame with what station 6 has seen. */
export interface ClearingTutor {
  readonly step: (hit: boolean, healed: boolean) => void;
}

/** The tutor's health, as a fraction, at which it walks out of the rockfall (#3303). */
const HURT = 0.5;
/** Above this fraction, a hit tutor not yet healed bleeds (#3303). */
const BLEED_FLOOR = 0.4;
/** Each frame's bleeding, renewed while it lasts. */
const BLEED_SECONDS = 1;
/** Who the bleeding is from: the tutorial, nobody in the match. */
const BLEED_SOURCE = "tutorial";

/**
 * Sends the tutor into the clearing's rockfall and keeps it there until
 * the strikes have taken half its health, then out to the east side,
 * where it waits to be healed and is not hit again. From the first hit
 * until the player's heal lands it bleeds down towards `BLEED_FLOOR`, so
 * its bar stays low and only the heal brings it back. It uses no skill
 * there, so it never heals itself.
 */
export function clearingTutor(simulation: MatchSimulation): ClearingTutor {
  simulation.walkTo(TUTOR_ID, CLEARING.centre, CLEARING.layer);
  let out = false;
  return {
    step: (hit, healed) => {
      const tutor = simulation.get(TUTOR_ID);
      if (!hit || tutor === undefined) {
        return;
      }
      const { health, maxHealth } = tutor.combatant;
      if (!out && health <= maxHealth * HURT) {
        out = true;
        simulation.walkTo(TUTOR_ID, CLEARING.east, CLEARING.layer);
      }
      if (!healed && health > maxHealth * BLEED_FLOOR) {
        simulation.afflict(TUTOR_ID, "bleeding", BLEED_SECONDS, BLEED_SOURCE, NO_RANKS);
      }
    },
  };
}

/** How far north of the mire the clear way comes back in (#3310), past its far edge. */
const BEYOND_MIRE = 170;
/** How far north and south of that the area station 7 ends in reaches (#4587). */
const PAST_REACH = 80;
/** How far south of the mire station 7 is reckoned to begin, where the north leg starts. */
const START_BEFORE_MIRE = 350;
/** How far east of where the clear way comes back in the tutor waits for the player. */
const TUTOR_BY_MARK = 80;
/** How near a waypoint the tutor must come before it walks to the next. */
const WAYPOINT_REACH = 20;

/** Station 7's site (#3310): the area past the bad ground, and the tutor's way round it. */
export interface CanyonBadGround {
  readonly layer: number;
  /** Where the station is reckoned to begin: due south of the mire. */
  readonly start: Vec2;
  /**
   * North of the mire, where the clear way east comes back in: the
   * straight line from `start` runs through the mud.
   */
  readonly beyond: Vec2;
  /** The trail's full width around `beyond` (#4587): the player in it is past the bad ground. */
  readonly past: Shape;
  /** The tutor's way to beside `beyond`, round the mire's east side, in no zone. */
  readonly tutorRoute: readonly Vec2[];
}

/**
 * Where the map's outline crosses the row through `at`: the trail's west
 * and east edge either side of it.
 */
function trailAcross(map: MapData, at: Vec2): readonly [number, number] {
  if (map.bounds.kind !== "outline") {
    throw new Error(`${map.id}: no outline to measure the trail across`);
  }
  const points = map.bounds.outline;
  const xs = points.flatMap((from, k) => {
    const to = points[(k + 1) % points.length] ?? from;
    return from.y <= at.y === to.y <= at.y
      ? []
      : [from.x + ((at.y - from.y) * (to.x - from.x)) / (to.y - from.y)];
  });
  const west = Math.max(...xs.filter((x) => x < at.x));
  const east = Math.min(...xs.filter((x) => x > at.x));
  if (!Number.isFinite(west) || !Number.isFinite(east)) {
    throw new Error(`${map.id}: the trail has no edges either side of ${String(at.x)}`);
  }
  return [west, east];
}

export const BAD_GROUND: CanyonBadGround = ((): CanyonBadGround => {
  const map = TUTORIAL_CANYON;
  const zoneId = "bad-ground-mire";
  const zone = map.zones?.find((entry) => entry.id === zoneId);
  if (zone?.area.kind !== "polygon") {
    throw new Error(`${map.id}: no ${zoneId} for station 7`);
  }
  const { points } = zone.area;
  const centre = polygonCentre(points);
  const east = Math.max(...points.map(({ x }) => x));
  const north = Math.min(...points.map(({ y }) => y));
  const south = Math.max(...points.map(({ y }) => y));
  const beyond = vec2(east, north - BEYOND_MIRE);
  const [west, eastEdge] = trailAcross(map, beyond);
  return {
    layer: zone.layer,
    start: vec2(centre.x, south + START_BEFORE_MIRE),
    beyond,
    past: {
      kind: "rect",
      x: west,
      y: beyond.y - PAST_REACH,
      width: eastEdge - west,
      height: 2 * PAST_REACH,
    },
    // Up the north leg's east side, through the bulge east of the mire, and back in.
    tutorRoute: [
      vec2(east + 100, south + 140),
      vec2(east + 250, centre.y),
      vec2(beyond.x + TUTOR_BY_MARK, beyond.y),
    ],
  };
})();

/** The tutor at station 7 (#3310), stepped once a frame. */
export interface BadGroundTutor {
  readonly step: () => void;
}

/** Walks the tutor round the bad ground to wait beside the mark, one waypoint at a time. */
export function badGroundTutor(simulation: MatchSimulation): BadGroundTutor {
  const route = BAD_GROUND.tutorRoute;
  let leg = 0;
  const walk = (): void => {
    const to = route[leg];
    if (to !== undefined) {
      simulation.walkTo(TUTOR_ID, to, BAD_GROUND.layer);
    }
  };
  walk();
  return {
    step: () => {
      const tutor = simulation.get(TUTOR_ID);
      const to = route[leg];
      if (tutor === undefined || to === undefined) {
        return;
      }
      if (Math.hypot(tutor.position.x - to.x, tutor.position.y - to.y) <= WAYPOINT_REACH) {
        leg += 1;
        walk();
      }
    },
  };
}

/** A rat's aggro and leash round its post (#3316): it bites only who comes close. */
export const RAT_AGGRO = 150;
const RAT_LEASH = 250;
/** How long a rat waits between its decisions, as a base guard does. */
const RAT_THINK_SECONDS = 0.5;
/** Station 8's big rat's health (#3316): twice a rat's, so a combo is worth it. */
const BIG_RAT_HEALTH = 240;
/** How far the runner flees from where the player's first blow found it (#3316), west. */
const RAT_FLEE = vec2(-400, 0);
/** Below this share of the player's health the tutor heals the player at the rats (#3316). */
const RAT_HEAL_BELOW = 0.3;

/** One of station 8's rats (#3316): its id, its post, and its health, if not a rat's own. */
export interface CanyonRat {
  readonly id: string;
  readonly post: Vec2;
  readonly maxHealth: number | undefined;
}

/** Station 8's rat pocket (#3316). */
export interface CanyonRats {
  readonly layer: number;
  /** The pocket's middle, which the player is led to. */
  readonly pocket: Vec2;
  /** The runner, which flees when first hit; the big one; and a plain one. */
  readonly rats: readonly [CanyonRat, CanyonRat, CanyonRat];
  /** Where one more rat comes, if the three died with too few skills. */
  readonly extra: Vec2;
  /**
   * Where the tutor waits for the player: east of the pocket, on the
   * player's side, out of every rat's aggro, so none bites it first.
   */
  readonly tutorSpot: Vec2;
}

export const RAT_POCKET: CanyonRats = ((): CanyonRats => {
  const site = CANYON_SITES.get(8);
  if (site === undefined) {
    throw new Error("no site 8 for station 8");
  }
  const { position: pocket, layer } = site;
  const at = (dx: number, dy: number): Vec2 => vec2(pocket.x + dx, pocket.y + dy);
  return {
    layer,
    pocket,
    rats: [
      { id: "tutorial-rat-1", post: at(-150, -90), maxHealth: undefined },
      { id: "tutorial-rat-2", post: at(-150, 90), maxHealth: BIG_RAT_HEALTH },
      { id: "tutorial-rat-3", post: at(-300, 0), maxHealth: undefined },
    ],
    extra: at(-150, 0),
    tutorSpot: at(100, -90),
  };
})();

/** `rat` as `MatchSimulation` takes it: a rat of team 1 holding `post`, facing east. */
function ratAt(rat: CanyonRat): ParticipantSpec {
  return ratSpec(POCKET_GROUND, rat.id, rat.post, rat.post, rat.maxHealth, undefined);
}

/** Where a rat stands and how close it lets anyone come before it bites. */
interface RatGround {
  readonly layer: number;
  readonly aggroUnits: number;
}

const POCKET_GROUND: RatGround = { layer: RAT_POCKET.layer, aggroUnits: RAT_AGGRO };

function ratSpec(
  ground: RatGround,
  id: string,
  at: Vec2,
  post: Vec2,
  maxHealth: number | undefined,
  startHealthFraction: number | undefined,
): ParticipantSpec {
  const spec = critterSpec(
    id,
    1,
    at,
    ground.layer,
    {
      kind: "guard",
      post,
      aggroUnits: ground.aggroUnits,
      leashUnits: RAT_LEASH,
      rooted: false,
      thinkSeconds: RAT_THINK_SECONDS,
    },
    0,
  );
  return {
    ...spec,
    ...(maxHealth === undefined ? {} : { maxHealth }),
    ...(startHealthFraction === undefined ? {} : { startHealthFraction }),
  };
}

/**
 * The slot of the first skill on `build`'s bar that heals another ally,
 * or none: what the tutor may use on the player at the rats (#3316).
 */
export function allyHealSlot(build: PlayerBuild): number | undefined {
  const slot = build.skillBar.findIndex((id) => {
    const skill = id === null ? undefined : getSkill(id);
    return (
      skill !== undefined &&
      (skill.target === "single-ally" || skill.target === "single-other-ally") &&
      skill.effects.some((effect) => effect.kind === "heal")
    );
  });
  return slot < 0 ? undefined : slot;
}

/** Station 8 at the rat pocket (#3316), stepped once a frame with what the rat watch has seen. */
export interface RatPocket {
  /** The rats standing now, any extra one among them. */
  readonly alive: () => number;
  /** The runner has fled the player's first blow. */
  readonly fled: () => boolean;
  /** One more rat has come, the three having died with too few skills. */
  readonly extra: () => boolean;
  readonly step: (tally: RatTally) => void;
}

/**
 * Sends the tutor to the pocket and runs station 8's rats: the runner
 * flees west once the player first hits it, put back where it stood with
 * its post moved, which a guard's leash then walks it to; the player's
 * and the tutor's target and attack follow it. The tutor attacks only a rat the
 * player has already hit, so the player always opens, and heals the
 * player with `healSlot`, if its build has one, below `RAT_HEAL_BELOW`.
 * Once every rat is dead with fewer than `SKILLS_ON_RATS` skills landed,
 * one more comes, watched by `watch`, and again as long as that holds.
 */
export function ratPocket(
  simulation: MatchSimulation,
  watch: RatWatch,
  healSlot: number | undefined,
): RatPocket {
  simulation.walkTo(TUTOR_ID, RAT_POCKET.tutorSpot, RAT_POCKET.layer);
  const [runner] = RAT_POCKET.rats;
  const ids = RAT_POCKET.rats.map(({ id }) => id);
  let fled = false;
  let extra = false;
  const standing = (id: string): boolean => simulation.get(id)?.combatant.dead === false;
  const alive = (): number => ids.filter(standing).length;
  const flee = (): void => {
    const rat = simulation.get(runner.id);
    if (rat === undefined) {
      return;
    }
    const { position, combatant } = rat;
    const pair = [SELF_ID, TUTOR_ID].flatMap((id) => simulation.get(id) ?? []);
    const aimed = pair.filter((body) => body.targetId === runner.id).map(({ id }) => id);
    const striking = pair
      .filter((body) => body.combatant.attack?.targetId === runner.id)
      .map(({ id }) => id);
    simulation.remove(runner.id);
    simulation.add(
      ratSpec(
        POCKET_GROUND,
        runner.id,
        position,
        vec2(position.x + RAT_FLEE.x, position.y + RAT_FLEE.y),
        runner.maxHealth,
        combatant.health / combatant.maxHealth,
      ),
    );
    for (const id of aimed) {
      simulation.setTarget(id, runner.id);
    }
    for (const id of striking) {
      simulation.requestAttack(id, runner.id);
    }
  };
  return {
    alive,
    fled: () => fled,
    extra: () => extra,
    step: (tally) => {
      if (!fled && tally.hitByPlayer.has(runner.id) && standing(runner.id)) {
        fled = true;
        flee();
      }
      const self = simulation.get(SELF_ID);
      const tutor = simulation.get(TUTOR_ID);
      if (self === undefined || tutor === undefined) {
        return;
      }
      const { health, maxHealth } = self.combatant;
      if (healSlot !== undefined && !self.combatant.dead && health < maxHealth * RAT_HEAL_BELOW) {
        simulation.setTarget(TUTOR_ID, SELF_ID);
        simulation.requestSkill(TUTOR_ID, healSlot);
        return;
      }
      const prey = ids.find((id) => tally.hitByPlayer.has(id) && standing(id));
      if (prey !== undefined && tutor.combatant.attack?.targetId !== prey) {
        simulation.requestAttack(TUTOR_ID, prey);
      }
      if (alive() === 0 && tally.skillsOnRats.size < SKILLS_ON_RATS) {
        extra = true;
        const id = `tutorial-rat-${String(ids.length + 1)}`;
        ids.push(id);
        watch.watch(id);
        simulation.add(
          ratSpec(POCKET_GROUND, id, RAT_POCKET.extra, RAT_POCKET.extra, undefined, undefined),
        );
      }
    },
  };
}

/** How far beside the player the tutor keeps at station 9 (#3323), in world units. */
const TUTOR_BESIDE_LEDGE = 90;
/** How far past a stair's ends the tutor's way runs, on the layer there. */
const PAST_THE_STAIRS = 60;

/** Station 9's ledge (#3323): a deck, and the stairs up to it. */
export interface CanyonLedge {
  /** The deck's footprint. */
  readonly footprint: Shape;
  /** The deck's layer, and the ground's under it. */
  readonly upper: number;
  readonly lower: number;
  /** The stairs up to it: standing on them is not standing on the ledge. */
  readonly stairs: Shape;
  /** The stairs' foot, on `lower`, and their top, on `upper`: the tutor's only way. */
  readonly foot: Vec2;
  readonly top: Vec2;
}

export const LEDGE: CanyonLedge = ((): CanyonLedge => {
  const map = TUTORIAL_CANYON;
  const deck = map.decks.find(({ id }) => id === "ledge");
  const stairs = map.transitions.find(({ id }) => id === "ledge-steps");
  if (deck === undefined || stairs?.area.kind !== "rect") {
    throw new Error(`${map.id}: no ledge and ledge-steps for station 9`);
  }
  const { x, y, width, height } = stairs.area;
  const middle = vec2(x + width / 2, y + height / 2);
  // `uphill` is the way the stairs climb: the top is that way, the foot the other.
  const along = { n: vec2(0, -1), s: vec2(0, 1), e: vec2(1, 0), w: vec2(-1, 0) }[stairs.uphill];
  const half = Math.abs(along.x) * (width / 2) + Math.abs(along.y) * (height / 2) + PAST_THE_STAIRS;
  return {
    footprint: deck.footprint,
    stairs: stairs.area,
    upper: stairs.to,
    lower: stairs.from,
    foot: vec2(middle.x - along.x * half, middle.y - along.y * half),
    top: vec2(middle.x + along.x * half, middle.y + along.y * half),
  };
})();

/** The tutor at station 9 (#3323), stepped once a frame. */
export interface LedgeTutor {
  readonly step: () => void;
}

/**
 * Keeps the tutor beside the player at station 9: at the stairs' foot
 * until the player is on the ledge, up the stairs after them, and down
 * the stairs again once they are below. It never drops off the edge.
 */
export function ledgeTutor(simulation: MatchSimulation): LedgeTutor {
  const { upper, lower, foot, top } = LEDGE;
  /** The layer the tutor is on its way to, and the waypoints left. */
  let bound = lower;
  let route: readonly { at: Vec2; layer: number }[] = [{ at: foot, layer: lower }];
  const walk = (): void => {
    const [next] = route;
    if (next !== undefined) {
      simulation.walkTo(TUTOR_ID, next.at, next.layer);
    }
  };
  walk();
  return {
    step: () => {
      const self = simulation.get(SELF_ID);
      const tutor = simulation.get(TUTOR_ID);
      if (self === undefined || tutor === undefined) {
        return;
      }
      if (self.layer !== bound && (self.layer === upper || self.layer === lower)) {
        bound = self.layer;
        const beside = {
          at: vec2(self.position.x + TUTOR_BESIDE_LEDGE, self.position.y),
          layer: bound,
        };
        const stairs =
          bound === upper
            ? [
                { at: foot, layer: lower },
                { at: top, layer: upper },
              ]
            : [
                { at: top, layer: upper },
                { at: foot, layer: lower },
              ];
        route = tutor.layer === bound ? [beside] : [...stairs, beside];
        walk();
        return;
      }
      const [next] = route;
      if (
        next !== undefined &&
        Math.hypot(tutor.position.x - next.at.x, tutor.position.y - next.at.y) <= WAYPOINT_REACH
      ) {
        route = route.slice(1);
        walk();
      }
    },
  };
}

/** How far west of station 10's drawbridge (#4527) the pair end up, and the trail past it counts. */
const PAST_THE_BRIDGE = 160;
const BEYOND_THE_BRIDGE = 400;
/** How far east of it the tutor waits for it to come down. */
const BEFORE_THE_BRIDGE = 140;
/** How far in from the ledge's west end the player shoots from. */
const LEDGE_END = 40;

/**
 * Station 10's drawbridge (#4527): a gate in a wall across the trail west
 * of station 9's ledge, raised until its target, beyond the wall, falls.
 * The wall hides the target from the ground; the ledge sees over it.
 */
export interface CanyonBridge {
  /** The gate's index among the map's, as the simulation keeps them. */
  readonly gate: number;
  /** What a body targets to shoot the target. */
  readonly targetId: string;
  readonly targetBreakable: string;
  /** The ground, and the ledge's layer. */
  readonly lower: number;
  readonly upper: number;
  /** On the ledge, at its end nearest the target: where the player shoots from. */
  readonly shootFrom: Vec2;
  /** The trail past the bridge: standing in it is being across. */
  readonly beyond: Shape;
  /** Where the tutor waits east of it, and where the pair end up west of it. */
  readonly before: Vec2;
  readonly across: Vec2;
}

export const BRIDGE: CanyonBridge = ((): CanyonBridge => {
  const map = TUTORIAL_CANYON;
  const gate = map.gates.findIndex(({ id }) => id === "drawbridge");
  const wall = map.gates[gate]?.wall;
  const opener = map.gates[gate]?.opener;
  if (wall?.kind !== "rect" || opener?.kind !== "breakable" || LEDGE.footprint.kind !== "rect") {
    throw new Error(`${map.id}: no drawbridge for station 10`);
  }
  const middle = wall.y + wall.height / 2;
  const ledge = LEDGE.footprint;
  return {
    gate,
    targetId: breakableTargetId(opener.breakable),
    targetBreakable: opener.breakable,
    lower: wall.layer,
    upper: LEDGE.upper,
    shootFrom: vec2(ledge.x + LEDGE_END, ledge.y + ledge.height / 2),
    beyond: {
      kind: "rect",
      x: wall.x - BEYOND_THE_BRIDGE,
      y: wall.y,
      width: BEYOND_THE_BRIDGE,
      height: wall.height,
    },
    before: vec2(wall.x + wall.width + BEFORE_THE_BRIDGE, middle),
    across: vec2(wall.x - PAST_THE_BRIDGE, middle),
  };
})();

/**
 * The canyon entered at the holy chamber (#3383, #4527, #4553), which only an e2e
 * build's seeded start does: the pair past station 10's drawbridge, where
 * it leaves them, and station 8's rats slain.
 */
export function bridgeAcrossStart(): CanyonStart {
  return { position: BRIDGE.across, layer: BRIDGE.lower, ratsSlain: true };
}

/** The tutor at station 10 (#4527), stepped once a frame. */
export interface BridgeTutor {
  readonly step: () => void;
}

/**
 * The tutor at station 10: to the drawbridge, to wait by it on the
 * ground while the player climbs and shoots, and across once it is down,
 * blinded by its dust (#4584).
 */
export function bridgeTutor(simulation: MatchSimulation): BridgeTutor {
  let crossing = false;
  simulation.walkTo(TUTOR_ID, BRIDGE.before, BRIDGE.lower);
  return {
    step: () => {
      if (!crossing && simulation.gates[BRIDGE.gate]?.open === true) {
        crossing = true;
        // The landing's dust blinds it (#4584), until it washes at the pool.
        simulation.inflict(TUTOR_ID, "blind", Number.POSITIVE_INFINITY);
        simulation.walkTo(
          TUTOR_ID,
          vec2(BRIDGE.across.x, BRIDGE.across.y + TUTOR_BESIDE_LEDGE),
          BRIDGE.lower,
        );
      }
    },
  };
}

/**
 * The wash (#4584): a shallow pool on the trail west of the drawbridge,
 * where the tutor, blinded as the bridge landed, washes its eyes.
 */
export interface CanyonWash {
  readonly layer: number;
  /** The pool: the tutor standing in it is washed. */
  readonly pool: Shape;
  readonly middle: Vec2;
}

export const WASH: CanyonWash = ((): CanyonWash => {
  const map = TUTORIAL_CANYON;
  const pool = map.water?.find(({ id }) => id === "wash-pool");
  if (pool === undefined) {
    throw new Error(`${map.id}: no pool to wash in`);
  }
  return { layer: pool.layer, pool: pool.area, middle: shapeCentre(pool.area) };
})();

/** Whether the tutor is blind (#4584). */
export function tutorBlind(simulation: MatchSimulation): boolean {
  return (
    simulation.get(TUTOR_ID)?.combatant.statuses.active.some(({ id }) => id === "blind") === true
  );
}

/** Whether the tutor stands in the wash's pool (#4584). */
export function tutorInWater(simulation: MatchSimulation): boolean {
  const tutor = simulation.get(TUTOR_ID);
  return tutor?.layer === WASH.layer && pointInShape(tutor.position, WASH.pool);
}

/** The blinded tutor at the wash (#4584), stepped once a frame with the player's newest ping. */
export interface WashTutor {
  readonly step: (ping: Vec2 | undefined) => void;
}

/** How far apart the wash tries points back from a ping, toward the tutor, for one it can reach. */
export const REACH_STEP = 20;

/**
 * The point nearest `ping` on the wash's ground the tutor can walk to
 * (#4584): a ping on a wall, off the map or in the gorge stands it as
 * near as it can get, never across a chasm it has no way over. Tried back
 * from the ping toward the tutor, which can always reach where it stands.
 */
export function reachableNear(simulation: MatchSimulation, ping: Vec2): Vec2 {
  const from = simulation.get(TUTOR_ID)?.position ?? ping;
  const reachable = simulation.reachableFrom(TUTOR_ID);
  const steps = Math.ceil(Math.hypot(from.x - ping.x, from.y - ping.y) / REACH_STEP);
  for (let step = 0; step < steps; step += 1) {
    const toward = step / steps;
    const point = vec2(ping.x + (from.x - ping.x) * toward, ping.y + (from.y - ping.y) * toward);
    if (reachable(point, WASH.layer)) {
      return simulation.standableNear(point, WASH.layer);
    }
  }
  return from;
}

/** How near the pool's middle the tutor washes (#4584): well in, where its splash shows. */
const WASH_REACH = 24;
/** How long in the water before it washes wherever it is (#4584), if a body keeps it from the middle. */
const WASH_WADE_SECONDS = 3;

/**
 * The tutor at the wash (#4584): blind, it goes nowhere until pinged, then
 * to the newest ping, the nearest it can reach to it. In the pool it wades
 * on to the middle, deaf to pings, and is cured there, `splash` asked
 * for where it stands, and stands. The player targets it, so its Blind shows in the target frame's effects
 * row. Blinded here if the landing did not, as a seeded start.
 */
export function washTutor(
  simulation: MatchSimulation,
  splash: (at: Vec2, layer: number) => void,
): WashTutor {
  if (!tutorBlind(simulation)) {
    simulation.inflict(TUTOR_ID, "blind", Number.POSITIVE_INFINITY);
  }
  simulation.setTarget(SELF_ID, TUTOR_ID);
  let heading: Vec2 | undefined;
  let wadingSince: number | undefined;
  let washed = false;
  return {
    step: (ping) => {
      if (washed) {
        return;
      }
      if (wadingSince === undefined && tutorInWater(simulation)) {
        wadingSince = simulation.elapsedSeconds;
        simulation.walkTo(TUTOR_ID, WASH.middle, WASH.layer);
      }
      if (wadingSince !== undefined) {
        const at = simulation.get(TUTOR_ID)?.position ?? WASH.middle;
        const near = Math.hypot(at.x - WASH.middle.x, at.y - WASH.middle.y) <= WASH_REACH;
        if (near || simulation.elapsedSeconds - wadingSince >= WASH_WADE_SECONDS) {
          washed = true;
          simulation.cure(TUTOR_ID, "blind");
          simulation.cancelAction(TUTOR_ID);
          splash(at, WASH.layer);
        }
        return;
      }
      if (ping !== undefined && ping !== heading) {
        heading = ping;
        simulation.walkTo(TUTOR_ID, reachableNear(simulation, ping), WASH.layer);
      }
    },
  };
}

/**
 * The statue door (#4585), west of the wash: a door in a cross-wall with
 * two statues before it, which opens once both are struck together.
 */
export interface CanyonStatues {
  readonly layer: number;
  /** The door's index in the match's gates. */
  readonly gate: number;
  /** The statues' target ids. */
  readonly statues: readonly string[];
  /** Where the tutor waits, before the door between the statues. */
  readonly front: Vec2;
}

/** How far east of the door the tutor waits (#4585), clear of its swing. */
const BEFORE_THE_DOOR = 60;

export const STATUES: CanyonStatues = ((): CanyonStatues => {
  const map = TUTORIAL_CANYON;
  const gate = map.gates.findIndex(({ id }) => id === "statue-door");
  const wall = map.gates[gate]?.wall;
  const opener = map.gates[gate]?.opener;
  if (wall?.kind !== "rect" || opener?.kind !== "statues") {
    throw new Error(`${map.id}: no statue door`);
  }
  return {
    layer: wall.layer,
    gate,
    statues: opener.statues.map(breakableTargetId),
    front: vec2(wall.x + wall.width + BEFORE_THE_DOOR, wall.y + wall.height / 2),
  };
})();

/** Whether the statue door stands open (#4585). */
export function statueDoorOpen(simulation: MatchSimulation): boolean {
  return simulation.gates[STATUES.gate]?.open === true;
}

/** How far east of the door a seeded start at the statues stands the pair (#4585). */
const STATUES_START = 240;

/**
 * The canyon entered at the statue door (#4585), which only an e2e build's
 * seeded start does: the pair east of the statues, the tutor washed.
 */
export function statuesStart(): CanyonStart {
  return {
    position: vec2(STATUES.front.x + STATUES_START, STATUES.front.y),
    layer: STATUES.layer,
    ratsSlain: true,
  };
}

/** The tutor at the statue door (#4585), stepped once a frame with the team's call. */
export interface StatueTutor {
  readonly step: (calledId: string | undefined) => void;
}

/**
 * The tutor at the statue door (#4585): to its front, then it strikes
 * whichever statue the team calls, the latest call if it changes, and
 * waits while none is. Once the door opens it stops.
 */
export function statueTutor(simulation: MatchSimulation): StatueTutor {
  simulation.walkTo(TUTOR_ID, STATUES.front, STATUES.layer);
  let done = false;
  return {
    step: (calledId) => {
      if (done) {
        return;
      }
      if (statueDoorOpen(simulation)) {
        done = true;
        simulation.cancelAction(TUTOR_ID);
        return;
      }
      const tutor = simulation.get(TUTOR_ID);
      if (
        tutor !== undefined &&
        calledId !== undefined &&
        STATUES.statues.includes(calledId) &&
        tutor.combatant.attack?.targetId !== calledId
      ) {
        simulation.requestAttack(TUTOR_ID, calledId);
      }
    },
  };
}

/** How near the relic on the floor the player takes it (#4553). */
const RELIC_REACH = 28;
/** Where the tutor waits in the hall: just in from the statue door, off the relic's way. */
const TUTOR_IN_DOOR = vec2(-90, 70);
/** The ghostly hero's level (#2689): the lowest, as nothing in the hall fights it. */
const GHOST_LEVEL = 20;
/** Its facing as the hall is built: east, at the door the pair come in by. */
const GHOST_FACING = 0;

/** The hall's Ghostly Hero (#4586): the in-game one, on the pair's team, its own id. */
export const GHOST_ID = "tutorial-ghost";

/**
 * The holy hall (#4586, docs/art/4579-canyon-hall-study.md §3), west of
 * the statue door: the relic on the floor by the door, the ghostly hero
 * beside it, the shrine at the far end.
 */
export interface CanyonChamber {
  readonly layer: number;
  /** The hall's floor: standing in it is being in the hall. */
  readonly floor: Shape;
  readonly relic: Vec2;
  /** The shrine's mark: standing on it with the relic puts the relic on it. */
  readonly shrine: Shape;
  readonly shrineAt: Vec2;
  readonly ghost: Vec2;
  /** The middle of the statue door, the hall's way in. */
  readonly door: Vec2;
}

export const CHAMBER: CanyonChamber = ((): CanyonChamber => {
  const map = TUTORIAL_CANYON;
  const floor = map.paving?.find(({ id }) => id === "hall-floor")?.area;
  const shrine = map.paving?.find(({ id }) => id === "hall-shrine")?.area;
  if (floor?.kind !== "rect" || shrine === undefined) {
    throw new Error(`${map.id}: no holy hall`);
  }
  return {
    layer: HALL_SHRINE.layer,
    floor,
    relic: HALL_RELIC.position,
    shrine,
    shrineAt: HALL_SHRINE.position,
    ghost: HALL_GHOST.position,
    door: vec2(floor.x + floor.width, floor.y + floor.height / 2),
  };
})();

/** The hall's ghost at `at` (#4586), staying at `post`: as `ghostSpec` builds a team's. */
function ghostAt(at: Vec2, post: Vec2): ParticipantSpec {
  return {
    ...ghostSpec(
      { team: 0, position: at, layer: CHAMBER.layer },
      GHOST_LEVEL,
      GHOST_FACING,
      Number.POSITIVE_INFINITY,
    ),
    id: GHOST_ID,
    behaviour: stayBehaviour(post),
  };
}

/**
 * Where the relic is once the player has moved from where it was at
 * `place`: taken off the floor by walking over it, put on the shrine by
 * walking onto its mark with it. Only the player's body counts: the
 * tutor never takes it, and once on the shrine it stays there.
 */
export function relicStep(simulation: MatchSimulation, place: RelicPlace): RelicPlace {
  const self = simulation.get(SELF_ID);
  if (place === "shrine" || self?.layer !== CHAMBER.layer) {
    return place;
  }
  const { x, y } = self.position;
  if (place === "floor") {
    return Math.hypot(x - CHAMBER.relic.x, y - CHAMBER.relic.y) <= RELIC_REACH ? "carried" : place;
  }
  return pointInShape(self.position, CHAMBER.shrine) ? "shrine" : place;
}

/** The tutor in the holy hall (#4553): in through the statue door, to wait just inside it. */
export function chamberTutor(simulation: MatchSimulation): void {
  simulation.walkTo(
    TUTOR_ID,
    vec2(CHAMBER.door.x + TUTOR_IN_DOOR.x, CHAMBER.door.y + TUTOR_IN_DOOR.y),
    CHAMBER.layer,
  );
}

/** Where a seeded start in the hall puts the pair (#4586): in from the statue door, south of the ghost's hearing. */
const IN_FROM_THE_STATUE_DOOR = vec2(-100, 250);

/**
 * The canyon entered at the holy hall (#4553, #4586), which only an e2e
 * build's seeded start does: the pair just in through the statue door,
 * which a seeded start leaves shut, the relic still on the floor.
 */
export function hallStart(): CanyonStart {
  return {
    position: vec2(
      CHAMBER.door.x + IN_FROM_THE_STATUE_DOOR.x,
      CHAMBER.door.y + IN_FROM_THE_STATUE_DOOR.y,
    ),
    layer: CHAMBER.layer,
    ratsSlain: true,
  };
}

/** How far east of the shrine a seeded start at the lever puts the pair (#4586): off its mark. */
const EAST_OF_THE_SHRINE = 80;
/** Where the ghost stands by the lever: south-east of it, clear of the wall. */
const GHOST_BY_THE_LEVER = vec2(60, 50);
/** How near its post the ghost counts as there, and the lever is shown. */
const GHOST_THERE = 24;
/** Where the tutor waits for the lever: between it and the teleporter. */
const TUTOR_FOR_THE_LEVER = vec2(150, 300);
/** How near the teleporter's middle a body stood the frame before it was through. */
const TELEPORTER_REACH = 60;
/** How near the teleporter's exit a body stands once through. */
const EXIT_REACH = 40;
/** Where the tutor waits once through: north of the exit, off the teleporter's floor. */
const TUTOR_PAST_THE_EXIT = vec2(0, -70);

/**
 * The hall's hidden lever and its teleporter (#4586, study §4): the lever
 * by the north wall at the shrine end, shown once the hall is blessed;
 * pulled, it lights the teleporter in the far south-west corner, and the
 * dead on the hall's floor rise.
 */
export interface CanyonLever {
  readonly layer: number;
  /** The switch's map id, as `revealSwitch` takes it. */
  readonly id: string;
  /** What a body targets to pull it, and where it stands. */
  readonly targetId: string;
  readonly lever: Vec2;
  /** Where the ghost stands beside it. */
  readonly ghostPost: Vec2;
  /** The teleporter's map id, and the middle of its floor. */
  readonly teleporterId: string;
  readonly teleporter: Vec2;
  /** Where it puts whoever steps in. */
  readonly exit: Vec2;
  /**
   * The fallen bodies on the hall's floor the band rises from, one each:
   * nearest the teleporter first, so the band rises on the way out.
   */
  readonly fallen: readonly Vec2[];
}

export const LEVER: CanyonLever = ((): CanyonLever => {
  const map = TUTORIAL_CANYON;
  const teleport = map.teleports?.[0];
  const lever = map.switches?.find(
    ({ targets }) => teleport !== undefined && targets.includes(teleport.id),
  );
  if (teleport === undefined || lever === undefined) {
    throw new Error(`${map.id}: no lever and teleporter for the holy hall`);
  }
  const middle = polygonCentre(shapeVertices(teleport.from.area));
  return {
    layer: lever.layer,
    id: lever.id,
    targetId: switchTargetId(lever.id),
    lever: lever.position,
    ghostPost: vec2(
      lever.position.x + GHOST_BY_THE_LEVER.x,
      lever.position.y + GHOST_BY_THE_LEVER.y,
    ),
    teleporterId: teleport.id,
    teleporter: middle,
    exit: teleport.to.position,
    fallen: map.decor
      .filter(({ kind, layer }) => kind === "fallen-body" && layer === lever.layer)
      .map(({ at }) => at)
      .sort(
        (a, b) =>
          Math.hypot(a.x - middle.x, a.y - middle.y) - Math.hypot(b.x - middle.x, b.y - middle.y),
      ),
  };
})();

/** Whether the hall's teleporter is lit (#4586): its lever has been pulled. */
export function teleporterOn(simulation: MatchSimulation): boolean {
  return simulation.teleports.find(({ id }) => id === LEVER.teleporterId)?.on === true;
}

/** Whether the hall's lever is there to see and pull (#4581): the ghost has come to it. */
export function leverShown(simulation: MatchSimulation): boolean {
  return simulation.switches.find(({ id }) => id === LEVER.id)?.shown === true;
}

/**
 * The canyon entered at the lever (#3383, #4586), which only an e2e
 * build's seeded start does: the pair in the holy hall beside its shrine,
 * the relic on it.
 */
export function leverStart(): CanyonStart {
  return {
    position: vec2(CHAMBER.shrineAt.x + EAST_OF_THE_SHRINE, CHAMBER.shrineAt.y),
    layer: CHAMBER.layer,
    ratsSlain: true,
  };
}

/**
 * Whether `id` went through the hall's teleporter (#4586): it stood on its
 * floor the frame before and by its exit now. Stateful: one per body, read
 * once a frame.
 */
export function teleporterWatch(id: string): (simulation: MatchSimulation) => boolean {
  let before: Vec2 | undefined;
  return (simulation) => {
    const at = simulation.get(id)?.position;
    const went =
      at !== undefined &&
      before !== undefined &&
      Math.hypot(before.x - LEVER.teleporter.x, before.y - LEVER.teleporter.y) <=
        TELEPORTER_REACH &&
      Math.hypot(at.x - LEVER.exit.x, at.y - LEVER.exit.y) <= EXIT_REACH;
    before = at;
    return went;
  };
}

/** The ghost, the tutor and the band at the hall's lever (#4586), stepped once a frame. */
export interface LeverTutor {
  readonly step: () => void;
}

/**
 * The hall's lever (#4586): the ghost runs to it, and once there the
 * lever is shown; the tutor waits by it. Pulled, the teleporter lights
 * and the band rises from the fallen on the floor, once; the tutor walks
 * into the teleporter, and waits by its exit. A lever pulled again after
 * darkens it, so the tutor pulls it back on: once lit, it stays so.
 */
export function leverTutor(simulation: MatchSimulation): LeverTutor {
  const ghost = simulation.get(GHOST_ID);
  // It runs: its post moved to the lever, it walks there as a guard walks home.
  if (ghost !== undefined) {
    simulation.remove(GHOST_ID);
    simulation.add(ghostAt(ghost.position, LEVER.ghostPost));
  }
  let risen = false;
  let relighting = false;
  let through = false;
  const tutorThrough = teleporterWatch(TUTOR_ID);
  const toTeleporter = (): void => {
    simulation.walkTo(TUTOR_ID, LEVER.teleporter, LEVER.layer);
  };
  simulation.walkTo(
    TUTOR_ID,
    vec2(LEVER.lever.x + TUTOR_FOR_THE_LEVER.x, LEVER.lever.y + TUTOR_FOR_THE_LEVER.y),
    LEVER.layer,
  );
  return {
    step: () => {
      const at = simulation.get(GHOST_ID)?.position;
      if (
        !leverShown(simulation) &&
        at !== undefined &&
        Math.hypot(at.x - LEVER.ghostPost.x, at.y - LEVER.ghostPost.y) <= GHOST_THERE
      ) {
        simulation.revealSwitch(LEVER.id);
      }
      const on = teleporterOn(simulation);
      if (!risen && on) {
        risen = true;
        for (const spec of minionBand(LEVER.fallen, LEVER.layer, TUTOR_ID)) {
          simulation.add(spec);
        }
        toTeleporter();
      }
      // Asked again while it is dark and the tutor is not on its way: a
      // lever still cooling down from the player's pull refuses it.
      if (risen && !on && simulation.get(TUTOR_ID)?.interact === undefined) {
        relighting = true;
        simulation.requestAttack(TUTOR_ID, LEVER.targetId);
      } else if (relighting && on) {
        relighting = false;
        if (!through) {
          toTeleporter();
        }
      }
      if (!through && tutorThrough(simulation)) {
        through = true;
        simulation.walkTo(
          TUTOR_ID,
          vec2(LEVER.exit.x + TUTOR_PAST_THE_EXIT.x, LEVER.exit.y + TUTOR_PAST_THE_EXIT.y),
          LEVER.layer,
        );
      }
    },
  };
}
