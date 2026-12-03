import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ChainRole, StatusId } from "@vibewars/game-core";
import type { CastRefusedMessage } from "@vibewars/game-protocol";
import type { MatchSnapshot, PlayerSnapshot, StatusSnapshot } from "@vibewars/game-session";

import { t } from "../i18n/index.js";
import type { RenderableBreakable } from "../render/breakable-objects.js";

import { isEliteSkill } from "./icons.js";
import { dismissToast, setToastHost, toast } from "./kit.js";

import {
  carriedBundle,
  leverName,
  objectTargetName,
  changedSlots,
  createHud,
  type HudElements,
  describeOutcome,
  describeRefusal,
  enemyPips,
  formatClock,
  ghostLeaderLabel,
  ghostLeaderToast,
  ghostNameplate,
  invulnerableLabel,
  isAttackingTarget,
  isCallableTarget,
  isTargetCallClick,
  lostHealthPercent,
  moraleLabel,
  muteButtonState,
  refreshSkillBar,
  renderLeave,
  scoreboardParts,
  scoreboardText,
  objectiveScoreToast,
  standBoostToast,
  carrierLines,
  renderTargetSignet,
  renderWallHealth,
  respawnLine,
  targetWall,
  wallHealthPercent,
  type ScoreboardMatch,
  type TargetHealthBar,
  skillSlotHtml,
  castRowSkill,
  targetCast,
  targetHealthLabel,
  targetHealthPercent,
  targetEffectRows,
  targetProfessions,
  targetChainIcon,
  targetWeaponIcon,
} from "./hud.js";
import { signetUrl } from "./player-label.js";

/** A target on team 1, at full health of 480 and casting nothing. */
function player(fields: Partial<PlayerSnapshot>): PlayerSnapshot {
  return {
    sessionId: "foe",
    name: "Mhenlo",
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 0,
    y: 0,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 480,
    maxHealth: 480,
    energy: 20,
    maxEnergy: 50,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: undefined,
    offhandId: undefined,
    primaryProfession: undefined,
    secondaryProfession: undefined,
    team: 1,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
    ...fields,
  };
}

describe("changedSlots (#469)", () => {
  const slot = (id: string) => ({
    id,
    name: id,
    energyCost: 0,
    adrenalineCost: 0,
    activationSeconds: 0,
    rechargeSeconds: 0,
    copyEndsAt: null,
    copySeconds: null,
  });

  it("names a slot whose skill changed: an echo's copy, and the echo back", () => {
    const painted = ["mesmer.arcane-echo", null, "elementalist.fireball"];
    const copied = [slot("elementalist.fireball"), null, slot("elementalist.fireball")];
    expect(changedSlots(painted, copied)).toEqual([0]);
    expect(
      changedSlots(["elementalist.fireball", null], [slot("mesmer.arcane-echo"), null]),
    ).toEqual([0]);
  });

  it("names none when every slot holds what it was painted with", () => {
    const painted = ["mesmer.arcane-echo", null];
    expect(changedSlots(painted, [slot("mesmer.arcane-echo"), null])).toEqual([]);
  });

  it("repaints a slot clean of the recharge mark its old skill left (#1154)", () => {
    const classes = new Set(["hud-skill", "is-recharging"]);
    const button = {
      dataset: { skillId: "mesmer.arcane-echo" } as Record<string, string>,
      innerHTML: "",
      classList: {
        remove: (name: string) => classes.delete(name),
        toggle: (name: string, on: boolean) => (on ? classes.add(name) : classes.delete(name)),
      },
      querySelector: () => null,
      setAttribute: (): void => undefined,
    };
    const hud = {
      skillBar: { querySelectorAll: () => [button] },
      slotTips: { repainted: (): void => undefined },
    } as unknown as HudElements;
    refreshSkillBar(hud, [{ ...slot("elementalist.fireball"), copyEndsAt: 30, copySeconds: 30 }]);
    expect(button.dataset.skillId).toBe("elementalist.fireball");
    expect(classes.has("is-recharging")).toBe(false);
    expect(button.innerHTML).toContain("echo-strip");
  });
});

describe("targetHealthPercent (#484)", () => {
  it("rounds down, but never reads 0% for the living", () => {
    expect(targetHealthPercent(player({}))).toBe(100);
    expect(targetHealthPercent(player({ health: 479 }))).toBe(99);
    expect(targetHealthPercent(player({ health: 1 }))).toBe(1);
    expect(targetHealthPercent(player({ health: 0, dead: true }))).toBe(0);
  });

  it("is of the current maximum, which can shrink", () => {
    expect(targetHealthPercent(player({ health: 200, maxHealth: 400 }))).toBe(50);
  });
});

describe("invulnerableLabel (#1233)", () => {
  it("counts the seconds left, rounded up, as a clock", () => {
    expect(invulnerableLabel(4.2)).toBe(t("hud.invulnerable", { clock: "0:05" }));
    expect(invulnerableLabel(4)).toBe(t("hud.invulnerable", { clock: "0:04" }));
    expect(invulnerableLabel(0.01)).toBe(t("hud.invulnerable", { clock: "0:01" }));
  });
});

describe("respawnLine (#3367)", () => {
  it("says when you are back while you are dead, and nothing alive", () => {
    expect(respawnLine(player({ dead: true, respawnIn: 3 }), "active")).toBe(
      t("hud.respawnIn", { seconds: 3 }),
    );
    expect(respawnLine(player({ dead: true, respawnIn: 3 }), "active")).toBe("Back in 3");
    expect(respawnLine(player({ dead: false, respawnIn: undefined }), "active")).toBeUndefined();
  });

  it("says to wait for a resurrection when you will not respawn", () => {
    expect(respawnLine(player({ dead: true, respawnIn: null }), "active")).toBe(
      t("hud.respawnResurrectionOnly"),
    );
  });

  it("says nothing dead until the host has said", () => {
    expect(respawnLine(player({ dead: true, respawnIn: undefined }), "active")).toBeUndefined();
  });

  it("says nothing once the match is over, whose last count would stand frozen", () => {
    expect(respawnLine(player({ dead: true, respawnIn: 8 }), "finished")).toBeUndefined();
    expect(respawnLine(player({ dead: true, respawnIn: null }), "finished")).toBeUndefined();
  });
});

describe("objectTargetName (#1225)", () => {
  const NOBODY = { holder: undefined, heldSeconds: 0 };

  it("names the stand and a flag by whose it is, and nothing else", () => {
    expect(objectTargetName("flag-stand", 0, NOBODY)).toBe(t("hud.flagStand"));
    expect(objectTargetName("flag/0", 0, NOBODY)).toBe(t("hud.flagOurs"));
    expect(objectTargetName("flag/1", 0, NOBODY)).toBe(t("hud.flagTheirs"));
    expect(objectTargetName("relic/0", 0, undefined)).toBe(t("hud.relicOurs"));
    expect(objectTargetName("relic/0", 1, undefined)).toBe(t("hud.relicTheirs"));
    expect(objectTargetName("peer-1", 0, NOBODY)).toBeUndefined();
    expect(objectTargetName(undefined, 0, NOBODY)).toBeUndefined();
  });

  it("names the stand's holder (#1226)", () => {
    const red = { holder: 1, heldSeconds: 30 };
    expect(objectTargetName("flag-stand", 0, red)).toBe(t("hud.flagStandTheirs"));
    expect(objectTargetName("flag-stand", 1, red)).toBe(t("hud.flagStandOurs"));
  });

  it("calls a beacon map's stand the Storm Beacon (#2694)", () => {
    const red = { holder: 1, heldSeconds: 30 };
    expect(objectTargetName("flag-stand", 0, NOBODY, true)).toBe(t("hud.stormBeacon"));
    expect(objectTargetName("flag-stand", 0, red, true)).toBe(t("hud.stormBeaconTheirs"));
    expect(objectTargetName("flag-stand", 1, red, true)).toBe(t("hud.stormBeaconOurs"));
  });

  it("names a switch a lever (#3025)", () => {
    expect(objectTargetName("switch-west", 0, NOBODY)).toBe(t("hud.switch"));
  });

  describe("says what a lever's next throw does (#3236)", () => {
    const gate = (on: boolean) => ({
      id: "crypt-west-portcullis",
      kind: "portcullis" as const,
      source: "gate" as const,
      at: 0,
      position: { x: 0, y: 0 },
      outline: [],
      layer: 0,
      on,
    });
    const lever = (targets: ReturnType<typeof gate>[]) => [
      { id: "switch-west", mark: "west", position: { x: 0, y: 0 }, layer: 1, up: true, targets },
    ];
    const portcullis = t("hud.switchTarget.portcullis");

    it("opens a shut gate and closes an open one", () => {
      expect(objectTargetName("switch-west", 0, NOBODY, false, lever([gate(false)]))).toBe(
        t("hud.switchOpens", { target: portcullis }),
      );
      expect(objectTargetName("switch-west", 0, NOBODY, false, lever([gate(true)]))).toBe(
        t("hud.switchCloses", { target: portcullis }),
      );
    });

    it("names its first target and counts the rest", () => {
      expect(
        objectTargetName(
          "switch-west",
          0,
          NOBODY,
          false,
          lever([gate(true), gate(false), gate(true)]),
        ),
      ).toBe(
        t("hud.switchCloses", { target: t("hud.switchMore", { target: portcullis, more: 2 }) }),
      );
      expect(t("hud.switchMore", { target: portcullis, more: 1 })).toBe("Portcullis +1");
    });

    it("switches a portal on and off", () => {
      const portal = { ...gate(true), kind: "portal" as const, source: "teleport" as const };
      expect(leverName([portal])).toBe(
        t("hud.switchOff", { target: t("hud.switchTarget.portal") }),
      );
      expect(leverName([{ ...portal, on: false }])).toBe("Lever · switches on Portal");
    });
  });

  it("names a standing breakable wall a cracked wall (#3031), a fallen one nothing (#3476)", () => {
    const gap = (health: number): RenderableBreakable => ({
      id: "breakable-gap",
      layer: 0,
      wall: { kind: "rect", x: 0, y: 0, width: 20, height: 100 },
      outline: [],
      health,
      maxHealth: 700,
      target: undefined,
      statue: false,
    });
    const named = (health: number) =>
      objectTargetName("breakable-gap", 0, NOBODY, false, [], [gap(health)]);
    expect(named(350)).toBe(t("hud.breakableWall"));
    expect(named(0)).toBeUndefined();
    expect(objectTargetName("breakable-gap", 0, NOBODY)).toBeUndefined();
  });

  it("names a drawbridge's target a target, not a wall (#4527)", () => {
    const post: RenderableBreakable = {
      id: "breakable-bridge-target",
      layer: 1,
      wall: { kind: "rect", x: 0, y: 0, width: 24, height: 24 },
      outline: [],
      health: 1,
      maxHealth: 1,
      target: { rope: { x: 200, y: 12 } },
      statue: false,
    };
    expect(objectTargetName(post.id, 0, NOBODY, false, [], [post])).toBe(t("hud.breakableTarget"));
  });
});

describe("a breakable wall on the target frame (#3317)", () => {
  const wall = (health: number): RenderableBreakable => ({
    id: "breakable-cracked-wall",
    layer: 0,
    wall: { kind: "rect", x: 0, y: 0, width: 20, height: 100 },
    outline: [],
    health,
    maxHealth: 700,
    target: undefined,
    statue: false,
  });
  const node = () => {
    const classes = new Set<string>();
    const style = new Map<string, string>();
    return {
      classes,
      textContent: "" as string | null,
      hidden: true,
      title: "",
      dataset: {} as Record<string, string>,
      classList: {
        toggle: (name: string, on?: boolean): boolean => {
          if (on ?? !classes.has(name)) {
            classes.add(name);
          } else {
            classes.delete(name);
          }
          return classes.has(name);
        },
      },
      style: {
        getPropertyValue: (name: string): string => style.get(name) ?? "",
        setProperty: (name: string, value: string): void => {
          style.set(name, value);
        },
      },
    };
  };
  const frame = () => {
    const parts = {
      targetHealth: node(),
      targetHealthFill: node(),
      targetHealthLost: node(),
      targetHealthText: node(),
      targetHealthPips: node(),
    };
    return { parts, hud: parts as unknown as TargetHealthBar };
  };

  it("finds the wall a target names, and none for a switch or a wall the map lacks", () => {
    const walls = [wall(350)];
    expect(targetWall("breakable-cracked-wall", walls)).toBe(walls[0]);
    expect(targetWall("switch-lever", walls)).toBeUndefined();
    expect(targetWall("breakable-elsewhere", walls)).toBeUndefined();
    expect(targetWall(undefined, walls)).toBeUndefined();
    expect(targetWall("breakable-cracked-wall", [])).toBeUndefined();
  });

  it("finds no wall once it has fallen, so the frame shows no target (#3476)", () => {
    expect(targetWall("breakable-cracked-wall", [wall(0)])).toBeUndefined();
    expect(targetWall("breakable-cracked-wall", [wall(1)])).toBeDefined();
  });

  it("rounds as a body's does: full is 100%, a sliver never 0%", () => {
    expect(wallHealthPercent(wall(700))).toBe(100);
    expect(wallHealthPercent(wall(1))).toBe(1);
    expect(wallHealthPercent(wall(0))).toBe(0);
  });

  it("shows 350/700 as a half-full neutral bar labelled 50%, no pips", () => {
    const { parts, hud } = frame();
    renderWallHealth(hud, wall(350));
    expect(parts.targetHealthFill.style.getPropertyValue("width")).toBe("50%");
    expect(parts.targetHealthText.textContent).toBe("50%");
    expect(parts.targetHealth.classes.has("is-wall")).toBe(true);
    expect(parts.targetHealth.classes.has("is-dead")).toBe(false);
    expect(parts.targetHealthPips.hidden).toBe(true);
  });

  it("shows a crumbled wall as an empty is-dead bar", () => {
    const { parts, hud } = frame();
    renderWallHealth(hud, wall(0));
    expect(parts.targetHealthFill.style.getPropertyValue("width")).toBe("0%");
    expect(parts.targetHealthText.textContent).toBe("0%");
    expect(parts.targetHealth.classes.has("is-dead")).toBe(true);
  });
});

describe("renderTargetSignet (#2819)", () => {
  const frame = () => ({
    targetSignet: { hidden: true, src: "" } as HTMLImageElement,
    targetSignetShown: undefined as number | undefined,
  });

  it("shows a player's signet, and none for a bot", () => {
    const hud = frame();
    renderTargetSignet(hud, 5);
    expect(hud.targetSignet.hidden).toBe(false);
    expect(hud.targetSignet.src).toBe(signetUrl(5, 14));
    const bot = frame();
    renderTargetSignet(bot, undefined);
    expect(bot.targetSignet.hidden).toBe(true);
  });

  it("clears when the target changes to one without a signet", () => {
    const hud = frame();
    renderTargetSignet(hud, 5);
    renderTargetSignet(hud, undefined);
    expect(hud.targetSignet.hidden).toBe(true);
  });

  it("touches nothing while the signet is the same", () => {
    const hud = frame();
    renderTargetSignet(hud, 5);
    hud.targetSignet.src = "untouched";
    renderTargetSignet(hud, 5);
    expect(hud.targetSignet.src).toBe("untouched");
  });
});

describe("carrierLines (#1226)", () => {
  it("carries the carrier's signet, none once dropped or for a bot (#2819)", () => {
    const players = [player({ sessionId: "c", signet: 4 }), player({ sessionId: "b" })];
    const line = (carrierId: string) =>
      carrierLines(
        { flags: [{ team: 0, place: { kind: "carried", carrierId } }], relics: [], players },
        0,
      )[0]?.signet;
    expect(line("c")).toBe(4);
    expect(line("b")).toBeUndefined();
    expect(
      carrierLines(
        {
          flags: [{ team: 0, place: { kind: "ground", position: { x: 0, y: 0 }, layer: 0 } }],
          relics: [],
          players,
        },
        0,
      )[0]?.signet,
    ).toBeUndefined();
  });

  const players = [
    player({ sessionId: "me", name: "Mhenlo", team: 0 }),
    player({ sessionId: "foe", name: "Cynn", team: 1 }),
  ];

  it("names each flag's carrier, yours first, and a dropped one; none at home", () => {
    const carried = (team: number, carrierId: string) => ({
      team,
      place: { kind: "carried" as const, carrierId },
    });
    const flags = [carried(1, "me"), carried(0, "foe")];
    expect(carrierLines({ flags, relics: [], players }, 0)).toEqual([
      { team: 0, text: "⚑ Cynn" },
      { team: 1, text: "⚑ Mhenlo" },
    ]);
    expect(carrierLines({ flags, relics: [], players }, 1)).toEqual([
      { team: 1, text: "⚑ Mhenlo" },
      { team: 0, text: "⚑ Cynn" },
    ]);
    expect(
      carrierLines(
        {
          flags: [
            { team: 0, place: { kind: "ground", position: { x: 1, y: 2 }, layer: 0 } },
            { team: 1, place: { kind: "spawn" } },
          ],
          relics: [],
          players,
        },
        0,
      ),
    ).toEqual([{ team: 0, text: `⚑ ${t("hud.carrierDropped")}` }]);
    expect(
      carrierLines({ flags: [{ team: 1, place: { kind: "stand" } }], relics: [], players }, 0),
    ).toEqual([]);
  });

  it("shows where each relic is in the flags' slot, at base too, yours first (#1374)", () => {
    const relics = [
      { team: 0, place: { kind: "spawn" as const } },
      { team: 1, place: { kind: "carried" as const, carrierId: "foe" } },
    ];
    expect(carrierLines({ flags: [], relics, players }, 1)).toEqual([
      { team: 1, text: "✦ Cynn" },
      { team: 0, text: `✦ ${t("hud.carrierAtBase")}` },
    ]);
    const lying = [
      { team: 0, place: { kind: "ground" as const, position: { x: 1, y: 2 }, layer: 0 } },
    ];
    expect(carrierLines({ flags: [], relics: lying, players }, 0)).toEqual([
      { team: 0, text: `✦ ${t("hud.carrierDropped")}` },
    ]);
  });

  it("reads a carrier no longer in the snapshot as dropped", () => {
    const flags = [{ team: 0, place: { kind: "carried" as const, carrierId: "gone" } }];
    expect(carrierLines({ flags, relics: [], players }, 0)).toEqual([
      { team: 0, text: `⚑ ${t("hud.carrierDropped")}` },
    ]);
  });
});

describe("objectiveScoreToast in a Relic Run (#1387)", () => {
  const relics = [{ team: 0, place: { kind: "spawn" as const } }];
  const score = (scoreTeam0: number, scoreTeam1: number) => ({
    score: [scoreTeam0, scoreTeam1],
    relics,
    altar: undefined,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
  });
  const ours = { text: t("hud.relicScoredOurs"), side: "ours" };
  const theirs = { text: t("hud.relicScoredTheirs"), side: "theirs" };
  const toast = (
    before: Parameters<typeof objectiveScoreToast>[0],
    after: Parameters<typeof objectiveScoreToast>[1],
    selfTeam: number | undefined,
  ) => objectiveScoreToast(before, after, selfTeam, "relic-run");

  it("toasts your side's point as ours and the foe's as theirs", () => {
    expect(toast(score(0, 0), score(1, 0), 0)).toEqual(ours);
    expect(toast(score(0, 0), score(1, 0), 1)).toEqual(theirs);
    expect(toast(score(2, 3), score(2, 4), 1)).toEqual(ours);
    expect(toast(score(2, 3), score(2, 4), 0)).toEqual(theirs);
  });

  it("reads a spectator's side as team 0's", () => {
    expect(toast(score(0, 0), score(1, 0), undefined)).toEqual(ours);
    expect(toast(score(0, 0), score(0, 1), undefined)).toEqual(theirs);
  });

  it("toasts two points missed between frames once", () => {
    expect(toast(score(1, 0), score(3, 0), 0)).toEqual(ours);
    // Both sides scored meanwhile: yours is the one toast.
    expect(toast(score(1, 1), score(2, 2), 1)).toEqual(ours);
  });

  it("says nothing without a score, on the first snapshot, or outside a Relic Run", () => {
    expect(toast(score(1, 1), score(1, 1), 0)).toBeUndefined();
    expect(toast(undefined, score(1, 0), 0)).toBeUndefined();
    // A kill-count match raises the score too, silently.
    expect(objectiveScoreToast(score(4, 0), score(5, 0), 0, "kill-count")).toBeUndefined();
  });

  it("says nothing on a mid-match rejoin, whose first frame follows the 0-0 placeholder", () => {
    const placeholder = {
      score: [0, 0],
      relics: [],
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      teleports: [],
      breakables: [],
      decks: [],
      lifts: [],
    };
    expect(toast(placeholder, score(2, 1), 0)).toBeUndefined();
  });
});

describe("objectiveScoreToast in King of the Hill (#1399)", () => {
  const altar = { x: 0, y: 0 };
  const score = (scoreTeam0: number, scoreTeam1: number) => ({
    score: [scoreTeam0, scoreTeam1],
    relics: [],
    altar,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
  });
  const ours = { text: t("hud.altarPointOurs"), side: "ours" };
  const theirs = { text: t("hud.altarPointTheirs"), side: "theirs" };
  const toast = (
    before: Parameters<typeof objectiveScoreToast>[0],
    after: Parameters<typeof objectiveScoreToast>[1],
    selfTeam: number | undefined,
  ) => objectiveScoreToast(before, after, selfTeam, "king-of-the-hill");

  it("toasts your side's point as ours and the foe's as theirs", () => {
    expect(toast(score(0, 0), score(1, 0), 0)).toEqual(ours);
    expect(toast(score(0, 0), score(1, 0), 1)).toEqual(theirs);
    expect(toast(score(2, 3), score(2, 4), 1)).toEqual(ours);
    expect(toast(score(2, 3), score(2, 4), 0)).toEqual(theirs);
  });

  it("reads a spectator's side as team 0's", () => {
    expect(toast(score(0, 0), score(1, 0), undefined)).toEqual(ours);
    expect(toast(score(0, 0), score(0, 1), undefined)).toEqual(theirs);
  });

  it("toasts two points between frames once", () => {
    expect(toast(score(1, 0), score(3, 0), 0)).toEqual(ours);
  });

  it("says nothing without a point, on the first snapshot, or after the placeholder", () => {
    expect(toast(score(1, 1), score(1, 1), 0)).toBeUndefined();
    expect(toast(undefined, score(1, 0), 0)).toBeUndefined();
    const placeholder = {
      score: [0, 0],
      relics: [],
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      teleports: [],
      breakables: [],
      decks: [],
      lifts: [],
    };
    expect(toast(placeholder, score(2, 1), 0)).toBeUndefined();
  });

  it("stays silent in Kill Count and Annihilation", () => {
    expect(objectiveScoreToast(score(4, 0), score(5, 0), 0, "kill-count")).toBeUndefined();
    expect(objectiveScoreToast(score(4, 0), score(5, 0), 0, "annihilation")).toBeUndefined();
  });
});

describe("objectiveScoreToast in Capture Points (#1408)", () => {
  const shrines = [
    { position: { x: 0, y: 0 }, layer: 0, owner: 0, capturer: null, progress: 1, contested: [] },
    { position: { x: 9, y: 0 }, layer: 0, owner: 1, capturer: null, progress: 1, contested: [] },
  ];
  const score = (scoreTeam0: number, scoreTeam1: number) => ({
    score: [scoreTeam0, scoreTeam1],
    relics: [],
    altar: undefined,
    capturePoints: shrines,
  });
  const toast = (
    before: Parameters<typeof objectiveScoreToast>[0],
    after: Parameters<typeof objectiveScoreToast>[1],
    selfTeam: number | undefined,
  ) => objectiveScoreToast(before, after, selfTeam, "capture-points");

  it("counts your side's points as ours and the foe's as theirs", () => {
    expect(toast(score(0, 0), score(2, 0), 0)).toEqual({
      text: t("hud.shrinesOurs", { ours: 2 }),
      side: "ours",
    });
    expect(toast(score(0, 0), score(2, 0), 1)).toEqual({
      text: t("hud.shrinesTheirs", { theirs: 2 }),
      side: "theirs",
    });
    expect(toast(score(4, 3), score(4, 4), 1)).toEqual({
      text: t("hud.shrinesOurs", { ours: 1 }),
      side: "ours",
    });
  });

  it("toasts a tick where both sides score once, sounding for whoever gained more", () => {
    expect(toast(score(0, 0), score(3, 2), 0)).toEqual({
      text: t("hud.shrinesBoth", { ours: 3, theirs: 2 }),
      side: "ours",
    });
    expect(toast(score(0, 0), score(2, 2), 1)).toEqual({
      text: t("hud.shrinesBoth", { ours: 2, theirs: 2 }),
      side: "ours",
    });
    expect(toast(score(0, 0), score(3, 1), 1)).toEqual({
      text: t("hud.shrinesBoth", { ours: 1, theirs: 3 }),
      side: "theirs",
    });
  });

  it("reads a spectator's side as team 0's", () => {
    expect(toast(score(0, 0), score(1, 2), undefined)).toEqual({
      text: t("hud.shrinesBoth", { ours: 1, theirs: 2 }),
      side: "theirs",
    });
  });

  it("sums two ticks missed between frames", () => {
    expect(toast(score(2, 0), score(6, 0), 0)).toEqual({
      text: t("hud.shrinesOurs", { ours: 4 }),
      side: "ours",
    });
  });

  it("says nothing without a point, on the first snapshot, or after the placeholder", () => {
    expect(toast(score(1, 1), score(1, 1), 0)).toBeUndefined();
    expect(toast(undefined, score(1, 0), 0)).toBeUndefined();
    const placeholder = { ...score(0, 0), capturePoints: [] };
    expect(toast(placeholder, score(2, 1), 0)).toBeUndefined();
  });
});

describe("standBoostToast (#1226)", () => {
  /** A snapshot's stand at a match time. */
  const at = (elapsedSeconds: number, holder: number | undefined, heldSeconds: number) => ({
    elapsedSeconds,
    stand: { holder, heldSeconds },
  });

  it("toasts the boost to its side and the foe's, once, as the count starts again", () => {
    expect(standBoostToast(at(200, 0, 119.95), at(200.05, 0, 0), 0)).toEqual({
      text: t("hud.moraleBoostOurs", { percent: 10 }),
      side: "ours",
    });
    expect(standBoostToast(at(200, 0, 119.95), at(200.05, 0, 0), 1)).toEqual({
      text: t("hud.moraleBoostTheirs"),
      side: "theirs",
    });
    expect(standBoostToast(at(200, 1, 119.9), at(200.2, 1, 0.1), undefined)).toEqual({
      text: t("hud.moraleBoostTheirs"),
      side: "theirs",
    });
    // Frames missed across it: still the boost.
    expect(standBoostToast(at(200, 0, 110), at(215, 0, 5), 0)).toEqual({
      text: t("hud.moraleBoostOurs", { percent: 10 }),
      side: "ours",
    });
    expect(standBoostToast(at(200.05, 0, 0), at(200.1, 0, 0.05), 0)).toBeUndefined();
  });

  it("says nothing for a lose and retake between two snapshots", () => {
    // Lost at 50 s held, retaken: the count restarts short of a boost.
    expect(standBoostToast(at(200, 0, 50), at(210, 0, 3), 0)).toBeUndefined();
    // A reconnect after 30 s away, the stand retaken meanwhile.
    expect(standBoostToast(at(200, 0, 100), at(230, 0, 25), 0)).toBeUndefined();
  });

  it("says nothing for a taking, a loss or no stand", () => {
    expect(standBoostToast(at(0, undefined, 0), at(1, 0, 0), 0)).toBeUndefined();
    expect(standBoostToast(at(0, 1, 50), at(1, 0, 0), 0)).toBeUndefined();
    expect(standBoostToast(at(0, 0, 50), at(1, undefined, 0), 0)).toBeUndefined();
    expect(standBoostToast(undefined, at(1, 0, 0), 0)).toBeUndefined();
    expect(
      standBoostToast({ elapsedSeconds: 0, stand: undefined }, at(1, 0, 0), 0),
    ).toBeUndefined();
  });
});

describe("carriedBundle (#1225, #1374)", () => {
  const match = (
    flags: MatchSnapshot["flags"],
    relics: MatchSnapshot["relics"] = [],
  ): MatchSnapshot => ({
    selfSessionId: "me",
    players: [],
    score: [0, 0],
    elapsedSeconds: 0,
    phase: "active",
    preMatch: null,
    winningTeam: undefined,
    endReason: undefined,
    projectiles: [],
    groundEffects: [],
    traps: [],
    flags,
    stand: { holder: undefined, heldSeconds: 0 },
    aggression: [],
    relics,
    altar: undefined,
    altarHolder: undefined,
    altarHeldSeconds: 0,
    capturePoints: [],
    gates: [],
    switches: [],
    teleports: [],
    breakables: [],
    decks: [],
    lifts: [],
    summary: undefined,
    chart: undefined,
  });

  it("shows the Drop button only to the flag's carrier", () => {
    const carried = match([{ team: 0, place: { kind: "carried", carrierId: "me" } }]);
    expect(carriedBundle(carried, "me")).toBe("flag");
    expect(carriedBundle(carried, "ally")).toBeUndefined();
    expect(carriedBundle(match([{ team: 0, place: { kind: "spawn" } }]), "me")).toBeUndefined();
    expect(carriedBundle(match([]), "me")).toBeUndefined();
  });

  it("names a relic for its carrier's Drop button (#1374)", () => {
    const carried = match([], [{ team: 1, place: { kind: "carried", carrierId: "me" } }]);
    expect(carriedBundle(carried, "me")).toBe("relic");
    expect(carriedBundle(carried, "ally")).toBeUndefined();
  });

  it("shows the Drop button to a Ritualist holding ashes, named for them (#1434)", () => {
    const status = (id: StatusId): StatusSnapshot => ({
      id,
      endsAt: 10,
      durationSeconds: 51,
      casterId: "me",
    });
    const holding = {
      ...match([]),
      players: [
        player({ sessionId: "me", statuses: [status("blind-was-mingson")] }),
        player({ sessionId: "ally", statuses: [status("regeneration")] }),
      ],
    };
    expect(carriedBundle(holding, "me")).toBe("ashes");
    expect(carriedBundle(holding, "ally")).toBeUndefined();
  });

  it("starts hidden", () => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const hud = createHud(
      new FakeNode() as unknown as HTMLElement,
      () => undefined,
      () => undefined,
      () => undefined,
    );
    vi.unstubAllGlobals();
    expect(hud.dropBundle.hidden).toBe(true);
  });

  it("folds the match's buttons into ☰'s list, in its order, shut (#3923)", () => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const hud = createHud(
      new FakeNode() as unknown as HTMLElement,
      () => undefined,
      () => undefined,
      () => undefined,
    );
    vi.unstubAllGlobals();
    const controls = hud.controls as unknown as FakeNode;
    const menu = hud.menu as unknown as FakeNode;
    expect(controls.children).toEqual([hud.menuToggle, hud.menu]);
    expect(menu.hidden).toBe(true);
    expect(menu.children.map((row) => row.className)).toEqual([
      "hud-leave-queue",
      "hud-leave",
      "hud-mute",
      "hud-help",
      "hud-options",
      "hud-fullscreen",
      "hud-music",
    ]);
    expect(menu.children).toEqual([
      hud.leaveQueue,
      hud.leave,
      hud.mute,
      hud.help,
      hud.options,
      hud.fullscreen,
      hud.music,
    ]);
  });

  it("shows the scoreboard and carriers, unless told not to, as the tutorial does (#3221)", () => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const make = (inMatch?: boolean): HudElements =>
      createHud(
        new FakeNode() as unknown as HTMLElement,
        () => undefined,
        () => undefined,
        () => undefined,
        inMatch,
      );
    const ordinary = make();
    const tutorial = make(false);
    vi.unstubAllGlobals();
    expect(ordinary.scoreboard.hidden).toBe(false);
    expect(tutorial.scoreboard.hidden).toBe(true);
    // #4631: the tutorial's relic is carried, but no Relic Run to report.
    expect(ordinary.carriers.hidden).toBe(false);
    expect(tutorial.carriers.hidden).toBe(true);
    // QA (#3222): an empty frame covered the teleporter's pad.
    expect(ordinary.showsNoTarget).toBe(true);
    expect(tutorial.showsNoTarget).toBe(false);
  });
});

describe("moraleLabel (#843)", () => {
  it("shows the death penalty and a boost as GW1 does, and nothing at 0", () => {
    expect(moraleLabel(-15)).toBe("−15%");
    expect(moraleLabel(-60)).toBe("−60%");
    expect(moraleLabel(10)).toBe("+10%");
    expect(moraleLabel(0)).toBeUndefined();
  });
});

describe("lostHealthPercent (#764)", () => {
  const deepWound = [
    { id: "deep-wound", endsAt: 20, durationSeconds: 20, casterId: "foe" },
  ] as const;

  it("greys the share of the bar a deep wound took", () => {
    expect(lostHealthPercent(player({}))).toBe(0);
    expect(lostHealthPercent(player({ health: 384, statuses: deepWound }))).toBe(20);
    expect(lostHealthPercent(player({ maxHealth: 600, statuses: deepWound }))).toBeCloseTo(
      16.667,
      2,
    );
  });

  it("greys nothing on a corpse", () => {
    expect(lostHealthPercent(player({ health: 0, dead: true, statuses: deepWound }))).toBe(0);
  });

  it("draws the band on every bar, not only a corpse's (#805)", () => {
    // Node has no layout to measure, so read the rule itself: comments
    // out, every selector that styles the band is the band alone.
    const css = fs
      .readFileSync(fileURLToPath(new URL("../styles.css", import.meta.url)), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const selectors = [...css.matchAll(/([^{}]*\.hud-bar-lost[^{}]*)\{/g)].map((match) =>
      (match[1] ?? "").trim(),
    );
    expect(selectors).toEqual([".hud-bar-lost"]);
  });
});

describe("targetHealthLabel (#484)", () => {
  it("shows a foe's percentage alone", () => {
    expect(targetHealthLabel(player({ health: 412 }), 0)).toBe("85%");
    expect(targetHealthLabel(player({ health: 412 }), undefined)).toBe("85%");
  });

  it("adds the hit points for an ally or yourself", () => {
    expect(targetHealthLabel(player({ health: 412 }), 1)).toBe("85% · 412 / 480");
  });

  it("says dead", () => {
    expect(targetHealthLabel(player({ health: 0, dead: true }), 0)).toBe(
      `0% · ${t("hud.targetDead")}`,
    );
  });
});

describe("targetCast (#484)", () => {
  const casting = (castRemaining: number): PlayerSnapshot =>
    player({ castingSkillId: "ranger.troll-unguent", castRemaining, castTotal: 3 });

  it("names the skill and fills from 0 to 1 as the cast runs", () => {
    expect(targetCast(casting(3))).toEqual({
      skillId: "ranger.troll-unguent",
      name: "Troll Unguent",
      progress: 0,
    });
    expect(targetCast(casting(1.5))?.progress).toBe(0.5);
    expect(targetCast(casting(0))?.progress).toBe(1);
  });

  it("shows an unknown skill by its id, with no badge", () => {
    expect(
      targetCast(player({ castingSkillId: "mystery.skill", castRemaining: 1, castTotal: 2 })),
    ).toEqual({ skillId: "mystery.skill", name: "mystery.skill", progress: 0.5 });
  });

  it("is nothing while not casting, or for an instant skill", () => {
    expect(targetCast(player({}))).toBeUndefined();
    expect(
      targetCast(
        player({ castingSkillId: "ranger.troll-unguent", castRemaining: 0, castTotal: 0 }),
      ),
    ).toBeUndefined();
  });
});

describe("castRowSkill (#727)", () => {
  it("gives the skill's icon, type badge and name", () => {
    const skill = castRowSkill("ranger.troll-unguent");
    expect(skill.icon).toBe("/icons/skill/ranger.troll-unguent.svg");
    expect(skill.badgeHtml).toContain("skill-type-badge");
    expect(skill.name).toBe("Troll Unguent");
  });

  it("shows an unknown skill on the bare plate, with no badge, by its id", () => {
    expect(castRowSkill("mystery.skill")).toEqual({
      icon: "/icons/skill/unknown.svg",
      badgeHtml: "",
      name: "mystery.skill",
    });
  });
});

describe("formatClock", () => {
  it("formats seconds as m:ss", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(9)).toBe("0:09");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(600)).toBe("10:00");
  });

  it("floors fractional seconds rather than showing a jittery decimal", () => {
    expect(formatClock(59.9)).toBe("0:59");
  });

  it("never shows a negative clock", () => {
    expect(formatClock(-5)).toBe("0:00");
  });
});

describe("enemyPips (#881)", () => {
  const players = [
    player({ sessionId: "a", name: "Ally", team: 0 }),
    player({ sessionId: "f1", name: "Foe", team: 1 }),
    player({ sessionId: "f2", name: "Fallen", team: 1, dead: true }),
    player({ sessionId: "b", name: "Buddy", team: 0, dead: true }),
  ];

  it("holds every foe in snapshot order, the dead hollow", () => {
    expect(enemyPips(players, 0)).toEqual([
      { name: "Foe", team: 1, dead: false },
      { name: "Fallen", team: 1, dead: true },
    ]);
    expect(enemyPips(players, 1)).toEqual([
      { name: "Ally", team: 0, dead: false },
      { name: "Buddy", team: 0, dead: true },
    ]);
  });

  it("carries a foe's signet, for the name on hover (#3232)", () => {
    const keyed = player({ sessionId: "k", name: "Keyed", team: 1, signet: 7 });
    expect(enemyPips([keyed], 0)).toEqual([{ name: "Keyed", team: 1, dead: false, signet: 7 }]);
  });

  it("groups two foe teams, each in snapshot order (#2684)", () => {
    const yellow = player({ sessionId: "y", name: "Yellow", team: 2 });
    expect(enemyPips([yellow, ...players], 0).map((pip) => pip.name)).toEqual([
      "Foe",
      "Fallen",
      "Yellow",
    ]);
  });

  it("gives a spectator every player, grouped by team", () => {
    expect(enemyPips(players, undefined).map((pip) => pip.name)).toEqual([
      "Ally",
      "Buddy",
      "Foe",
      "Fallen",
    ]);
  });

  it("has no pip for a creature (#1052)", () => {
    const minion = player({
      sessionId: "f1/c1",
      team: 1,
      creature: {
        ownerId: "f1",
        kind: "minion",
        look: "bone-minion",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
      },
    });
    expect(enemyPips([...players, minion], 0)).toEqual(enemyPips(players, 0));
  });

  it("has no pip for a seat nobody is in", () => {
    expect(enemyPips([player({ sessionId: "a", team: 0 })], 0)).toEqual([]);
  });
});

/** The scoreboard's match with these kills, no stand and no aggression. */
function board(team0: number, team1: number): ScoreboardMatch {
  return {
    phase: "active",
    score: [team0, team1],
    stand: undefined,
    aggression: [],
    altarHolder: undefined,
    altarHeldSeconds: 0,
  };
}

describe("scoreboardText (#881)", () => {
  const players = [
    player({ sessionId: "a", team: 0 }),
    player({ sessionId: "b", team: 0 }),
    player({ sessionId: "c", team: 1 }),
    player({ sessionId: "d", team: 1, dead: true }),
  ];

  it("counts the living per side, your own first, beside the clock", () => {
    expect(scoreboardText(players, 0, 42, null, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 0:42`,
    );
    expect(scoreboardText(players, 1, 42, null, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 1, theirs: 2 })} · 0:42`,
    );
  });

  it("shows each of three teams, your own first, the others in order (#2684)", () => {
    const three = [...players, player({ sessionId: "e", team: 2 })];
    const scores = { ...board(0, 0), score: [3, 5, 7] };
    expect(scoreboardText(three, 1, 42, null, "annihilation", scores)).toBe(
      `${t("hud.versusThree", { ours: 1, first: 2, second: 1 })} · 0:42`,
    );
    expect(scoreboardText(three, 2, 42, null, "kill-count", scores)).toBe("7 – 3 – 5 · 0:42");
    expect(scoreboardText(three, undefined, 42, null, "kill-count", scores)).toBe(
      "3 – 5 – 7 · 0:42",
    );
  });

  it("counts no creature, alive or not (#1052)", () => {
    const minion = (sessionId: string, team: number) =>
      player({
        sessionId,
        team,
        creature: {
          ownerId: "a",
          kind: "minion",
          look: "bone-minion",
          mode: null,
          armedAttack: null,
          leaderId: null,
          auraRadius: null,
        },
      });
    expect(
      scoreboardText(
        [...players, minion("a/c1", 0), minion("c/c1", 1)],
        0,
        42,
        null,
        "annihilation",
        board(0, 0),
      ),
    ).toBe(`${t("hud.versus", { ours: 2, theirs: 1 })} · 0:42`);
  });

  it("reads team 1 first for a spectator", () => {
    expect(scoreboardText(players, undefined, 432, null, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 7:12`,
    );
  });

  it("counts down from the match's limit, reading 0:00 only once time is out (#476)", () => {
    expect(scoreboardText(players, 0, 0, 180, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 3:00`,
    );
    expect(scoreboardText(players, 0, 42.5, 180, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 2:18`,
    );
    expect(scoreboardText(players, 0, 179.5, 180, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 0:01`,
    );
    expect(scoreboardText(players, 0, 181, 180, "annihilation", board(0, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 0:00`,
    );
  });

  it("counts the living, not the score, in Annihilation", () => {
    expect(scoreboardText(players, 0, 42, null, "annihilation", board(4, 0))).toBe(
      `${t("hud.versus", { ours: 2, theirs: 1 })} · 0:42`,
    );
  });

  describe("on a Priest Annihilation map (#1199)", () => {
    const priest = (team: number, dead = false) =>
      player({
        sessionId: `priest-${String(team)}`,
        team,
        dead,
        creature: {
          ownerId: null,
          kind: "priest",
          look: "priest",
          mode: null,
          armedAttack: null,
          leaderId: null,
          auraRadius: null,
        },
      });
    const priests = (dead0: boolean, dead1: boolean) => [
      ...players,
      priest(0, dead0),
      priest(1, dead1),
    ];

    it("counts the living, not the priests, then each priest and the next raise", () => {
      expect(
        scoreboardText(priests(false, false), 0, 73, 720, "priest-annihilation", board(0, 0)),
      ).toBe(
        `${t("hud.versus", { ours: 2, theirs: 1 })} · ✚ ✚ · ${t("hud.raise", { clock: "0:47" })} · 10:47`,
      );
    });

    it("strikes out a dead priest, your own side's first", () => {
      expect(
        scoreboardParts(priests(false, true), 0, 73, 720, "priest-annihilation", board(0, 0)),
      ).toContainEqual({ kind: "priest", team: 1, alive: false });
      expect(
        scoreboardParts(
          priests(false, true),
          1,
          73,
          720,
          "priest-annihilation",
          board(0, 0),
        ).filter((part) => part.kind === "priest"),
      ).toEqual([
        { kind: "priest", team: 1, alive: false },
        { kind: "priest", team: 0, alive: true },
      ]);
    });

    it("reads raise — once both priests are dead", () => {
      expect(
        scoreboardText(priests(true, true), 0, 73, 720, "priest-annihilation", board(0, 0)),
      ).toBe(`${t("hud.versus", { ours: 2, theirs: 1 })} · ✚ ✚ · raise — · 10:47`);
    });

    it("counts down to the next wave, every 2 minutes of match clock", () => {
      const raise = (elapsed: number) =>
        scoreboardParts(
          priests(false, false),
          0,
          elapsed,
          720,
          "priest-annihilation",
          board(0, 0),
        ).find((part) => part.kind === "raise");
      expect(raise(0)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "2:00" }),
        soon: false,
      });
      expect(raise(119)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "0:01" }),
        soon: true,
      });
      expect(raise(120)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "2:00" }),
        soon: false,
      });
      expect(raise(121)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "1:59" }),
        soon: false,
      });
      expect(raise(114.5)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "0:06" }),
        soon: false,
      });
      expect(raise(115)).toEqual({
        kind: "raise",
        text: t("hud.raise", { clock: "0:05" }),
        soon: true,
      });
    });

    it("drops the raise once time is out", () => {
      expect(
        scoreboardText(priests(false, false), 0, 720, 720, "priest-annihilation", board(0, 0)),
      ).toBe(`${t("hud.versus", { ours: 2, theirs: 1 })} · ✚ ✚ · 0:00`);
    });

    it("leaves the other modes' scoreboards without priests", () => {
      expect(scoreboardText(priests(false, false), 0, 42, null, "annihilation", board(0, 0))).toBe(
        `${t("hud.versus", { ours: 2, theirs: 1 })} · 0:42`,
      );
    });
  });

  it("counts each team's kills in Kill Count, your own first (#1200)", () => {
    expect(scoreboardText(players, 0, 35, 180, "kill-count", board(4, 0))).toBe("4 – 0 · 2:25");
    expect(scoreboardText(players, 1, 35, 180, "kill-count", board(4, 0))).toBe("0 – 4 · 2:25");
  });

  it("counts each team's relic points in a Relic Run, your own first (#1374)", () => {
    expect(scoreboardText(players, 0, 80, 480, "relic-run", board(2, 1))).toBe("2 – 1 · 6:40");
    expect(scoreboardText(players, 1, 80, 480, "relic-run", board(2, 1))).toBe("1 – 2 · 6:40");
  });

  it("reads team 1's kills first for a spectator, and 0 – 0 before any (#1200)", () => {
    expect(scoreboardText(players, undefined, 35, 180, "kill-count", board(4, 1))).toBe(
      "4 – 1 · 2:25",
    );
    expect(scoreboardText(players, 0, 0, 180, "kill-count", board(0, 0))).toBe("0 – 0 · 3:00");
  });

  it("reads sudden death for a clock while a tied Kill Count plays on past its time (#4069)", () => {
    const sudden = `3 – 3 · ${t("hud.suddenDeath")}`;
    expect(scoreboardText(players, 0, 180, 180, "kill-count", board(3, 3))).toBe(sudden);
    expect(scoreboardText(players, 0, 241.5, 180, "kill-count", board(3, 3))).toBe(sudden);
    const over = { ...board(4, 3), phase: "finished" as const };
    expect(scoreboardText(players, 0, 180, 180, "kill-count", over)).toBe("4 – 3 · 0:00");
    // A Relic Run has no sudden death: its clock stops at 0:00.
    expect(scoreboardText(players, 0, 480, 480, "relic-run", board(2, 2))).toBe("2 – 2 · 0:00");
  });
});

describe("the Guild Battle scoreboard (#1226)", () => {
  const lord = (team: number, health: number, dead = false) =>
    player({
      sessionId: `guild-lord/${String(team)}`,
      team,
      health,
      maxHealth: 1000,
      dead,
      creature: {
        ownerId: null,
        kind: "guild-lord",
        look: "guild-lord",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
      },
    });
  const players = [
    player({ sessionId: "a", team: 0 }),
    player({ sessionId: "c", team: 1 }),
    lord(0, 829),
    lord(1, 640),
  ];
  const held = (
    holder: number | undefined,
    heldSeconds: number,
    aggression: number[] = [],
  ): ScoreboardMatch => ({
    ...board(0, 0),
    stand: { holder, heldSeconds },
    aggression,
  });
  const LIMIT = 28 * 60;

  it("reads both lords, the stand held to its boost, the wave and the clock, yours first", () => {
    expect(scoreboardText(players, 0, 73, LIMIT, "guild-battle", held(0, 48))).toBe(
      `${t("hud.lordPercent", { percent: 82 })} · 64% · ⚑ 1:12 · ${t("hud.raise", { clock: "0:47" })} · 26:47`,
    );
    expect(scoreboardText(players, 1, 73, LIMIT, "guild-battle", held(0, 48))).toBe(
      `${t("hud.lordPercent", { percent: 64 })} · 82% · ⚑ 1:12 · ${t("hud.raise", { clock: "0:47" })} · 26:47`,
    );
    // A spectator reads team 0 first.
    expect(scoreboardText(players, undefined, 73, LIMIT, "guild-battle", held(0, 48))).toBe(
      `${t("hud.lordPercent", { percent: 82 })} · 64% · ⚑ 1:12 · ${t("hud.raise", { clock: "0:47" })} · 26:47`,
    );
  });

  it("reads a stand held by nobody as a grey ⚑ —, and the holder's in its side's colour", () => {
    const parts = scoreboardParts(players, 0, 73, LIMIT, "guild-battle", held(undefined, 0));
    expect(parts).toContainEqual({ kind: "side", team: undefined, text: "⚑ —", dead: false });
    expect(scoreboardParts(players, 0, 73, LIMIT, "guild-battle", held(1, 0))).toContainEqual({
      kind: "side",
      team: 1,
      text: "⚑ 2:00",
      dead: false,
    });
  });

  it("reads a lord at 0.4% as 1%, and a dead one as 0%, struck out", () => {
    const parts = scoreboardParts(
      [...players.slice(0, 2), lord(0, 4), lord(1, 0, true)],
      0,
      73,
      LIMIT,
      "guild-battle",
      held(undefined, 0),
    );
    expect(parts.slice(0, 2)).toEqual([
      { kind: "side", team: 0, text: t("hud.lordPercent", { percent: 1 }), dead: false },
      { kind: "side", team: 1, text: "0%", dead: true },
    ]);
  });

  it("counts Capture Points' base wave down from a minute (#2845)", () => {
    const wave = (elapsed: number) =>
      scoreboardParts(players, 0, elapsed, 480, "capture-points", board(0, 0)).find(
        (part) => part.kind === "raise",
      );
    expect(wave(0)).toEqual({
      kind: "raise",
      text: t("hud.raise", { clock: "1:00" }),
      soon: false,
    });
    expect(wave(117)).toEqual({
      kind: "raise",
      text: t("hud.raise", { clock: "0:03" }),
      soon: true,
    });
  });

  it("ticks the shrines' wave with no priest, pulsing its last seconds", () => {
    const parts = scoreboardParts(players, 0, 117, LIMIT, "guild-battle", held(undefined, 0));
    expect(parts).toContainEqual({
      kind: "raise",
      text: t("hud.raise", { clock: "0:03" }),
      soon: true,
    });
  });

  it("adds each side's aggression, yours first, only in the last 3 minutes", () => {
    const aggression = [1240, 980];
    expect(
      scoreboardText(
        players,
        0,
        LIMIT - 181,
        LIMIT,
        "guild-battle",
        held(undefined, 0, aggression),
      ),
    ).not.toContain("agg");
    expect(
      scoreboardText(
        players,
        0,
        LIMIT - 180,
        LIMIT,
        "guild-battle",
        held(undefined, 0, aggression),
      ),
    ).toBe(
      `${t("hud.lordPercent", { percent: 82 })} · 64% · ⚑ — · ${t("hud.raise", { clock: "1:00" })} · ${t("hud.aggression", { ours: "1,240", theirs: "980" })} · 3:00`,
    );
    expect(
      scoreboardText(players, 1, LIMIT + 1, LIMIT, "guild-battle", held(undefined, 0, aggression)),
    ).toContain(`${t("hud.aggression", { ours: "980", theirs: "1,240" })} · 0:00`);
  });
});

describe("King of the Hill's scoreboard (#1377)", () => {
  const players = [player({ sessionId: "a", team: 0 }), player({ sessionId: "c", team: 1 })];

  it("reads the points, then the altar's holder and the time to its next point in the stand's slot", () => {
    const held = { ...board(2, 1), altarHolder: 1, altarHeldSeconds: 12.5 };
    expect(scoreboardText(players, 0, 80, 480, "king-of-the-hill", held)).toBe(
      "2 – 1 · ▲ 0:18 · 6:40",
    );
    expect(scoreboardParts(players, 1, 80, 480, "king-of-the-hill", held)).toContainEqual({
      kind: "side",
      team: 1,
      text: "▲ 0:18",
      dead: false,
    });
    expect(scoreboardParts(players, 0, 80, 480, "king-of-the-hill", board(0, 0))).toContainEqual({
      kind: "side",
      team: undefined,
      text: "▲ —",
      dead: false,
    });
  });
});

describe("describeOutcome", () => {
  it("reads as victory for the winning team's own players", () => {
    expect(describeOutcome(0, "score", 0, [])).toBe(t("hud.outcomeVictory"));
  });

  it("reads as defeat for the losing team's players", () => {
    expect(describeOutcome(0, "score", 1, [])).toBe(t("hud.outcomeDefeat"));
  });

  it("calls out a draw", () => {
    expect(describeOutcome(undefined, "time", 0, [])).toBe(
      t("hud.outcomeWithReason", { result: t("hud.outcomeDraw"), reason: t("hud.outcomeTime") }),
    );
  });

  it("notes when a match ended on the clock rather than on score", () => {
    expect(describeOutcome(1, "time", 1, [])).toBe(
      t("hud.outcomeWithReason", { result: t("hud.outcomeVictory"), reason: t("hud.outcomeTime") }),
    );
    expect(describeOutcome(1, "score", 1, [])).toBe(t("hud.outcomeVictory"));
  });

  it("notes a Kill Count won in sudden death (#4069)", () => {
    expect(describeOutcome(0, "sudden-death", 0, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeVictory"),
        reason: t("hud.outcomeSuddenDeath"),
      }),
    );
  });

  it("falls back to naming the team for a spectator with no team of their own", () => {
    expect(describeOutcome(1, "score", undefined, [])).toBe(t("hud.outcomeTeamWins", { team: 2 }));
  });

  it("reads an annihilation win plainly and a win at time as by morale (#846)", () => {
    expect(describeOutcome(0, "annihilation", 0, [])).toBe(t("hud.outcomeVictory"));
    expect(describeOutcome(0, "annihilation", 1, [])).toBe(t("hud.outcomeDefeat"));
    expect(describeOutcome(1, "morale", 1, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeVictory"),
        reason: t("hud.outcomeMorale"),
      }),
    );
    expect(describeOutcome(1, "morale", 0, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeDefeat"),
        reason: t("hud.outcomeMorale"),
      }),
    );
    expect(describeOutcome(1, "morale", undefined, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeTeamWins", { team: 2 }),
        reason: t("hud.outcomeMorale"),
      }),
    );
  });

  it("says why a Guild Battle ended: a lord slain, or aggression at time, both sides' (#1222, #1226)", () => {
    expect(describeOutcome(0, "guild-lord", 0, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeVictory"),
        reason: t("hud.outcomeGuildLord"),
      }),
    );
    expect(describeOutcome(0, "guild-lord", 1, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeDefeat"),
        reason: t("hud.outcomeGuildLord"),
      }),
    );
    expect(describeOutcome(1, "aggression", 1, [980, 1240])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeVictory"),
        reason: t("hud.outcomeAggression", { ours: "1,240", theirs: "980" }),
      }),
    );
    expect(describeOutcome(undefined, "guild-lord", 0, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeDefeat"),
        reason: t("hud.outcomeGuildLord"),
      }),
    );
    expect(describeOutcome(undefined, "aggression", 1, [500, 500])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeDefeat"),
        reason: t("hud.outcomeAggression", { ours: "500", theirs: "500" }),
      }),
    );
  });

  it("keeps a Guild Battle's line short enough for one line of the banner at 1100 px (#1226)", () => {
    // 1.8rem capitals spaced 0.15em are about 23 px each: 40 of them, 920 px.
    const lines = [0, 1, undefined].flatMap((winner) =>
      [0, 1, undefined].flatMap((self) => [
        describeOutcome(winner, "guild-lord", self, []),
        describeOutcome(winner, "aggression", self, [99_999, 99_999]),
      ]),
    );
    for (const line of lines) {
      expect(line.length, line).toBeLessThanOrEqual(40);
    }
  });

  it("calls an annihilation match nobody won a defeat for both teams, never a draw (#846)", () => {
    expect(describeOutcome(undefined, "annihilation", 0, [])).toBe(t("hud.outcomeDefeat"));
    expect(describeOutcome(undefined, "annihilation", 1, [])).toBe(t("hud.outcomeDefeat"));
    expect(describeOutcome(undefined, "morale", 0, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeDefeat"),
        reason: t("hud.outcomeMorale"),
      }),
    );
    expect(describeOutcome(undefined, "annihilation", undefined, [])).toBe(
      t("hud.outcomeNoWinner"),
    );
    expect(describeOutcome(undefined, "morale", undefined, [])).toBe(
      t("hud.outcomeWithReason", {
        result: t("hud.outcomeNoWinner"),
        reason: t("hud.outcomeMorale"),
      }),
    );
  });
});

describe("a Ghostly Hero's leader (#1377, #1419)", () => {
  const me = player({ sessionId: "me", name: "me", team: 0 });
  const names = new Map([
    ["me", "me"],
    ["ally", "Devona"],
  ]);
  const ghost = (team: number, leaderId: string | null): PlayerSnapshot =>
    player({
      sessionId: `ghost/${String(team)}`,
      name: "Ghostly Hero",
      team,
      creature: {
        ownerId: null,
        kind: "ghostly-hero",
        look: "ghostly-hero",
        mode: null,
        armedAttack: null,
        leaderId,
        auraRadius: null,
      },
    });
  /** A snapshot of both teams' ghosts, team 0's following `ours` and team 1's `theirs`. */
  const ghosts = (ours: string | null, theirs: string | null = null) => ({
    players: [me, ghost(0, ours), ghost(1, theirs)],
  });
  const toast = (
    before: ReturnType<typeof ghosts> | undefined,
    after: ReturnType<typeof ghosts>,
    selfTeam: number | undefined = 0,
  ) => ghostLeaderToast(before, after, "me", selfTeam, names);

  describe("ghostLeaderLabel", () => {
    it("says whom your team's ghost follows, or that it stays", () => {
      expect(ghostLeaderLabel(me, ghost(0, "me"), names)).toBe(
        t("hud.ghostFollows", { leader: t("hud.leaderYou") }),
      );
      expect(ghostLeaderLabel(me, ghost(0, "ally"), names)).toBe(
        t("hud.ghostFollows", { leader: "Devona" }),
      );
      expect(ghostLeaderLabel(me, ghost(0, null), names)).toBe(t("hud.ghostStays"));
    });

    it("says nothing of the foe's ghost, a dead one, or any other target", () => {
      expect(ghostLeaderLabel(me, ghost(1, "foe"), names)).toBeUndefined();
      expect(ghostLeaderLabel(me, { ...ghost(0, "me"), dead: true }, names)).toBeUndefined();
      expect(ghostLeaderLabel(me, player({ team: 0 }), names)).toBeUndefined();
      expect(ghostLeaderLabel(me, undefined, names)).toBeUndefined();
    });
  });

  describe("ghostLeaderToast", () => {
    it("toasts whom your team's ghost now follows, or that it stays", () => {
      expect(toast(ghosts(null), ghosts("me"))).toEqual({
        key: "hud.ghostNameFollows",
        params: { name: "Ghostly Hero", leader: t("hud.leaderYou") },
      });
      expect(toast(ghosts(null), ghosts("ally"))).toEqual({
        key: "hud.ghostNameFollows",
        params: { name: "Ghostly Hero", leader: { name: "Devona", signet: undefined } },
      });
      expect(toast(ghosts("me"), ghosts(null))).toEqual({
        key: "hud.ghostNameStays",
        params: { name: "Ghostly Hero" },
      });
    });

    it("toasts a leader handed from one ally to another once, as the new one", () => {
      expect(toast(ghosts("ally"), ghosts("me"))).toEqual({
        key: "hud.ghostNameFollows",
        params: { name: "Ghostly Hero", leader: t("hud.leaderYou") },
      });
      expect(toast(ghosts("me"), ghosts("me"))).toBeUndefined();
    });

    it("names a keyed leader with their signet, and you with none (#3232)", () => {
      const ally = player({ sessionId: "ally", name: "Devona", team: 0, signet: 42 });
      const after = { players: [me, ally, ghost(0, "ally")] };
      expect(toast(ghosts(null), after)?.params.leader).toEqual({ name: "Devona", signet: 42 });
      expect(toast(ghosts(null), ghosts("me"))?.params.leader).toBe(t("hud.leaderYou"));
    });

    it("says nothing of the foe's ghost, to a spectator, or on the first snapshot", () => {
      expect(toast(ghosts(null, null), ghosts(null, "foe"))).toBeUndefined();
      expect(ghostLeaderToast(ghosts(null), ghosts("me"), "me", undefined, names)).toBeUndefined();
      expect(toast(undefined, ghosts("me"))).toBeUndefined();
    });

    it("says nothing as the ghost dies or rises", () => {
      const dead = { players: [me, { ...ghost(0, "me"), dead: true }] };
      expect(toast(ghosts("me"), dead)).toBeUndefined();
      expect(toast(dead, ghosts(null))).toBeUndefined();
    });
  });

  describe("ghostNameplate", () => {
    const devona = player({ sessionId: "ally", name: "Devona", team: 0, signet: 42 });
    const players = [me, devona];

    it("names the leader of your team's ghost, and of both to a spectator", () => {
      expect(ghostNameplate(ghost(0, "me"), me, players, names)).toEqual({
        lead: "Ghostly Hero ›",
        name: t("hud.leaderYou"),
        signet: undefined,
      });
      const followsDevona = { lead: "Ghostly Hero ›", name: "Devona", signet: 42 };
      expect(ghostNameplate(ghost(0, "ally"), me, players, names)).toEqual(followsDevona);
      expect(ghostNameplate(ghost(1, "ally"), undefined, players, names)).toEqual(followsDevona);
    });

    it("leaves a leader with no signet, or gone, unsigned (#3252)", () => {
      const unsigned = [me, { ...devona, signet: undefined }];
      expect(ghostNameplate(ghost(0, "ally"), me, unsigned, names).signet).toBeUndefined();
      expect(ghostNameplate(ghost(0, "ally"), me, [me], names).signet).toBeUndefined();
    });

    it("keeps a staying ghost's, a foe's ghost's and anyone else's plain name", () => {
      const plain = { lead: undefined, name: "Ghostly Hero", signet: undefined };
      expect(ghostNameplate(ghost(0, null), me, players, names)).toEqual(plain);
      expect(ghostNameplate(ghost(1, "foe"), me, players, names)).toEqual(plain);
      expect(ghostNameplate(devona, me, players, names)).toEqual({
        lead: undefined,
        name: "Devona",
        signet: 42,
      });
    });
  });
});

describe("describeRefusal", () => {
  const cast = (reason: string): CastRefusedMessage => ({
    kind: "skill",
    slot: 0,
    skillId: "elementalist.fireball",
    reason,
  });
  const attack = (reason: string): CastRefusedMessage => ({ kind: "attack", reason });

  it("says why a cast was refused, in one short line", () => {
    expect(describeRefusal(cast("out-of-range"))).toBe(t("hud.refusalOutOfRange"));
    expect(describeRefusal(cast("no-line-of-sight"))).toBe(t("hud.refusalNoLineOfSight"));
    expect(describeRefusal(cast("no-target"))).toBe(t("hud.refusalNoTarget"));
    expect(describeRefusal(cast("insufficient-energy"))).toBe(t("hud.refusalInsufficientEnergy"));
    expect(describeRefusal(cast("no-corpse"))).toBe(t("hud.refusalNoCorpse"));
  });

  it("says a spent skill waits for a morale boost (#474)", () => {
    expect(describeRefusal(cast("spent-until-morale-boost"))).toBe(
      t("hud.refusalSpentUntilMoraleBoost"),
    );
  });

  it("talks about the weapon, not a skill, when an attack is refused", () => {
    expect(describeRefusal(attack("invalid-target-ally"))).toBe(
      t("hud.attackRefusalInvalidTargetAlly"),
    );
    expect(describeRefusal(attack("invalid-target-self"))).toBe(
      t("hud.attackRefusalInvalidTargetSelf"),
    );
    expect(describeRefusal(attack("invalid-target-dead"))).toBe(t("hud.refusalInvalidTargetDead"));
  });

  it("names the weapon an attack skill needs", () => {
    const refused = (skillId: string): CastRefusedMessage => ({
      kind: "skill",
      slot: 0,
      skillId,
      reason: "wrong-weapon",
    });
    expect(describeRefusal(refused("warrior.swift-chop"))).toBe(
      t("hud.refusalNeedsWeapon", { weapon: "an axe" }),
    );
    expect(describeRefusal(refused("ranger.barrage"))).toBe(
      t("hud.refusalNeedsWeapon", { weapon: "a bow" }),
    );
  });

  it("still says something for a reason this client does not know", () => {
    expect(describeRefusal(cast("time-travel"))).toBe(t("hud.refusalUnknownSkill"));
    expect(describeRefusal(attack("time-travel"))).toBe(t("hud.refusalUnknownAttack"));
    // Not fooled by what every object has.
    expect(describeRefusal(cast("toString"))).toBe(t("hud.refusalUnknownSkill"));
  });
});

describe("isAttackingTarget", () => {
  const player = (sessionId: string, attackTargetSessionId?: string): PlayerSnapshot => ({
    sessionId,
    name: sessionId,
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 0,
    y: 0,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId,
    walking: false,
    health: 500,
    maxHealth: 500,
    energy: 20,
    maxEnergy: 50,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: undefined,
    offhandId: undefined,
    primaryProfession: undefined,
    secondaryProfession: undefined,
    team: 0,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
  });

  it("is whether self swings at the target the panel shows", () => {
    expect(isAttackingTarget(player("me", "dummy"), player("dummy"))).toBe(true);
    expect(isAttackingTarget(player("me", "other"), player("dummy"))).toBe(false);
    expect(isAttackingTarget(player("me"), player("dummy"))).toBe(false);
    expect(isAttackingTarget(player("me", "dummy"), undefined)).toBe(false);
  });
});

describe("skillSlotHtml", () => {
  const slot = (id: string) => ({
    id,
    name: id,
    energyCost: 10,
    adrenalineCost: 0,
    activationSeconds: 1,
    rechargeSeconds: 7,
    copyEndsAt: null,
    copySeconds: null,
  });

  it("carries the skill's type badge, named for a screen reader", () => {
    expect(skillSlotHtml(slot("elementalist.fireball"))).toContain('alt="Spell"');
    expect(skillSlotHtml(slot("necromancer.faintheartedness"))).toContain('alt="Hex"');
  });

  it("shows the skill's 48 px icon, and no name or cost (#719)", () => {
    const html = skillSlotHtml(slot("elementalist.fireball"));
    expect(html).toContain('src="/icons/skill/elementalist.fireball.svg"');
    expect(html).toContain('width="48"');
    expect(html).not.toContain("hud-skill-name");
    expect(html).not.toContain("hud-skill-cost");
  });

  it("lays an adrenaline skill's gauge over its icon, under its hotkey (#826)", () => {
    const html = skillSlotHtml({ ...slot("warrior.rush"), energyCost: 0, adrenalineCost: 4 });
    expect(html.indexOf("skill-icon")).toBeLessThan(html.indexOf("adrenaline-gauge"));
    expect(html.indexOf("adrenaline-gauge")).toBeLessThan(html.indexOf("hud-skill-key"));
    expect(skillSlotHtml(slot("elementalist.fireball"))).not.toContain("adrenaline-gauge");
  });

  it("has the bare plate and no badge for a skill this client does not know", () => {
    const html = skillSlotHtml(slot("nobody.unknown"));
    expect(html).toContain('src="/icons/skill/unknown.svg"');
    expect(html).not.toContain("skill-type-badge");
  });
});

describe("isEliteSkill (#459)", () => {
  it("frames Barrage, Backbreaker and Broad Head Arrow, not Fireball or an unknown skill", () => {
    for (const id of ["ranger.barrage", "warrior.backbreaker", "ranger.broad-head-arrow"]) {
      expect(isEliteSkill(id), id).toBe(true);
    }
    expect(isEliteSkill("elementalist.fireball")).toBe(false);
    expect(isEliteSkill("nobody.unknown")).toBe(false);
  });
});

describe("muteButtonState", () => {
  it("keeps one name and says with aria-pressed whether the sound is muted", () => {
    expect(muteButtonState(false)).toMatchObject({ label: t("hud.muteSounds"), pressed: "false" });
    expect(muteButtonState(true)).toMatchObject({ label: t("hud.muteSounds"), pressed: "true" });
  });

  it("shows what the sound is now, not what a click does", () => {
    expect(muteButtonState(false).icon).toMatch(/sound-on\.svg$/);
    expect(muteButtonState(true).icon).toMatch(/sound-off\.svg$/);
  });
});

describe("targetProfessions (#281, #4520)", () => {
  const target = (
    primaryProfession: PlayerSnapshot["primaryProfession"],
    secondaryProfession: PlayerSnapshot["secondaryProfession"],
  ): PlayerSnapshot => ({
    sessionId: "foe",
    name: "foe",
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 0,
    y: 0,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 500,
    maxHealth: 500,
    energy: 20,
    maxEnergy: 50,
    overcast: 0,
    morale: 0,
    armor: 60,
    weaponId: undefined,
    offhandId: undefined,
    primaryProfession,
    secondaryProfession,
    team: 1,
    dead: false,
    corpseExploited: false,
    respawnIn: undefined,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
  });

  it("gives the primary and the secondary, for one glyph", () => {
    expect(targetProfessions(target("warrior", "monk"))).toEqual({
      primary: "warrior",
      secondary: "monk",
    });
  });

  it("gives the primary alone with no secondary, and nothing with no profession", () => {
    expect(targetProfessions(target("ranger", undefined))).toEqual({
      primary: "ranger",
      secondary: undefined,
    });
    expect(targetProfessions(target(undefined, undefined))).toBeUndefined();
    expect(targetProfessions(undefined)).toBeUndefined();
  });
});

describe("targetWeaponIcon (#419)", () => {
  const armed = (weaponId: PlayerSnapshot["weaponId"]): PlayerSnapshot =>
    ({ weaponId, primaryProfession: undefined, secondaryProfession: undefined }) as PlayerSnapshot;

  it("names the target's weapon for alt and title", () => {
    const icon = targetWeaponIcon(armed("longbow"));
    expect(icon?.name).toBe("Longbow");
    expect(icon?.src).toMatch(/icons\/weapon\/longbow\.svg$/);
  });

  it("is nothing with no target, no weapon or an unknown one", () => {
    expect(targetWeaponIcon(undefined)).toBeUndefined();
    expect(targetWeaponIcon(armed(undefined))).toBeUndefined();
    expect(targetWeaponIcon(armed("lightsaber"))).toBeUndefined();
  });
});

describe("targetChainIcon (#916)", () => {
  const foe = (sessionId: string): PlayerSnapshot => ({ sessionId }) as PlayerSnapshot;
  const marks = new Map<string, ChainRole>([
    ["bob", "lead"],
    ["cy", "off-hand"],
    ["dee", "dual"],
  ]);
  const yours = (targetId: string): ChainRole | undefined => marks.get(targetId);

  it("shows your mark on the target, named for alt and title", () => {
    const icon = targetChainIcon(foe("bob"), yours);
    expect(icon?.name).toBe(t("hud.chainLead"));
    expect(icon?.src).toMatch(/icons\/ui\/chain-lead\.svg$/);
    expect(targetChainIcon(foe("cy"), yours)?.src).toMatch(/icons\/ui\/chain-off-hand\.svg$/);
    expect(targetChainIcon(foe("dee"), yours)?.name).toBe(t("hud.chainDual"));
  });

  it("follows the target: another target shows its own mark, or none", () => {
    expect(targetChainIcon(foe("cy"), yours)?.name).toBe(t("hud.chainOffHand"));
    expect(targetChainIcon(foe("eve"), yours)).toBeUndefined();
    expect(targetChainIcon(foe("bob"), yours)?.name).toBe(t("hud.chainLead"));
  });

  it("is nothing with no target, or once the mark has run out", () => {
    expect(targetChainIcon(undefined, yours)).toBeUndefined();
    marks.delete("bob");
    expect(targetChainIcon(foe("bob"), yours)).toBeUndefined();
  });
});

describe("targetEffectRows (#835)", () => {
  const self = player({ sessionId: "me", team: 0 });
  const names = new Map([
    ["me", { name: "Ann", signet: undefined }],
    ["foe", { name: "Mhenlo", signet: undefined }],
    ["ally", { name: "Cynn", signet: undefined }],
  ]);
  const foe = player({
    statuses: [
      { id: "bleeding", endsAt: 20, durationSeconds: 10, casterId: "me" },
      { id: "crippled", endsAt: 15, durationSeconds: 10, casterId: "ally" },
    ],
  });
  const ally = player({
    sessionId: "ally",
    team: 0,
    statuses: [{ id: "armor-boost", endsAt: 18, durationSeconds: 10, casterId: "me" }],
  });

  it("shows the target's statuses in the order the host sent them", () => {
    const rows = targetEffectRows(self.sessionId, foe, names, 10);
    expect(rows.map((row) => [row.id, row.casterName, row.fraction])).toEqual([
      ["bleeding", t("effects.you"), 1],
      ["crippled", "Cynn", 0.5],
    ]);
  });

  it("replaces them with the new target's when the target changes", () => {
    expect(targetEffectRows(self.sessionId, ally, names, 10).map((row) => row.id)).toEqual([
      "armor-boost",
    ]);
  });

  it("ticks an enchantment you put on an ally, never a condition you put on a foe", () => {
    expect(targetEffectRows(self.sessionId, ally, names, 10)[0]?.yours).toBe(true);
    expect(targetEffectRows(self.sessionId, foe, names, 10)[0]?.yours).toBe(false);
  });

  it("shows nothing with no target, a dead one, or no match clock", () => {
    expect(targetEffectRows(self.sessionId, undefined, names, 10)).toEqual([]);
    expect(targetEffectRows(self.sessionId, { ...foe, dead: true }, names, 10)).toEqual([]);
    expect(targetEffectRows(self.sessionId, foe, names, undefined)).toEqual([]);
  });

  it("shows what your own monitor does when you target yourself", () => {
    const me = { ...ally, sessionId: "me" };
    expect(targetEffectRows(me.sessionId, me, names, 10)).toEqual([
      expect.objectContaining({ id: "armor-boost", yours: true, casterName: t("effects.you") }),
    ]);
  });
});

/** Just enough of an element for `createHud` to build into, without jsdom. */
class FakeNode {
  className = "";
  hidden = false;
  readonly children: FakeNode[] = [];
  readonly style = { setProperty: (): void => undefined };
  readonly setAttribute = (): void => undefined;
  readonly listeners = new Map<string, (event: unknown) => void>();
  readonly remove = (): void => undefined;

  addEventListener(type: string, listener: (event: unknown) => void): void {
    this.listeners.set(type, listener);
  }

  appendChild(child: FakeNode): FakeNode {
    this.children.push(child);
    return child;
  }

  append(...children: (FakeNode | string)[]): void {
    for (const child of children) {
      if (typeof child !== "string") {
        this.appendChild(child);
      }
    }
  }
}

/** `node` and everything under it, in document order. */
function descendants(node: FakeNode): FakeNode[] {
  return node.children.flatMap((child) => [child, ...descendants(child)]);
}

describe("createHud's layout (#1042)", () => {
  afterEach(() => {
    setToastHost(null);
    dismissToast();
    vi.unstubAllGlobals();
  });

  const build = (): { parent: FakeNode; hud: ReturnType<typeof createHud> } => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const parent = new FakeNode();
    const hud = createHud(
      parent as unknown as HTMLElement,
      () => undefined,
      () => undefined,
      () => undefined,
    );
    return { parent, hud };
  };
  const named = (nodes: FakeNode[], names: readonly string[]): string[] =>
    nodes
      .map((node) => node.className.split(" "))
      .flatMap((classes) => names.filter((name) => classes.includes(name)));

  it("stacks your block, top down: message, effects, morale, gear and Drop, health, energy, skills", () => {
    const { hud } = build();
    const order = [
      "hud-message",
      "effects-monitor",
      "hud-morale",
      "hud-gear",
      "hud-drop",
      "hud-bar-health",
      "hud-bar-energy",
      "hud-skills",
    ];
    expect(named(descendants(hud.root as unknown as FakeNode), order)).toEqual(order);
  });

  it("puts the target frame under the scoreboard, your respawn (#3367) and its flag carriers (#1226), outside your block", () => {
    const { parent, hud } = build();
    const top = hud.top as unknown as FakeNode;
    expect(parent.children).toContain(top);
    expect(hud.respawn.hidden).toBe(true);
    expect(top.children.map((node) => node.className)).toEqual([
      "hud-scoreboard",
      "hud-pre-match",
      "hud-respawn",
      "hud-carriers",
      "hud-target",
    ]);
    expect(descendants(hud.root as unknown as FakeNode)).not.toContain(hud.targetPanel);
  });

  it("grows the target frame's effects below its cast row", () => {
    const { hud } = build();
    const rows = (hud.targetPanel as unknown as FakeNode).children.map((node) => node.className);
    expect(rows).toEqual([
      "hud-target-header",
      "hud-target-health-row",
      "hud-target-cast",
      "effects-monitor",
    ]);
  });

  it("shows a match's toast under the target frame, in the top column (#1465)", () => {
    const { hud } = build();
    setToastHost(hud.top);
    toast("Shrines: +2");
    const top = hud.top as unknown as FakeNode;
    expect(top.children.map((node) => node.className)).toEqual([
      "hud-scoreboard",
      "hud-pre-match",
      "hud-respawn",
      "hud-carriers",
      "hud-target",
      "toast",
    ]);
  });
});

/** What a click lands on: inside a button or an effect's icon, or not. */
class FakeClicked {
  readonly inOwnControl: boolean;

  constructor(inOwnControl: boolean) {
    this.inOwnControl = inOwnControl;
  }

  closest(): FakeClicked | null {
    return this.inOwnControl ? this : null;
  }
}

describe("a click on the target frame calls its target (#2737)", () => {
  beforeEach(() => {
    vi.stubGlobal("Element", FakeClicked);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls on a primary click, and keeps the keyboard with the arena on a press", () => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const onCall = vi.fn();
    const hud = createHud(
      new FakeNode() as unknown as HTMLElement,
      () => undefined,
      () => undefined,
      onCall,
    );
    const panel = hud.targetPanel as unknown as FakeNode;
    const preventDefault = vi.fn();
    panel.listeners.get("mousedown")?.({ preventDefault });
    expect(preventDefault).toHaveBeenCalledOnce();
    panel.listeners.get("click")?.({ button: 0, target: new FakeClicked(false) });
    expect(onCall).toHaveBeenCalledOnce();
    panel.listeners.get("click")?.({ button: 2, target: new FakeClicked(false) });
    expect(onCall).toHaveBeenCalledOnce();
  });

  it("calls on Enter with the panel focused, not from a control inside it (#4090)", () => {
    vi.stubGlobal("document", { createElement: () => new FakeNode() });
    const onCall = vi.fn();
    const hud = createHud(
      new FakeNode() as unknown as HTMLElement,
      () => undefined,
      () => undefined,
      onCall,
    );
    const panel = hud.targetPanel as unknown as FakeNode;
    const key = (k: string, target: unknown): void => {
      panel.listeners.get("keydown")?.({
        key: k,
        target,
        preventDefault: () => undefined,
        stopPropagation: () => undefined,
      });
    };
    key("Enter", new FakeClicked(true));
    key("a", panel);
    expect(onCall).not.toHaveBeenCalled();
    key("Enter", panel);
    expect(onCall).toHaveBeenCalledOnce();
  });

  it("ignores any button but the primary one, and a click on an effect's icon or a button", () => {
    const click = (button: number, inOwnControl: boolean): MouseEvent =>
      ({ button, target: new FakeClicked(inOwnControl) }) as unknown as MouseEvent;
    expect(isTargetCallClick(click(0, false))).toBe(true);
    expect(isTargetCallClick(click(1, false))).toBe(false);
    expect(isTargetCallClick(click(0, true))).toBe(false);
  });

  it("calls a living foe while you are alive, and nothing else", () => {
    const self = player({ sessionId: "me", team: 0 });
    const foe = player({ sessionId: "foe", team: 1 });
    expect(isCallableTarget(self, foe, undefined)).toBe(true);
    expect(isCallableTarget(self, player({ sessionId: "ally", team: 0 }), undefined)).toBe(false);
    expect(isCallableTarget(self, { ...foe, dead: true }, undefined)).toBe(false);
    expect(isCallableTarget({ ...self, dead: true }, foe, undefined)).toBe(false);
    expect(isCallableTarget(self, undefined, undefined)).toBe(false);
    expect(isCallableTarget(undefined, foe, undefined)).toBe(false);
  });

  it("calls a standing breakable while you are alive, and not a fallen one (#4585)", () => {
    const self = player({ sessionId: "me", team: 0 });
    expect(isCallableTarget(self, undefined, { health: 100 })).toBe(true);
    expect(isCallableTarget(self, undefined, { health: 0 })).toBe(false);
    expect(isCallableTarget({ ...self, dead: true }, undefined, { health: 100 })).toBe(false);
    expect(isCallableTarget(undefined, undefined, { health: 100 })).toBe(false);
  });
});

/** Enough of an element for the leave control: its children, a src, focus. */
class LeaveNode {
  className = "";
  textContent = "";
  type = "";
  src = "";
  alt = "";
  children: LeaveNode[] = [];
  readonly listeners = new Map<string, () => void>();

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, listener);
  }

  append(...children: LeaveNode[]): void {
    this.children.push(...children);
  }

  replaceChildren(...children: LeaveNode[]): void {
    this.children = children;
  }

  contains(): boolean {
    return false;
  }

  readonly focus = (): void => undefined;
}

describe("renderLeave's icon (#3956)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts the closed row and the question with the leave icon", () => {
    vi.stubGlobal("document", { createElement: () => new LeaveNode(), activeElement: null });
    vi.stubGlobal("HTMLElement", LeaveNode);
    const leave = new LeaveNode();
    const control = renderLeave({ leave } as unknown as HudElements, () => undefined, false);

    const [button] = leave.children;
    expect(leave.children).toHaveLength(1);
    expect(button?.children[0]?.src).toMatch(/ui\/leave\.svg$/);
    expect(button?.children[0]?.alt).toBe("");

    control.open();
    const [icon, question] = leave.children;
    expect(icon?.src).toMatch(/ui\/leave\.svg$/);
    expect(icon?.alt).toBe("");
    expect(question?.textContent).toBe(t("hud.leaveQuestion"));

    control.close();
    expect(leave.children[0]?.children[0]?.src).toMatch(/ui\/leave\.svg$/);
  });
});
