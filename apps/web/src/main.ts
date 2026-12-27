import { sizeClass } from "@vibewars/game-maps/size-class";
import {
  WARMUP_AFTER_MS,
  WARMUP_GAP_MS,
  type Guild,
  type LobbyConnection,
  type LobbySnapshot,
  type MatchStarting,
  type RecordedReplay,
  type ReplaySeatName,
  type QueueState,
} from "@vibewars/game-session";

import type { NostrQueue } from "./net/transport/nostr-queue.js";
import { endsTeamQueue, historyModeOf } from "./net/team-queue.js";
import { watchRecords } from "./net/transport/index.js";
import { leaderboard } from "./net/leaderboard.js";
import { isTouchOnly } from "./input/touch-only.js";
import { loadPlayerKey } from "./net/transport/player-key.js";

import {
  ARENA_CARDS,
  ASCENT_PROGRESSION,
  HALL_OF_HEROES_MAPS,
  LOBBY_MODE_MATCH_MODES,
  ascentRoundOf,
  fileMap,
  hostMap,
  loadFileMap,
  modeMapIds,
} from "./net/maps.js";
import { RANKED_STARTER_ID } from "./net/transport/ranked-receipts.js";
import {
  guardRejoinRecord,
  type RejoinRecord,
  releaseRejoinRecord,
  takeRejoinRecord,
} from "./net/rejoin-record.js";
import {
  connectMatchFor,
  observeMatchFor,
  enterQueue,
  startNatCheck,
  followHost,
  hostLobby,
  joinFailureNotice,
  forgetRejoin,
  joinLobbyByCode,
  lobbyClosedNotice,
  matchEndedNotice,
  lobbyRelayStatus,
  lobbyNoticeText,
  lobbyRefusalNotice,
  matchFailureNotice,
  openPartyBoard,
  PARTY_ANSWER_MS,
  QUEUED_RESULT_SECONDS,
  STAY_TOGETHER_GRACE_SECONDS,
  AUTO_REQUEUE_SECONDS,
  stayTogetherEndsAt,
  TEAM_RESULT_SECONDS,
  watchHostMove,
  handoverNotice,
  startRejectionNotice,
  type HostMove,
  type HostedLobby,
  type PartyPlace,
  type RandomArenaQueue,
} from "./net/session.js";
import {
  parseGuildFragment,
  parseLobbyFragment,
  type GuildFragment,
  type LobbyFragment,
} from "./net/fragment.js";
import {
  UNREADABLE_RELAY_NOTICE,
  loadRelay,
  parseTurnFragment,
  type TurnFragment,
} from "./net/transport/turn-config.js";
import {
  CHECK_EVERY_MS,
  DEV_BUILD,
  createBuildWatch,
  fetchServedBuild,
  isStaleChunkError,
  type BuildWatch,
} from "./build-check.js";
import { buildSelection, factsOf, signSelection } from "./cosmetics/selection.js";
import { cosmeticsStore } from "./cosmetics/store.js";
import { setOwnPubkey } from "./cosmetics/view.js";
import { keySignet } from "./identity/key-signet.js";
import { createProfilePacer } from "./profile-pacer.js";
import { readQueueEntry, seatQueued } from "./queue-entry.js";
import { mapName } from "./i18n/game-names.js";
import { locale, t } from "./i18n/index.js";
import { loadLocale } from "./i18n/load-locale.js";
import { mapMatchRules } from "@vibewars/game-maps/match-fields";
import type { EndLine } from "./ui/end-line.js";
import { startMatchView, type MatchView } from "./match-view.js";
import { recordedHere } from "./replay/recorded-here.js";
import { connectReplay, type ReplayConnection } from "./replay/replay-connection.js";
import { beatEdits } from "./music/beat-edits.js";
import { music } from "./music/play-music.js";
import { sharedTracks } from "./music/shared-tracks.js";
import { TRACKS } from "./music/tracks/index.js";
import { STRESS_BUILD, startStress, stressMs } from "./music/stress.js";
import {
  CharacterRepository,
  TeamRepository,
  createMemoryStore,
  openIndexedDbStore,
  type KeyValueStore,
} from "./storage/repository.js";
import { capeLook } from "./render/cape-shape.js";
import { ReplayStore } from "./storage/replays.js";
import { MatchHistoryStore } from "./storage/match-history.js";
import { cloneCharacter } from "./storage/clone-character.js";
import { missingSkillsNote } from "./storage/gw1-template.js";
import { characterFromMatch, teamFromMatch } from "./storage/match-team.js";
import {
  CHARACTER_SCHEMA_VERSION,
  type StoredCharacter,
  TEAM_BUILD_SIZES,
  type StoredTeam,
  type TeamCharacter,
} from "./storage/schema.js";
import {
  forgetDiscardedStarter,
  rerollStarterCharacter,
  rollStarterCharacter,
} from "./storage/starter-character.js";
import {
  clearStarterTeamId,
  loadStarterTeamId,
  rerollStarterTeam,
  rollStarterTeam,
  saveStarterTeamId,
} from "./storage/starter-team.js";
import { importedTeamSummary } from "./storage/team-transfer.js";
import { buildReplacedNotice } from "./ui/build-replaced.js";
import { mountReconnectOverlay, type ReconnectOverlay } from "./ui/reconnect-overlay.js";
import { closeBeatEditor } from "./ui/beat-editor.js";
import { mountBuildBanner } from "./ui/build-ribbon.js";
import {
  mountBuildEditor,
  newCharacter,
  type BuildEditorCallbacks,
  type BuildEditorView,
} from "./ui/build-editor.js";
import { setLanguageBusy } from "./ui/language-section.js";
import { lookOfCharacter } from "./ui/character-card.js";
import { mountChat, type ChatPanel } from "./ui/chat.js";
import { openRelayPrompt } from "./ui/relay-prompt.js";
import { openGuildLinkPrompt } from "./ui/guild-link-prompt.js";
import { describeOutcome } from "./ui/hud.js";
import type { SummaryTable } from "./ui/match-summary.js";
import { renderMatchesScreen, type MatchesScreen } from "./ui/matches-screen.js";
import {
  ascentStartMorale,
  flashTitle,
  mountQueueScreen,
  nextAscentMorale,
  nextHallHold,
  nextAscentRound,
  nextAscentWins,
  nextStreak,
  requeuedSince,
  stoppedEndLine,
  teamEndAction,
  teamEndLine,
  warmupEndLine,
  type QueueScreen,
  type NextMatch,
  type TeamEndAction,
} from "./ui/queue-screen.js";
import { hostMaps, lobbyPanel, type LobbyMap, type LobbyPanel } from "./ui/lobby-screen.js";
import { setRelayStatus } from "./ui/relay-status.js";
import {
  mountTeamLobbyScreen,
  proposableTeams,
  soloCharacterKey,
  soloEntries,
  teamSelectionExit,
  type SoloEntry,
  type TeamLobbyScreen,
} from "./ui/team-lobby-screen.js";
import {
  clearStarterCharacterId,
  loadActiveCharacterId,
  loadStarterCharacterId,
  renderCharacterBuilder,
  renderRandomArena,
  rosterOrder,
  saveActiveCharacterId,
  saveStarterCharacterId,
  type MenuCallbacks,
} from "./ui/menu.js";
import { dismissToast, toast } from "./ui/kit.js";
import type { OptionsOwner } from "./ui/options-sections.js";
import { loadPlayerDocs } from "./ui/player-docs.js";
import { signedText, signetOf } from "./ui/player-label.js";
import { createScreenNotices } from "./screen-notices.js";
import { createScreenTurns, type ScreenTurn } from "./screen-turns.js";
import {
  loadGuildCape,
  loadPlayerName,
  playerGuild,
  playerGuildTag,
  sameTypedGuild,
} from "./ui/player-section.js";
import { isAlone, partyOf } from "./ui/lobby-window.js";
import {
  isModeEntry,
  loadRail,
  loadTeamBuildSize,
  loadTeamSize,
  saveTeamSize,
  onTeamSizeChange,
  railParty,
  railContent,
  redrawModeRail,
  redrawsOnLobbyChange,
  setRailParty,
  setRailQueued,
  type RailEntry,
} from "./ui/rail.js";
import {
  isHostEntry,
  renderHostScreen,
  renderTeamBuilder,
  type HostEntry,
  type TeamPlayCallbacks,
} from "./ui/team-play.js";
import { mountTopbar, paintStatus, type StatusState } from "./ui/topbar.js";
import { closeTopbarPopover, isTopbarPopoverOpen } from "./ui/topbar-popover.js";
import { queueStatus, type QueueStatusInput } from "./ui/queue-popover.js";
import { rankLineElement, standingOf, type Standing } from "./ui/leaderboard-window.js";
import { duplicateTeam, newTeam, replaceMember, teamCharacter } from "./ui/team-builder.js";
import {
  blankMember,
  mountTeamEditor,
  openedTeam,
  pastedTeam,
  type TeamEditorState,
  type TeamEditorView,
} from "./ui/team-editor.js";
import { toPlayerBuild } from "./storage/build-validation.js";
import { recordAscentWin } from "./storage/fame.js";
import { STORAGE_NAMESPACE } from "./storage/namespace.js";
import { startSplashFight } from "./ui/splash-fight.js";
import { createMenuBackground } from "./ui/menu-background.js";
import { hostedChoice, pinnedChoice } from "./ui/menu-background-choice.js";
import { watchHall } from "./ui/vault-screen.js";
import { shouldShowSplash } from "./ui/splash-gate.js";
import { showSplash, splashSeen, type Splash } from "./ui/splash-screen.js";
import { showTutorialOffer } from "./tutorial/tutorial-offer.js";
import { mountCoachOverlay } from "./tutorial/coach-overlay.js";
import {
  MENU_QUEST_STEPS,
  isMenuQuestStepId,
  type MenuQuestStepId,
} from "./tutorial/menu-quest.js";
import { startMenuQuest, type MenuQuestSession } from "./tutorial/menu-quest-session.js";
import {
  loadTutorialRecord,
  menuQuestStepOf,
  saveTutorialRecord,
} from "./tutorial/tutorial-preference.js";
import { canRestartTutorial } from "./tutorial/tutorial-restart.js";
import { startTutorialSession, type TutorialSession } from "./tutorial/tutorial-session.js";
import { drawTutorProfession } from "./tutorial/tutorial-world.js";
import {
  lobbyModeOfQueue,
  teamQueueModeOf,
  teamSizeOf,
  type LobbyMode,
  type MatchRecordTeam,
  type QueueMode,
  type WireLobbyHandover,
  type WireMatchChart,
} from "@vibewars/game-protocol";
import { type PlayerBuild, zaishenMoraleBoost } from "@vibewars/game-core";

/**
 * Application shell: owns which screen is showing and the connections
 * behind it.
 *
 * Deliberately a small state machine rather than a framework — there are
 * five screens and one connection at a time, and a router would be more
 * machinery than the problem has (brief §30).
 */

/** When the page first reached the menu, for `scripts/bench/startup-bench.mjs`. */
const MENU_MARK = "vibewars:menu";

/** Run `task` once the page has nothing better to do; Safari has no such call and waits a second. */
function whenIdle(task: () => void): void {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(task);
  } else {
    setTimeout(task, 1000);
  }
}

/**
 * The station the tutorial starts at, as an index (#3383): the URL's
 * `?tutorial-station=N`, numbered as the playbook is, in an e2e build
 * only; 0 in a player's, whose build folds the check away. The playbook's
 * §1 is the start beside the tutor, no station (#4588): §2 is the first.
 */
function tutorialFirstStation(): number {
  if (import.meta.env.VITE_VIBEWARS_TUTORIAL_STATION !== "on") {
    return 0;
  }
  const station = Number(new URLSearchParams(window.location.search).get("tutorial-station"));
  return Number.isInteger(station) && station > 2 ? station - 2 : 0;
}

/**
 * The menu quest step to start at (#3540): the URL's `?tutorial-menu=<step>`,
 * in an e2e build only; none in a player's, whose build folds the check away.
 */
function tutorialMenuStep(): MenuQuestStepId | undefined {
  if (import.meta.env.VITE_VIBEWARS_TUTORIAL_STATION !== "on") {
    return undefined;
  }
  const step = new URLSearchParams(window.location.search).get("tutorial-menu") ?? "";
  return isMenuQuestStepId(step) ? step : undefined;
}

/**
 * Whether to show the HUD's end of a match from a fixed summary (#3563):
 * the URL's `?summary-fixture`, in an e2e build only; never in a
 * player's, whose build folds the check and the fixture away.
 */
function summaryFixtureAsked(): boolean {
  if (import.meta.env.VITE_VIBEWARS_SUMMARY_FIXTURE !== "on") {
    return false;
  }
  return new URLSearchParams(window.location.search).has("summary-fixture");
}

function requireElement(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`Expected element ${selector} to exist in index.html`);
  }
  return element;
}

function setStatus(text: string, state: StatusState): void {
  paintStatus(requireElement("#status"), text, state);
}

/** The store builds are kept in; `persistent` unless it lives only in memory. */
async function openStore(): Promise<{ store: KeyValueStore; persistent: boolean }> {
  try {
    return {
      store: await openIndexedDbStore(() => {
        setStatus(t("storage.blocked"), "error");
      }),
      persistent: true,
    };
  } catch (error) {
    // Private browsing and some locked-down configurations deny
    // IndexedDB. Falling back to memory keeps the game playable for this
    // session rather than failing at the menu; the player just will not
    // keep their builds.
    console.warn("[web] IndexedDB unavailable; builds will not persist this session", error);
    return { store: createMemoryStore(), persistent: false };
  }
}

/**
 * The relay invite link this page was opened with, if any (#972), taken
 * out of the address bar and the history entry at once: a later copy or
 * screenshot of the URL carries no credential, even from a tab closed at
 * the prompt. Only `turn=` goes; the rest of the fragment stays.
 */
function takeRelayLink(): TurnFragment {
  const fragment = parseTurnFragment(location.hash);
  if (fragment.kind !== "none") {
    const rest = fragment.rest === "" ? "" : `#${fragment.rest}`;
    history.replaceState(history.state, "", `${location.pathname}${location.search}${rest}`);
  }
  return fragment;
}

/**
 * The lobby invite link this page was opened with, if any (#2100), taken
 * out of the address bar and the history entry at once, as `takeRelayLink`
 * does: a reload or a screenshot of the URL carries no key. Only `lobby=`
 * goes; the rest of the fragment stays.
 */
function takeLobbyLink(): LobbyFragment {
  const fragment = parseLobbyFragment(location.hash);
  if (fragment.kind !== "none") {
    const rest = fragment.rest === "" ? "" : `#${fragment.rest}`;
    history.replaceState(history.state, "", `${location.pathname}${location.search}${rest}`);
  }
  return fragment;
}

/**
 * The guild link this page was opened with, if any (#3167), taken out of
 * the address bar at once, as `takeLobbyLink` does: a reload never asks
 * twice. Only `guild=` goes; the rest of the fragment stays.
 */
function takeGuildLink(): GuildFragment {
  const fragment = parseGuildFragment(location.hash);
  if (fragment.kind !== "none") {
    const rest = fragment.rest === "" ? "" : `#${fragment.rest}`;
    history.replaceState(history.state, "", `${location.pathname}${location.search}${rest}`);
  }
  return fragment;
}

/** The served build id this tab last reloaded for (#1268): once per id, never a loop. */
/** This browser's player key (#2706), made on its first launch: every lobby join proves it. */
const playerKey = loadPlayerKey(localStorage);
/** Its signet (#3235), for Options: derived here, so nothing else reads the key. */
const ownSignet = keySignet(playerKey.pubkey);
setOwnPubkey(playerKey.pubkey);
// Cosmetics unlock from the key's own entry (ADR-0056): kept, so a failed fetch still draws yours.
leaderboard.onChange((board) => {
  cosmeticsStore.rememberFacts(factsOf(board, playerKey.pubkey));
});

const RELOADED_FOR_KEY = `${STORAGE_NAMESPACE}.reloaded-for`;

/** How long the splash waits for the own lobby's choice before it fights on the first (#3119). */
const SPLASH_CHOICE_WAIT_MS = 1500;

/** The match this page has a seat in (#6133): its replay may be kept before its record is, or after. */
interface PlayedMatch {
  /** The hash its replay is kept under; `null` until it is. */
  replayHash: string | null;
  /** Whether that replay plays on this game version: its host may be on another. */
  watchable: boolean;
  /** Its record's id in Match history, once that is written. */
  recordId: string | undefined;
  /** Called as its replay is kept. */
  onReplay: (() => void) | undefined;
}

/** A replay to watch (#6133): whose eyes it opens on, and the names it does not record. */
interface KeptReplay {
  readonly hash: string;
  readonly selfId: string;
  readonly names: readonly ReplaySeatName[];
  /** The match's chart, for the deaths on the timeline (#6134). */
  readonly chart: WireMatchChart | null;
}

/** A replay's view on its way to the screen or on it (#6133); `undefined` if it could not start. */
interface ReplayRunning {
  readonly view: Promise<MatchView | undefined>;
  dropping: Promise<void> | undefined;
}

/** A Team Lobby's saved Team Builds, read once as it begins, and the one proposed (#1460). */
interface TeamPicks {
  teams: readonly StoredTeam[];
  proposed: string | undefined;
  /** At 1v1 (#2387), everything the chooser lists, read with the teams. */
  solo: readonly SoloEntry[];
  /** The chooser's pick: the active character until a click. */
  soloKey: string | undefined;
  /** The build this side was last proposed at 1v1 (#2141). */
  soloProposed: PlayerBuild | undefined;
  /** The claim stage this side already claimed its one seat in. */
  soloClaimed: boolean;
}

/** What a player takes into a lobby, read once when they enter it (#1070). */
interface Entrant {
  /** Played every match of the lobby; `undefined` plays a starter build from the host. */
  readonly build: PlayerBuild | undefined;
  /** The selected character `build` is, which a 1v1's chooser presses (#2387). */
  readonly characterId: string | undefined;
  /** The menu's guild tag (#1406) if it is a valid one, and its cape (#1422). */
  readonly guild: Guild;
}

async function main(): Promise<void> {
  // A docs diagram (#3557): dev builds only, so the scene table is not in
  // production; and the render bench's build, which measures its scenes (#4171).
  if (
    import.meta.env.DEV ||
    (typeof __VIBEWARS_BENCH_REFERENCE__ !== "undefined" && __VIBEWARS_BENCH_REFERENCE__)
  ) {
    const search = new URLSearchParams(window.location.search);
    const wanted = search.get("scene");
    if (wanted !== null) {
      const { sceneNamed, showScene } = await import("./dev/scene.js");
      const scene = sceneNamed(wanted);
      if (scene !== undefined) {
        await showScene(requireElement("#viewport"), scene);
        return;
      }
    }
    // The map-shot tool's whole map (#4664), nobody on it, or a fight
    // played to `?combat=<tick>` (#4923).
    const shotMap = search.get("map-shot");
    if (shotMap !== null) {
      const { showMapShot } = await import("./dev/scene.js");
      const combat = search.get("combat");
      await showMapShot(
        requireElement("#viewport"),
        shotMap,
        combat === null ? undefined : Number(combat),
      );
      return;
    }
    // The character atlas's layers laid together against the figure in one piece (#4918).
    if (search.has("character-split")) {
      const { showCharacterSplit } = await import("./dev/character-split.js");
      showCharacterSplit(document.body);
      return;
    }
    // The character bench's roster bake (#4917), read off window.__characterBench.
    if (search.has("character-bench")) {
      const { showCharacterBench } = await import("./dev/character-bench.js");
      await showCharacterBench();
      return;
    }
    // The character-sheet tool's stage (#4911): its looks on a map.
    const sheetMap = search.get("character-sheet");
    if (sheetMap !== null) {
      const { showCharacterSheet } = await import("./dev/scene.js");
      const looks = (search.get("looks") ?? "").split(",").filter((id) => id !== "");
      await showCharacterSheet(requireElement("#viewport"), sheetMap, looks);
      return;
    }
  }
  // Before anything mounts or waits.
  const relayLink = takeRelayLink();
  const guildLink = takeGuildLink();
  const lobbyLink = takeLobbyLink();
  // A page back from a reload mid-match (#4110): taken, so only this one tries.
  const rejoinTaken = takeRejoinRecord(Date.now());
  const rejoinRecord = rejoinTaken === "failed" ? undefined : rejoinTaken;
  if (rejoinRecord !== undefined) {
    guardRejoinRecord(rejoinRecord);
  }
  // Every screen reads its text in the player's language (#2648).
  await loadLocale();
  const screenRoot = requireElement("#screens");
  const viewport = requireElement("#viewport");
  // The e2e build draws no menu fight unless the URL asks (#3156): the
  // module takes a rejected start as a choice that could not draw.
  const menuFightOff =
    import.meta.env.VITE_VIBEWARS_MENU_BACKGROUND === "off" &&
    !new URLSearchParams(window.location.search).has("menu-background");
  const menuBackground = createMenuBackground(
    requireElement("#menu-background"),
    menuFightOff
      ? () => Promise.reject(new Error("the menu background is off in this build"))
      : startSplashFight,
    pinnedChoice(window.location.search),
  );
  /** Resolves once a lobby has given the background its choice (#3119). */
  let choiceMade: () => void = () => undefined;
  const firstChoice = new Promise<void>((resolve) => {
    choiceMade = resolve;
  });
  const topbar = requireElement("#topbar");
  const app = requireElement("#app");

  const stress = stressMs(window.location.search, STRESS_BUILD);
  if (stress !== null) {
    startStress(stress);
  }

  const { store, persistent } = await openStore();
  // Before any music: a stale edit is gone before it could play (#373).
  // Its notice goes on the first menu, until the player leaves it (#1807).
  const notices = createScreenNotices(await beatEdits.load(TRACKS));
  // An edit that stopped the music, on the next menu (#878).
  music().onNotice((notice) => {
    notices.add(notice);
  });
  // A saved relay of the wrong shape goes now, and the first menu says so.
  const savedRelay = loadRelay(() => {
    notices.add(UNREADABLE_RELAY_NOTICE);
  });
  // A relay link opened inside another site's frame (#972): Use is the only
  // defence, and a framing page could overlay a decoy over it, so a framed
  // page never asks. Static hosting sends no `frame-ancestors`.
  const framed = window.top !== window.self;
  if (guildLink.kind === "invalid") {
    notices.add(t("guildLink.broken"));
  } else if (guildLink.kind === "guild" && framed) {
    notices.add(t("guildLink.framed"));
  }
  if (lobbyLink.kind === "malformed") {
    notices.add(t("session.notAKey"));
  }
  if (relayLink.kind === "malformed") {
    notices.add(t("app.malformedRelayLink"));
  } else if (relayLink.kind === "config" && framed) {
    notices.add(t("app.framedRelayLink"));
  }
  const characters = new CharacterRepository(store);
  // Whose Options these are (#3235): Cosmetics wears the character Random Arena queues as (#3989).
  const ownOptions: OptionsOwner = {
    signet: ownSignet,
    figure: async () => {
      const id = loadActiveCharacterId();
      try {
        const character = id === undefined ? undefined : await characters.load(id);
        const { guildCape } = playerGuild();
        return character === undefined
          ? undefined
          : lookOfCharacter(character, guildCape === null ? undefined : capeLook(guildCape));
      } catch (error) {
        // Unreadable, the figure is the bare body: not worth more than a warning.
        console.warn("[web] could not load the selected character", error);
        return undefined;
      }
    },
  };
  // The last matches' replays (#3572), for a dispute later, and to watch (#6133).
  const replays = new ReplayStore(store);
  const teams = new TeamRepository(store);
  // The last ended matches (#3848), for the bar's Match history.
  const matchHistory = new MatchHistoryStore(store);
  /** Keeps the replay `of` a match, and names it on that match's record, if that was first (#6133). */
  const keepReplay = async (recorded: RecordedReplay, of: PlayedMatch): Promise<void> => {
    try {
      await replays.keep(recorded);
      of.replayHash = recorded.hash;
      of.watchable = recordedHere(recorded.replay);
      of.onReplay?.();
      if (of.recordId !== undefined) {
        await matchHistory.linkReplay(of.recordId, recorded.hash);
      }
    } catch (error) {
      console.warn("[web] could not keep the match replay", error);
    }
  };
  // The first start plays a rolled starter character (#853). Not into
  // memory: it would be gone next start, with the key saying it was rolled.
  if (persistent) {
    // Its name is none of the roster's (#1149). The list's notices go on
    // the first menu: the stale records they report are gone after this.
    // A starter the list discards as stale is rolled again (#2717).
    const { characters: roster, problems, discarded } = await characters.list();
    const { problems: teamProblems, discarded: discardedTeams } = await teams.list();
    for (const problem of [...problems, ...teamProblems]) {
      notices.add(problem);
    }
    const starterKey = {
      load: loadStarterCharacterId,
      save: saveStarterCharacterId,
      clear: clearStarterCharacterId,
    };
    forgetDiscardedStarter(starterKey, discarded);
    const rolled = await rollStarterCharacter({
      characters,
      key: starterKey,
      random: Math.random,
      id: crypto.randomUUID(),
      now: Date.now(),
      taken: roster.map((c) => c.name),
    });
    if (rolled !== undefined) {
      saveActiveCharacterId(rolled.id);
    }
    // And a curated Team Build of every size that has one, each on its
    // own key (#2036, #2147).
    for (const size of TEAM_BUILD_SIZES) {
      const key = {
        load: () => loadStarterTeamId(size),
        save: (id: string) => {
          saveStarterTeamId(size, id);
        },
        clear: () => {
          clearStarterTeamId(size);
        },
      };
      forgetDiscardedStarter(key, discardedTeams);
      await rollStarterTeam({
        teams,
        key,
        random: Math.random,
        size,
        id: crypto.randomUUID(),
        newId: () => crypto.randomUUID(),
        now: Date.now(),
      });
    }
  }

  // The arenas a host can pick, built into the client (#403).
  const availableMaps = ARENA_CARDS.map((map) => ({
    id: map.id,
    size: sizeClass(map),
    mode: map.mode,
    relicCarry: map.relicCarry,
    teamSizes: map.teamSizes,
  }));

  /**
   * The lobby this tab is in (#1526, ADR-0041): from page load its own,
   * one it joined, or a Random Arena group's. None only while a queue or
   * a Stay together party has the player, or while the next one opens.
   */
  let lobby: LobbyConnection | undefined;
  /** The lobby this tab hosts, while it hosts one: leaving it ends it for everyone. */
  let hosted: HostedLobby | undefined;
  /** What this player brought into `lobby`, and plays its matches with; a pick on the menu changes it. */
  let lobbyEntrant: Entrant | undefined;
  /** The name this player went into `lobby` under. */
  let lobbyName: string | undefined;
  /** The cosmetic ids this player last signed into `lobby` (ADR-0056), as `currentLook` lists them. */
  let lobbyLook: string | undefined;
  /** While this tab's own lobby is being opened. */
  let opening = false;
  /**
   * The key this tab is following its host to (#1553), or hosting as
   * the lobby it was handed (#4753), between lobbies: no own lobby opens
   * until the join ends.
   */
  let following: string | undefined;
  /**
   * The rail entry this player last chose (#1525): a host's mode is its
   * lobby's; a guest's modes show its host's instead (#1526).
   */
  let shownEntry: RailEntry = loadRail();
  /**
   * Whether the screen shown follows the lobby: a rail screen, which
   * redraws as it changes, or the Team Lobby. An editor never does.
   */
  let followsLobby = false;
  /** Whether the Team Lobby screen is up (#1460). */
  let teamLobbyShown = false;
  /** The Team Lobby, mounted once while it is up (#3929). */
  let teamLobbyScreen: TeamLobbyScreen | undefined;
  /** What Team Selection's rail was last drawn for (#4894): its size and locks follow the lobby. */
  let teamLobbyRail = "";
  /** The party the rail was last drawn for: a builder's rail redraws only when its locks change. */
  let drawnParty = "";
  /** The rail entry last drawn: a guest's mode screen follows its host's (#1526). */
  let drawnEntry: RailEntry = "random-arena";
  let match: MatchView | undefined;
  /** The mode of the lobby `match` was entered from (#3848), for its Match history line. */
  let matchMode: LobbyMode | undefined;
  /** The match `match` has a seat in, as its record and its replay find each other (#6133). */
  let played: PlayedMatch | undefined;
  /** The replay on the screen (#6133), or on its way there: `match` is its view, and no match. */
  let replay: ReplayRunning | undefined;
  /** `match` is a queued party's warmup (#3899): kept nowhere, its end no news. */
  let matchWarmup = false;
  /**
   * The found lobby a warmup gave way to (#3899): said once its match is
   * entered. Kept by lobby, as the queue has ended by then.
   */
  let warmupFoundIn: LobbyConnection | undefined;
  /** The lobby's chat (#479), for as long as the lobby: on its screen, then over its match. */
  let chat: ChatPanel | undefined;
  /**
   * Set synchronously the moment a match is requested.
   *
   * `match` itself is only assigned after `startMatchView` resolves, and
   * a lobby state change arriving during that await would otherwise find
   * `match === undefined` and pull the player back to the lobby screen.
   */
  let enteringMatch = false;
  /**
   * The lobby and mode whose host has sent its one `find-match` since the
   * party last queued or played (#4812): never a second for the same
   * arrival, so a refusal or a problem is not retried in a loop.
   */
  let foundOnArrival: { readonly lobby: LobbyConnection; readonly mode: LobbyMode } | undefined;
  /**
   * A page back from a reload taking its seat back (#4110), from startup
   * until its match's first snapshot is drawn (#4329) or it gives up; no
   * own lobby meanwhile. One overlay, one deadline: the record's.
   */
  let rejoining:
    | {
        readonly record: RejoinRecord;
        readonly overlay: ReconnectOverlay;
        readonly tick: number;
        deadline: number;
      }
    | undefined;
  /** The match in view has its result: nothing said over it. */
  let matchFinished = false;
  let lobbyNotice: string | undefined;
  /** While the lobby is in a Team Lobby (#1460). */
  let teamPicks: TeamPicks | undefined;
  /**
   * Why the last attempt to reach a lobby failed, shown on the menu
   * the player lands back on. Cleared when they try again.
   */
  let menuNotice: string | undefined;
  /**
   * The Random Arena queue (#880), from *Random Arena* to the menu again.
   * It waits in the background, the top bar's queue icon saying so
   * (#2743); its screen mounts once a match is found, for the splash, the
   * match and the ended view.
   */
  let queue:
    | {
        readonly place: RandomArenaQueue;
        screen: QueueScreen | undefined;
        readonly mode: QueueMode;
        readonly name: string;
        /** The character queued, the one seated when a match is found. */
        readonly characterId: string;
        /** By `Date.now`. */
        readonly since: number;
        /** `undefined` until the queue first says where it is. */
        state: QueueState | undefined;
      }
    | undefined;
  /**
   * A team mode's party in the queue (#1766), from its lobby queueing
   * until it is back in it: the party board and key while its members
   * consent, the queue's place once it formed, and, while its match's
   * lobby is up, the party lobby out of sight and still live (ADR-0041).
   */
  let teamQueue:
    | {
        readonly party: LobbyConnection;
        readonly nonce: string;
        /** By `Date.now`. */
        readonly since: number;
        readonly timer: number;
        pressed: ReturnType<typeof openPartyBoard> | undefined;
        place: RandomArenaQueue | undefined;
        parked:
          | {
              readonly hosted: HostedLobby | undefined;
              readonly entrant: Entrant;
              readonly name: string;
              readonly look: string | undefined;
            }
          | undefined;
        /** The party lobby closed while out of sight: what to say back on the menu. */
        partyClosed: string | undefined;
        /** Teams its queue last heard searching (#1881); `undefined` until it says, or while it can't. */
        teams: number | undefined;
        /** Its match is over: whoever leaves it first is no news. */
        finished: boolean;
        /** It has played a warmup (#3899), so its found match says the warmups are over. */
        warmedUp: boolean;
        /** The Heroes' Ascent round its lobby queued at (#1996); `null` in other modes. */
        readonly ascentRound: number | null;
        /** The round its match plays: a later one when it skipped ahead (#2687). */
        playedRound: number | null;
      }
    | undefined;
  /** A team's match found while the tab was hidden (#2743): its title flashing. */
  let stopTeamFlash: (() => void) | undefined;
  /** Set while *Random Arena* is reading the character, so a second press makes no second ticket. */
  let joiningQueue = false;
  /** Queued wins in a row this visit (#881): page memory only, never stored. */
  let queueStreak = 0;
  /**
   * The Heroes' Ascent round this tab's party queues at next, as its host
   * (#1996): page memory only, like the streak, and back to the first
   * once the run ends.
   */
  let ascentRound = 0;
  /** The Heroes' Ascent run's wins so far, which set each win's fame (#2702). */
  let ascentWins = 0;
  /** Since when this party holds the Hall of Heroes (#2701), on its next ticket; `null` for not. */
  let holdsHallSince: number | null = null;
  /** Who holds the Hall (#2701), for the Vault; a new win is a toast in every open tab. */
  const hallWatch = watchHall(
    watchRecords,
    () => Date.now(),
    (line) => toast(signedText(line.key, line.params)),
    () => {
      paintQueue();
    },
  );
  /**
   * This player's morale in its Heroes' Ascent run (#2686), from the end
   * of the last map won, which it starts the next at. Page memory like
   * the round, and 0 whenever the round goes back to the first.
   */
  let ascentMorale = 0;
  /** The queued match's result line once it finished, whether this side won, and the timer to its ended view. */
  let queuedEnd:
    { readonly outcome: string; readonly won: boolean; readonly timer: number } | undefined;
  /** This player signed the start of the match about to begin, so it is ranked (#3680). */
  let rankedSigned = false;
  /**
   * A finished warmup's countdown to the next (#4749), over its result:
   * when by `Date.now` the host starts it, and the countdown's tick.
   */
  let warmupEnd: { readonly endsAt: number; readonly timer: number } | undefined;
  /**
   * A team match's end (#1997), once it finished: what comes next, when
   * by `Date.now`, the party a win queues again, and the countdown's tick.
   */
  let teamEnd:
    | {
        action: TeamEndAction;
        readonly endsAt: number;
        readonly party: LobbyConnection | undefined;
        /** The Heroes' Ascent round just played (#1996); `null` in other modes. */
        readonly ascentRound: number | null;
        /** Whether this player's team won: only a team that did not may stop the countdown (#3847). */
        readonly won: boolean;
        readonly timer: number;
      }
    | undefined;
  /** The ended view's result line, while it is up. */
  let endedOutcome: string | undefined;
  /** The ended view's match summary (#1057), while it is up. */
  let endedSummary: readonly SummaryTable[] | undefined;
  /** The ended view's charts (#3564), while it is up. */
  let endedChart: WireMatchChart | undefined;
  /**
   * *Stay together* after a queued win (#882), pressed for this player the
   * moment the ended view shows (#4752): the lobby the vote goes through,
   * the hosted lobby when this tab hosts it, and the member key, on the
   * board it was made on.
   */
  let stay:
    | {
        readonly lobby: LobbyConnection;
        readonly hosted: HostedLobby | undefined;
        /**
         * When the host forms the party, its window out, by `Date.now`; now,
         * once its proposal is here, as the team is about to queue (#4781).
         */
        endsAt: number;
        /**
         * When to give up on the host's answer, by `Date.now`: the host's
         * vote window, or later once this player signed a proposal (#1078).
         */
        answerBy: number;
        readonly timer: number;
        readonly pressed: ReturnType<typeof openPartyBoard>;
      }
    | undefined;
  /**
   * When this tab's lobby last came back from a match, by `Date.now`: the
   * moment its host opened the winners' vote, give or take the trip (#4781).
   */
  let matchOverAt: { readonly lobby: LobbyConnection; readonly at: number } | undefined;
  /** A win with no whole team to stay with (#4752), counting down to queueing again alone. */
  let requeueAlone: { readonly endsAt: number; readonly timer: number } | undefined;

  const clearQueuedEnd = (): void => {
    if (queuedEnd !== undefined) {
      clearTimeout(queuedEnd.timer);
      queuedEnd = undefined;
    }
  };

  const clearTeamEnd = (): void => {
    if (teamEnd !== undefined) {
      clearInterval(teamEnd.timer);
      teamEnd = undefined;
    }
  };

  const clearWarmupEnd = (): void => {
    if (warmupEnd !== undefined) {
      clearInterval(warmupEnd.timer);
      warmupEnd = undefined;
    }
  };

  /**
   * Stop staying together. `keep` is the board a party formed on, which
   * goes on to its queue; otherwise the key's board closes. A remote lobby
   * is left; this tab's own stays up for a party formed on it, else it
   * closes too, as this player's yes is in its vote, which must not form a
   * party without them.
   */
  const closeStay = (keep?: NostrQueue): void => {
    const ending = stay;
    if (ending === undefined) {
      return;
    }
    stay = undefined;
    clearInterval(ending.timer);
    if (ending.pressed.board !== keep) {
      ending.pressed.board.close();
    }
    if (ending.hosted === undefined) {
      void ending.lobby.disconnect();
    } else if (keep === undefined) {
      void ending.lobby.disconnect();
      void ending.hosted.close();
    }
  };

  const clearRequeueAlone = (): void => {
    if (requeueAlone !== undefined) {
      clearInterval(requeueAlone.timer);
      requeueAlone = undefined;
    }
  };

  /** Out of the queue, if in it; the lobby and match, if any, are the caller's to leave. */
  const dropQueue = (): void => {
    clearQueuedEnd();
    closeStay();
    clearRequeueAlone();
    endedOutcome = undefined;
    endedSummary = undefined;
    endedChart = undefined;
    queue?.place.leave();
    queue?.screen?.dispose();
    queue = undefined;
    paintQueue();
  };

  /**
   * The queue the top bar's icon names (#2743): Random Arena's while it
   * waits in the background, or the team's while its party lobby is queued;
   * none once a match is found.
   */
  /** Where this player stands on the leaderboard held now (#3575). */
  const ownStanding = (): Standing => standingOf(leaderboard.current(), playerKey.pubkey);

  const queueInput = (): QueueStatusInput | undefined => {
    if (queue !== undefined) {
      return queue.screen === undefined
        ? {
            kind: "random",
            mode: queue.mode,
            since: queue.since,
            state: queue.state,
            // Random Arena fills every seat with a player: always ranked.
            standing: ownStanding(),
          }
        : undefined;
    }
    const team = teamQueue;
    const snapshot = lobby?.getSnapshot();
    if (team === undefined || snapshot === undefined || queuedMsOf(snapshot) === null) {
      return undefined;
    }
    return {
      kind: "team",
      mode: snapshot.mode,
      teamSize: snapshot.teamSize,
      ascentRound: team.ascentRound,
      since: team.since,
      teams: team.teams,
      isHost: snapshot.isHost,
      warmup: snapshot.warmup,
      hallHolder: hallWatch.holder(),
      // A side with an empty seat brings a bot, and is unranked (ADR-0055).
      standing: snapshot.players.length === snapshot.teamSize ? ownStanding() : undefined,
    };
  };

  /** Whether this tab is in a queue: no second one, no lobby to host or join (#2743). */
  const inAnyQueue = (): boolean => queue !== undefined || teamQueue !== undefined;

  const paintQueue = (): void => {
    // Past its vote a team mode's party is on its way to the queue (#4751):
    // the host refuses a new size, so the rail locks it as a queued one's (#4894).
    const own = lobby?.getSnapshot();
    const onItsWay =
      own?.teamLobby?.forQueue === true && own.teamLobby.stage !== "vote"
        ? own.teamSize
        : undefined;
    setRailQueued(
      queue !== undefined
        ? teamSizeOf(queue.mode)
        : (teamQueue?.party.getSnapshot().teamSize ?? onItsWay),
    );
    topbarView.setQueue(queueInput());
  };

  /**
   * The queue flyout's Leave Queue (#2743): out of the Random Arena queue,
   * or the host's team out of its, or out of the Team Lobby on its way
   * there (#4751).
   */
  const leaveAnyQueue = (): void => {
    if (queue !== undefined) {
      dropQueue();
      openOwnLobby();
      redrawRail();
      return;
    }
    const snapshot = lobby?.getSnapshot();
    if (
      lobby !== undefined &&
      snapshot?.isHost === true &&
      (teamQueue !== undefined || snapshot.teamLobby?.forQueue === true)
    ) {
      // Out of the queue, its Heroes' Ascent run is over (#1996).
      ascentRound = 0;
      ascentWins = 0;
      holdsHallSince = null;
      ascentMorale = 0;
      // Back to the vote (#4812), not to an empty screen.
      foundOnArrival = undefined;
      lobby.leaveQueue();
    }
  };

  /**
   * On the menu or the queue's ended view (#1268), the screens a newer
   * build may reload away. Every screen change clears it first.
   */
  let idleScreen = false;
  /** The menu quest (#3540) while it runs: told about every screen the rail shows. */
  let menuQuest: MenuQuestSession | undefined;
  /** The cape the menu was last drawn with (#1513), to redraw it only for a new one (#2386). */
  let menuCape = "";

  /** The Matches page, while it is the screen. */
  let matchesScreen: MatchesScreen | undefined;
  const screenTurns = createScreenTurns();
  /**
   * Whose turn joining a lobby is (#1526): a join can wait 20 s for its
   * host, and a newer join or a Random Arena queue started meanwhile ends
   * an older one's, which then seats nothing.
   */
  const joinTurns = createScreenTurns();

  /**
   * The first thing every screen change does (#710): a toast belongs to
   * the screen that raised it, so it goes when that screen does. One the
   * next screen raises while it mounts stays. A screen added later calls
   * this first too, before anything mounts. Its turn (#1513) says whether
   * a screen that awaits before it draws still has the screen.
   */
  const leaveScreen = (): ScreenTurn => {
    idleScreen = false;
    // The Matches page listens to the relays only while it is open (#2532).
    matchesScreen?.close();
    matchesScreen = undefined;
    followsLobby = false;
    teamLobbyShown = false;
    teamLobbyScreen?.dispose();
    teamLobbyScreen = undefined;
    dismissToast();
    closeBeatEditor();
    notices.leave();
    return screenTurns.take();
  };

  // The bar's [?] and ⚙ open Help and Options over the screen, which
  // stays as it was underneath: an editor keeps its edits, a lobby keeps
  // updating (#454, #1257, #2386).
  const topbarView = mountTopbar(
    topbar,
    {
      onOptionsClosed: () => {
        // Closed over the menu, its characters wear the cape just picked in
        // Options (#1513). Not when a match starting closed it, which leaves
        // the screen first; any other screen keeps what it joined with. Only
        // a new cape redraws it: a redraw would swallow the press outside
        // that closed the window (#2386).
        const menu = idleScreen && screenRoot.querySelector(".screen-rail") !== null;
        profilePacer.request();
        if (menu && menuCape !== JSON.stringify(playerGuild().guildCape)) {
          showMenu();
        }
      },
      onJoin: (code, name) => joinWith(code, name),
      onLeave: () => {
        void leaveLobby();
      },
      onSetOpen: (open) => {
        hosted?.setOpen(open);
      },
      onRemoveMember: (id) => {
        lobby?.removeMember(id);
      },
      onLeaveQueue: () => {
        leaveAnyQueue();
      },
      onStartWarmup: () => {
        lobby?.startWarmup();
      },
      restartTutorial: {
        canRestartTutorial: () => restartTutorialAllowed(),
        onRestartTutorial: () => {
          restartTutorial();
        },
      },
      onDocsFailed: (error) => {
        reportLostChunk(error);
      },
    },
    ownOptions,
    playerKey.pubkey,
  );
  // Once a visit (#3575): the menu's rank and a queue's rating read it.
  leaderboard.onChange(() => {
    paintQueue();
    // What others wear is judged against it (ADR-0056).
    if (lobby !== undefined) {
      lobbyChanged();
    }
  });
  void leaderboard.load();
  // The Options toggle and picks redraw the lobby's plates at once (ADR-0056).
  cosmeticsStore.onChange(() => {
    if (lobby !== undefined) {
      lobbyChanged();
    }
  });

  const showViewport = (visible: boolean): void => {
    if (visible) {
      leaveScreen();
      // From the bar, over a lobby whose match just started: it goes with
      // the screens.
      closeTopbarPopover();
    }
    // In a match the viewport has the whole height; the HUD has the bar's
    // buttons (#454).
    topbarView.setInMatch(visible);
    // Never a background fight alongside a match (#3119).
    if (visible) {
      menuBackground.suspend("away");
    } else {
      void menuBackground.resume("away");
    }
    viewport.style.display = visible ? "block" : "none";
    screenRoot.style.display = visible ? "none" : "flex";
    if (chat !== undefined) {
      // Moved, not rebuilt: the lines and a half-typed one come along.
      (visible ? viewport : app).append(chat.root);
      chat.setInMatch(visible);
    }
  };

  const closeChat = (): void => {
    chat?.dispose();
    chat = undefined;
  };

  /**
   * The selected character's build, read fresh from storage.
   *
   * Read once, when the player enters a lobby (`readEntrant`), and played
   * every match of it: a character selected, edited or deleted elsewhere
   * meanwhile (another tab) is taken by leaving and joining again, as in
   * GW1 (#1070). An id pointing at a character
   * that no longer exists, or one that no longer validates, resolves to
   * `undefined` and a starter build from the host.
   */
  const activeBuild = async (id: string | undefined): Promise<PlayerBuild | undefined> => {
    if (id === undefined) {
      return undefined;
    }
    try {
      const character = await characters.load(id);
      return character === undefined ? undefined : toPlayerBuild(character);
    } catch (error) {
      // A build that cannot be read is not worth failing the match over;
      // the host would refuse an invalid one anyway.
      console.warn("[web] could not load the selected character", error);
      return undefined;
    }
  };

  /**
   * The selected character, read fresh: the one read per lobby (#1070).
   * A build the host would refuse, an illegal one, plays a starter build.
   */
  const readEntrant = async (): Promise<Entrant> => {
    const characterId = loadActiveCharacterId();
    return { build: await activeBuild(characterId), characterId, guild: playerGuild() };
  };

  /** The open build editor; every way out of it passes through `showMenu`. */
  let editor: BuildEditorView | undefined;
  /**
   * The build editor for `character`, instead of any open one. Its
   * training arena is the only fight while it is open (#3119).
   */
  const openEditor = (character: StoredCharacter, callbacks: BuildEditorCallbacks): void => {
    editor?.dispose();
    menuBackground.suspend("training");
    editor = mountBuildEditor(screenRoot, character, callbacks);
  };
  const closeEditor = (): void => {
    editor?.dispose();
    editor = undefined;
    void menuBackground.resume("training");
  };

  const showMenu = (): void => {
    if (replay !== undefined) {
      // Whatever sends the player to the menu takes the replay down first (#6133).
      void exitMatch();
      return;
    }
    const turn = leaveScreen();
    menuCape = JSON.stringify(playerGuild().guildCape);
    // Every way back to the menu passes through here, so the status bar
    // never keeps saying where the player was: idle, it says nothing (#454).
    // Error paths set theirs after.
    setStatus("", "offline");
    // Any way off the queue screen leaves the queue (#880); one waiting
    // in the background goes on (#2743).
    if (queue?.screen !== undefined) {
      dropQueue();
    }
    closeEditor();
    teamEditor?.dispose();
    teamEditor = undefined;
    showViewport(false);
    music().menu("main");
    idleScreen = true;
    // Back from a queue, a lost lobby or a Leave: a fresh one of its own (#1526).
    openOwnLobby();
    if (lobby?.getSnapshot().phase === "team-lobby") {
      lobbyChanged();
      return;
    }
    followsLobby = true;
    void refreshEntrant();
    drawRail(turn);
    // Once a page: `pnpm bench:startup` reads it (#5798).
    if (performance.getEntriesByName(MENU_MARK).length === 0) {
      performance.mark(MENU_MARK);
      whenIdle(() => {
        // Help loads them again when it opens, and says what went wrong.
        loadPlayerDocs(locale()).catch(() => undefined);
      });
    }
  };

  /** The rail entry to show: a guest's modes are its host's (#1526). */
  const railEntry = (): RailEntry => {
    const party = railParty();
    return party !== undefined && !party.isHost && isModeEntry(shownEntry)
      ? party.mode
      : shownEntry;
  };

  /** The rail screen for `railEntry`, if `turn` still has the screen once it has read what it shows. */
  const drawRail = (turn: ScreenTurn): void => {
    const party = railParty();
    drawnParty = party === undefined ? "" : `${party.mode}:${String(party.isHost)}`;
    const entry = railEntry();
    drawnEntry = entry;
    menuQuest?.event({ kind: "screen-shown", screen: entry });
    if (entry === "matches") {
      matchesScreen?.close();
      matchesScreen = renderMatchesScreen(screenRoot, {
        onSwitch: switchTo,
        watch: watchRecords,
        now: () => Date.now(),
        onCloneTeam: (record) => {
          void (record.players.length === 1 ? cloneMatchCharacter(record) : cloneMatchTeam(record));
        },
        history: () => matchHistory.list(),
        replayOf: async ({ replayHash }) =>
          replayHash === null ? undefined : replays.get(replayHash),
        onWatch: ({ replayHash, selfId, ended, chart }) => {
          if (replayHash !== null) {
            void watchReplay({ hash: replayHash, selfId, names: ended.summary, chart });
          }
        },
        pubkey: playerKey.pubkey,
      });
      return;
    }
    if (entry !== "random-arena" && entry !== "characters") {
      void showTeamScreen(entry, turn);
      return;
    }
    void (async () => {
      const { characters: list, problems } = await characters.list().catch((error: unknown) => {
        console.error("[web] could not list the characters", error);
        // Said once: the notice may be this one already (#5815).
        const notice = t("storage.unreadable");
        return { characters: [], problems: menuNotice === notice ? [] : [notice] };
      });
      // Host, Join or Random Arena clicked on the old menu while this
      // awaited (#1513): that screen has it now, so draw nothing over it.
      if (!turn()) {
        return;
      }
      // A lobby change redraws the screen under the player's keyboard:
      // the card it was on keeps the focus (#1526).
      const cardsBefore = [...screenRoot.querySelectorAll<HTMLElement>(".play-card-open")];
      const focused = cardsBefore.findIndex((card) => card === document.activeElement);
      renderMenuWith(entry, list, [...problems, ...notices.draw(entry)]);
      if (focused !== -1) {
        screenRoot.querySelectorAll<HTMLElement>(".play-card-open")[focused]?.focus();
      }
    })();
  };

  /**
   * Another rail entry (#1525), as the rail stored it: a host's mode is
   * its lobby's too (#1526), and every member's screen follows.
   */
  const switchTo = (entry: RailEntry): void => {
    // Team Selection's rail is its way out (#4894): another entry leaves,
    // and lands on that entry, which is all a leave opens (#4812).
    const exit = teamSelectionExit(lobby?.getSnapshot(), entry);
    if (exit !== undefined) {
      if (exit !== "stay") {
        shownEntry = entry;
        menuNotice = undefined;
        if (exit === "leave-queue") {
          leaveAnyQueue();
        }
        void leaveLobby();
      }
      return;
    }
    shownEntry = entry;
    menuNotice = undefined;
    // Queued, a screen is only looked at: the queued lobby keeps its mode and size (#2781).
    const snapshot = inAnyQueue() ? undefined : lobby?.getSnapshot();
    if (isModeEntry(entry) && snapshot?.isHost === true && snapshot.mode !== entry) {
      lobby?.selectMode(entry);
      // A Hosted Game or a Team Arena starts at the size its host last
      // picked in it (#2104, #2107, #2141).
      if (entry === "hosted-game" || entry === "team-arena") {
        lobby?.selectTeamSize(loadTeamSize(entry));
      }
    }
    showMenu();
  };

  /** Random Arena or Character Builder (#1525), with `list`. */
  const renderMenuWith = (
    entry: "random-arena" | "characters",
    list: readonly StoredCharacter[],
    problems: readonly string[] = [],
  ): void => {
    // Both carry the Random Arena join controls: its NAT check starts now (#2090).
    startNatCheck();
    const callbacks: MenuCallbacks = {
      onRandomArena: (mode, name) => {
        void enterRandomArena(mode, name);
      },
      onSwitch: switchTo,
      onNewCharacter: () => {
        showCharacterEditor(newCharacter(crypto.randomUUID()));
        menuQuest?.event({ kind: "character-new" });
      },
      onEditCharacter: (id) => {
        void (async () => {
          const character = await characters.load(id);
          if (character !== undefined) {
            showCharacterEditor(character);
          }
        })();
      },
      onCloneStarter: (id) => {
        void (async () => {
          const character = await characters.load(id);
          if (character === undefined) {
            showMenu();
            return;
          }
          // Only the random starter has Clone: a copy of the character shown,
          // as the editor's Duplicate makes (#2038).
          const copy = cloneCharacter(character, crypto.randomUUID(), Date.now());
          try {
            await characters.save(copy);
          } catch (error) {
            console.warn("[web] could not save the clone", error);
            showMenu();
            return;
          }
          showCharacterEditor(copy);
          // A copy to edit is a new character of your own, as New character's is.
          menuQuest?.event({ kind: "character-new" });
        })();
      },
      onRerollCharacter: (id) => {
        void (async () => {
          const character = await characters.load(id);
          if (character !== undefined) {
            await rerollStarterCharacter(
              characters,
              character,
              Math.random,
              Date.now(),
              list.map((c) => c.name),
            );
          }
          showMenu();
        })();
      },
      // The menu persists the choice itself; re-render so the
      // highlighted row matches what was just picked, without a round
      // trip to storage for a list we already hold.
      onSelectCharacter: () => {
        renderMenuWith(entry, list, problems);
        // The lobby lists, and plays, the one picked (#1526).
        void refreshEntrant();
      },
    };
    if (entry === "random-arena") {
      renderRandomArena(
        screenRoot,
        callbacks,
        list,
        problems,
        menuNotice,
        inAnyQueue(),
        rankLineElement(leaderboard, playerKey.pubkey),
      );
    } else {
      renderCharacterBuilder(screenRoot, callbacks, list, problems, menuNotice);
    }
  };

  /** The build editor for `character`; every way out of it goes `back`. */
  const showCharacterEditor = (character: StoredCharacter, back: () => void = showMenu): void => {
    leaveScreen();
    music().menu("character-builder");
    const editorCallbacks = {
      onSave: async (saved: StoredCharacter) => {
        const before = await characters.load(saved.id);
        await characters.save(saved);
        menuQuest?.event({ kind: "character-saved", before, after: saved });
      },
      onDraft: (before: StoredCharacter, draft: StoredCharacter) => {
        menuQuest?.event({ kind: "build-draft", before, draft });
      },
      onDelete: (id: string) => {
        void (async () => {
          await characters.delete(id);
          if (queue?.characterId === id && queue.screen === undefined) {
            dropToMenu(t("queue.characterDeleted"));
          }
          back();
        })();
      },
      onDuplicate: (source: StoredCharacter) => {
        const copy = cloneCharacter(source, crypto.randomUUID(), Date.now());
        void (async () => {
          await characters.save(copy);
          back();
        })();
      },
      onClose: back,
      onBack: undefined,
    };
    teamEditor?.dispose();
    teamEditor = undefined;
    openEditor(character, editorCallbacks);
    menuQuest?.event({ kind: "screen-shown", screen: "character-builder" });
  };

  /**
   * This tab's own lobby (#1526, ADR-0041), unless it is in one, opening
   * one, or queued: a fresh code, on the mode this player last chose. It
   * starts in the Team Lobby (#1460). Only the Random Arena queue hosts
   * any other kind.
   */
  const openOwnLobby = (): void => {
    /** In a lobby, or on the way to a queue: no own one now. */
    const elsewhere = (): boolean => lobby !== undefined || queue !== undefined || joiningQueue;
    if (
      elsewhere() ||
      opening ||
      stay !== undefined ||
      following !== undefined ||
      rejoining !== undefined
    ) {
      return;
    }
    opening = true;
    void (async () => {
      const name = loadPlayerName();
      const entrant = await readEntrant();
      let own: HostedLobby;
      try {
        own = await hostLobby(name, entrant.guild, playerKey, true, loadTeamSize("hosted-game"));
      } catch (error) {
        opening = false;
        console.warn("[web] could not open a lobby", error);
        menuNotice = joinFailureNotice(error, location, loadRelay() !== undefined);
        redrawRail();
        return;
      }
      opening = false;
      // Joined another, or queued, meanwhile: that one is the lobby.
      if (elsewhere()) {
        await own.lobby.disconnect();
        await own.close();
        return;
      }
      // Renamed while the key was derived: nobody can be in it yet, so it
      // opens again under the new name and tag.
      if (name !== loadPlayerName() || !sameTypedGuild(entrant.guild, playerGuild())) {
        await own.lobby.disconnect();
        await own.close();
        openOwnLobby();
        return;
      }
      hosted = own;
      if (isModeEntry(shownEntry) && shownEntry !== own.lobby.getSnapshot().mode) {
        own.lobby.selectMode(shownEntry);
      }
      seatLobby(name, own.lobby, entrant, false);
    })();
  };

  // A language pick reloads the page (#2648): not while that drops the
  // player out of a lobby with others, a queue or a match.
  setLanguageBusy(
    () =>
      !(lobby === undefined || (hosted !== undefined && isAlone(railParty()))) ||
      match !== undefined ||
      enteringMatch ||
      stay !== undefined ||
      queue !== undefined ||
      teamQueue !== undefined,
  );

  /** The cosmetic ids picked in Options now (ADR-0056), as a selection lists them. */
  const currentLook = (): string =>
    JSON.stringify(buildSelection(playerKey.pubkey, cosmeticsStore.choice(), 0).ids);

  /**
   * The name, guild and cosmetics just set in Options, to the lobby this
   * tab is in (#3548, ADR-0056), which shows them at once; nothing when
   * they are the same. A match on keeps the ones it started with, and the
   * next plays these.
   */
  const sendProfile = (): boolean => {
    const name = loadPlayerName();
    const guild = playerGuild();
    const look = currentLook();
    if (
      lobby === undefined ||
      lobbyEntrant === undefined ||
      (name === lobbyName &&
        look === lobbyLook &&
        sameTypedGuild(lobbyEntrant.guild, guild) &&
        lobbyEntrant.guild.heroRank === guild.heroRank)
    ) {
      return false;
    }
    lobby.setProfile({
      name,
      ...guild,
      cosmetics: signSelection(playerKey, cosmeticsStore.choice(), Date.now()),
    });
    lobbyName = name;
    lobbyLook = look;
    lobbyEntrant = { ...lobbyEntrant, guild };
    return true;
  };
  // The host takes one a PROFILE_INTERVAL_MS: a quicker change waits, not dropped.
  const profilePacer = createProfilePacer({ send: sendProfile });

  /**
   * Out of the lobby this tab is in, ending it for everyone if it is this
   * tab's own; with `moveTo`, its guests follow to that key (#1553).
   */
  const closeLobby = async (moveTo?: string): Promise<void> => {
    endTeamQueue();
    // Out of the party, its Heroes' Ascent run is over (#1996).
    ascentRound = 0;
    ascentWins = 0;
    holdsHallSince = null;
    ascentMorale = 0;
    const leaving = lobby;
    const ending = hosted;
    lobby = undefined;
    publishRelayStatus();
    syncShares();
    hosted = undefined;
    lobbyEntrant = undefined;
    profilePacer.reset();
    lobbyName = undefined;
    lobbyLook = undefined;
    closeChat();
    syncParty(undefined);
    // The host first: its own player going would end it without the move.
    await ending?.close(moveTo);
    await leaving?.disconnect();
  };

  /** Whether the tab moved on since `turn`: a newer join, a queue, a stay or a match. */
  const movedOnSince = (turn: () => boolean): boolean =>
    !turn() ||
    queue !== undefined ||
    joiningQueue ||
    stay !== undefined ||
    (replay === undefined && (match !== undefined || enteringMatch));

  /**
   * Follow this tab's host to the lobby it moved to (#1553). The tab has
   * no lobby meanwhile, so a failure opens a fresh own one and says whom
   * it could not follow. It takes a newer turn than any join of the
   * player's own still in flight, so the host's move overrides that one.
   */
  const followTo = (move: HostMove, name: string): void => {
    const turn = joinTurns.take();
    following = move.code;
    // A new host cannot vouch for the old one's Heroes' Ascent run (#2539).
    ascentRound = 0;
    ascentWins = 0;
    holdsHallSince = null;
    ascentMorale = 0;
    setRailParty(undefined);
    topbarView.setParty(undefined);
    topbarView.setLobby({ code: move.code, isHost: false, open: false, party: 0, joining: true });
    setStatus("connecting…", "offline");
    menuNotice = undefined;
    void followHost(
      move,
      {
        join: async (code) => {
          const entrant = await readEntrant();
          const joined = await joinLobbyByCode(
            code,
            name,
            entrant.guild,
            playerKey,
            undefined,
            undefined,
            undefined,
            move.successor ?? undefined,
          );
          return { joined, entrant };
        },
        movedOn: () => movedOnSince(turn),
        seat: ({ joined, entrant }) => {
          following = undefined;
          setStatus("", "online");
          seatLobby(name, joined, entrant, false);
          // Its host one of the old lobby's own: the lobby was handed over (#4753).
          const notice = handoverNotice(move, joined.getSnapshot().players);
          if (notice !== undefined) {
            showLobbyNotice(notice);
          }
        },
        drop: async ({ joined }) => {
          following = undefined;
          await joined.disconnect();
        },
        fallBack: (notice) => {
          following = undefined;
          syncParty(lobby?.getSnapshot());
          if (notice !== undefined) {
            menuNotice = notice;
            redrawRail();
            setStatus("could not join", "error");
            if (!followsLobby) {
              toast(notice);
            }
          }
          openOwnLobby();
        },
      },
      location,
      loadRelay() !== undefined,
    );
  };

  /** `notice` on the lobby in sight, and as a toast over an editor. */
  const showLobbyNotice = (notice: string): void => {
    lobbyNotice = notice;
    lobbyChanged();
    if (!followsLobby) {
      toast(notice);
    }
  };

  /**
   * Host the lobby this tab's host handed it as it left (#4753, ADR-0064):
   * its key and settings, where the rest follow. Like `followTo`, it
   * takes a newer turn than any join still in flight; a failure opens a
   * fresh own lobby and says so, and the rest time out as on any host gone.
   */
  const takeOver = (move: HostMove, handover: WireLobbyHandover, name: string): void => {
    const turn = joinTurns.take();
    following = handover.code;
    // A new host cannot vouch for the old one's Heroes' Ascent run (#2539).
    ascentRound = 0;
    ascentWins = 0;
    holdsHallSince = null;
    ascentMorale = 0;
    // The mode on screen was its host's: now its own lobby's, not the one it last picked.
    if (isModeEntry(shownEntry)) {
      shownEntry = handover.mode;
    }
    setRailParty(undefined);
    topbarView.setParty(undefined);
    topbarView.setLobby({
      code: handover.code,
      isHost: true,
      open: handover.open,
      party: 0,
      joining: true,
    });
    setStatus("connecting…", "offline");
    menuNotice = undefined;
    void (async () => {
      const entrant = await readEntrant();
      let own: HostedLobby;
      try {
        own = await hostLobby(
          name,
          entrant.guild,
          playerKey,
          true,
          loadTeamSize("hosted-game"),
          undefined,
          undefined,
          handover,
        );
      } catch (error) {
        following = undefined;
        console.warn("[web] could not take the lobby over", error);
        menuNotice = joinFailureNotice(error, location, loadRelay() !== undefined);
        setStatus("could not join", "error");
        redrawRail();
        openOwnLobby();
        return;
      }
      following = undefined;
      if (movedOnSince(turn)) {
        await own.lobby.disconnect();
        await own.close();
        return;
      }
      setStatus("", "online");
      hosted = own;
      seatLobby(name, own.lobby, entrant, false);
      showLobbyNotice(t("lobby.hostHandedOver", { name: move.host, successor: name }));
    })();
  };

  /**
   * Join the lobby `code` an invite link named (#1526, #2100): this tab's own stays
   * open until the join is in, so a failed one keeps its code and guests,
   * and only then sends them after it (#1553).
   */
  const joinWith = async (code: string, name: string): Promise<void> => {
    // Nobody joins a lobby from a queue (#2743): leave it first.
    if (inAnyQueue()) {
      toast(t("queue.busy"));
      return;
    }
    const turn = joinTurns.take();
    const movedOn = (): boolean => movedOnSince(turn);
    const current = lobby?.getSnapshot().code;
    if (current !== undefined && code === current) {
      if (hosted !== undefined) {
        toast(t("app.ownLobby"));
      }
      return;
    }
    const entrant = await readEntrant();
    setStatus("connecting…", "offline");
    menuNotice = undefined;
    let joined: LobbyConnection;
    try {
      joined = await joinLobbyByCode(code, name, entrant.guild, playerKey);
    } catch (error) {
      console.warn("[web] could not join the lobby", error);
      if (movedOn()) {
        return;
      }
      menuNotice = joinFailureNotice(error, location, loadRelay() !== undefined);
      redrawRail();
      setStatus("could not join", "error");
      return;
    }
    if (movedOn()) {
      // Too late: whatever the tab is in now stays, and the friend's
      // lobby keeps no member that never arrives.
      await joined.disconnect();
      return;
    }
    // In: only now does this tab's own lobby close, sending its guests
    // after it (#1553).
    await closeLobby(code);
    if (movedOn()) {
      await joined.disconnect();
      return;
    }
    setStatus("", "online");
    seatLobby(name, joined, entrant, false);
  };

  /**
   * The seat a page back from a reload held, taken back (#4110): the
   * reconnect countdown over the page, the lobby joined with its token,
   * and the match it plays entered as its start arrives. Not back in by
   * the end of the host's hold, it lands on the menu, told once.
   */
  const rejoinMatch = async (record: RejoinRecord): Promise<void> => {
    // The host is fine: it is this page that went (#4110).
    const overlay = mountReconnectOverlay(document.body, t("reconnect.rejoinDetail"));
    const count = (): void => {
      overlay.show(Math.max(0, Math.ceil((record.expiresAt - Date.now()) / 1000)));
    };
    count();
    /** Whether this rejoin is still under way: it gave up or got in otherwise. */
    const underWay = (): boolean => rejoining?.record === record;
    const giveUp = (): void => {
      if (underWay()) {
        void failRejoin();
      }
    };
    rejoining = {
      record,
      overlay,
      tick: window.setInterval(count, 250),
      deadline: window.setTimeout(giveUp, Math.max(0, record.expiresAt - Date.now())),
    };
    const name = loadPlayerName();
    const entrant = await readEntrant();
    let joined: LobbyConnection;
    try {
      joined = await joinLobbyByCode(
        record.code,
        name,
        entrant.guild,
        playerKey,
        undefined,
        undefined,
        record,
      );
    } catch (error) {
      console.warn("[web] could not rejoin the lobby", error);
      giveUp();
      return;
    }
    if (!underWay()) {
      forgetRejoin(joined);
      await joined.disconnect();
      return;
    }
    setStatus("", "online");
    // Its match's start comes straight after, and enters the match.
    seatLobby(name, joined, entrant, false);
  };

  /**
   * A rejoined match's view is up (#4110): its overlay stays until the
   * host's first snapshot is drawn (#4329), or until the record's hold is
   * over, which lands on the menu, told. Without `rejoin`, any rejoin ends.
   */
  const awaitRejoinDrawn = (view: MatchView, rejoin: RejoinRecord | undefined): void => {
    const now = rejoining;
    if (rejoin === undefined || now?.record !== rejoin) {
      endRejoin();
      return;
    }
    now.deadline = window.setTimeout(
      () => {
        if (rejoining === now) {
          void failRejoin();
        }
      },
      Math.max(0, rejoin.expiresAt - Date.now()),
    );
    void view.firstSnapshot().then(() => {
      if (rejoining === now) {
        endRejoin();
      }
    });
  };

  /** The rejoin over (#4110), in or not: its countdown and timers go. */
  const endRejoin = (): void => {
    releaseRejoinRecord();
    if (rejoining !== undefined) {
      window.clearInterval(rejoining.tick);
      window.clearTimeout(rejoining.deadline);
      rejoining.overlay.destroy();
    }
    rejoining = undefined;
  };

  /**
   * The seat was not held (#4110), or its match never drawn (#4329): out
   * of the match and its lobby, and to the menu, told once.
   */
  const failRejoin = async (): Promise<void> => {
    endRejoin();
    forgetRejoin(lobby);
    const leaving = match;
    match = undefined;
    enteringMatch = false;
    if (leaving !== undefined) {
      hallWatch.resume();
      await leaving.dispose();
      leaveScreen();
    }
    await closeLobby();
    menuNotice = t("app.rejoinFailed");
    enterMenu();
  };

  /**
   * What Options → Relay says of the current lobby's relays (#2531, #2981).
   * A holder no longer seated has no lobby name to show.
   */
  const publishRelayStatus = (): void => {
    const status = lobby === undefined ? undefined : lobbyRelayStatus(lobby);
    if (lobby === undefined || status === undefined) {
      setRelayStatus({ sharedBy: undefined, sharingWith: 0 });
      return;
    }
    const via = status.relayedVia();
    setRelayStatus({
      sharedBy:
        via === undefined
          ? undefined
          : lobby.getSnapshot().players.find((p) => p.sessionId === via),
      sharingWith: status.sharingWith(),
    });
  };

  /**
   * `entry`'s maps as its lobby lists them (#1526): a queued Heroes' Ascent
   * names its round's map, the Hall's too (#1996).
   */
  const mapsFor = (entry: HostEntry): LobbyMap[] =>
    hostMaps(availableMaps, LOBBY_MODE_MATCH_MODES[entry]).filter(
      (map) =>
        modeMapIds()[entry].includes(map.id) ||
        (entry === "heroes-ascent" &&
          (ASCENT_PROGRESSION.includes(map.id) || HALL_OF_HEROES_MAPS.includes(map.id))),
    );

  /** Tell the player, over any screen, if `error` is a lazy load they asked for that failed (#5848). */
  const reportLostChunk = (error: unknown): void => {
    if (isStaleChunkError(error)) {
      void buildWatch?.chunkFailed();
    }
  };

  /**
   * Start this tab's lobby's match, its map loaded (#5798): the lobby loads
   * it as it is picked, so there is rarely a wait. Without it there is no
   * match to start: the host would refuse.
   */
  const startHostedMatch = async (): Promise<void> => {
    const from = lobby;
    if (from === undefined) {
      return;
    }
    try {
      await loadFileMap(from.getSnapshot().mapId);
    } catch (error) {
      console.warn("[web] could not load the match's map", error);
      reportLostChunk(error);
      return;
    }
    if (lobby === from) {
      from.startMatch();
    }
  };

  /** The lobby's part of `entry`'s screen (#1526), once there is a lobby. */
  const panelFor = (entry: HostEntry): LobbyPanel | undefined => {
    if (lobby === undefined || queue !== undefined) {
      return undefined;
    }
    return lobbyPanel(
      lobby.getSnapshot(),
      {
        onSelectMap: (mapId) => {
          lobby?.selectMap(mapId);
        },
        onChooseTeam: (team) => {
          lobby?.chooseTeam(team);
        },
        onToggleReady: () => {
          const self = lobby
            ?.getSnapshot()
            .players.find((p) => p.sessionId === lobby?.selfSessionId);
          lobby?.setReady(!(self?.ready ?? false));
        },
        onStart: () => {
          void startHostedMatch();
        },
        onWatch: () => {
          void watchMatch();
        },
      },
      lobbyNotice,
      mapsFor(entry),
      matchmakingFor(entry),
    );
  };

  /**
   * A team mode's party is the side from the start (#4812): its host,
   * waiting on the mode's screen, opens the Team Lobby's vote at once,
   * as Find a match did. Guests follow the lobby.
   */
  const findOnArrival = (): void => {
    if (
      lobby === undefined ||
      match !== undefined ||
      enteringMatch ||
      queue !== undefined ||
      teamQueue !== undefined
    ) {
      return;
    }
    const snapshot = lobby.getSnapshot();
    const entry = railEntry();
    if (
      !snapshot.isHost ||
      snapshot.phase !== "waiting" ||
      snapshot.mode !== entry ||
      !isHostEntry(entry) ||
      entry === "hosted-game" ||
      (foundOnArrival?.lobby === lobby && foundOnArrival.mode === entry)
    ) {
      return;
    }
    foundOnArrival = { lobby, mode: entry };
    lobby.findMatch(roundFor(entry), false);
  };

  /** The round a lobby of `mode` queues at (#1996): this tab's run in Heroes' Ascent, none in others. */
  const roundFor = (mode: LobbyMode): number | null =>
    mode === "heroes-ascent" ? ascentRound : null;

  /** Whether `entry`'s lobby is a team mode's (#1766), its party one side that queues. */
  const matchmakingFor = (entry: HostEntry): boolean => {
    if (lobby === undefined || entry === "hosted-game") {
      return false;
    }
    // A lobby that may queue checks its NAT now, before it queues (#2090).
    startNatCheck();
    return true;
  };

  /**
   * A team mode, Hosted Game or Team Builder (#1525), as `showMenu` shows
   * them. The modes show the lobby (#1526), which starts Team Lobbies
   * (#1460), where a Team Build is proposed.
   */
  const showTeamScreen = async (
    entry: Exclude<RailEntry, "random-arena" | "characters" | "matches">,
    turn: ScreenTurn,
  ): Promise<void> => {
    const [teamList, characterList] = await Promise.all([teams.list(), characters.list()]);
    // Join or another entry pressed on the old screen while this awaited (#1513).
    if (!turn()) {
      return;
    }
    const callbacks: TeamPlayCallbacks = {
      onSwitch: switchTo,
      // A new team is stored only once it is saved (#573).
      onNewTeam: () => {
        showTeamEditor(
          openedTeam(newTeam(crypto.randomUUID(), loadTeamBuildSize(), blankMember), false),
          characterList.characters,
        );
      },
      onEditTeam: (id) => {
        void (async () => {
          const team = await teams.load(id);
          if (team !== undefined) {
            showTeamEditor(openedTeam(team, true), characterList.characters);
          }
        })();
      },
      onLoadTeam: (team) => {
        openPastedTeam(team, characterList.characters);
      },
      onTeamBuildSize: (size) => {
        menuQuest?.event({ kind: "team-build-size", size });
      },
      // Only the random starter team has Clone: an exact copy, to edit (#2036).
      onCloneStarterTeam: (id) => {
        void (async () => {
          const team = await teams.load(id);
          if (team === undefined) {
            showMenu();
            return;
          }
          const copy = duplicateTeam(team, crypto.randomUUID());
          try {
            await teams.save(copy);
          } catch (error) {
            console.warn("[web] could not save the clone", error);
            showMenu();
            return;
          }
          showTeamEditor(openedTeam(copy, true), characterList.characters);
        })();
      },
      onRerollTeam: (id) => {
        void (async () => {
          const team = await teams.load(id);
          if (team !== undefined) {
            await rerollStarterTeam(
              teams,
              team,
              Math.random,
              () => crypto.randomUUID(),
              Date.now(),
            );
          }
          showMenu();
        })();
      },
    };
    const problems = [...teamList.problems, ...notices.draw(entry)];
    if (isHostEntry(entry)) {
      renderHostScreen(
        screenRoot,
        entry,
        problems,
        menuNotice,
        callbacks,
        panelFor(entry),
        queue !== undefined,
      );
      findOnArrival();
      // A Hosted Game's host, or a Team Arena's leader, sets its lobby's
      // size with the sidebar's (#2104, #2107).
      if (entry === "hosted-game" || entry === "team-arena") {
        onTeamSizeChange((size) => {
          lobby?.selectTeamSize(size);
        });
      }
      // The menu quest waits for a Team Arena of two (#3544): the size shown counts.
      const shown = lobby?.getSnapshot();
      if (entry === "team-arena" && shown?.mode === entry) {
        menuQuest?.event({ kind: "team-size", size: shown.teamSize });
      }
    } else {
      renderTeamBuilder(screenRoot, teamList.teams, problems, menuNotice, callbacks);
    }
  };

  /** A pasted team (#577) opens unsaved; its members are its own (#1452). */
  const openPastedTeam = (team: StoredTeam, available: readonly StoredCharacter[]): void => {
    showTeamEditor(pastedTeam(team), available);
    toast(importedTeamSummary(team));
  };

  /**
   * `member` of the team `left` in the build editor (#576, #1452): its
   * Save puts it in the team, which comes back as it was left and still
   * unsaved; nothing is stored. A team is always its size (#2225): no
   * Delete, no Duplicate.
   */
  const showMemberEditor = (
    member: TeamCharacter,
    left: TeamEditorState,
    available: readonly StoredCharacter[],
  ): void => {
    const back = (team: StoredTeam): void => {
      showTeamEditor({ ...left, team }, available);
    };
    // What the way out takes back: the team as left, or with Save's member in it.
    let team = left.team;
    leaveScreen();
    music().menu("member-editor");
    teamEditor?.dispose();
    teamEditor = undefined;
    menuQuest?.event({ kind: "screen-shown", screen: "member-editor" });
    openEditor(
      { ...member, schemaVersion: CHARACTER_SCHEMA_VERSION, updatedAt: Date.now() },
      {
        onSave: (saved) => {
          const character = teamCharacter(saved, member.id);
          team = replaceMember(left.team, character);
          return Promise.resolve();
        },
        onDraft: undefined,
        onDelete: undefined,
        onDuplicate: undefined,
        onClose: () => {
          back(team);
        },
        onBack: () => {
          back(team);
        },
      },
    );
  };

  /** The open team editor; every way out of it passes through `showMenu`, to the menu. */
  let teamEditor: TeamEditorView | undefined;

  /** A 1v1 side's Clone (#2885): saved as a new character, then opened. */
  const cloneMatchCharacter = async (record: MatchRecordTeam): Promise<void> => {
    const result = characterFromMatch(record, () => crypto.randomUUID(), Date.now());
    if (!result.ok) {
      return;
    }
    const { character, missingSkills } = result;
    try {
      await characters.save(character);
    } catch (error) {
      console.warn("[web] could not save the clone", error);
      showMenu();
      toast(t("app.couldNotSaveCharacter"));
      return;
    }
    showCharacterEditor(character);
    toast(t("app.cloned", { team: character.name, missing: missingSkillsNote(missingSkills) }));
  };

  /** A Matches team's Clone (#2585): saved as a new Team Build, then opened, as a starter's clone is. */
  const cloneMatchTeam = async (record: MatchRecordTeam): Promise<void> => {
    const result = teamFromMatch(record, () => crypto.randomUUID(), Date.now());
    if (!result.ok) {
      return;
    }
    const { team, missingSkills } = result;
    try {
      await teams.save(team);
    } catch (error) {
      console.warn("[web] could not save the clone", error);
      showMenu();
      toast(t("app.couldNotSaveTeam"));
      return;
    }
    const { characters: available } = await characters.list();
    showTeamEditor(openedTeam(team, true), available);
    toast(t("app.cloned", { team: team.name, missing: missingSkillsNote(missingSkills) }));
  };

  const showTeamEditor = (state: TeamEditorState, listed: readonly StoredCharacter[]): void => {
    // One more with each member saved as a character (#3825).
    let available = listed;
    leaveScreen();
    music().menu("team-builder");
    closeEditor();
    teamEditor?.dispose();
    // The sidebar comes back at the build's size, to its list (#2109).
    saveTeamSize("teams", state.team.size);
    menuQuest?.event({ kind: "screen-shown", screen: "team-editor" });
    teamEditor = mountTeamEditor(screenRoot, state, available, {
      onSave: async (saved) => {
        await teams.save(saved);
        // The sidebar comes back at the size the build was saved at (#3794).
        saveTeamSize("teams", saved.size);
        menuQuest?.event({ kind: "team-saved", team: saved, isNew: !state.stored });
        await teamsChanged(saved.id);
      },
      onDraft: (draft) => {
        menuQuest?.event({
          kind: "team-draft",
          draft,
          isNew: !state.stored,
          characters: available,
        });
      },
      onDuplicate: (source) => {
        void (async () => {
          const copy = duplicateTeam(source, crypto.randomUUID());
          await teams.save(copy);
          await teamsChanged(copy.id);
          showMenu();
        })();
      },
      onDelete: (id) => {
        void (async () => {
          await teams.delete(id);
          await teamsChanged(id);
          showMenu();
        })();
      },
      onClose: () => {
        showMenu();
      },
      onImportTeam: (team) => {
        openPastedTeam(team, available);
      },
      onCreateCharacter: async (character) => {
        await characters.save(character);
        ({ characters: available } = await characters.list());
        return available;
      },
      onOpenMember: (memberId, left) => {
        const member = left.team.members.find((m) => m.character.id === memberId);
        if (member !== undefined) {
          showMemberEditor(member.character, left, available);
        }
      },
    });
  };

  /**
   * Queue for a Random Arena with the active character (#880): in the
   * background, the player staying where they are (#2743), until a group's
   * lobby seats this player; then the queue screen's splash while it counts
   * down, and the match. Whether it queued: not without an active
   * character, while already in a queue, or with a party (#1526). This
   * tab's own lobby closes first; leaving the queue opens a fresh one.
   */
  const enterRandomArena = async (
    mode: QueueMode,
    name: string,
    from: { readonly party?: PartyPlace } = {},
  ): Promise<boolean> => {
    startNatCheck();
    if (inAnyQueue() || joiningQueue || (from.party === undefined && !isAlone(railParty()))) {
      from.party?.board.close();
      return false;
    }
    const id = loadActiveCharacterId();
    if (id === undefined) {
      return false;
    }
    joiningQueue = true;
    // A join still waiting for its host is over (#1526).
    joinTurns.take();
    const entry = await readQueueEntry({
      load: () => characters.load(id),
      readEntrant,
      closeLobby: () => closeLobby(),
      // A requeue is still in its match's lobby; the player's own stays open.
      leaveFinished: async () => {
        if (lobby !== undefined && matchmadeLobbies.has(lobby)) {
          await closeLobby();
        }
      },
    });
    joiningQueue = false;
    if (entry.kind !== "ready") {
      from.party?.board.close();
      if (entry.kind === "failed") {
        dropToMenu(t("storage.unreadable"));
      }
      return false;
    }
    const { entrant } = entry;
    menuNotice = undefined;
    /** A state the queue says while it is still being entered waits for its place. */
    let entered = false;
    let early: QueueState | undefined;
    // Never past `in-lobby` while a lobby is up, unless it fell through.
    const onState = (state: QueueState): void => {
      if (!entered) {
        early = state;
        return;
      }
      const current = queue;
      if (current?.place !== place) {
        return;
      }
      current.state = state;
      if (state.kind === "unreachable") {
        dropToMenu(t("queue.unreachable"));
        return;
      }
      // Its lobby fell through before the match: back to the background.
      if (
        current.screen !== undefined &&
        (state.kind === "searching" || state.kind === "fell-through") &&
        match === undefined &&
        !enteringMatch
      ) {
        current.screen.dispose();
        current.screen = undefined;
        showMenu();
      }
      paintQueue();
    };
    const place = enterQueue(
      mode,
      null,
      0,
      null,
      name,
      entrant.guild,
      playerKey,
      id,
      {
        onState,
        onLobby: (joined, host) => {
          void seatQueued({
            load: () => characters.load(id),
            readEntrant: async (): Promise<Entrant> => ({
              build: await activeBuild(id),
              characterId: id,
              guild: playerGuild(),
            }),
            stillQueued: () => queue?.place === place,
            seat: (found, fresh) => {
              if (queue === undefined) {
                return;
              }
              queue.screen = foundScreen(mode, found.name, name);
              paintQueue();
              hosted = host;
              seatLobby(name, joined, fresh, true);
            },
            leave: () => {
              void host?.close();
              void joined.disconnect();
            },
            drop: (why) => {
              dropToMenu(t(why === "deleted" ? "queue.characterDeleted" : "storage.unreadable"));
            },
          });
        },
        onEnterFailed: reportLostChunk,
        onRefused: (notice) => {
          if (queue?.screen === undefined) {
            dropToMenu(notice);
            return;
          }
          setStatus("could not join", "error");
          queue.screen.show({ kind: "refused", notice });
        },
        onPartyGone: () => {
          requeue(mode, name, { note: t("session.teamSplit") });
        },
        ...rankedEvents,
      },
      from.party,
    );
    entered = true;
    queue = {
      place,
      screen: undefined,
      mode,
      name,
      characterId: id,
      since: Date.now(),
      state: undefined,
    };
    paintQueue();
    if (early !== undefined) {
      onState(early);
    }
    // The player stays where they are; Ready there now says they are queued.
    redrawRail();
    music().menu("queue");
    return true;
  };

  /**
   * A ranked match's moments (#3680), on the queue screen when there is
   * one, else, for a party's team match, as toasts.
   */
  const rankedEvents = {
    onRankedConfirming: () => {
      rankedSigned = true;
      if (queue?.screen === undefined) {
        toast(t("queue.rankedConfirming"));
        return;
      }
      queue.screen.confirming(true);
    },
    onRankedCancelled: () => {
      rankedSigned = false;
      queue?.screen?.confirming(false);
      toast(t("queue.rankedCancelled"));
    },
    onRankedPublished: () => {
      if (queue?.screen === undefined) {
        toast(`${t("queue.rankedPublished")} ${t("queue.rankedPending")}`);
        return;
      }
      queue.screen.published();
    },
  };

  /**
   * A queued match found (#2743): off the screen the player is on, as its
   * Back would leave it, and onto the queue screen's splash.
   */
  const foundScreen = (mode: QueueMode, characterName: string, name: string): QueueScreen => {
    closeEditor();
    teamEditor?.dispose();
    teamEditor = undefined;
    leaveScreen();
    setStatus("match found", "online");
    return mountQueueScreen(
      screenRoot,
      {
        mode,
        characterName,
        mapName,
      },
      {
        onBack: () => {
          void leaveLobby();
        },
        onQueueAgain: () => {
          requeue(mode, name);
        },
        onStop: () => {
          stopNextMatch();
        },
      },
    );
  };

  /** The background queue refused or dropped (#2743): out of it, `notice` on the menu. */
  const dropToMenu = (notice: string): void => {
    dropQueue();
    menuNotice = notice;
    openOwnLobby();
    redrawRail();
  };

  /** Out of this queue and into a fresh one of `mode`, alone or as `from.party`. */
  const requeue = (
    mode: QueueMode,
    name: string,
    from: { readonly party?: PartyPlace; readonly note?: string } = {},
  ): void => {
    // From the ended view, the background queue's screen is the menu's.
    const fromScreen = queue?.screen !== undefined;
    dropQueue();
    void enterRandomArena(mode, name, from).then((queued) => {
      // The character went meanwhile: the menu, where *Random Arena* is greyed.
      if (fromScreen || !queued) {
        showMenu();
      }
      if (queued && from.note !== undefined) {
        toast(from.note);
      }
    });
  };

  /** The next match a win goes on to by itself, for the ended view (#4752), if any. */
  const nextMatch = (): NextMatch | undefined => {
    const counting = stay ?? requeueAlone;
    if (counting === undefined) {
      return undefined;
    }
    const secondsLeft = Math.max(0, Math.ceil((counting.endsAt - Date.now()) / 1000));
    return { kind: stay === undefined ? "alone" : "together", secondsLeft };
  };

  const showEnded = (): void => {
    if (queue === undefined || endedOutcome === undefined) {
      return;
    }
    const next = nextMatch();
    queue.screen?.show({
      kind: "ended",
      outcome: endedOutcome,
      streak: queueStreak,
      summary: endedSummary,
      chart: endedChart,
      ...(next === undefined ? {} : { next }),
    });
  };

  /** The team did not stay together: queue alone at once, and say so. */
  const splitUp = (): void => {
    if (queue === undefined) {
      return;
    }
    const { mode, name } = queue;
    requeue(mode, name, { note: t("session.teamSplit") });
  };

  /**
   * *Leave team* or *Stop* (#4752): this player goes on to no next match by
   * itself, and has the ended view's buttons back. Leaving, it leaves the
   * vote's lobby, so the rest of the team queues alone.
   */
  const stopNextMatch = (): void => {
    closeStay();
    clearRequeueAlone();
    showEnded();
  };

  /** A win with no whole team (#4752): queue again alone in `AUTO_REQUEUE_SECONDS`, unless stopped. */
  const startRequeueAlone = (): void => {
    const endsAt = Date.now() + AUTO_REQUEUE_SECONDS * 1000;
    const timer = window.setInterval(() => {
      if (Date.now() < endsAt) {
        showEnded();
        return;
      }
      clearRequeueAlone();
      if (queue !== undefined) {
        const { mode, name } = queue;
        requeue(mode, name);
      }
    }, 250);
    requeueAlone = { endsAt, timer };
  };

  /**
   * Stay together through `through`, the finished match's lobby, as this
   * winner of a whole team (#882), pressed at once (#4752); `hosted` when
   * this tab hosts it.
   */
  const offerStay = (through: LobbyConnection, hosted: HostedLobby | undefined): void => {
    const timer = window.setInterval(() => {
      if (stay === undefined || Date.now() < stay.answerBy) {
        showEnded();
        return;
      }
      // No answer in time: the host's vote window, and its consent window
      // after a proposal, both end before this, so it is gone.
      splitUp();
    }, 250);
    const pressed = openPartyBoard();
    through.stayTogether(pressed.key);
    // The host forms the party when its window runs out, not before, so that
    // Leave team still splits it (#4752). Its window runs from the moment the
    // lobby came back from the match, which this tab saw a trip later (#4781);
    // unseen, from the result, the ended view's seconds ago.
    const endsAt = stayTogetherEndsAt(
      matchOverAt?.lobby === through ? matchOverAt.at : Date.now() - QUEUED_RESULT_SECONDS * 1000,
    );
    stay = {
      lobby: through,
      hosted,
      endsAt,
      answerBy: endsAt + STAY_TOGETHER_GRACE_SECONDS * 1000,
      timer,
      pressed,
    };
    const offered = stay;
    through.onPartyProposal(() => {
      if (stay === offered) {
        offered.endsAt = Math.min(offered.endsAt, Date.now());
        offered.answerBy = Math.max(offered.answerBy, Date.now() + PARTY_ANSWER_MS);
      }
    });
    through.onParty((formed) => {
      if (stay !== offered || queue === undefined) {
        return;
      }
      if (formed === null) {
        splitUp();
        return;
      }
      const { board, key } = offered.pressed;
      const { mode, name } = queue;
      closeStay(board);
      const { groupId, members, consents, claims } = formed;
      requeue(mode, name, { party: { party: { members, key, groupId, consents, claims }, board } });
    });
    through.onClosed(() => {
      // The host went: no party to form, so this winner queues alone.
      if (stay === offered) {
        splitUp();
      }
    });
  };

  /** The rail screen shown again, as it is now: a notice to say, or a party gone. */
  const redrawRail = (): void => {
    if (followsLobby && !teamLobbyShown) {
      drawRail(screenTurns.take());
    }
  };

  /** How long the party in sight has looked for a team (#1766), or `null`. */
  const queuedMsOf = (snapshot: LobbySnapshot): number | null =>
    teamQueue !== undefined &&
    teamQueue.parked === undefined &&
    lobby === teamQueue.party &&
    snapshot.queueNonce !== null
      ? Date.now() - teamQueue.since
      : null;

  /** The party's wait, each second. */
  const tickTeamQueue = (): void => {
    const current = teamQueue;
    if (current === undefined || current.parked !== undefined || lobby !== current.party) {
      return;
    }
    const snapshot = current.party.getSnapshot();
    const queuedMs = queuedMsOf(snapshot);
    if (queuedMs === null) {
      return;
    }
    syncParty(snapshot);
    paintWarmup();
    // The lobby's warmup line counts down, and goes once it is due (#3899).
    if (queuedMs < WARMUP_AFTER_MS + 1000) {
      lobbyChanged();
    }
  };

  /**
   * A warmup in its match's ☰ (#4416): the top bar is hidden there (#454),
   * so ☰ turns as the queue's ring, the queue it is still in and how long
   * its tooltip, and Leave Queue is in its list for whoever may leave.
   */
  const paintWarmup = (): void => {
    if (match === undefined || !matchWarmup) {
      return;
    }
    const status = queueStatus(queueInput(), Date.now());
    match.setWarmup(
      status === undefined
        ? undefined
        : {
            title: t("queue.warmupRunning", { queue: status.title, waited: status.waited }),
            // A guest's leaveAnyQueue does nothing: the host leaves for the party.
            canLeave:
              queue !== undefined ||
              (teamQueue !== undefined && lobby?.getSnapshot().isHost === true),
          },
    );
  };

  /**
   * Follow `party`'s queueing (#1766): queued under a new nonce, this
   * member of its team brings a fresh key to it, or a one-human team's
   * host queues alone; out of the queue, so is this tab. A newcomer
   * outside the team is in no ticket.
   */
  const syncTeamQueue = (party: LobbyConnection): void => {
    const snapshot = party.getSnapshot();
    const nonce = snapshot.queueNonce;
    const current = teamQueue;
    if (current !== undefined) {
      if (
        current.party !== party ||
        !endsTeamQueue(current.nonce, current.parked !== undefined, snapshot)
      ) {
        return;
      }
      endTeamQueue();
    }
    const mode = teamQueueModeOf(snapshot.mode, snapshot.teamSize);
    const self = snapshot.players.find((p) => p.sessionId === party.selfSessionId);
    if (nonce === null || mode === undefined || self?.team !== 0 || lobby !== party) {
      return;
    }
    const started: NonNullable<typeof teamQueue> = {
      party,
      nonce,
      since: Date.now(),
      timer: window.setInterval(tickTeamQueue, 1000),
      pressed: undefined,
      place: undefined,
      parked: undefined,
      partyClosed: undefined,
      teams: undefined,
      finished: false,
      warmedUp: false,
      ascentRound: snapshot.ascentRound,
      playedRound: snapshot.ascentRound,
    };
    teamQueue = started;
    music().menu("queue");
    if (snapshot.players.filter((p) => !p.bot && p.team === 0).length < 2) {
      if (snapshot.isHost) {
        queueTeam(started, mode, undefined);
      }
      return;
    }
    started.pressed = openPartyBoard();
    party.queueParty(started.pressed.key);
  };

  /**
   * `current`'s party into the queue of `mode` (#1766), as `party` when
   * it has more than one human. Its host sends the match its side's
   * seats. The match's lobby, once met, is the one in sight, the party's
   * kept out of sight until it is over.
   */
  const queueTeam = (
    current: NonNullable<typeof teamQueue>,
    mode: QueueMode,
    party: PartyPlace | undefined,
  ): void => {
    const entrant = lobbyEntrant;
    const name = lobbyName;
    const look = lobbyLook;
    if (entrant === undefined || name === undefined) {
      party?.board.close();
      return;
    }
    const own = hosted?.lobby === current.party ? hosted : undefined;
    current.place = enterQueue(
      mode,
      current.ascentRound,
      ascentStartMorale(current.ascentRound, ascentMorale),
      holdsHallSince,
      name,
      entrant.guild,
      playerKey,
      // A member with no character plays a host starter, and signs as one (#3680).
      entrant.characterId ?? RANKED_STARTER_ID,
      {
        // The queue line says the wait and how many teams it last heard
        // searching (#1881), none while the relays are down; the queue's
        // other states are its own.
        onState: (state) => {
          if (state.kind === "searching") {
            current.teams = state.teams;
          } else if (state.kind === "unreachable") {
            current.teams = undefined;
          } else if (state.kind === "fell-through") {
            // That group is gone: the party is bound for its own round again.
            current.playedRound = current.ascentRound;
            redrawRail();
          } else if (state.kind === "in-lobby" && current.ascentRound !== null) {
            current.playedRound = ascentRoundOf(state.group.mapId);
            redrawRail();
          }
          paintQueue();
        },
        onLobby: (joined, host) => {
          if (teamQueue !== current || current.parked !== undefined || lobby !== current.party) {
            void host?.close();
            void joined.disconnect();
            return;
          }
          // Found (#3899): the party's warmup is over, and no next one comes.
          if (current.party.getSnapshot().isHost) {
            current.party.endWarmup();
          }
          // The host's end of the warmup may have closed this tab's already.
          if (current.warmedUp) {
            warmupFoundIn = joined;
          }
          if (match !== undefined && matchWarmup) {
            void dropWarmupView();
          }
          if (replay !== undefined) {
            void exitMatch();
          }
          current.parked = { hosted, entrant, name, look };
          lobby = undefined;
          publishRelayStatus();
          closeChat();
          hosted = host;
          seatLobby(name, joined, entrant, true);
          // Found (#2743): the tab says so, and an editor goes as its Back would.
          stopTeamFlash = flashTitle(document);
          if (editor !== undefined || teamEditor !== undefined) {
            showMenu();
          }
          // Its match is the queue's end: the party lobby waits again,
          // as each member finds it back from the match.
          joined.onMatchStarting(() => {
            if (current.party.getSnapshot().isHost) {
              current.party.leaveQueue();
            }
          });
        },
        onEnterFailed: reportLostChunk,
        onRefused: (notice) => {
          if (teamQueue !== current) {
            return;
          }
          if (current.party.getSnapshot().isHost) {
            current.party.leaveQueue();
          }
          endTeamQueue();
          lobbyNotice = notice;
          redrawRail();
        },
        onPartyGone: () => {
          // Its host is gone from the queue: the party lobby says the rest.
          if (teamQueue === current) {
            endTeamQueue();
          }
        },
        ...rankedEvents,
      },
      party,
      own === undefined ? undefined : (selfKey) => own.teamPlan(selfKey),
    );
    menuQuest?.event({
      kind: "queue-joined",
      mode: lobbyModeOfQueue(mode),
      size: teamSizeOf(mode),
    });
  };

  /** The party lobby back in sight (#1766), its match's lobby left; or the menu, if it closed. */
  const unpark = (current: NonNullable<typeof teamQueue>): void => {
    const { parked } = current;
    if (parked === undefined) {
      return;
    }
    current.parked = undefined;
    const matchRoom = lobby;
    const matchHost = hosted;
    lobby = undefined;
    publishRelayStatus();
    syncShares();
    hosted = undefined;
    closeChat();
    void (async () => {
      await matchHost?.close();
      await matchRoom?.disconnect();
    })();
    if (current.partyClosed !== undefined) {
      menuNotice = current.partyClosed;
      lobbyEntrant = undefined;
      profilePacer.reset();
      lobbyName = undefined;
      lobbyLook = undefined;
      endTeamQueue();
      syncParty(undefined);
      return;
    }
    lobby = current.party;
    publishRelayStatus();
    hosted = parked.hosted;
    lobbyEntrant = parked.entrant;
    profilePacer.reset();
    lobbyName = parked.name;
    lobbyLook = parked.look;
    mountLobbyChat(current.party);
    syncParty(current.party.getSnapshot());
  };

  /**
   * Out of the team queue (#1766): its place and board closed, the party
   * lobby back in sight, and, by its host, back to waiting.
   */
  const endTeamQueue = (): void => {
    const ending = teamQueue;
    if (ending === undefined) {
      return;
    }
    teamQueue = undefined;
    clearInterval(ending.timer);
    stopTeamFlash?.();
    stopTeamFlash = undefined;
    ending.place?.leave();
    ending.pressed?.board.close();
    unpark(ending);
    if (lobby === ending.party && ending.party.getSnapshot().isHost) {
      ending.party.leaveQueue();
    }
    paintQueue();
  };

  /** The rail and the title bar name `snapshot`'s party, or none (#1526). */
  const syncParty = (snapshot: LobbySnapshot | undefined): void => {
    const party =
      snapshot === undefined
        ? undefined
        : partyOf(
            snapshot,
            queuedMsOf(snapshot),
            lobby !== undefined && matchmadeLobbies.has(lobby),
          );
    setRailParty(party);
    topbarView.setParty(party);
    paintQueue();
    topbarView.setLobby(
      snapshot === undefined
        ? undefined
        : {
            code: snapshot.code,
            isHost: snapshot.isHost,
            open: snapshot.open,
            party: snapshot.players.filter((p) => !p.bot).length,
            joining: false,
          },
    );
  };

  /**
   * The lobby changed: the screen follows it. The lobby connection stays
   * open for the whole match, so every lobby state change still fires
   * this. Without the match guard, the lobby's own "phase -> in-match"
   * broadcast lands just after `enterMatch` showed the viewport and puts
   * the player straight back on the lobby screen, with the match running
   * unseen underneath. Found by the browser tests; nothing headless could
   * have caught it, because the bug lives entirely in how the two screens
   * are sequenced.
   */
  const lobbyChanged = (): void => {
    if (replay !== undefined && (inAnyQueue() || lobby?.getSnapshot().phase === "team-lobby")) {
      // The party plays on (#6133): its screen, not the replay's.
      void exitMatch();
      return;
    }
    if (match !== undefined || enteringMatch) {
      return;
    }
    if (lobby === undefined) {
      syncParty(undefined);
      redrawRail();
      return;
    }
    if (teamQueue?.parked !== undefined) {
      // A team's match's lobby counts down under the party's screen (#1766).
      setStatus("match found", "online");
      return;
    }
    const snapshot = lobby.getSnapshot();
    // Only a Hosted lobby picks the background's map and size (#3131);
    // joiners see the host's. Every other lobby leaves it fighting on.
    const hosted = hostedChoice(snapshot);
    if (hosted !== undefined) {
      menuBackground.setChoice(hosted);
    }
    choiceMade();
    if (queue !== undefined) {
      // A queued lobby has nothing to choose: it is the versus splash.
      setStatus("match found", "online");
      queue.screen?.show({ kind: "splash", snapshot });
      return;
    }
    syncParty(snapshot);
    if (snapshot.phase === "team-lobby") {
      // The vote over, whoever or whatever picked (#3785): the quest's sign-up is done.
      if (snapshot.teamLobby?.stage === "claim") {
        menuQuest?.event({ kind: "vote-ended" });
      }
      // An open editor keeps its edits; its way out comes back here.
      if (editor !== undefined || teamEditor !== undefined) {
        return;
      }
      if (!teamLobbyShown) {
        leaveScreen();
        setStatus("", "online");
        showViewport(false);
        music().menu("team-lobby");
      }
      followsLobby = true;
      teamLobbyShown = true;
      renderTeamLobby(lobby, snapshot);
      return;
    }
    teamPicks = undefined;
    if (teamLobbyShown) {
      // The Team Lobby is over without a match: back to the mode's screen.
      showMenu();
      return;
    }
    const party = `${snapshot.mode}:${String(snapshot.isHost)}`;
    if (!followsLobby) {
      return;
    }
    // A builder keeps its screen, and a team code pasted into it (#1790).
    if (redrawsOnLobbyChange(railEntry(), drawnEntry)) {
      drawRail(screenTurns.take());
    } else if (party !== drawnParty) {
      drawnParty = party;
      redrawModeRail(screenRoot, drawnEntry, switchTo);
    }
    findOnArrival();
  };

  /**
   * The character this player picked now, for its matches to play and
   * keep a record of (#1526): the lobby outlives a pick on the menu.
   */
  const refreshEntrant = async (): Promise<void> => {
    const current = lobby;
    if (current === undefined || queue !== undefined) {
      return;
    }
    const entrant = await readEntrant();
    if (lobby !== current || lobbyEntrant === undefined) {
      return;
    }
    lobbyEntrant = entrant;
    // A 1v1's Team Lobby proposes the one picked now (#2141).
    if (current.getSnapshot().phase === "team-lobby") {
      lobbyChanged();
    }
  };

  /** Propose the saved Team Build `teamId` in the Team Lobby, or withdraw with `undefined`. */
  const proposeTeam = (teamId: string | undefined): void => {
    if (teamPicks === undefined) {
      return;
    }
    const team = teamPicks.teams.find((saved) => saved.id === teamId);
    lobby?.propose(
      team === undefined
        ? null
        : {
            name: team.name,
            members: team.members.map((member) => toPlayerBuild(member.character)),
          },
    );
    teamPicks.proposed = team?.id;
    if (team !== undefined) {
      menuQuest?.event({
        kind: "team-picked",
        teamId: team.id,
        offered: proposableTeams(teamPicks.teams, team.size).map(({ id }) => id),
      });
    }
    lobbyChanged();
  };

  /**
   * Saved Team Builds changed while a Team Lobby is open (#4383): its
   * drawer lists them again, and a change to the proposed one in the
   * vote proposes it again, or withdraws it once it is gone or no
   * longer proposable.
   */
  const teamsChanged = async (changedId: string): Promise<void> => {
    const picks = teamPicks;
    if (picks === undefined) {
      return;
    }
    const [{ teams: saved }, { characters: roster }] = await Promise.all([
      teams.list(),
      characters.list(),
    ]);
    if (teamPicks !== picks) {
      return;
    }
    picks.teams = saved;
    picks.solo = soloEntries(rosterOrder(roster, loadStarterCharacterId()), saved);
    const snapshot = lobby?.getSnapshot();
    if (picks.proposed !== changedId || snapshot?.teamLobby?.stage !== "vote") {
      lobbyChanged();
      return;
    }
    proposeTeam(proposableTeams(saved, snapshot.teamSize).find(({ id }) => id === changedId)?.id);
  };

  /**
   * At 1v1 (#2141, #2387) there are no Team Builds: a player on a side
   * proposes the chooser's pick in the vote, the active character until a
   * click, and again once that changes. In the claim stage it takes its
   * one seat itself, and readies if a click picked. A size change away
   * from 1v1 withdrew it (#2104).
   */
  const proposeSolo = (
    joined: LobbyConnection,
    snapshot: LobbySnapshot,
    picks: TeamPicks,
  ): void => {
    const self = snapshot.players.find((p) => p.sessionId === snapshot.selfSessionId);
    const team = self?.team ?? null;
    const stage = snapshot.teamLobby?.stage;
    if (snapshot.teamSize !== 1 || team === null || team === 2 || stage === undefined) {
      picks.soloProposed = undefined;
      picks.soloClaimed = false;
      return;
    }
    if (stage === "claim") {
      picks.soloProposed = undefined;
      if (!picks.soloClaimed && (snapshot.teamLobby?.sides[team]?.chosen ?? null) !== null) {
        picks.soloClaimed = true;
        joined.claim(0);
      }
      return;
    }
    picks.soloClaimed = false;
    const picked = picks.solo.find((entry) => entry.key === picks.soloKey);
    const solo = picked?.legal === true ? toPlayerBuild(picked.character) : lobbyEntrant?.build;
    if (solo !== undefined && JSON.stringify(solo) !== JSON.stringify(picks.soloProposed)) {
      picks.soloProposed = solo;
      joined.propose({ name: solo.name, members: [solo] });
    }
  };

  /** Play the chooser's entry `key` at 1v1 (#2387): propose it, then ready. */
  const pickSolo = (key: string): void => {
    if (teamPicks === undefined || lobby === undefined) {
      return;
    }
    teamPicks.soloKey = key;
    proposeSolo(lobby, lobby.getSnapshot(), teamPicks);
    // A 1v1's click is its vote (#2872): its own proposal, and ready.
    lobby.vote(lobby.selfSessionId);
    lobbyChanged();
  };

  /**
   * The Team Lobby screen (#1460). As it begins, the saved Team Builds
   * are read once, for its propose control; entering proposes nothing
   * (#1515).
   */
  const renderTeamLobby = (joined: LobbyConnection, snapshot: LobbySnapshot): void => {
    if (teamPicks === undefined) {
      const active = lobbyEntrant?.characterId;
      const picks: TeamPicks = {
        teams: [],
        proposed: undefined,
        solo: [],
        soloKey: active === undefined ? undefined : soloCharacterKey(active),
        soloProposed: undefined,
        soloClaimed: false,
      };
      teamPicks = picks;
      menuQuest?.event({ kind: "screen-shown", screen: "team-lobby" });
      void Promise.all([teams.list(), characters.list()]).then(
        ([{ teams: saved }, { characters: roster }]) => {
          if (teamPicks !== picks || lobby !== joined) {
            return;
          }
          picks.teams = saved;
          picks.solo = soloEntries(rosterOrder(roster, loadStarterCharacterId()), saved);
          lobbyChanged();
        },
      );
    }
    // A team size change withdrew the proposal of another size (#2104).
    const proposed = teamPicks.teams.find((saved) => saved.id === teamPicks?.proposed);
    if (proposed !== undefined && proposed.members.length !== snapshot.teamSize) {
      teamPicks.proposed = undefined;
    }
    proposeSolo(joined, snapshot, teamPicks);
    // Mounted once, then updated in place (ADR-0030); drawn again only
    // after another screen took the root.
    const forQueue = snapshot.teamLobby?.forQueue === true;
    // A team mode's Team Selection sits beside the rail, as its mode's
    // screen does (#4894); the rail follows the lobby's size and locks.
    const railFor = forQueue
      ? `${snapshot.mode}:${String(snapshot.isHost)}:${String(snapshot.teamSize)}:${String(queuedMsOf(snapshot) !== null)}:${snapshot.teamLobby.stage}`
      : "";
    if (teamLobbyScreen?.shown() !== true) {
      teamLobbyScreen?.dispose();
      teamLobbyRail = railFor;
      const root = forQueue ? railContent(screenRoot, snapshot.mode, switchTo) : screenRoot;
      if (forQueue) {
        // The menu quest's size step points at the rail's (#3544).
        onTeamSizeChange((size) => {
          lobby?.selectTeamSize(size);
          menuQuest?.event({ kind: "team-size", size });
        });
      }
      teamLobbyScreen = mountTeamLobbyScreen(root, {
        onVote: (proposerId) => {
          lobby?.vote(proposerId);
        },
        onPropose: proposeTeam,
        // The seat stays (Q230): the editor's way out comes back to the lobby.
        onEdit: (teamId) => {
          void (async () => {
            const [team, { characters: roster }] = await Promise.all([
              teams.load(teamId),
              characters.list(),
            ]);
            if (team !== undefined && lobby === joined) {
              showTeamEditor(openedTeam(team, true), roster);
            }
          })();
        },
        onPickSolo: pickSolo,
        onClaim: (slot) => {
          lobby?.claim(slot);
        },
        onLeave: () => {
          void leaveLobby();
        },
      });
    } else if (railFor !== teamLobbyRail) {
      teamLobbyRail = railFor;
      redrawModeRail(screenRoot, snapshot.mode, switchTo);
    }
    teamLobbyScreen.update({
      snapshot,
      teams: teamPicks.teams,
      proposedTeamId: teamPicks.proposed,
      forcedTeamId: menuQuest?.forcedTeamId(),
      solo: { entries: teamPicks.solo, picked: teamPicks.soloKey },
      notice: lobbyNotice,
    });
  };

  /**
   * Leave the lobby; a host's leaving hands a waiting party to its next
   * member (#4753), else ends it for everyone. The menu opens a fresh one
   * of this tab's own (#1526).
   */
  const leaveLobby = async (notice?: string): Promise<void> => {
    await closeLobby();
    menuNotice = notice;
    showMenu();
  };

  /** The chat of `joined`, the lobby in sight. */
  const mountLobbyChat = (joined: LobbyConnection): void => {
    chat = mountChat({
      selfId: joined.selfSessionId,
      unmutable: new Set(),
      selfTeam: () =>
        joined.getSnapshot().players.find((p) => p.sessionId === joined.selfSessionId)?.team ??
        null,
      send: (channel, text) => {
        joined.sendChat(channel, text);
      },
      signetOf: (fromId) => {
        const key = joined.getSnapshot().players.find((p) => p.sessionId === fromId)?.playerPubkey;
        return key === null || key === undefined ? undefined : keySignet(key);
      },
    });
    app.append(chat.root);
  };

  /**
   * Show `joined`, coded or queued, and play its matches as `name` with
   * `entrant`'s build, every one of them (#1070).
   */
  /** Lobbies the queue found (#2745): nobody in them chose the others, so nothing is shared. */
  const matchmadeLobbies = new WeakSet<LobbyConnection>();
  /** The coded lobby shares come from and go to, `undefined` outside one. */
  let sharesLobby: LobbyConnection | undefined;

  /**
   * Shared tracks follow the lobby (#2745): every share and the one
   * playing go with a lobby left; a sender who left takes their row; this
   * player shares while another human is in their coded lobby.
   */
  const syncShares = (): void => {
    const current = lobby !== undefined && !matchmadeLobbies.has(lobby) ? lobby : undefined;
    if (current !== sharesLobby) {
      sharesLobby = current;
      sharedTracks.clear();
      music().playShared(null);
    }
    if (current === undefined) {
      sharedTracks.setSender(null);
      return;
    }
    const snapshot = current.getSnapshot();
    const others = new Set(
      snapshot.players
        .filter((player) => !player.bot && player.sessionId !== snapshot.selfSessionId)
        .map((player) => player.sessionId),
    );
    sharedTracks.keep(others);
    sharedTracks.setSender(
      others.size === 0
        ? null
        : (trackId, source) => {
            current.shareTrack(trackId, source);
          },
    );
  };

  /** A match starting stops a share playing: its host goes, a fresh one plays the match's music. */
  const stopShare = (): void => {
    sharedTracks.setPlaying(null);
    music().playShared(null);
  };

  const seatLobby = (
    name: string,
    joined: LobbyConnection,
    entrant: Entrant,
    matchmade: boolean,
  ): void => {
    lobby = joined;
    publishRelayStatus();
    lobbyEntrant = entrant;
    profilePacer.reset();
    lobbyName = name;
    lobbyLook = currentLook();
    lobbyNotice = undefined;
    if (matchmade) {
      matchmadeLobbies.add(joined);
    }
    syncShares();
    mountLobbyChat(joined);
    // A share from a member of the lobby on now, a coded one (#2745).
    joined.onSharedTrack((share) => {
      if (lobby !== joined || matchmade) {
        return;
      }
      const snapshot = joined.getSnapshot();
      const sender = snapshot.players.find(
        (player) => player.sessionId === share.from && !player.bot,
      );
      if (sender === undefined || share.from === snapshot.selfSessionId) {
        return;
      }
      sharedTracks.add({
        from: share.from,
        name: sender.name,
        signet: signetOf(sender),
        trackId: share.trackId,
        source: share.source,
      });
    });
    joined.onShareThrottled(() => {
      if (lobby === joined) {
        toast(t("music.shareThrottled"));
        sharedTracks.hostThrottled();
      }
    });
    // A lobby out of sight says nothing to the chat.
    joined.onChat((line) => {
      if (lobby === joined) {
        chat?.add(line);
      }
    });
    joined.onChatThrottled(() => {
      if (lobby === joined) {
        chat?.notice(t("app.chatThrottled"));
      }
    });
    // Whose relay it goes through, and how many it shares with, for Options (#2531, #2981).
    lobbyRelayStatus(joined)?.onChange(() => {
      if (lobby === joined) {
        publishRelayStatus();
      }
    });
    let joinedInMatch = false;
    let joinedPhase = joined.getSnapshot().phase;
    // A lobby this tab has left says nothing more to it; a party lobby
    // out of sight while its match is up still queues (#1766).
    joined.onChange(() => {
      const { phase } = joined.getSnapshot();
      // Into the queue or a match: the next arrival in `waiting` opens the
      // vote again (#4812). Only on the way in: a change while still
      // queued must not re-arm it under a winners' requeue (#3815).
      const arrived = phase !== joinedPhase;
      joinedPhase = phase;
      if (
        arrived &&
        (phase === "queued" || phase === "in-match") &&
        foundOnArrival?.lobby === joined
      ) {
        foundOnArrival = undefined;
      }
      const inMatch = phase === "in-match";
      if (joinedInMatch && !inMatch) {
        matchOverAt = { lobby: joined, at: Date.now() };
      }
      joinedInMatch = inMatch;
      if (lobby === joined) {
        syncShares();
        publishRelayStatus();
      }
      if (lobby === joined || teamQueue?.party === joined) {
        syncTeamQueue(joined);
      }
      if (lobby === joined) {
        lobbyChanged();
      }
    });
    joined.onParty((formed) => {
      const current = teamQueue;
      if (current?.party !== joined || current.pressed === undefined) {
        return;
      }
      const { board, key } = current.pressed;
      current.pressed = undefined;
      const { mode: lobbyMode, teamSize } = joined.getSnapshot();
      const mode = teamQueueModeOf(lobbyMode, teamSize);
      if (formed === null || mode === undefined) {
        // No party this time: its lobby goes back to waiting.
        board.close();
        return;
      }
      const { groupId, members, consents, claims } = formed;
      queueTeam(current, mode, { party: { members, key, groupId, consents, claims }, board });
    });
    joined.onStartRejected((reason, detail) => {
      if (lobby === joined) {
        lobbyNotice = startRejectionNotice(reason, detail);
        lobbyChanged();
      }
    });
    joined.onNotice((notice, detail, team) => {
      if (lobby === joined) {
        lobbyNotice = lobbyNoticeText(notice, detail, team);
        lobbyChanged();
      }
    });
    joined.onRefused((reason) => {
      if (lobby === joined) {
        lobbyNotice = lobbyRefusalNotice(reason);
        lobbyChanged();
      }
    });
    joined.onMatchStarting((start) => {
      // Only players on a team are sent this; a spectator stays here.
      if (lobby === joined) {
        void enterMatch(lobbyName ?? name, start, lobbyEntrant ?? entrant);
      } else {
        console.warn("[web] a match started in a lobby this page has left");
      }
    });
    const hostMove = watchHostMove(joined);
    joined.onClosed((reason) => {
      const team = teamQueue;
      if (team?.party === joined) {
        if (team.parked !== undefined) {
          team.partyClosed = lobbyClosedNotice(reason);
          return;
        }
        endTeamQueue();
      }
      if (lobby !== joined) {
        return;
      }
      // From the lobby or from its match: either way, it is over.
      lobby = undefined;
      publishRelayStatus();
      syncShares();
      hosted = undefined;
      lobbyEntrant = undefined;
      profilePacer.reset();
      closeChat();
      if (teamQueue?.parked !== undefined && match === undefined && !enteringMatch) {
        // A team's match's lobby fell through (#1766): the party lobby, still queued.
        unpark(teamQueue);
        showMenu();
        return;
      }
      const move = hostMove();
      if (move?.handover !== undefined) {
        // Its host left and handed this player the lobby (#4753): host it.
        takeOver(move, move.handover, name);
        return;
      }
      if (move !== undefined) {
        // Its host went on to another lobby (#1553): after it, quietly.
        followTo(move, name);
        return;
      }
      if (queue !== undefined && match === undefined && !enteringMatch) {
        // Before its match, a queued lobby closing puts the player back
        // in the queue, which says so on its screen.
        return;
      }
      syncParty(undefined);
      const notice = lobbyClosedNotice(reason);
      if (replay !== undefined) {
        // Said once the replay is left (#6133), which plays on without a lobby.
        menuNotice = notice;
        return;
      }
      if (match !== undefined) {
        void exitMatch(notice);
        return;
      }
      enteringMatch = false;
      menuNotice = notice;
      if (followsLobby) {
        showMenu();
      } else {
        // An editor keeps its edits: the fresh lobby opens under it.
        toast(notice);
        openOwnLobby();
      }
    });
    lobbyChanged();
  };

  /**
   * A finished queued match, after its result (#881): out of the match
   * and its lobby, onto the queue screen's ended view rather than the
   * menu. The queue's place already closed as the match started.
   */
  /**
   * Keep the ended match `leaving` in Match history (#3848), read before
   * it goes, so charts that came after the `ended` are in. A watcher's,
   * or one left before its end, has no record. Fire and forget.
   */
  const keepInHistory = (leaving: MatchView): void => {
    const record = leaving.record();
    const mode = historyModeOf(matchMode, matchWarmup);
    const of = played;
    if (record === undefined || mode === undefined || of === undefined) {
      return;
    }
    const id = crypto.randomUUID();
    const { replayHash } = of;
    matchHistory
      .add({
        id,
        endedAt: Date.now(),
        pubkey: playerKey.pubkey,
        mode,
        ...record,
        replayHash,
      })
      .then(async () => {
        of.recordId = id;
        // Kept while the record was being written (#6133).
        if (of.replayHash !== null && replayHash === null) {
          await matchHistory.linkReplay(id, of.replayHash);
        }
      })
      .catch((error: unknown) => {
        console.warn("[web] could not keep the match in its history", error);
      });
  };

  const endQueuedMatch = async (outcome: string, won: boolean): Promise<void> => {
    clearQueuedEnd();
    const leaving = match;
    if (leaving === undefined) {
      return;
    }
    match = undefined;
    hallWatch.resume();
    // Read before the view goes: the table moves with the player (#1057).
    const summary = leaving.summary();
    const chart = leaving.chart();
    keepInHistory(leaving);
    await leaving.dispose();
    enteringMatch = false;
    const leavingLobby = lobby;
    const ending = hosted;
    lobby = undefined;
    publishRelayStatus();
    syncShares();
    hosted = undefined;
    closeChat();
    const teamSize = queue === undefined ? 1 : teamSizeOf(queue.mode);
    const snapshot = leavingLobby?.getSnapshot();
    const selfTeam = snapshot?.players.find((p) => p.sessionId === snapshot.selfSessionId)?.team;
    // A whole winning side is still in the lobby: a member gone, and there is no party.
    const offered =
      won &&
      teamSize > 1 &&
      selfTeam !== undefined &&
      selfTeam !== null &&
      snapshot?.players.filter((p) => p.team === selfTeam).length === teamSize;
    if (ending !== undefined) {
      // The host holds its lobby for the winners' vote, whoever won (#882).
      void ending.done.then(async () => {
        await ending.lobby.disconnect();
        await ending.close();
      });
    } else if (!offered) {
      await leavingLobby?.disconnect();
    }
    if (queue === undefined) {
      return;
    }
    leaveScreen();
    setStatus("", "offline");
    showViewport(false);
    music().menu("main");
    endedOutcome = outcome;
    endedSummary = summary;
    endedChart = chart;
    idleScreen = true;
    if (offered && leavingLobby !== undefined) {
      offerStay(leavingLobby, ending);
    } else if (won) {
      startRequeueAlone();
    }
    showEnded();
  };

  /**
   * Where a way out of a match lands (#4417), `notice` said there. The lobby
   * goes back to waiting by itself once the match is over (#44), so another
   * can start straight away (brief §46): the party, on its host's mode
   * (#1526), or its Team Lobby; else the menu.
   */
  const landAfterMatch = (notice?: string): void => {
    if (lobby !== undefined) {
      lobbyNotice = notice ?? lobbyNotice;
    } else {
      menuNotice = notice ?? menuNotice;
    }
    showMenu();
  };

  /**
   * Back to where the player came from: the lobby if there is one, else
   * the menu, with `notice` on it. A no-op once the match is gone, so a
   * lost connection racing a leave click exits once.
   */
  const exitMatch = async (notice?: string): Promise<void> => {
    if (replay !== undefined) {
      // No seat, no lobby and no history of its own (#6133): back to the page it is watched from.
      const leaving = replay;
      await dropReplay(leaving);
      // Left twice, or for a match, which has the screen.
      if (replay === leaving) {
        replay = undefined;
        enteringMatch = false;
        shownEntry = "matches";
        showMenu();
      }
      return;
    }
    if (match === undefined) {
      return;
    }
    // Out of it: nothing to take back on a reload (#4329).
    forgetRejoin(lobby);
    if (matchWarmup) {
      // Its end, whoever ended it, is no news: the party is still queued (#3899).
      await dropWarmupView();
      // Landed as from any match (#4417), unless the found one has the screen.
      if (!inMatch()) {
        landAfterMatch();
      }
      return;
    }
    // Out before its countdown is over, or by it (#1997): no second exit.
    clearTeamEnd();
    if (queue !== undefined && queuedEnd !== undefined) {
      // Finished: leaving now, or the host going, only skips the wait.
      await endQueuedMatch(queuedEnd.outcome, queuedEnd.won);
      return;
    }
    const leaving = match;
    match = undefined;
    hallWatch.resume();
    keepInHistory(leaving);
    await leaving.dispose();
    leaveScreen();
    enteringMatch = false;
    // A team's match (#1766): back in the party's own lobby, the match's
    // end no news.
    const team = teamQueue?.parked === undefined ? undefined : teamQueue;
    const said = matchFinished ? undefined : notice;
    if (team !== undefined) {
      // Left before the end, a Heroes' Ascent run is over, unless it was
      // lost to its host leaving (#1996).
      if (!team.finished && team.ascentRound !== null) {
        const result = notice === undefined ? "forfeit" : "host-left";
        ascentRound = nextAscentRound(
          team.ascentRound,
          team.playedRound ?? team.ascentRound,
          result,
        );
        ascentWins = nextAscentWins(ascentWins, team.ascentRound, result);
        holdsHallSince = nextHallHold(
          holdsHallSince,
          team.playedRound ?? team.ascentRound,
          result,
          Date.now(),
        );
        ascentMorale = nextAscentMorale(ascentMorale, ascentMorale, result);
      }
      endTeamQueue();
      // Its host may have left the match first and queued the party
      // again (#1997), a change this tab saw while parked and let pass.
      if (lobby === team.party && requeuedSince(team.party.getSnapshot(), team.nonce)) {
        syncTeamQueue(team.party);
      }
    }
    if (queue !== undefined) {
      // Before the end, the player's own leave forfeits; a host or a
      // connection lost counts for nothing. Either way, the menu.
      queueStreak = nextStreak(queueStreak, notice === undefined ? "forfeit" : "host-left");
      await leaveLobby(notice);
      return;
    }
    landAfterMatch(said);
  };

  /**
   * A finished warmup stays over its result (#4749) and counts down to the
   * next, which the host starts as it did this one: its start drops this
   * view as it enters. Its button goes back to the party lobby, queued.
   */
  const startWarmupEnd = (): void => {
    clearWarmupEnd();
    warmupEnd = {
      endsAt: Date.now() + WARMUP_GAP_MS,
      timer: window.setInterval(tickWarmupEnd, 250),
    };
    tickWarmupEnd();
  };

  const tickWarmupEnd = (): void => {
    const current = warmupEnd;
    if (current === undefined) {
      return;
    }
    // Out of the queue meanwhile: no next warmup comes, so nothing to wait for.
    if (queueInput() === undefined) {
      void exitMatch();
      return;
    }
    const line = warmupEndLine(Math.max(0, Math.ceil((current.endsAt - Date.now()) / 1000)));
    match?.setEndLine({
      text: line.text,
      button: line.button,
      onPress: () => {
        void exitMatch();
      },
      stop: undefined,
      watch: undefined,
    });
  };

  /**
   * A finished team match counts down to `action` (#1997) over its
   * result: its winners' party queues again, its losers go back to the
   * menu, a coded lobby's players back to it. Its button goes now; a
   * winner's, without queueing. A team that did not `won` may stop it
   * and read the result, then go by the button (#3847).
   */
  const startTeamEnd = (
    action: TeamEndAction,
    party: LobbyConnection | undefined,
    ascentRound: number | null,
    won: boolean,
  ): void => {
    clearTeamEnd();
    teamEnd = {
      action,
      endsAt: Date.now() + TEAM_RESULT_SECONDS * 1000,
      party,
      ascentRound,
      won,
      timer: window.setInterval(tickTeamEnd, 250),
    };
    tickTeamEnd();
  };

  const tickTeamEnd = (): void => {
    const current = teamEnd;
    if (current === undefined) {
      return;
    }
    // The winning party's host left it: nothing to queue with, so the menu.
    if (current.action === "requeue" && teamQueue?.partyClosed !== undefined) {
      current.action = "menu";
    }
    const seconds = Math.ceil((current.endsAt - Date.now()) / 1000);
    if (seconds <= 0) {
      // Cleared first, so a Stop pressed in this last tick finds nothing (#3847).
      clearTeamEnd();
      void endTeamMatch(current);
      return;
    }
    const line = teamEndLine(
      current.action,
      seconds,
      current.ascentRound,
      current.party?.getSnapshot().teamKept ?? null,
      current.won,
    );
    const { action } = current;
    match?.setEndLine({
      text: line.text,
      button: line.button,
      onPress: () => {
        void exitMatch();
      },
      watch: watchPlayed(),
      stop:
        line.stop === undefined || action === "requeue"
          ? undefined
          : {
              button: line.stop,
              onPress: () => {
                stopTeamEnd(action);
              },
            },
    });
  };

  /** Stop this player's countdown (#3847): the line stays until its button, or Leave. */
  const stopTeamEnd = (action: "menu" | "lobby"): void => {
    const current = teamEnd;
    if (current === undefined) {
      return;
    }
    clearTeamEnd();
    const ended = match;
    const paint = (): void => {
      ended?.setEndLine({
        ...stoppedEndLine(action),
        onPress: () => {
          void endTeamMatch(current);
        },
        stop: undefined,
        watch: watchPlayed(),
      });
    };
    paint();
    // No tick repaints it any more, for a replay that is still to come (#6133).
    if (played !== undefined) {
      played.onReplay = () => {
        if (match === ended) {
          paint();
        }
      };
    }
  };

  /** Watch (#6133) on the end line of the match just played, once its replay is kept and if this version plays it. */
  const watchPlayed = (): EndLine["watch"] => {
    const hash = played?.watchable === true ? played.replayHash : null;
    if (hash === null) {
      return undefined;
    }
    return {
      button: t("replay.watch"),
      onPress: () => {
        const record = match?.record();
        if (record === undefined) {
          return;
        }
        void (async () => {
          shownEntry = "matches";
          await exitMatch();
          const { selfId, ended, chart } = record;
          await watchReplay({ hash, selfId, names: ended.summary, chart });
        })();
      },
    };
  };

  /** `ending`'s countdown is over (#1997): out of the match, and a winning host queues again. */
  const endTeamMatch = async (ending: NonNullable<typeof teamEnd>): Promise<void> => {
    const { party } = ending;
    // Its own `find-match` below, not the vote's on arrival (#4812).
    if (ending.action === "requeue" && party?.getSnapshot().isHost === true) {
      foundOnArrival = { lobby: party, mode: party.getSnapshot().mode };
    }
    await exitMatch();
    // As its host pressing Find a match: its members follow the lobby.
    if (
      ending.action === "requeue" &&
      party !== undefined &&
      lobby === party &&
      party.getSnapshot().isHost
    ) {
      party.findMatch(roundFor(party.getSnapshot().mode), true);
    }
  };

  /**
   * Watch the lobby's match from no team (#480), 10 s late, with nothing
   * to act with. Leaving, or its end, is back to the lobby; the match
   * goes on without the watcher either way.
   */
  const watchMatch = async (): Promise<void> => {
    const from = lobby;
    const watch = from?.watchMatch();
    if (from === undefined || watch === undefined || match !== undefined || enteringMatch) {
      return;
    }
    enteringMatch = true;
    matchFinished = false;
    matchMode = undefined;
    stopShare();
    lobbyNotice = undefined;
    showViewport(true);
    setStatus("watching…", "offline");
    try {
      match = await startMatchView(
        viewport,
        {
          onConnectionChange: (state) => {
            const notice = matchEndedNotice(state);
            if (notice !== undefined) {
              void exitMatch(notice);
            }
          },
          onLeave: () => {
            void exitMatch();
          },
          onFinished: () => {
            matchFinished = true;
          },
        },
        {
          kind: "observe",
          selfSessionId: from.selfSessionId,
          connect: () => observeMatchFor(from, watch),
        },
        ownOptions,
      );
      hallWatch.pause();
      setStatus("", "online");
    } catch (error) {
      console.error("[web] could not watch the match", error);
      reportLostChunk(error);
      enteringMatch = false;
      if (lobby !== undefined) {
        lobbyNotice = matchFailureNotice(error) ?? t("app.lostMatch");
      }
      showMenu();
    }
  };

  /**
   * Watch a kept replay (#6133, ADR-0071): a watcher's view of a match a
   * worker plays again. It writes nothing, and its party's next match,
   * queue or Team Lobby takes the screen from it.
   */
  const watchReplay = async (kept: KeptReplay): Promise<void> => {
    if (match !== undefined || enteringMatch) {
      return;
    }
    if (inAnyQueue()) {
      toast(t("replay.inQueue"));
      return;
    }
    enteringMatch = true;
    matchFinished = false;
    matchMode = undefined;
    matchWarmup = false;
    played = undefined;
    stopShare();
    menuNotice = undefined;
    showViewport(true);
    const failed = async (): Promise<void> => {
      if (replay !== current) {
        return;
      }
      await exitMatch();
      // After the menu is up: leaving a screen takes its toast along.
      if (!inMatch()) {
        toast(t("replay.error"));
      }
    };
    let connection: ReplayConnection | undefined;
    const view = startMatchView(
      viewport,
      {
        onConnectionChange: (state) => {
          if (state === "lost") {
            void failed();
          }
        },
        onLeave: () => {
          void exitMatch();
        },
        onFinished: () => {
          matchFinished = true;
        },
      },
      {
        kind: "replay",
        selfId: kept.selfId,
        connect: async () => {
          connection = await openReplay(kept);
          return connection;
        },
      },
      ownOptions,
    );
    const current: ReplayRunning = {
      view: view.catch((error: unknown) => {
        console.error("[web] could not play the replay", error);
        reportLostChunk(error);
        return undefined;
      }),
      dropping: undefined,
    };
    replay = current;
    const started = await current.view;
    const left = (): boolean => current.dropping !== undefined;
    if (left()) {
      return;
    }
    if (started === undefined) {
      await failed();
      return;
    }
    match = started;
    hallWatch.pause();
    connection?.onOver(() => {
      started.setEndLine({
        text: t(connection?.cutShort === true ? "replay.cutShort" : "replay.over"),
        button: t("replay.backToMatches"),
        onPress: () => {
          void exitMatch();
        },
        stop: undefined,
        // From the start, in a fresh view.
        watch: {
          button: t("replay.watchAgain"),
          onPress: () => {
            void exitMatch().then(() => watchReplay(kept));
          },
        },
      });
    });
  };

  const openReplay = async ({ hash, names, chart }: KeptReplay): Promise<ReplayConnection> => {
    const recorded = await replays.get(hash);
    if (recorded === undefined) {
      throw new Error("the replay is no longer kept");
    }
    await loadFileMap(recorded.map);
    const map = hostMap(recorded.map, recorded.teamCount);
    if (map === undefined) {
      throw new Error(`no arena named ${JSON.stringify(recorded.map)}`);
    }
    const matchRules = mapMatchRules(fileMap(recorded.map), map.mode);
    return connectReplay({ replay: recorded, map, matchRules, names, chart });
  };

  /** Takes `leaving`'s view down, once, however far it was; what comes next is the caller's. */
  const dropReplay = (leaving: ReplayRunning): Promise<void> => {
    leaving.dropping ??= leaving.view.then(async (view) => {
      match = undefined;
      hallWatch.resume();
      await view?.dispose();
    });
    return leaving.dropping;
  };

  /** Whether a match is entered, or being entered: read after an await. */
  const inMatch = (): boolean => match !== undefined || enteringMatch;

  /** Out of a warmup's match (#3899), quietly: nothing kept, the party lobby, still queued, under it. */
  const dropWarmupView = async (): Promise<void> => {
    const leaving = match;
    if (leaving === undefined) {
      return;
    }
    clearWarmupEnd();
    match = undefined;
    matchWarmup = false;
    hallWatch.resume();
    enteringMatch = false;
    await leaving.dispose();
    // The found match may have been entered meanwhile: its screen, and its
    // toast, are not the warmup's to leave.
    if (inMatch()) {
      return;
    }
    leaveScreen();
  };

  const enterMatch = async (
    name: string,
    start: MatchStarting,
    entrant: Entrant,
  ): Promise<void> => {
    const from = lobby;
    if (from === undefined) {
      return;
    }
    enteringMatch = true;
    // The party's match takes the screen from a replay (#6133).
    const watched = replay;
    if (watched !== undefined) {
      replay = undefined;
      await dropReplay(watched);
      if (lobby !== from) {
        enteringMatch = false;
        showMenu();
        return;
      }
    }
    const seat: PlayedMatch = {
      replayHash: null,
      watchable: false,
      recordId: undefined,
      onReplay: undefined,
    };
    played = seat;
    // The next warmup (#4749): the finished one's view, still over its
    // result, goes first. Entering all along, so nothing lands meanwhile.
    const finishedWarmup = matchWarmup ? match : undefined;
    if (finishedWarmup !== undefined) {
      clearWarmupEnd();
      match = undefined;
      await finishedWarmup.dispose();
      // Its match found meanwhile: that lobby has the screen, not this warmup.
      if (lobby !== from) {
        enteringMatch = false;
        showMenu();
        return;
      }
    }
    matchFinished = false;
    matchMode = from.getSnapshot().mode;
    matchWarmup = from.getSnapshot().warmup;
    if (matchWarmup && teamQueue !== undefined) {
      teamQueue.warmedUp = true;
    }
    const found = warmupFoundIn === from;
    warmupFoundIn = undefined;
    // A page back from a reload (#4110): this start is its match's, and the
    // host decides now whether the seat is still held.
    const rejoin = rejoining?.record.matchId === start.matchId ? rejoining.record : undefined;
    if (rejoining !== undefined) {
      window.clearTimeout(rejoining.deadline);
    }
    // The menu quest's closing line goes as its match is found (#3544).
    menuQuest?.stop();
    menuQuest = undefined;
    stopShare();
    menuNotice = undefined;
    lobbyNotice = undefined;
    clearQueuedEnd();
    showViewport(true);
    setStatus("entering match…", "offline");
    try {
      match = await startMatchView(
        viewport,
        {
          // Reconnecting is the HUD's to say (#181); the top bar is hidden
          // in a match (#454).
          onConnectionChange: (state) => {
            const notice = matchEndedNotice(state);
            if (notice !== undefined && rejoining !== undefined) {
              // Lost before the rejoined match was drawn (#4329): told as a rejoin.
              void failRejoin();
              return;
            }
            if (notice !== undefined && matchWarmup) {
              // A warmup ended early (#3899): the party, still queued, is fine.
              void exitMatch();
              return;
            }
            if (notice !== undefined) {
              // The host is gone: the arena is frozen for good, so there
              // is nothing to stay for.
              setStatus("disconnected", "error");
              void exitMatch(notice);
            }
          },
          onLeave: () => {
            void exitMatch();
          },
          onLeaveQueue: leaveAnyQueue,
          onFinished: (finished) => {
            matchFinished = true;
            if (matchWarmup) {
              // Its result stays up, and the next warmup comes on its own (#4749).
              startWarmupEnd();
              return;
            }
            const team = teamQueue?.parked === undefined ? undefined : teamQueue;
            if (team !== undefined) {
              team.finished = true;
            }
            const { winningTeam, endReason, selfTeam, aggression } = finished;
            // A draw is no win.
            const won = selfTeam !== undefined && winningTeam === selfTeam;
            if (finished.clearSeconds !== undefined) {
              // The Elite Zaishen Battle (#2692): the boost starts the run, or the wipe ends it.
              ascentMorale = won ? zaishenMoraleBoost(finished.clearSeconds) : 0;
              startTeamEnd(won ? "requeue" : "lobby", lobby, null, won);
              return;
            }
            if (queue === undefined) {
              // A team match, queued by its party or in a coded lobby (#1997).
              if (team !== undefined) {
                queueStreak = nextStreak(queueStreak, won ? "win" : "loss");
                if (team.ascentRound !== null) {
                  ascentRound = nextAscentRound(
                    team.ascentRound,
                    team.playedRound ?? team.ascentRound,
                    won ? "win" : "loss",
                  );
                  ascentWins = nextAscentWins(ascentWins, team.ascentRound, won ? "win" : "loss");
                  holdsHallSince = nextHallHold(
                    holdsHallSince,
                    team.playedRound ?? team.ascentRound,
                    won ? "win" : "loss",
                    Date.now(),
                  );
                  if (won) {
                    recordAscentWin(ascentWins);
                  }
                  ascentMorale = nextAscentMorale(
                    ascentMorale,
                    finished.selfMorale,
                    won ? "win" : "loss",
                  );
                }
              }
              startTeamEnd(
                teamEndAction(won, team !== undefined),
                team?.party,
                team?.playedRound ?? null,
                won,
              );
              return;
            }
            queueStreak = nextStreak(queueStreak, won ? "win" : "loss");
            const outcome = describeOutcome(winningTeam, endReason, selfTeam, aggression);
            queuedEnd = {
              outcome,
              won,
              timer: window.setTimeout(() => {
                void endQueuedMatch(outcome, won);
              }, QUEUED_RESULT_SECONDS * 1000),
            };
          },
        },
        {
          kind: "play",
          connect: async () => {
            // First, so nothing the match sends waits on the map (#5798).
            await loadFileMap(start.mapId);
            return connectMatchFor(
              from,
              start,
              name,
              entrant.guild,
              entrant.build,
              (recorded) => {
                void keepReplay(recorded, seat);
              },
              rejoin,
            );
          },
          ranked: rankedSigned,
          rejoining: rejoin !== undefined,
        },
        ownOptions,
      );
      hallWatch.pause();
      awaitRejoinDrawn(match, rejoin);
      // Said by the match about to begin, never by the next one.
      rankedSigned = false;
      // In the match, the status has nothing to say until it is lost.
      setStatus("", "online");
      paintWarmup();
      // Said once, on the match screen: the lobby's went with it.
      if (start.teamPlanRejected) {
        toast(t("session.teamPlanRejected"));
      }
      // The queue's found match, on its own screen: any earlier toast went with the warmup's.
      if (found) {
        toast(t("queue.warmupOver"));
      }
      // An illegal build of the player's own plays a starter build (#3822):
      // said once, here. A Team Lobby's or a queued party's seat is planned.
      const replaced = buildReplacedNotice(
        entrant.characterId === undefined
          ? undefined
          : // Unreadable, it was not worth failing the match over: nor is this.
            await characters.load(entrant.characterId).catch(() => undefined),
        from.getSnapshot().teamLobby !== null || teamQueue !== undefined,
      );
      if (replaced !== undefined) {
        toast(replaced);
      }
    } catch (error) {
      console.error("[web] could not enter match", error);
      reportLostChunk(error);
      enteringMatch = false;
      if (rejoining !== undefined) {
        await failRejoin();
        return;
      }
      const notice = matchFailureNotice(error) ?? t("app.lostMatch");
      // Back to the lobby. If it closed while this was joining, closing it
      // already took the player to the menu, and said why. A queued
      // lobby has no screen of its own to go back to.
      if (teamQueue?.parked !== undefined) {
        endTeamQueue();
      }
      if (queue !== undefined) {
        await leaveLobby(notice);
      } else if (lobby !== undefined) {
        lobbyNotice = notice;
        showMenu();
      }
    }
  };

  /**
   * A newer deployed build (#1268): the banner, and the reload once the
   * player is idle. Never for a build without an id.
   */
  const watchServedBuild = (): BuildWatch | undefined => {
    if (__VIBEWARS_BUILD__ === DEV_BUILD) {
      return undefined;
    }
    const reload = (): void => {
      watch.reloadNow();
    };
    const show = mountBuildBanner(document.body, {
      // Unsaved edits ask first, as their Close does.
      onReloadNow: () => {
        if (editor !== undefined) {
          editor.leave(reload);
        } else if (teamEditor !== undefined) {
          teamEditor.leave(reload);
        } else {
          reload();
        }
      },
      onNotNow: () => {
        watch.dismiss();
      },
    });
    const watch = createBuildWatch({
      current: __VIBEWARS_BUILD__,
      fetchLatest: () => fetchServedBuild(import.meta.env.BASE_URL),
      // Its own lobby, alone, is nobody's loss (#1526): a reload opens another.
      idle: () =>
        idleScreen &&
        (lobby === undefined || (hosted !== undefined && isAlone(railParty()))) &&
        match === undefined &&
        !enteringMatch &&
        stay === undefined &&
        document.querySelector('[aria-modal="true"]') === null &&
        !isTopbarPopoverOpen(),
      reloadedFor: {
        load: () => sessionStorage.getItem(RELOADED_FOR_KEY) ?? undefined,
        save: (id) => {
          sessionStorage.setItem(RELOADED_FOR_KEY, id);
        },
      },
      reload: () => {
        location.reload();
      },
      show,
    });
    const checkNow = (): void => {
      void watch.check();
    };
    const checkIfVisible = (): void => {
      if (document.visibilityState === "visible") {
        void watch.check();
      }
    };
    window.setInterval(checkIfVisible, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", checkIfVisible);
    // Any lazy import that failed, the lobby's look-ahead too: only a newer
    // build is news here. Whoever the player asked says the rest (#5848).
    window.addEventListener("vite:preloadError", checkNow);
    checkIfVisible();
    return watch;
  };
  const buildWatch = watchServedBuild();

  /**
   * Ask about a guild link (#3167), unless it is the guild the player
   * already wears, then `next`: a lobby or relay link opened with it
   * waits its turn. Joined over the menu, its characters wear the new cape.
   * The lobby this tab already opened is told, as Options tells it (#5113):
   * it opened under the guild the prompt replaced.
   * A framed page never asks, for the relay link's reason (#972).
   */
  const askGuild = (link: GuildFragment, next: () => void): void => {
    if (
      link.kind !== "guild" ||
      framed ||
      (playerGuildTag() === link.tag &&
        JSON.stringify(loadGuildCape()) === JSON.stringify(link.cape))
    ) {
      next();
      return;
    }
    openGuildLinkPrompt(app, link.tag, link.cape, () => {
      profilePacer.request();
      const menu = idleScreen && screenRoot.querySelector(".screen-rail") !== null;
      if (menu && menuCape !== JSON.stringify(playerGuild().guildCape)) {
        showMenu();
      }
      next();
    });
  };
  const enterMenu = (): void => {
    splash = undefined;
    showMenu();
    askGuild(guildLink, () => {
      if (lobbyLink.kind === "invite") {
        topbarView.invite(lobbyLink.code);
      }
      if (relayLink.kind === "config" && !framed) {
        openRelayPrompt(app, relayLink.relay, savedRelay);
      }
    });
  };
  /** The first-time offer's removal while it shows, and the tutorial while it runs (#3218). */
  let closeOffer: (() => void) | undefined;
  /** The tutorial being started or run, until it ends or a link drops it. */
  let tutorialRun: object | undefined;
  let tutorial: TutorialSession | undefined;
  /** A lobby, relay or guild link came with this tab or in it: it is what the player is here for. */
  let linked =
    rejoinTaken !== undefined ||
    lobbyLink.kind === "invite" ||
    relayLink.kind === "config" ||
    guildLink.kind === "guild";
  /** The menu quest from the start of `from` (#3540), on the menu shown. */
  const startMenuQuestAt = (from: MenuQuestStepId): void => {
    menuQuest?.stop();
    const quest = startMenuQuest({
      from,
      touch: isTouchOnly((query) => matchMedia(query).matches),
      coach: (callbacks) => mountCoachOverlay(document.body, callbacks),
      onEnd: () => {
        if (menuQuest === quest) {
          menuQuest = undefined;
        }
      },
    });
    menuQuest = quest;
    quest.event({ kind: "screen-shown", screen: railEntry() });
    // A sidebar already at 2v2 passes the size beat at once (#3794).
    quest.event({ kind: "team-build-size", size: loadTeamBuildSize() });
  };
  /**
   * The menu, and the menu quest at the start of the step it got to if a
   * launch finds it under way (#3540), unless a link came.
   */
  const enterMenuOrQuest = (): void => {
    enterMenu();
    const step = menuQuestStepOf(loadTutorialRecord());
    if (step !== undefined && !linked) {
      startMenuQuestAt(step);
    }
  };
  const startTutorial = async (mapId: string, teamSize: number): Promise<void> => {
    const run = {};
    tutorialRun = run;
    // The match view's, so the menu background stops: one fight at a time.
    showViewport(true);
    // The tutorial has a chat of its own (#4486): a lobby's waits off the
    // page until the menu takes it back.
    chat?.root.remove();
    try {
      await loadFileMap(mapId);
      const session = await startTutorialSession(viewport, {
        mapId,
        teamSize,
        tutorProfession: drawTutorProfession(Math.random),
        owner: ownOptions,
        firstStation: tutorialFirstStation(),
        onEnd: (end) => {
          tutorialRun = undefined;
          tutorial = undefined;
          enterMenu();
          // Out of the front, the menu quest (#3540), which saves `done` at its end.
          if (end === "done") {
            startMenuQuestAt(MENU_QUEST_STEPS[0].id);
          } else {
            saveTutorialRecord(end);
          }
        },
      });
      if (tutorialRun === run) {
        tutorial = session;
      } else {
        // A link came while it started, and already took the player to the menu.
        await session.stop();
      }
    } catch (error) {
      console.warn("[web] no tutorial", error);
      reportLostChunk(error);
      // Unless a link has taken the player to the menu already.
      if (tutorialRun === run) {
        tutorialRun = undefined;
        enterMenu();
      }
    }
  };
  /**
   * A link came: the offer or the tutorial goes, nothing recorded, so it
   * is offered again; the menu quest goes too, and keeps its step (#3540).
   */
  const dropTutorial = (): void => {
    menuQuest?.stop();
    menuQuest = undefined;
    if (closeOffer === undefined && tutorialRun === undefined) {
      return;
    }
    closeOffer?.();
    closeOffer = undefined;
    tutorialRun = undefined;
    void tutorial?.stop();
    tutorial = undefined;
    enterMenu();
  };
  /**
   * After the splash, a first-timer is offered the tutorial (#3218) over
   * its fight, on touch too (#3782); nobody without a fight to stand in,
   * or once a link has come. One into the menu quest resumes it (#3540).
   */
  const afterSplash = (): void => {
    const { map: mapId, teamSize } = requireElement("#menu-background").dataset;
    if (
      linked ||
      loadTutorialRecord() !== undefined ||
      mapId === undefined ||
      teamSize === undefined
    ) {
      enterMenuOrQuest();
      return;
    }
    closeOffer = showTutorialOffer(document.body, {
      onLearn: () => {
        closeOffer = undefined;
        void startTutorial(mapId, Number(teamSize));
      },
      onSkip: () => {
        closeOffer = undefined;
        saveTutorialRecord("skipped");
        enterMenu();
      },
      onNotNow: () => {
        closeOffer = undefined;
        enterMenu();
      },
    });
  };
  /** The menu fight's map and size, which the tutorial plays on; none without one. */
  const menuFight = (): { readonly mapId: string; readonly teamSize: number } | undefined => {
    const { map: mapId, teamSize } = requireElement("#menu-background").dataset;
    return mapId === undefined || teamSize === undefined
      ? undefined
      : { mapId, teamSize: Number(teamSize) };
  };
  /** Help's Restart tutorial (#4333): see `canRestartTutorial`. */
  const restartTutorialAllowed = (): boolean => {
    const railShown = screenRoot.querySelector(".screen-rail") !== null;
    return canRestartTutorial({
      screen: !railShown
        ? undefined
        : idleScreen
          ? "menu"
          : teamLobbyShown
            ? "team-lobby"
            : undefined,
      teamLobby: lobby?.getSnapshot().teamLobby ?? undefined,
      linked,
      lobby:
        lobby === undefined
          ? "none"
          : hosted !== undefined && isAlone(railParty())
            ? "own-alone"
            : "shared",
      busy:
        match !== undefined ||
        enteringMatch ||
        stay !== undefined ||
        inAnyQueue() ||
        rejoining !== undefined ||
        tutorialRun !== undefined ||
        menuQuest !== undefined ||
        closeOffer !== undefined,
      fight: menuFight() !== undefined,
    });
  };
  /**
   * From its first station, as the offer's Learn starts it. The saved
   * record stays as it is until this run's end writes it.
   */
  const restartTutorial = (): void => {
    const fight = menuFight();
    if (fight === undefined || !restartTutorialAllowed()) {
      return;
    }
    void startTutorial(fight.mapId, fight.teamSize);
  };
  let splash: Splash | undefined;
  const seededMenuStep = tutorialMenuStep();
  if (summaryFixtureAsked()) {
    // An e2e build's fixed end of a match (#3563), over no arena.
    const fixture = new URLSearchParams(window.location.search).get("summary-fixture");
    if (fixture === "queue") {
      // The queue screen after it (#3565), its scores beside its charts.
      void import("./ui/summary-fixture.js").then(({ mountQueueFixture }) => {
        mountQueueFixture(screenRoot);
      });
    } else {
      showViewport(true);
      void import("./ui/summary-fixture.js").then(({ mountSummaryFixture }) => {
        // Your side won with `=win` (#3916); anything else is the DEFEAT.
        mountSummaryFixture(viewport, fixture === "win" ? "win" : "loss");
      });
    }
  } else if (tutorialFirstStation() > 0) {
    // An e2e build's seeded start (#3383) goes straight to its station,
    // on the pinned menu map: no splash, no offer, no menu fight.
    const { mapId, teamSize } = pinnedChoice(window.location.search);
    void startTutorial(mapId, teamSize);
  } else if (seededMenuStep !== undefined) {
    // An e2e build's seeded menu quest (#3540): the menu, no splash, no offer.
    enterMenu();
    startMenuQuestAt(seededMenuStep);
  } else if (rejoinRecord !== undefined) {
    // Back into the match this tab played before its reload (#4110).
    void rejoinMatch(rejoinRecord);
  } else if (rejoinTaken === "failed") {
    // Back after the host's hold ended, or with a record that does not
    // read (#4110, #4329): the menu, told once.
    menuNotice = t("app.rejoinFailed");
    enterMenu();
  } else if (
    shouldShowSplash({
      forced: new URLSearchParams(window.location.search).has("splash"),
      seen: splashSeen(),
      joining: linked,
      framed,
      disabled: import.meta.env.VITE_VIBEWARS_SPLASH === "off",
    })
  ) {
    // The own lobby opens under the splash, so its fight is the menu's
    // and nothing restarts when the menu appears (#3119). Where the lobby
    // is slow, the splash fights on the first choice and follows it after.
    openOwnLobby();
    splash = showSplash(document.body, {
      showFight: async () => {
        await Promise.race([
          firstChoice,
          new Promise<void>((resolve) => setTimeout(resolve, SPLASH_CHOICE_WAIT_MS)),
        ]);
        return menuBackground.resume("away");
      },
      playTheme: (startAtEpochMs, onHeard) => music().splash(startAtEpochMs, onHeard),
      onDone: afterSplash,
    });
  } else {
    enterMenuOrQuest();
  }
  // A lobby or relay link opened in this tab, once any guild link with it is answered (#3167).
  const askLobbyAndRelay = (invited: LobbyFragment, pasted: TurnFragment): void => {
    if (invited.kind === "malformed") {
      toast(t("session.notAKey"));
    } else if (invited.kind === "invite" && !topbarView.invite(invited.code)) {
      toast(t("app.inviteInLobby"));
    }
    if (pasted.kind === "malformed") {
      toast(t("app.malformedRelayLink"));
    } else if (pasted.kind === "config" && framed) {
      toast(t("app.framedRelayLink"));
    } else if (pasted.kind === "config") {
      openRelayPrompt(app, pasted.relay, loadRelay());
    }
  };
  // An invite link pasted into this open tab only changes the fragment:
  // nothing reloads, so it is taken out and asked about here.
  const takeFragmentLinks = (): void => {
    const guild = takeGuildLink();
    const invited = takeLobbyLink();
    const pasted = takeRelayLink();
    // Its prompt goes on the menu, so the splash ends first.
    if (invited.kind === "invite" || pasted.kind === "config" || guild.kind === "guild") {
      linked = true;
      splash?.end();
      dropTutorial();
    }
    if (guild.kind === "invalid") {
      toast(t("guildLink.broken"));
    } else if (guild.kind === "guild" && framed) {
      toast(t("guildLink.framed"));
    }
    askGuild(guild, () => {
      askLobbyAndRelay(invited, pasted);
    });
  };
  window.addEventListener("hashchange", takeFragmentLinks);
  // One pasted while the page was still starting, before there was a listener.
  takeFragmentLinks();
}

main().catch((error: unknown) => {
  setStatus("failed to start", "error");
  console.error("[web] boot failed", error);
});
