import {
  MINIMAL_GW_INSPIRED_PVP_V1 as RULESET,
  MatchSimulation,
  STARTER_BUILDS,
  loadoutOf,
  loadoutSpec,
  resolveLoadout,
  type ParticipantSpec,
} from "@vibewars/game-core";
import { allWallSegments } from "@vibewars/game-maps/geometry";
import { NO_GUILD } from "@vibewars/game-session";

import { KnockdownLengths, gateWalls, toArenaSnapshot, toRenderableWall } from "../match-view.js";
import { fileMap, hostMapOf, mapStructure } from "../net/maps.js";
import { createArenaViewport, type ArenaViewport } from "../render/arena-viewport.js";
import { groundRequest } from "../render/texture-pack/ground-request.js";
import { DEFAULT_STEP, NO_COVER, zoomFor } from "../render/camera-rig.js";
import {
  NO_PROFESSIONS,
  createLocalConnection,
  type Professions,
} from "../training/local-connection.js";
import { SPLASH_RULES } from "../ui/splash-fight.js";
import { CREATURE_DRAWN_RADIUS } from "../render/creature-shape.js";
import type { ArenaSnapshot } from "../render/arena-snapshot.js";
import { IMPACT_SECONDS } from "../render/body-impacts.js";
import { liftAt } from "../render/layer-surfaces.js";
import { bucketFacing, type StackPose } from "../render/sprite-stack.js";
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
  /** The sim's one frame, as the renderer draws it. */
  readonly snapshot: () => ArenaSnapshot;
}

/**
 * Mounts map `mapId` into `parent` with `setup`'s bodies standing on it,
 * its ground and zones loaded. Local, no network; the menus are hidden.
 */
async function mountMap(
  parent: HTMLElement,
  mapId: string,
  seed: string,
  { participants, professions }: SceneSetup,
): Promise<MountedMap> {
  const file = fileMap(mapId);
  if (file === undefined) {
    throw new Error(`${seed}: no map ${mapId}`);
  }
  const map = hostMapOf(file);
  const simulation = new MatchSimulation({
    seed,
    ruleset: RULESET,
    matchRules: SPLASH_RULES,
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
    participants: [...participants],
  });
  const connection = createLocalConnection({
    simulation,
    selfId: "scene-nobody",
    map: map.descriptor,
    nameOf: () => "",
    guildOf: () => NO_GUILD,
    professionsOf: (id) => professions.get(id) ?? NO_PROFESSIONS,
  });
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
  await viewport.scene.loadGround(groundRequest(map.descriptor.id, structure, map.descriptor));
  // A still shot is taken with its zones' materials (#4311), which come after the floor.
  await viewport.scene.zonesLoaded();
  const knockdowns = new KnockdownLengths();
  return {
    viewport,
    width: map.descriptor.width,
    height: map.descriptor.height,
    snapshot: () => {
      const match = connection.getSnapshot();
      return toArenaSnapshot(
        match,
        knockdowns,
        blocking(match.gates, match.breakables).walls,
        [],
        undefined,
        undefined,
        undefined,
        gated,
        structure,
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
 * (#4659).
 */
export async function showScene(parent: HTMLElement, scene: DiagramScene): Promise<void> {
  const setup = sceneSetup(scene);
  const { viewport, snapshot } = await mountMap(parent, scene.map, `scene-${scene.id}`, setup);
  viewport.scene.setFixedMarkers(scene.markers);
  if (scene.altHeld === true) {
    viewport.scene.setHeldBelow(() => true);
  }
  const live = BENCH_SCENES.includes(scene);
  const query = new URLSearchParams(window.location.search);
  viewport.scene.setCreatureFigures(!query.has("discs"));
  const sparks = live && query.has("sparks");
  let hits = 0;
  let framesSince = -1;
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
      return;
    }
    viewport.setCamera(scene.camera, NO_COVER);
    viewport.scene.setSnapshot(withCreatures(snapshot(), scene));
    framesSince = 0;
  });
}

/** What `?map-shot=<mapId>` puts on `window.__mapShot` for `scripts/assets/map-shot.mjs` (#4664). */
export interface MapShotHook {
  readonly width: number;
  readonly height: number;
  /** CSS px per world unit: the default camera's, as a match starts. */
  readonly zoom: number;
  /** Centres the camera on `x`, `y`; the next frame draws through it. */
  lookAt(x: number, y: number): void;
  /** Draws the screen vignette, as in game, or leaves it off for a stitched overview. */
  setScreenVignette(shown: boolean): void;
}

/**
 * Draws map `mapId` with nobody on it and hands its camera to the map-shot
 * tool through `window.__mapShot` (#4664). The tool loads it with
 * `?capture=step`, so it decides when frames, and the map's time, move.
 */
export async function showMapShot(parent: HTMLElement, mapId: string): Promise<void> {
  const { viewport, width, height, snapshot } = await mountMap(parent, mapId, `map-shot-${mapId}`, {
    participants: [],
    professions: new Map(),
  });
  const zoom = zoomFor(DEFAULT_STEP, viewport.size());
  viewport.scene.setSnapshot(snapshot());
  window.__mapShot = {
    width,
    height,
    zoom,
    lookAt(x, y) {
      viewport.setCamera({ x, y, zoom }, NO_COVER);
    },
    setScreenVignette(shown) {
      viewport.scene.setScreenVignette(shown);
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
}

/** The cape a `+cape` look wears: plain, its colours the cosmetics' first. */
const SHEET_CAPE = { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] };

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
  const primaries = [...new Set([...looks.values()].map((look) => look.primary))];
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
      return {
        ...(templates.get(look.primary) ?? template),
        id: `sheet-${String(staged)}-${String(index)}`,
        name: "",
        position: { x: centre.x + figure.dx, y: centre.y + figure.dy },
        layer: spawn.layer,
        facing: bucketFacing(bucket),
        team: figure.team,
        profession: look.primary,
        secondaryProfession: look.secondary,
        physique: look.physique,
        cape: look.cape ? SHEET_CAPE : undefined,
        castProgress: casting ? 0.5 : undefined,
      };
    });
    viewport.scene.setSnapshot({ ...still, actors });
    // On its layer's lift, as the bodies are: their feet at the canvas's centre.
    const lift = liftAt(structure, still.lifts, centre, spawn.layer);
    viewport.setCamera({ x: centre.x, y: centre.y - lift, zoom }, NO_COVER);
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
  };
}
