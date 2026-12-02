import {
  ZONE_RULES,
  createRng,
  seedFromString,
  vec2,
  zonesHolding,
  type MatchSimulation,
  type MatchZone,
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
import type { MistGateProp, ParasolProp, TutorialProp } from "../render/tutorial-props.js";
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
  BACK_DOOR,
  BAD_GROUND,
  CALL_RATS,
  BRIDGE,
  CHAMBER,
  WASH,
  STATUES,
  backDoorStart,
  backDoorTutor,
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
  JUNCTION,
  LEDGE,
  RAT_POCKET,
  TUNNEL,
  allyHealSlot,
  badGroundTutor,
  callTutor,
  canyonWorld,
  clearingTutor,
  ledgeTutor,
  pingTutor,
  pocketStart,
  ratPocket,
  forkStart,
  gateStart,
  ledgeFootStart,
  portalExitStart,
  throughThePortal,
  tunnelTutor,
  wallStart,
  wallTutor,
  type BackDoorTutor,
  type BadGroundTutor,
  type BridgeTutor,
  type WashTutor,
  type StatueTutor,
  type CallTutor,
  type CanyonStart,
  type ClearingTutor,
  type LedgeTutor,
  type PingTutor,
  type RatPocket,
  type TunnelTutor,
  type WallTutor,
} from "./canyon-world.js";
import { CANYON_EXIT } from "./canyon-map.js";
import { createHealWatch, type HealWatch } from "./heal-watch.js";
import { createDodgeCounter, type DodgeCounter } from "./dodge-count.js";
import { bandSurvivors } from "./minion-band.js";
import { createRatWatch, type RatWatch } from "./rat-watch.js";
import {
  ZONE_STATUSES,
  backDoorStation,
  badGroundStation,
  breakWallStation,
  callStation,
  bridgeStation,
  chamberStation,
  washStation,
  statuesStation,
  climbStation,
  dodgeStation,
  healStation,
  lookStation,
  gateStation,
  pingStation,
  ratsStation,
  stepInStation,
  tunnelStation,
  walkStation,
  type Station,
  type StationHighlight,
  type TutorialWorldName,
  type ZoneStatus,
} from "./stations.js";
import { LOOK_STATION, lockedIntent } from "./movement-lock.js";
import { createTutorialRunner, type TutorLine } from "./tutorial-runner.js";
import {
  SELF_ID,
  TUTORIAL_HEAL,
  TUTORIAL_HEAL_SLOT,
  TUTOR_ID,
  chargeAtFront,
  frontWorld,
  tutorialWorld,
} from "./tutorial-world.js";

/** A long frame is not caught up on, as in the splash fight. */
const MAX_STEP_SECONDS = 0.1;
/** The parasol and deck chair (#3332), scenery in the bay off the junction's south arm (#3792). */
const PARASOL: ParasolProp = {
  id: "tutorial-parasol",
  kind: "parasol",
  position: JUNCTION.bay,
  layer: JUNCTION.layer,
};
/** Station 14's mist gate (#3334), the canyon's way out, at its east end. */
const MIST_GATE: MistGateProp = {
  id: "tutorial-mist-gate",
  kind: "mist-gate",
  position: CANYON_EXIT.position,
  layer: CANYON_EXIT.layer,
};
/**
 * Where an e2e build's seeded start (#3383) puts the pair in the canyon,
 * by the station it starts at; any other starts on the arrival.
 */
const SEEDED_STARTS: ReadonlyMap<string, () => CanyonStart> = new Map([
  ["break-wall", wallStart],
  ["rats", pocketStart],
  ["climb", ledgeFootStart],
  ["bridge", ledgeFootStart],
  ["wash", bridgeAcrossStart],
  ["statues", statuesStart],
  ["chamber", bridgeAcrossStart],
  ["backdoor", backDoorStart],
  ["tunnel", portalExitStart],
  ["ping", forkStart],
  ["gate", gateStart],
]);
/** What a HUD element a station points at wears while it does (#3302). */
const PULSE_CLASS = "tutorial-pulse";
/** The fade back from white once the canyon stands (#3247), as `.tutorial-flash` animates it. */
const FLASH_MS = 800;

/** No skill landed on a rat: what station 8 reads before its rats are there. */
const NO_SKILLS: ReadonlySet<string> = new Set();
/** No rat struck by the tutor: what station 12 reads before its rats are there. */
const NO_HITS: ReadonlySet<string> = new Set();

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
  /** Station 12's watch on its two rats (#3331), in the canyon only. */
  readonly callRats: RatWatch | undefined;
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
  const { map, simulation, playerBuild, tutorBuild, mark, ground, teleporter, besidePad } =
    tutorialWorld(options.mapId, options.teamSize, seed, options.tutorProfession, {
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
    // Walking is locked by the station running (#3970), so it lifts with
    // it: no flag is left behind for a skip or a leave to clear.
    const send = connection.sendIntent.bind(connection);
    return Object.assign(connection, {
      sendIntent: (intent: ClientIntent): void => {
        if (!lockedIntent(running, intent)) {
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
    callRats: undefined,
    zones: [],
  };
  let highlight: StationHighlight | undefined;
  /** A ground mark beside a HUD highlight (#3302). */
  let besideHud: Vec2 | undefined;
  const markAt = (): Vec2 | undefined => (highlight?.kind === "ground" ? highlight.at : besideHud);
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
  // Station 9's (#3323): whether the last walk the player sent was an Alt walk.
  let belowClicked = false;
  let onLedge: LedgeTutor | undefined;
  let atBridge: BridgeTutor | undefined;
  // The wash's (#4584): the blinded tutor, walked by the player's pings.
  let atWash: WashTutor | undefined;
  // The statue door's (#4585): the tutor, striking the called statue.
  let atStatues: StatueTutor | undefined;
  // The holy chamber's (#4553): the tutor sent in, and where the relic is.
  let chamberSent = false;
  let relic: ChamberRelic = "plinth";
  // The Blessing of the shrine's draws, from the session's seed: one seed draws the same.
  const blessings = createRng(seedFromString(`${seed}-blessing`));
  // The back door's (#4554): the tutor there, and whether the player has come through its portal.
  let atBackDoor: BackDoorTutor | undefined;
  let throughPortal = false;
  let inTunnel: TunnelTutor | undefined;
  // Station 12's (#3331) and the statue door's (#4585): whether the player
  // has targeted the call with its key since the station began.
  let calledTargeted = false;
  let atCall: CallTutor | undefined;
  // Station 13's (#3332) and the wash's (#4584): the player's newest ping or
  // compass line end since it began, and the newest ping and line segment
  // seen so far, by id.
  let lastPing: Vec2 | undefined;
  let pingSeen = -1;
  let strokeSeen = -1;
  let atFork: PingTutor | undefined;
  // Station 14's (#3334): the tutor has been sent on to the gate.
  let gateSent = false;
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
  /** The holy chamber (#4553): its plinth, shrine and ghost, and the relic where it is. */
  const chamberProp = (): TutorialProp => ({
    id: "tutorial-chamber",
    kind: "chamber",
    position: CHAMBER.ghost,
    layer: CHAMBER.layer,
    relicAt: CHAMBER.relic,
    shrineAt: CHAMBER.shrineAt,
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
        // The parasol in its bay (#3332), the mist gate (#3334) and the
        // holy chamber (#4553) wherever the canyon is.
        props: () => [
          ...(stage.name === "canyon" ? [MIST_GATE, PARASOL, chamberProp()] : []),
          ...relicProps(),
        ],
        tutorial: {
          party: [SELF_ID, TUTOR_ID],
          goals,
          onWalk: (below) => {
            belowClicked = below;
          },
          onCalledTargeted: () => {
            calledTargeted ||= running === "call" || running === "statues";
          },
        },
      },
      options.owner,
    );
  };

  const stations: readonly Station[] = [
    walkStation(mark, ground),
    lookStation(teleporter),
    stepInStation(teleporter, ground),
    dodgeStation(TUTOR_ID),
    breakWallStation(CRACKED_WALL.maxHealth),
    healStation(TUTOR_ID, TUTORIAL_HEAL_SLOT),
    badGroundStation(BAD_GROUND.past, BAD_GROUND.layer),
    ratsStation(
      RAT_POCKET.pocket,
      { runner: RAT_POCKET.rats[0].id, big: RAT_POCKET.rats[1].id },
      playerBuild.skillBar,
    ),
    climbStation(LEDGE.footprint, LEDGE.stairs, LEDGE.upper, LEDGE.lower),
    bridgeStation(BRIDGE),
    washStation(WASH),
    statuesStation(STATUES),
    chamberStation(CHAMBER),
    backDoorStation(BACK_DOOR),
    tunnelStation(TUNNEL.footprint, TUNNEL.under, TUNNEL.above, TUNNEL.mark),
    callStation(),
    pingStation(JUNCTION),
    gateStation(CANYON_EXIT.position, CANYON_EXIT.layer),
  ];
  // A seeded start past the last station starts at the last (#3383).
  const firstStation = Math.min(options.firstStation, stations.length - 1);
  const runner = createTutorialRunner(stations, loadKeymap, firstStation);
  // A seeded start past the chamber (#4553) finds the relic already on the shrine.
  if (firstStation > stations.findIndex(({ id }) => id === "chamber")) {
    relic = "shrine";
  }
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
    const canyon = canyonWorld(`${seed}-canyon`, playerBuild, tutorBuild, start);
    const heals = createHealWatch(SELF_ID, TUTOR_ID, TUTORIAL_HEAL);
    const rats = createRatWatch(
      SELF_ID,
      TUTOR_ID,
      RAT_POCKET.rats.map(({ id }) => id),
      playerBuild.skillBar,
    );
    const callRats = createRatWatch(
      SELF_ID,
      TUTOR_ID,
      CALL_RATS.rats.map(({ id }) => id),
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
      callRats.observe(message);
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
      callRats,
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
      playerBuild,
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
    besideHud = undefined;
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
      callRats: undefined,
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
    const { simulation: world, connection, dodges, heals, rats, callRats } = stage;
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
    // The holy chamber's relic (#4553), taken and put on the shrine by the
    // player alone; once there, the pair hold the Blessing of the shrine.
    if (stage.name === "canyon") {
      throughPortal ||= throughThePortal(world);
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
    const callTally = callRats?.tally();
    const calls = connection.getCalls();
    const calledId = calls.target?.targetId;
    // Only what the player sends while station 13 runs counts there.
    const ping = calls.pings.findLast(({ byId, id }) => byId === SELF_ID && id > pingSeen);
    const stroke = calls.strokes.findLast(({ byId, id }) => byId === SELF_ID && id > strokeSeen);
    const lineEnd = stroke?.points.at(-1);
    if (running === "ping" || running === "wash") {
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
          backDoorOpen: stage.name === "canyon" && world.gates[BACK_DOOR.gate]?.open === true,
          throughPortal,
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
          belowClicked,
          calledId,
          hitByTutor: callTally?.hitByTutor ?? NO_HITS,
          calledTargeted,
          calledLost: atCall?.lost() ?? false,
          lastPing,
        },
        now,
      );
      // The look station halts a walk still under way from the one before (#3970).
      if (beat.station === LOOK_STATION && running !== LOOK_STATION) {
        connection.sendIntent({ kind: "stop" });
      }
      // A ping is only the station's that it was sent in (#4584).
      if (beat.station !== running) {
        lastPing = undefined;
        calledTargeted = false;
      }
      running = beat.station;
      highlight = beat.highlight;
      besideHud = beat.mark;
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
      // Station 9 is next: the tutor keeps beside the player, by the stairs.
      if (onLedge === undefined && beat.station === "climb" && stage.name === "canyon") {
        onLedge = ledgeTutor(world);
      }
      // Only while it is on: it keeps beside the player wherever they go.
      if (beat.station === "climb") {
        onLedge?.step();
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
      // The holy chamber is next (#4553): the tutor goes in, to wait by its door.
      if (!chamberSent && beat.station === "chamber" && stage.name === "canyon") {
        chamberSent = true;
        chamberTutor(world);
      }
      // The back door is next (#4554): the tutor waits by it, the band rises
      // as it opens, and both follow the player through its portal.
      if (atBackDoor === undefined && beat.station === "backdoor" && stage.name === "canyon") {
        atBackDoor = backDoorTutor(world);
      }
      // On past the praise, the next station begun, until the tutor is out of the portal.
      const portalTaken = atBackDoor?.through() ?? true;
      if (!portalTaken) {
        atBackDoor?.step();
      }
      // Station 11 is next: the tutor waits at the tunnel's west steps, then
      // goes through it behind the player.
      if (
        inTunnel === undefined &&
        portalTaken &&
        beat.station === "tunnel" &&
        stage.name === "canyon"
      ) {
        inTunnel = tunnelTutor(world);
      }
      // Only while it is on: the tutor walks on to station 12 from wherever it is.
      if (beat.station === "tunnel") {
        inTunnel?.step();
      }
      // Station 12 is next: the tutor waits by the two rats, and attacks the one called.
      if (atCall === undefined && beat.station === "call" && callRats !== undefined) {
        atCall = callTutor(world, callRats);
      }
      // Station 13 is next: once the called rat is down, the tutor walks to
      // the junction and takes the arm the player pings; until then it fights on.
      const callDown = calledId === undefined || world.get(calledId)?.combatant.dead !== false;
      if (atFork === undefined && beat.station === "ping" && callDown) {
        atFork = pingTutor(world);
      }
      if (callTally !== undefined && atFork === undefined) {
        atCall?.step(calledId, callTally);
      }
      atFork?.step(beat.station === "ping" ? lastPing : undefined);
      // Station 3 has begun: the tutor goes to stand by the pad.
      if (!tutorSent && highlight?.kind === "ground" && highlight.at === teleporter) {
        tutorSent = true;
        world.walkTo(TUTOR_ID, besidePad, ground);
      }
      // Station 14 has begun (#3334): the tutor goes on into the mist gate.
      if (!gateSent && beat.station === "gate") {
        gateSent = true;
        world.walkTo(TUTOR_ID, CANYON_EXIT.position, CANYON_EXIT.layer);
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
        // Through the mist gate, under its praise, and out at the pair's own spawn.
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
