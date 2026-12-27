import {
  BOT_REACTION,
  getSkill,
  isStatusId,
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
  RANGE_NATURE_RITUAL,
  STARTER_BUILDS,
  type PlayerBuild,
  loadoutOf,
  loadoutSpec,
  resolveLoadout,
  SKILLS_BY_ID,
  spawnFacing,
  type ParticipantSpec,
} from "@vibewars/game-core";
import { allWallSegments } from "@vibewars/game-maps/geometry";
import { mapMatchRules, mapSimulationFields } from "@vibewars/game-maps/match-fields";
import type { MapData } from "@vibewars/game-maps/schema";
import { packEmblem } from "@vibewars/game-protocol";
import { NO_GUILD, type CombatMessage } from "@vibewars/game-session";

import {
  KnockdownLengths,
  gateWalls,
  switchedStructure,
  toArenaSnapshot,
  toRenderableWall,
} from "../match-view.js";
import {
  hostMapOf,
  loadFileMap,
  mapAltarLayer,
  mapFlagField,
  mapRelicField,
  mapShrines,
  mapStructure,
} from "../net/maps.js";
import { createArenaViewport, type ArenaViewport } from "../render/arena-viewport.js";
import { showCombatFeedback } from "../render/combat-feedback.js";
import { groundRequest } from "../render/texture-pack/ground-request.js";
import { DEFAULT_STEP, NO_COVER, VIEW_STEPS, zoomFor } from "../render/camera-rig.js";
import {
  NO_PROFESSIONS,
  TICK_SECONDS,
  createLocalConnection,
  type LocalMatchConnection,
  type Professions,
} from "../training/local-connection.js";
import { SPLASH_RULES } from "../ui/splash-fight.js";
import { CREATURE_DRAWN_RADIUS } from "../render/creature-shape.js";
import type {
  ArenaSnapshot,
  RenderableActor,
  RenderableGroundEffect,
} from "../render/arena-snapshot.js";
import { IMPACT_SECONDS } from "../render/body-impacts.js";
import { ownStatusesOf, SKILL_SIGNATURES } from "../render/skill-signatures.js";
import { SPIRIT_SHOOTERS } from "../render/spirit-bindings.js";
import { SPIRIT_KINDS } from "../render/spirit-vocab.js";
import { presetEmblem } from "../render/cape-shape.js";
import { cosmeticById, type CosmeticEntry } from "../cosmetics/catalog.js";
import { environment2 } from "../render/environment/env2.js";
import { interpretMap } from "../render/environment/composition/map-interpretation.js";
import { liftAt } from "../render/layer-surfaces.js";
import { bucketFacing, type StackPose } from "../render/sprite-stack.js";
import { drawsObjective, fightFrame, fullFrame, type FightFrame } from "./fight-frame.js";
import { BENCH_SCENES, DIAGRAM_SCENES, type DiagramScene } from "./diagram-scenes.js";
import {
  FOUR_HEADINGS,
  parseLookId,
  sheetLayout,
  type SheetPose,
  type SheetTeam,
} from "./character-sheet.js";

/** The scene `?scene=<id>` names, or undefined for none: an unknown id does nothing. */
export function sceneNamed(id: string | null): DiagramScene | undefined {
  return [...DIAGRAM_SCENES, ...BENCH_SCENES].find((scene) => scene.id === id);
}

/** What the sim needs of a scene: its bodies, and the professions each shows. */
export interface SceneSetup {
  readonly participants: readonly ParticipantSpec[];
  readonly professions: ReadonlyMap<string, Professions>;
}

/**
 * The scene's actors as idle participants, each on a starter build of its
 * profession (the first that has it as primary). Pure: no DOM, no map.
 */
export function sceneSetup(scene: DiagramScene): SceneSetup {
  const professions = new Map<string, Professions>();
  const participants = scene.actors.map((actor, index) => {
    const build = STARTER_BUILDS.find((each) => each.primaryProfession === actor.profession);
    if (build === undefined) {
      throw new Error(`scene ${scene.id}: no starter build for ${actor.profession}`);
    }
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
    const id = `scene-${String(index)}`;
    professions.set(id, {
      primary: loadout.primaryProfession,
      secondary:
        actor.secondary === undefined
          ? loadout.secondaryProfession
          : actor.secondary === "none"
            ? undefined
            : actor.secondary,
    });
    return {
      id,
      team: actor.team,
      skillBar: loadout.skillBar,
      ...loadoutSpec(resolved),
      spawn: { x: actor.x, y: actor.y },
      ...(actor.layer === undefined ? {} : { layer: actor.layer }),
      facing: actor.team === 0 ? 0 : Math.PI,
    } satisfies ParticipantSpec;
  });
  return { participants, professions };
}

/**
 * `snapshot` with `scene`'s creatures standing in it (#4171): each its
 * first body's shape, as its look, at its place. The simulation has no
 * way to stand a creature anywhere without its skill.
 */
export function withCreatures(snapshot: ArenaSnapshot, scene: DiagramScene): ArenaSnapshot {
  const [body] = snapshot.actors;
  if (body === undefined) {
    return snapshot;
  }
  const creatures = scene.creatures.map((creature, index) => ({
    ...body,
    id: `scene-creature-${String(index)}`,
    name: "",
    position: { x: creature.x, y: creature.y },
    facing: creature.team === 0 ? 0 : Math.PI,
    team: creature.team === 0 ? ("ally" as const) : ("enemy" as const),
    profession: undefined,
    creatureLook: creature.look,
    radius: CREATURE_DRAWN_RADIUS[creature.look],
    cape: undefined,
    weaponId: undefined,
    offhandId: undefined,
  }));
  return { ...snapshot, actors: [...snapshot.actors, ...creatures] };
}

/** `?spirits`' body: a crowd creature among the first of `SPIRIT_KINDS` stands as the spirit of its kind (#5511, #5570). */
function bound(actor: RenderableActor, kinds: readonly string[]): RenderableActor {
  const index = Number(actor.id.replace("scene-creature-", ""));
  const skillId = actor.id.startsWith("scene-creature-") ? kinds[index] : undefined;
  return skillId === undefined
    ? actor
    : {
        ...actor,
        creatureLook: "binding-spirit",
        creatureSkillId: skillId,
        radius: CREATURE_DRAWN_RADIUS["binding-spirit"],
      };
}

/**
 * `scene` on another floor (#5607): `&map=id&cx=x&cy=y` moves its camera there,
 * `&zoom=z` sets its zoom, and every body moves with the camera; `&lift=px` raises the camera
 * alone, for bodies a deck lifts. `&tight=k` draws the actors' columns together to `k` of their
 * spacing, down to a blow's reach (#5852).
 */
function onMapAsked(scene: DiagramScene, query: URLSearchParams): DiagramScene {
  const map = query.get("map");
  if (map === null) {
    return scene;
  }
  const x = Number(query.get("cx") ?? scene.camera.x);
  const y = Number(query.get("cy") ?? scene.camera.y);
  const dx = x - scene.camera.x;
  const dy = y - scene.camera.y;
  const tight = Number(query.get("tight") ?? 1);
  return {
    ...scene,
    map,
    camera: {
      ...scene.camera,
      x,
      y: y + Number(query.get("lift") ?? 0),
      zoom: Number(query.get("zoom") ?? scene.camera.zoom),
    },
    actors: scene.actors.map((actor) => ({
      ...actor,
      x: x + (actor.x - scene.camera.x) * tight,
      y: actor.y + dy,
    })),
    creatures: scene.creatures.map((creature) => ({
      ...creature,
      x: creature.x + dx,
      y: creature.y + dy,
    })),
  };
}

/** `?rituals`' body: a crowd creature among the first of `kinds` stands as the nature spirit of its ritual (#5607). */
function planted(actor: RenderableActor, kinds: readonly string[]): RenderableActor {
  const index = Number(actor.id.replace("scene-creature-", ""));
  const skillId = actor.id.startsWith("scene-creature-") ? kinds[index] : undefined;
  return skillId === undefined
    ? actor
    : {
        ...actor,
        creatureLook: "nature-spirit",
        creatureSkillId: skillId,
        radius: CREATURE_DRAWN_RADIUS["nature-spirit"],
        auraRadius: RANGE_NATURE_RITUAL,
      };
}

declare global {
  interface Window {
    __sceneReady?: boolean;
    __mapShot?: MapShotHook;
    __characterSheet?: CharacterSheetHook;
  }
}

/** A map drawn by the game's own renderer, its sim never stepping. */
interface MountedMap {
  readonly viewport: ArenaViewport;
  readonly width: number;
  readonly height: number;
  /** The sim, as a match's connection: a fight steps it. */
  readonly connection: LocalMatchConnection;
  /** The map's ground layer, for its combat feedback. */
  readonly ground: number;
  /** The sim's frame as it stands, as the renderer draws it. */
  readonly snapshot: () => ArenaSnapshot;
}

/**
 * Map `file`'s sim with `setup`'s bodies on it, as a match's connection,
 * at tick 0. A `fight` plays the map's own match rules and objectives.
 */
function localMatch(
  file: MapData,
  seed: string,
  { participants, professions }: SceneSetup,
  fight: boolean,
): LocalMatchConnection {
  const map = hostMapOf(file);
  const teamCount = map.descriptor.teamCount;
  // A fight plays the map's own match, its objectives and their guards in it.
  const simulation = new MatchSimulation(
    fight
      ? {
          seed,
          ruleset: RULESET,
          matchRules: mapMatchRules(file, file.mode),
          teamCount,
          ...mapSimulationFields(file, teamCount),
          participants: [...participants],
        }
      : {
          seed,
          ruleset: RULESET,
          matchRules: SPLASH_RULES,
          teamCount,
          walls: map.walls,
          gates: map.gates,
          switches: map.switches,
          teleports: map.teleports,
          breakables: map.breakables,
          switchedDecks: map.switchedDecks,
          bounds: map.bounds,
          layers: map.layers,
          zones: map.zones,
          participants: [...participants],
        },
  );
  return createLocalConnection({
    simulation,
    selfId: "scene-nobody",
    map: map.descriptor,
    nameOf: () => "",
    guildOf: () => NO_GUILD,
    professionsOf: (id) => professions.get(id) ?? NO_PROFESSIONS,
  });
}

/**
 * Mounts map `mapId` into `parent` with `setup`'s bodies standing on it,
 * its ground and zones loaded. Local, no network; the menus are hidden.
 * A `fight` plays the map's own match rules, with its objectives drawn.
 */
async function mountMap(
  parent: HTMLElement,
  mapId: string,
  seed: string,
  { participants, professions }: SceneSetup,
  fight = false,
): Promise<MountedMap> {
  const file = await loadFileMap(mapId);
  if (file === undefined) {
    throw new Error(`${seed}: no map ${mapId}`);
  }
  const map = hostMapOf(file);
  const teamCount = map.descriptor.teamCount;
  const connection = localMatch(file, seed, { participants, professions }, fight);
  // Nothing but the map in the frame: the menus' room goes to the viewport.
  document.querySelector<HTMLElement>("#screens")?.style.setProperty("display", "none");
  document.querySelector<HTMLElement>("#topbar")?.style.setProperty("display", "none");
  const viewport = await createArenaViewport(parent);
  const {
    structure,
    wallLayers,
    wallRocks,
    gateLayers,
    gateLooks,
    switchTargets,
    breakableTargets,
    breakableStatues,
  } = mapStructure(map.descriptor.id);
  // Gates, levers and breakable walls drawn as the match starts: shut, up, whole.
  const blocking = gateWalls(
    map.descriptor.gates,
    gateLayers,
    gateLooks,
    map.descriptor.walls.map((wall, at) =>
      toRenderableWall(wall, wallLayers[at] ?? 0, wallRocks[at]),
    ),
    allWallSegments(map.descriptor.walls),
    map.descriptor.breakables,
  );
  const gated = {
    ...map.descriptor,
    gateLayers,
    gateLooks,
    switchTargets,
    breakableTargets,
    breakableStatues,
  };
  viewport.setArenaBounds(map.descriptor.width, map.descriptor.height);
  await viewport.scene.loadGround(groundRequest(map.descriptor.id, structure));
  // A still shot is taken with its zones' materials (#4311), which come after its stone.
  await viewport.scene.zonesLoaded();
  const knockdowns = new KnockdownLengths();
  const standing = switchedStructure(structure);
  return {
    viewport,
    width: map.descriptor.width,
    height: map.descriptor.height,
    connection,
    ground: structure.ground,
    snapshot: () => {
      const match = connection.getSnapshot();
      return toArenaSnapshot(
        match,
        knockdowns,
        blocking(match.gates, match.breakables).walls,
        fight ? mapShrines(mapId, teamCount) : [],
        fight ? mapFlagField(mapId) : undefined,
        fight ? mapRelicField(mapId, teamCount) : undefined,
        fight ? mapAltarLayer(mapId) : undefined,
        gated,
        fight ? standing(match.decks) : structure,
      );
    },
  };
}

/**
 * Draws `scene` into `parent` once, from the game's own renderer, and sets
 * `window.__sceneReady` when the frame is on screen. Local, no network;
 * the sim never steps. A bench scene draws on, and with `?discs` its
 * creatures stay discs, the bench's yardstick for their figures (#4171).
 * With `?sparks`, a skill hurts one of its bodies every frame, every
 * fourth a critical hit, in turn: a team fight's sparks at their busiest
 * (#4659). With `?fire`, a Fire Magic signature strike lands every frame,
 * each skill in turn, on a body and the two beside it, every other one as
 * an area: eight fire elementalists at their busiest (#5279);
 * `&firehits=<n>` lands each on a body and the `n - 1` after it, the first
 * targeted, and `&fireapplied=<id>,<id>` gives every hit those in place of
 * two conditions: a smash's Blind or Daze in a clump (#5574); `&firehealed`
 * gives every hit a heal, the body healed (#5616), and `&fireinterrupted`
 * interrupts every hit: board B's pin, beside another board (#5642);
 * `&fireremoved=<n>` gives every hit `n` conditions removed: a counted
 * cleanse, and `&fireevery=<s>` lands one every `s` seconds, not every
 * frame, so a single payoff reads alone (#5672). With
 * `?fireareas`, a signature area, pulse or ward, lies under every body,
 * each skill in turn, laid again as it runs out: their floors, pulses,
 * edges and aftermaths at once (#5280, #5299); `?fireareas=<id>,<id>` keeps
 * to those (#5318). With `?statuses`, every body wears three
 * signature statuses, in turn, put on again as they run out, and every
 * other body walks to and fro: their looks on a crowd, still and moving (#5293);
 * `&facings` turns them east, south, west and north in turn (#5616).
 * `?statuses=<status>,<status>,...` keeps to those, such as a three-status
 * stack (#5305); `&stack=<n>` wears up to `n` of them at once, not three,
 * such as a pet under all five calls (#5668). With `?locks`, Domination Magic's twelve (#5373) are cast
 * between the bodies in turn, seeded, through the combat feedback as real
 * play's messages are: interrupts that land, disables, Blackout's shutters,
 * the thieveries' borrowed panes, and flash lockouts on many bodies, so
 * about every other body wears a lock and a few wear two, an 8v8's worst.
 * `?locks=<id>,<id>` keeps to those skills; `flash` names the lockouts.
 * With `?statuses` and `&blocks`, a body blocks a swing every `BLOCK_EVERY` s and
 * every third is a miss, through the combat feedback, so the Protection
 * guards it wears flare as in a match (#5392). With `&turns`, a body turns a
 * blow every `TURN_EVERY` s, and each body as its statuses change over, so a
 * reversal it wears, or one just leaving, opens on its chest (#5394). With
 * `&spent=<skill>,<skill>,...`, each body's statuses end by those skills in
 * turn as they change over, a place left empty a run-out: `&spent=,<skill>`
 * is every other one (#5883).
 */
export async function showScene(parent: HTMLElement, given: DiagramScene): Promise<void> {
  const scene = onMapAsked(given, new URLSearchParams(window.location.search));
  const setup = sceneSetup(scene);
  const { viewport, snapshot, connection, ground } = await mountMap(
    parent,
    scene.map,
    `scene-${scene.id}`,
    setup,
  );
  viewport.scene.setFixedMarkers(scene.markers);
  if (scene.altHeld === true) {
    viewport.scene.setHeldBelow(() => true);
  }
  const live = BENCH_SCENES.some((bench) => bench.id === scene.id);
  const query = new URLSearchParams(window.location.search);
  viewport.scene.setCreatureFigures(!query.has("discs"));
  const sparks = live && query.has("sparks");
  const fire = live && query.has("fire");
  // `?fire=a,b` strikes with only those skills, `?fire` with every one.
  const firePicked = (query.get("fire") ?? "").split(",").filter((id) => id !== "");
  const fireSkills = Object.keys(SKILL_SIGNATURES).filter(
    (id) =>
      SKILL_SIGNATURES[id]?.impact !== undefined &&
      (firePicked.length === 0 || firePicked.includes(id)),
  );
  const fireHits = Number(query.get("firehits") ?? 3);
  const fireHealed = query.has("firehealed") ? 1 : 0;
  const fireInterrupted = query.has("fireinterrupted");
  const fireCritical = query.has("firecrit");
  // `?firefrom=n[,m]` strikes from the actor n (then m) after the target, a melee neighbour; else from across the crowd.
  const fireFrom = (query.get("firefrom") ?? "")
    .split(",")
    .filter((n) => n !== "")
    .map(Number);
  // `?firetarget=i` strikes actor i every time, rather than each in turn.
  const fireTarget = query.has("firetarget") ? Number(query.get("firetarget")) : undefined;
  const fireRemoved = Number(query.get("fireremoved") ?? 0);
  // `?firestance` takes a stance off each struck body every other strike; `?firedamage=n` lands n blows on the target,
  // `?firesplash=n` n on each body beside it.
  const fireStance = query.has("firestance");
  const fireDamage = query.has("firedamage") ? Number(query.get("firedamage")) : undefined;
  const fireSplash = query.has("firesplash") ? Number(query.get("firesplash")) : undefined;
  // `?firebeside=n[,m]` splashes the actors n (then m) after the target, in place of the next in the row.
  const fireBeside = (query.get("firebeside") ?? "")
    .split(",")
    .filter((n) => n !== "")
    .map(Number);
  // `?fireout` misses every other strike, out of its chain's sequence, through the match's feedback path.
  const fireOut = query.has("fireout");
  const fireEvery = Number(query.get("fireevery") ?? 0) * 1000;
  let firedAt = -Infinity;
  const fireApplied = query
    .get("fireapplied")
    ?.split(",")
    .filter((id) => id !== "");
  const fireAreas = live && query.has("fireareas");
  // `?fireareas=a,b` lays only those areas, `?fireareas` every one.
  const areasPicked = (query.get("fireareas") ?? "").split(",").filter((id) => id !== "");
  const areaSkills = Object.keys(SKILL_SIGNATURES).filter(
    (id) =>
      (SKILL_SIGNATURES[id]?.groundPulse !== undefined ||
        SKILL_SIGNATURES[id]?.groundAura !== undefined) &&
      (areasPicked.length === 0 || areasPicked.includes(id)),
  );
  const statusLooks = live && query.has("statuses");
  const picked =
    query
      .get("statuses")
      ?.split(",")
      .filter((id) => id !== "") ?? [];
  const signatureIds = Object.keys(SKILL_SIGNATURES).flatMap((id) => {
    const skill = getSkill(id);
    return SKILL_SIGNATURES[id]?.onBody === undefined || skill === undefined
      ? []
      : ownStatusesOf(skill).slice(0, 1);
  });
  const wornIds = wornIdsOf(picked, signatureIds);
  const facings = statusLooks && query.has("facings");
  const stack = Number(query.get("stack") ?? 3);
  const locks = live && query.has("locks");
  // `?locks=a,b` casts only those, `?locks` all twelve and the flash lockouts.
  const locksPicked = (query.get("locks") ?? "").split(",").filter((id) => id !== "");
  const lockSkills = LOCK_SKILLS.filter(
    (id) => locksPicked.length === 0 || locksPicked.includes(id),
  );
  const lockouts = locksPicked.length === 0 || locksPicked.includes("flash");
  const lockCaster = lockCasting(lockSkills, lockouts);
  // `?spirits` binds the crowd's first creatures as every kind in `SPIRIT_KINDS`, a payment landing
  // every frame, so their piles stand at the cap (#5511), and a shooter landing on a body with
  // every payoff at once (#5512).
  const spirits = live && query.has("spirits");
  const spiritKinds = Object.keys(SPIRIT_KINDS);
  const shooters = spiritKinds.flatMap((kind, index) => (SPIRIT_SHOOTERS.has(kind) ? [index] : []));
  let paid = 0;
  const blocks = statusLooks && query.has("blocks");
  let blockAt = 0;
  let blocked = 0;
  const turns = statusLooks && query.has("turns");
  let turnAt = 0;
  let turned = 0;
  const turnRounds: number[] = [];
  const spent = statusLooks ? (query.get("spent") ?? "").split(",") : [];
  const spentRounds: number[] = [];
  // `?pounces` lands board M's pet attacks (#5642): each of the seven by its own pet on its
  // own foe, from the west one round and the east the next, every frame through the match's
  // feedback path. In turn, Predator's Pounce heals its pet or finds it at full Health,
  // Disrupting Lunge cuts a cast or misses, and Enraged Lunge kills or not.
  // `?pounces=a,b` lands only those, in that order; `&foeview` is the foe's view: their pets
  // lunging on our row.
  // `?strikes` does the same with board N's seven (#5656): on a second pair of rounds Brutal
  // Strike kills and Bestial Mauling's pet Pounces its foe down first, then mauls it lying; the
  // enemy row's spare foes stand round Melandru's Assault's foe for its splash (three when it
  // lands alone, `?strikes=ranger.melandrus-assault`). `?strikes=a,b` lands only those.
  const strikes = live && query.has("strikes");
  const pounces = live && (query.has("pounces") || strikes);
  const pouncesPicked = (query.get(strikes ? "strikes" : "pounces") ?? "")
    .split(",")
    .filter((id) => id !== "");
  const pounceKinds =
    pouncesPicked.length > 0 ? pouncesPicked : strikes ? STRIKE_SKILLS : POUNCE_SKILLS;
  const foeView = pounces && query.has("foeview");
  const mauling = pounceKinds.indexOf("ranger.bestial-mauling");
  let pounceRound = -1;
  let pounceLanded = 0;
  let maulLed = false;
  // `?companions` casts board P's heals and raises (#5682): each of the four by its own Ranger
  // at its own pet, the pet west of her one round and east the next, through the match's
  // feedback path. On a second pair of rounds Comfort Animal raises its dead pet rather than
  // heal it, Companionship heals the pet rather than the Ranger, and Heal as One raises its dead
  // pet and heals the Ranger rather than heal both; Revive Animal always raises its own pet and
  // an ally's. `?companions=a,b` casts only those.
  const companions = live && query.has("companions");
  const companionsPicked = (query.get("companions") ?? "").split(",").filter((id) => id !== "");
  const companionKinds = companionsPicked.length > 0 ? companionsPicked : COMPANION_SKILLS;
  let companionRound = -1;
  let companionLanded = 0;
  // `?rituals` plants the crowd's first creatures as every ritual with a `spiritBody` (#5607). Each
  // `RITUAL_CYCLE` one leaves the snapshot and comes back (a plain end, then an arrival), every
  // other one killed first, a `death` layering its crack over the close; and a stag's Brambles
  // bleeds a body and its Quicksand drains one, in turn, through the match's feedback path. A
  // leaving Lacerate bursts as it goes, killed or not, under the Ranger (#5632).
  const rituals = live && query.has("rituals");
  // `?rituals=a,b` plants only those, in that order, `?rituals` every one (#5622).
  const ritualsPicked = (query.get("rituals") ?? "").split(",").filter((id) => id !== "");
  const ritualKinds =
    ritualsPicked.length > 0
      ? ritualsPicked
      : Object.keys(SKILL_SIGNATURES).filter(
          (id) => SKILL_SIGNATURES[id]?.spiritBody !== undefined,
        );
  let ritualRound = -1;
  let ritualPaid = 0;
  let hits = 0;
  let framesSince = -1;
  let base: ArenaSnapshot | undefined;
  const startedAt = performance.now();
  viewport.onFrame(() => {
    if (framesSince >= 0) {
      framesSince += 1;
      // A few frames after the snapshot, so the draw has reached the canvas.
      if (framesSince < 4) {
        return;
      }
      window.__sceneReady = true;
      if (!live) {
        viewport.hold();
      }
      if (sparks) {
        hits += 1;
        viewport.scene.addImpacts([
          {
            anchorId: `scene-${String(hits % setup.participants.length)}`,
            shape: "burst",
            colour: 0xff7b72,
            remainingSeconds: IMPACT_SECONDS,
            sparks: hits % 4 === 0 ? "critical" : "hit",
          },
        ]);
      }
      if (spirits) {
        paid += 1;
        viewport.scene.addSpiritPayments([
          {
            spiritId: `scene-creature-${String(paid % spiritKinds.length)}`,
            statusId: "shelter",
            amount: 60,
          },
        ]);
        const shooter = shooters[paid % shooters.length] ?? 0;
        const kind = spiritKinds[shooter] ?? "ritualist.pain";
        viewport.scene.addSpiritShot({
          spiritId: `scene-creature-${String(shooter)}`,
          kind,
          targetId: `scene-${String(paid % setup.participants.length)}`,
          damages: 2,
          blinded: true,
          interrupted: true,
          removed: true,
          knockedDown: true,
          drank: kind === "ritualist.bloodsong",
          stoleBack: kind === "ritualist.bloodsong",
          sacrifice: 0,
        });
      }
      if (fire && performance.now() - firedAt >= fireEvery) {
        firedAt = performance.now();
        hits += 1;
        const count = scene.actors.length;
        const target = fireTarget ?? hits % count;
        const at = scene.actors[target];
        const from = fireFrom[hits % Math.max(1, fireFrom.length)] ?? count / 2;
        const skillId = fireSkills[hits % fireSkills.length] ?? "elementalist.fireball";
        const casterId = `scene-${String((target + from) % count)}`;
        const out = fireOut && hits % 2 === 0;
        if (out) {
          const missed: LockEvent = {
            kind: "attack-missed",
            targetId: `scene-${String(target)}`,
            reason: "out-of-sequence",
          };
          const match = connection.getSnapshot();
          showCombatFeedback(viewport.scene, message(casterId, skillId, [missed]), match, ground, {
            floatingText: true,
          });
        }
        viewport.scene.addSignatureStrike({
          skillId,
          casterId,
          area: hits % 2 === 0 && at !== undefined ? { x: at.x, y: at.y, radius: 109 } : undefined,
          onCaster: false,
          hits: (out
            ? []
            : fireBeside.length > 0
              ? [target, ...fireBeside.map((n) => target + n)]
              : Array.from({ length: fireHits }, (_, index) => target + index)
          ).map((index) => ({
            id: `scene-${String(index % count)}`,
            damage:
              index === target
                ? (fireDamage ?? 1)
                : (fireSplash ?? (index === target + 1 && fireDamage === undefined ? 2 : 1)),
            burned: true,
            healed: fireHealed,
            healedFor: fireHealed,
            removed: fireRemoved,
            removedHexes: 0,
            removedEnchantments: 0,
            removedIds: fireStance && hits % 2 === 0 ? ["frenzy"] : [],
            healthLost: 0,
            energyLost: 0,
            energyGained: false,
            applied: fireApplied?.slice() ?? [
              SCENE_CONDITIONS[index % 4] ?? "poison",
              SCENE_CONDITIONS[(index + 1) % 4] ?? "poison",
            ],
            knocked: hits % 2 === 1,
            marked: false,
            interrupted: fireInterrupted,
            raised: false,
            targeted: index === target && (query.has("firehits") || fireBeside.length > 0),
            blocked: false,
            critical: fireCritical,
          })),
          energy: hits % 3 === 0,
          lengthened: false,
          burnSeconds: 3,
          casterPaid: 0,
          casterLost: false,
          casterApplied: [],
          casterRemoved: [],
          casterExpired: [],
          spentId: undefined,
          stepped: false,
          casterDown: false,
          fallen: [],
          bearerId: undefined,
        });
      }
      const clock = (performance.now() - startedAt) / 1000;
      if (locks && base !== undefined) {
        // The same path as a match's: each message through the combat feedback.
        const match = connection.getSnapshot();
        for (const message of lockCaster(base.actors, clock)) {
          showCombatFeedback(viewport.scene, message, match, ground, { floatingText: true });
        }
      }
      if (blocks && base !== undefined) {
        // A swing blocked, or every third missed, on a body in turn: the same path as a match's.
        const match = connection.getSnapshot();
        while (blockAt <= clock) {
          blockAt += BLOCK_EVERY;
          blocked += 1;
          const targetId = base.actors[(blocked * 5) % base.actors.length]?.id ?? "";
          const kind = blocked % 3 === 0 ? "attack-missed" : "attack-blocked";
          showCombatFeedback(viewport.scene, message("", "", [{ kind, targetId }]), match, ground, {
            floatingText: true,
          });
        }
      }
      if (turns && base !== undefined) {
        // A reversal spent, its heal in turn: on a body each beat, and on each as its statuses change over.
        const match = connection.getSnapshot();
        const turn = (targetId: string): void => {
          turned += 1;
          showCombatFeedback(
            viewport.scene,
            message("", "", turnOn(targetId, turned)),
            match,
            ground,
            { floatingText: true },
          );
        };
        base.actors.forEach((actor, index) => {
          const round = Math.floor((clock + index) / STATUS_SECONDS);
          if (round !== (turnRounds[index] ?? round)) {
            turn(actor.id);
          }
          turnRounds[index] = round;
        });
        while (turnAt <= clock) {
          turnAt += TURN_EVERY;
          turn(base.actors[(turned * 3) % base.actors.length]?.id ?? "");
        }
      }
      if (spent.some((id) => id !== "") && base !== undefined) {
        // Each body's statuses ended by a skill's message as they change over: the same path as a match's.
        const match = connection.getSnapshot();
        base.actors.forEach((actor, index) => {
          const round = Math.floor((clock + index) / STATUS_SECONDS);
          const skillId = spent[round % spent.length] ?? "";
          if (round !== (spentRounds[index] ?? round) && skillId !== "") {
            const ends = wornIds.filter(isStatusId).map((statusId): LockEvent => ({
              kind: "status-expired",
              targetId: actor.id,
              statusId,
            }));
            showCombatFeedback(viewport.scene, message(actor.id, skillId, ends), match, ground, {
              floatingText: true,
            });
          }
          spentRounds[index] = round;
        });
      }
      let actors = base?.actors;
      if (rituals && base !== undefined) {
        actors = ritualBeat(base.actors, clock, ritualKinds);
        const round = Math.floor(clock / RITUAL_CYCLE);
        const into = clock - round * RITUAL_CYCLE;
        const match = connection.getSnapshot();
        const feedback = (casterId: string, skillId: string, events: LockEvent[]): void => {
          showCombatFeedback(viewport.scene, message(casterId, skillId, events), match, ground, {
            floatingText: true,
          });
        };
        if (round !== ritualRound && into >= RITUAL_GONE) {
          ritualRound = round;
          if (round % 2 === 1) {
            feedback("", "", [
              { kind: "death", targetId: `scene-creature-${String(round % ritualKinds.length)}` },
            ]);
          }
          if (ritualKinds[round % ritualKinds.length] === "ranger.lacerate") {
            const ranger = base.actors[RITUAL_RANGER]?.id ?? "";
            feedback(ranger, "ranger.lacerate", lacerateBurst(base.actors, ranger));
          }
        }
        while (ritualPaid * RITUAL_PAY <= clock) {
          const beat = ritualPaid % RITUAL_PAYOFFS.length;
          ritualPaid += 1;
          const [skillId, index, times, kills] = RITUAL_PAYOFFS[beat] ?? ["ranger.brambles", 1, 1];
          const planted = ritualKinds.indexOf(skillId);
          if (planted < 0) {
            continue;
          }
          const stag = `scene-creature-${String(planted)}`;
          const targetId = base.actors[index]?.id ?? "";
          for (let paid = 0; paid < times; paid += 1) {
            feedback(
              stag,
              skillId,
              ritualPayoff(skillId, targetId, base.actors[index + 1]?.id ?? "", kills === true),
            );
          }
        }
      }
      if (pounces && base !== undefined) {
        const centre = { x: scene.camera.x, y: scene.camera.y + POUNCE_DROP };
        actors = pounceBeat(actors ?? base.actors, clock, pounceKinds, centre, foeView);
        const round = Math.floor(clock / POUNCE_CYCLE);
        if (round !== pounceRound) {
          pounceRound = round;
          pounceLanded = 0;
          maulLed = false;
        }
        const into = clock - round * POUNCE_CYCLE;
        const match = connection.getSnapshot();
        if (
          mauling >= 0 &&
          !maulLed &&
          secondRound(round) &&
          POUNCE_AT + mauling * POUNCE_APART - MAUL_LEAD <= into
        ) {
          // Board M's Pounce first, its own message: the knock ring under the falling foe.
          showCombatFeedback(
            viewport.scene,
            message(
              `scene-creature-${String(mauling)}`,
              "ranger.pounce",
              pounceEvents("ranger.pounce", mauling, true, pounceKinds),
            ),
            match,
            ground,
            { floatingText: true },
          );
          maulLed = true;
        }
        while (
          pounceLanded < pounceKinds.length &&
          POUNCE_AT + pounceLanded * POUNCE_APART <= into
        ) {
          const skillId = pounceKinds[pounceLanded] ?? "ranger.pounce";
          const events = pounceEvents(skillId, pounceLanded, secondRound(round), pounceKinds);
          showCombatFeedback(
            viewport.scene,
            message(`scene-creature-${String(pounceLanded)}`, skillId, events),
            match,
            ground,
            { floatingText: true },
          );
          pounceLanded += 1;
        }
      }
      if (companions && base !== undefined) {
        const centre = { x: scene.camera.x, y: scene.camera.y + POUNCE_DROP };
        actors = companionBeat(actors ?? base.actors, clock, companionKinds, centre);
        const round = Math.floor(clock / COMPANION_CYCLE);
        if (round !== companionRound) {
          companionRound = round;
          companionLanded = 0;
        }
        const into = clock - round * COMPANION_CYCLE;
        const match = connection.getSnapshot();
        while (
          companionLanded < companionKinds.length &&
          companionLands(companionKinds, companionLanded) <= into
        ) {
          const skillId = companionKinds[companionLanded] ?? "ranger.comfort-animal";
          showCombatFeedback(
            viewport.scene,
            message(
              `scene-${String(POUNCE_FOES + companionLanded)}`,
              skillId,
              companionEvents(skillId, companionLanded, secondRound(round), companionKinds),
            ),
            match,
            ground,
            { floatingText: true },
          );
          companionLanded += 1;
        }
      }
      if (
        (fireAreas || statusLooks || locks || rituals || pounces || companions) &&
        base !== undefined &&
        actors !== undefined
      ) {
        viewport.scene.setSnapshot({
          ...base,
          clock,
          groundEffects: fireAreas
            ? scene.actors.map((at, index) => fireArea(areaSkills, index, at, clock))
            : base.groundEffects,
          actors: statusLooks
            ? actors.map((actor, index) => wearing(actor, wornIds, index, clock, facings, stack))
            : actors,
        });
      }
      return;
    }
    viewport.setCamera({ ...scene.camera, targetZoom: scene.camera.zoom }, NO_COVER);
    base = withCreatures(snapshot(), scene);
    if (spirits) {
      base = { ...base, actors: base.actors.map((actor) => bound(actor, spiritKinds)) };
    }
    if (rituals) {
      base = { ...base, actors: base.actors.map((actor) => planted(actor, ritualKinds)) };
    }
    // `&layer=n` stands every body on that layer: a deck's floor (#5607).
    const layer = query.get("layer");
    if (layer !== null) {
      base = { ...base, actors: base.actors.map((actor) => ({ ...actor, layer: Number(layer) })) };
    }
    viewport.scene.setSnapshot(base);
    framesSince = 0;
  });
}

/** `?locks`' skills: Domination Magic's interrupts, disables and thieveries (#5373). */
const LOCK_SKILLS: readonly string[] = [
  "mesmer.power-leak",
  "mesmer.power-lock",
  "mesmer.power-block",
  "mesmer.complicate",
  "mesmer.blackout",
  "mesmer.psychic-distraction",
  "mesmer.signet-of-distraction",
  "mesmer.chaos-storm",
  "mesmer.hex-breaker",
  "mesmer.arcane-thievery",
  "mesmer.arcane-larceny",
  "mesmer.simple-thievery",
];
/** Skills a foe's bar might hold, to be disabled. */
const BAR_SKILLS: readonly string[] = [
  "elementalist.fireball",
  "monk.orison-of-healing",
  "necromancer.vampiric-touch",
  "elementalist.mind-burn",
  "monk.heal-other",
  "elementalist.shock",
  "monk.word-of-healing",
  "necromancer.spoil-victor",
];
/** Flash skills, whose use disables the user's other flash skills for about a second. */
const FLASH_SKILLS: readonly string[] = [...SKILLS_BY_ID.values()]
  .filter((skill) => skill.flash && skill.profession !== "mesmer")
  .map((skill) => skill.id);
/** How often a Domination skill is cast, s per body, and a flash lockout lands, s. */
const LOCK_EVERY = 16;
const LOCKOUT_EVERY = 0.25;
/**
 * `?rituals`' payoffs in turn (#5607): the skill, the body it lands on by index (an ally
 * and a foe knocked down, a foe casting, an ally swinging, two standing clear of the
 * crowd scene's block), how many messages at once, and whether it kills the body beside.
 */
const RITUAL_PAYOFFS: readonly (readonly [string, number, number, boolean?])[] = [
  ["ranger.brambles", 1, 1],
  ["ranger.quicksand", 9, 1],
  ["ranger.brambles", 10, 1],
  ["ranger.quicksand", 3, 2],
  ["ranger.famine", 9, 1],
  ["ranger.pestilence", 3, 1],
  ["ranger.famine", 1, 1],
  ["ranger.pestilence", 9, 1],
  ["ranger.predatory-season", 13, 1],
  ["ranger.edge-of-extinction", 3, 1],
  ["ranger.predatory-season", 3, 1],
  ["ranger.edge-of-extinction", 12, 1, true],
];

/** `?rituals`' Ranger, by index: the ally who plants, Lacerate's caster (#5632). */
const RITUAL_RANGER = 2;
/** The bodies Lacerate's burst bleeds, by index: the knocked ally Brambles bled, and a foe clear of the block. */
const LACERATE_BLED: readonly number[] = [1, 12];
/** The foe a Toxicity stag stands over, Poisoned, by index: nothing of ours on it (#5632). */
const RITUAL_POISONED = 14;

/** Lacerate's burst as the server sends it (#5632): a bleed on each body beside, and the Ranger's own. */
function lacerateBurst(bodies: readonly RenderableActor[], rangerId: string): LockEvent[] {
  return [...LACERATE_BLED.map((index) => bodies[index]?.id ?? ""), rangerId].map((id) => ({
    kind: "status-applied",
    targetId: id,
    statusId: "bleeding",
    durationSeconds: 10,
  }));
}

/**
 * One `?rituals` payoff's events: Brambles' bleed, Quicksand's drain, Famine's 60 on an
 * emptied bearer (#5623) and Pestilence's catch on two sick bodies beside a corpse;
 * Predatory Season's feed on one attacker, Edge of Extinction's cull on two bodies side
 * by side, the second killed when `kills` (#5632).
 */
function ritualPayoff(
  skillId: string,
  targetId: string,
  besideId: string,
  kills: boolean,
): LockEvent[] {
  switch (skillId) {
    case "ranger.brambles":
      return [
        { kind: "damage", targetId, amount: 5, unreduced: 5, critical: false },
        { kind: "status-applied", targetId, statusId: "bleeding", durationSeconds: 17 },
      ];
    case "ranger.famine":
      return [{ kind: "damage", targetId, amount: 60, unreduced: 60, critical: false }];
    case "ranger.predatory-season":
      return [{ kind: "heal", targetId, amount: 5 }];
    case "ranger.edge-of-extinction":
      return [
        ...[targetId, besideId].map((id): LockEvent => ({
          kind: "damage",
          targetId: id,
          amount: 43,
          unreduced: 43,
          critical: false,
        })),
        ...(kills ? [{ kind: "death" as const, targetId: besideId }] : []),
      ];
    case "ranger.pestilence":
      return [targetId, besideId].map((id) => ({
        kind: "status-applied",
        targetId: id,
        statusId: "poison",
        durationSeconds: 15,
      }));
    default:
      return [{ kind: "energy-loss", targetId, amount: 1 }];
  }
}

/**
 * `?rituals`' bodies at `clock` (#5607): each stag faces its own quarter, the Ranger plants
 * each cycle, the payoffs' bodies lie, cast and swing, the stack body bleeds and a foe is
 * Poisoned (#5632), and one stag leaves at
 * `RITUAL_GONE`: back at `RITUAL_BACK` after a killed or plain end, or, every other cycle,
 * replaced by a new stag of its ritual 24 u beside it for the rest of the cycle.
 */
function ritualBeat(
  bodies: readonly RenderableActor[],
  clock: number,
  kinds: readonly string[],
): RenderableActor[] {
  const round = Math.floor(clock / RITUAL_CYCLE);
  const into = clock - round * RITUAL_CYCLE;
  const leaving = `scene-creature-${String(round % kinds.length)}`;
  const replaced = round % 2 === 0;
  const cast = (elapsed: number, total: number): { elapsed: number; total: number } => ({
    elapsed: elapsed % total,
    total,
  });
  const out: RenderableActor[] = [];
  for (const [index, actor] of bodies.entries()) {
    const kind =
      actor.creatureLook === "nature-spirit" ? kinds.indexOf(actor.creatureSkillId ?? "") : -1;
    const body: RenderableActor =
      kind >= 0
        ? { ...actor, facing: (kind % 4) * (Math.PI / 2) }
        : actor.profession === "ranger" && actor.team === "ally"
          ? {
              ...actor,
              spellCast:
                into < RITUAL_CAST
                  ? { skillId: kinds[round % kinds.length] ?? "", ...cast(into, RITUAL_CAST) }
                  : undefined,
            }
          : index === 1 || index === 10
            ? {
                ...actor,
                knockedDown: true,
                knockdownRemaining: 1,
                knockdownTotal: 2,
                conditionCues: index === 1 ? ["bleeding"] : actor.conditionCues,
              }
            : index === 9
              ? { ...actor, spellCast: { skillId: "elementalist.fireball", ...cast(clock, 2) } }
              : index === 3
                ? { ...actor, attackCast: cast(clock, 1.33) }
                : index === RITUAL_POISONED
                  ? { ...actor, conditionCues: ["poisoned"] }
                  : actor;
    const away = into >= RITUAL_GONE && (replaced || into < RITUAL_BACK);
    if (actor.id !== leaving || !away) {
      out.push(body);
    }
    if (actor.id === leaving && away && replaced) {
      out.push({
        ...body,
        id: `${actor.id}-r${String(round)}`,
        position: { x: actor.position.x + 24, y: actor.position.y },
      });
    }
  }
  return out;
}

/** `?rituals`' cycle, s: a stag leaves at `RITUAL_GONE` and is back at `RITUAL_BACK`; a payoff each `RITUAL_PAY` (#5607). */
const RITUAL_CYCLE = 3;
const RITUAL_GONE = 1.6;
const RITUAL_BACK = 2.2;
const RITUAL_PAY = 0.8;
/** How long `?rituals`' Ranger plants for, s: a nature ritual's 2 s cast. */
const RITUAL_CAST = 2;

/** `?companions`' skills (#5682): board P's heals and raises, and each one's cast, s. */
const COMPANION_SKILLS: readonly string[] = [
  "ranger.comfort-animal",
  "ranger.revive-animal",
  "ranger.companionship",
  "ranger.heal-as-one",
];
const COMPANION_CASTS: Readonly<Record<string, number>> = {
  "ranger.comfort-animal": 1,
  "ranger.revive-animal": 0.25,
  "ranger.companionship": 2,
  "ranger.heal-as-one": 1,
};
/** `?companions`' cycle, s, when the first cast starts, s in, how far apart the next start, s, and how far apart each pair stands, px. */
const COMPANION_CYCLE = 4.5;
const COMPANION_AT = 0.3;
const COMPANION_APART = 0.15;
const COMPANION_PAIRS = 110;

/** When pair `pair` of `kinds` starts its cast, s into the round. */
function companionStarts(pair: number): number {
  return COMPANION_AT + pair * COMPANION_APART;
}

/** When pair `pair`'s cast of `kinds` lands, s into the round. */
function companionLands(kinds: readonly string[], pair: number): number {
  return companionStarts(pair) + (COMPANION_CASTS[kinds[pair] ?? ""] ?? 1);
}

/** Whether pair `pair`'s pet lies dead until its cast lands on a round's `second` case. */
function companionDown(skillId: string, second: boolean): boolean {
  return (
    skillId === "ranger.revive-animal" ||
    (second && (skillId === "ranger.comfort-animal" || skillId === "ranger.heal-as-one"))
  );
}

/** Whether a `skillId` pair's Ranger (`ranger`) or pet stands hurt until its cast lands on a round's `second` case. */
function companionHurt(skillId: string, second: boolean, ranger: boolean): boolean {
  switch (skillId) {
    case "ranger.comfort-animal":
      return !ranger && !second;
    case "ranger.companionship":
      return ranger !== second;
    case "ranger.heal-as-one":
      return ranger || !second;
    default:
      return false;
  }
}

/** A hurt `?companions` body's health: two fifths of its `maxHealth`. */
function companionWounded(actor: RenderableActor): number {
  return Math.round(actor.maxHealth * 0.4);
}

/**
 * `?companions`' bodies at `clock` (#5682): each of `kinds` a pair, an enemy-row body standing
 * as an allied Ranger casting it and a crowd creature as her pet beside her, west of her on even
 * rounds and east on odd ones, facing each other, in one row under the camera's `centre`. A pet
 * the cast raises lies dead until it lands; Revive Animal's pair has a second pet, an ally's,
 * on her other side, dead too. The other creatures are gone.
 */
function companionBeat(
  bodies: readonly RenderableActor[],
  clock: number,
  kinds: readonly string[],
  centre: { readonly x: number; readonly y: number },
): RenderableActor[] {
  const round = Math.floor(clock / COMPANION_CYCLE);
  const into = clock - round * COMPANION_CYCLE;
  const side = round % 2 === 0 ? -1 : 1;
  const second = secondRound(round);
  const revived = kinds.indexOf("ranger.revive-animal");
  const pairAt = (pair: number): number =>
    centre.x + (pair - (kinds.length - 1) / 2) * COMPANION_PAIRS;
  const out: RenderableActor[] = [];
  for (const [index, actor] of bodies.entries()) {
    const creature = actor.id.startsWith("scene-creature-")
      ? Number(actor.id.replace("scene-creature-", ""))
      : -1;
    if (creature >= 0) {
      const spare = creature === kinds.length && revived >= 0;
      const pair = spare ? revived : creature;
      if (pair >= kinds.length) {
        continue;
      }
      const skillId = kinds[pair] ?? "";
      const way = spare ? -side : side;
      out.push({
        ...actor,
        creatureLook: "beast",
        creatureSkillId: undefined,
        team: "ally",
        radius: CREATURE_DRAWN_RADIUS.beast,
        position: { x: pairAt(pair) + way * POUNCE_OFF, y: centre.y },
        facing: way < 0 ? 0 : Math.PI,
        dead: companionDown(skillId, second) && into < companionLands(kinds, pair),
        health:
          !spare && companionHurt(skillId, second, false) && into < companionLands(kinds, pair)
            ? companionWounded(actor)
            : actor.health,
      });
      continue;
    }
    const pair = index - POUNCE_FOES;
    if (actor.team !== "enemy" || pair < 0 || pair >= kinds.length) {
      if (actor.team !== "enemy") {
        out.push(actor);
      }
      continue;
    }
    const skillId = kinds[pair] ?? "";
    const starts = companionStarts(pair);
    const casting = into >= starts && into < companionLands(kinds, pair);
    out.push({
      ...actor,
      team: "ally",
      position: { x: pairAt(pair), y: centre.y },
      facing: side < 0 ? Math.PI : 0,
      spellCast: casting
        ? { skillId, elapsed: into - starts, total: COMPANION_CASTS[skillId] ?? 1 }
        : undefined,
      health:
        companionHurt(skillId, second, true) && into < companionLands(kinds, pair)
          ? companionWounded(actor)
          : actor.health,
    });
  }
  return out;
}

/**
 * The landing of `skillId` by pair `pair`'s Ranger, as the core logs it (#5682): the use, then
 * each heal and raise. Revive Animal's use is on the Ranger and raises its own pet and the ally's
 * beside it; Companionship's is on her too and heals the Ranger, or the pet on a `second` round.
 */
function companionEvents(
  skillId: string,
  pair: number,
  second: boolean,
  kinds: readonly string[],
): LockEvent[] {
  const ranger = `scene-${String(POUNCE_FOES + pair)}`;
  const pet = `scene-creature-${String(pair)}`;
  const used = (targetId: string): LockEvent => ({
    kind: "skill-used",
    casterId: ranger,
    skillId,
    targetId,
  });
  const heal = (targetId: string, amount: number): LockEvent => ({
    kind: "heal",
    targetId,
    amount,
  });
  const raise = (targetId: string, healthFraction: number): LockEvent => ({
    kind: "resurrected",
    targetId,
    healthFraction,
    energyFraction: 0,
  });
  switch (skillId) {
    case "ranger.comfort-animal":
      return second ? [used(pet), raise(pet, 0.484)] : [used(pet), heal(pet, 104)];
    case "ranger.revive-animal":
      return [
        used(ranger),
        raise(pet, 0.772),
        raise(`scene-creature-${String(kinds.length)}`, 0.772),
      ];
    case "ranger.companionship":
      return [used(ranger), heal(second ? pet : ranger, 102)];
    case "ranger.heal-as-one":
      return second
        ? [used(pet), heal(ranger, 121), raise(pet, 0.5)]
        : [used(pet), heal(pet, 121), heal(ranger, 121)];
    default:
      return [used(pet)];
  }
}

/** `?pounces`' skills (#5642): board M, the seven pet attacks named a Pounce or a Lunge. */
const POUNCE_SKILLS: readonly string[] = [
  "ranger.pounce",
  "ranger.bestial-pounce",
  "ranger.savage-pounce",
  "ranger.predators-pounce",
  "ranger.feral-lunge",
  "ranger.disrupting-lunge",
  "ranger.enraged-lunge",
];
/** `?pounces`' foes, by index: the crowd scene's enemy row. */
const POUNCE_FOES = 8;
/** `?pounces`' cycle, s, when its first pet lands, s in, and how far apart the next land, s. */
const POUNCE_CYCLE = 2;
const POUNCE_AT = 0.3;
const POUNCE_APART = 0.15;
/** How far apart each pair stands, px, how far the pet stands off its foe, px, and the row's drop under the camera, px. */
const POUNCE_PAIRS = 64;
const POUNCE_OFF = 28;
const POUNCE_DROP = 70;
/** How long a pounced foe lies, s. */
const POUNCE_DOWN = 1.2;
/** How long a knockdown pounce's foe walks at its pet before it lands, s, and how fast, px/s. */
const POUNCE_WALK = 0.3;
const POUNCE_STRIDE = 60;

/** `?strikes`' skills (#5656): board N, the seven pet attacks not named a Pounce or a Lunge. */
const STRIKE_SKILLS: readonly string[] = [
  "ranger.brutal-strike",
  "ranger.maiming-strike",
  "ranger.poisonous-bite",
  "ranger.bestial-mauling",
  "ranger.scavenger-strike",
  "ranger.ferocious-strike",
  "ranger.melandrus-assault",
];
/** How long before Bestial Mauling its pet's Pounce knocks the foe down, s, on a lying round. */
const MAUL_LEAD = 0.45;
/** Where each spare foe Melandru's Assault's splash strikes stands off its foe, px: south-west, south-east and north, clear of the next pair. */
const SPLASHED = [
  { x: -14, y: 34 },
  { x: 16, y: 34 },
  { x: 2, y: -36 },
] as const;

/** Whether `?pounces`' round `round` is a second one: a pair's other case. */
function secondRound(round: number): boolean {
  return Math.floor(round / 2) % 2 === 1;
}

/** How many spare foes stand round Melandru's Assault's foe among `kinds`: the enemy row's left over, at most three. */
function splashCount(kinds: readonly string[]): number {
  return kinds.includes("ranger.melandrus-assault")
    ? Math.max(0, Math.min(SPLASHED.length, POUNCE_FOES - kinds.length))
    : 0;
}

/**
 * `?pounces`' bodies at `clock` (#5642): each of `kinds` a pair, a crowd creature standing
 * as a pet beside its foe, west of it on even rounds and east on odd ones, facing it, in one
 * row under the camera's `centre`; the other creatures gone. Disrupting Lunge's foe casts
 * until its pet lands, a knockdown pounce's walks at its pet until it lands and lies after,
 * and Enraged Lunge's dies on a killing round. With board N's (#5656), Bestial Mauling's foe
 * lies from its pet's Pounce on a second round, and the spare foes of the enemy row stand
 * round Melandru's Assault's foe for its splash. In the `foeView` the pets are the enemy's
 * and the foes ours.
 */
function pounceBeat(
  bodies: readonly RenderableActor[],
  clock: number,
  kinds: readonly string[],
  centre: { readonly x: number; readonly y: number },
  foeView: boolean,
): RenderableActor[] {
  const round = Math.floor(clock / POUNCE_CYCLE);
  const into = clock - round * POUNCE_CYCLE;
  const side = round % 2 === 0 ? -1 : 1;
  const second = secondRound(round);
  const splashed = splashCount(kinds);
  const assaulted = kinds.indexOf("ranger.melandrus-assault");
  const pairAt = (pair: number): number =>
    centre.x + (pair - (kinds.length - 1) / 2) * POUNCE_PAIRS;
  const out: RenderableActor[] = [];
  for (const [index, actor] of bodies.entries()) {
    const pet = actor.id.startsWith("scene-creature-")
      ? Number(actor.id.replace("scene-creature-", ""))
      : -1;
    const pair = index - POUNCE_FOES;
    if (pet >= 0) {
      if (pet < kinds.length) {
        out.push({
          ...actor,
          creatureLook: "beast",
          creatureSkillId: undefined,
          team: foeView ? "enemy" : "ally",
          radius: CREATURE_DRAWN_RADIUS.beast,
          position: { x: pairAt(pet) + side * POUNCE_OFF, y: centre.y },
          facing: side < 0 ? 0 : Math.PI,
        });
      }
      continue;
    }
    const spare = SPLASHED[pair - kinds.length];
    if (
      actor.team === "enemy" &&
      pair >= kinds.length &&
      pair < kinds.length + splashed &&
      spare !== undefined
    ) {
      out.push({
        ...actor,
        team: foeView ? "ally" : actor.team,
        position: { x: pairAt(assaulted) + spare.x, y: centre.y + spare.y },
        facing: side < 0 ? Math.PI : 0,
      });
      continue;
    }
    if (actor.team !== "enemy" || pair < 0 || pair >= kinds.length) {
      out.push(actor);
      continue;
    }
    const landsAt = POUNCE_AT + pair * POUNCE_APART;
    const landed = into >= landsAt;
    const skillId = kinds[pair] ?? "";
    const knocks = ["ranger.pounce", "ranger.bestial-pounce", "ranger.savage-pounce"].includes(
      skillId,
    );
    const mauled = skillId === "ranger.bestial-mauling" && second && into >= landsAt - MAUL_LEAD;
    const down = (knocks && landed) || mauled ? into < landsAt + POUNCE_DOWN : false;
    const walking = knocks && !landed ? Math.min(landsAt - into, POUNCE_WALK) : 0;
    out.push({
      ...actor,
      team: foeView ? "ally" : actor.team,
      position: { x: pairAt(pair) - side * walking * POUNCE_STRIDE, y: centre.y },
      facing: side < 0 ? Math.PI : 0,
      knockedDown: down,
      knockdownRemaining: down ? 1 : 0,
      knockdownTotal: down ? 2 : 0,
      dead:
        actor.dead ||
        ((skillId === "ranger.enraged-lunge" || skillId === "ranger.brutal-strike") &&
          second &&
          landed),
      spellCast:
        skillId === "ranger.disrupting-lunge" && !second && !landed
          ? { skillId: "elementalist.fireball", elapsed: into, total: 2 }
          : actor.spellCast,
    });
  }
  return out;
}

/**
 * The landing of `skillId` by pair `pair`'s pet on its foe, as `#landArmedAttack` logs it
 * (#5642): the blow's damage and its rider. On a `second` round Predator's Pounce finds its
 * pet at full Health, Disrupting Lunge finds nothing to cut and Enraged Lunge kills. Board N's
 * (#5656): Brutal Strike kills on a second round, Bestial Mauling dazes its lying foe, and
 * Melandru's Assault's splash strikes each spare foe of `kinds` round its foe.
 */
function pounceEvents(
  skillId: string,
  pair: number,
  second: boolean,
  kinds: readonly string[],
): LockEvent[] {
  const foe = `scene-${String(POUNCE_FOES + pair)}`;
  const pet = `scene-creature-${String(pair)}`;
  const blow = damage(foe, 18);
  switch (skillId) {
    case "ranger.pounce":
    case "ranger.bestial-pounce":
    case "ranger.savage-pounce":
      return [blow, { kind: "knocked-down", targetId: foe, durationSeconds: 2 }];
    case "ranger.predators-pounce":
      return second ? [blow] : [blow, { kind: "heal", targetId: pet, amount: 41 }];
    case "ranger.feral-lunge":
      return [
        blow,
        { kind: "status-applied", targetId: foe, statusId: "bleeding", durationSeconds: 21 },
      ];
    case "ranger.disrupting-lunge":
      return second
        ? [blow, { kind: "interrupt-missed", targetId: foe, refusedSkillId: null }]
        : [
            blow,
            { kind: "interrupted", targetId: foe, skillId: "elementalist.fireball" },
            disable(foe, "elementalist.fireball", 20),
          ];
    case "ranger.enraged-lunge":
    case "ranger.brutal-strike":
      return second ? [blow, { kind: "death", targetId: foe }] : [blow];
    case "ranger.maiming-strike":
      return [
        blow,
        { kind: "status-applied", targetId: foe, statusId: "crippled", durationSeconds: 7 },
      ];
    case "ranger.poisonous-bite":
      return [
        blow,
        { kind: "status-applied", targetId: foe, statusId: "poison", durationSeconds: 15 },
      ];
    case "ranger.bestial-mauling":
      return second
        ? [blow, { kind: "status-applied", targetId: foe, statusId: "dazed", durationSeconds: 10 }]
        : [blow];
    case "ranger.melandrus-assault":
      return [
        blow,
        ...Array.from({ length: splashCount(kinds) }, (_, spare) =>
          damage(`scene-${String(POUNCE_FOES + kinds.length + spare)}`, 29),
        ),
      ];
    default:
      return [blow];
  }
}
/** How often `&blocks` blocks a swing, s (#5392). */
const BLOCK_EVERY = 0.3;
/** The conditions `?fire` gives its bodies, two each in turn: a clot's and a plague's (#5378). */
const SCENE_CONDITIONS = ["weakness", "poison", "cracked-armor", "bleeding"];
/** How often `&turns` turns a blow, s, and the heals it turns into in turn (#5394). */
const TURN_EVERY = 0.4;
const TURN_HEALS = [67, 45, 84, 0] as const;
/** The most messages one frame sends, should a frame come late. */
const MAX_DUE = 16;

type LockEvent = CombatMessage["events"][number];

/**
 * `?locks`' caster (#5373): given the bodies and the clock each frame, the
 * messages due since the last, seeded so every run casts the same. A
 * Domination skill every `LOCK_EVERY / bodies` s, from one body at
 * another, and a flash lockout every `LOCKOUT_EVERY` s on a body.
 */
function lockCasting(
  skills: readonly string[],
  lockouts: boolean,
): (actors: readonly RenderableActor[], clock: number) => CombatMessage[] {
  let seed = 5373;
  const next = (below: number): number => {
    // xorshift32: deterministic, allocation-free.
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) % Math.max(1, below);
  };
  let castAt = 0;
  let lockoutAt = 0;
  let cast = 0;
  return (actors, clock) => {
    const count = actors.length;
    if (count < 2) {
      return [];
    }
    const idAt = (index: number): string => actors[index % count]?.id ?? "";
    const due: CombatMessage[] = [];
    while (skills.length > 0 && castAt <= clock && due.length < MAX_DUE) {
      castAt += LOCK_EVERY / count;
      const from = next(count);
      const at = (from + 1 + next(count - 1)) % count;
      const skillId = skills[cast % skills.length] ?? "mesmer.power-lock";
      cast += 1;
      due.push(lockMessage(skillId, idAt(from), idAt(at), idAt(at + 1), next));
    }
    while (lockouts && FLASH_SKILLS.length > 0 && lockoutAt <= clock && due.length < MAX_DUE) {
      lockoutAt += LOCKOUT_EVERY;
      const user = idAt(next(count));
      const used = FLASH_SKILLS[next(FLASH_SKILLS.length)] ?? "";
      const others = FLASH_SKILLS.filter((id) => id !== used).slice(0, 1 + next(2));
      due.push(
        message(
          user,
          used,
          others.map((skillId) => disable(user, skillId, 1)),
        ),
      );
    }
    return due;
  };
}

function message(casterId: string, skillId: string, events: readonly LockEvent[]): CombatMessage {
  return {
    casterSessionId: casterId,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  };
}

function disable(targetId: string, skillId: string, seconds: number): LockEvent {
  return { kind: "skill-disabled", targetId, skillId, seconds };
}

function damage(targetId: string, amount: number): LockEvent {
  return { kind: "damage", targetId, amount, unreduced: amount, critical: false };
}

/** `skillId` cast by `casterId` at `targetId`, `nearId` beside it: its message as the core logs it. */
function lockMessage(
  skillId: string,
  casterId: string,
  targetId: string,
  nearId: string,
  next: (below: number) => number,
): CombatMessage {
  const bar = (index: number): string => BAR_SKILLS[index % BAR_SKILLS.length] ?? "";
  const cut = bar(next(BAR_SKILLS.length));
  const used: LockEvent = { kind: "skill-used", casterId, skillId, targetId };
  const interrupted: LockEvent = { kind: "interrupted", targetId, skillId: cut };
  const own = (seconds: number): LockEvent[] =>
    [1, 2, 3, 4].map((index) => disable(casterId, `mesmer.own-${String(index)}`, seconds));
  switch (skillId) {
    case "mesmer.power-leak":
      return message(casterId, skillId, [used, interrupted]);
    case "mesmer.power-lock":
      return message(casterId, skillId, [used, interrupted, disable(targetId, cut, 8)]);
    case "mesmer.power-block":
      return message(casterId, skillId, [
        used,
        interrupted,
        disable(targetId, cut, 6),
        disable(targetId, bar(1), 6),
        disable(targetId, bar(2), 6),
      ]);
    case "mesmer.complicate":
      return message(casterId, skillId, [
        used,
        interrupted,
        disable(targetId, cut, 8),
        disable(nearId, cut, 8),
      ]);
    case "mesmer.blackout":
      return message(casterId, skillId, [
        used,
        ...[0, 1, 2, 3].map((index) => disable(targetId, bar(index), 4.5)),
        ...own(5),
      ]);
    case "mesmer.psychic-distraction":
      return message(casterId, skillId, [used, ...own(8), interrupted, disable(targetId, cut, 9)]);
    case "mesmer.signet-of-distraction": {
      const signets = 2 + next(2);
      return message(casterId, skillId, [
        used,
        interrupted,
        ...Array.from({ length: signets }, (_, index) => disable(targetId, bar(index), 6)),
      ]);
    }
    case "mesmer.chaos-storm":
      return message(casterId, skillId, [damage(targetId, 18), damage(nearId, 18)]);
    case "mesmer.hex-breaker":
      // The break: the hex's caster takes the damage, the wearer is the message's caster.
      return message(casterId, skillId, [damage(targetId, 39)]);
    case "mesmer.simple-thievery":
      return message(casterId, skillId, [used, interrupted, disable(targetId, cut, 14)]);
    default:
      // Arcane Thievery and Larceny: no interrupt, a spell disabled and copied.
      return message(casterId, skillId, [used, disable(targetId, cut, 12)]);
  }
}

/** How long each of `?fireareas`' areas burns before the next is laid, s. */
const FIRE_AREA_SECONDS = 6;

/**
 * The `index`th body's fire area at `clock`: `areaSkills` in turn, each
 * laid for `FIRE_AREA_SECONDS`, the bodies a second apart so they pulse
 * and run out at different moments.
 */
function fireArea(
  areaSkills: readonly string[],
  index: number,
  at: { readonly x: number; readonly y: number },
  clock: number,
): RenderableGroundEffect {
  const round = Math.floor((clock + index) / FIRE_AREA_SECONDS);
  return {
    id: 1 + round * 64 + index,
    skillId: areaSkills[(round + index) % areaSkills.length] ?? "elementalist.fire-storm",
    position: { x: at.x, y: at.y },
    layer: 0,
    radius: 81,
    reach: "foes",
    owner: index % 2 === 0 ? "ally" : "enemy",
    dashed: index % 2 === 1,
    endsAt: (round + 1) * FIRE_AREA_SECONDS - index,
    durationSeconds: FIRE_AREA_SECONDS,
    // An ally's trap as the team's list sends it, a foe's as the sprung area everyone sees (#5583).
    armed: index % 2 === 0,
  };
}

/** How long each of `?statuses`' statuses lasts before the next three go on, s. */
const STATUS_SECONDS = 6;

/**
 * The statuses `?statuses` puts on the bodies: the `picked` ones, or every
 * `signatureIds` one when none is, in order, an id named twice worn once (#5716).
 */
export function wornIdsOf(
  picked: readonly string[],
  signatureIds: readonly string[],
): readonly string[] {
  return [...new Set(picked.length > 0 ? picked : signatureIds)];
}

/**
 * The `index`th body at `clock` wearing up to `stack` of `wornIds`, in turn,
 * each at most once (#5716), each put on for `STATUS_SECONDS`, the bodies a
 * second apart; every other body walks to and fro along x.
 */
export function wearing(
  actor: RenderableActor,
  wornIds: readonly string[],
  index: number,
  clock: number,
  facings: boolean,
  stack: number,
): RenderableActor {
  const round = Math.floor((clock + index) / STATUS_SECONDS);
  const statuses = Array.from({ length: Math.min(stack, wornIds.length) }, (_, worn) => ({
    id: wornIds[(round * stack + index + worn) % wornIds.length] ?? "glyph-of-swiftness",
    endsAt: (round + 1) * STATUS_SECONDS - index,
    durationSeconds: STATUS_SECONDS,
  }));
  const walk = index % 2 === 1 ? 30 * Math.sin(clock * 1.5 + index) : 0;
  return {
    ...actor,
    position: { x: actor.position.x + walk, y: actor.position.y },
    facing: facings ? (index % 4) * (Math.PI / 2) : actor.facing,
    statuses,
  };
}

/** What `?map-shot=<mapId>` puts on `window.__mapShot` for `scripts/assets/map-shot.mjs` (#4664). */
export interface MapShotHook {
  readonly width: number;
  readonly height: number;
  /**
   * The camera's steps (#4923), closest first: each one's name, lower
   * case, and its CSS px per world unit at this window. A match starts at
   * `near`.
   */
  readonly zooms: readonly { readonly name: string; readonly zoom: number }[];
  /** Centres the camera on `x`, `y` at `zoom`; the next frame draws through it. */
  lookAt(x: number, y: number, zoom: number): void;
  /** Draws the screen vignette, as in game, or leaves it off for a stitched overview. */
  setScreenVignette(shown: boolean): void;
  /** Frames to step after it loads for its fight to stand at its tick (#4923): 0 for none. */
  readonly lead: number;
  /**
   * Whether the figure and held-item atlases still have bakes queued: a
   * shot waits for them, or a weapon shows on one run and not the next.
   */
  baking(): boolean;
  /**
   * Where the fight is (#4923), the tick it stands at and what its frame
   * holds: `undefined` on a map with nobody on it, or nobody near a foe.
   * `wantsObjective` is whether the map draws one for a full frame to hold.
   */
  fight(): (FightFrame & { readonly tick: number; readonly wantsObjective: boolean }) | undefined;
}

/**
 * A fight's team (#4923), by its bots' primary professions: a front line,
 * a bow, a caster and a healer, so the fight has shots in the air, casts
 * and heals. Its length is Jungle Ruins' and most maps' match size.
 */
const FIGHT_PROFESSIONS: readonly PlayerBuild["primaryProfession"][] = [
  "warrior",
  "ranger",
  "elementalist",
  "monk",
];

/**
 * Bots for a fight on `map` (#4923), a `FIGHT_PROFESSIONS` team a side,
 * as the host seats them: each on its team's next spawn, facing the foe,
 * on its profession's starter builds in turn, the first team the first.
 * Pure: the same map always gets the same bots.
 */
export function fightSetup(map: MapData): SceneSetup {
  const professions = new Map<string, Professions>();
  const participants = Array.from({ length: map.teams }, (_, team) => {
    const spawns = map.spawnPoints.filter((spawn) => spawn.team === team);
    const others = map.spawnPoints.filter((spawn) => spawn.team !== team);
    return FIGHT_PROFESSIONS.map((profession, index) => {
      const spawn = spawns[index % spawns.length];
      const builds = STARTER_BUILDS.filter((one) => one.primaryProfession === profession);
      const build = builds[team % builds.length];
      if (spawn === undefined) {
        throw new Error(`${map.id} has no spawn for team ${String(team)}`);
      }
      if (build === undefined) {
        throw new Error(`no ${profession} starter build`);
      }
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
      const id = `fight-${String(team)}-${String(index)}`;
      professions.set(id, {
        primary: loadout.primaryProfession,
        secondary: loadout.secondaryProfession,
      });
      return {
        id,
        team,
        skillBar: loadout.skillBar,
        ...loadoutSpec(resolved),
        spawn: spawn.position,
        layer: spawn.layer,
        facing: spawnFacing(
          spawn.position,
          others.map((point) => point.position),
          map.spawnPoints.map((point) => point.position),
        ),
        behaviour: { kind: "play-build", reaction: BOT_REACTION },
      } satisfies ParticipantSpec;
    });
  }).flat();
  return { participants, professions };
}

/** Ticks a fight plays frame by frame before its shot: its sparks and numbers are on screen. */
export const FIGHT_LEAD_TICKS = 20;

/** Ticks past its `fightTick` a fight is searched for a full frame (#4923): two minutes. */
export const FIGHT_SEARCH_TICKS = 2400;

/** The share of the closest camera's view a full frame's contents keep inside, off its edges. */
const FRAME_MARGIN = 0.9;

/**
 * Draws map `mapId` and hands its camera to the map-shot tool through
 * `window.__mapShot` (#4664). The tool loads it with `?capture=step`, so
 * it decides when frames, and the map's time, move. With `fightTick`
 * (#4923), a seeded bot match on it is searched from that tick for the
 * first one whose fight has a shot in the air, a telegraph and an
 * objective within the closest camera's view, or played to the search's
 * end or the match's. Then it is played to `FIGHT_LEAD_TICKS` short of that tick at
 * once, a tick a frame up to it, where it stops: the same seed draws the
 * same frame. Without, nobody is on it. The map is drawn by env2, as the
 * game draws it (#4925, #5206).
 */
export async function showMapShot(
  parent: HTMLElement,
  mapId: string,
  fightTick: number | undefined,
): Promise<void> {
  const file = await loadFileMap(mapId);
  const fight = fightTick !== undefined && file !== undefined;
  const seed = `map-shot-${mapId}`;
  const setup = fight ? fightSetup(file) : { participants: [], professions: new Map() };
  const { viewport, width, height, connection, ground, snapshot } = await mountMap(
    parent,
    mapId,
    seed,
    setup,
    fight,
  );
  if (file === undefined) {
    throw new Error(`${seed}: no map ${mapId}`);
  }
  // Every tile in view baked in the frame it is shot: the tool steps frames.
  viewport.scene.setEnvironment(environment2(interpretMap(file), Infinity));
  const size = viewport.size();
  const zooms = VIEW_STEPS.map((step, at) => ({
    name: step.name.toLowerCase(),
    zoom: zoomFor(at, size),
  }));
  const closest = zooms[0]?.zoom ?? 1;
  const half = {
    x: (size.width / closest / 2) * FRAME_MARGIN,
    y: (size.height / closest / 2) * FRAME_MARGIN,
  };
  const objectives = file.objectives;
  let shotTick = 0;
  if (fight) {
    // Searched on a sim of its own: the drawn one plays up to it with its sparks.
    const search = localMatch(file, seed, setup, true);
    for (; shotTick < fightTick; shotTick += 1) {
      search.advance(TICK_SECONDS);
    }
    // Up to the match's end: a won match's bodies stand about.
    for (; shotTick < fightTick + FIGHT_SEARCH_TICKS; shotTick += 1) {
      const now = search.getSnapshot();
      if (now.phase !== "active" || fullFrame(fightFrame(now, objectives, half), objectives)) {
        break;
      }
      search.advance(TICK_SECONDS);
    }
    let ticks = 0;
    // A tick at a time: one long step would be cut to the clock's catch-up.
    for (; ticks < shotTick - FIGHT_LEAD_TICKS; ticks += 1) {
      connection.advance(TICK_SECONDS);
    }
    connection.onCombat((message) => {
      showCombatFeedback(viewport.scene, message, connection.getSnapshot(), ground, {
        floatingText: true,
      });
    });
    viewport.onFrame(() => {
      if (ticks < shotTick) {
        connection.advance(TICK_SECONDS);
        ticks += 1;
        viewport.scene.setSnapshot(snapshot());
      }
    });
  }
  viewport.scene.setSnapshot(snapshot());
  window.__mapShot = {
    width,
    height,
    zooms,
    lookAt(x, y, zoom) {
      viewport.setCamera({ x, y, zoom, targetZoom: zoom }, NO_COVER);
    },
    setScreenVignette(shown) {
      viewport.scene.setScreenVignette(shown);
    },
    baking() {
      return viewport.scene.baking();
    },
    lead: fight ? shotTick - Math.max(0, shotTick - FIGHT_LEAD_TICKS) : 0,
    fight() {
      const frame = fight ? fightFrame(connection.getSnapshot(), objectives, half) : undefined;
      return frame === undefined
        ? undefined
        : { ...frame, tick: shotTick, wantsObjective: drawsObjective(objectives) };
    },
  };
}

/** A figure the character-sheet tool stands on its stage (#4911). */
export interface SheetFigure {
  /** A look id (`parseLookId`); `warrior` is today's Warrior, the yardstick. */
  readonly look: string;
  readonly team: SheetTeam;
  /** Where it stands, world units from the stage's centre. */
  readonly dx: number;
  readonly dy: number;
  readonly bucket: number;
  /** Pinned, or cast; ignored while the stage walks, which strides as a match does. */
  readonly pose: SheetPose;
}

/** What `?character-sheet=<map-id>` puts on `window.__characterSheet` (#4911). */
export interface CharacterSheetHook {
  /** CSS px per world unit: the default camera's, as a match starts. */
  readonly zoom: number;
  /** The full directional sheet of the looks `ids` name (`sheetLayout`), world units. */
  layout(ids: readonly string[]): ReturnType<typeof sheetLayout>;
  /** The four representative headings, as buckets. */
  readonly four: typeof FOUR_HEADINGS;
  /**
   * Stands `figures` on the stage, the bodies there before gone, and
   * looks at its centre at `zoom`. With `walk` a bucket, the stage walks
   * that way at a body's top speed, every figure facing it, the camera
   * following; the next frame draws it.
   */
  stage(figures: readonly SheetFigure[], zoom: number, walk: number | undefined): void;
  /** Every figure flat in `colour`, black for a silhouette, or `undefined` lit as in game. */
  setFill(colour: number | undefined): void;
  setScreenVignette(shown: boolean): void;
  /** Whether a figure, a held item or a Map 2.0 tile is still queued to bake: a shot waits for it. */
  baking(): boolean;
}

/** The cape a `+cape` look wears: plain, its colours the cosmetics' first. */
const SHEET_CAPE = { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] };
/** A `+cape+emblem` look's cape (#5121): the chevron preset in pale gold, in a trim frame. */
const SHEET_EMBLEM_CAPE = {
  ...SHEET_CAPE,
  emblem: packEmblem(presetEmblem("chevron")),
  palette: [0xe0d080],
};
/** The trim emblem frame a `+cape+emblem` look wears. */
function sheetEmblemFrame(): CosmeticEntry {
  const frame = cosmeticById("emblem-frame-trim");
  if (frame === undefined) {
    throw new Error("character-sheet: no emblem-frame-trim cosmetic");
  }
  return frame;
}

/**
 * Draws map `mapId` with the character-sheet tool's figures on it, at
 * team 0's first spawn, and hands the stage to it through
 * `window.__characterSheet` (#4911). `lookIds` are every look it may
 * stand, so each has its profession's starter build in hand. Loaded with
 * `?capture=step`, the tool decides when frames, and time, move.
 */
export async function showCharacterSheet(
  parent: HTMLElement,
  mapId: string,
  lookIds: readonly string[],
): Promise<void> {
  const looks = new Map(["warrior", ...lookIds].map((id) => [id, parseLookId(id)]));
  const spawn = (await loadFileMap(mapId))?.spawnPoints.find((point) => point.team === 0);
  if (spawn === undefined) {
    throw new Error(`character-sheet: no map ${mapId}, or no spawn on it`);
  }
  const primaries = [
    ...new Set(
      [...looks.values()].flatMap((look) => (look.kind === "profession" ? [look.primary] : [])),
    ),
  ];
  const setup = sceneSetup({
    id: "character-sheet",
    map: mapId,
    camera: { ...spawn.position, zoom: 1 },
    actors: primaries.map((profession) => ({ profession, team: 0, ...spawn.position })),
    creatures: [],
    markers: [],
  });
  const { viewport, snapshot } = await mountMap(parent, mapId, `character-sheet-${mapId}`, setup);
  const still = snapshot();
  const templates = new Map(
    primaries.map((profession, index) => [
      profession,
      still.actors.find((actor) => actor.id === `scene-${String(index)}`),
    ]),
  );
  const [template] = still.actors;
  if (template === undefined) {
    throw new Error("character-sheet: no body to copy");
  }
  const { structure } = mapStructure(mapId);
  const speed = RULESET.movement.maxSpeedUnitsPerSecond;
  const pins = new Map<string, StackPose>();
  let staged = 0;
  let figures: readonly SheetFigure[] = [];
  let centre = spawn.position;
  let zoom = zoomFor(DEFAULT_STEP, viewport.size());
  let walk: number | undefined;
  const draw = (): void => {
    const actors = figures.map((figure, index) => {
      const look = looks.get(figure.look) ?? parseLookId(figure.look);
      const bucket = walk ?? figure.bucket;
      const casting = walk === undefined && figure.pose === "cast";
      if (look.kind === "creature") {
        // As a match draws it: the creature look on a body with no profession, cape or weapon.
        return {
          ...template,
          id: `sheet-${String(staged)}-${String(index)}`,
          name: "",
          position: { x: centre.x + figure.dx, y: centre.y + figure.dy },
          layer: spawn.layer,
          facing: bucketFacing(bucket),
          team: figure.team,
          profession: undefined,
          secondaryProfession: undefined,
          creatureLook: look.look,
          radius: CREATURE_DRAWN_RADIUS[look.look],
          cape: undefined,
          weaponId: undefined,
          offhandId: undefined,
          castProgress: casting ? 0.5 : undefined,
        };
      }
      const body = {
        ...(templates.get(look.primary) ?? template),
        id: `sheet-${String(staged)}-${String(index)}`,
        name: "",
        position: { x: centre.x + figure.dx, y: centre.y + figure.dy },
        layer: spawn.layer,
        facing: bucketFacing(bucket),
        team: figure.team,
        profession: look.primary,
        secondaryProfession: look.secondary,
        cape: look.cape ? (look.emblem ? SHEET_EMBLEM_CAPE : SHEET_CAPE) : undefined,
        cosmetics: look.emblem
          ? { ...template.cosmetics, emblemFrame: sheetEmblemFrame() }
          : template.cosmetics,
        castProgress: casting ? 0.5 : undefined,
      };
      // A look naming a weapon (#4919) holds it, and the off-hand it names or none.
      return look.weaponId === undefined
        ? body
        : { ...body, weaponId: look.weaponId, offhandId: look.offhandId };
    });
    viewport.scene.setSnapshot({ ...still, actors });
    // On its layer's lift, as the bodies are: their feet at the canvas's centre.
    const lift = liftAt(structure, still.lifts, centre, spawn.layer);
    viewport.setCamera({ x: centre.x, y: centre.y - lift, zoom, targetZoom: zoom }, NO_COVER);
  };
  viewport.onFrame((seconds) => {
    if (walk === undefined) {
      return;
    }
    const facing = bucketFacing(walk);
    centre = {
      x: centre.x + Math.cos(facing) * speed * seconds,
      y: centre.y + Math.sin(facing) * speed * seconds,
    };
    draw();
  });
  viewport.scene.setPosePin((id) => pins.get(id));
  window.__characterSheet = {
    zoom,
    layout(ids) {
      return sheetLayout(
        ids.map((id) => looks.get(id) ?? parseLookId(id)),
        template.radius,
      );
    },
    four: FOUR_HEADINGS,
    stage(next, at, walking) {
      staged += 1;
      figures = next;
      centre = spawn.position;
      zoom = at;
      walk = walking;
      pins.clear();
      next.forEach((figure, index) => {
        // A cast is its own: the body casts, so what it holds lifts too.
        if (walking === undefined && figure.pose !== "cast") {
          pins.set(`sheet-${String(staged)}-${String(index)}`, figure.pose);
        }
      });
      draw();
    },
    setFill(colour) {
      viewport.scene.setFigureFill(colour);
    },
    setScreenVignette(shown) {
      viewport.scene.setScreenVignette(shown);
    },
    baking() {
      return viewport.scene.baking();
    },
  };
}

/** The `n`th turn on `targetId` (#5394): Reversal of Fortune spent, and its heal unless the body was full. */
function turnOn(targetId: string, n: number): LockEvent[] {
  const amount = TURN_HEALS[n % TURN_HEALS.length] ?? 0;
  return [
    { kind: "status-expired", targetId, statusId: "reversal-of-fortune" },
    ...(amount > 0 ? [{ kind: "heal" as const, targetId, amount }] : []),
  ];
}
