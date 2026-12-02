import { describe, expect, it } from "vitest";

import { accessibleAttributeIds } from "@vibewars/game-core";

import { remainingPoints } from "../build-points.js";
import { newCharacter } from "../ui/build-editor.js";
import type { StoredCharacter, StoredTeam, TeamCharacter } from "../storage/schema.js";
import { teamCharacter, teamOf } from "../ui/team-builder.js";

import {
  MEMBER_BACK_BEAT,
  MENU_QUEST_STEPS,
  NO_MENU_QUEST_EVENTS,
  advanceMenuQuest,
  beatTarget,
  currentBeat,
  foldMenuQuestEvent,
  forcedTeamId,
  isMenuQuestStepId,
  menuQuestStep,
  menuQuestChecklist,
  resumeMenuQuest,
  shownBeat,
  stepComplete,
  type MenuQuestCursor,
  type MenuQuestEvent,
  type MenuQuestScreen,
  type MenuQuestState,
  type MenuQuestStep,
} from "./menu-quest.js";

const TEAM = { id: "t1" } as unknown as StoredTeam;

/** A step to do, not just read: two objectives on two events. */
const PICK_AND_QUEUE: MenuQuestStep = {
  id: "pick-and-queue",
  title: "tutorial.menu.arena.title",
  beats: [
    {
      target: "rail",
      line: "tutorial.menu.arena.signup",
      objectives: [
        {
          id: "picked",
          label: "tutorial.menu.arena.signupDone",
          done: (s) => s.teamPicked !== undefined,
        },
        { id: "sized", label: "tutorial.menu.arena.sizeDone", done: (s) => s.teamSize === 4 },
      ],
    },
  ],
};

describe("the menu quest", () => {
  it("folds events into its state", () => {
    let state = foldMenuQuestEvent(NO_MENU_QUEST_EVENTS, { kind: "screen-shown", screen: "teams" });
    state = foldMenuQuestEvent(state, { kind: "screen-shown", screen: "characters" });
    state = foldMenuQuestEvent(state, { kind: "screen-shown", screen: "teams" });
    state = foldMenuQuestEvent(state, { kind: "team-saved", team: TEAM, isNew: true });
    state = foldMenuQuestEvent(state, { kind: "team-size", size: 2 });
    state = foldMenuQuestEvent(state, { kind: "queue-joined", mode: "random-arena", size: 2 });
    expect(state.screen).toBe("teams");
    expect(state.screensShown).toEqual(["teams", "characters"]);
    expect(state.teamsSaved).toEqual([{ team: TEAM, isNew: true }]);
    expect(state.teamSize).toBe(2);
    expect(state.queueJoined).toEqual({ mode: "random-arena", size: 2 });
  });

  it("ticks an objective once its event came, and completes a step only when all hold", () => {
    const [picked, sized] = PICK_AND_QUEUE.beats[0]?.objectives ?? [];
    let state = foldMenuQuestEvent(NO_MENU_QUEST_EVENTS, {
      kind: "team-picked",
      teamId: "t1",
      offered: ["t1"],
    });
    expect(picked?.done(state)).toBe(true);
    expect(sized?.done(state)).toBe(false);
    expect(stepComplete(PICK_AND_QUEUE, state)).toBe(false);
    state = foldMenuQuestEvent(state, { kind: "team-size", size: 4 });
    expect(stepComplete(PICK_AND_QUEUE, state)).toBe(true);
  });

  it("has no beat without a thing to do (#4632)", () => {
    for (const step of MENU_QUEST_STEPS) {
      for (const beat of step.beats) {
        expect(beat.objectives.length).toBeGreaterThan(0);
      }
    }
  });

  it("opens on the main menu said, and Character Builder to open (#4632)", () => {
    const start = resumeMenuQuest(MENU_QUEST_STEPS[0].id);
    const first = currentBeat(start);
    expect(start).toEqual({ step: "spec", beat: 0 });
    expect(beatTarget(first, NO_MENU_QUEST_EVENTS)).toBe("rail-characters");
    expect(first.lead?.(NO_MENU_QUEST_EVENTS)).toBe("tutorial.menu.spec.lead");
    expect(first.line).toBe("tutorial.menu.spec.open");
    expect(advanceMenuQuest(start, NO_MENU_QUEST_EVENTS)).toEqual(start);
  });

  it("skips through every beat already done in one advance (#4632)", () => {
    const state = fold([{ kind: "screen-shown", screen: "characters" }, { kind: "character-new" }]);
    expect(advanceMenuQuest(resumeMenuQuest("spec"), state)).toEqual({ step: "spec", beat: 2 });
  });

  it("resumes a saved step at its first beat", () => {
    for (const { id } of MENU_QUEST_STEPS) {
      expect(resumeMenuQuest(id)).toEqual({ step: id, beat: 0 });
    }
  });

  it("knows its step ids, and no others", () => {
    expect(isMenuQuestStepId("spec")).toBe(true);
    // The main menu's own step is gone (#4632): a record of it is stale.
    expect(isMenuQuestStepId("menu")).toBe(false);
    expect(isMenuQuestStepId("x")).toBe(false);
  });
});

/** A valid build to start from: a Warrior/Monk with two skills and points spent. */
const START: StoredCharacter = {
  ...newCharacter("c1"),
  secondaryProfession: "monk",
  attributes: [{ attributeId: "warrior.tactics", rank: 8 }],
  skillBar: ["warrior.sprint", "monk.orison-of-healing", null, null, null, null, null, null],
};

function fold(events: readonly MenuQuestEvent[]): MenuQuestState {
  return events.reduce(foldMenuQuestEvent, NO_MENU_QUEST_EVENTS);
}

function draft(before: StoredCharacter, after: StoredCharacter): MenuQuestEvent {
  return { kind: "build-draft", before, draft: after };
}

/** The spec step from `events`: where it is, or done with it. */
function specAfter(events: readonly MenuQuestEvent[]): number | "past" {
  const cursor = advanceMenuQuest(resumeMenuQuest("spec"), fold(events));
  return cursor !== "done" && cursor.step === "spec" ? cursor.beat : "past";
}

describe("the spec step (#3541)", () => {
  const switched: StoredCharacter = {
    ...START,
    primaryProfession: "ranger",
    attributes: [],
    skillBar: Array.from({ length: 8 }, () => null),
  };
  const characters: MenuQuestEvent = { kind: "screen-shown", screen: "characters" };
  const opened: MenuQuestEvent[] = [
    characters,
    { kind: "character-new" },
    { kind: "screen-shown", screen: "character-builder" },
  ];
  /** `switched` with the accessible attributes at `ranks`, in order, the rest at `rest`. */
  const ranked = (ranks: readonly number[], rest = 0): StoredCharacter => ({
    ...switched,
    attributes: accessibleAttributeIds(switched.primaryProfession, switched.secondaryProfession)
      .map((attributeId, at) => ({ attributeId, rank: ranks[at] ?? rest }))
      .filter(({ rank }) => rank > 0),
  });
  /** The spec step on the attributes beat, after the switch and `edit`. */
  const attributesAfter = (edit: StoredCharacter): number | "past" =>
    specAfter([...opened, draft(START, switched), draft(switched, edit)]);
  const full: StoredCharacter = {
    ...ranked([12, 12, 3]),
    skillBar: [
      "ranger.barrage",
      "ranger.troll-unguent",
      null,
      null,
      null,
      null,
      null,
      "monk.orison-of-healing",
    ],
  };

  it("opens Characters, then asks for New character (#3786, #4632)", () => {
    const [open, fresh] = MENU_QUEST_STEPS[0].beats.map((beat) =>
      beatTarget(beat, NO_MENU_QUEST_EVENTS),
    );
    expect([open, fresh]).toEqual(["rail-characters", "character-new"]);
    expect(specAfter([])).toBe(0);
    expect(specAfter([characters])).toBe(1);
    // Opening the builder alone is no new character: New character is still asked for.
    expect(specAfter([characters, { kind: "screen-shown", screen: "character-builder" }])).toBe(1);
    expect(specAfter(opened)).toBe(2);
  });

  it("holds the attributes beat until every point that can be spent is (#4632)", () => {
    expect(remainingPoints(ranked([12]))).toBeGreaterThan(0);
    expect(attributesAfter(ranked([12]))).toBe(3);
    expect(remainingPoints(ranked([12, 12, 3]))).toBe(0);
    expect(attributesAfter(ranked([12, 12, 3]))).toBe(4);
  });

  it("passes the attributes beat on a point stranded: too few for any next rank (#4632)", () => {
    // Every attribute ranked, so the next rank of each costs 2 or more.
    const stranded = ranked([12, 11, 6], 1);
    expect(remainingPoints(stranded)).toBe(1);
    expect(attributesAfter(stranded)).toBe(4);
  });

  it("holds the skills beat until all 8 slots are filled (#4632)", () => {
    const events = [...opened, draft(START, switched), draft(switched, ranked([12, 12, 3]))];
    expect(specAfter([...events, draft(ranked([12, 12, 3]), full)])).toBe(4);
    const filled: StoredCharacter = {
      ...full,
      skillBar: full.skillBar.map((skill, slot) => skill ?? `ranger.slot-${String(slot)}`),
    };
    expect(specAfter([...events, draft(ranked([12, 12, 3]), filled)])).toBe(5);
  });

  it("ticks the switch on a primary or a secondary profession changed", () => {
    expect(fold([draft(START, switched)]).buildChanged.professions).toBe(true);
    const secondary = fold([draft(START, { ...START, secondaryProfession: "mesmer" })]);
    expect(secondary.buildChanged.professions).toBe(true);
    expect(specAfter([...opened, draft(START, switched)])).toBe(3);
  });

  it("never ticks attributes or skills for the reset a switch makes", () => {
    const { buildChanged } = fold([draft(START, switched)]);
    expect(buildChanged.attributes).toBe(false);
    expect(buildChanged.skills).toBe(false);
    expect(buildChanged.weapons).toBe(false);
  });

  it("ticks attributes and skills only after the switch", () => {
    const ranked = { ...switched, attributes: [{ attributeId: "ranger.marksmanship", rank: 9 }] };
    const before = fold([draft(START, { ...START, attributes: [] })]);
    expect(before.buildChanged.attributes).toBe(false);
    const after = fold([draft(START, switched), draft(switched, ranked)]);
    expect(after.buildChanged.attributes).toBe(true);
    expect(after.buildChanged.skills).toBe(false);
    const skilled = { ...ranked, skillBar: ["ranger.barrage", ...ranked.skillBar.slice(1)] };
    const withSkill = foldMenuQuestEvent(after, draft(ranked, skilled));
    expect(withSkill.buildChanged.skills).toBe(true);
  });

  it("does not tick skills for a slot emptied", () => {
    const emptied = { ...START, skillBar: [null, ...START.skillBar.slice(1)] };
    const state = fold([draft(START, switched), draft(START, emptied)]);
    expect(state.buildChanged.skills).toBe(false);
  });

  it("ticks a weapon and a piece of gear changed, and keeps the tick when undone", () => {
    const [set1, , set3, set4] = START.equipment.weaponSets;
    const armed: StoredCharacter = {
      ...START,
      equipment: { ...START.equipment, weaponSets: [set1, set1, set3, set4] },
    };
    const dressed: StoredCharacter = {
      ...START,
      equipment: {
        ...START.equipment,
        armor: {
          ...START.equipment.armor,
          head: { ...START.equipment.armor.head, headgearAttributeId: "warrior.tactics" },
        },
      },
    };
    const state = fold([draft(START, armed), draft(armed, START)]);
    expect(state.buildChanged.weapons).toBe(true);
    expect(state.buildChanged.gear).toBe(false);
    expect(foldMenuQuestEvent(state, draft(START, dressed)).buildChanged.gear).toBe(true);
  });

  it("completes Save on a valid build saved, never on a refused one", () => {
    const changes: MenuQuestEvent[] = [...opened, draft(START, switched)];
    const done = fold(changes);
    const all = {
      ...done,
      buildChanged: {
        professions: true,
        attributes: true,
        skills: true,
        weapons: true,
        gear: true,
      },
      buildDraft: { ...full, skillBar: full.skillBar.map((skill) => skill ?? "ranger.barrage") },
    };
    const at = (state: MenuQuestState): number | "past" => {
      const cursor = advanceMenuQuest(resumeMenuQuest("spec"), state);
      return cursor !== "done" && cursor.step === "spec" ? cursor.beat : "past";
    };
    expect(at(all)).toBe(7);
    const invalid = {
      ...START,
      skillBar: ["warrior.sprint", "warrior.sprint", ...START.skillBar.slice(2)],
    };
    const refused = foldMenuQuestEvent(all, {
      kind: "character-saved",
      before: START,
      after: invalid,
    });
    expect(at(refused)).toBe(7);
    const saved = foldMenuQuestEvent(all, { kind: "character-saved", before: START, after: START });
    expect(at(saved)).toBe("past");
  });
});

/** The team step from `events`: where it is, or done with it. */
function teamAfter(state: MenuQuestState): number | "past" {
  const cursor = advanceMenuQuest(resumeMenuQuest("team"), state);
  return cursor !== "done" && cursor.step === "team" ? cursor.beat : "past";
}

describe("the team step (#3542)", () => {
  const blank = (id: string): TeamCharacter => teamCharacter(newCharacter(id), id);
  const opened = teamOf("t1", 2, [blank("m1"), blank("m2")]);
  const copied = teamOf("t1", 2, [teamCharacter(START, "m1"), blank("m2")]);
  const filled = teamOf("t1", 2, [teamCharacter(START, "m1"), teamCharacter(START, "m2")]);
  const teams: MenuQuestEvent = { kind: "screen-shown", screen: "teams" };
  const size2: MenuQuestEvent = { kind: "team-build-size", size: 2 };
  const draft = (team: StoredTeam, isNew = true): MenuQuestEvent => ({
    kind: "team-draft",
    draft: team,
    isNew,
    characters: [START],
  });

  it("follows the spec step", () => {
    expect(MENU_QUEST_STEPS.map(({ id }) => id)).toEqual(["spec", "team", "arena"]);
  });

  it("opens Teams, sets the sidebar to 2v2, then a new team of two (#3794)", () => {
    expect(teamAfter(NO_MENU_QUEST_EVENTS)).toBe(0);
    expect(teamAfter(fold([teams]))).toBe(1);
    expect(teamAfter(fold([teams, { kind: "team-build-size", size: 4 }]))).toBe(1);
    expect(teamAfter(fold([teams, size2]))).toBe(2);
    expect(teamAfter(fold([teams, size2, draft(opened)]))).toBe(3);
  });

  it("passes the size beat on a sidebar already at 2v2 when the quest starts (#3794)", () => {
    expect(teamAfter(fold([size2, teams]))).toBe(2);
  });

  it("takes a 4v4 draft stepped to 2v2 in its editor past both beats (#3794)", () => {
    const four = teamOf("t1", 4, [blank("m1"), blank("m2"), blank("m3"), blank("m4")]);
    const sidebarFour: MenuQuestEvent = { kind: "team-build-size", size: 4 };
    expect(teamAfter(fold([sidebarFour, teams, draft(four)]))).toBe(1);
    expect(teamAfter(fold([sidebarFour, teams, draft(four), draft(opened)]))).toBe(3);
  });

  it("never takes a team of another size, nor one already stored", () => {
    const four = teamOf("t1", 4, [blank("m1"), blank("m2"), blank("m3"), blank("m4")]);
    expect(teamAfter(fold([teams, size2, draft(four)]))).toBe(2);
    expect(teamAfter(fold([teams, size2, draft(opened, false)]))).toBe(2);
  });

  it("waits for the character in the team, nothing to read first (#4632)", () => {
    expect(teamAfter(fold([teams, size2, draft(opened)]))).toBe(3);
    expect(teamAfter(fold([teams, size2, draft(opened), draft(copied)]))).toBe(4);
  });

  it("shows the way Back over a member's build opened from its name (#3785)", () => {
    const member: MenuQuestEvent = { kind: "screen-shown", screen: "member-editor" };
    const back: MenuQuestEvent = { kind: "screen-shown", screen: "team-editor" };
    const onCharacter = { step: "team", beat: 3 } as const;
    const inMember = fold([teams, size2, draft(opened), member]);
    expect(advanceMenuQuest(onCharacter, inMember)).toEqual(onCharacter);
    expect(shownBeat(onCharacter, inMember)).toBe(MEMBER_BACK_BEAT);
    expect(menuQuestChecklist(onCharacter, inMember)).toEqual([]);
    // Back: the team editor again, and the beat it was on.
    const returned = fold([teams, size2, draft(opened), member, back, draft(opened)]);
    expect(shownBeat(onCharacter, returned)).toBe(currentBeat(onCharacter));
  });

  it("takes a copy of any of the player's characters, not only the one saved (#4335)", () => {
    const other = { ...START, id: "c2", secondaryProfession: "ranger" as const };
    const saved = fold([
      { kind: "character-saved", before: undefined, after: other },
      teams,
      size2,
      draft(opened),
      draft(copied),
    ]);
    expect(saved.characterInTeam).toBe(true);
    expect(fold([teams, size2, draft(opened), draft(copied)]).characterInTeam).toBe(true);
  });

  it("takes the character dragged into a team saved early, then reopened (#4335)", () => {
    const early = fold([
      teams,
      size2,
      draft(opened),
      { kind: "team-saved", team: opened, isNew: true },
      draft(opened, false),
      draft(copied, false),
    ]);
    expect(early.characterInTeam).toBe(true);
    expect(early.questTeamId).toBeUndefined();
    const reopened = foldMenuQuestEvent(early, draft(filled, false));
    const saved = foldMenuQuestEvent(reopened, { kind: "team-saved", team: filled, isNew: false });
    expect(saved.questTeamId).toBe("t1");
    // The player passed New team build before that early Save.
    const onCharacter = { step: "team", beat: 3 } as const;
    expect(currentBeat(onCharacter).line).toBe("tutorial.menu.team.character");
    expect(advanceMenuQuest(onCharacter, early)).toEqual({ step: "team", beat: 4 });
    const past = advanceMenuQuest(onCharacter, saved);
    expect(past !== "done" && past.step).toBe("arena");
  });

  it("never takes a copy in a team of four (#4335)", () => {
    const four = teamOf("t1", 4, [teamCharacter(START, "m1"), blank("m2"), blank("m3")]);
    expect(fold([teams, size2, draft(four)]).characterInTeam).toBe(false);
  });

  it("keeps the character ticked once in, even if replaced later", () => {
    const state = fold([teams, size2, draft(opened), draft(copied), draft(opened)]);
    expect(state.characterInTeam).toBe(true);
    expect(teamAfter(state)).toBe(4);
  });

  it("is filled only with every member built and no problem", () => {
    expect(teamAfter(fold([teams, size2, draft(opened), draft(filled)]))).toBe(5);
    const unnamed = { ...filled, name: " " };
    expect(teamAfter(fold([teams, size2, draft(opened), draft(copied), draft(unnamed)]))).toBe(4);
  });

  it("completes Save on a team of two saved, playable, and remembers its id", () => {
    const ready = fold([teams, size2, draft(opened), draft(filled)]);
    const unnamed = { ...filled, name: "" };
    const refused = foldMenuQuestEvent(ready, { kind: "team-saved", team: unnamed, isNew: true });
    expect(teamAfter(refused)).toBe(5);
    expect(refused.questTeamId).toBeUndefined();
    const four = teamOf(
      "t1",
      4,
      [...filled.members, ...filled.members].map((m) => m.character),
    );
    const wrongSize = foldMenuQuestEvent(ready, { kind: "team-saved", team: four, isNew: true });
    expect(wrongSize.questTeamId).toBeUndefined();
    const saved = foldMenuQuestEvent(ready, { kind: "team-saved", team: filled, isNew: true });
    expect(teamAfter(saved)).toBe("past");
    expect(saved.questTeamId).toBe("t1");
  });
});

describe("the arena step (#3544)", () => {
  const shown = (screen: MenuQuestScreen): MenuQuestEvent => ({ kind: "screen-shown", screen });
  const picked = (teamId: string, offered: readonly string[]): MenuQuestEvent => ({
    kind: "team-picked",
    teamId,
    offered,
  });
  const queued = (size: number): MenuQuestEvent => ({
    kind: "queue-joined",
    mode: "team-arena",
    size,
  });
  /** Where the quest is after `events`, one at a time, from the arena step's start. */
  const at = (events: readonly MenuQuestEvent[]): MenuQuestCursor | "done" => {
    let state = NO_MENU_QUEST_EVENTS;
    let cursor: MenuQuestCursor | "done" = resumeMenuQuest("arena");
    for (const event of events) {
      state = foldMenuQuestEvent(state, event);
      cursor = cursor === "done" ? cursor : advanceMenuQuest(cursor, state);
    }
    return cursor === "done" ? cursor : advanceMenuQuest(cursor, state);
  };

  it("ends the quest, right after the team step (#4632)", () => {
    expect(MENU_QUEST_STEPS.map(({ id }) => id).slice(-2)).toEqual(["team", "arena"]);
    expect(
      menuQuestStep("arena").beats.map((beat) => beatTarget(beat, NO_MENU_QUEST_EVENTS)),
    ).toEqual(["rail-team-arena", "team-size", "find-match", "team-builds", "team-lobby"]);
  });

  it("moves on one beat per event: Team Arena, 2v2, the Team Lobby, the team, the queue", () => {
    const events = [shown("team-arena"), { kind: "team-size", size: 2 } as const];
    expect(at([])).toEqual({ step: "arena", beat: 0 });
    expect(at(events.slice(0, 1))).toEqual({ step: "arena", beat: 1 });
    expect(at(events)).toEqual({ step: "arena", beat: 2 });
    expect(at([...events, shown("team-lobby")])).toEqual({ step: "arena", beat: 3 });
    expect(at([...events, shown("team-lobby"), picked("duo", ["duo"])])).toEqual({
      step: "arena",
      beat: 4,
    });
    expect(at([...events, shown("team-lobby"), picked("duo", ["duo"]), queued(2)])).toBe("done");
  });

  it("waits at the size until it is 2v2, stepped past and back or not", () => {
    const base = [shown("team-arena")];
    expect(at([...base, { kind: "team-size", size: 4 }])).toEqual({ step: "arena", beat: 1 });
    expect(at([...base, { kind: "team-size", size: 4 }, { kind: "team-size", size: 2 }])).toEqual({
      step: "arena",
      beat: 2,
    });
  });

  it("wants the team step's team, unless the Team Lobby did not offer it", () => {
    const filled = teamOf("t1", 2, [teamCharacter(START, "m1"), teamCharacter(START, "m2")]);
    const start: MenuQuestEvent[] = [
      { kind: "team-saved", team: filled, isNew: true },
      shown("team-arena"),
      { kind: "team-size", size: 2 },
      shown("team-lobby"),
    ];
    const step = (events: readonly MenuQuestEvent[]): MenuQuestCursor | "done" =>
      advanceMenuQuest({ step: "arena", beat: 3 }, fold([...start, ...events]));
    expect(step([picked("other", ["other", filled.id])])).toEqual({ step: "arena", beat: 3 });
    expect(step([picked(filled.id, ["other", filled.id])])).toEqual({ step: "arena", beat: 4 });
    // Deleted since: any team of two it offered counts.
    expect(step([picked("other", ["other"])])).toEqual({ step: "arena", beat: 4 });
  });

  it("takes the vote's end as the team picked, by our team or not, once (#3785)", () => {
    const signup = { step: "arena", beat: 3 } as const;
    const queue = { step: "arena", beat: 4 } as const;
    const ended: MenuQuestEvent = { kind: "vote-ended" };
    const lead = (state: MenuQuestState): string | undefined => currentBeat(queue).lead?.(state);
    // The vote picked another team: on to the queue, saying so.
    const votePicked = fold([shown("team-lobby"), ended]);
    expect(advanceMenuQuest(signup, votePicked)).toEqual(queue);
    expect(lead(votePicked)).toBe("tutorial.menu.arena.signupVotePicked");
    // The player picked, then the vote ended: one beat on, the usual line.
    const both = fold([shown("team-lobby"), picked("duo", ["duo"]), ended, ended]);
    expect(advanceMenuQuest(signup, both)).toEqual(queue);
    expect(lead(both)).toBeUndefined();
    // Another team than the quest's, picked by the vote: on all the same.
    const filled = teamOf("t1", 2, [teamCharacter(START, "m1"), teamCharacter(START, "m2")]);
    const other = fold([
      { kind: "team-saved", team: filled, isNew: true },
      picked("other", ["other", filled.id]),
      ended,
    ]);
    expect(advanceMenuQuest(signup, other)).toEqual(queue);
  });

  it("asks for the vote first while it is still open (#4632)", () => {
    const queue = { step: "arena", beat: 4 } as const;
    const open = fold([shown("team-lobby"), picked("duo", ["duo"])]);
    expect(currentBeat(queue).lead?.(open)).toBe("tutorial.menu.arena.voteFirst");
  });

  it("forces the quest's team on the signup beat alone (#4632)", () => {
    const filled = teamOf("t1", 2, [teamCharacter(START, "m1"), teamCharacter(START, "m2")]);
    const saved = fold([{ kind: "team-saved", team: filled, isNew: true }]);
    expect(forcedTeamId({ step: "arena", beat: 3 }, saved)).toBe("t1");
    expect(forcedTeamId({ step: "arena", beat: 2 }, saved)).toBeUndefined();
    expect(forcedTeamId({ step: "arena", beat: 4 }, saved)).toBeUndefined();
    expect(forcedTeamId({ step: "arena", beat: 3 }, NO_MENU_QUEST_EVENTS)).toBeUndefined();
  });

  it("never takes a queue of another size or mode", () => {
    const cursor = { step: "arena", beat: 4 } as const;
    expect(advanceMenuQuest(cursor, fold([queued(3)]))).toEqual(cursor);
    expect(advanceMenuQuest(cursor, fold([queued(4)]))).toEqual(cursor);
    expect(
      advanceMenuQuest(cursor, fold([{ kind: "queue-joined", mode: "random-arena", size: 2 }])),
    ).toEqual(cursor);
    expect(advanceMenuQuest(cursor, fold([queued(2)]))).toBe("done");
  });
});
