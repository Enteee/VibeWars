import { describe, expect, it } from "vitest";

import { canRestartTutorial, type RestartTutorialState } from "./tutorial-restart.js";

/** Alone on Random Arena's menu, in this tab's own lobby, with a fight behind. */
const MENU: RestartTutorialState = {
  screen: "menu",
  teamLobby: undefined,
  linked: false,
  lobby: "own-alone",
  busy: false,
  fight: true,
};

/** Alone in a team mode's vote (#4812): Team Arena, Heroes' Ascent or GvG. */
const VOTE: RestartTutorialState = {
  ...MENU,
  screen: "team-lobby",
  teamLobby: { stage: "vote", forQueue: true },
};

describe("Help's Restart tutorial (#4333)", () => {
  it.each([
    ["Random Arena's menu", MENU],
    ["a team mode's vote (#5259)", VOTE],
  ])("starts it alone on %s", (_, state) => {
    expect(canRestartTutorial(state)).toBe(true);
    expect(canRestartTutorial({ ...state, lobby: "none" })).toBe(true);
  });

  it.each([
    ["Random Arena's menu", MENU],
    ["a team mode's vote", VOTE],
  ])(
    "does not on %s with another player in the party, a link, or anything under way",
    (_, state) => {
      expect(canRestartTutorial({ ...state, lobby: "shared" })).toBe(false);
      expect(canRestartTutorial({ ...state, linked: true })).toBe(false);
      expect(canRestartTutorial({ ...state, busy: true })).toBe(false);
      expect(canRestartTutorial({ ...state, fight: false })).toBe(false);
    },
  );

  it("does not once a team mode's party is past the vote on its way to the queue", () => {
    expect(canRestartTutorial({ ...VOTE, teamLobby: { stage: "claim", forQueue: true } })).toBe(
      false,
    );
    expect(canRestartTutorial({ ...VOTE, teamLobby: { stage: "claim", forQueue: false } })).toBe(
      true,
    );
  });

  it("does not on any screen but the menu or the Team Lobby", () => {
    expect(canRestartTutorial({ ...MENU, screen: undefined })).toBe(false);
  });
});
