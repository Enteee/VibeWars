import type { Vec2 } from "@vibewars/game-core";
import { pointInShape, shapeVertices } from "@vibewars/game-maps/geometry";
import type { Shape } from "@vibewars/game-maps/schema";

import type { MessageKey } from "../i18n/index.js";
import type { KeyAction } from "../input/keymap.js";
import { LOOK_STATION } from "./movement-lock.js";

/**
 * What a station's check reads (#3218): where the player and the tutor
 * stand, and what the camera shows (#3222).
 */
export interface TutorialView {
  readonly self: Vec2;
  /** The layer the player's body is on: a mark is stood on from its own layer. */
  readonly selfLayer: number;
  readonly tutor: Vec2;
  /** The layer the tutor's body is on (#4587). */
  readonly tutorLayer: number;
  /** Whether `point`, on the ground, is on screen now. */
  readonly inView: (point: Vec2) => boolean;
  /** The rockfalls dodged so far in the canyon (#3247): it only grows. */
  readonly rockfallDodges: number;
  /** What hit the player since the last look, if anything did. */
  readonly hitBy: "rockfall" | undefined;
  /** The health of the canyon's cracked wall (#3302), or none outside the canyon. */
  readonly wallHealth: number | undefined;
  /** The health of station 10's target (#4527), or none outside the canyon. */
  readonly bridgeTargetHealth: number | undefined;
  /** Where the holy chamber's relic is (#4553), or none outside the canyon. */
  readonly relic: RelicPlace | undefined;
  /** The tutor is blind (#4584). */
  readonly tutorBlind: boolean;
  /** The tutor stands in the wash's pool (#4584). */
  readonly tutorInWater: boolean;
  /** The statue door stands open (#4585). */
  readonly statueDoorOpen: boolean;
  /** The holy chamber's back door stands open (#4554). */
  readonly backDoorOpen: boolean;
  /** The player has come through the back door's portal (#4554): once true, it stays true. */
  readonly throughPortal: boolean;
  /** A zone's strike has hurt the tutor (#3303): once true, it stays true. */
  readonly tutorHit: boolean;
  /** The player has targeted the tutor: once true, it stays true. */
  readonly tutorTargeted: boolean;
  /** The player's heal has landed on the tutor after that hit: once true, it stays true. */
  readonly healedTutor: boolean;
  /** The player's energy has dropped, as a skill spends it: once true, it stays true. */
  readonly energySpent: boolean;
  /**
   * The status the bad ground gives the player now (#3310), the first of
   * `ZONE_STATUSES` if there are several, or none: a rock's does not count.
   */
  readonly zoneStatus: ZoneStatus | undefined;
  /** The player's health has dropped in station 7 (#3310): once true, it stays true. */
  readonly healthDropped: boolean;
  /** Station 8's rats still standing (#3316), the extra one among them; none outside it. */
  readonly ratsAlive: number;
  /** The skill ids from the player's bar that have landed on a rat: it only grows. */
  readonly skillsOnRats: ReadonlySet<string>;
  /** Whom the player has targeted now, if anyone. */
  readonly selfTarget: string | undefined;
  /** Whom or what the player is attacking (#4585), if anything. */
  readonly selfAttack: string | undefined;
  /** Station 8's runner has fled the player's first blow: once true, it stays true. */
  readonly ratFled: boolean;
  /** Station 8's big rat has been knocked down: once true, it stays true. */
  readonly bigRatDown: boolean;
  /** The rats died before two skills landed, so one more came: once true, it stays true. */
  readonly extraRat: boolean;
  /** The last walk the player sent was an Alt walk, to the ground under the click (#3323). */
  readonly belowClicked: boolean;
  /** Whom the player's team has called (#3331), if anyone. */
  readonly calledId: string | undefined;
  /** The rats the tutor has struck at station 12: it only grows. */
  readonly hitByTutor: ReadonlySet<string>;
  /** The player has targeted the team's call with its key since station 12 or the statue door (#4585) began. */
  readonly calledTargeted: boolean;
  /** A rat called at station 12 died before the tutor struck it: once true, it stays true. */
  readonly calledLost: boolean;
  /**
   * Where the player last pinged at station 13 (#3332) or the wash
   * (#4584): the newest ping, or the last point of the newest compass
   * line, since the station began; none yet.
   */
  readonly lastPing: Vec2 | undefined;
}

/** The statuses station 7's ground gives (#3310): the mire's, then the molten strip's. */
export const ZONE_STATUSES = ["mired", "burning", "crippled"] as const;
export type ZoneStatus = (typeof ZONE_STATUSES)[number];

/**
 * The world a station runs in (#3247): the battlefield it starts on, or
 * the canyon past the teleporter, one map (#3792).
 */
export type TutorialWorldName = "battlefield" | "canyon";

/** What a station points at: a mark on the ground, or a HUD element by its selector. */
export type StationHighlight =
  | {
      readonly kind: "ground";
      readonly at: Vec2;
      /** The layer it glows on (#3323): the world's ground where it names none. */
      readonly layer?: number;
    }
  | { readonly kind: "hud"; readonly element: string };

/** A line a station says once, when the view first shows what it is about. */
export interface StationAside {
  readonly line: MessageKey;
  /** The skills the line names, by its placeholder: `{ bash: "warrior.hammer-bash" }` (#3316). */
  readonly skills?: Readonly<Record<string, string>>;
  readonly when: (view: TutorialView) => boolean;
  /** What the HUD points at while this aside stands, over the station's own. */
  readonly highlight?: StationHighlight;
}

/** One beat of the tutorial (`docs/tutorial/playbook.md`): data, not code. */
export interface Station {
  readonly id: string;
  /**
   * i18n keys: said first, again after a while of nothing, and once it is
   * done; `how` stands under the first two, with the keys in it.
   */
  readonly lines: {
    readonly intro: MessageKey;
    readonly hint: MessageKey;
    readonly praise: MessageKey;
    readonly how: MessageKey;
    /** Said when the player is hit, at most once every `HIT_REPEAT_MS`, where a station has one. */
    readonly hit?: MessageKey;
  };
  readonly world: TutorialWorldName;
  /** The actions whose keys the lines show, as the player has them bound. */
  readonly keys?: readonly KeyAction[];
  /**
   * What it points at, or nothing: a look around has no one place. One that
   * moves as the player goes (#3303) is read from each look.
   */
  readonly highlight:
    StationHighlight | ((view: TutorialView) => StationHighlight | undefined) | undefined;
  /** A mark on the ground beside a HUD highlight (#3302), while this returns one. */
  readonly mark?: (view: TutorialView) => Vec2 | undefined;
  /** A line said once, the first look at which `when` holds (#3302). */
  readonly reaction?: StationAside;
  /**
   * Lines each said once, the first look at which its `when` holds, that
   * are no reaction: the hint goes on being said after them (#3303).
   */
  readonly asides?: readonly StationAside[];
  /** Its intro waits until this holds or it is done (#4553): a voice heard only near it. */
  readonly heard?: (view: TutorialView) => boolean;
  readonly done: (view: TutorialView) => boolean;
}

/** How close to a ground mark the player's body counts as on it, in world units. */
export const MARK_REACH = 40;

/**
 * Whether the player stands on the mark at `at` on `layer`: near it, and
 * on its layer, never under it on a floor below or over it on a deck.
 */
function onMark(view: TutorialView, at: Vec2, layer: number): boolean {
  return (
    view.selfLayer === layer && Math.hypot(view.self.x - at.x, view.self.y - at.y) <= MARK_REACH
  );
}

/** Station 1 (playbook §1): walk to the glowing mark by the tutor, on `layer`. */
export function walkStation(mark: Vec2, layer: number): Station {
  return {
    id: "walk",
    world: "battlefield",
    lines: {
      intro: "tutorial.walk.intro",
      hint: "tutorial.walk.hint",
      praise: "tutorial.walk.praise",
      how: "tutorial.walk.how",
    },
    keys: ["move-up", "move-left", "move-down", "move-right"],
    highlight: { kind: "ground", at: mark },
    done: (view) => onMark(view, mark, layer),
  };
}

/**
 * Station 2 (playbook §2): find the teleporter north of the pair. It is
 * done the moment it comes into view (#3970), by a drag, the wheel or a
 * pinch alike. The right button has no key in the keymap, so the lines
 * name the mouse. The session locks walking while it runs.
 */
export function lookStation(teleporter: Vec2): Station {
  let seen = false;
  return {
    id: LOOK_STATION,
    world: "battlefield",
    lines: {
      intro: "tutorial.look.intro",
      hint: "tutorial.look.hint",
      praise: "tutorial.look.praise",
      how: "tutorial.look.how",
    },
    highlight: undefined,
    done: (view) => {
      // Seen at some moment, not only while the drag is held.
      seen ||= view.inView(teleporter);
      return seen;
    },
  };
}

/** Station 3 (playbook §3): step onto the teleporter's pad, on `layer`, where its goal glows. */
export function stepInStation(pad: Vec2, layer: number): Station {
  return {
    id: "step-in",
    world: "battlefield",
    lines: {
      intro: "tutorial.stepIn.intro",
      hint: "tutorial.stepIn.hint",
      praise: "tutorial.stepIn.praise",
      how: "tutorial.stepIn.how",
    },
    keys: ["move-up", "move-left", "move-down", "move-right"],
    highlight: { kind: "ground", at: pad },
    done: (view) => onMark(view, pad, layer),
  };
}

/** How many rockfalls station 4 has the player dodge. */
export const DODGES_NEEDED = 3;

/** How near the tutor, on its layer, the player has caught up with it (#4587), in world units. */
export const CATCH_UP = 120;

/** Whether the player stands within `CATCH_UP` of the tutor, on its layer, ahead or behind. */
function caughtUp(view: TutorialView): boolean {
  return (
    view.selfLayer === view.tutorLayer &&
    Math.hypot(view.self.x - view.tutor.x, view.self.y - view.tutor.y) <= CATCH_UP
  );
}

/**
 * Station 4 (playbook §4), in the canyon: dodge `DODGES_NEEDED`
 * rockfalls, then catch up with the tutor (#4587), wherever it is. A hit
 * neither counts nor undoes a dodge. Nothing glows on the ground: once
 * the dodges are done, the tutor's row in the party window, `tutorId`'s,
 * pulses.
 */
export function dodgeStation(tutorId: string): Station {
  return {
    id: "dodge",
    world: "canyon",
    lines: {
      intro: "tutorial.dodge.intro",
      hint: "tutorial.dodge.hint",
      praise: "tutorial.dodge.praise",
      how: "tutorial.dodge.how",
      hit: "tutorial.dodge.hit",
    },
    keys: ["move-up", "move-left", "move-down", "move-right"],
    highlight: (view) =>
      view.rockfallDodges >= DODGES_NEEDED
        ? { kind: "hud", element: partyRow(tutorId) }
        : undefined,
    done: (view) => view.rockfallDodges >= DODGES_NEEDED && caughtUp(view),
  };
}

/**
 * Station 5 (playbook §5), in the canyon: target the cracked wall and
 * break it. The target frame pulses throughout, and nothing glows on the
 * ground (#4587); the tutor reacts once to the first blow, the wall below
 * its `maxHealth`. A wall broken before the station begins is done at once.
 */
export function breakWallStation(maxHealth: number): Station {
  return {
    id: "break-wall",
    world: "canyon",
    lines: {
      intro: "tutorial.wall.intro",
      hint: "tutorial.wall.hint",
      praise: "tutorial.wall.praise",
      how: "tutorial.wall.how",
    },
    // A wall is targeted by a click: `target-closest` picks bodies only.
    keys: ["attack"],
    highlight: { kind: "hud", element: ".hud-target" },
    reaction: {
      line: "tutorial.wall.firstHit",
      when: (view) => view.wallHealth !== undefined && view.wallHealth < maxHealth,
    },
    done: (view) => view.wallHealth === 0,
  };
}

/** The tutor's row in the party window (#3303): where an ally is targeted by name. */
export function partyRow(memberId: string): string {
  return `.party-row[data-member="${memberId}"]`;
}

/** The skill bar's slot `slot`, from 0 (#3303). */
export function skillSlot(slot: number): string {
  return `.hud-skill:nth-child(${String(slot + 1)})`;
}

/**
 * Station 6 (playbook §6), in the canyon's clearing: a rock hits the
 * tutor, which says so, and the player heals it. The tutor's row in the party window
 * pulses until the tutor is targeted, then the heal's slot, `healSlot`,
 * does. Done once the player's heal lands on the tutor after a strike
 * hurt it: a heal before the hit does not count. The first time the
 * player's energy drops, the tutor names the bar once.
 */
export function healStation(tutorId: string, healSlot: number): Station {
  return {
    id: "heal",
    world: "canyon",
    lines: {
      intro: "tutorial.heal.intro",
      hint: "tutorial.heal.hint",
      praise: "tutorial.heal.praise",
      how: "tutorial.heal.how",
      hit: "tutorial.dodge.hit",
    },
    keys: ["skill-8"],
    highlight: (view) => ({
      kind: "hud",
      element: view.tutorTargeted ? skillSlot(healSlot) : partyRow(tutorId),
    }),
    asides: [
      { line: "tutorial.heal.ow", when: (view) => view.tutorHit },
      { line: "tutorial.heal.energy", when: (view) => view.energySpent },
    ],
    done: (view) => view.tutorHit && view.healedTutor,
  };
}

/** The effects monitor (#3310), where a status shows as an icon and a draining bar. */
export const EFFECTS_MONITOR = ".effects-monitor";
/** The target frame's effects row (#4584): the conditions on whoever the player has targeted. */
export const TARGET_EFFECTS = `.hud-target ${EFFECTS_MONITOR}`;
/** The player's health bar on the HUD (#3310). */
export const HEALTH_BAR = ".hud-bar-health";

/**
 * Station 7 (playbook §7), in the canyon: get past the bad ground, into
 * `past` on `layer` (#4587), the trail's full width beyond it, through
 * the mud or round it. Nothing glows on the ground. The first status the
 * ground gives the player gets one line, the mire's or the molten strip's,
 * and the effects monitor pulses until that status runs out; a later one
 * gets neither. The first drop in health gets the health bar's line,
 * pointing at it. Done in `past`, however the player came.
 */
export function badGroundStation(past: Shape, layer: number): Station {
  /** The first status the ground gave, and whether it has run out since. */
  let first: ZoneStatus | undefined;
  let ranOut = false;
  const look = (view: TutorialView): { first: ZoneStatus | undefined; showing: boolean } => {
    first ??= view.zoneStatus;
    ranOut ||= first !== undefined && view.zoneStatus === undefined;
    return { first, showing: first !== undefined && !ranOut };
  };
  return {
    id: "bad-ground",
    world: "canyon",
    lines: {
      intro: "tutorial.ground.intro",
      hint: "tutorial.ground.hint",
      praise: "tutorial.ground.praise",
      how: "tutorial.ground.how",
    },
    keys: ["move-up", "move-left", "move-down", "move-right"],
    highlight: (view) =>
      look(view).showing ? { kind: "hud", element: EFFECTS_MONITOR } : undefined,
    asides: [
      { line: "tutorial.ground.mired", when: (view) => look(view).first === "mired" },
      {
        line: "tutorial.ground.burning",
        when: (view) => {
          const { first: status } = look(view);
          return status === "burning" || status === "crippled";
        },
      },
      {
        line: "tutorial.ground.health",
        when: (view) => view.healthDropped,
        highlight: { kind: "hud", element: HEALTH_BAR },
      },
    ],
    done: (view) => view.selfLayer === layer && pointInShape(view.self, past),
  };
}

/** The skills station 8 names (#3316), as the player's build holds them. */
export const RAT_SKILLS = {
  runner: "warrior.protectors-strike",
  bash: "warrior.hammer-bash",
  crush: "warrior.crushing-blow",
} as const;

/** How many distinct skills must land on the rats before station 8 is done (#3316). */
export const SKILLS_ON_RATS = 2;

/** Station 8's rats with a lesson each (#3316): the one that runs, and the big one. */
export interface StationRats {
  readonly runner: string;
  readonly big: string;
}

/** The slot of `skill` on `skillBar`, from 0. */
function slotOf(skillBar: readonly (string | null)[], skill: string): number {
  const slot = skillBar.indexOf(skill);
  if (slot < 0) {
    throw new Error(`station 8: ${skill} is not on the player's bar`);
  }
  return slot;
}

/**
 * Station 8 (playbook §8), at the canyon's rat pocket, `pocket`: three
 * rats, killed with at least two different skills. The player's build
 * has no ranged, area or condition skill, so the lesson is combos: the
 * runner, targeted, lights Protector's Strike, and its line is said once
 * it flees; the big rat, targeted, lights Hammer Bash, then Crushing Blow
 * once it is down. Otherwise the pocket is marked. If the rats died with
 * too few skills, one more came, and its line is said once. Done with no
 * rat standing and `SKILLS_ON_RATS` skills landed.
 */
export function ratsStation(
  pocket: Vec2,
  rats: StationRats,
  skillBar: readonly (string | null)[],
): Station {
  const runner = slotOf(skillBar, RAT_SKILLS.runner);
  const bash = slotOf(skillBar, RAT_SKILLS.bash);
  const crush = slotOf(skillBar, RAT_SKILLS.crush);
  return {
    id: "rats",
    world: "canyon",
    lines: {
      intro: "tutorial.rats.intro",
      hint: "tutorial.rats.hint",
      praise: "tutorial.rats.praise",
      how: "tutorial.rats.how",
    },
    keys: ["target-next", "target-closest"],
    highlight: (view) => {
      if (view.selfTarget === rats.runner) {
        return { kind: "hud", element: skillSlot(runner) };
      }
      if (view.selfTarget === rats.big) {
        return { kind: "hud", element: skillSlot(view.bigRatDown ? crush : bash) };
      }
      return { kind: "ground", at: pocket };
    },
    asides: [
      {
        line: "tutorial.rats.runs",
        skills: { skill: RAT_SKILLS.runner },
        when: (view) => view.ratFled,
      },
      {
        line: "tutorial.rats.big",
        skills: { bash: RAT_SKILLS.bash, crush: RAT_SKILLS.crush },
        when: (view) => view.selfTarget === rats.big,
      },
      { line: "tutorial.rats.again", when: (view) => view.extraRat },
    ],
    done: (view) => view.ratsAlive === 0 && view.skillsOnRats.size >= SKILLS_ON_RATS,
  };
}

/** The middle of `shape`'s bounds. */
export function shapeCentre(shape: Shape): Vec2 {
  const corners = shapeVertices(shape);
  const xs = corners.map(({ x }) => x);
  const ys = corners.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/**
 * Station 9 (playbook §9), in the canyon: up onto `ledge`,
 * on `upper`, then down to the ground under it, on `lower`. The mark is
 * on the ledge until the player has stood on it, then under its middle;
 * the cursor's rings teach the rest. Any way down counts, but one that was
 * no Alt walk (or long-press, #3878) gets the tip, once. Done under the
 * ledge, after it.
 */
export function climbStation(ledge: Shape, stairs: Shape, upper: number, lower: number): Station {
  const centre = shapeCentre(ledge);
  /** The player has stood on the ledge; then has come down, and whether by an Alt walk. */
  let up = false;
  let down: { readonly byAlt: boolean } | undefined;
  const look = (view: TutorialView): { up: boolean; down: typeof down } => {
    // Not on its stairs (#3343): their top overlaps the ledge, and a walk
    // ordered from there can still take the player back down them.
    up ||=
      view.selfLayer === upper &&
      pointInShape(view.self, ledge) &&
      !pointInShape(view.self, stairs);
    if (up && down === undefined && view.selfLayer === lower) {
      down = { byAlt: view.belowClicked };
    }
    return { up, down };
  };
  return {
    id: "climb",
    world: "canyon",
    lines: {
      intro: "tutorial.climb.intro",
      hint: "tutorial.climb.hint",
      praise: "tutorial.climb.praise",
      how: "tutorial.climb.how",
    },
    highlight: (view) => ({ kind: "ground", at: centre, layer: look(view).up ? lower : upper }),
    asides: [
      { line: "tutorial.climb.under", when: (view) => look(view).up },
      {
        line: "tutorial.climb.tip",
        when: (view) => {
          const { down: came } = look(view);
          return came !== undefined && !came.byAlt;
        },
      },
    ],
    done: (view) => look(view).up && view.selfLayer === lower && pointInShape(view.self, ledge),
  };
}

/** What station 10 needs of the canyon (#4527): `BRIDGE` in `canyon-world.ts`. */
export interface BridgeStationSite {
  readonly targetId: string;
  readonly lower: number;
  readonly upper: number;
  readonly shootFrom: Vec2;
  readonly beyond: Shape;
  readonly across: Vec2;
}

/**
 * Station 10 (playbook §10, #4527), in the canyon: a drawbridge raised
 * in a wall, and its target beyond the wall, which only the high ground
 * sees. The player climbs the ledge, takes out the bow and shoots it; the
 * bridge comes down, and the tutor says so then. Tried from below, the tutor says why not, once.
 * Done once the target is down and the player is across.
 */
export function bridgeStation(site: BridgeStationSite): Station {
  const down = (view: TutorialView): boolean => view.bridgeTargetHealth === 0;
  return {
    id: "bridge",
    world: "canyon",
    lines: {
      intro: "tutorial.bridge.intro",
      hint: "tutorial.bridge.hint",
      praise: "tutorial.bridge.praise",
      how: "tutorial.bridge.how",
    },
    keys: ["weapon-set-2"],
    highlight: (view) =>
      down(view)
        ? { kind: "ground", at: site.across, layer: site.lower }
        : { kind: "ground", at: site.shootFrom, layer: site.upper },
    // Said as the bridge comes down, which ends the hint: the walk across is no nag (#4527).
    reaction: { line: "tutorial.bridge.down", when: down },
    asides: [
      {
        line: "tutorial.bridge.ground",
        when: (view) =>
          !down(view) && view.selfLayer === site.lower && view.selfTarget === site.targetId,
      },
    ],
    done: (view) =>
      down(view) && view.selfLayer === site.lower && pointInShape(view.self, site.beyond),
  };
}

/** What the wash needs of the canyon (#4584): `WASH` in `canyon-world.ts`. */
export interface WashStationSite {
  readonly middle: Vec2;
}

/** How far from the pool's middle a ping still calls the tutor to it (#4584). */
export const NEAR_THE_POOL = 160;

/**
 * The wash (playbook, "The wash", #4584), past the drawbridge, whose
 * dust blinded the tutor: it cries out, the target frame's effects row,
 * the tutor targeted and Blind on it, is lit while conditions are
 * explained, then the tutor asks to
 * be pinged to the water. Blind, it walks to each ping, the newest; one
 * far from the pool gets a word, once. Merges the blinding's lines in as
 * its intro and first asides: there is nothing to do between them. Done
 * once the tutor, in the pool, is cured.
 */
export function washStation(site: WashStationSite): Station {
  return {
    id: "wash",
    world: "canyon",
    lines: {
      intro: "tutorial.blind.cry",
      hint: "tutorial.wash.hint",
      praise: "tutorial.wash.praise",
      how: "tutorial.ping.how",
    },
    highlight: { kind: "hud", element: ".compass" },
    asides: [
      {
        line: "tutorial.blind.intro",
        when: () => true,
        highlight: { kind: "hud", element: TARGET_EFFECTS },
      },
      { line: "tutorial.wash.intro", when: () => true },
      {
        line: "tutorial.wash.wrong",
        when: (view) =>
          view.lastPing !== undefined &&
          Math.hypot(view.lastPing.x - site.middle.x, view.lastPing.y - site.middle.y) >
            NEAR_THE_POOL,
      },
    ],
    done: (view) => view.tutorInWater && !view.tutorBlind,
  };
}

/** What the statue door needs of the canyon (#4585): `STATUES` in `canyon-world.ts`. */
export interface StatuesStationSite {
  /** The statues' target ids. */
  readonly statues: readonly string[];
}

/**
 * The statue door (playbook, "The statue door", #4585), past the wash:
 * two statues struck together open it. The player calls one, which the
 * tutor strikes, and strikes the other. The target bar, where a call is
 * made, is lit. Once the player targets the call with its key, that is
 * said once; once they strike the statue the tutor is on, they are sent
 * to the other. Done once the door is open, however it was struck.
 */
export function statuesStation(site: StatuesStationSite): Station {
  return {
    id: "statues",
    world: "canyon",
    lines: {
      intro: "tutorial.statues.intro",
      hint: "tutorial.statues.hint",
      praise: "tutorial.statues.praise",
      how: "tutorial.statues.how",
    },
    keys: ["target-called"],
    highlight: { kind: "hud", element: ".hud-target" },
    asides: [
      { line: "tutorial.call.t", when: (view) => view.calledTargeted },
      {
        line: "tutorial.statues.same",
        when: (view) =>
          view.calledId !== undefined &&
          site.statues.includes(view.calledId) &&
          view.selfAttack === view.calledId,
      },
    ],
    done: (view) => view.statueDoorOpen,
  };
}

/** Where the holy chamber's relic is (#4553): on its plinth, carried by the player, or on the shrine. */
export type RelicPlace = "plinth" | "carried" | "shrine";

/** What the chamber station needs of the canyon (#4553): `CHAMBER` in `canyon-world.ts`. */
export interface ChamberStationSite {
  readonly layer: number;
  readonly relic: Vec2;
  readonly shrineAt: Vec2;
  readonly ghost: Vec2;
}

/** How far the chamber's ghost's voice carries (#4553): its line waits until the player is this near. */
export const GHOST_SPEAKS = 180;

/**
 * The holy chamber (playbook, "The holy chamber", #4553), past the
 * drawbridge: its ghostly hero, once the player comes near, bids them
 * bring the relic to the shrine. The player walks over the relic, which they then carry, and
 * onto the shrine's mark with it. Done once the relic is on the shrine,
 * with the blessing it gives said first.
 */
export function chamberStation(site: ChamberStationSite): Station {
  const placed = (view: TutorialView): boolean => view.relic === "shrine";
  return {
    id: "chamber",
    world: "canyon",
    lines: {
      intro: "tutorial.chamber.intro",
      hint: "tutorial.chamber.hint",
      praise: "tutorial.chamber.praise",
      how: "tutorial.chamber.how",
    },
    highlight: (view) =>
      view.relic === "plinth"
        ? { kind: "ground", at: site.relic, layer: site.layer }
        : { kind: "ground", at: site.shrineAt, layer: site.layer },
    // Said as the relic lands, before the praise: the pair are blessed (#4553).
    asides: [{ line: "tutorial.chamber.blessed", when: placed }],
    heard: (view) =>
      view.selfLayer === site.layer &&
      Math.hypot(view.self.x - site.ghost.x, view.self.y - site.ghost.y) <= GHOST_SPEAKS,
    done: placed,
  };
}
/** Where the back door's lever is (#4554), and its layer. */
export interface BackDoorStationSite {
  readonly layer: number;
  readonly lever: Vec2;
  /** The middle of the portal's entry, behind the door. */
  readonly portal: Vec2;
}

/**
 * The back door (playbook, "The back door", #4554), in the holy chamber
 * once it is blessed: pull the lever by its back wall, which opens the
 * door and lights the portal behind it, and step in. The dead rise to
 * fight alongside as the door opens. Done once through the portal.
 */
export function backDoorStation(site: BackDoorStationSite): Station {
  return {
    id: "backdoor",
    world: "canyon",
    lines: {
      intro: "tutorial.backdoor.intro",
      hint: "tutorial.backdoor.hint",
      praise: "tutorial.backdoor.praise",
      how: "tutorial.backdoor.how",
    },
    // A lever is targeted by a click, then pulled as a wall is struck.
    keys: ["attack"],
    highlight: (view) =>
      view.backDoorOpen
        ? { kind: "ground", at: site.portal, layer: site.layer }
        : { kind: "ground", at: site.lever, layer: site.layer },
    reaction: { line: "tutorial.backdoor.opened", when: (view) => view.backDoorOpen },
    done: (view) => view.throughPortal,
  };
}

/**
 * Station 11 (playbook §11), in the canyon: through the
 * `tunnel` on `under`, past its lava flow, to the mark at
 * `mark` on `above`. Each half of it, west and east of its middle, latches
 * once the player has stood in it underground, in either order. Done on
 * the mark with both halves walked.
 */
export function tunnelStation(tunnel: Shape, under: number, above: number, mark: Vec2): Station {
  const middle = shapeCentre(tunnel).x;
  /** The halves walked underground: once true, they stay true. */
  let west = false;
  let east = false;
  const look = (view: TutorialView): boolean => {
    if (view.selfLayer === under && pointInShape(view.self, tunnel)) {
      if (view.self.x < middle) {
        west = true;
      } else {
        east = true;
      }
    }
    return west && east;
  };
  return {
    id: "tunnel",
    world: "canyon",
    lines: {
      intro: "tutorial.tunnel.intro",
      hint: "tutorial.tunnel.hint",
      praise: "tutorial.tunnel.praise",
      how: "tutorial.tunnel.how",
    },
    highlight: { kind: "ground", at: mark, layer: above },
    done: (view) => look(view) && onMark(view, mark, above),
  };
}

/**
 * Station 12 (playbook §12), at the canyon's two rats: call one, and the
 * tutor attacks it. The party window, where the tutor stands, is lit.
 * Once the player targets the call with its key, that is said once; once
 * a called rat died before the tutor struck it, the player is told to
 * call the other. Done once the tutor has struck the rat called at the
 * time: the watch counts only the station's rats, so a call on the tutor
 * or on nothing never is.
 */
export function callStation(): Station {
  /** The tutor has struck the called rat: once true, it stays true. */
  let struck = false;
  return {
    id: "call",
    world: "canyon",
    lines: {
      intro: "tutorial.call.intro",
      hint: "tutorial.call.hint",
      praise: "tutorial.call.praise",
      how: "tutorial.call.how",
    },
    keys: ["target-called"],
    // The target bar, which both its lines name (#3884), as the wall station does.
    highlight: { kind: "hud", element: ".hud-target" },
    asides: [
      { line: "tutorial.call.t", when: (view) => view.calledTargeted },
      { line: "tutorial.call.other", when: (view) => view.calledLost },
    ],
    done: (view) => {
      struck ||= view.calledId !== undefined && view.hitByTutor.has(view.calledId);
      return struck;
    },
  };
}

/** Which arm of the junction a ping at station 13 (#3332, #3792) calls, round its rock island. */
export type PingBranch = "north" | "south";

/** Station 13's junction, as `pingStation` reads it: where it splits, its arms' marks, the rejoin. */
export interface Junction {
  readonly fork: Vec2;
  readonly layer: number;
  readonly north: Vec2;
  readonly south: Vec2;
  /** Where the arms meet again, east of the island: the station's mark. */
  readonly rejoin: Vec2;
  /** The bay off the south arm, where the parasol and deck chair stand. */
  readonly bay: Vec2;
}

/**
 * The arm a ping at `at` calls, from the junction's `fork`: the one whose
 * mark it is nearer, as long as it is nearer that mark than the fork is.
 * A ping behind the player, back past the fork, or at the rejoin calls
 * neither.
 */
export function pingBranch(at: Vec2, fork: Vec2, north: Vec2, south: Vec2): PingBranch | undefined {
  const far = (from: Vec2, to: Vec2): number => Math.hypot(from.x - to.x, from.y - to.y);
  const branch = far(at, north) <= far(at, south) ? "north" : "south";
  const end = branch === "north" ? north : south;
  return far(at, end) < far(fork, end) ? branch : undefined;
}

/** How far east of the fork the player walks, unpinged, before station 13 says its hint again. */
export const PAST_THE_FORK = 300;
/** How near the bay the tutor passes for its line on the view there. */
export const BY_THE_BAY = 320;

/**
 * Station 13 (playbook §13), at the canyon's junction (#3792): ping an
 * arm, and the tutor walks it. The compass is lit. The first arm called
 * is the tutor's; the player may walk either. Passing the bay off the
 * south arm, the tutor says one line on the view. The call heard, the
 * tutor says so once and points at the rejoin; the hint is not said again
 * on the walk there. A ping on neither arm, or a walk east unpinged, gets
 * the hint once each. Done once an arm is called and the player stands on
 * the rejoin mark.
 */
export function pingStation(junction: Junction): Station {
  const { fork, layer, north, south, rejoin, bay } = junction;
  /** An arm has been called: once true, it stays true. */
  let called = false;
  /** A ping has called neither: once true, it stays true. */
  let strayPing = false;
  const look = (view: TutorialView): void => {
    if (view.lastPing === undefined) {
      return;
    }
    const branch = pingBranch(view.lastPing, fork, north, south);
    called ||= branch !== undefined;
    strayPing ||= branch === undefined && !called;
  };
  return {
    id: "ping",
    world: "canyon",
    lines: {
      intro: "tutorial.ping.intro",
      hint: "tutorial.ping.hint",
      praise: "tutorial.ping.praise",
      how: "tutorial.ping.how",
    },
    highlight: { kind: "hud", element: ".compass" },
    mark: (view) => {
      look(view);
      return called ? rejoin : fork;
    },
    reaction: {
      line: "tutorial.ping.called",
      when: (view) => {
        look(view);
        return called;
      },
    },
    asides: [
      {
        line: "tutorial.ping.view",
        when: (view) => Math.hypot(view.tutor.x - bay.x, view.tutor.y - bay.y) <= BY_THE_BAY,
      },
      {
        line: "tutorial.ping.hint",
        when: (view) => {
          look(view);
          return strayPing;
        },
      },
      {
        line: "tutorial.ping.hint",
        when: (view) => !called && view.self.x > fork.x + PAST_THE_FORK,
      },
    ],
    done: (view) => {
      look(view);
      return called && onMark(view, rejoin, layer);
    },
  };
}

/** How near the mist gate's middle the player counts as through it (#3334): it is wider than a mark. */
export const GATE_REACH = 80;

/**
 * Station 14 (playbook §14), the last: through the mist gate at `gate`,
 * on `layer`, at the canyon's east end, and out among its team. Done
 * once the player stands in it; the front's fight is no station.
 */
export function gateStation(gate: Vec2, layer: number): Station {
  return {
    id: "gate",
    world: "canyon",
    lines: {
      intro: "tutorial.gate.intro",
      hint: "tutorial.gate.hint",
      praise: "tutorial.gate.praise",
      how: "tutorial.gate.how",
    },
    keys: ["move-up", "move-left", "move-down", "move-right"],
    highlight: { kind: "ground", at: gate, layer },
    done: (view) =>
      view.selfLayer === layer &&
      Math.hypot(view.self.x - gate.x, view.self.y - gate.y) <= GATE_REACH,
  };
}
