import { PROFESSIONS, STARTER_TEAMS, type StarterTeam } from "@vibewars/game-core";
import type {
  WireProposalBuild,
  WireTeamChoice,
  WireTeamProposal,
  WireTeamSide,
} from "@vibewars/game-protocol";
import type { LobbyPlayerSnapshot, LobbySnapshot } from "@vibewars/game-session";

import { ownBody } from "../cosmetics/view.js";
import { locale, t } from "../i18n/index.js";
import { validateBuild } from "../storage/build-validation.js";
import type { StoredCharacter, StoredTeam, TeamCharacter } from "../storage/schema.js";
import {
  characterFigureCard,
  lookOfCharacter,
  lookOfWire,
  teamFigureCard,
  type TeamFigureCardOptions,
  type TeamFigureMember,
} from "./character-card.js";
import { professionLabel } from "./character-preview.js";
import { button, h, playCard, screenBar, syncList, wordmark } from "./kit.js";
import { SIGNET_ROW_PX, signetElement, signetOf } from "./player-label.js";
import type { RailEntry } from "./rail.js";
import { memberCount, validateTeam } from "./team-builder.js";

/**
 * The Team Lobby screen (#1460, #1449 variant B, the card table): while
 * the lobby's phase is `"team-lobby"`, a side votes on proposed Team
 * Builds, cards with the voters' initials on them, then takes the chosen
 * one's characters as seats. It shows the player's own side only; the
 * host (#1458) decides everything, this only draws it and asks.
 */

export interface TeamLobbyCallbacks {
  /** Vote for `proposerId`'s proposal, or `null`, a random preset team (#4447). */
  readonly onVote: (proposerId: string | null) => void;
  /** Propose the saved Team Build `teamId`, or withdraw with `undefined`. */
  readonly onPropose: (teamId: string | undefined) => void;
  /** Open the saved Team Build `teamId` in Team Builder, keeping the seat (#4383). */
  readonly onEdit: (teamId: string) => void;
  /** Take seat `slot` of the chosen build. */
  readonly onClaim: (slot: number) => void;
  /** At 1v1 (#2387), play the character of the chooser's entry `key`. */
  readonly onPickSolo: (key: string) => void;
  /** A Hosted Game's Back: out of the lobby. A team mode's way out is the rail (#4894). */
  readonly onLeave: () => void;
}

/** One character a 1v1 can play (#2387): a saved one, or a Team Build's member. */
export interface SoloEntry {
  /** `character:<id>`, or `team:<teamId>:<seat>`. */
  readonly key: string;
  readonly character: TeamCharacter | StoredCharacter;
  /** The Team Build's name, for a member of one. */
  readonly team: string | undefined;
  readonly legal: boolean;
}

/** A 1v1's chooser: its entries, and the one picked, the active character until a click. */
export interface SoloChoice {
  readonly entries: readonly SoloEntry[];
  readonly picked: string | undefined;
}

/**
 * What a rail click on `entry` does from a team mode's Team Selection
 * (#4894), whose rail is its only way out: `undefined` when the lobby is
 * not one, so the click switches as anywhere else; "stay" on its own
 * mode's entry; "leave-queue" for a host whose party claims or searches,
 * which leaves the search and then the lobby (#4751); else "leave".
 */
export function teamSelectionExit(
  snapshot: LobbySnapshot | undefined,
  entry: RailEntry,
): "stay" | "leave" | "leave-queue" | undefined {
  if (snapshot?.phase !== "team-lobby" || snapshot.teamLobby?.forQueue !== true) {
    return undefined;
  }
  if (entry === snapshot.mode) {
    return "stay";
  }
  return snapshot.isHost && snapshot.teamLobby.stage !== "vote" ? "leave-queue" : "leave";
}

/** The key of the saved character `id` in a 1v1's chooser. */
export function soloCharacterKey(id: string): string {
  return `character:${id}`;
}

/**
 * Everything a 1v1 can play (#2387): the saved characters in the order
 * given, then every Team Build's members, teams by name, each in seat
 * order. A member is its own copy, so one also saved alone is listed twice.
 */
export function soloEntries(
  characters: readonly StoredCharacter[],
  teams: readonly StoredTeam[],
): SoloEntry[] {
  const entry = (
    key: string,
    character: TeamCharacter | StoredCharacter,
    team: string | undefined,
  ): SoloEntry => ({ key, character, team, legal: validateBuild(character).length === 0 });
  return [
    ...characters.map((character) => entry(soloCharacterKey(character.id), character, undefined)),
    ...[...teams]
      .sort((a, b) => a.name.localeCompare(b.name, locale()))
      .flatMap((team) =>
        team.members.map((member, seat) =>
          entry(`team:${team.id}:${String(seat)}`, member.character, team.name),
        ),
      ),
  ];
}
/** The builds drawer's search found nothing (#2116). */
export function noTeamBuildNamed(query: string): string {
  return t("teamLobby.noTeamBuildNamed", { query });
}
/** What the builds drawer lists (#2116): the side's size, and how many it leaves out. */
export function drawerShowing(size: number, hidden: number): string {
  return hidden === 0
    ? t("teamLobby.drawerShowing", { size })
    : t("teamLobby.drawerShowingHidden", { size, count: hidden });
}

/** A voter's token: the first letter of the name, "?" for none. */
export function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

/** Whether `team` is playable: no problems (#2110). */
function isPlayable(team: StoredTeam): boolean {
  return validateTeam(team).length === 0;
}

/**
 * `teams` a side of `size` can propose: Team Builds of that size
 * (#2104, #2109), complete, and with no problems (#2110): a team with
 * problems or an empty slot saves, but is not playable. The rest are
 * left out, never shown greyed.
 */
export function proposableTeams(teams: readonly StoredTeam[], size: number): readonly StoredTeam[] {
  return teams.filter((team) => team.size === size && isPlayable(team));
}

/**
 * The Team Build the vote lets the player propose alone (#4632):
 * `forcedTeamId`, if it is one the side of `size` can propose. One it
 * cannot forces nothing, so the vote never locks every way out.
 */
export function forcedOffered(
  teams: readonly StoredTeam[],
  size: number,
  forcedTeamId: string | undefined,
): string | undefined {
  return proposableTeams(teams, size).some(({ id }) => id === forcedTeamId)
    ? forcedTeamId
    : undefined;
}

/** The builds drawer's rows (#2116): `teams` a side of `size` can propose, named like `query`. */
export interface DrawerRows {
  readonly rows: readonly StoredTeam[];
  /** Your playable Team Builds of other sizes, which no search shows. */
  readonly hiddenOtherSizes: number;
}

/**
 * The builds drawer's rows (#2116): the proposable `teams` of `size`
 * whose names hold `query`, any case. A Team Build with problems or an
 * empty slot is neither a row nor counted as hidden: it is not playable
 * (#2110, #2109).
 */
export function drawerRows(teams: readonly StoredTeam[], size: number, query: string): DrawerRows {
  const needle = query.trim().toLowerCase();
  return {
    rows: proposableTeams(teams, size).filter((team) => team.name.toLowerCase().includes(needle)),
    hiddenOtherSizes: teams.filter((team) => team.size !== size && isPlayable(team)).length,
  };
}

/** Who a card or a seat names, with their signet (#2820) when they have one. */
interface Person {
  readonly name: string;
  readonly signet: number | undefined;
}

/** The member at `sessionId`; the id itself, unsigned, for someone already gone. */
function personOf(players: readonly LobbyPlayerSnapshot[], sessionId: string): Person {
  const player = players.find((candidate) => candidate.sessionId === sessionId);
  return { name: player?.name ?? sessionId, signet: signetOf(player) };
}

/**
 * A proposal's members as the team card shows them (#1864): each
 * holding what the host sent it (#1811), labelled by its professions,
 * never its name (#1863).
 */
function cardMembers(
  members: readonly { readonly primary: string; readonly secondary: string | null }[],
  builds: readonly WireProposalBuild[] | undefined,
  preset?: StarterTeam,
): TeamFigureMember[] {
  return members.map((member, slot) => {
    const look = lookOfWire(member, builds?.[slot]);
    return {
      look,
      label:
        preset?.members[slot]?.name ??
        (look === undefined ? member.primary : professionLabel(look.primary, look.secondary)),
    };
  });
}

/** A name, with the captain's crown token after it when it is theirs. */
function personName(className: string, person: Person, captain: boolean): HTMLElement {
  const { name, signet } = person;
  const label = h("span", className);
  if (signet !== undefined) {
    label.appendChild(signetElement(signet, SIGNET_ROW_PX));
  }
  const text = h("span", "team-lobby-name-text", name);
  text.title = name;
  // A player typed it: it reads, and is cut at its end, in its own direction (#2655).
  text.dir = "auto";
  label.appendChild(text);
  if (captain) {
    const crown = h("span", "team-lobby-captain", t("teamLobby.captainMark"));
    crown.title = t("teamLobby.captain");
    crown.setAttribute("aria-label", t("teamLobby.captainLabel"));
    label.appendChild(crown);
  }
  return label;
}

/**
 * One proposal's card: its Team Build's name (#4941), its proposer under
 * it, its members, voter tokens and count. Until the host sends the
 * name, with the builds, the proposer is the title.
 */
export function proposalCard(
  proposal: WireTeamProposal,
  side: WireTeamSide,
  snapshot: LobbySnapshot,
  onVote: (proposerId: string) => void,
): HTMLElement {
  const proposer = personOf(snapshot.players, proposal.proposerId);
  const byProposer = personName(
    "team-lobby-card-name",
    proposer,
    proposal.proposerId === side.captainId,
  );
  const name = snapshot.proposalNames.get(proposal.proposerId);
  return voteCard(
    {
      ...(name === undefined ? { title: byProposer } : { title: name, byline: byProposer }),
      members: cardMembers(proposal.members, snapshot.proposalBuilds.get(proposal.proposerId)),
      label: t("teamLobby.proposerBuild", { name: proposer.name }),
    },
    proposal.voterIds,
    snapshot,
    () => {
      onVote(proposal.proposerId);
    },
  );
}

/**
 * The random preset team's card (#4447), last in every vote, so a side
 * always has one to vote for. Its title is the Random tag Team Builder's
 * random team wears (#4633); its press still says what it is.
 */
export function presetCard(
  side: WireTeamSide,
  snapshot: LobbySnapshot,
  onVote: (proposerId: null) => void,
  locked = false,
): HTMLElement {
  const card = voteCard(
    {
      title: h("span", "roster-random-tag", t("teamPlay.random")),
      members: [],
      label: t("teamLobby.presetVote"),
      disabled: locked,
    },
    side.presetVoterIds,
    snapshot,
    () => {
      onVote(null);
    },
  );
  lockedHint(card, locked);
  // The menu quest's arena step lets it through too: with no clock, a
  // player with no Team Build of their own would otherwise be stuck.
  card.setAttribute("data-tutorial", "team-builds");
  return card;
}

/** Says why `node` is `locked` (#4632): another Team Build is the one to propose. */
function lockedHint(node: HTMLElement, locked: boolean): void {
  if (locked) {
    node.setAttribute("aria-disabled", "true");
    node.title = t("teamLobby.proposeForced");
  }
}

/** The token of the player at `sessionId`: their signet and initial, yours marked. */
function token(sessionId: string, snapshot: LobbySnapshot): HTMLElement {
  const person = personOf(snapshot.players, sessionId);
  const node = h("span", "team-lobby-token", initial(person.name));
  if (person.signet !== undefined) {
    node.prepend(signetElement(person.signet, SIGNET_ROW_PX));
  }
  node.title = person.name;
  node.classList.toggle("is-self", sessionId === snapshot.selfSessionId);
  return node;
}

/**
 * Who the stage still waits for (#4939), as a card after the vote's or
 * the seats': "Not Voted" or "Not Chosen" in the Random tag's look, then
 * a row each, token and name. Nothing to press.
 */
export function waitingCard(
  stage: "vote" | "claim",
  waiting: readonly LobbyPlayerSnapshot[],
  snapshot: LobbySnapshot,
): HTMLElement {
  const title = t(stage === "vote" ? "teamLobby.notVoted" : "teamLobby.notChosen");
  const rows = h("span", "team-lobby-waiting");
  for (const player of waiting) {
    const name = h("span", "team-lobby-waiting-name", player.name);
    name.title = player.name;
    // A player typed it: it reads, and is cut at its end, in its own direction (#2655).
    name.dir = "auto";
    const row = h("span", "team-lobby-waiting-row");
    row.append(token(player.sessionId, snapshot), name);
    rows.appendChild(row);
  }
  const card = playCard({ name: h("span", "roster-random-tag", title), content: [rows] });
  card.classList.add("team-lobby-waiting-card");
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", title);
  return card;
}

/** A card of the vote: what is voted for, its voters' tokens and count, pressed to vote. */
function voteCard(
  shown: Pick<TeamFigureCardOptions, "title" | "byline" | "members" | "label" | "disabled">,
  voterIds: readonly string[],
  snapshot: LobbySnapshot,
  vote: () => void,
): HTMLElement {
  const mine = voterIds.includes(snapshot.selfSessionId);
  const votes = h("span", "team-lobby-votes");
  const tokens = h("span", "team-lobby-tokens");
  for (const voterId of voterIds) {
    tokens.appendChild(token(voterId, snapshot));
  }
  votes.append(tokens, h("span", "team-lobby-count", String(voterIds.length)));
  const card = teamFigureCard({
    ...shown,
    footer: mine ? [votes, h("span", "team-lobby-your-vote", t("teamLobby.yourVote"))] : [votes],
    // A vote can move to another card, never be taken back (#2872).
    onOpen: () => {
      if (!mine) {
        vote();
      }
    },
    pressed: mine,
  });
  card.classList.toggle("is-voted", mine);
  return card;
}

/**
 * The preset team `choice` plays (#2148): the starter team its name and
 * size name, which the client holds as the host does. A proposal's, or
 * a size-1 side's nameless preset, is none.
 */
function presetOf(choice: WireTeamChoice): StarterTeam | undefined {
  return choice.proposerId === null
    ? STARTER_TEAMS.find(
        (team) => team.name === choice.presetName && team.members.length === choice.members.length,
      )
    : undefined;
}

/** What `choice`'s members hold, as the host sends a proposal's (#1811). */
function choiceBuilds(
  choice: WireTeamChoice,
  snapshot: LobbySnapshot,
): readonly WireProposalBuild[] | undefined {
  if (choice.proposerId !== null) {
    return snapshot.proposalBuilds.get(choice.proposerId);
  }
  return presetOf(choice)?.members.map(({ build }) => {
    const [set] = build.equipment.weaponSets;
    return {
      skills: [...build.skillBar],
      mainHand: set.mainHand.weaponId,
      offHand: set.offHand?.offhandId ?? null,
    };
  });
}

/**
 * Seat `slot` of the chosen build: its character as the character card
 * draws it (#1863), holding its weapons over its skills, and who sits in
 * it. Not its name: a seat is picked for what the character plays.
 */
export function seat(
  slot: number,
  choice: WireTeamChoice,
  side: WireTeamSide,
  snapshot: LobbySnapshot,
  onClaim: (slot: number) => void,
): HTMLElement {
  const character = choice.members[slot];
  const holder = side.claims[slot] ?? null;
  const mine = holder === snapshot.selfSessionId;
  // Your own seat stays yours (#2872); someone else's cannot be taken.
  const node = button("", "team-lobby-seat", () => {
    if (!mine) {
      onClaim(slot);
    }
  });
  node.disabled = holder !== null && !mine;
  // A Heroes' Ascent run keeps its seats (#2539): only a vacant one, by a member who holds none.
  const lock = snapshot.ascentLock;
  if (
    lock !== null &&
    (lock.slots.some((locked) => locked.claimedBy === snapshot.selfSessionId) ||
      (lock.slots[slot]?.claimedBy ?? null) !== null)
  ) {
    node.disabled = true;
  }
  node.classList.toggle("is-mine", mine);
  node.classList.toggle("is-taken", holder !== null && !mine);
  const holderPerson = holder === null ? undefined : personOf(snapshot.players, holder);
  const holderName = holderPerson?.name;
  const look =
    character === undefined
      ? undefined
      : lookOfWire(character, choiceBuilds(choice, snapshot)?.[slot]);
  // A preset's seat is its member's name (#2148): "AB Balanced 3 (Mo/Me)".
  const professions =
    character === undefined
      ? undefined
      : (presetOf(choice)?.members[slot]?.name ??
        (look === undefined ? character.primary : professionLabel(look.primary, look.secondary)));
  const free =
    lock !== null && professions !== undefined
      ? t("teamLobby.openSeat", { professions })
      : t("teamLobby.sitHere");
  if (professions !== undefined) {
    if (look === undefined) {
      node.append(
        h("span", "character-dot is-house", "?"),
        h("span", "play-card-line", professions),
      );
    } else {
      node.appendChild(characterFigureCard(look, { size: "card" }));
    }
    const label = t("teamLobby.seatLabel", { professions, holder: holderName ?? free });
    node.title = label;
    node.setAttribute("aria-label", label);
  }
  node.appendChild(
    holderPerson === undefined
      ? h("span", "team-lobby-seat-free", free)
      : personName("team-lobby-seat-holder", holderPerson, holder === side.captainId),
  );
  return node;
}

/** What the Team Lobby shows: the host's snapshot and the player's own picks. */
export interface TeamLobbyView {
  readonly snapshot: LobbySnapshot;
  /** The saved Team Builds, for the drawer. */
  readonly teams: readonly StoredTeam[];
  /** The player's own proposal, if any. */
  readonly proposedTeamId: string | undefined;
  /** The one Team Build the player may propose, if any (#4632): the tutorial's. */
  readonly forcedTeamId: string | undefined;
  readonly solo: SoloChoice;
  readonly notice: string | undefined;
}

/** The Team Lobby, mounted once (ADR-0030), updated in place on every lobby change. */
export interface TeamLobbyScreen {
  /** Show `view`, changing only what changed: the same view twice changes nothing. */
  update(view: TeamLobbyView): void;
  /** Esc's first job in the vote (#2116): put the open drawer away; true when it was. */
  readonly putAway: () => boolean;
  /** Whether this screen is still the one on its root: another screen may have drawn over it. */
  shown(): boolean;
  /** Put the builds drawer away for good. */
  dispose(): void;
}

/**
 * Make `container` one element per item, keyed by `key` (ADR-0030): an
 * item whose `look` is unchanged keeps its element, with its focus,
 * hover and listeners; a changed one is drawn again in its place, and
 * the focus it held goes to the new one's first button, the page left
 * where it was scrolled (#3929).
 */
function syncDrawn<T>(
  container: HTMLElement,
  items: readonly T[],
  key: (item: T) => string,
  look: (item: T) => string,
  draw: (item: T) => HTMLElement,
): void {
  const focused = document.activeElement;
  const at =
    focused === null
      ? -1
      : Array.from(container.children).findIndex((child) => child.contains(focused));
  syncList(
    container,
    items,
    (item) => `${key(item)}\n${look(item)}`,
    draw,
    () => undefined,
  );
  if (at !== -1 && focused !== null && !container.contains(focused)) {
    const next = container.children[at];
    const target = next?.querySelector<HTMLElement>("button") ?? next;
    if (target instanceof HTMLElement) {
      target.focus({ preventScroll: true });
    }
  }
}

/** What the screen is showing under the bar. */
type Region = "spectating" | "vote" | "solo" | "claim" | "none";

/**
 * Mount the Team Lobby on `root` (#3929, ADR-0030): the panel, the bar,
 * the drawer and the lists are built here once, and `update` changes in
 * place only what a lobby change changed, so a vote or a proposal
 * never drops the page's scroll, the drawer's, or the focus. `root` is
 * cleared, so it is the lobby's own container (#4986).
 */
export function mountTeamLobbyScreen(
  root: HTMLElement,
  callbacks: TeamLobbyCallbacks,
): TeamLobbyScreen {
  root.replaceChildren();
  const panel = h("div", "screen screen-team-lobby");
  panel.setAttribute("data-tutorial", "team-lobby");
  // The drawer and its tab hang just below the top bar, however tall it wraps.
  // Only its height is measured: CSS adds the new-version banner above it,
  // which moves the bar without resizing it (#4543).
  const topbar = document.getElementById("topbar");
  const measureTopbar = (): void => {
    if (topbar !== null) {
      panel.style.setProperty(
        "--team-lobby-topbar-height",
        `${String(topbar.getBoundingClientRect().height)}px`,
      );
    }
  };
  // A rotation, a resize or a wrapping line changes the bar's height between
  // snapshots; the observer catches each (#4541).
  let topbarWatch: ResizeObserver | undefined;
  if (topbar !== null) {
    topbarWatch = new ResizeObserver(measureTopbar);
    topbarWatch.observe(topbar);
  }
  const notice = h("div", "screen-problem");
  notice.hidden = true;
  // Only a 1v1 titles its stage (#4939): a team's cards say what it waits for.
  const stage = h("span", "team-lobby-stage");
  stage.hidden = true;

  const drawer = buildsDrawer(callbacks.onPropose, callbacks.onEdit);
  const proposals = h("div", "play-cards team-lobby-proposals");
  const soloCards = h("div", "play-cards team-lobby-solo");
  const seats = h("div", "team-lobby-seats");
  // The chosen proposal's Team Build name (#4941), over its seats.
  const chosenName = h("div", "play-card-name team-lobby-chosen-name");
  // A player typed it: it reads, and is cut at its end, in its own direction (#2655).
  chosenName.dir = "auto";
  const regions: Readonly<Record<Region, readonly HTMLElement[]>> = {
    spectating: [h("div", "screen-info team-lobby-spectating", t("teamLobby.spectating"))],
    vote: [drawer.tab, drawer.element, proposals],
    solo: [soloCards],
    claim: [chosenName, seats],
    none: [],
  };
  let region: Region | undefined;
  // Whether the shown bar has Join; undefined before the first.
  let barJoin: boolean | undefined;
  panel.appendChild(notice);
  root.appendChild(panel);

  const show = (next: Region): void => {
    if (next === region) {
      return;
    }
    // The vote is over, or was never yours: the next one opens on a closed drawer.
    if (next !== "vote") {
      drawer.forget();
    }
    region = next;
    panel.replaceChildren(notice, ...regions[next]);
  };

  const update = ({
    snapshot,
    teams,
    proposedTeamId,
    forcedTeamId,
    solo,
    notice: problem,
  }: TeamLobbyView): void => {
    const lobby = snapshot.teamLobby;
    if (lobby === null) {
      return;
    }
    const team = snapshot.players.find((p) => p.sessionId === snapshot.selfSessionId)?.team ?? null;
    const side = team === null || team === 2 ? null : lobby.sides[team];
    // A team mode's vote is its mode screen (#4812): a friend's invite is
    // joined from it, as from the menu. Past it the party is on its way
    // to a queue, which nobody joins from (#2743).
    const join = lobby.forQueue && lobby.stage === "vote";
    // One title for both sides and a spectator (#4446), so the bar is shown
    // once, and again only for Join.
    if (barJoin !== join) {
      barJoin = join;
      screenBar({
        crumbs: [wordmark("topbar-wordmark")],
        // A team mode's Team Selection has no Back: its rail is the way
        // out, and holds its team size (#4894). A Hosted Game's has one.
        ...(lobby.forQueue
          ? {}
          : { back: { label: t("teamLobby.leave"), onBack: callbacks.onLeave } }),
        // Esc puts the builds drawer away before it leaves (#2116).
        putAway: drawer.putAway,
        status: [stage],
        actions: [],
        join,
      });
    }
    stage.textContent =
      side?.size === 1
        ? t(lobby.stage === "vote" ? "teamLobby.soloTitle" : "teamLobby.soloStarting")
        : "";
    stage.hidden = stage.textContent === "";
    // Your side's humans the lobby still waits for (#4529); a 1v1 waits for you alone.
    const waiting =
      side === null || side.size === 1
        ? []
        : waitingFor(
            lobby.stage,
            side,
            snapshot.players.filter((p) => p.team === team),
          );
    notice.textContent = problem ?? "";
    notice.hidden = problem === undefined;
    // The bar's content changed just now.
    measureTopbar();

    if (side === null) {
      show("spectating");
    } else if (lobby.stage === "vote" && side.size === 1) {
      // A 1v1 picks one of the player's characters, not a Team Build (#2387).
      show("solo");
      syncSolo(soloCards, solo.entries, solo.picked, callbacks.onPickSolo);
    } else if (lobby.stage === "vote") {
      show("vote");
      const forced = forcedOffered(teams, side.size, forcedTeamId);
      drawer.update(teams, side.size, proposedTeamId, forced);
      syncProposals(proposals, side, snapshot, callbacks.onVote, forced !== undefined, waiting);
    } else if (side.chosen === null || side.size === 1) {
      // A 1v1 takes its one seat itself (#2387), so has none to show.
      show("none");
    } else {
      show("claim");
      const { proposerId } = side.chosen;
      chosenName.textContent =
        proposerId === null ? "" : (snapshot.proposalNames.get(proposerId) ?? "");
      chosenName.title = chosenName.textContent;
      chosenName.hidden = chosenName.textContent === "";
      syncSeats(seats, side, side.chosen, snapshot, callbacks.onClaim, waiting);
    }
  };

  return {
    update,
    putAway: drawer.putAway,
    shown: () => panel.parentElement === root && root.isConnected,
    dispose: () => {
      drawer.forget();
      topbarWatch?.disconnect();
    },
  };
}

/**
 * The vote's cards, one per proposal, by proposer, then the random
 * preset team's (#4447), then Not Voted while anyone has not (#4939).
 */
function syncProposals(
  cards: HTMLElement,
  side: WireTeamSide,
  snapshot: LobbySnapshot,
  onVote: (proposerId: string | null) => void,
  presetLocked: boolean,
  waiting: readonly LobbyPlayerSnapshot[],
): void {
  syncDrawn<WireTeamProposal | null | "waiting">(
    cards,
    [...side.proposals, null, ...(waiting.length > 0 ? (["waiting"] as const) : [])],
    // A session id is never empty, nor has a space.
    (proposal) => (proposal === "waiting" ? " waiting" : (proposal?.proposerId ?? "")),
    (proposal) =>
      proposal === "waiting"
        ? waitingLook(waiting, snapshot)
        : proposal === null
          ? JSON.stringify([
              presetLocked,
              side.presetVoterIds,
              snapshot.selfSessionId,
              side.presetVoterIds.map((id) => personOf(snapshot.players, id)),
            ])
          : JSON.stringify([
              proposal,
              proposal.proposerId === side.captainId,
              snapshot.selfSessionId,
              [proposal.proposerId, ...proposal.voterIds].map((id) =>
                personOf(snapshot.players, id),
              ),
              snapshot.proposalBuilds.get(proposal.proposerId),
              snapshot.proposalNames.get(proposal.proposerId),
            ]),
    (proposal) =>
      proposal === "waiting"
        ? waitingCard("vote", waiting, snapshot)
        : proposal === null
          ? presetCard(side, snapshot, onVote, presetLocked)
          : proposalCard(proposal, side, snapshot, onVote),
  );
}

/** Whatever a waiting card draws from. */
function waitingLook(waiting: readonly LobbyPlayerSnapshot[], snapshot: LobbySnapshot): string {
  return JSON.stringify([
    snapshot.selfSessionId,
    waiting.map((player) => [player.sessionId, personOf(snapshot.players, player.sessionId)]),
  ]);
}

/** The claim's seats, one per member of the chosen build, then Not Chosen while anyone is (#4939). */
function syncSeats(
  seats: HTMLElement,
  side: WireTeamSide,
  choice: WireTeamChoice,
  snapshot: LobbySnapshot,
  onClaim: (slot: number) => void,
  waiting: readonly LobbyPlayerSnapshot[],
): void {
  // Whatever a seat draws from, but the slot: who sits where, and the build.
  const drawnFrom = JSON.stringify([
    choice,
    side.claims,
    side.captainId,
    snapshot.selfSessionId,
    snapshot.ascentLock,
    snapshot.players.map((player) => personOf(snapshot.players, player.sessionId)),
    choiceBuilds(choice, snapshot),
  ]);
  syncDrawn<number | "waiting">(
    seats,
    [
      ...choice.members.map((_, slot) => slot),
      ...(waiting.length > 0 ? (["waiting"] as const) : []),
    ],
    String,
    (slot) => (slot === "waiting" ? waitingLook(waiting, snapshot) : drawnFrom),
    (slot) =>
      slot === "waiting"
        ? waitingCard("claim", waiting, snapshot)
        : seat(slot, choice, side, snapshot, onClaim),
  );
}

/**
 * The Your Team Builds drawer (#2116): the tab on the right edge and
 * the drawer it opens, over the lobby's right side and never dimming
 * it, so the vote stays clickable beside it. Its state, open and
 * search, lives as long as the screen and outlives every
 * snapshot; the vote's end forgets it.
 */
interface BuildsDrawer {
  readonly tab: HTMLButtonElement;
  readonly element: HTMLElement;
  update(
    teams: readonly StoredTeam[],
    size: number,
    proposedTeamId: string | undefined,
    forcedTeamId: string | undefined,
  ): void;
  /** Close it, focus back on its tab; true when it was open. */
  readonly putAway: () => boolean;
  /** Closed, its search empty. */
  forget(): void;
}

/** A member's professions as a chip: "W/Mo". */
function professionChip({ character }: StoredTeam["members"][number]): HTMLElement {
  const secondary = character.secondaryProfession;
  const chip = h(
    "span",
    "team-lobby-drawer-chip",
    PROFESSIONS[character.primaryProfession].abbreviation +
      (secondary === undefined ? "" : `/${PROFESSIONS[secondary].abbreviation}`),
  );
  chip.title = professionLabel(character.primaryProfession, secondary);
  return chip;
}

/**
 * One of your Team Builds in the drawer (#2116): a compact row, whose
 * click proposes it, or withdraws it when it is yours (#1862, #4383),
 * and beside it, never inside it, the Edit button that opens it in Team
 * Builder.
 */
function drawerRow(
  team: StoredTeam,
  proposed: boolean,
  locked: boolean,
  onPick: () => void,
  onEdit: () => void,
): HTMLElement {
  const row = h("div", "team-lobby-drawer-row");
  row.classList.toggle("is-proposed", proposed);
  const head = button("", "team-lobby-drawer-row-head", onPick);
  head.disabled = locked;
  lockedHint(head, locked);
  head.setAttribute(
    "aria-label",
    t(proposed ? "teamLobby.withdrawProposal" : "teamLobby.proposeBuild", { name: team.name }),
  );
  head.setAttribute("aria-pressed", String(proposed));
  const title = h("span", "team-lobby-drawer-row-title");
  title.appendChild(h("span", "team-lobby-drawer-row-name", team.name));
  if (proposed) {
    title.appendChild(h("span", "team-lobby-drawer-tag", t("teamLobby.proposed")));
  }
  title.appendChild(h("span", "team-lobby-drawer-row-size", memberCount(team.members.length)));
  const chips = h("span", "team-lobby-drawer-chips");
  chips.append(...team.members.map(professionChip));
  head.append(title, chips);
  const edit = button(t("teamLobby.editBuild"), "team-lobby-drawer-edit", onEdit);
  edit.setAttribute("aria-label", t("teamLobby.editBuildLabel", { name: team.name }));
  row.append(head, edit);
  return row;
}

/** How long a second click on the same row is the same click (#4383): a double click proposes once. */
const SAME_CLICK_MS = 400;

/** The drawer, built once per screen; `update` and the player's typing redraw only its rows. */
function buildsDrawer(
  onPropose: (teamId: string | undefined) => void,
  onEdit: (teamId: string) => void,
): BuildsDrawer {
  const state: { open: boolean; query: string } = { open: false, query: "" };
  let lastPick: { readonly teamId: string; readonly at: number } | undefined;
  let shown: {
    readonly teams: readonly StoredTeam[];
    readonly size: number;
    readonly proposedTeamId: string | undefined;
    readonly forcedTeamId: string | undefined;
  } = { teams: [], size: 0, proposedTeamId: undefined, forcedTeamId: undefined };

  const element = h("aside", "team-lobby-drawer");
  const drawerName = t("teamLobby.buildsDrawer");
  element.setAttribute("aria-label", drawerName);
  const tab = button(`${drawerName} ▾`, "team-lobby-drawer-tab", () => {
    if (state.open) {
      close();
    } else {
      open();
    }
  });
  tab.setAttribute("aria-label", drawerName);
  // The menu quest's arena step points at both (#3544).
  tab.setAttribute("data-tutorial", "team-builds");
  element.setAttribute("data-tutorial", "team-builds");
  const closeButton = button(t("teamLobby.escClose"), "team-lobby-drawer-close", () => {
    close();
  });
  closeButton.setAttribute("aria-label", t("teamLobby.closeBuildsDrawer"));
  const head = h("div", "team-lobby-drawer-head");
  head.append(h("h3", "team-lobby-drawer-title", drawerName), closeButton);

  const search = document.createElement("input");
  search.type = "search";
  search.className = "team-lobby-drawer-search";
  search.placeholder = t("teamLobby.search");
  search.setAttribute("aria-label", t("teamLobby.searchLabel"));
  const body = h("div", "team-lobby-drawer-body");
  const noTeams = h("div", "screen-info team-lobby-no-teams");
  const showing = h("div", "team-lobby-drawer-showing");
  const noMatch = h("div", "team-lobby-drawer-empty");
  const list = h("div", "team-lobby-drawer-list");

  /** The body's parts, put in again only when which of them show changes. */
  const parts = (wanted: readonly HTMLElement[]): void => {
    const there = Array.from(body.children);
    if (there.length !== wanted.length || wanted.some((part, index) => there[index] !== part)) {
      body.replaceChildren(...wanted);
    }
  };

  const fill = (): void => {
    const { teams, size, proposedTeamId, forcedTeamId } = shown;
    const proposable = proposableTeams(teams, size);
    search.hidden = proposable.length === 0;
    if (proposable.length === 0) {
      const ofSize = teams.some((team) => team.members.length === size);
      // Every Team Build of the size has problems (#2110), or none is the side's size (#2104).
      noTeams.textContent =
        teams.length === 0
          ? t("teamLobby.noTeamBuilds")
          : ofSize
            ? t("teamLobby.noPlayableTeamBuilds")
            : t("teamLobby.noTeamBuildOf", { size });
      parts([noTeams]);
      return;
    }
    const { rows, hiddenOtherSizes } = drawerRows(teams, size, state.query);
    showing.textContent = drawerShowing(size, hiddenOtherSizes);
    noMatch.textContent = noTeamBuildNamed(state.query.trim());
    parts(rows.length === 0 ? [showing, noMatch, list] : [showing, list]);
    syncDrawn(
      list,
      rows,
      (team) => team.id,
      (team) => JSON.stringify([team, team.id === proposedTeamId, forcedTeamId]),
      (team) =>
        drawerRow(
          team,
          team.id === proposedTeamId,
          forcedTeamId !== undefined && team.id !== forcedTeamId,
          () => {
            const at = performance.now();
            if (lastPick?.teamId === team.id && at - lastPick.at < SAME_CLICK_MS) {
              return;
            }
            lastPick = { teamId: team.id, at };
            onPropose(team.id === shown.proposedTeamId ? undefined : team.id);
            close();
          },
          () => {
            onEdit(team.id);
          },
        ),
    );
  };

  const place = (): void => {
    element.hidden = !state.open;
    tab.setAttribute("aria-expanded", String(state.open));
    tab.classList.toggle("is-open", state.open);
  };
  const open = (): void => {
    state.open = true;
    place();
    (search.hidden ? closeButton : search).focus();
  };
  const close = (): void => {
    state.open = false;
    place();
    fill();
    tab.focus({ preventScroll: true });
  };
  search.addEventListener("input", () => {
    state.query = search.value;
    fill();
  });
  // A search field keeps its own Esc (kit.ts): this one's closes the drawer.
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  });

  place();
  element.append(head, search, body);
  return {
    tab,
    element,
    update: (teams, size, proposedTeamId, forcedTeamId) => {
      shown = { teams, size, proposedTeamId, forcedTeamId };
      fill();
    },
    putAway: () => {
      if (!state.open) {
        return false;
      }
      close();
      return true;
    },
    forget: () => {
      state.open = false;
      state.query = "";
      search.value = "";
      place();
    },
  };
}

/**
 * Those of `members`, one side's players in join order, the lobby
 * still waits for at `stage` (#4529): in the vote, each human who voted
 * for nothing; in the claim, each without a seat while one is free, the
 * host's own rule. Bots and the away never hold it up (#4447).
 */
export function waitingFor(
  stage: "vote" | "claim",
  side: WireTeamSide,
  members: readonly LobbyPlayerSnapshot[],
): readonly LobbyPlayerSnapshot[] {
  const done =
    stage === "vote"
      ? new Set([...side.proposals.flatMap((p) => p.voterIds), ...side.presetVoterIds])
      : side.claims.includes(null)
        ? new Set(side.claims)
        : undefined;
  return members.filter((m) => !m.bot && !m.away && done !== undefined && !done.has(m.sessionId));
}

/**
 * A 1v1's chooser (#2387): every character the player has, `picked`
 * pressed. An illegal one is shown, tagged and explained, never picked.
 */
function syncSolo(
  cards: HTMLElement,
  entries: readonly SoloEntry[],
  picked: string | undefined,
  onPick: (key: string) => void,
): void {
  syncDrawn(
    cards,
    entries,
    (entry) => entry.key,
    (entry) => JSON.stringify([entry, entry.key === picked]),
    (entry) => soloCard(entry, entry.key === picked, onPick),
  );
}

function soloCard(entry: SoloEntry, picked: boolean, onPick: (key: string) => void): HTMLElement {
  const content = [
    characterFigureCard(lookOfCharacter(entry.character, undefined, ownBody()), {
      size: "card",
      note: entry.team === undefined ? undefined : t("teamLobby.teamNote", { team: entry.team }),
    }),
  ];
  const card = playCard({
    name: entry.character.name,
    tags: entry.legal ? [] : [h("span", "roster-invalid-tag", t("teamLobby.invalid"))],
    content,
    pressed: picked && entry.legal,
    disabled: !entry.legal,
    onOpen: () => {
      if (entry.legal) {
        onPick(entry.key);
      }
    },
  });
  card.classList.add("character-card");
  if (!entry.legal) {
    card.classList.add("is-invalid");
    card.title = validateBuild(entry.character)
      .map((problem) => problem.message)
      .join("\n");
  }
  return card;
}
