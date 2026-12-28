import fs from "node:fs";
import { fileURLToPath } from "node:url";

import type { MatchSnapshot, PlayerSnapshot } from "@vibewars/game-session";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  armedSweep,
  createPartyWindow,
  partyRows,
  sharedLead,
  type PartyWindow,
} from "./party-window.js";

/**
 * The party window (#1055): who it lists, in what order, and the rows it
 * paints. The unit tests run in Node, so the DOM here is a small fake.
 */

function player(sessionId: string, overrides: Partial<PlayerSnapshot> = {}): PlayerSnapshot {
  return {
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
    team: 0,
    dead: false,
    castingSkillId: undefined,
    castRemaining: 0,
    castTotal: 0,
    swingElapsed: 0,
    swingTotal: 0,
    knockdownRemaining: 0,
    invulnerableSeconds: 0,
    teleportReadyAt: 0,
    corpseExploited: false,
    respawnIn: undefined,
    healthPips: 0,
    energyPips: 0,
    creature: undefined,
    bot: false,
    signet: undefined,
    statuses: [],
    ...overrides,
  };
}

function match(players: readonly PlayerSnapshot[], selfSessionId = "me"): MatchSnapshot {
  return {
    selfSessionId,
    players,
    score: [0, 0],
    elapsedSeconds: 0,
    phase: "active",
    preMatch: null,
    winningTeam: undefined,
    endReason: undefined,
    projectiles: [],
    groundEffects: [],
    traps: [],
    flags: [],
    stand: undefined,
    aggression: [],
    relics: [],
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
  };
}

const ME = player("me", { targetSessionId: "kaja", primaryProfession: "monk" });
const FOE = player("foe", { team: 1 });
const KAJA = player("kaja", { health: 120 });
const ODO = player("odo", { dead: true, health: 0 });
const BLEEDER = player("bleeder", {
  statuses: [{ id: "bleeding", endsAt: 10, durationSeconds: 10, casterId: "foe" }],
  healthPips: -3,
});
const WOLF = player("me/c1", {
  name: "Wolf",
  creature: {
    ownerId: "me",
    kind: "pet",
    look: "beast",
    mode: "fight",
    armedAttack: null,
    leaderId: null,
    auraRadius: null,
    skillId: null,
  },
});

/** `WOLF`, its next blow armed with Brutal Strike until match clock `endsAt` (#1167). */
function armedWolf(endsAt: number): PlayerSnapshot {
  return {
    ...WOLF,
    creature: {
      ownerId: "me",
      kind: "pet",
      look: "beast",
      mode: "fight",
      armedAttack: { skillId: "ranger.brutal-strike", endsAt },
      leaderId: null,
      auraRadius: null,
      skillId: null,
    },
  };
}

describe("partyRows (#1055)", () => {
  it("lists you first, then your team in seat order, and never a foe", () => {
    const rows = partyRows(match([KAJA, FOE, ME, ODO]));
    expect(rows.map((row) => row.id)).toEqual(["me", "kaja", "odo"]);
    expect(rows.map((row) => row.self)).toEqual([true, false, false]);
  });

  it("lists the team of whom a replay follows, in seat order whoever that is (#6135)", () => {
    const seen = match([KAJA, FOE, ME, ODO]);
    const watched = { ...seen, selfSessionId: "" };
    expect(partyRows(watched)).toEqual([]);
    const rows = partyRows(watched, undefined, "odo");
    expect(rows.map((row) => row.id)).toEqual(["kaja", "me", "odo"]);
    expect(rows.map((row) => row.self)).toEqual([false, false, true]);
  });

  it("marks your target, the dead and the bleeding", () => {
    const [me, kaja, odo, bleeder] = partyRows(match([ME, KAJA, ODO, BLEEDER]));
    expect(kaja?.targeted).toBe(true);
    expect(me?.targeted).toBe(false);
    expect(odo).toMatchObject({ dead: true, fill: 0, marks: [] });
    expect(partyRows(match([ME, { ...ODO, respawnIn: 2 }]))[1]?.respawnIn).toBe(2);
    expect(partyRows(match([ME, { ...ODO, respawnIn: null }]))[1]?.respawnIn).toBeUndefined();
    expect(bleeder).toMatchObject({ tint: "bleeding", pips: -3, marks: ["condition"] });
    expect(me?.tint).toBeNull();
  });

  it("fills the bar to the health left, and carries no number for it (#4629)", () => {
    const [, kaja] = partyRows(match([ME, KAJA]));
    expect(kaja).toMatchObject({ fill: 25, marks: [] });
    expect(Object.keys(kaja ?? {})).not.toContain("healthPercent");
    expect(Object.keys(kaja ?? {})).not.toContain("healthPoints");
  });

  it("carries the professions as the target frame shows them", () => {
    const [me, kaja] = partyRows(match([ME, KAJA]));
    expect(me?.professions).toEqual({ primary: "monk", secondary: undefined });
    expect(kaja?.professions).toBeUndefined();
  });

  it("marks a lobby's bot, so its row wears the BOT tag (#1194)", () => {
    const [me, bot] = partyRows(match([ME, player("bot-1", { name: "Monk Bot", bot: true })]));
    expect(me?.bot).toBe(false);
    expect(bot?.bot).toBe(true);
  });

  it("gives the bots the start of the name they share, and no human (#4649)", () => {
    const [me, first, second] = partyRows(
      match([
        { ...ME, name: "HA Balanced Fan" },
        player("bot-1", { name: "HA Balanced 1 (W/Mo)", bot: true }),
        player("bot-2", { name: "HA Balanced 2 (Mo/E)", bot: true }),
      ]),
    );
    expect(me?.shared).toBe("");
    expect(first?.shared).toBe("HA Balanced ");
    expect(second?.shared).toBe("HA Balanced ");
  });

  it("shares whole words only, and always leaves a name a word of its own (#4649)", () => {
    expect(sharedLead(["HA Balanced 1 (W/Mo)", "HA Balanced 2 (Mo/E)"])).toBe("HA Balanced ");
    expect(sharedLead(["HA Spike 1", "HA Split 2"])).toBe("HA ");
    expect(sharedLead(["Monk Bot", "Monk Bot"])).toBe("Monk ");
    expect(sharedLead(["Monk Bot", "Warrior Bot"])).toBe("");
    expect(sharedLead(["HA Balanced 1"])).toBe("");
    expect(sharedLead([])).toBe("");
  });

  it("is empty when you are alone on your team, or spectating", () => {
    expect(partyRows(match([ME, FOE]))).toEqual([]);
    expect(partyRows(match([ME, KAJA], "spectator"))).toEqual([]);
  });

  it("never lists a minion, even your own", () => {
    const minion = player("minion", {
      creature: {
        ownerId: "me",
        kind: "minion",
        look: "bone-minion",
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    });
    expect(partyRows(match([ME, minion]))).toEqual([]);
    expect(partyRows(match([ME, minion, KAJA])).map((row) => row.id)).toEqual(["me", "kaja"]);
  });

  it("lists only the given members, as the tutorial's pair (#3221)", () => {
    expect(partyRows(match([ME, KAJA, ODO]), new Set(["me", "odo"])).map((row) => row.id)).toEqual([
      "me",
      "odo",
    ]);
    expect(partyRows(match([ME, KAJA, ODO])).map((row) => row.id)).toEqual(["me", "kaja", "odo"]);
  });

  it("lists your own pet under you, in its mode, but not a teammate's (#1110)", () => {
    const kajaWolf = player("kaja/c1", {
      creature: {
        ownerId: "kaja",
        kind: "pet",
        look: "beast",
        mode: "guard",
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      },
    });
    const rows = partyRows(match([KAJA, kajaWolf, ME, WOLF]));
    expect(rows.map((row) => row.id)).toEqual(["me", "me/c1", "kaja"]);
    expect(rows.map((row) => row.companionMode)).toEqual([undefined, "fight", undefined]);
    expect(partyRows(match([ME, WOLF])).map((row) => row.id)).toEqual(["me", "me/c1"]);
  });

  it("carries your pet's armed attack on its row, and none on a person's (#1167)", () => {
    const rows = partyRows(match([ME, armedWolf(12)]));
    expect(rows.map((row) => row.armedAttack)).toEqual([
      undefined,
      { skillId: "ranger.brutal-strike", endsAt: 12 },
    ]);
    expect(partyRows(match([ME, WOLF]))[1]?.armedAttack).toBeUndefined();
  });
});

describe("armedSweep (#1167)", () => {
  it("darkens from none just armed to all as it lapses, 10 s on", () => {
    const armed = { skillId: "ranger.brutal-strike", endsAt: 12 };
    expect(armedSweep(armed, 2)).toBe(0);
    expect(armedSweep(armed, 9.5)).toBeCloseTo(0.75);
    expect(armedSweep(armed, 12)).toBe(1);
    expect(armedSweep(armed, 13)).toBe(1);
  });
});

/** Just enough of an event for the listeners. */
interface FakeEvent {
  preventDefault(): void;
}

/** Just enough of an element for the window, without jsdom. */
class FakeElement {
  className = "";
  textContent = "";
  title = "";
  type = "";
  tabIndex = 0;
  hidden = false;
  src = "";
  width = 0;
  height = 0;
  alt = "";
  parent: FakeElement | undefined;
  readonly dataset: Record<string, string> = {};
  readonly properties = new Map<string, string>();
  readonly style = {
    width: "",
    getPropertyValue: (name: string): string => this.properties.get(name) ?? "",
    setProperty: (name: string, value: string): void => {
      this.properties.set(name, value);
    },
  };
  readonly children: FakeElement[] = [];
  readonly classes = new Set<string>();
  readonly classList = {
    toggle: (name: string, on: boolean): void => {
      if (on) {
        this.classes.add(name);
      } else {
        this.classes.delete(name);
      }
    },
  };
  readonly listeners = new Map<string, (event: FakeEvent) => void>();

  readonly attributes = new Map<string, string>();

  readonly setAttribute = (name: string, value: string): void => {
    this.attributes.set(name, value);
  };

  readonly addEventListener = (type: string, listener: (event: FakeEvent) => void): void => {
    this.listeners.set(type, listener);
  };

  appendChild(child: FakeElement): FakeElement {
    child.remove();
    this.children.push(child);
    child.parent = this;
    return child;
  }

  replaceChildren(...children: FakeElement[]): void {
    for (const child of [...this.children]) {
      child.remove();
    }
    for (const child of children) {
      this.appendChild(child);
    }
  }

  remove(): void {
    if (this.parent !== undefined) {
      this.parent.children.splice(this.parent.children.indexOf(this), 1);
      this.parent = undefined;
    }
  }
}

describe("createPartyWindow (#1055)", () => {
  let parent: FakeElement;
  let targeted: string[];
  let commanded: [string, string][];
  let party: PartyWindow;

  const panel = (): FakeElement => {
    const found = parent.children[0]?.children[0];
    if (found === undefined) {
      throw new Error("no panel");
    }
    return found;
  };
  const memberIds = (): (string | undefined)[] => panel().children.map((row) => row.dataset.member);
  /** A row's bar, and the glyph, signet, name, tags and countdown inside it (#4629). */
  const bar = (row: FakeElement | undefined): FakeElement | undefined => row?.children[0];
  const overlay = (row: FakeElement | undefined): FakeElement | undefined =>
    bar(row)?.children.find((node) => node.className === "bar-overlay");
  const who = (row: FakeElement | undefined): FakeElement[] =>
    overlay(row)?.children[0]?.children ?? [];

  beforeEach(() => {
    parent = new FakeElement();
    targeted = [];
    commanded = [];
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
    party = createPartyWindow(
      parent as unknown as HTMLElement,
      (id) => targeted.push(id),
      (id, mode) => commanded.push([id, mode]),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is hidden alone, and shows one row per member once you have a team", () => {
    party.update(match([ME, FOE]));
    expect(panel().hidden).toBe(true);
    party.update(match([ME, FOE, KAJA]));
    expect(panel().hidden).toBe(false);
    expect(memberIds()).toEqual(["me", "kaja"]);
  });

  it("targets a member when their row is clicked, yourself too", () => {
    party.update(match([ME, KAJA]));
    for (const row of panel().children) {
      row.listeners.get("click")?.({ preventDefault: () => undefined });
    }
    expect(targeted).toEqual(["me", "kaja"]);
  });

  it("never takes the keyboard from the arena: not tabbable, and a press keeps focus", () => {
    party.update(match([ME, KAJA]));
    for (const row of panel().children) {
      const preventDefault = vi.fn();
      row.listeners.get("mousedown")?.({ preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
      expect(row.tabIndex).toBe(-1);
    }
  });

  it("reuses each row across updates, and drops the row of one who left", () => {
    party.update(match([ME, KAJA, ODO]));
    const [, kaja] = panel().children;
    party.update(match([ME, { ...KAJA, health: 60 }, ODO]));
    expect(panel().children[1]).toBe(kaja);
    party.update(match([ME, KAJA]));
    expect(memberIds()).toEqual(["me", "kaja"]);
    expect(panel().children[1]).toBe(kaja);
  });

  it("outlines your target's row, and shows a dead member's bar empty, the name still in it (#4629)", () => {
    party.update(match([ME, KAJA, ODO]));
    const [, kaja, odo] = panel().children;
    expect(kaja?.classes.has("is-targeted")).toBe(true);
    expect(odo?.classes.has("is-dead")).toBe(true);
    expect(odo?.children).toHaveLength(1);
    expect(bar(odo)?.hidden).toBe(false);
    expect(bar(odo)?.children[0]?.style.width).toBe("0%");
    expect(
      who(odo)[2]
        ?.children.map((node) => node.textContent)
        .join(""),
    ).toBe("odo");
  });

  it("puts the glyph and name inside the bar, the pips and marks at its end, and no numbers (#4629)", () => {
    party.update(match([ME, BLEEDER]));
    const [, bleeder] = panel().children;
    expect(overlay(bleeder)?.children.map((node) => node.className)).toEqual([
      "bar-who party-row-header",
      "vital-pips",
      "effect-marks",
    ]);
    expect(who(bleeder).map((node) => node.className)).toContain("party-row-name");
    const marks = overlay(bleeder)?.children[2];
    expect(marks?.dataset.marks).toBe("condition");
    expect(marks?.children.map((node) => node.className)).toEqual(["effect-mark is-condition"]);
    expect(bar(bleeder)?.children.map((node) => node.className)).not.toContain("hud-bar-label");
  });

  it("counts a dead member back after the name, and drops it when they rise (#3367)", () => {
    party.update(match([ME, KAJA, { ...ODO, respawnIn: 4 }]));
    const respawn = () =>
      who(panel().children[2]).find((node) => node.className === "party-row-respawn");
    expect(respawn()?.textContent).toBe("4");
    party.update(match([ME, KAJA, { ...ODO, respawnIn: null }]));
    expect(respawn()?.textContent).toBe("");
    party.update(match([ME, KAJA, { ...ODO, dead: false, respawnIn: undefined }]));
    expect(respawn()?.textContent).toBe("");
  });

  it("shows the BOT tag after a bot's name, and on no one else's (#1194)", () => {
    party.update(match([ME, player("bot-1", { name: "Monk Bot", bot: true })]));
    const tags = panel().children.map((row) => {
      const [, , , , , tag] = who(row);
      return tag === undefined ? undefined : { text: tag.textContent, hidden: tag.hidden };
    });
    expect(tags).toEqual([
      { text: "BOT", hidden: true },
      { text: "BOT", hidden: false },
    ]);
  });

  it("draws a signet before each human's name, and none, taking no room, for a bot (#2805)", () => {
    party.update(match([{ ...ME, signet: 42 }, player("bot-1", { name: "Monk Bot", bot: true })]));
    const signets = panel().children.map((row) => {
      const [, signet] = who(row);
      return { hidden: signet?.hidden, marked: signet?.src.startsWith("data:image/svg+xml,") };
    });
    expect(signets).toEqual([
      { hidden: false, marked: true },
      { hidden: true, marked: false },
    ]);
  });

  it("has a toggle a phone collapses it behind: a press opens, the next closes (#3778)", () => {
    party.update(match([ME, KAJA]));
    const dock = parent.children[0];
    const toggle = dock?.children.find((child) => child.className === "party-toggle");
    if (dock === undefined || toggle === undefined) {
      throw new Error("no dock or toggle");
    }
    const press = (): void => {
      const preventDefault = vi.fn();
      toggle.listeners.get("mousedown")?.({ preventDefault });
      expect(preventDefault).toHaveBeenCalledOnce();
      toggle.listeners.get("click")?.({ preventDefault: () => undefined });
    };
    expect(toggle.tabIndex).toBe(-1);
    expect(toggle.attributes.get("aria-expanded")).toBe("false");
    expect(dock.classes.has("is-open")).toBe(false);
    press();
    expect(toggle.attributes.get("aria-expanded")).toBe("true");
    expect(dock.classes.has("is-open")).toBe(true);
    press();
    expect(toggle.attributes.get("aria-expanded")).toBe("false");
    expect(dock.classes.has("is-open")).toBe(false);
  });

  it("goes compact past 8 members", () => {
    const team = (size: number) => [
      ME,
      ...Array.from({ length: size - 1 }, (_, i) => player(`ally-${String(i)}`)),
    ];
    party.update(match(team(8)));
    expect(panel().classes.has("is-compact")).toBe(false);
    party.update(match(team(9)));
    expect(panel().classes.has("is-compact")).toBe(true);
    expect(panel().children).toHaveLength(9);
  });

  it("gives your pet a row under yours, its mode lit, its buttons ordering it (#1110)", () => {
    party.update(match([ME, WOLF]));
    expect(panel().hidden).toBe(false);
    const [, block] = panel().children;
    const [row, orders] = block?.children ?? [];
    expect(row?.dataset.member).toBe("me/c1");
    const buttons = orders?.children ?? [];
    expect(buttons.map((button) => button.textContent)).toEqual(["Guard", "Fight", "Heel"]);
    expect(buttons.map((button) => button.classes.has("is-lit"))).toEqual([false, true, false]);
    expect(buttons[1]?.attributes.get("aria-pressed")).toBe("true");
    buttons[2]?.listeners.get("click")?.({ preventDefault: () => undefined });
    expect(commanded).toEqual([["me/c1", "heel"]]);
    row?.listeners.get("click")?.({ preventDefault: () => undefined });
    expect(targeted).toEqual(["me/c1"]);
    party.update(
      match([
        ME,
        {
          ...WOLF,
          creature: {
            ownerId: "me",
            kind: "pet",
            look: "beast",
            mode: "heel",
            armedAttack: null,
            leaderId: null,
            auraRadius: null,
            skillId: null,
          },
        },
      ]),
    );
    expect(buttons.map((button) => button.classes.has("is-lit"))).toEqual([false, false, true]);
  });

  it("shows the armed attack's icon right of your pet's bar, its sweep running, until it goes (#1167)", () => {
    party.update({ ...match([ME, armedWolf(12)]), elapsedSeconds: 7 });
    const [, block] = panel().children;
    const [row] = block?.children ?? [];
    const armed = row?.children.find((child) => child.className === "party-armed");
    expect(armed?.hidden).toBe(false);
    expect(armed?.title).toBe("Brutal Strike");
    expect(armed?.children[0]?.src).toContain("ranger.brutal-strike");
    expect(armed?.properties.get("--armed")).toBe("0.50");
    party.update({ ...match([ME, armedWolf(12)]), elapsedSeconds: 9.5 });
    expect(armed?.properties.get("--armed")).toBe("0.75");
    party.update(match([ME, WOLF]));
    expect(armed?.hidden).toBe(true);
  });

  it("gives a person's row no armed-attack icon (#1167)", () => {
    party.update(match([ME, KAJA]));
    for (const row of panel().children) {
      expect(row.children.some((child) => child.className === "party-armed")).toBe(false);
    }
  });

  it("shows a dead pet's empty bar, and its buttons still order it (#1110, #4629)", () => {
    party.update(match([ME, { ...WOLF, dead: true, health: 0 }]));
    const [, block] = panel().children;
    const [row, orders] = block?.children ?? [];
    expect(row?.classes.has("is-dead")).toBe(true);
    expect(bar(row)?.children[0]?.style.width).toBe("0%");
    orders?.children[0]?.listeners.get("click")?.({ preventDefault: () => undefined });
    expect(commanded).toEqual([["me/c1", "guard"]]);
  });

  it("writes nothing painting the same party again, and only what changed (#1352)", () => {
    const writes: string[] = [];
    vi.stubGlobal("document", {
      createElement: () =>
        new Proxy(new FakeElement(), {
          set(target, property, value: unknown) {
            writes.push(String(property));
            return Reflect.set(target, property, value);
          },
        }),
    });
    parent = new FakeElement();
    party = createPartyWindow(
      parent as unknown as HTMLElement,
      () => undefined,
      () => undefined,
    );
    party.update(match([ME, KAJA]));
    writes.length = 0;
    party.update(match([ME, KAJA]));
    expect(writes).toEqual([]);
    party.update(match([ME, FOE]));
    // Hidden, and both rows leave it.
    expect(writes).toEqual(["hidden", "parent", "parent"]);
  });

  it("is gone once disposed", () => {
    party.update(match([ME, KAJA]));
    party.dispose();
    expect(parent.children).toEqual([]);
  });
});

describe(".party-armed::after (#5264)", () => {
  it("paints the sweep on its own layer, so the icon under it is not re-rasterized", () => {
    // Node has no compositor to watch, so read the rule itself: comments
    // out, the hint is in the rule.
    const css = fs
      .readFileSync(fileURLToPath(new URL("../styles.css", import.meta.url)), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "");
    const rule = /(?:^|\})\s*\.party-armed::after\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(rule).toContain("will-change: transform");
  });
});
