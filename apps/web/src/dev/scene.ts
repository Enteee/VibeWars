import {
  BOT_REACTION,
  getSkill,
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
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
  fileMap,
  hostMapOf,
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
  const file = fileMap(mapId);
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
 * an area: eight fire elementalists at their busiest (#5279). With
 * `?fireareas`, a signature area, pulse or ward, lies under every body,
 * each skill in turn, laid again as it runs out: their floors, pulses,
 * edges and aftermaths at once (#5280, #5299); `?fireareas=<id>,<id>` keeps
 * to those (#5318). With `?statuses`, every body wears three
 * signature statuses, in turn, put on again as they run out, and every
 * other body walks to and fro: their looks on a crowd, still and moving (#5293).
 * `?statuses=<status>,<status>,...` keeps to those, such as a three-status
 * stack (#5305). With `?locks`, Domination Magic's twelve (#5373) are cast
 * between the bodies in turn, seeded, through the combat feedback as real
 * play's messages are: interrupts that land, disables, Blackout's shutters,
 * the thieveries' borrowed panes, and flash lockouts on many bodies, so
 * about every other body wears a lock and a few wear two, an 8v8's worst.
 * `?locks=<id>,<id>` keeps to those skills; `flash` names the lockouts.
 * With `?statuses` and `&blocks`, a body blocks a swing every `BLOCK_EVERY` s and
 * every third is a miss, through the combat feedback, so the Protection
 * guards it wears flare as in a match (#5392). With `&turns`, a body turns a
 * blow every `TURN_EVERY` s, and each body as its statuses change over, so a
 * reversal it wears, or one just leaving, opens on its chest (#5394).
 */
export async function showScene(parent: HTMLElement, sceneIn: DiagramScene): Promise<void> {
  const q0 = new URLSearchParams(window.location.search);
  const scene: DiagramScene = {
    ...sceneIn,
    map: q0.get("map") ?? sceneIn.map,
    camera: q0.has("cx")
      ? {
          x: Number(q0.get("cx")),
          y: Number(q0.get("cy")),
          zoom: Number(q0.get("zoom") ?? sceneIn.camera.zoom),
        }
      : sceneIn.camera,
  };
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
  const live = BENCH_SCENES.includes(sceneIn);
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
  const wornIds = picked.length > 0 ? picked : signatureIds;
  const locks = live && query.has("locks");
  // `?locks=a,b` casts only those, `?locks` all twelve and the flash lockouts.
  const locksPicked = (query.get("locks") ?? "").split(",").filter((id) => id !== "");
  const lockSkills = LOCK_SKILLS.filter(
    (id) => locksPicked.length === 0 || locksPicked.includes(id),
  );
  const lockouts = locksPicked.length === 0 || locksPicked.includes("flash");
  const lockCaster = lockCasting(lockSkills, lockouts);
  const blocks = statusLooks && query.has("blocks");
  let blockAt = 0;
  let blocked = 0;
  const turns = statusLooks && query.has("turns");
  let turnAt = 0;
  let turned = 0;
  const turnRounds: number[] = [];
  let hits = 0;
  // LOCAL ONLY (#5499 proof): ?arrows=solo|crowd
  const arrows = live && query.has("arrows") ? (query.get("arrows") ?? "crowd") : undefined;
  const ARROW_IDS = (
    query.get("arrowids") ??
    "ranger.barrage,ranger.volley,ranger.splinter-shot,ranger.arcing-shot,ranger.crossfire,ranger.precision-shot,ranger.dual-shot,ranger.forked-arrow,ranger.called-shot,ranger.quick-shot,ranger.focused-shot,ranger.needling-shot"
  ).split(",");
  const FLIGHT: Record<string, number> = {
    "ranger.arcing-shot": 0.9,
    "ranger.called-shot": 0.15,
    "ranger.focused-shot": 0.15,
    "ranger.quick-shot": 0.22,
  };
  const flightOf = (skill: string): number => FLIGHT[skill] ?? 0.45;
  const ARROW_EVERY = Number(query.get("every") ?? "1.6");
  const FAN = Number(query.get("fan") ?? "6");
  let arrowShots: {
    id: number;
    skill: string;
    from: number;
    to: number;
    at: number;
    struck: boolean;
    round: number;
    others: number[];
  }[] = [];
  let arrowNext = 0.5;
  let arrowCount = 0;
  const arrowLabel = document.createElement("div");
  arrowLabel.id = "arrow-label";
  arrowLabel.style.cssText =
    "position:fixed;left:8px;top:8px;z-index:99;font:600 18px sans-serif;color:#fff;background:#000a;padding:2px 8px";
  if (arrows === "solo") document.body.append(arrowLabel);
  const blank = {
    burned: false,
    healed: 0,
    healedFor: 0,
    removed: 0,
    removedHexes: 0,
    removedEnchantments: 0,
    healthLost: 0,
    energyLost: 0,
    energyGained: false,
    applied: [],
    knocked: false,
    marked: false,
    interrupted: false,
    raised: false,
    targeted: false,
  };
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
      if (fire) {
        hits += 1;
        const count = scene.actors.length;
        const target = hits % count;
        const at = scene.actors[target];
        viewport.scene.addSignatureStrike({
          skillId: fireSkills[hits % fireSkills.length] ?? "elementalist.fireball",
          casterId: `scene-${String((target + count / 2) % count)}`,
          area: hits % 2 === 0 && at !== undefined ? { x: at.x, y: at.y, radius: 109 } : undefined,
          onCaster: false,
          hits: [target, target + 1, target + 2].map((index) => ({
            id: `scene-${String(index % count)}`,
            damage: index === target + 1 ? 2 : 1,
            burned: true,
            healed: 0,
            healedFor: 0,
            removed: 0,
            removedHexes: 0,
            removedEnchantments: 0,
            healthLost: 0,
            energyLost: 0,
            energyGained: false,
            applied: [
              SCENE_CONDITIONS[index % 4] ?? "poison",
              SCENE_CONDITIONS[(index + 1) % 4] ?? "poison",
            ],
            knocked: hits % 2 === 1,
            marked: false,
            interrupted: false,
            raised: false,
            targeted: false,
            blocked: false,
          })),
          energy: hits % 3 === 0,
          burnSeconds: 3,
          casterPaid: 0,
          casterLost: false,
          spentId: undefined,
          stepped: false,
        });
      }
      const clock = (performance.now() - startedAt) / 1000;
      if (arrows !== undefined && base !== undefined) {
        const n = base.actors.length;
        while (arrowNext <= clock) {
          const skill = ARROW_IDS[arrowCount % ARROW_IDS.length] ?? "ranger.volley";
          const round = Math.floor(arrowCount / ARROW_IDS.length);
          const from = Number(query.get("from") ?? "2") % n;
          const to = Number(query.get("to") ?? "6") % n;
          const fan = skill === "ranger.barrage" || skill === "ranger.volley";
          const targets =
            arrows === "crowd"
              ? Array.from({ length: n }, (_, i) => i).filter((i) => i !== from)
              : fan
                ? Array.from({ length: FAN }, (_, i) => (to + i) % n).filter((i) => i !== from)
                : [to];
          for (const t of targets) {
            arrowShots.push({
              id: arrowCount * 100 + t,
              skill,
              from,
              to: t,
              at: arrowNext,
              struck: false,
              round,
              others:
                skill === "ranger.splinter-shot"
                  ? [(t + 1) % n, (t + 2) % n].filter((i) => i !== from)
                  : [],
            });
          }
          const note =
            skill === "ranger.splinter-shot"
              ? round % 2 === 0
                ? " — blocked"
                : " — lands"
              : skill === "ranger.dual-shot" || skill === "ranger.forked-arrow"
                ? round % 2 === 0
                  ? " — damage 2"
                  : " — damage 1"
                : "";
          arrowLabel.textContent = skill.replace("ranger.", "") + note;
          arrowCount += 1;
          arrowNext += ARROW_EVERY;
        }
        const baseNow = base;
        for (const shot of arrowShots) {
          if (!shot.struck && clock >= shot.at + flightOf(shot.skill)) {
            shot.struck = true;
            const two =
              (shot.skill === "ranger.dual-shot" || shot.skill === "ranger.forked-arrow") &&
              shot.round % 2 === 0;
            const blockedNow = shot.skill === "ranger.splinter-shot" && shot.round % 2 === 0;
            viewport.scene.addSignatureStrike({
              skillId: shot.skill,
              casterId: baseNow.actors[shot.from]?.id ?? "",
              area: undefined,
              onCaster: false,
              hits: [
                {
                  ...blank,
                  id: baseNow.actors[shot.to]?.id ?? "",
                  damage: two ? 2 : 1,
                  blocked: blockedNow,
                },
                ...(blockedNow
                  ? shot.others.map((o) => ({
                      ...blank,
                      id: baseNow.actors[o]?.id ?? "",
                      damage: 1,
                      blocked: false,
                    }))
                  : []),
              ],
              energy: false,
              burnSeconds: 3,
              casterPaid: 0,
              casterLost: false,
              spentId: undefined,
              stepped: false,
            });
          }
        }
        arrowShots = arrowShots.filter((shot) => clock < shot.at + flightOf(shot.skill) + 0.1);
      }
      if (locks && base !== undefined) {
        // The same path as a match's: each message through the combat feedback.
        const match = connection.getSnapshot();
        for (const message of lockCaster(base.actors, clock)) {
          showCombatFeedback(viewport.scene, message, match, ground);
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
          showCombatFeedback(viewport.scene, message("", "", [{ kind, targetId }]), match, ground);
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
      if ((fireAreas || statusLooks || locks || arrows !== undefined) && base !== undefined) {
        const actorsNow = base.actors;
        viewport.scene.setSnapshot({
          ...base,
          clock,
          projectiles:
            arrows === undefined
              ? base.projectiles
              : arrowShots
                  .filter((shot) => clock < shot.at + flightOf(shot.skill))
                  .map((shot) => {
                    const a = actorsNow[shot.from];
                    const b = actorsNow[shot.to];
                    return {
                      id: shot.id,
                      skillId: undefined,
                      attackSkillId: shot.skill,
                      sprite: "arrow" as const,
                      from: a?.position ?? { x: 0, y: 0 },
                      to: b?.position ?? { x: 0, y: 0 },
                      fromLayer: 0,
                      toLayer: 0,
                      launchedAt: shot.at,
                      flightSeconds: flightOf(shot.skill),
                      colour: 0xffffff,
                      spell: false,
                    };
                  }),
          groundEffects: fireAreas
            ? scene.actors.map((at, index) => fireArea(areaSkills, index, at, clock))
            : base.groundEffects,
          actors: statusLooks
            ? base.actors.map((actor, index) => wearing(actor, wornIds, index, clock))
            : base.actors,
        });
      }
      return;
    }
    viewport.setCamera({ ...scene.camera, targetZoom: scene.camera.zoom }, NO_COVER);
    base = withCreatures(snapshot(), scene);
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
  };
}

/** How long each of `?statuses`' statuses lasts before the next three go on, s. */
const STATUS_SECONDS = 6;

/**
 * The `index`th body at `clock` wearing three of `wornIds`, in turn, each
 * put on for `STATUS_SECONDS`, the bodies a second apart; every other body
 * walks to and fro along x.
 */
function wearing(
  actor: RenderableActor,
  wornIds: readonly string[],
  index: number,
  clock: number,
): RenderableActor {
  const round = Math.floor((clock + index) / STATUS_SECONDS);
  const statuses = [0, 1, 2].map((worn) => ({
    id: wornIds[(round * 3 + index + worn) % wornIds.length] ?? "glyph-of-swiftness",
    endsAt: (round + 1) * STATUS_SECONDS - index,
    durationSeconds: STATUS_SECONDS,
  }));
  const walk = index % 2 === 1 ? 30 * Math.sin(clock * 1.5 + index) : 0;
  return {
    ...actor,
    position: { x: actor.position.x + walk, y: actor.position.y },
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
  const file = fileMap(mapId);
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
      showCombatFeedback(viewport.scene, message, connection.getSnapshot(), ground);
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
  const spawn = fileMap(mapId)?.spawnPoints.find((point) => point.team === 0);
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
