/** What Help's Restart tutorial (#4333) asks of the page. */
export interface RestartTutorialState {
  /**
   * The screen up beside the rail: a mode's menu, or a team mode's Team
   * Lobby, which its host is in at once (#4812); `undefined` for any other.
   */
  readonly screen: "menu" | "team-lobby" | undefined;
  /** The Team Lobby's stage, and whether it leads to a queue (#4751); `undefined` with none. */
  readonly teamLobby: { readonly stage: "vote" | "claim"; readonly forQueue: boolean } | undefined;
  /** Whether a link came. */
  readonly linked: boolean;
  /** The lobby this tab is in: none, its own with nobody else in the party, or one shared. */
  readonly lobby: "none" | "own-alone" | "shared";
  /** A match, a queue, a rejoin, a stay offer, the tutorial, the menu quest or the offer. */
  readonly busy: boolean;
  /** Whether a menu fight is up, whose map and size the tutorial plays on. */
  readonly fight: boolean;
}

/**
 * Whether Help's Restart tutorial starts it: only on the menu, alone, with
 * no match, queue or link, and nothing else showing. A team mode's Team
 * Lobby is its menu (#5259), until its party is past the vote on its way
 * to the queue.
 */
export function canRestartTutorial(state: RestartTutorialState): boolean {
  const queueBound = state.teamLobby?.forQueue === true && state.teamLobby.stage !== "vote";
  return (
    state.screen !== undefined &&
    !(state.screen === "team-lobby" && queueBound) &&
    !state.linked &&
    state.lobby !== "shared" &&
    !state.busy &&
    state.fight
  );
}
