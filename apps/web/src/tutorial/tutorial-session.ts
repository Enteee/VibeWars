import {
  ZONE_RULES,
  createRng,
  seedFromString,
  vec2,
  zonesHolding,
  type MatchSimulation,
  type MatchZone,
  type PlayerBuild,
  type ProfessionId,
  type StatusId,
  type Vec2,
} from "@vibewars/game-core";
import type { ClientIntent, MapDescriptor } from "@vibewars/game-protocol";
import { NO_GUILD } from "@vibewars/game-session";

import { skillName } from "../i18n/game-names.js";
import { t } from "../i18n/index.js";
import { loadKeymap } from "../input/keymap-preference.js";
import { isTouchOnly } from "../input/touch-only.js";
import { startMatchView, type MatchView } from "../match-view.js";
import { mountChat } from "../ui/chat.js";
import type { OptionsOwner } from "../ui/options-sections.js";
import type { GoalMark } from "../render/goal-mark.js";
import type { ChamberRelic } from "../render/chamber-art.js";
import type { TutorialProp } from "../render/tutorial-props.js";
import {
  NO_PROFESSIONS,
  createLocalConnection,
  type LocalMatchConnection,
  type Professions,
} from "../training/local-connection.js";

import { blessTeam, blessedBodies } from "./blessing.js";
import { mountSkipTutorial } from "./tutorial-offer.js";
import { hudTarget } from "./hud-target.js";
import { touchLine } from "./touch-lines.js";

import {
  BAD_GROUND,
  BRIDGE,
  CHAMBER,
  LEVER,
  WASH,
  STATUES,
  bridgeAcrossStart,
  bridgeTutor,
  chamberTutor,
  tutorBlind,
  tutorInWater,
  washTutor,
  statueDoorOpen,
  statuesStart,
  statueTutor,
  relicStep,
  CRACKED_WALL,
  LEDGE,
  RAT_POCKET,
  allyHealSlot,
  badGroundTutor,
  canyonWorld,
  clearingTutor,
  highTutor,
  leverShown,
  leverStart,
  leverTutor,
  pocketStart,
  ratPocket,
  ledgeFootStart,
  hallStart,
  teleporterOn,
  throughTheTeleporter,
  wallStart,
  wallTutor,
  type BadGroundTutor,
  type BridgeTutor,
  type WashTutor,
  type StatueTutor,
  type CanyonStart,
  type ClearingTutor,
  type LeverTutor,
  type RatPocket,
  type WallTutor,
} from "./canyon-world.js";
import { createHealWatch, type HealWatch } from "./heal-watch.js";
import { createDodgeCounter, type DodgeCounter } from "./dodge-count.js";
import { bandSurvivors } from "./minion-band.js";
import { createRatWatch, type RatWatch } from "./rat-watch.js";
import {
  ZONE_STATUSES,
  badGroundStation,
  breakWallStation,
  bridgeStation,
  chamberStation,
  washStation,
  statuesStation,
  highStation,
  dodgeStation,
  healStation,
  leverStation,
  lookStation,
  ratsStation,
  stepInStation,
  type Station,
  type StationHighlight,
  type TutorialWorldName,
  type ZoneStatus,
} from "./stations.js";
import { LOOK_STATION, UNFREEZE_LINE, createMovementLock } from "./movement-lock.js";
import { createTutorialRunner, type TutorLine } from "./tutorial-runner.js";
import {
  SELF_ID,
  TUTORIAL_HEAL,
  TUTORIAL_HEAL_SLOT,
  TUTOR_ID,
  chargeAtFront,
  frontWorld,
  handBow,
  tutorialWorld,
  withBow,
} from "./tutorial-world.js";

/** A long frame is not caught up on, as in the splash fight. */
const MAX_STEP_SECONDS = 0.1;
/**
 * Where an e2e build's seeded start (#3383) puts the pair in the canyon,
 * by the station it starts at; any other starts on the arrival.
 */
const SEEDED_STARTS: ReadonlyMap<string, () => CanyonStart> = new Map([
  ["break-wall", wallStart],
  ["rats", pocketStart],
  ["high", ledgeFootStart],
  ["bridge", ledgeFootStart],
  ["wash", bridgeAcrossStart],
  ["statues", statuesStart],
  ["chamber", hallStart],
  ["lever", leverStart],
]);
/** What a HUD element a station points at wears while it does (#3302). */
const PULSE_CLASS = "tutorial-pulse";
/** The fade back from white once the canyon stands (#3247), as `.tutorial-flash` animates it. */
const FLASH_MS = 800;

/** No skill landed on a rat: what station 8 reads before its rats are there. */
const NO_SKILLS: ReadonlySet<string> = new Set();
/** How a tutorial ended: through, skipped, or cut short with nothing to record. */
export type TutorialEnd = "done" | "skipped";

export interface TutorialSessionOptions {
  /** The background fight's: the tutorial is a body in it. */
  readonly mapId: string;
  readonly teamSize: number;
  /** Drawn by the caller for each run (Q69), so a test can pin it. */
  readonly tutorProfession: ProfessionId;
  /** Whose Options window it is, over it (#3235, #3989). */
  readonly owner: OptionsOwner;
  /** The index of the station it starts at: 0 but in an e2e build's seeded start (#3383). */
  readonly firstStation: number;
  /** Once, as it ends by itself, by Skip tutorial or by Leave; never after `stop`. */
  readonly onEnd: (end: TutorialEnd) => void;
}

export interface TutorialSession {
  /** Ends it with nothing said: the view and the simulation are gone once it resolves. */
  readonly stop: () => Promise<void>;
}

/** A world the pair stands in, and the connection its view is drawn through. */
interface Stage {
  /** A station's world, or the front (#3334), the match the tutorial ends in. */
  readonly name: TutorialWorldName | "front";
  readonly simulation: MatchSimulation;
  readonly connection: LocalMatchConnection;
  /** The layer the pair and the station's mark stand on. */
  readonly ground: number;
  /** What glows on its ground whatever the station: the battlefield's teleporter. */
  readonly fixed: readonly GoalMark[];
  /** The canyon's rockfall count (#3247); the battlefield has none. */
  readonly dodges: DodgeCounter | undefined;
  /** Station 6's watch on the canyon's combat (#3303); the battlefield has none. */
  readonly heals: HealWatch | undefined;
  /** Station 8's watch on the rats (#3316), in the canyon only. */
  readonly rats: RatWatch | undefined;
  /** Its zones, as the simulation applies them: the battlefield's play no part. */
  readonly zones: readonly MatchZone[];
}

/**
 * The first-time tutorial (#3218): the player's own body in a local fight
 * like the menu's, on its map, next to the tutor, a teammate. Both stand
 * behind their side's spawn while the bots fight in the middle. Drawn by
 * the match view into `parent`, so it moves, looks and is followed as a
 * match is; the runner's lines stand over it, its mark is a goal on the
 * ground (#3221), and its party window lists only the pair. Through the
 * teleporter the battlefield gives way to the canyon (#3247), under a
 * white fade: one view at a time, rebuilt on the new world.
 */
export async function startTutorialSession(
  parent: HTMLElement,
  options: TutorialSessionOptions,
): Promise<TutorialSession> {
  const seed = `tutorial-${String(Math.random())}`;
  const {
    map,
    simulation,
    playerBuild,
    tutorBuild,
    ground,
    teleporter,
    teleporterArea,
    besidePad,
  } = tutorialWorld(options.mapId, options.teamSize, seed, options.tutorProfession, {
    width: Math.max(1, parent.clientWidth),
    height: Math.max(1, parent.clientHeight),
  });
  const professions = new Map<string, Professions>([
    [
      SELF_ID,
      { primary: playerBuild.primaryProfession, secondary: playerBuild.secondaryProfession },
    ],
    [
      TUTOR_ID,
      { primary: tutorBuild.primaryProfession, secondary: tutorBuild.secondaryProfession },
    ],
  ]);
  /** The station the last beat ran. */
  let running: string | undefined;
  const connect = (world: MatchSimulation, descriptor: MapDescriptor): LocalMatchConnection => {
    const connection = createLocalConnection({
      simulation: world,
      selfId: SELF_ID,
      map: descriptor,
      nameOf: (id) =>
        id === SELF_ID ? t("training.you") : id === TUTOR_ID ? t("tutorial.tutor") : "",
      guildOf: () => NO_GUILD,
      professionsOf: (id) => professions.get(id) ?? NO_PROFESSIONS,
    });
    // Walking is locked here, with the connection (#3970, #4588): no flag
    // is left behind for a skip or a leave to clear.
    const send = connection.sendIntent.bind(connection);
    return Object.assign(connection, {
      sendIntent: (intent: ClientIntent): void => {
        if (!lock.drops(intent)) {
          send(intent);
        }
      },
    });
  };
  const portal: GoalMark = {
    id: "tutorial-teleporter",
    kind: "portal",
    position: teleporter,
    layer: ground,
  };
  let stage: Stage = {
    name: "battlefield",
    simulation,
    connection: connect(simulation, map.descriptor),
    ground,
    fixed: [portal],
    dodges: undefined,
    heals: undefined,
    rats: undefined,
    zones: [],
  };
  let highlight: StationHighlight | undefined;
  const markAt = (): Vec2 | undefined => (highlight?.kind === "ground" ? highlight.at : undefined);
  const markLayer = (): number =>
    (highlight?.kind === "ground" ? highlight.layer : undefined) ?? stage.ground;
  const goals = (): readonly GoalMark[] => {
    const at = markAt();
    return at === undefined
      ? stage.fixed
      : [
          ...stage.fixed,
          {
            id: "tutorial-mark",
            kind: "goal",
            position: at,
            layer: markLayer(),
          },
        ];
  };

  const frame = document.createElement("div");
  frame.className = "tutorial-frame";
  frame.dataset.world = stage.name;
  // Where the battlefield's teleporter is (#4588), for the e2e specs to walk into.
  frame.dataset.teleporter = `${String(Math.round(teleporter.x))},${String(Math.round(teleporter.y))}`;
  // The tutor speaks in the chat (#4486), like anyone else in a match:
  // its lines fade, and the chat icon brings them back. Nobody else is
  // there, so what the player types is only shown back to them.
  const chat = mountChat({
    selfId: SELF_ID,
    selfTeam: () => 0,
    send: (channel, text) => {
      chat.add({ channel, fromId: SELF_ID, name: t("training.you"), team: 0, text });
    },
    signetOf: () => undefined,
    // Muting the tutor would hide the lessons (#4595).
    unmutable: new Set([TUTOR_ID]),
  });
  chat.setInMatch(true);
  chat.root.classList.add("tutorial-chat");

  let ended = false;
  let view: MatchView | undefined;
  let request = 0;
  let tutorSent = false;
  let swapping = false;
  let rockfallDodges = 0;
  let atWall: WallTutor | undefined;
  // Station 6's (#3303), read only while it runs: once true, they stay true.
  let tutorTargeted = false;
  let energySpent = false;
  let energyBefore: number | undefined;
  let inClearing: ClearingTutor | undefined;
  // Station 7's (#3310), read only while it runs: the statuses its ground
  // has given, and whether health has dropped, latched.
  const groundGave = new Set<StatusId>();
  let healthDropped = false;
  let healthBefore: number | undefined;
  let onBadGround: BadGroundTutor | undefined;
  // Station 8's (#3316).
  let atRats: RatPocket | undefined;
  // The high ground's (#4591): the tutor sent under the deck, and the bow handed over.
  let highSent = false;
  let bowHanded = false;
  let atBridge: BridgeTutor | undefined;
  // The wash's (#4584): the blinded tutor, walked by the player's pings.
  let atWash: WashTutor | undefined;
  // The statue door's (#4585): the tutor, striking the called statue.
  let atStatues: StatueTutor | undefined;
  // The holy hall's (#4553, #4586): the tutor sent in, and where the relic is.
  let chamberSent = false;
  let relic: ChamberRelic = "floor";
  // The Blessing of the shrine's draws, from the session's seed: one seed draws the same.
  const blessings = createRng(seedFromString(`${seed}-blessing`));
  // The lever's (#4586): the ghost, the tutor and the band there, and
  // whether the player has come through the teleporter.
  let atLever: LeverTutor | undefined;
  let throughTeleporter = false;
  // The statue door's (#4585): whether the player has targeted the call
  // with its key since the station began.
  let calledTargeted = false;
  // The wash's (#4584): the player's newest ping or compass line end since
  // it began, and the newest ping and line segment seen so far, by id.
  let lastPing: Vec2 | undefined;
  let pingSeen = -1;
  let strokeSeen = -1;
  /** The HUD element pulsing now, if any. */
  let pulsing: Element | undefined;
  const pulse = (element: Element | undefined): void => {
    if (element !== pulsing) {
      pulsing?.classList.remove(PULSE_CLASS);
      element?.classList.add(PULSE_CLASS);
      pulsing = element;
    }
  };
  /** The HUD element `selector` names, or what stands in while it is collapsed. */
  const findHud = (selector: string): Element | undefined => {
    const found = parent.querySelector(selector);
    return found === null ? undefined : hudTarget(found);
  };
  const stop = async (): Promise<void> => {
    ended = true;
    cancelAnimationFrame(request);
    pulse(undefined);
    frame.remove();
    chat.dispose();
    await view?.dispose();
    view = undefined;
  };
  const end = (how: TutorialEnd): void => {
    if (!ended) {
      void stop();
      options.onEnd(how);
    }
  };
  // A phone hears the gestures, not the keys (#3782), and climbs down by any way.
  const touch = isTouchOnly((query) => matchMedia(query).matches);
  const say = (line: TutorLine): void => {
    const skills = Object.fromEntries(
      Object.entries(line.skills).map(([slot, id]) => [slot, skillName(id)]),
    );
    // A station's hint comes back every HINT_REPEAT_MS: shown again, not
    // copied, so a player who stalls keeps the earlier lessons (#4486).
    chat.repeat({
      channel: "team",
      fromId: TUTOR_ID,
      name: t("tutorial.tutor"),
      team: 0,
      text: t(touchLine(line.key, touch), { ...skills, keys: line.keys.join(" ") }),
    });
    // What to press under it, the player's own hint rather than the tutor's words.
    if (line.how !== undefined) {
      chat.repeatNotice(t(touchLine(line.how, touch), { keys: line.keys.join(" ") }));
    }
  };
  /** The holy hall (#4553, #4586): its shrine, and the relic where it is. */
  const chamberProp = (): TutorialProp => ({
    id: "tutorial-chamber",
    kind: "chamber",
    position: CHAMBER.shrineAt,
    layer: CHAMBER.layer,
    relicAt: CHAMBER.relic,
    relic,
  });
  /** The blessing's gold ring (#4553) under each living body that holds it, in this stage. */
  const blessingRings = (): readonly TutorialProp[] =>
    blessedBodies(stage.simulation).map(({ position, layer }, k) => ({
      id: `tutorial-blessing-${String(k)}`,
      kind: "blessing-ring",
      position,
      layer,
    }));
  /** The relic on the player's back while they carry it (#4553), and the rings. */
  const relicProps = (): readonly TutorialProp[] => {
    const self = stage.simulation.get(SELF_ID);
    const carried: readonly TutorialProp[] =
      relic === "carried" && self !== undefined
        ? [
            {
              id: "tutorial-relic",
              kind: "carried-relic",
              position: self.position,
              layer: self.layer,
            },
          ]
        : [];
    return [...carried, ...blessingRings()];
  };
  const open = (): Promise<MatchView> => {
    const { connection } = stage;
    if (stage.name === "front") {
      // A match like any other (#3334): its HUD, its end, and no tutor.
      // Out of it, by its end or by Leave, the canyon was done.
      return startMatchView(
        parent,
        {
          onLeave: () => {
            end("done");
          },
          onFinished: () => {
            view?.setEndLine({
              text: t("tutorial.front.end"),
              button: t("tutorial.front.menu"),
              onPress: () => {
                end("done");
              },
              stop: undefined,
            });
          },
        },
        {
          kind: "play",
          connect: () => Promise.resolve(connection),
          ranked: false,
          props: blessingRings,
        },
        options.owner,
      );
    }
    return startMatchView(
      parent,
      {
        onLeave: () => {
          end("skipped");
        },
      },
      {
        kind: "play",
        connect: () => Promise.resolve(connection),
        ranked: false,
        // The holy hall (#4553, #4586) wherever the canyon is.
        props: () => [...(stage.name === "canyon" ? [chamberProp()] : []), ...relicProps()],
        tutorial: {
          party: [SELF_ID, TUTOR_ID],
          goals,
          onCalledTargeted: () => {
            calledTargeted ||= running === "statues";
          },
        },
      },
      options.owner,
    );
  };

  const stations: readonly Station[] = [
    lookStation(teleporter),
    stepInStation(teleporterArea, ground),
    dodgeStation(TUTOR_ID),
    breakWallStation(CRACKED_WALL.maxHealth),
    healStation(TUTOR_ID, TUTORIAL_HEAL_SLOT),
    badGroundStation(BAD_GROUND.past, BAD_GROUND.layer),
    ratsStation(
      RAT_POCKET.pocket,
      { runner: RAT_POCKET.rats[0].id, big: RAT_POCKET.rats[1].id },
      playerBuild.skillBar,
    ),
    highStation(LEDGE),
    bridgeStation(BRIDGE),
    washStation(WASH),
    statuesStation(STATUES),
    chamberStation(CHAMBER),
    leverStation(LEVER),
  ];
  // A seeded start past the last station starts at the last (#3383).
  const firstStation = Math.min(options.firstStation, stations.length - 1);
  const runner = createTutorialRunner(stations, loadKeymap, firstStation);
  // Frozen from the first frame (#4588), unless a seeded start is past the look.
  const lock = createMovementLock(
    firstStation <= stations.findIndex(({ id }) => id === LOOK_STATION),
  );
  // A seeded start past the hall's chamber station (#4553) finds the relic already on the shrine.
  if (firstStation > stations.findIndex(({ id }) => id === "chamber")) {
    relic = "shrine";
  }
  // One past the high ground (#4591) starts with the bow it hands over.
  bowHanded = firstStation > stations.findIndex(({ id }) => id === "high");
  /** The player's build as it stands: with the bow once it is handed over. */
  const armed = (): PlayerBuild => (bowHanded ? withBow(playerBuild) : playerBuild);
  const inView = (point: Vec2): boolean => {
    const look = view?.camera();
    if (look === undefined) {
      return false;
    }
    const { x, y, zoom } = look.view;
    return (
      Math.abs(point.x - x) <= look.viewport.width / 2 / zoom &&
      Math.abs(point.y - y) <= look.viewport.height / 2 / zoom
    );
  };
  let last: number | undefined;
  /**
   * White over the world, its view and simulation dropped, the next one
   * `build` makes built and drawn, then the white fades.
   */
  const enter = async (build: () => Stage): Promise<void> => {
    swapping = true;
    const flash = document.createElement("div");
    flash.className = "tutorial-flash tutorial-flash-hold";
    frame.append(flash);
    await view?.dispose();
    view = undefined;
    // The last world's tutor is not the next one's (#4580).
    delete frame.dataset.tutor;
    stage = build();
    const opened = await open();
    // Stopped while it was being built: `stop` had no view to drop.
    if (ended) {
      await opened.dispose();
      return;
    }
    view = opened;
    frame.dataset.world = stage.name;
    // Over the new view, which was added after them.
    parent.append(chat.root, frame);
    flash.className = "tutorial-flash tutorial-flash-out";
    window.setTimeout(() => {
      flash.remove();
    }, FLASH_MS);
    last = undefined;
    swapping = false;
  };
  /** Into the canyon (#3247), one map (#3792). */
  const canyonStage = (): Stage => {
    // Only a seeded start enters it at a later station (#3383).
    const start = running === undefined ? undefined : SEEDED_STARTS.get(running)?.();
    const canyon = canyonWorld(`${seed}-canyon`, armed(), tutorBuild, start);
    const heals = createHealWatch(SELF_ID, TUTOR_ID, TUTORIAL_HEAL);
    const rats = createRatWatch(
      SELF_ID,
      RAT_POCKET.rats.map(({ id }) => id),
      playerBuild.skillBar,
    );
    const connection = connect(canyon.simulation, canyon.map);
    // Only station 6's strikes and heals: the tutor may meet a boulder before.
    // Station 8's blows on the rats, whenever they land.
    connection.onCombat((message) => {
      if (running === "heal") {
        heals.observe(message);
      }
      rats.observe(message);
    });
    // The tutor goes on ahead, to wait by the mark.
    canyon.simulation.walkTo(TUTOR_ID, canyon.besideMark, canyon.ground);
    return {
      name: "canyon",
      simulation: canyon.simulation,
      connection,
      ground: canyon.ground,
      fixed: [],
      dodges: createDodgeCounter(canyon.zones),
      heals,
      rats,
      zones: canyon.zones,
    };
  };
  /**
   * Back to the front (#3334): a fresh match on the opening fight's map,
   * the pair at their own side's spawn, the tutor one of the bots, which
   * charges in with a yell (#4580). No other line stands over it, and
   * nothing points.
   */
  const frontStage = (): Stage => {
    // The band still standing as the pair leave the canyon goes with them (#4554).
    const band = stage.name === "canyon" ? bandSurvivors(stage.simulation, TUTOR_ID) : [];
    const front = frontWorld(
      `${seed}-front`,
      options.mapId,
      options.teamSize,
      armed(),
      tutorBuild,
      band,
    );
    for (const [id, bot] of front.professions) {
      professions.set(id, bot);
    }
    // The tutor yells and storms in, its band behind it (#4580): one team
    // chat line, which fades as the others do.
    chargeAtFront(front.simulation);
    chat.add({
      channel: "team",
      fromId: TUTOR_ID,
      name: t("tutorial.tutor"),
      team: 0,
      text: t("tutorial.front.charge"),
    });
    highlight = undefined;
    pulse(undefined);
    return {
      name: "front",
      simulation: front.simulation,
      // Its clock counts down to the front's end (#4524), as a match's does.
      connection: Object.assign(connect(front.simulation, front.map.descriptor), {
        timeLimitSeconds: front.timeLimitSeconds,
      }),
      ground: front.ground,
      fixed: [],
      dodges: undefined,
      heals: undefined,
      rats: undefined,
      zones: [],
    };
  };
  /** Where the tutor is, and on which layer (#4554), for the e2e specs to wait on: its charge too (#4580). */
  const showTutor = (world: MatchSimulation): void => {
    const tutorAt = world.get(TUTOR_ID);
    if (tutorAt === undefined) {
      delete frame.dataset.tutor;
    } else {
      frame.dataset.tutor = `${String(Math.round(tutorAt.position.x))},${String(Math.round(tutorAt.position.y))},${String(tutorAt.layer)}`;
    }
  };
  const step = (now: number): void => {
    if (ended) {
      return;
    }
    if (swapping) {
      request = requestAnimationFrame(step);
      return;
    }
    const { simulation: world, connection, dodges, heals, rats } = stage;
    connection.advance(last === undefined ? 0 : Math.min((now - last) / 1000, MAX_STEP_SECONDS));
    last = now;
    // The front is a match like any other: no station reads it. The
    // player's whole team holds the Blessing of the shrine (#4553).
    if (stage.name === "front") {
      blessTeam(world, 0, blessings);
      showTutor(world);
      request = requestAnimationFrame(step);
      return;
    }
    const self = world.get(SELF_ID);
    const tutor = world.get(TUTOR_ID);
    const tally =
      self === undefined
        ? undefined
        : dodges?.observe(world.elapsedSeconds, self.position, self.layer);
    rockfallDodges = tally?.dodges ?? rockfallDodges;
    const wallHealth =
      stage.name === "canyon"
        ? world.breakables.find(({ id }) => id === CRACKED_WALL.id)?.health
        : undefined;
    const bridgeTargetHealth =
      stage.name === "canyon"
        ? world.breakables.find(({ id }) => id === BRIDGE.targetBreakable)?.health
        : undefined;
    // The holy hall's relic (#4553), taken and put on the shrine by the
    // player alone; once there, the pair hold the Blessing of the shrine.
    if (stage.name === "canyon") {
      // Latched only while the lever station runs (#4586): its exit is ground walked earlier.
      throughTeleporter ||= running === "lever" && throughTheTeleporter(world);
      relic = relicStep(world, relic);
      if (relic === "shrine") {
        blessTeam(world, 0, blessings);
      }
    }
    const healing = running === "heal" && heals !== undefined;
    tutorTargeted ||= healing && self?.targetId === TUTOR_ID;
    const energy = self?.combatant.energy;
    energySpent ||=
      healing && energy !== undefined && energyBefore !== undefined && energy < energyBefore;
    energyBefore = energy;
    const { tutorHit, healedTutor } = heals?.tally() ?? { tutorHit: false, healedTutor: false };
    const crossing = running === "bad-ground" && self !== undefined;
    if (crossing) {
      for (const zone of zonesHolding(stage.zones, self.position, self.layer)) {
        const rule = ZONE_RULES[zone.kind];
        if (rule.trigger === "while-inside") {
          rule.statuses.forEach((status) => groundGave.add(status));
        }
      }
    }
    const holding = new Set(self?.combatant.statuses.active.map(({ id }) => id));
    const zoneStatus: ZoneStatus | undefined = crossing
      ? ZONE_STATUSES.find((status) => groundGave.has(status) && holding.has(status))
      : undefined;
    const health = self?.combatant.health;
    healthDropped ||=
      crossing && health !== undefined && healthBefore !== undefined && health < healthBefore;
    healthBefore = health;
    const ratTally = rats?.tally();
    const calls = connection.getCalls();
    const calledId = calls.target?.targetId;
    // Only what the player sends while the wash runs counts there.
    const ping = calls.pings.findLast(({ byId, id }) => byId === SELF_ID && id > pingSeen);
    const stroke = calls.strokes.findLast(({ byId, id }) => byId === SELF_ID && id > strokeSeen);
    const lineEnd = stroke?.points.at(-1);
    if (running === "wash") {
      lastPing =
        lineEnd !== undefined
          ? vec2(lineEnd[0], lineEnd[1])
          : ping !== undefined
            ? vec2(ping.x, ping.y)
            : lastPing;
    }
    pingSeen = ping?.id ?? pingSeen;
    strokeSeen = stroke?.id ?? strokeSeen;
    if (self !== undefined && tutor !== undefined) {
      const beat = runner.tick(
        {
          self: self.position,
          selfLayer: self.layer,
          tutor: tutor.position,
          tutorLayer: tutor.layer,
          inView,
          rockfallDodges,
          hitBy: tally?.hit === true ? "rockfall" : undefined,
          wallHealth,
          bridgeTargetHealth,
          tutorBlind: stage.name === "canyon" && tutorBlind(world),
          tutorInWater: stage.name === "canyon" && tutorInWater(world),
          relic: stage.name === "canyon" ? relic : undefined,
          statueDoorOpen: stage.name === "canyon" && statueDoorOpen(world),
          leverShown: stage.name === "canyon" && leverShown(world),
          teleporterOn: stage.name === "canyon" && teleporterOn(world),
          throughTeleporter,
          tutorHit,
          tutorTargeted,
          healedTutor,
          energySpent,
          zoneStatus,
          healthDropped,
          ratsAlive: atRats?.alive() ?? 0,
          skillsOnRats: ratTally?.skillsOnRats ?? NO_SKILLS,
          selfTarget: self.targetId,
          selfAttack: self.combatant.attack?.targetId,
          ratFled: atRats?.fled() ?? false,
          bigRatDown: ratTally?.knockedDown.has(RAT_POCKET.rats[1].id) ?? false,
          extraRat: atRats?.extra() ?? false,
          calledId,
          calledTargeted,
          lastPing,
        },
        now,
      );
      // The freeze lifts on the frame the step-in's intro is said (#4588),
      // and a move key held through it walks on that frame (#4623).
      const held = lock.hear(beat.say?.key);
      if (held !== undefined) {
        connection.sendIntent(held);
      }
      // A ping is only the station's that it was sent in (#4584).
      if (beat.station !== running) {
        lastPing = undefined;
        calledTargeted = false;
      }
      // Done at the high ground (#4591): the tutor hands the bow over, once.
      if (!bowHanded && running === "high" && beat.station !== "high" && stage.name === "canyon") {
        bowHanded = true;
        handBow(world, SELF_ID, playerBuild);
      }
      running = beat.station;
      highlight = beat.highlight;
      pulse(highlight?.kind === "hud" ? findHud(highlight.element) : undefined);
      // Station 5 is next: the tutor goes to wait by the wall, and joins in
      // once the player has struck it.
      if (atWall === undefined && beat.station === "break-wall" && stage.name === "canyon") {
        atWall = wallTutor(world);
      }
      atWall?.step();
      // Station 6 is next: the tutor walks into the clearing's rockfall, out
      // of it once the rocks have hurt it, and bleeds until it is healed.
      if (inClearing === undefined && beat.station === "heal" && stage.name === "canyon") {
        inClearing = clearingTutor(world);
      }
      if (beat.station === "heal") {
        inClearing?.step(tutorHit, healedTutor);
      }
      // Station 7 is next: the tutor walks round the bad ground to the mark.
      if (onBadGround === undefined && beat.station === "bad-ground" && stage.name === "canyon") {
        onBadGround = badGroundTutor(world);
      }
      onBadGround?.step();
      // Station 8 is next: the tutor goes to the pocket,
      // and the rats are run.
      if (atRats === undefined && beat.station === "rats" && rats !== undefined) {
        atRats = ratPocket(world, rats, allyHealSlot(tutorBuild));
      }
      if (ratTally !== undefined) {
        atRats?.step(ratTally);
      }
      // The high ground is next (#4591): the tutor goes straight under the deck, to wait with the bow.
      if (!highSent && beat.station === "high" && stage.name === "canyon") {
        highSent = true;
        highTutor(world);
      }
      // Station 10 is next: the tutor waits by the drawbridge, and crosses once it is down.
      if (atBridge === undefined && beat.station === "bridge" && stage.name === "canyon") {
        atBridge = bridgeTutor(world);
      }
      if (beat.station === "bridge") {
        atBridge?.step();
      }
      // The wash is next (#4584): the blinded tutor walks to the player's pings
      // until it stands in the pool. Past it, it is never left blind.
      if (atWash === undefined && beat.station === "wash" && stage.name === "canyon") {
        atWash = washTutor(world, (at, layer) => {
          view?.splash(at, layer);
        });
      }
      if (beat.station === "wash") {
        atWash?.step(lastPing);
      } else if (beat.station !== "bridge" && stage.name === "canyon" && tutorBlind(world)) {
        world.cure(TUTOR_ID, "blind");
      }
      // The statue door is next (#4585): the tutor waits before it, and
      // strikes the statue the team calls.
      if (atStatues === undefined && beat.station === "statues" && stage.name === "canyon") {
        atStatues = statueTutor(world);
      }
      if (beat.station === "statues") {
        atStatues?.step(calledId);
      }
      // The holy hall is next (#4553, #4586): the tutor goes in, to wait near the relic.
      if (!chamberSent && beat.station === "chamber" && stage.name === "canyon") {
        chamberSent = true;
        chamberTutor(world);
      }
      // The lever is next (#4586): the ghost goes to show it, the band rises
      // as the teleporter comes on, and the tutor leads it in.
      if (atLever === undefined && beat.station === "lever" && stage.name === "canyon") {
        atLever = leverTutor(world);
      }
      atLever?.step();
      // Station 3 has begun: the tutor goes to stand by the pad.
      if (!tutorSent && beat.say?.key === UNFREEZE_LINE) {
        tutorSent = true;
        world.walkTo(TUTOR_ID, besidePad, ground);
      }
      // How many rockfalls are dodged, for the e2e specs to wait on.
      if (dodges === undefined) {
        delete frame.dataset.dodges;
      } else {
        frame.dataset.dodges = String(rockfallDodges);
      }
      // Where the mark is, and on which layer, for the e2e specs to click.
      const at = markAt();
      if (at === undefined) {
        delete frame.dataset.mark;
        delete frame.dataset.markLayer;
      } else {
        frame.dataset.mark = `${String(Math.round(at.x))},${String(Math.round(at.y))}`;
        frame.dataset.markLayer = String(markLayer());
      }
      showTutor(world);
      // The wall's health (#3302), for the e2e specs to wait on.
      if (wallHealth === undefined) {
        delete frame.dataset.wall;
      } else {
        frame.dataset.wall = String(wallHealth);
      }
      // The rats standing (#3316), for the e2e specs to wait on.
      if (atRats === undefined) {
        delete frame.dataset.rats;
      } else {
        frame.dataset.rats = String(atRats.alive());
      }
      if (beat.say !== undefined) {
        say(beat.say);
      }
      if (beat.finished) {
        // Through the hall's teleporter (#4586), under its praise, and on to the front.
        void enter(frontStage);
      } else if (beat.world !== stage.name && beat.world !== "battlefield") {
        // Into the teleporter together, under its praise.
        void enter(canyonStage);
      }
    }
    request = requestAnimationFrame(step);
  };
  // Skipped at the front (#3334), the canyon was done.
  mountSkipTutorial(frame, () => {
    end(stage.name === "front" ? "done" : "skipped");
  });
  // An e2e build's seeded start past the battlefield (#3383) builds its
  // station's world at once, and never draws the battlefield.
  const first = stations[firstStation];
  if (first === undefined || first.world === "battlefield") {
    view = await open();
    parent.append(chat.root, frame);
  } else {
    running = first.id;
    await enter(canyonStage);
  }
  request = requestAnimationFrame(step);
  return { stop };
}
