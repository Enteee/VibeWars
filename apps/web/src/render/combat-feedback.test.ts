import { describe, expect, it } from "vitest";
import type { CreatureLook, StatusId } from "@vibewars/game-core";
import type { CombatMessage, MatchSnapshot, PlayerSnapshot } from "@vibewars/game-session";

import { t } from "../i18n/index.js";
import {
  decaySwingFlashes,
  FLOATING_TEXT_OFFSET_Y,
  floatingTextY,
  SKILL_ARC_COLOUR,
  SKILL_ARC_SECONDS,
  swingFlashAlpha,
  placeFloatingText,
  teamColour,
  type AreaFlash,
  type FloatingText,
} from "./arena-snapshot.js";
import { type Impact, impactsFor, particlesFor } from "./body-impacts.js";
import type { FavorDrop } from "./favor-drops.js";
import type { MinionBlow } from "./minion-blows.js";
import type { RestorationBurst, SpiritSeen, SpiritShot } from "./spirit-bindings.js";
import type { DestructionBurst } from "./spirit-channel.js";
import { SpentEnds } from "./guard-beats.js";
import { bitten } from "./spirit-hexes.js";
import type { LifeBurst } from "./spirit-menders.js";
import { SURGE_TAP } from "./spirit-rest.js";
import { LEE_SA_DROP } from "./spirit-spends.js";
import { OFFERING } from "./spirit-rest-ashes.js";
import { elevationOf } from "./render-order.js";
import {
  beaconBoltFor,
  diseaseRunsOf,
  playsAtCaster,
  showCombatFeedback,
  type CombatFeedbackOptions,
  signatureStrikeOf,
  spiritDeathsOf,
  type SpiritPayment,
  spiritPaymentsOf,
  strikeInSnapshot,
  strikeSourceId,
  swingFlashFor,
  turnBeatsOf,
  type SignatureStrike,
} from "./combat-feedback.js";
import { type ImpactArt, SKILL_SIGNATURES, signatureOf } from "./skill-signatures.js";
import { hit as hitOf, seen, strike } from "./signatures/test-support.js";

function player(sessionId: string): PlayerSnapshot {
  return {
    sessionId,
    name: sessionId,
    guildTag: undefined,
    heroRank: 0,
    guildCape: undefined,
    worn: undefined,
    x: 100,
    y: 100,
    facing: 0,
    layer: 0,
    targetSessionId: undefined,
    attackTargetSessionId: undefined,
    walking: false,
    health: 400,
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
  };
}

const SNAPSHOT: MatchSnapshot = {
  selfSessionId: "me",
  players: [player("me"), player("them")],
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

/** The texts and signature strikes a scene would have been asked to show, for these events. */
function shown(
  events: CombatMessage["events"],
  cause: CombatMessage["cause"],
  options: CombatFeedbackOptions,
  snapshot: MatchSnapshot = SNAPSHOT,
): { texts: string[]; floating: FloatingText[]; strikes: SignatureStrike[] } {
  const texts: FloatingText[] = [];
  const strikes: SignatureStrike[] = [];
  showCombatFeedback(
    {
      addFloatingText: (text) => texts.push(text),
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: (struck) => strikes.push(struck),
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    },
    {
      casterSessionId: "me",
      cause,
      skillId: cause === "skill" ? "elementalist.fireball" : "",
      weaponId: cause === "weapon" ? "sword" : "",
      attributeId: "",
      doubleStrike: false,
      events,
    },
    snapshot,
    0,
    options,
  );
  return { texts: texts.map((text) => text.text), floating: texts, strikes };
}

/** The texts a scene would have been asked to float, for these events. */
function floated(
  events: CombatMessage["events"],
  cause: CombatMessage["cause"] = "skill",
): string[] {
  return shown(events, cause, { floatingText: true }).texts;
}

/** A spirit as the scene last observed it (#5511): a binding one unless `creatureLook` says (#5607). */
function seenSpirit(
  id: string,
  creatureSkillId: string,
  creatureLook: CreatureLook = "binding-spirit",
): SpiritSeen {
  return {
    id,
    creatureLook,
    position: { x: 0, y: 0 },
    layer: 0,
    radius: 10,
    facing: 0,
    team: 0,
    ownerId: "me",
    creatureSkillId,
  };
}

describe("beaconBoltFor (#2694)", () => {
  const snapshot = {
    selfSessionId: "you",
    players: [{ sessionId: "foe", x: 40, y: 50 }],
  } as unknown as MatchSnapshot;
  const strike = {
    casterSessionId: "",
    cause: "beacon",
    area: { x: 10, y: 20, radius: 300 },
    events: [{ kind: "damage", targetId: "foe", amount: 27, unreduced: 27, critical: false }],
  } as unknown as CombatMessage;

  it("runs from the beacon to the body it struck", () => {
    expect(beaconBoltFor(strike, snapshot)).toMatchObject({
      from: { x: 10, y: 20 },
      to: { x: 40, y: 50 },
    });
  });

  it("draws nothing for a skill's area", () => {
    expect(beaconBoltFor({ ...strike, cause: "skill" }, snapshot)).toBeUndefined();
  });
});

describe("showCombatFeedback", () => {
  it("signs damage with a real minus and heals with a plus, so colour is never needed", () => {
    expect(
      floated([
        { kind: "damage", targetId: "them", amount: 91.4, unreduced: 91.4, critical: false },
        { kind: "heal", targetId: "me", amount: 40 },
      ]),
    ).toEqual(["−91", "+40"]);
  });

  it("floats a blinded attack's miss over its target", () => {
    expect(floated([{ kind: "attack-missed", targetId: "them" }])).toEqual([t("combat.floatMiss")]);
  });

  it("floats 'Knocked down' once over whoever went down (#545)", () => {
    expect(floated([{ kind: "knocked-down", targetId: "them", durationSeconds: 4 }])).toEqual([
      t("combat.floatKnockedDown"),
    ]);
  });

  it("floats a dodged and an obstructed shot as words", () => {
    expect(
      floated([
        { kind: "attack-dodged", targetId: "them" },
        { kind: "attack-obstructed", targetId: "them" },
      ]),
    ).toEqual([t("combat.floatDodge"), t("combat.floatObstructed")]);
  });

  it("weighs weapon swings lighter than skills, so they never drown a skill number", () => {
    const weights = (cause: CombatMessage["cause"], critical = false): string[] => {
      const texts: FloatingText[] = [];
      showCombatFeedback(
        {
          addFloatingText: (text) => texts.push(text),
          addAreaFlash: () => undefined,
          addSwingFlash: () => undefined,
          addBeaconBolt: () => undefined,
          addImpacts: () => undefined,
          addParticleBursts: () => undefined,
          addShoutMarks: () => undefined,
          addEliteCasts: () => undefined,
          addBodyFlash: () => undefined,
          addSignatureStrike: () => undefined,
          addSkillLocks: () => undefined,
          addGuardBeats: () => undefined,
          addSpentEnds: () => undefined,
          addSwingHits: () => undefined,
          addTurnBeats: () => undefined,
          addBackfires: () => undefined,
          addFired: () => undefined,
          addFavorDrops: () => undefined,
          addMinionBlow: () => undefined,
          addSpiritPayments: () => undefined,
          addSpiritDeaths: () => undefined,
          addSignetConsumed: () => undefined,
          seenSpirit: () => undefined,
          addSpiritShot: () => undefined,
          addRestorationBurst: () => undefined,
          addLifeBurst: () => undefined,
          addDestructionBurst: () => undefined,
          addSpiritTurns: () => undefined,
          lightSpirits: () => undefined,
          addDiseaseRuns: () => undefined,
          struckTwice: () => undefined,
        },
        {
          casterSessionId: "me",
          cause,
          skillId: cause === "skill" ? "elementalist.fireball" : "",
          weaponId: cause === "weapon" ? "sword" : "",
          attributeId: "",
          doubleStrike: false,
          events: [{ kind: "damage", targetId: "them", amount: 12, unreduced: 12, critical }],
        },
        SNAPSHOT,
        0,
        { floatingText: true },
      );
      return texts.map((text) => text.weight);
    };
    expect(weights("weapon")).toEqual(["light"]);
    expect(weights("skill")).toEqual(["normal"]);
    // A crit stands out of the stream of swings (#533).
    expect(weights("weapon", true)).toEqual(["critical"]);
  });

  it('floats a critical hit with a "!" (#533)', () => {
    expect(
      floated([
        { kind: "damage", targetId: "them", amount: 31.1, unreduced: 31.1, critical: true },
      ]),
    ).toEqual(["−31!"]);
  });

  it("starts a number right of the bar, clear of the name (#262)", () => {
    // Both bodies stand at (100, 100).
    const texts: FloatingText[] = [];
    showCombatFeedback(
      {
        addFloatingText: (text) => texts.push(text),
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        casterSessionId: "me",
        cause: "skill",
        skillId: "elementalist.fireball",
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events: [
          { kind: "damage", targetId: "them", amount: 30, unreduced: 30, critical: false },
          { kind: "damage", targetId: "them", amount: 20, unreduced: 20, critical: false },
        ],
      },
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(texts[0]?.position).toEqual({ x: 118, y: 108 });

    // Landing together, the second sits a line above it, as #54 stacks them.
    const placed: FloatingText[] = [];
    for (const text of texts) {
      const next = placeFloatingText(placed, text, 1);
      if (next !== undefined) {
        placed.push(next);
      }
    }
    expect(placed.map((text) => [text.position.x, floatingTextY(text, 1)])).toEqual([
      [118, 108],
      [118, 94],
    ]);
  });

  it("floats nothing without floating text, while the signature strike still plays (#5547)", () => {
    const hit: CombatMessage["events"] = [
      { kind: "damage", targetId: "them", amount: 91, unreduced: 91, critical: false },
    ];
    const quiet = shown(hit, "skill", { floatingText: false });
    expect(quiet.texts).toEqual([]);
    expect(quiet.strikes).toHaveLength(1);
    expect(shown(hit, "skill", { floatingText: true }).strikes).toHaveLength(1);
  });

  it("skips events about nobody it can see", () => {
    expect(
      floated([{ kind: "damage", targetId: "gone", amount: 5, unreduced: 5, critical: false }]),
    ).toEqual([]);
  });

  it("floats no degeneration ticks, which the health bar already shows (#54)", () => {
    // Burning and poison together: 11 hp/s, about 1 a tick at 20 Hz.
    const tick: CombatMessage["events"] = [
      { kind: "damage", targetId: "them", amount: 0.55 * 2, unreduced: 0.55 * 2, critical: false },
    ];
    expect(floated(tick, "degeneration")).toEqual([]);
    // Dying of it still says so.
    expect(floated([{ kind: "death", targetId: "them" }], "degeneration")).toEqual([
      t("combat.floatDefeated"),
    ]);
    // A real hit still floats.
    expect(
      floated([{ kind: "damage", targetId: "them", amount: 91, unreduced: 91, critical: false }]),
    ).toEqual(["−91"]);
  });

  it("anchors each number to whoever it happened to, so a burst can stack (#54)", () => {
    const texts: FloatingText[] = [];
    showCombatFeedback(
      {
        addFloatingText: (text) => texts.push(text),
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        casterSessionId: "me",
        cause: "skill",
        skillId: "elementalist.fireball",
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events: [
          { kind: "damage", targetId: "them", amount: 5, unreduced: 5, critical: false },
          { kind: "heal", targetId: "me", amount: 5 },
        ],
      },
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(texts.map((text) => text.anchorId)).toEqual(["them", "me"]);
  });
});

describe("a number over an owned body (#5641)", () => {
  // The owner stands at (100, 100); its spirit beside it, at `x`.
  const owned = (x: number, owner: Partial<PlayerSnapshot> = {}): MatchSnapshot => ({
    ...SNAPSHOT,
    players: [
      { ...player("me"), ...owner },
      {
        ...player("shelter"),
        x,
        creature: {
          ownerId: "me",
          kind: "spirit",
          look: "binding-spirit",
          mode: null,
          armedAttack: null,
          leaderId: null,
          auraRadius: null,
          skillId: "ritualist.shelter",
        },
      },
    ],
  });
  const payment: CombatMessage["events"] = [
    { kind: "health-lost", targetId: "shelter", amount: 51, statusId: "shelter" },
  ];
  const placed = (snapshot: MatchSnapshot, events = payment): FloatingText | undefined =>
    shown(events, "skill", { floatingText: true }, snapshot).floating[0];

  it("starts left of a spirit whose owner stands to its right, end-aligned", () => {
    const text = placed(owned(70));
    expect(text?.position.x).toBeLessThan(70);
    expect(text?.align).toBe("end");
  });

  it("starts right of a spirit whose owner stands to its left, as any body's", () => {
    const text = placed(owned(130));
    expect(text?.position.x).toBeGreaterThan(130);
    expect(text?.align).toBe("start");
  });

  it("starts right of a spirit whose owner is dead or not in the snapshot", () => {
    expect(placed(owned(70, { dead: true }))?.align).toBe("start");
    expect(placed(owned(70, { sessionId: "gone" }))?.position.x).toBeGreaterThan(70);
  });

  it("leaves a heal on the owner where it was", () => {
    const text = placed(owned(70), [{ kind: "heal", targetId: "me", amount: 20 }]);
    expect(text?.position.x).toBeGreaterThan(100);
    expect(text?.align).toBe("start");
  });
});

describe("a number over a raised body", () => {
  it("starts at the height the body is drawn (#2971)", () => {
    const raised = SNAPSHOT.players.map((each) => ({ ...each, layer: 1 }));
    const texts: FloatingText[] = [];
    showCombatFeedback(
      {
        addFloatingText: (text) => texts.push(text),
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        casterSessionId: "me",
        cause: "skill",
        skillId: "elementalist.fireball",
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events: [{ kind: "damage", targetId: "them", amount: 10, unreduced: 10, critical: false }],
      },
      { ...SNAPSHOT, players: raised },
      0,
      { floatingText: true },
    );
    const subjectY = raised.find((each) => each.sessionId === "them")?.y ?? Number.NaN;
    const expected = subjectY + FLOATING_TEXT_OFFSET_Y - elevationOf(1, 0);
    for (const zoom of [0.65, 1.69]) {
      expect(texts.map((text) => floatingTextY(text, zoom))).toEqual([expected]);
    }
  });
});

describe("showCombatFeedback and areas", () => {
  const snapshot: MatchSnapshot = {
    ...SNAPSHOT,
    players: [player("me"), player("friend"), { ...player("them"), team: 1 }],
  };
  /** The flashes a scene would have been asked to draw. */
  function flashed(casterSessionId: string, area?: { x: number; y: number; radius: number }) {
    const flashes: AreaFlash[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: (flash) => flashes.push(flash),
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        casterSessionId,
        cause: "skill",
        skillId: "elementalist.fireball",
        weaponId: "",
        attributeId: "",
        doubleStrike: false,
        events: [],
        ...(area && { area }),
      },
      snapshot,
      0,
      { floatingText: true },
    );
    return flashes;
  }

  it("flashes where the area landed, at its radius, in the caster's side's colour", () => {
    const area = { x: 300, y: 120, radius: 81 };
    expect(flashed("friend", area)).toMatchObject([
      { position: { x: 300, y: 120 }, radius: 81, colour: teamColour("ally") },
    ]);
    expect(flashed("me", area)[0]?.colour).toBe(teamColour("ally"));
    expect(flashed("them", area)[0]?.colour).toBe(teamColour("enemy"));
  });

  it("flashes nothing for a skill with no area", () => {
    expect(flashed("them")).toEqual([]);
  });
});

describe("swingFlashFor (#161)", () => {
  const snapshot = (weaponId: string): MatchSnapshot => ({
    ...SNAPSHOT,
    players: [
      { ...player("me"), x: 100, y: 100, weaponId },
      { ...player("them"), x: 100, y: 200, team: 1 },
    ],
  });
  const swing = (
    cause: CombatMessage["cause"],
    kind: "damage" | "attack-missed" = "damage",
  ): CombatMessage => ({
    casterSessionId: "me",
    cause,
    skillId: "",
    weaponId: cause === "weapon" ? "sword" : "",
    attributeId: "",
    doubleStrike: false,
    events: [
      kind === "damage"
        ? { kind, targetId: "them", amount: 30, unreduced: 30, critical: false }
        : { kind, targetId: "them" },
    ],
  });

  it("flashes one arc around a melee attacker, toward its target", () => {
    const flash = swingFlashFor(swing("weapon"), snapshot("sword"));
    expect(flash?.centre).toEqual({ x: 100, y: 100 });
    expect(flash?.angle).toBeCloseTo(Math.PI / 2, 9);
    expect(flash?.radius).toBe(20);
    expect(flash?.colour).toBe(teamColour("ally"));
    expect(flash?.own).toBe(true);
    // A miss swings too.
    expect(swingFlashFor(swing("weapon", "attack-missed"), snapshot("daggers"))).toBeDefined();
  });

  it("flashes nothing for a bow, whose shot is the feedback, or for a skill", () => {
    expect(swingFlashFor(swing("weapon"), snapshot("longbow"))).toBeUndefined();
    expect(swingFlashFor(swing("weapon"), snapshot("wand"))).toBeUndefined();
    expect(swingFlashFor(swing("skill"), snapshot("sword"))).toBeUndefined();
  });

  it("flashes nothing for a creature's landed shot, though it holds `unarmed` (#5416)", () => {
    const creature = (look: "bone-fiend" | "binding-spirit" | "bone-minion"): MatchSnapshot => {
      const base = snapshot("unarmed");
      const [me, them] = base.players;
      if (me === undefined || them === undefined) {
        throw new Error("two players");
      }
      const minion = {
        ownerId: "necro",
        kind: "minion",
        look,
        mode: null,
        armedAttack: null,
        leaderId: null,
        auraRadius: null,
        skillId: null,
      } as const;
      return { ...base, players: [{ ...me, creature: minion }, them] };
    };
    expect(swingFlashFor(swing("weapon"), creature("bone-fiend"))).toBeUndefined();
    expect(swingFlashFor(swing("weapon"), creature("binding-spirit"))).toBeUndefined();
    expect(swingFlashFor(swing("weapon"), creature("bone-minion"))).toBeDefined();
  });

  it("hands the scene one arc for a melee hit, and none for a bow's", () => {
    const record = (weaponId: string): number => {
      let arcs = 0;
      showCombatFeedback(
        {
          addFloatingText: () => undefined,
          addAreaFlash: () => undefined,
          addBeaconBolt: () => undefined,
          addSwingFlash: () => {
            arcs += 1;
          },
          struckTwice: () => undefined,
          addImpacts: () => undefined,
          addParticleBursts: () => undefined,
          addShoutMarks: () => undefined,
          addEliteCasts: () => undefined,
          addBodyFlash: () => undefined,
          addSignatureStrike: () => undefined,
          addSkillLocks: () => undefined,
          addGuardBeats: () => undefined,
          addSpentEnds: () => undefined,
          addSwingHits: () => undefined,
          addTurnBeats: () => undefined,
          addBackfires: () => undefined,
          addFired: () => undefined,
          addFavorDrops: () => undefined,
          addMinionBlow: () => undefined,
          addSpiritPayments: () => undefined,
          addSpiritDeaths: () => undefined,
          addSignetConsumed: () => undefined,
          seenSpirit: () => undefined,
          addSpiritShot: () => undefined,
          addRestorationBurst: () => undefined,
          addLifeBurst: () => undefined,
          addDestructionBurst: () => undefined,
          addSpiritTurns: () => undefined,
          lightSpirits: () => undefined,
          addDiseaseRuns: () => undefined,
        },
        swing("weapon"),
        snapshot(weaponId),
        0,
        { floatingText: true },
      );
      return arcs;
    };
    expect(record("axe")).toBe(1);
    expect(record("shortbow")).toBe(0);
  });

  it("flashes a thick warm arc for a melee attack skill, the same for both sides (#3292)", () => {
    const blow = (weaponId: string): ReturnType<typeof swingFlashFor> =>
      swingFlashFor({ ...swing("skill"), skillId: "warrior.mighty-blow" }, snapshot(weaponId));
    const arc = blow("sword");
    expect(arc?.kind).toBe("skill");
    expect(arc?.colour).toBe(SKILL_ARC_COLOUR);
    expect(arc?.remainingSeconds).toBe(SKILL_ARC_SECONDS);
    expect(arc?.angle).toBeCloseTo(Math.PI / 2, 9);
    // A ranged attack skill has its arrow; a spell has no arc at all.
    expect(blow("longbow")).toBeUndefined();
    expect(
      swingFlashFor({ ...swing("skill"), skillId: "elementalist.immolate" }, snapshot("sword")),
    ).toBeUndefined();
  });

  it("holds an attack skill's arc whole for 0.1 s, fades it out by 0.2 s, and holds it whole under reduced motion", () => {
    const arc = swingFlashFor(
      { ...swing("skill"), skillId: "warrior.mighty-blow" },
      snapshot("sword"),
    );
    if (arc === undefined) {
      throw new Error("no arc");
    }
    const flash = { ...arc, id: 1 };
    expect(swingFlashAlpha(flash, false)).toBe(1);
    const [half] = decaySwingFlashes([flash], SKILL_ARC_SECONDS / 2);
    expect(half === undefined ? 0 : swingFlashAlpha(half, false)).toBeCloseTo(1, 9);
    expect(half === undefined ? 0 : swingFlashAlpha(half, true)).toBe(1);
    const [late] = decaySwingFlashes([flash], (SKILL_ARC_SECONDS * 3) / 4);
    expect(late === undefined ? 0 : swingFlashAlpha(late, false)).toBeCloseTo(0.5, 9);
    expect(decaySwingFlashes([flash], SKILL_ARC_SECONDS + 0.01)).toEqual([]);
  });

  it("gives a dual strike's attack skill one arc, not two (#561)", () => {
    let arcs = 0;
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addSwingFlash: () => {
          arcs += 1;
        },
        struckTwice: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
      },
      { ...swing("skill"), skillId: "warrior.mighty-blow", doubleStrike: true },
      snapshot("daggers"),
      0,
      { floatingText: true },
    );
    expect(arcs).toBe(1);
  });

  it("tells the scene whose swing struck twice, and nobody's for a single one (#561)", () => {
    const told: string[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: (actorId: string) => told.push(actorId),
    };
    showCombatFeedback(sink, swing("weapon"), snapshot("daggers"), 0, { floatingText: true });
    expect(told).toEqual([]);
    showCombatFeedback(sink, { ...swing("weapon"), doubleStrike: true }, snapshot("daggers"), 0, {
      floatingText: true,
    });
    expect(told).toEqual(["me"]);
  });

  it("tells the scene a skill landed, and not a swing (#1139)", () => {
    const landed: string[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: (impacts: readonly Impact[]) => {
        landed.push(...impacts.map((impact) => impact.anchorId));
      },
      addParticleBursts: () => undefined,
      struckTwice: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
    };
    showCombatFeedback(sink, swing("weapon"), snapshot("sword"), 0, { floatingText: true });
    expect(landed).toEqual([]);
    showCombatFeedback(
      sink,
      { ...swing("skill"), skillId: "warrior.sever-artery" },
      snapshot("sword"),
      0,
      { floatingText: true },
    );
    expect(landed).toEqual(["them"]);
  });
});

describe("hit flash (#3365)", () => {
  const flashesFor = (
    events: CombatMessage["events"],
    cause: CombatMessage["cause"],
  ): { tint: number; slide: { x: number; y: number } }[] => {
    const flashes: { tint: number; slide: { x: number; y: number } }[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: (flash) => flashes.push(flash),
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        casterSessionId: "me",
        cause,
        skillId: "",
        weaponId: cause === "weapon" ? "sword" : "",
        attributeId: "",
        doubleStrike: false,
        events,
      },
      { ...SNAPSHOT, players: [{ ...player("me"), x: 50 }, player("them")] },
      0,
      { floatingText: true },
    );
    return flashes;
  };

  it("a plain weapon hit flashes the victim and nudges it away", () => {
    const [flash] = flashesFor(
      [{ kind: "damage", targetId: "them", amount: 10, unreduced: 10, critical: false }],
      "weapon",
    );
    expect(flash?.tint).toBe(0.55);
    expect(flash?.slide.x).toBeCloseTo(3);
  });

  it("a critical hit flashes harder and nudges further", () => {
    const [flash] = flashesFor(
      [{ kind: "damage", targetId: "them", amount: 10, unreduced: 10, critical: true }],
      "weapon",
    );
    expect(flash?.tint).toBe(0.8);
    expect(flash?.slide.x).toBeCloseTo(5);
  });

  it("a bleeding tick tints and does not nudge", () => {
    const [flash] = flashesFor(
      [{ kind: "damage", targetId: "them", amount: 1, unreduced: 1, critical: false }],
      "degeneration",
    );
    expect(flash?.tint).toBe(0.35);
    expect(flash?.slide).toEqual({ x: 0, y: 0 });
  });

  it("a heal does not flash", () => {
    expect(flashesFor([{ kind: "heal", targetId: "them", amount: 10 }], "skill")).toEqual([]);
  });
});

describe("signature strikes (#5279)", () => {
  const mindBurn: CombatMessage = {
    casterSessionId: "me",
    cause: "skill",
    skillId: "elementalist.mind-burn",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [
      { kind: "damage", targetId: "them", amount: 30, unreduced: 30, critical: false },
      { kind: "damage", targetId: "them", amount: 20, unreduced: 20, critical: false },
      { kind: "status-applied", targetId: "them", statusId: "burning", durationSeconds: 3 },
      { kind: "energy-gain", targetId: "me", amount: 2 },
    ],
  };

  it("reads each body's hits, its burn and the caster's energy from the events", () => {
    expect(signatureStrikeOf(mindBurn)).toEqual({
      skillId: "elementalist.mind-burn",
      casterId: "me",
      area: undefined,
      onCaster: false,
      hits: [
        {
          id: "them",
          damage: 2,
          burned: true,
          healed: 0,
          healedFor: 0,
          removed: 0,
          removedHexes: 0,
          removedEnchantments: 0,
          removedIds: [],
          healthLost: 0,
          energyLost: 0,
          energyGained: false,
          applied: ["burning"],
          knocked: false,
          marked: false,
          interrupted: false,
          raised: false,
          targeted: false,
          blocked: false,
          critical: false,
        },
      ],
      energy: true,
      lengthened: false,
      burnSeconds: 3,
      casterPaid: 0,
      casterLost: false,
      casterApplied: [],
      casterRemoved: [],
      casterExpired: [],
      stepped: false,
      casterDown: false,
      fallen: [],
      bearerId: undefined,
    });
  });

  it("knows a strike cast on its caster that hit nobody, and not one cast at a foe (#5336)", () => {
    const alone: CombatMessage = {
      ...mindBurn,
      skillId: "elementalist.shockwave",
      events: [
        { kind: "skill-used", casterId: "me", skillId: "elementalist.shockwave", targetId: "me" },
      ],
    };
    const thrown: CombatMessage = {
      ...mindBurn,
      events: [
        { kind: "skill-used", casterId: "me", skillId: "elementalist.mind-burn", targetId: "them" },
      ],
    };
    expect(signatureStrikeOf(alone)).toMatchObject({ onCaster: true, hits: [], area: undefined });
    expect(signatureStrikeOf(thrown)).toMatchObject({ onCaster: false, hits: [] });
  });

  it("counts a life steal as a hit on its foe, and the caster it heals apart (#5332)", () => {
    const touch: CombatMessage = {
      ...mindBurn,
      skillId: "necromancer.vampiric-touch",
      events: [
        { kind: "life-stolen", targetId: "them", amount: 29 },
        { kind: "heal", targetId: "me", amount: 29 },
      ],
    };
    expect(signatureStrikeOf(touch)?.hits).toEqual([
      {
        id: "them",
        damage: 1,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
      {
        id: "me",
        damage: 0,
        burned: false,
        healed: 1,
        healedFor: 29,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
  });

  it("counts health a foe loses to a hex as its damage, and its caster's as health lost (#5354, #5374)", () => {
    const spoil: CombatMessage = {
      ...mindBurn,
      skillId: "necromancer.spoil-victor",
      events: [
        { kind: "health-loss", targetId: "them", amount: 30 },
        { kind: "health-loss", targetId: "me", amount: 5 },
      ],
    };
    expect(signatureStrikeOf(spoil)?.hits).toEqual([
      {
        id: "them",
        damage: 1,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 1,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
      {
        id: "me",
        damage: 0,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 1,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
  });

  it("makes a hit of each foe a Visage drains, counting its energy lost, never of the caster (#5426)", () => {
    const visage: CombatMessage = {
      ...mindBurn,
      skillId: "mesmer.sympathetic-visage",
      events: [
        { kind: "energy-loss", targetId: "them", amount: 3 },
        { kind: "energy-loss", targetId: "other", amount: 3 },
        { kind: "energy-loss", targetId: "me", amount: 2 },
      ],
    };
    expect(signatureOf("mesmer.sympathetic-visage")?.impact?.energyLossHits).toBe(true);
    const hits = signatureStrikeOf(visage)?.hits ?? [];
    expect(hits.map((hit) => [hit.id, hit.energyLost, hit.damage])).toEqual([
      ["them", 1, 0],
      ["other", 1, 0],
    ]);
  });

  it("makes no hit of the foe Guilt steals from, so its stolen motes still play (#5426)", () => {
    const guilt: CombatMessage = {
      ...mindBurn,
      skillId: "mesmer.guilt",
      events: [
        { kind: "energy-loss", targetId: "them", amount: 12 },
        { kind: "energy-gain", targetId: "me", amount: 12 },
      ],
    };
    const art = signatureOf("mesmer.guilt")?.impact;
    const stolen = signatureStrikeOf(guilt);
    expect(art?.energyLossHits).toBeUndefined();
    expect(stolen?.hits).toEqual([]);
    expect(stolen?.energy).toBe(true);
    const motes = seen((painter) =>
      art?.paintAir(painter, strike(0.2, { hits: [], energy: stolen?.energy === true })),
    );
    expect(motes.length).toBeGreaterThan(0);
  });

  it("lands Order of Apostasy's tear on the foe it stripped and its price on its caster (#5374)", () => {
    // A party member hit the foe: the hitter is the message's caster, the
    // order's Necromancer pays for each Monk enchantment torn off.
    const apostasy = (events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      casterSessionId: "ally",
      skillId: "necromancer.order-of-apostasy",
      events,
    });
    expect(signatureOf("necromancer.order-of-apostasy")?.impact?.removalHits).toBe(true);
    expect(
      signatureStrikeOf(
        apostasy([
          { kind: "status-removed", targetId: "them", statusId: "protective-spirit" },
          { kind: "health-loss", targetId: "necro", amount: 20 },
        ]),
      )?.hits,
    ).toMatchObject([
      { id: "necro", damage: 1, removed: 0, healthLost: 1 },
      { id: "them", damage: 0, removed: 1, healthLost: 0 },
    ]);
    // The Necromancer hitting pays as the caster: a hit with no damage.
    expect(
      signatureStrikeOf({
        ...apostasy([
          { kind: "status-removed", targetId: "them", statusId: "protective-spirit" },
          { kind: "health-loss", targetId: "necro", amount: 20 },
        ]),
        casterSessionId: "necro",
      })?.hits,
    ).toMatchObject([
      { id: "necro", damage: 0, healthLost: 1 },
      { id: "them", removed: 1 },
    ]);
  });

  it("lists the statuses each body was given, in event order, and none for the caster (#5378)", () => {
    // Plague Sending as effects.ts sends it: the price, then per condition
    // the caster's taken off, the target's put on, the copies nearest first.
    const sending: CombatMessage = {
      ...mindBurn,
      skillId: "necromancer.plague-sending",
      events: [
        { kind: "sacrifice", targetId: "me", amount: 50 },
        { kind: "status-removed", targetId: "me", statusId: "bleeding" },
        { kind: "status-applied", targetId: "them", statusId: "bleeding", durationSeconds: 8 },
        { kind: "status-applied", targetId: "near", statusId: "bleeding", durationSeconds: 8 },
        { kind: "status-applied", targetId: "far", statusId: "bleeding", durationSeconds: 8 },
        { kind: "status-removed", targetId: "me", statusId: "poison" },
        { kind: "status-applied", targetId: "them", statusId: "poison", durationSeconds: 5 },
        { kind: "status-applied", targetId: "near", statusId: "poison", durationSeconds: 5 },
        { kind: "status-applied", targetId: "far", statusId: "poison", durationSeconds: 5 },
      ],
    };
    const strike = signatureStrikeOf(sending);
    expect(strike?.casterPaid).toBe(50);
    expect(strike?.hits).toMatchObject([
      { id: "them", applied: ["bleeding", "poison"], damage: 0 },
      { id: "near", applied: ["bleeding", "poison"] },
      { id: "far", applied: ["bleeding", "poison"] },
    ]);
    // Poisoned Heart's own Poison on its caster makes no hit, and no list.
    const heart = signatureStrikeOf({
      ...mindBurn,
      skillId: "necromancer.poisoned-heart",
      events: [
        { kind: "status-applied", targetId: "me", statusId: "poison", durationSeconds: 13 },
        { kind: "status-applied", targetId: "them", statusId: "poison", durationSeconds: 13 },
      ],
    });
    expect(heart?.hits).toEqual([expect.objectContaining({ id: "them", applied: ["poison"] })]);
  });

  it("reads the multi-pulse and odd traps' fields off their messages (#5583)", () => {
    const smoke = signatureStrikeOf({
      ...mindBurn,
      skillId: "ranger.smoke-trap",
      events: [
        { kind: "status-applied", targetId: "them", statusId: "blind", durationSeconds: 5 },
        { kind: "status-applied", targetId: "them", statusId: "dazed", durationSeconds: 5 },
        { kind: "interrupted", targetId: "them", skillId: "elementalist.fireball" },
      ],
    });
    expect(smoke?.hits).toEqual([
      expect.objectContaining({
        id: "them",
        damage: 0,
        applied: ["blind", "dazed"],
        interrupted: true,
      }),
    ]);
    const spike = signatureStrikeOf({
      ...mindBurn,
      skillId: "ranger.spike-trap",
      events: [
        { kind: "damage", targetId: "them", amount: 20, unreduced: 20, critical: false },
        { kind: "status-applied", targetId: "them", statusId: "crippled", durationSeconds: 10 },
        { kind: "knocked-down", targetId: "them", durationSeconds: 2 },
      ],
    });
    expect(spike?.hits).toEqual([
      expect.objectContaining({ id: "them", damage: 1, applied: ["crippled"], knocked: true }),
    ]);
    const spring = signatureStrikeOf({
      ...mindBurn,
      skillId: "ranger.healing-spring",
      events: [
        { kind: "heal", targetId: "me", amount: 40 },
        { kind: "heal", targetId: "ally", amount: 40 },
      ],
    });
    expect(spring?.hits).toEqual([
      expect.objectContaining({ id: "me", healed: 1 }),
      expect.objectContaining({ id: "ally", healed: 1 }),
    ]);
  });

  it("makes no hit of a body a strike only stripped, unless its art asks (#5368, #5374)", () => {
    const strip: CombatMessage = {
      ...mindBurn,
      skillId: "necromancer.strip-enchantment",
      events: [{ kind: "status-removed", targetId: "them", statusId: "protective-spirit" }],
    };
    expect(signatureOf("necromancer.strip-enchantment")?.impact?.removalHits).toBeUndefined();
    expect(signatureStrikeOf(strip)?.hits).toEqual([]);
  });

  it("marks a body a strike knocked down", () => {
    const shock: CombatMessage = {
      ...mindBurn,
      skillId: "elementalist.shock",
      events: [
        { kind: "damage", targetId: "them", amount: 40, unreduced: 40, critical: false },
        { kind: "knocked-down", targetId: "them", durationSeconds: 2 },
      ],
    };
    expect(signatureStrikeOf(shock)?.hits).toEqual([
      {
        id: "them",
        damage: 1,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: true,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
  });

  it("marks a body a strike put a status with a look of its own on, and not the burst it ends in (#5296)", () => {
    const damage = {
      kind: "damage",
      targetId: "them",
      amount: 85,
      unreduced: 85,
      critical: false,
    } as const;
    const cast: CombatMessage = {
      ...mindBurn,
      skillId: "elementalist.shatterstone",
      events: [
        damage,
        { kind: "status-applied", targetId: "them", statusId: "shatterstone", durationSeconds: 3 },
      ],
    };
    const burst: CombatMessage = { ...cast, events: [damage] };
    expect(signatureStrikeOf(cast)?.hits).toEqual([
      {
        id: "them",
        damage: 1,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: ["shatterstone"],
        knocked: false,
        marked: true,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
    expect(signatureStrikeOf(burst)?.hits).toEqual([
      {
        id: "them",
        damage: 1,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: [],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
  });

  it("lands a strike that only hexes or blinds on its foe, never on its caster", () => {
    const flash = (targetId: string): CombatMessage => ({
      ...mindBurn,
      skillId: "elementalist.blinding-flash",
      events: [{ kind: "status-applied", targetId, statusId: "blind", durationSeconds: 5 }],
    });
    expect(signatureStrikeOf(flash("them"))?.hits).toEqual([
      {
        id: "them",
        damage: 0,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        applied: ["blind"],
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
      },
    ]);
    expect(signatureStrikeOf(flash("me"))?.hits).toEqual([]);
  });

  describe("heals (#5368)", () => {
    const heal = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      skillId,
      events,
    });
    const used = (skillId: string, targetId: string) =>
      ({ kind: "skill-used", casterId: "me", skillId, targetId }) as const;

    it("counts each heal event, and sums what they gave", () => {
      const word = heal("monk.word-of-healing", [
        used("monk.word-of-healing", "ally"),
        { kind: "heal", targetId: "ally", amount: 81 },
        { kind: "heal", targetId: "ally", amount: 98 },
      ]);
      expect(signatureStrikeOf(word)?.hits).toEqual([
        {
          id: "ally",
          damage: 0,
          burned: false,
          healed: 2,
          healedFor: 179,
          removed: 0,
          removedHexes: 0,
          removedEnchantments: 0,
          removedIds: [],
          healthLost: 0,
          energyLost: 0,
          energyGained: false,
          applied: [],
          knocked: false,
          marked: false,
          interrupted: false,
          raised: false,
          targeted: true,
          blocked: false,
          critical: false,
        },
      ]);
    });

    it("leaves the Divine Favor heal out of the spell's own (#5433)", () => {
      const orison = heal("monk.orison-of-healing", [
        used("monk.orison-of-healing", "ally"),
        { kind: "heal", targetId: "ally", amount: 70 },
        { kind: "heal", targetId: "ally", amount: 38, divineFavor: true },
      ]);
      expect(signatureStrikeOf(orison)?.hits).toMatchObject([
        { id: "ally", healed: 1, healedFor: 70 },
      ]);
      // A boon on its caster heals it by the favor alone: its mark, and no pour.
      const boon = heal("monk.smiters-boon", [
        used("monk.smiters-boon", "me"),
        { kind: "status-applied", targetId: "me", statusId: "smiters-boon", durationSeconds: 4 },
        { kind: "heal", targetId: "me", amount: 38, divineFavor: true },
      ]);
      expect(signatureStrikeOf(boon)?.hits).toMatchObject([{ id: "me", healed: 0, healedFor: 0 }]);
    });

    it("counts the statuses a strike took off a body it touched", () => {
      const cure = heal("monk.cure-hex", [
        used("monk.cure-hex", "ally"),
        { kind: "status-removed", targetId: "ally", statusId: "scourge-healing" },
        { kind: "heal", targetId: "ally", amount: 86 },
      ]);
      expect(signatureStrikeOf(cure)?.hits).toMatchObject([
        { id: "ally", healed: 1, healedFor: 86, removed: 1 },
      ]);
    });

    it("counts the hexes among the statuses a strike took off a body it touched", () => {
      const divert = heal("monk.divert-hexes", [
        used("monk.divert-hexes", "ally"),
        { kind: "status-removed", targetId: "ally", statusId: "scourge-healing" },
        { kind: "status-removed", targetId: "ally", statusId: "empathy" },
        { kind: "status-removed", targetId: "ally", statusId: "bleeding" },
        { kind: "status-removed", targetId: "ally", statusId: "crippled" },
        { kind: "status-removed", targetId: "other", statusId: "empathy" },
        { kind: "heal", targetId: "ally", amount: 126 },
      ]);
      expect(signatureStrikeOf(divert)?.hits).toMatchObject([
        { id: "ally", healed: 1, healedFor: 126, removed: 4, removedHexes: 2 },
      ]);
    });

    it("counts the enchantments among them, and never a hex or a condition (#5436)", () => {
      const strip = heal("monk.divert-hexes", [
        used("monk.divert-hexes", "ally"),
        { kind: "status-removed", targetId: "ally", statusId: "divine-spirit" },
        { kind: "status-removed", targetId: "ally", statusId: "scourge-healing" },
        { kind: "status-removed", targetId: "ally", statusId: "bleeding" },
        { kind: "status-removed", targetId: "ally", statusId: "spell-breaker" },
        { kind: "heal", targetId: "ally", amount: 126 },
      ]);
      expect(signatureStrikeOf(strip)?.hits).toMatchObject([
        { id: "ally", removed: 4, removedHexes: 1, removedEnchantments: 2 },
      ]);
    });

    it("lists each status a body lost, in event order, on its own body (#5486)", () => {
      const gather = heal("mesmer.hypochondria", [
        used("mesmer.hypochondria", "foe"),
        { kind: "status-removed", targetId: "a", statusId: "burning" },
        { kind: "status-removed", targetId: "b", statusId: "bleeding" },
        { kind: "status-removed", targetId: "a", statusId: "poison" },
        { kind: "status-applied", targetId: "foe", statusId: "burning", durationSeconds: 3 },
        { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 3 },
        { kind: "status-applied", targetId: "foe", statusId: "poison", durationSeconds: 3 },
      ]);
      expect(signatureStrikeOf(gather)?.hits).toMatchObject([
        { id: "foe", removedIds: [], applied: ["burning", "bleeding", "poison"], targeted: true },
        { id: "a", removed: 2, removedIds: ["burning", "poison"] },
        { id: "b", removed: 1, removedIds: ["bleeding"] },
      ]);
    });

    it("lists what a strike gave its own caster, and makes it no hit (#5486)", () => {
      const midnight = heal("mesmer.signet-of-midnight", [
        used("mesmer.signet-of-midnight", "foe"),
        { kind: "status-applied", targetId: "foe", statusId: "blind", durationSeconds: 15 },
        { kind: "status-applied", targetId: "me", statusId: "blind", durationSeconds: 15 },
      ]);
      const strike = signatureStrikeOf(midnight);
      expect(strike?.casterApplied).toEqual(["blind"]);
      expect(strike?.hits.map((hit) => hit.id)).toEqual(["foe"]);
      expect(signatureStrikeOf(heal("mesmer.signet-of-midnight", []))?.casterApplied).toEqual([]);
    });

    it("lists what a strike took off its own caster, and makes it no hit (#5757)", () => {
      const spend = heal("elementalist.mind-burn", [
        used("elementalist.mind-burn", "foe"),
        { kind: "status-removed", targetId: "me", statusId: "mystic-regeneration" },
        { kind: "status-removed", targetId: "me", statusId: "vow-of-strength" },
      ]);
      const strike = signatureStrikeOf(spend);
      expect(strike?.casterRemoved).toEqual(["mystic-regeneration", "vow-of-strength"]);
      expect(strike?.hits.map((hit) => hit.id)).toEqual([]);
      expect(signatureStrikeOf(heal("elementalist.mind-burn", []))?.casterRemoved).toEqual([]);
    });

    it("keeps a foe's removal on its hit, out of casterRemoved (#5757)", () => {
      const strip = heal("elementalist.mind-burn", [
        { kind: "damage", targetId: "foe", amount: 20, unreduced: 20, critical: false },
        { kind: "status-removed", targetId: "foe", statusId: "vow-of-strength" },
      ]);
      const strike = signatureStrikeOf(strip);
      expect(strike?.hits).toMatchObject([{ id: "foe", removedIds: ["vow-of-strength"] }]);
      expect(strike?.casterRemoved).toEqual([]);
    });

    it("folds a caster's removal into its hit when the caster is one, and lists it too (#5757)", () => {
      const sweep = heal("elementalist.mind-burn", [
        { kind: "heal", targetId: "me", amount: 30 },
        { kind: "status-removed", targetId: "me", statusId: "vow-of-strength" },
      ]);
      const strike = signatureStrikeOf(sweep);
      expect(strike?.hits).toMatchObject([{ id: "me", removedIds: ["vow-of-strength"] }]);
      expect(strike?.casterRemoved).toEqual(["vow-of-strength"]);
    });

    it("lands a removal alone on the target of a cleanse that asks for it", () => {
      const mend = heal("monk.mend-ailment", [
        used("monk.mend-ailment", "ally"),
        { kind: "status-removed", targetId: "ally", statusId: "bleeding" },
      ]);
      expect(signatureStrikeOf(mend)?.hits).toMatchObject([
        { id: "ally", healed: 0, removed: 1, removedHexes: 0 },
      ]);
    });

    it("lands an empty heal on its target only for an art that asks, never on its caster", () => {
      const full = (skillId: string, targetId: string) =>
        signatureStrikeOf(heal(skillId, [used(skillId, targetId)]))?.hits;
      expect(signatureOf("monk.orison-of-healing")?.impact?.emptyTarget).toBe(true);
      expect(full("monk.orison-of-healing", "ally")).toEqual([
        {
          id: "ally",
          damage: 0,
          burned: false,
          healed: 0,
          healedFor: 0,
          removed: 0,
          removedHexes: 0,
          removedEnchantments: 0,
          removedIds: [],
          healthLost: 0,
          energyLost: 0,
          energyGained: false,
          applied: [],
          knocked: false,
          marked: false,
          interrupted: false,
          raised: false,
          targeted: true,
          blocked: false,
          critical: false,
        },
      ]);
      expect(full("monk.orison-of-healing", "me")).toEqual([]);
      // Healing Whisper does not ask: a whisper that did nothing draws nothing.
      expect(signatureOf("monk.healing-whisper")?.impact?.emptyTarget).toBeUndefined();
      expect(full("monk.healing-whisper", "ally")).toEqual([]);
      // Nor does a strike: a blocked Mind Burn has no body to burst on.
      expect(full("elementalist.mind-burn", "them")).toEqual([]);
    });

    it("names the ally of a Ritualist's hand heal, and reads the caster's price, mirror and Energy (#5618)", () => {
      const light = signatureStrikeOf(
        heal("ritualist.spirit-light", [
          used("ritualist.spirit-light", "ally"),
          { kind: "sacrifice", targetId: "me", amount: 80 },
        ]),
      );
      expect(light?.casterPaid).toBe(80);
      expect(light?.hits).toMatchObject([{ id: "ally", targeted: true, healed: 0 }]);
      const mirror = signatureStrikeOf(
        heal("ritualist.ghostmirror-light", [
          used("ritualist.ghostmirror-light", "ally"),
          { kind: "heal", targetId: "ally", amount: 75 },
          { kind: "heal", targetId: "me", amount: 75 },
        ]),
      );
      expect(mirror?.hits).toMatchObject([
        { id: "ally", targeted: true, healed: 1 },
        { id: "me", targeted: false, healed: 1 },
      ]);
      const soothing = signatureStrikeOf(
        heal("ritualist.soothing-memories", [
          used("ritualist.soothing-memories", "ally"),
          { kind: "heal", targetId: "ally", amount: 82 },
          { kind: "energy-gain", targetId: "me", amount: 3 },
        ]),
      );
      expect(soothing?.energy).toBe(true);
    });

    it("reads Spirit Transfer's spirit, Draw Spirit's drawn spirit and Cautery's cleared bodies (#5619)", () => {
      const transfer = signatureStrikeOf(
        heal("ritualist.spirit-transfer", [
          used("ritualist.spirit-transfer", "ally"),
          { kind: "health-loss", targetId: "spirit", amount: 41 },
          { kind: "heal", targetId: "ally", amount: 205 },
        ]),
      );
      expect(transfer?.hits).toMatchObject([
        { id: "spirit", targeted: false, healthLost: 1 },
        { id: "ally", targeted: true, healed: 1 },
      ]);
      const draw = signatureStrikeOf(
        heal("ritualist.draw-spirit", [
          used("ritualist.draw-spirit", "spirit"),
          { kind: "teleported", targetId: "spirit", toId: "me" },
        ]),
      );
      expect(draw?.hits).toMatchObject([{ id: "spirit", targeted: true, damage: 0 }]);
      const cautery = signatureStrikeOf(
        heal("paragon.cautery-signet", [
          used("paragon.cautery-signet", "me"),
          { kind: "status-removed", targetId: "me", statusId: "bleeding" },
          { kind: "status-removed", targetId: "ally", statusId: "poison" },
          { kind: "status-removed", targetId: "far", statusId: "blind" },
          { kind: "status-applied", targetId: "me", statusId: "burning", durationSeconds: 3 },
        ]),
      );
      expect(cautery?.hits).toHaveLength(3);
      expect(cautery?.hits.filter((hit) => hit.removed >= 1)).toHaveLength(3);
      expect(cautery?.hits.filter((hit) => hit.burned).map((hit) => hit.id)).toEqual(["me"]);
    });

    it("keeps a hex taken off a full-health ally on the empty hit, and makes no hit of a removal alone", () => {
      const cure = heal("monk.cure-hex", [
        used("monk.cure-hex", "ally"),
        { kind: "status-removed", targetId: "ally", statusId: "scourge-healing" },
      ]);
      expect(signatureStrikeOf(cure)?.hits).toMatchObject([
        { id: "ally", healed: 0, healedFor: 0, removed: 1 },
      ]);
      const stripped = heal("elementalist.mind-burn", [
        { kind: "status-removed", targetId: "them", statusId: "aegis" },
      ]);
      expect(signatureStrikeOf(stripped)?.hits).toEqual([]);
    });
  });

  describe("raises and what the caster paid (#5383)", () => {
    const message = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      skillId,
      events,
    });

    it("makes a body its resurrected event stood up a raised hit, with nothing else", () => {
      const restore = message("monk.restore-life", [
        { kind: "resurrected", targetId: "ally", healthFraction: 0.5, energyFraction: 0.25 },
      ]);
      expect(signatureStrikeOf(restore)?.hits).toEqual([
        {
          id: "ally",
          damage: 0,
          burned: false,
          healed: 0,
          healedFor: 0,
          removed: 0,
          removedHexes: 0,
          removedEnchantments: 0,
          removedIds: [],
          healthLost: 0,
          energyLost: 0,
          energyGained: false,
          applied: [],
          knocked: false,
          marked: false,
          interrupted: false,
          raised: true,
          targeted: false,
          blocked: false,
          critical: false,
        },
      ]);
    });

    it("sums the caster's sacrifices, and makes no hit of the caster for them", () => {
      const infuse = message("monk.infuse-health", [
        { kind: "sacrifice", targetId: "me", amount: 60 },
        { kind: "sacrifice", targetId: "me", amount: 15 },
        { kind: "sacrifice", targetId: "them", amount: 40 },
        { kind: "heal", targetId: "ally", amount: 98 },
      ]);
      const strike = signatureStrikeOf(infuse);
      expect(strike?.casterPaid).toBe(75);
      expect(strike?.hits.map((hit) => hit.id)).toEqual(["ally"]);
      expect(signatureStrikeOf(mindBurn)?.casterPaid).toBe(0);
    });

    it("tells an Energy loss on its own caster, and makes no hit of the caster for it (#5466)", () => {
      const lord = (events: CombatMessage["events"]): CombatMessage =>
        message("mesmer.ether-lord", events);
      const shed = signatureStrikeOf(
        lord([
          { kind: "energy-loss", targetId: "me", amount: 14 },
          { kind: "status-applied", targetId: "them", statusId: "ether-lord", durationSeconds: 9 },
        ]),
      );
      expect(shed?.casterLost).toBe(true);
      expect(shed?.hits.map((hit) => hit.id)).toEqual(["them"]);
      expect(shed?.hits[0]?.energyLost).toBe(0);
      const foeOnly = signatureStrikeOf(
        lord([
          { kind: "energy-loss", targetId: "them", amount: 5 },
          { kind: "status-applied", targetId: "them", statusId: "ether-lord", durationSeconds: 9 },
        ]),
      );
      expect(foeOnly?.casterLost).toBe(false);
      expect(signatureStrikeOf(mindBurn)?.casterLost).toBe(false);
    });
  });

  it("marks a body an interrupt cut short, by either kind, and an interrupt alone is a hit (#5373)", () => {
    const leak = (events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      skillId: "mesmer.power-leak",
      events,
    });
    const cut = {
      id: "them",
      damage: 0,
      burned: false,
      healed: 0,
      healedFor: 0,
      removed: 0,
      removedHexes: 0,
      removedEnchantments: 0,
      removedIds: [],
      healthLost: 0,
      energyLost: 0,
      energyGained: false,
      applied: [],
      knocked: false,
      marked: false,
      interrupted: true,
      raised: false,
      targeted: false,
      blocked: false,
      critical: false,
    };
    expect(
      signatureStrikeOf(
        leak([{ kind: "interrupted", targetId: "them", skillId: "elementalist.fireball" }]),
      )?.hits,
    ).toEqual([cut]);
    expect(
      signatureStrikeOf(leak([{ kind: "attack-interrupted", targetId: "them" }]))?.hits,
    ).toEqual([cut]);
    expect(signatureStrikeOf(mindBurn)?.hits.every((hit) => !hit.interrupted)).toBe(true);
  });

  it("marks a block on a body the strike touched, and a block alone is no hit (#5499)", () => {
    const shot = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      skillId,
      events,
    });
    const blow = (targetId: string) =>
      ({ kind: "damage", targetId, amount: 20, unreduced: 20, critical: false }) as const;
    const splinter = signatureStrikeOf(
      shot("ranger.splinter-shot", [
        { kind: "attack-blocked", targetId: "them" },
        blow("them"),
        blow("near"),
      ]),
    );
    expect(splinter?.hits.map(({ id, damage, blocked }) => ({ id, damage, blocked }))).toEqual([
      { id: "them", damage: 1, blocked: true },
      { id: "near", damage: 1, blocked: false },
    ]);
    expect(
      signatureStrikeOf(
        shot("ranger.splinter-shot", [{ kind: "attack-blocked", targetId: "them" }]),
      )?.hits,
    ).toEqual([]);
    const dual = signatureStrikeOf(
      shot("ranger.dual-shot", [{ kind: "attack-blocked", targetId: "them" }, blow("them")]),
    );
    expect(dual?.hits.map(({ id, damage, blocked }) => ({ id, damage, blocked }))).toEqual([
      { id: "them", damage: 1, blocked: true },
    ]);
  });

  it("marks a critical blow on the body it struck, never one of its own or another (#5506)", () => {
    const keen = (events: CombatMessage["events"]): CombatMessage => ({
      ...mindBurn,
      skillId: "ranger.keen-arrow",
      events,
    });
    const blow = (targetId: string, critical: boolean) =>
      ({ kind: "damage", targetId, amount: 20, unreduced: 20, critical }) as const;
    // The blow that crit, and the `onCritical` packet after it, which never does.
    const critical = signatureStrikeOf(keen([blow("them", true), blow("them", false)]));
    expect(critical?.hits.map(({ id, damage, critical }) => ({ id, damage, critical }))).toEqual([
      { id: "them", damage: 2, critical: true },
    ]);
    const plain = signatureStrikeOf(keen([blow("them", false), blow("near", false)]));
    expect(plain?.hits.every((hit) => !hit.critical)).toBe(true);
    const one = signatureStrikeOf(keen([blow("them", true), blow("near", false)]));
    expect(one?.hits.map(({ id, critical }) => ({ id, critical }))).toEqual([
      { id: "them", critical: true },
      { id: "near", critical: false },
    ]);
  });

  it("makes a plain hit of a Bleeding alone on a foe, what Ulcerous Lungs' cough plays on (#5376)", () => {
    const cough: CombatMessage = {
      ...mindBurn,
      skillId: "necromancer.ulcerous-lungs",
      events: [
        { kind: "status-applied", targetId: "them", statusId: "bleeding", durationSeconds: 17 },
      ],
    };
    expect(signatureStrikeOf(cough)?.hits).toEqual([
      {
        id: "them",
        damage: 0,
        burned: false,
        healed: 0,
        healedFor: 0,
        removed: 0,
        removedHexes: 0,
        removedEnchantments: 0,
        removedIds: [],
        healthLost: 0,
        energyLost: 0,
        energyGained: false,
        knocked: false,
        marked: false,
        interrupted: false,
        raised: false,
        targeted: false,
        blocked: false,
        critical: false,
        applied: ["bleeding"],
      },
    ]);
  });

  it("hands a message that disabled skills to the lock layer, and no other (#5373)", () => {
    const fed: CombatMessage[] = [];
    const feed = (message: CombatMessage): void => {
      showCombatFeedback(
        {
          addFloatingText: () => undefined,
          addAreaFlash: () => undefined,
          addSwingFlash: () => undefined,
          addBeaconBolt: () => undefined,
          addImpacts: () => undefined,
          addParticleBursts: () => undefined,
          addShoutMarks: () => undefined,
          addEliteCasts: () => undefined,
          addBodyFlash: () => undefined,
          addSignatureStrike: () => undefined,
          addSkillLocks: (locked) => fed.push(locked),
          addGuardBeats: () => undefined,
          addSpentEnds: () => undefined,
          addSwingHits: () => undefined,
          addTurnBeats: () => undefined,
          addBackfires: () => undefined,
          addFired: () => undefined,
          addFavorDrops: () => undefined,
          addMinionBlow: () => undefined,
          addSpiritPayments: () => undefined,
          addSpiritDeaths: () => undefined,
          addSignetConsumed: () => undefined,
          seenSpirit: () => undefined,
          addSpiritShot: () => undefined,
          addRestorationBurst: () => undefined,
          addLifeBurst: () => undefined,
          addDestructionBurst: () => undefined,
          addSpiritTurns: () => undefined,
          lightSpirits: () => undefined,
          addDiseaseRuns: () => undefined,
          struckTwice: () => undefined,
        },
        message,
        SNAPSHOT,
        0,
        { floatingText: true },
      );
    };
    const lock: CombatMessage = {
      ...mindBurn,
      skillId: "mesmer.power-lock",
      events: [{ kind: "skill-disabled", targetId: "them", skillId: "x", seconds: 5 }],
    };
    feed(mindBurn);
    feed(lock);
    expect(fed).toEqual([lock]);
  });

  it("hands a message that blocked or missed to the guard beats, and no other (#5392)", () => {
    const fed: CombatMessage[] = [];
    const feed = (message: CombatMessage): void => {
      showCombatFeedback(
        {
          addFloatingText: () => undefined,
          addAreaFlash: () => undefined,
          addSwingFlash: () => undefined,
          addBeaconBolt: () => undefined,
          addImpacts: () => undefined,
          addParticleBursts: () => undefined,
          addShoutMarks: () => undefined,
          addEliteCasts: () => undefined,
          addBodyFlash: () => undefined,
          addSignatureStrike: () => undefined,
          addSkillLocks: () => undefined,
          addGuardBeats: (beaten) => fed.push(beaten),
          addSpentEnds: () => undefined,
          addSwingHits: () => undefined,
          addTurnBeats: () => undefined,
          addBackfires: () => undefined,
          addFired: () => undefined,
          addFavorDrops: () => undefined,
          addMinionBlow: () => undefined,
          addSpiritPayments: () => undefined,
          addSpiritDeaths: () => undefined,
          addSignetConsumed: () => undefined,
          seenSpirit: () => undefined,
          addSpiritShot: () => undefined,
          addRestorationBurst: () => undefined,
          addLifeBurst: () => undefined,
          addDestructionBurst: () => undefined,
          addSpiritTurns: () => undefined,
          lightSpirits: () => undefined,
          addDiseaseRuns: () => undefined,
          struckTwice: () => undefined,
        },
        message,
        SNAPSHOT,
        0,
        { floatingText: true },
      );
    };
    const blocked: CombatMessage = {
      ...mindBurn,
      events: [{ kind: "attack-blocked", targetId: "them" }],
    };
    const missed: CombatMessage = {
      ...mindBurn,
      events: [{ kind: "attack-missed", targetId: "them" }],
    };
    feed(mindBurn);
    feed(blocked);
    feed(missed);
    expect(fed).toEqual([blocked, missed]);
  });

  it("is nothing for a skill with no signature strike", () => {
    expect(signatureStrikeOf({ ...mindBurn, skillId: "monk.healing-breeze" })).toBeUndefined();
    expect(signatureStrikeOf({ ...mindBurn, cause: "weapon" })).toBeUndefined();
  });

  it("plays the strike in place of the generic mark, and keeps the numbers", () => {
    const strikes: SignatureStrike[] = [];
    const impacts: Impact[] = [];
    const texts: FloatingText[] = [];
    showCombatFeedback(
      {
        addFloatingText: (text) => texts.push(text),
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: (added) => impacts.push(...added),
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (strike) => strikes.push(strike),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      mindBurn,
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(strikes).toHaveLength(1);
    expect(impacts).toEqual([]);
    expect(texts.length).toBeGreaterThan(0);
  });
});

describe("a strike's Energy gained (#5476)", () => {
  it("marks a hit that gained Energy, and makes no hit of a gain on its own", () => {
    const strike = signatureStrikeOf({
      casterSessionId: "me",
      cause: "skill",
      skillId: "mesmer.power-return",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "interrupted", targetId: "them", skillId: "elementalist.fireball" },
        { kind: "energy-gain", targetId: "them", amount: 5 },
        { kind: "energy-gain", targetId: "other", amount: 5 },
      ],
    });
    expect(strike?.hits.map((each) => [each.id, each.energyGained])).toEqual([["them", true]]);
    expect(strike?.energy).toBe(false);
  });

  it("makes a hit of each ally Never Give Up! gave Energy, and only for its art (#5890)", () => {
    const shout: CombatMessage = {
      casterSessionId: "me",
      cause: "skill",
      skillId: "paragon.never-give-up",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "skill-used", casterId: "me", skillId: "paragon.never-give-up", targetId: "me" },
        { kind: "energy-gain", targetId: "me", amount: 5 },
        { kind: "energy-gain", targetId: "them", amount: 5 },
        { kind: "energy-gain", targetId: "other", amount: 5 },
      ],
    };
    const strike = signatureStrikeOf(shout);
    expect(strike?.energy).toBe(true);
    expect(strike?.hits.map((each) => [each.id, each.energyGained])).toEqual([
      ["them", true],
      ["other", true],
    ]);
    // The same message under Never Surrender!'s art, which does not ask.
    const other = signatureStrikeOf({ ...shout, skillId: "paragon.never-surrender" });
    expect(signatureOf("paragon.never-surrender")?.impact?.energyGainHits).toBeUndefined();
    expect(other?.energy).toBe(true);
    expect(other?.hits).toEqual([]);
  });
});

describe("playsAtCaster (#5386)", () => {
  /** A spell cast on Master of Magic's wearer: its status trigger only gives it Energy. */
  const beat: CombatMessage = {
    casterSessionId: "me",
    cause: "skill",
    skillId: "elementalist.master-of-magic",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "energy-gain", targetId: "me", amount: 4 }],
  };

  it("plays an Energy-only strike at its caster for an art that draws it, and only then", () => {
    const strike = signatureStrikeOf(beat);
    const art = signatureOf("elementalist.master-of-magic")?.impact;
    const other = signatureOf("elementalist.mind-burn")?.impact;
    if (strike === undefined || art === undefined || other === undefined) {
      throw new Error("Master of Magic and Mind Burn have impacts");
    }
    expect(strike).toMatchObject({ onCaster: false, hits: [], energy: true });
    expect(playsAtCaster(strike, art)).toBe(true);
    expect(playsAtCaster(strike, other)).toBe(false);
    expect(playsAtCaster({ ...strike, energy: false }, art)).toBe(false);
  });

  it("plays a hitless strike cast on its caster for any art, and none with a hit", () => {
    const strike = signatureStrikeOf(beat);
    const other = signatureOf("elementalist.mind-burn")?.impact;
    if (strike === undefined || other === undefined) {
      throw new Error("Master of Magic and Mind Burn have impacts");
    }
    expect(playsAtCaster({ ...strike, energy: false, onCaster: true }, other)).toBe(true);
    const struck = signatureStrikeOf({
      ...beat,
      events: [...beat.events, { kind: "heal", targetId: "me", amount: 20 }],
    });
    expect(struck !== undefined && playsAtCaster(struck, other)).toBe(false);
  });

  it("plays a strike that only stepped its caster for an art that draws it, and only then (#6008)", () => {
    const back = signatureStrikeOf({
      ...beat,
      skillId: "assassin.shadow-fang",
      events: [{ kind: "shadow-stepped-back", targetId: "me" }],
    });
    const art = signatureOf("assassin.shadow-fang")?.impact;
    const other = signatureOf("elementalist.mind-burn")?.impact;
    if (back === undefined || art === undefined || other === undefined) {
      throw new Error("Shadow Fang and Mind Burn have impacts");
    }
    expect(playsAtCaster(back, art)).toBe(true);
    expect(playsAtCaster(back, other)).toBe(false);
    expect(playsAtCaster({ ...back, stepped: false }, art)).toBe(false);
  });

  it("knows its caster stepped away, and not another body's step (#6023)", () => {
    const away = (targetId: string) =>
      signatureStrikeOf({
        ...beat,
        skillId: "assassin.heart-of-shadow",
        events: [
          {
            kind: "skill-used",
            casterId: "me",
            skillId: "assassin.heart-of-shadow",
            targetId: "me",
          },
          { kind: "shadow-stepped-away", targetId },
        ],
      });
    expect(away("me")).toMatchObject({ stepped: true, onCaster: true, hits: [] });
    expect(away("them")).toMatchObject({ stepped: false });
  });

  it("knows its caster traded places, and not another's trade (#6043)", () => {
    const swapped = (targetId: string) =>
      signatureStrikeOf({
        ...beat,
        skillId: "assassin.swap",
        events: [{ kind: "shadow-swapped", targetId, withId: "minion" }],
      });
    expect(swapped("me")).toMatchObject({ stepped: true, hits: [] });
    expect(swapped("them")).toBeUndefined();
  });
});

describe("the rider preparations' messages (#5517)", () => {
  /** Marksman's Wager's trigger on an arrow that failed: its only event takes the bearer's Energy. */
  const lost: CombatMessage = {
    casterSessionId: "me",
    cause: "skill",
    skillId: "ranger.marksmans-wager",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "energy-loss", targetId: "me", amount: 10 }],
  };

  it("plays a hitless Energy loss at the caster only for an art that draws it", () => {
    const strike = signatureStrikeOf(lost);
    const art = signatureOf("ranger.marksmans-wager")?.impact;
    const other = signatureOf("elementalist.mind-burn")?.impact;
    if (strike === undefined || art === undefined || other === undefined) {
      throw new Error("Marksman's Wager and Mind Burn have impacts");
    }
    expect(strike).toMatchObject({ onCaster: false, hits: [], casterLost: true, energy: false });
    expect(playsAtCaster(strike, art)).toBe(true);
    expect(playsAtCaster(strike, other)).toBe(false);
    expect(playsAtCaster({ ...strike, casterLost: false }, art)).toBe(false);
  });

  it("leaves a loss cast on its caster playing there for any art, as Ether Lord's", () => {
    const strike = signatureStrikeOf(lost);
    const lord = signatureOf("mesmer.ether-lord")?.impact;
    if (strike === undefined || lord === undefined) {
      throw new Error("Marksman's Wager and Ether Lord have impacts");
    }
    expect(lord.casterLostOnly).toBeUndefined();
    expect(playsAtCaster({ ...strike, onCaster: true }, lord)).toBe(true);
    expect(playsAtCaster(strike, lord)).toBe(false);
  });

  it("plays a hitless spend of the caster's status at the caster only for an art that opts in (#5757)", () => {
    const spent = signatureStrikeOf({
      ...lost,
      events: [{ kind: "status-removed", targetId: "me", statusId: "vow-of-strength" }],
    });
    const art = signatureOf("ranger.marksmans-wager")?.impact;
    if (spent === undefined || art === undefined) {
      throw new Error("Marksman's Wager has an impact");
    }
    const opted = { ...art, casterRemovedOnly: true } as const;
    expect(spent).toMatchObject({
      hits: [],
      casterRemoved: ["vow-of-strength"],
      casterLost: false,
    });
    expect(playsAtCaster(spent, opted)).toBe(true);
    expect(playsAtCaster(spent, art)).toBe(false);
    expect(playsAtCaster({ ...spent, casterRemoved: [] }, opted)).toBe(false);
    const struck = signatureStrikeOf({
      ...lost,
      events: [
        { kind: "damage", targetId: "them", amount: 20, unreduced: 20, critical: false },
        { kind: "status-removed", targetId: "me", statusId: "vow-of-strength" },
      ],
    });
    expect(struck?.casterRemoved).toEqual(["vow-of-strength"]);
    expect(struck !== undefined && playsAtCaster(struck, opted)).toBe(false);
  });

  it("plays a hitless use of the caster's status at the caster only for an art that opts in: Shield of Force (#6018)", () => {
    const caught = signatureStrikeOf({
      ...lost,
      events: [
        { kind: "status-expired", targetId: "me", statusId: "shield-of-force" },
        { kind: "status-expired", targetId: "them", statusId: "echo" },
      ],
    });
    const art = signatureOf("ranger.marksmans-wager")?.impact;
    if (caught === undefined || art === undefined) {
      throw new Error("Marksman's Wager has an impact");
    }
    const opted = { ...art, casterExpiredOnly: true } as const;
    expect(caught).toMatchObject({ casterExpired: ["shield-of-force"], casterRemoved: [] });
    expect(playsAtCaster({ ...caught, hits: [] }, opted)).toBe(true);
    expect(playsAtCaster({ ...caught, hits: [] }, art)).toBe(false);
    expect(playsAtCaster({ ...caught, hits: [], casterExpired: [] }, opted)).toBe(false);
    expect(
      Object.entries(SKILL_SIGNATURES)
        .filter(([, signature]) => signature?.impact?.casterExpiredOnly === true)
        .map(([id]) => id),
    ).toEqual(["dervish.shield-of-force"]);
  });

  it("plays a hitless spend at the caster only for the four Dervish attacks that spend on a miss (#5757, #5758), Ebon Dust Aura's cure (#5995), Guiding Hands' (#6005), Enchanted Haste's (#6006), Signet of Malice's (#6044), Signet of Pious Restraint's (#6022), Rending Touch's (#6036) and the two Pious stances' (#6037)", () => {
    const opted = Object.entries(SKILL_SIGNATURES)
      .filter(([, signature]) => signature?.impact?.casterRemovedOnly === true)
      .map(([id]) => id)
      .sort();
    expect(opted).toEqual([
      "assassin.signet-of-malice",
      "dervish.ebon-dust-aura",
      "dervish.enchanted-haste",
      "dervish.guiding-hands",
      "dervish.irresistible-sweep",
      "dervish.pious-assault",
      "dervish.pious-fury",
      "dervish.pious-haste",
      "dervish.rending-touch",
      "dervish.signet-of-pious-restraint",
      "dervish.twin-moon-sweep",
      "dervish.wearying-strike",
    ]);
  });

  it("gives Barbed Arrows' rider message beside the arrow's its one hit, the bleed applied", () => {
    const strike = signatureStrikeOf({
      ...lost,
      skillId: "ranger.barbed-arrows",
      events: [
        { kind: "status-applied", targetId: "them", statusId: "bleeding", durationSeconds: 15 },
      ],
    });
    expect(strike?.hits).toHaveLength(1);
    expect(strike?.hits[0]).toMatchObject({ id: "them", damage: 0, applied: ["bleeding"] });
  });
});

describe("the Ranger's splash and dirt messages (#5533)", () => {
  const message = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives Whirling Defense's splash a hit on each foe it damaged", () => {
    const strike = signatureStrikeOf(
      message("ranger.whirling-defense", [
        { kind: "damage", targetId: "a", amount: 10, unreduced: 10, critical: false },
        { kind: "damage", targetId: "b", amount: 10, unreduced: 10, critical: false },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.damage])).toEqual([
      ["a", 1],
      ["b", 1],
    ]);
  });

  it("gives Throw Dirt a hit on each foe it blinded, the blind applied", () => {
    const strike = signatureStrikeOf(
      message("ranger.throw-dirt", [
        { kind: "skill-used", casterId: "me", skillId: "ranger.throw-dirt", targetId: "a" },
        { kind: "status-applied", targetId: "a", statusId: "blind", durationSeconds: 12.6 },
        { kind: "status-applied", targetId: "b", statusId: "blind", durationSeconds: 12.6 },
      ]),
    );
    expect(strike?.hits).toHaveLength(2);
    for (const hit of strike?.hits ?? []) {
      expect(hit.applied).toContain("blind");
    }
  });

  it("gives Whirling Defense's cast no damaged hit, so its splash paints nothing for it", () => {
    const strike0 = signatureStrikeOf(
      message("ranger.whirling-defense", [
        { kind: "skill-used", casterId: "me", skillId: "ranger.whirling-defense", targetId: "me" },
        {
          kind: "status-applied",
          targetId: "me",
          statusId: "whirling-defense",
          durationSeconds: 17.6,
        },
      ]),
    );
    const art = signatureOf("ranger.whirling-defense")?.impact;
    if (strike0 === undefined || art === undefined) {
      throw new Error("Whirling Defense has an impact");
    }
    // Its own stance going on marks the Ranger, a hit with no damage.
    expect(strike0.hits.map((hit) => [hit.id, hit.damage, hit.marked])).toEqual([["me", 0, true]]);
    const frame = strike(0.05, { hits: [{ ...hitOf(), damage: 0, marked: true }] });
    expect(
      seen((painter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      }),
    ).toEqual([]);
  });
});

describe("Serpent's Quickness's break (#5557)", () => {
  const message = (events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId: "ranger.serpents-quickness",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives the break's own message one hit, the Ranger, with the stance removed", () => {
    const strike = signatureStrikeOf(
      message([{ kind: "status-removed", targetId: "me", statusId: "serpents-quickness" }]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.removedIds])).toEqual([
      ["me", ["serpents-quickness"]],
    ]);
  });

  it("gives the cast a marked Ranger hit with nothing removed", () => {
    const strike = signatureStrikeOf(
      message([
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "ranger.serpents-quickness",
          targetId: "me",
        },
        {
          kind: "status-applied",
          targetId: "me",
          statusId: "serpents-quickness",
          durationSeconds: 14,
        },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.marked, hit.removedIds])).toEqual([
      ["me", true, []],
    ]);
  });
});

describe("the Ranger's venom messages (#5567)", () => {
  const message = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives each Incendiary Arrows land one burned hit, not targeted, and no area", () => {
    const strike = signatureStrikeOf(
      message("ranger.incendiary-arrows", [
        { kind: "damage", targetId: "a", amount: 20, unreduced: 20, critical: false },
        { kind: "status-applied", targetId: "a", statusId: "burning", durationSeconds: 3 },
      ]),
    );
    expect(strike?.area).toBeUndefined();
    expect(strike?.hits.map((hit) => [hit.id, hit.burned, hit.targeted])).toEqual([
      ["a", true, false],
    ]);
  });

  it("gives Poison Tip Signet's rider one hit on its foe with the poison applied", () => {
    const strike = signatureStrikeOf(
      message("ranger.poison-tip-signet", [
        { kind: "status-applied", targetId: "a", statusId: "poison", durationSeconds: 18 },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.applied])).toEqual([["a", ["poison"]]]);
  });

  it("gives Antidote Signet the Ranger as its one hit with all it took, and no hit when it took nothing", () => {
    const took = signatureStrikeOf(
      message("ranger.antidote-signet", [
        { kind: "status-removed", targetId: "me", statusId: "poison" },
        { kind: "status-removed", targetId: "me", statusId: "blind" },
      ]),
    );
    expect(took?.hits.map((hit) => [hit.id, hit.removedIds])).toEqual([
      ["me", ["poison", "blind"]],
    ]);
    const nothing = signatureStrikeOf(
      message("ranger.antidote-signet", [
        { kind: "skill-used", casterId: "me", skillId: "ranger.antidote-signet", targetId: "me" },
      ]),
    );
    expect(nothing).toMatchObject({ onCaster: true, hits: [] });
  });
});

describe("the Ranger's trap messages (#5582)", () => {
  const spring = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    area: { x: 400, y: 300, radius: 81 },
    events,
  });

  it("gives a Barbed Trap spring one hit with both its conditions applied, at the trap", () => {
    const strike = signatureStrikeOf(
      spring("ranger.barbed-trap", [
        { kind: "damage", targetId: "a", amount: 30, unreduced: 30, critical: false },
        { kind: "status-applied", targetId: "a", statusId: "crippled", durationSeconds: 15 },
        { kind: "status-applied", targetId: "a", statusId: "bleeding", durationSeconds: 15 },
      ]),
    );
    expect(strike?.area).toEqual({ x: 400, y: 300, radius: 81 });
    expect(strike?.hits.map((hit) => [hit.id, hit.damage, hit.applied])).toEqual([
      ["a", 1, ["crippled", "bleeding"]],
    ]);
  });

  it("gives a Tripwire spring that knocks its foe a knocked hit", () => {
    const strike = signatureStrikeOf(
      spring("ranger.tripwire", [
        { kind: "damage", targetId: "a", amount: 20, unreduced: 20, critical: false },
        { kind: "knocked-down", targetId: "a", durationSeconds: 2 },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.knocked])).toEqual([["a", true]]);
  });

  it("gives a Snare spring a hit with no damage, the cripple alone", () => {
    const strike = signatureStrikeOf(
      spring("ranger.snare", [
        { kind: "status-applied", targetId: "a", statusId: "crippled", durationSeconds: 15 },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.damage, hit.applied])).toEqual([
      ["a", 0, ["crippled"]],
    ]);
  });

  it("gives the laying no hit, on the Ranger", () => {
    const { area: _area, ...laying } = spring("ranger.barbed-trap", [
      { kind: "skill-used", casterId: "me", skillId: "ranger.barbed-trap", targetId: "me" },
    ]);
    const strike = signatureStrikeOf(laying);
    expect(strike).toMatchObject({ onCaster: true, hits: [] });
  });
});

describe("the Ranger's preparation riders (#5568)", () => {
  const message = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives Ignite Arrows' rider the struck foe then each adjacent foe it damaged, in that order", () => {
    const strike = signatureStrikeOf(
      message("ranger.ignite-arrows", [
        { kind: "damage", targetId: "a", amount: 15, unreduced: 15, critical: false },
        { kind: "damage", targetId: "b", amount: 15, unreduced: 15, critical: false },
        { kind: "damage", targetId: "c", amount: 15, unreduced: 15, critical: false },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.damage, hit.targeted])).toEqual([
      ["a", 1, false],
      ["b", 1, false],
      ["c", 1, false],
    ]);
  });

  it("gives Choking Gas's rider a hit only on a foe whose spell it cut, and none for a miss alone", () => {
    const cut = signatureStrikeOf(
      message("ranger.choking-gas", [
        { kind: "interrupted", targetId: "a", skillId: "elementalist.fireball" },
        { kind: "interrupt-missed", targetId: "b", refusedSkillId: null },
      ]),
    );
    expect(cut?.hits.map((hit) => [hit.id, hit.interrupted])).toEqual([["a", true]]);
    const missed = signatureStrikeOf(
      message("ranger.choking-gas", [
        { kind: "interrupt-missed", targetId: "b", refusedSkillId: null },
      ]),
    );
    expect(missed?.hits ?? []).toEqual([]);
  });

  it("gives Apply Poison's rider one hit with the poison applied", () => {
    const strike = signatureStrikeOf(
      message("ranger.apply-poison", [
        { kind: "status-applied", targetId: "a", statusId: "poison", durationSeconds: 15 },
      ]),
    );
    expect(strike?.hits.map((hit) => [hit.id, hit.applied])).toEqual([["a", ["poison"]]]);
  });
});

describe("the Ranger's wild feeds (#5558)", () => {
  const message = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("plays the catch's and the peck's own messages at the Ranger, with Energy and no hit", () => {
    for (const id of ["ranger.storm-chaser", "ranger.scavengers-focus"]) {
      const strike = signatureStrikeOf(
        message(id, [{ kind: "energy-gain", targetId: "me", amount: 4 }]),
      );
      const art = signatureOf(id)?.impact;
      if (strike === undefined || art === undefined) {
        throw new Error(`${id} has an impact`);
      }
      expect(strike, id).toMatchObject({ hits: [], energy: true });
      expect(playsAtCaster(strike, art), id).toBe(true);
    }
  });

  it("gives each one's cast a marked Ranger hit, without Energy", () => {
    for (const [id, statusId] of [
      ["ranger.storm-chaser", "storm-chaser"],
      ["ranger.scavengers-focus", "scavengers-focus"],
    ] as const) {
      const strike = signatureStrikeOf(
        message(id, [
          { kind: "skill-used", casterId: "me", skillId: id, targetId: "me" },
          { kind: "status-applied", targetId: "me", statusId, durationSeconds: 14 },
        ]),
      );
      expect(strike?.energy, id).toBe(false);
      expect(
        strike?.hits.map((hit) => [hit.id, hit.marked]),
        id,
      ).toEqual([["me", true]]);
    }
  });
});

describe("a lengthened recharge (#5502)", () => {
  /** Rage of the Ntouka's trigger on an adrenal use: its only event lengthens the bearer's recharge. */
  const rage: CombatMessage = {
    casterSessionId: "me",
    cause: "skill",
    skillId: "warrior.rage-of-the-ntouka",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [
      { kind: "recharge-lengthened", targetId: "me", skillId: "warrior.bulls-strike", seconds: 3 },
    ],
  };

  it("hits nobody and plays at the caster only for an art that draws it", () => {
    const strike = signatureStrikeOf(rage);
    const art = signatureOf("warrior.rage-of-the-ntouka")?.impact;
    const other = signatureOf("elementalist.mind-burn")?.impact;
    if (strike === undefined || art === undefined || other === undefined) {
      throw new Error("Rage of the Ntouka and Mind Burn have impacts");
    }
    expect(strike).toMatchObject({ onCaster: false, hits: [], lengthened: true, energy: false });
    expect(playsAtCaster(strike, art)).toBe(true);
    expect(playsAtCaster(strike, other)).toBe(false);
    expect(playsAtCaster({ ...strike, lengthened: false }, art)).toBe(false);
  });

  it("is never set by a recharge lengthened on another body", () => {
    const strike = signatureStrikeOf({
      ...rage,
      events: [
        {
          kind: "recharge-lengthened",
          targetId: "them",
          skillId: "warrior.bulls-strike",
          seconds: 3,
        },
      ],
    });
    expect(strike?.lengthened).toBe(false);
  });
});

describe("turnBeatsOf (#5394)", () => {
  /** A swing by `caster` with `events`; "me" is on team 0, "them" on team 1. */
  const swing = (caster: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: caster,
    cause: "weapon",
    skillId: "",
    weaponId: "sword",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const teamOf = (id: string): number | undefined =>
    id === "me" ? 0 : id === "them" ? 1 : undefined;

  it("turns a spent reversal into its heal, or 0 with none", () => {
    const spent = {
      kind: "status-expired",
      targetId: "me",
      statusId: "reversal-of-fortune",
    } as const;
    expect(
      turnBeatsOf(swing("them", [spent, { kind: "heal", targetId: "me", amount: 67 }]), teamOf),
    ).toEqual(new Map([["me", 67]]));
    expect(turnBeatsOf(swing("them", [spent]), teamOf)).toEqual(new Map([["me", 0]]));
    expect(
      turnBeatsOf(
        swing("them", [{ kind: "status-expired", targetId: "me", statusId: "life-sheath" }]),
        teamOf,
      ),
    ).toEqual(new Map([["me", 0]]));
  });

  it("turns a heal in a foe's message, not in an ally's or an unknown caster's", () => {
    const heal = { kind: "heal", targetId: "me", amount: 49 } as const;
    expect(turnBeatsOf(swing("them", [heal]), teamOf)).toEqual(new Map([["me", 49]]));
    expect(turnBeatsOf(swing("me", [heal]), teamOf).size).toBe(0);
    expect(turnBeatsOf(swing("gone", [heal]), teamOf).size).toBe(0);
  });

  it("takes nothing from another status running out", () => {
    const other = { kind: "status-expired", targetId: "me", statusId: "guardian" } as const;
    expect(turnBeatsOf(swing("me", [other]), teamOf).size).toBe(0);
  });

  it("hands a turned message to the scene, and no other", () => {
    const fed: ReadonlyMap<string, number>[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: (turned: ReadonlyMap<string, number>) => fed.push(turned),
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const snapshot = { ...SNAPSHOT, players: [player("me"), { ...player("them"), team: 1 }] };
    showCombatFeedback(
      sink,
      swing("them", [{ kind: "heal", targetId: "me", amount: 30 }]),
      snapshot,
      0,
      { floatingText: true },
    );
    showCombatFeedback(
      sink,
      swing("me", [{ kind: "heal", targetId: "me", amount: 30 }]),
      snapshot,
      0,
      { floatingText: true },
    );
    expect(fed).toEqual([new Map([["me", 30]])]);
  });

  it("hands the scene a minion's blow, and none for a plain swing (#5416)", () => {
    const blows: MinionBlow[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: (blow: MinionBlow) => blows.push(blow),
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const horror = {
      ownerId: "necro",
      kind: "minion",
      look: "vampiric-horror",
      mode: null,
      armedAttack: null,
      leaderId: null,
      auraRadius: null,
      skillId: null,
    } as const;
    const snapshot = {
      ...SNAPSHOT,
      players: [{ ...player("me"), creature: horror }, player("them"), player("necro")],
    };
    const bite = (events: CombatMessage["events"]): CombatMessage => ({
      casterSessionId: "me",
      cause: "weapon",
      skillId: "",
      weaponId: "unarmed",
      attributeId: "",
      doubleStrike: false,
      events,
    });
    const hit = {
      kind: "damage",
      targetId: "them",
      amount: 20,
      unreduced: 20,
      critical: false,
    } as const;
    showCombatFeedback(sink, bite([hit]), snapshot, 0, { floatingText: true });
    showCombatFeedback(
      sink,
      bite([hit, { kind: "heal", targetId: "necro", amount: 20 }]),
      snapshot,
      0,
      { floatingText: true },
    );
    expect(blows).toEqual([
      {
        minionId: "me",
        look: "vampiric-horror",
        ownerId: "necro",
        targetId: "them",
        bled: false,
        fed: true,
        ownerPaid: false,
      },
    ]);
  });

  it("drops the Divine Favor on its body, doubled under its caster's Smiter's Boon (#5433)", () => {
    const fed: FavorDrop[][] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: (drops: readonly FavorDrop[]) => fed.push([...drops]),
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const smite = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
      casterSessionId: "me",
      cause: "skill",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      skillId,
      events,
    });
    const favored = smite("monk.strength-of-honor", [
      { kind: "heal", targetId: "them", amount: 76, divineFavor: true },
    ]);
    const boon = { id: "smiters-boon" as const, endsAt: 10, durationSeconds: 4, casterId: "me" };
    const plain = { ...SNAPSHOT, players: [player("me"), player("them")] };
    const booned = {
      ...SNAPSHOT,
      players: [{ ...player("me"), statuses: [boon] }, player("them")],
    };
    showCombatFeedback(sink, favored, plain, 0, { floatingText: true });
    showCombatFeedback(sink, favored, booned, 0, { floatingText: true });
    // A heal that is not the favor drops nothing.
    showCombatFeedback(
      sink,
      smite("monk.orison-of-healing", [{ kind: "heal", targetId: "them", amount: 70 }]),
      plain,
      0,
      { floatingText: true },
    );
    expect(fed).toEqual([
      [{ anchorId: "them", doubled: false }],
      [{ anchorId: "them", doubled: true }],
    ]);
  });

  it("hands a backfired swing to the scene, and no other (#5425)", () => {
    const fed: CombatMessage[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: (message: CombatMessage) => fed.push(message),
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const snapshot = { ...SNAPSHOT, players: [player("me"), { ...player("them"), team: 1 }] };
    const backfired = swing("them", [
      { kind: "damage", targetId: "them", amount: 40, unreduced: 40, critical: false },
      { kind: "attack-backfired", targetId: "me" },
    ]);
    showCombatFeedback(sink, backfired, snapshot, 0, { floatingText: true });
    showCombatFeedback(
      sink,
      swing("them", [
        { kind: "damage", targetId: "me", amount: 40, unreduced: 40, critical: false },
      ]),
      snapshot,
      0,
      { floatingText: true },
    );
    expect(fed).toEqual([backfired]);
  });

  it("hands a skill's own message to the scene as fired, and no swing (E2); every message that did damage as a swing's hits (#6018)", () => {
    const fed: CombatMessage[] = [];
    const struck: CombatMessage[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: (message: CombatMessage) => struck.push(message),
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: (message: CombatMessage) => fed.push(message),
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const snapshot = { ...SNAPSHOT, players: [player("me"), { ...player("them"), team: 1 }] };
    const hit = swing("me", [
      { kind: "status-applied", targetId: "them", statusId: "bleeding", durationSeconds: 15 },
    ]);
    const bleed: CombatMessage = {
      ...hit,
      cause: "skill",
      skillId: "assassin.sharpen-daggers",
      weaponId: "",
    };
    showCombatFeedback(sink, hit, snapshot, 0, { floatingText: true });
    showCombatFeedback(sink, bleed, snapshot, 0, { floatingText: true });
    expect(fed).toEqual([bleed]);
    expect(struck).toEqual([]);
    const blow = swing("me", [
      { kind: "damage", targetId: "them", amount: 40, unreduced: 40, critical: false },
    ]);
    showCombatFeedback(sink, blow, snapshot, 0, { floatingText: true });
    expect(struck).toEqual([blow]);
    expect(fed).toEqual([bleed]);
  });
});

describe("the targeted hit (#5413)", () => {
  const cast = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "skill-used", casterId: "me", skillId, targetId: "them" }, ...events],
  });
  const targetedOf = (message: CombatMessage) =>
    signatureStrikeOf(message)?.hits.map(({ id, targeted }) => [id, targeted]);

  it("marks Taste of Pain's target, healed or not, and never the caster it heals", () => {
    const taste = cast("necromancer.taste-of-pain", [
      { kind: "heal", targetId: "me", amount: 126 },
    ]);
    expect(targetedOf(taste)).toEqual([
      ["me", false],
      ["them", true],
    ]);
    // The failed test: no heal, and its target still has the hit.
    expect(targetedOf(cast("necromancer.taste-of-pain", []))).toEqual([["them", true]]);
  });

  it("marks a Deathly Swarm's struck foe, not the two it splashed", () => {
    const damage = (targetId: string) =>
      ({ kind: "damage", targetId, amount: 78, unreduced: 78, critical: false }) as const;
    const swarm = cast("necromancer.deathly-swarm", [
      damage("them"),
      damage("left"),
      damage("right"),
    ]);
    expect(targetedOf(swarm)).toEqual([
      ["them", true],
      ["left", false],
      ["right", false],
    ]);
  });

  it("marks nobody for a skill used on its caster", () => {
    const self: CombatMessage = {
      ...cast("necromancer.deathly-chill", []),
      events: [
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "necromancer.deathly-chill",
          targetId: "me",
        },
        { kind: "damage", targetId: "them", amount: 41, unreduced: 41, critical: false },
      ],
    };
    expect(targetedOf(self)).toEqual([["them", false]]);
  });
});

describe("diseaseRunsOf (#5414)", () => {
  /** An entry as `#spreadStatuses` logs a catch: degeneration, one spread. */
  const caught = (statusId: StatusId, fromId: string, targetId: string): CombatMessage => ({
    casterSessionId: fromId,
    cause: "degeneration",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    skillId: "",
    events: [{ kind: "status-spread", targetId, fromId, statusId }],
  });

  it("is each Disease catch, from its carrier to its catcher", () => {
    expect(diseaseRunsOf(caught("disease", "w", "a"))).toEqual([{ fromId: "w", targetId: "a" }]);
  });

  it("ignores every other spreading status", () => {
    expect(diseaseRunsOf(caught("poison", "w", "a"))).toEqual([]);
  });

  it("still makes no strike of a degeneration entry", () => {
    expect(signatureStrikeOf(caught("disease", "w", "a"))).toBe(undefined);
  });

  it("hands the runs to the scene", () => {
    const fed: (readonly { fromId: string; targetId: string }[])[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => undefined,
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: (runs: readonly { fromId: string; targetId: string }[]) => fed.push(runs),
      struckTwice: () => undefined,
    };
    const snapshot = { ...SNAPSHOT, players: [player("w"), player("a")] };
    showCombatFeedback(sink, caught("disease", "w", "a"), snapshot, 0, { floatingText: true });
    showCombatFeedback(sink, caught("poison", "w", "a"), snapshot, 0, { floatingText: true });
    expect(fed).toEqual([[{ fromId: "w", targetId: "a" }]]);
  });
});

describe("guard beats (#5392, #5461)", () => {
  it("hands a message with only an interrupt missed to the guard beats", () => {
    const guarded: CombatMessage[] = [];
    const message: CombatMessage = {
      casterSessionId: "them",
      cause: "skill",
      skillId: "mesmer.power-spike",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "interrupt-missed", targetId: "me", refusedSkillId: null }],
    };
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: (each) => guarded.push(each),
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(guarded).toEqual([message]);
  });
});

/** The impacts and signature strikes a scene is asked for, for one skill's damage. */
function marksShown(
  skillId: string,
  events: CombatMessage["events"] = [
    { kind: "damage", targetId: "foe", amount: 34, unreduced: 34, critical: false },
  ],
): { impacts: Impact[]; strikes: number } {
  const impacts: Impact[] = [];
  let strikes = 0;
  showCombatFeedback(
    {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: (added) => impacts.push(...added),
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: () => {
        strikes += 1;
      },
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    },
    {
      casterSessionId: "me",
      cause: "skill",
      skillId,
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events,
    },
    SNAPSHOT,
    0,
    { floatingText: true },
  );
  return { impacts, strikes };
}

describe("the gold star under an attack's signature (#5451)", () => {
  it("keeps the star for an attack skill with a signature strike", () => {
    expect(signatureOf("warrior.power-attack")?.impact).toBeDefined();
    const { impacts, strikes } = marksShown("warrior.power-attack");
    expect(strikes).toBe(1);
    expect(impacts.map((impact) => impact.anchorId)).toEqual(["foe"]);
  });

  it("still drops the generic mark for a spell with a signature strike", () => {
    expect(signatureOf("elementalist.fireball")?.impact).toBeDefined();
    const { impacts, strikes } = marksShown("elementalist.fireball");
    expect(strikes).toBe(1);
    expect(impacts).toEqual([]);
  });

  /** A message under `skillId` from "me", for `signatureStrikeOf`. */
  const under = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const cut = { kind: "interrupted", targetId: "foe", skillId: "mesmer.empathy" } as const;
  const damage = {
    kind: "damage",
    targetId: "foe",
    amount: 34,
    unreduced: 34,
    critical: false,
  } as const;

  it("strikes for a Disrupting Accuracy rider with one cut hit, and no star (#5488)", () => {
    const rider = signatureStrikeOf(under("ranger.disrupting-accuracy", [cut]));
    expect(rider?.hits).toHaveLength(1);
    expect(rider?.hits[0]).toMatchObject({ interrupted: true, damage: 0 });
    const { impacts, strikes } = marksShown("ranger.disrupting-accuracy", [cut]);
    expect(strikes).toBe(1);
    expect(impacts).toEqual([]);
  });

  it("keeps the star for a Savage Shot that cut (#5488)", () => {
    expect(
      signatureStrikeOf(under("ranger.savage-shot", [damage, cut]))?.hits[0]?.interrupted,
    ).toBe(true);
    const { impacts, strikes } = marksShown("ranger.savage-shot", [damage, cut]);
    expect(strikes).toBe(1);
    expect(impacts.map((impact) => impact.anchorId)).toEqual(["foe"]);
  });
});

describe("spiritPaymentsOf and spiritDeathsOf (#5511)", () => {
  /** A holder's payment as the sim logs it: a skill message with no source and no skill. */
  const paid = (targetId: string, statusId: StatusId, amount: number): CombatMessage => ({
    casterSessionId: targetId,
    cause: "skill",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    skillId: "",
    events: [{ kind: "health-lost", targetId, amount, statusId }],
  });
  const looks: Readonly<Record<string, CreatureLook>> = {
    shelter: "binding-spirit",
    stag: "nature-spirit",
    rat: "rat",
  };
  const lookOf = (id: string): CreatureLook | undefined => looks[id];

  it("is a payment for a holder's health-lost on a binding spirit", () => {
    expect(spiritPaymentsOf(paid("shelter", "shelter", 51), lookOf)).toEqual([
      { spiritId: "shelter", statusId: "shelter", amount: 51 },
    ]);
  });

  it("is a payment for Rejuvenation's heal on its binding spirit (#5570)", () => {
    expect(spiritPaymentsOf(paid("shelter", "rejuvenation", 9), lookOf)).toEqual([
      { spiritId: "shelter", statusId: "rejuvenation", amount: 9 },
    ]);
  });

  it("is a payment for Agony's pulse on its binding spirit (#5635)", () => {
    expect(spiritPaymentsOf(paid("shelter", "agony", 9), lookOf)).toEqual([
      { spiritId: "shelter", statusId: "agony", amount: 9 },
    ]);
  });

  it("is nothing on a player or another creature look", () => {
    expect(spiritPaymentsOf(paid("me", "shelter", 51), lookOf)).toEqual([]);
    expect(spiritPaymentsOf(paid("rat", "union", 15), lookOf)).toEqual([]);
  });

  it("is a death on a binding spirit, none on another body", () => {
    const killed = (id: string): CombatMessage => ({
      ...paid(id, "shelter", 51),
      events: [
        { kind: "health-lost", targetId: id, amount: 51, statusId: "shelter" },
        { kind: "death", targetId: id },
      ],
    });
    expect(spiritDeathsOf(killed("shelter"), lookOf)).toEqual(["shelter"]);
    expect(spiritDeathsOf(killed("rat"), lookOf)).toEqual([]);
  });

  it("is a death on a nature spirit too (#5607), and no payment", () => {
    const killed: CombatMessage = {
      ...paid("me", "shelter", 0),
      events: [
        { kind: "damage", targetId: "stag", amount: 40, unreduced: 40, critical: false },
        { kind: "death", targetId: "stag" },
      ],
    };
    expect(spiritDeathsOf(killed, lookOf)).toEqual(["stag"]);
    expect(spiritPaymentsOf(paid("stag", "shelter", 51), lookOf)).toEqual([]);
  });

  it("crumbles and snaps a spirit the snapshot no longer holds but the scene still knows", () => {
    const shelter: SpiritSeen = seenSpirit("shelter", "ritualist.shelter");
    const payments: SpiritPayment[] = [];
    const deaths: string[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: (paidNow) => payments.push(...paidNow),
        addSpiritDeaths: (ids) => deaths.push(...ids),
        addSignetConsumed: () => undefined,
        seenSpirit: (id) => (id === "shelter" ? shelter : undefined),
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      {
        ...paid("shelter", "shelter", 51),
        events: [
          { kind: "health-lost", targetId: "shelter", amount: 51, statusId: "shelter" },
          { kind: "death", targetId: "shelter" },
        ],
      },
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(SNAPSHOT.players.some((p) => p.sessionId === "shelter")).toBe(false);
    expect(payments).toEqual([{ spiritId: "shelter", statusId: "shelter", amount: 51 }]);
    expect(deaths).toEqual(["shelter"]);
  });
});

describe("the ground rituals' messages (#5607)", () => {
  /** A ritual's message: its cast from the Ranger, or a trigger with the stag as its source. */
  const message = (
    casterSessionId: string,
    skillId: string,
    events: CombatMessage["events"],
  ): CombatMessage => ({
    casterSessionId,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives Brambles' trigger one hit on the knocked body with bleeding applied, not at the stag", () => {
    const strike = signatureStrikeOf(
      message("stag", "ranger.brambles", [
        { kind: "damage", targetId: "foe", amount: 5, unreduced: 5, critical: false },
        { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 17 },
      ]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.damage, hit.applied])).toEqual([
      ["foe", 1, ["bleeding"]],
    ]);
  });

  it("gives Quicksand's trigger a hit on the bearer that lost Energy, whatever the amount", () => {
    const strike = signatureStrikeOf(
      message("stag", "ranger.quicksand", [{ kind: "energy-loss", targetId: "foe", amount: 1 }]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.energyLost])).toEqual([["foe", 1]]);
  });

  it("gives Famine's trigger one hit on the bearer it damaged, not at the stag (#5623)", () => {
    const strike = signatureStrikeOf(
      message("stag", "ranger.famine", [
        { kind: "damage", targetId: "foe", amount: 60, unreduced: 60, critical: false },
      ]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.damage])).toEqual([["foe", 1]]);
  });

  it("gives Pestilence's answer one hit per catcher with what it caught (#5623)", () => {
    const strike = signatureStrikeOf(
      message("stag", "ranger.pestilence", [
        { kind: "status-applied", targetId: "foe", statusId: "bleeding", durationSeconds: 5 },
        { kind: "status-applied", targetId: "foe", statusId: "poison", durationSeconds: 5 },
        { kind: "status-applied", targetId: "ally", statusId: "bleeding", durationSeconds: 5 },
      ]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.applied])).toEqual([
      ["foe", ["bleeding", "poison"]],
      ["ally", ["bleeding"]],
    ]);
  });

  it("gives Predatory Season's feed one hit on the attacker it healed, not at the caster (#5632)", () => {
    const strike = signatureStrikeOf(
      message("foe", "ranger.predatory-season", [{ kind: "heal", targetId: "foe", amount: 5 }]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.healed])).toEqual([["foe", 1]]);
  });

  it("gives Edge of Extinction's answer one hit per body it damaged, not at the stag (#5632)", () => {
    const strike = signatureStrikeOf(
      message("stag", "ranger.edge-of-extinction", [
        { kind: "damage", targetId: "foe", amount: 43, unreduced: 43, critical: false },
        { kind: "damage", targetId: "ally", amount: 43, unreduced: 43, critical: false },
      ]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.damage])).toEqual([
      ["foe", 1],
      ["ally", 1],
    ]);
  });

  it("gives Lacerate's burst one hit per bled body, the Ranger's own bleed casterApplied (#5632)", () => {
    const bleed = (targetId: string): CombatMessage["events"][number] => ({
      kind: "status-applied",
      targetId,
      statusId: "bleeding",
      durationSeconds: 10,
    });
    const strike = signatureStrikeOf(
      message("me", "ranger.lacerate", [bleed("foe"), bleed("ally"), bleed("me")]),
    );
    expect(strike?.onCaster).toBe(false);
    expect(strike?.hits.map((hit) => [hit.id, hit.applied])).toEqual([
      ["foe", ["bleeding"]],
      ["ally", ["bleeding"]],
    ]);
    expect(strike?.casterApplied).toEqual(["bleeding"]);
  });

  it("plays nothing for a Lacerate burst that bled only the Ranger (#5632)", () => {
    const strike = signatureStrikeOf(
      message("me", "ranger.lacerate", [
        { kind: "status-applied", targetId: "me", statusId: "bleeding", durationSeconds: 10 },
      ]),
    );
    const art = signatureOf("ranger.lacerate")?.impact;
    if (strike === undefined || art === undefined) {
      throw new Error("Lacerate's burst is a strike, and Lacerate has an impact");
    }
    expect(strike.hits).toEqual([]);
    expect(playsAtCaster(strike, art)).toBe(false);
  });

  it.each([
    "ranger.brambles",
    "ranger.quicksand",
    "ranger.famine",
    "ranger.pestilence",
    "ranger.predatory-season",
    "ranger.edge-of-extinction",
    "ranger.lacerate",
  ])("gives %s's cast message, skill-used alone, no hit, at the Ranger", (skillId) => {
    const strike = signatureStrikeOf(
      message("me", skillId, [{ kind: "skill-used", casterId: "me", skillId, targetId: "me" }]),
    );
    expect(strike).toMatchObject({ onCaster: true, hits: [] });
  });

  it("kills a nature spirit the scene still knows once it has left the snapshot", () => {
    const stag: SpiritSeen = seenSpirit("stag", "ranger.brambles", "nature-spirit");
    const deaths: string[] = [];
    const payments: SpiritPayment[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: (paidNow) => payments.push(...paidNow),
        addSpiritDeaths: (ids) => deaths.push(...ids),
        addSignetConsumed: () => undefined,
        seenSpirit: (id) => (id === "stag" ? stag : undefined),
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message("me", "", [
        { kind: "damage", targetId: "stag", amount: 40, unreduced: 40, critical: false },
        { kind: "death", targetId: "stag" },
      ]),
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    expect(deaths).toEqual(["stag"]);
    expect(payments).toEqual([]);
  });
});

describe("the shooters' shots and Restoration's burst (#5512)", () => {
  const pain: PlayerSnapshot = {
    ...player("pain"),
    creature: {
      ownerId: "me",
      kind: "spirit",
      look: "binding-spirit",
      mode: null,
      armedAttack: null,
      leaderId: null,
      auraRadius: null,
      skillId: "ritualist.pain",
    },
  };
  const route = (
    message: CombatMessage,
    players: readonly PlayerSnapshot[] = [...SNAPSHOT.players, pain],
    seen: (id: string) => SpiritSeen | undefined = () => undefined,
  ): { shots: SpiritShot[]; bursts: RestorationBurst[] } => {
    const shots: SpiritShot[] = [];
    const bursts: RestorationBurst[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: () => undefined,
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: seen,
        addSpiritShot: (shot) => shots.push(shot),
        addRestorationBurst: (burst) => bursts.push(burst),
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      { ...SNAPSHOT, players },
      0,
      { floatingText: true },
    );
    return { shots, bursts };
  };

  it("hands a spirit's weapon message that landed to addSpiritShot", () => {
    const { shots } = route({
      casterSessionId: "pain",
      cause: "weapon",
      skillId: "",
      weaponId: "unarmed",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "damage", targetId: "them", amount: 25, unreduced: 25, critical: false }],
    });
    expect(shots.map((shot) => [shot.spiritId, shot.kind, shot.targetId, shot.damages])).toEqual([
      ["pain", "ritualist.pain", "them", 1],
    ]);
  });

  it("hands Wanderlust's killing knockdown to addSpiritShot when only the scene still knows it", () => {
    const { shots } = route(
      {
        casterSessionId: "wanderlust",
        cause: "weapon",
        skillId: "",
        weaponId: "unarmed",
        attributeId: "",
        doubleStrike: false,
        events: [
          { kind: "knocked-down", targetId: "them", durationSeconds: 2 },
          { kind: "sacrifice", targetId: "wanderlust", amount: 54 },
          { kind: "death", targetId: "wanderlust" },
        ],
      },
      SNAPSHOT.players,
      (id) => (id === "wanderlust" ? seenSpirit("wanderlust", "ritualist.wanderlust") : undefined),
    );
    expect(SNAPSHOT.players.some((p) => p.sessionId === "wanderlust")).toBe(false);
    expect(
      shots.map((shot) => [
        shot.spiritId,
        shot.kind,
        shot.targetId,
        shot.knockedDown,
        shot.sacrifice,
      ]),
    ).toEqual([["wanderlust", "ritualist.wanderlust", "them", true, 54]]);
  });

  it("hands Restoration's end with resurrected events to addRestorationBurst", () => {
    const { bursts } = route({
      casterSessionId: "me",
      cause: "skill",
      skillId: "ritualist.restoration",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "resurrected", targetId: "them", healthFraction: 0.41, energyFraction: 0.41 },
      ],
    });
    expect(bursts).toEqual([{ ownerId: "me", raised: ["them"] }]);
  });
});

describe("strikeInSnapshot (#5503)", () => {
  const shout = (skillId: string, targetId: string): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "skill-used", casterId: "me", skillId, targetId }],
  });
  const strikeOf = (message: CombatMessage) => {
    const strike = signatureStrikeOf(message);
    const art = signatureOf(message.skillId)?.impact;
    if (strike === undefined || art === undefined) {
      throw new Error(`${message.skillId} has an impact`);
    }
    return { strike, art };
  };
  const body = (id: string, at: Partial<PlayerSnapshot>): PlayerSnapshot => ({
    ...player(id),
    ...at,
  });

  it("gives You Will Die the foe as its one hit, targeted, and I Meant to Do That none, at the caster", () => {
    const die = strikeOf(shout("warrior.you-will-die", "them"));
    expect(die.strike.hits).toHaveLength(1);
    expect(die.strike.hits[0]).toMatchObject({ id: "them", targeted: true });
    const meant = strikeOf(shout("warrior.i-meant-to-do-that", "me"));
    expect(meant.strike.hits).toEqual([]);
    expect(playsAtCaster(meant.strike, meant.art)).toBe(true);
    expect(meant.strike).toMatchObject({ casterDown: false, fallen: [] });
  });

  it("reads casterDown from the snapshot caster's knockdown", () => {
    const { strike, art } = strikeOf(shout("warrior.i-meant-to-do-that", "me"));
    const down = {
      ...SNAPSHOT,
      players: [body("me", { knockdownRemaining: 1.5 }), player("them")],
    };
    expect(strikeInSnapshot(strike, art, down).casterDown).toBe(true);
    expect(strikeInSnapshot(strike, art, SNAPSHOT).casterDown).toBe(false);
  });

  it("finds the caster's dead allies on its layer in compass range, for an art that wants them", () => {
    const { strike, art } = strikeOf(shout("warrior.i-will-avenge-you", "me"));
    const snapshot = {
      ...SNAPSHOT,
      players: [
        body("me", { dead: false }),
        body("near", { dead: true, x: 900 }),
        body("edge", { dead: true, x: 100 + 1700 }),
        body("far", { dead: true, x: 100 + 1701 }),
        body("living", { x: 300 }),
        body("foe", { dead: true, team: 1, x: 200 }),
        body("up", { dead: true, layer: 1, x: 200 }),
      ],
    };
    expect(strikeInSnapshot(strike, art, snapshot).fallen).toEqual(["near", "edge"]);
    // Never the caster, though dead.
    const deadCaster = {
      ...snapshot,
      players: [body("me", { dead: true }), ...snapshot.players.slice(1)],
    };
    expect(strikeInSnapshot(strike, art, deadCaster).fallen).not.toContain("me");
    const other = strikeOf(shout("warrior.i-will-survive", "me"));
    expect(strikeInSnapshot(other.strike, other.art, snapshot).fallen).toEqual([]);
  });
});

describe("Communing's hexes and the Signet (#5556)", () => {
  /** What a scene is asked to show for `message`: its signature strikes and its consumed creatures. */
  function sent(message: CombatMessage): { strikes: SignatureStrike[]; consumed: string[] } {
    const strikes: SignatureStrike[] = [];
    const consumed: string[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: (ids) => consumed.push(...ids),
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    return { strikes, consumed };
  }

  it("hands a Signet destroy's creature to the scene", () => {
    const { consumed } = sent({
      casterSessionId: "them",
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        { kind: "status-expired", targetId: "them", statusId: "signet-of-ghostly-might" },
        { kind: "creature-destroyed", targetId: "them" },
      ],
    });
    expect(consumed).toEqual(["them"]);
  });

  it("strikes for a Binding Chains pulse that bit a moving foe", () => {
    const { strikes } = sent({
      casterSessionId: "me",
      cause: "skill",
      skillId: "ritualist.binding-chains",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [{ kind: "damage", targetId: "them", amount: 24, unreduced: 24, critical: false }],
    });
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.hits[0]).toMatchObject({ id: "them", damage: 1, marked: false });
  });
});

describe("Restoration's paying ashes (#5603)", () => {
  /** What a scene is asked to show for `message`: its signature strikes and its consumed creatures. */
  function sent(message: CombatMessage): { strikes: SignatureStrike[]; consumed: string[] } {
    const strikes: SignatureStrike[] = [];
    const consumed: string[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: (ids) => consumed.push(...ids),
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    return { strikes, consumed };
  }

  const item = (events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId: "ritualist.protective-was-kaolai",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("hands a Kaolai drop, no skill-used, to addSignatureStrike with each healed body a hit", () => {
    const { strikes } = sent(
      item([
        { kind: "heal", targetId: "me", amount: 80 },
        { kind: "heal", targetId: "them", amount: 80 },
      ]),
    );
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.hits.map((struck) => [struck.id, struck.healed, struck.marked])).toEqual([
      ["me", 1, false],
      ["them", 1, false],
    ]);
  });

  it("gives Kaolai's cast only the holder's marked hit, which its art skips", () => {
    const cast = item([
      {
        kind: "skill-used",
        casterId: "me",
        skillId: "ritualist.protective-was-kaolai",
        targetId: "me",
      },
      {
        kind: "status-applied",
        targetId: "me",
        statusId: "protective-was-kaolai",
        durationSeconds: 30,
      },
    ]);
    const struck = signatureStrikeOf(cast);
    expect(struck?.hits.map((one) => [one.id, one.marked])).toEqual([["me", true]]);
    const art = signatureOf("ritualist.protective-was-kaolai")?.impact;
    expect(art?.life(strike(0.1, { hits: [hitOf({ damage: 0, marked: true })] }))).toBe(0);
  });
});

describe("Restoration's spirits: Life's rain and the menders' pulse (#5570)", () => {
  const keeper: PlayerSnapshot = {
    ...player("keeper"),
    creature: {
      ownerId: "me",
      kind: "spirit",
      look: "binding-spirit",
      mode: null,
      armedAttack: null,
      leaderId: null,
      auraRadius: null,
      skillId: "ritualist.preservation",
    },
  };
  const route = (
    message: CombatMessage,
  ): { lives: LifeBurst[]; lit: string[]; strikes: SignatureStrike[] } => {
    const lives: LifeBurst[] = [];
    const lit: string[] = [];
    const strikes: SignatureStrike[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: (burst) => lives.push(burst),
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: (ids) => lit.push(...ids),
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      { ...SNAPSHOT, players: [...SNAPSHOT.players, keeper] },
      0,
      { floatingText: true },
    );
    return { lives, lit, strikes };
  };
  const skill = (casterSessionId: string, skillId: string, events: CombatMessage["events"]) => ({
    casterSessionId,
    cause: "skill" as const,
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("hands Life's end to addLifeBurst with the owner and each healed ally", () => {
    const { lives, lit } = route(
      skill("me", "ritualist.life", [
        { kind: "heal", targetId: "me", amount: 58 },
        { kind: "heal", targetId: "ally", amount: 58 },
      ]),
    );
    expect(lives).toEqual([{ ownerId: "me", healed: ["me", "ally"] }]);
    // The owner is a player: no spirit's mark lights for it.
    expect(lit).toEqual([]);
  });

  it("hands Preservation's pulse to lightSpirits and addSignatureStrike, the ally healed", () => {
    const { lives, lit, strikes } = route(
      skill("keeper", "ritualist.preservation", [{ kind: "heal", targetId: "me", amount: 94 }]),
    );
    expect(lives).toEqual([]);
    expect(lit).toEqual(["keeper"]);
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.casterId).toBe("keeper");
    expect(strikes[0]?.hits.map((struck) => [struck.id, struck.healed])).toEqual([["me", 1]]);
  });
});

describe("Channeling's spirits: Destruction's burst, Gaze of Fury's turn and Agony's pulse (#5635)", () => {
  const agony: PlayerSnapshot = {
    ...player("agony"),
    creature: {
      ownerId: "me",
      kind: "spirit",
      look: "binding-spirit",
      mode: null,
      armedAttack: null,
      leaderId: null,
      auraRadius: null,
      skillId: "ritualist.agony",
    },
  };
  const route = (
    message: CombatMessage,
  ): { bursts: DestructionBurst[]; turns: string[]; strikes: SignatureStrike[] } => {
    const bursts: DestructionBurst[] = [];
    const turns: string[] = [];
    const strikes: SignatureStrike[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: (burst) => bursts.push(burst),
        addSpiritTurns: (ids) => turns.push(...ids),
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      { ...SNAPSHOT, players: [...SNAPSHOT.players, agony] },
      0,
      { floatingText: true },
    );
    return { bursts, turns, strikes };
  };
  const skill = (casterSessionId: string, skillId: string, events: CombatMessage["events"]) => ({
    casterSessionId,
    cause: "skill" as const,
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("hands Destruction's burst to addDestructionBurst with the owner and each foe it hit", () => {
    const { bursts, turns } = route(
      skill("me", "ritualist.destruction", [
        { kind: "damage", targetId: "them", amount: 40, unreduced: 40, critical: false },
      ]),
    );
    expect(bursts).toEqual([{ ownerId: "me", struck: ["them"] }]);
    expect(turns).toEqual([]);
  });

  it("hands Gaze of Fury's destroyed spirit to addSpiritTurns", () => {
    const { bursts, turns } = route(
      skill("me", "ritualist.gaze-of-fury", [{ kind: "creature-destroyed", targetId: "agony" }]),
    );
    expect(turns).toEqual(["agony"]);
    expect(bursts).toEqual([]);
  });

  it("hands Agony's pulse to addSignatureStrike with the foe's healthLost 1", () => {
    const { strikes } = route(
      skill("agony", "ritualist.agony", [{ kind: "health-loss", targetId: "them", amount: 9 }]),
    );
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.casterId).toBe("agony");
    expect(strikes[0]?.hits.map((struck) => [struck.id, struck.healthLost])).toEqual([["them", 1]]);
  });
});

describe("Channeling's weapon spell riders (#5636)", () => {
  const route = (message: CombatMessage): { strikes: SignatureStrike[]; impacts: Impact[] } => {
    const strikes: SignatureStrike[] = [];
    const impacts: Impact[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: (added) => impacts.push(...added),
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      { ...SNAPSHOT, players: [...SNAPSHOT.players, player("other")] },
      0,
      { floatingText: true },
    );
    return { strikes, impacts };
  };
  /** A rider's message as `applyRiders` sends it: the bearer its source, under the weapon spell's id. */
  const rider = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("gives Splinter's rider a damage hit on each foe it splashed, and no generic impact", () => {
    const { strikes, impacts } = route(
      rider("ritualist.splinter-weapon", [
        { kind: "damage", targetId: "them", amount: 33, unreduced: 33, critical: false },
        { kind: "damage", targetId: "other", amount: 33, unreduced: 33, critical: false },
      ]),
    );
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.casterId).toBe("me");
    expect(strikes[0]?.hits.map((struck) => [struck.id, struck.damage])).toEqual([
      ["them", 1],
      ["other", 1],
    ]);
    expect(impacts).toEqual([]);
  });

  it("gives Warmonger's rider one interrupted hit for a cut, and none for a miss", () => {
    const cut = signatureStrikeOf(
      rider("ritualist.warmongers-weapon", [
        { kind: "interrupted", targetId: "them", skillId: "elementalist.fireball" },
      ]),
    );
    expect(cut?.hits.map((struck) => [struck.id, struck.interrupted])).toEqual([["them", true]]);
    const missed = signatureStrikeOf(
      rider("ritualist.warmongers-weapon", [
        { kind: "interrupt-missed", targetId: "them", refusedSkillId: null },
      ]),
    );
    expect(missed?.hits ?? []).toEqual([]);
  });

  it("gives Wailing's rider an interrupted hit for a swing cut", () => {
    const cut = signatureStrikeOf(
      rider("ritualist.wailing-weapon", [{ kind: "attack-interrupted", targetId: "them" }]),
    );
    expect(cut?.hits.map((struck) => [struck.id, struck.interrupted])).toEqual([["them", true]]);
  });

  it("gives Nightmare's rider the foe's damage hit and the bearer's healed hit", () => {
    const steal = signatureStrikeOf(
      rider("ritualist.nightmare-weapon", [
        { kind: "life-stolen", targetId: "them", amount: 42 },
        { kind: "heal", targetId: "me", amount: 42 },
      ]),
    );
    expect(steal?.casterId).toBe("me");
    expect(steal?.hits.map((struck) => [struck.id, struck.damage, struck.healed])).toEqual([
      ["them", 1, 0],
      ["me", 0, 1],
    ]);
  });
});

describe("Channeling's hand strikes: Gaze from Beyond's blind and Essence Strike's Energy (#5646)", () => {
  const route = (message: CombatMessage): SignatureStrike[] => {
    const strikes: SignatureStrike[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      SNAPSHOT,
      0,
      { floatingText: true },
    );
    return strikes;
  };
  const strikeBy = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "skill-used", casterId: "me", skillId, targetId: "them" }, ...events],
  });
  const damage: CombatMessage["events"][number] = {
    kind: "damage",
    targetId: "them",
    amount: 56,
    unreduced: 56,
    critical: false,
  };

  it("hands Gaze from Beyond to addSignatureStrike with blind in the foe's targeted hit's applied", () => {
    const strikes = route(
      strikeBy("ritualist.gaze-from-beyond", [
        damage,
        { kind: "status-applied", targetId: "them", statusId: "blind", durationSeconds: 5.2 },
      ]),
    );
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.hits).toMatchObject([
      { id: "them", targeted: true, damage: 1, applied: ["blind"], marked: false },
    ]);
  });

  it("sets energy on Essence Strike's energy-gain on its caster, and not without it", () => {
    const gained = route(
      strikeBy("ritualist.essence-strike", [
        damage,
        { kind: "energy-gain", targetId: "me", amount: 7 },
      ]),
    );
    expect(gained).toHaveLength(1);
    expect(gained[0]?.energy).toBe(true);
    expect(gained[0]?.hits).toMatchObject([{ id: "them", targeted: true, damage: 1 }]);
    const full = route(strikeBy("ritualist.essence-strike", [damage]));
    expect(full[0]?.energy).toBe(false);
  });
});

describe("Channeling past the foe: the rage's bearer, the siphon's spirit, the rift's burst (#5647)", () => {
  const route = (message: CombatMessage, snapshot: MatchSnapshot = SNAPSHOT): SignatureStrike[] => {
    const strikes: SignatureStrike[] = [];
    showCombatFeedback(
      {
        addFloatingText: () => undefined,
        addAreaFlash: () => undefined,
        addSwingFlash: () => undefined,
        addBeaconBolt: () => undefined,
        addImpacts: () => undefined,
        addParticleBursts: () => undefined,
        addShoutMarks: () => undefined,
        addEliteCasts: () => undefined,
        addBodyFlash: () => undefined,
        addSignatureStrike: (struck) => strikes.push(struck),
        addSkillLocks: () => undefined,
        addGuardBeats: () => undefined,
        addSpentEnds: () => undefined,
        addSwingHits: () => undefined,
        addTurnBeats: () => undefined,
        addBackfires: () => undefined,
        addFired: () => undefined,
        addFavorDrops: () => undefined,
        addMinionBlow: () => undefined,
        addSpiritPayments: () => undefined,
        addSpiritDeaths: () => undefined,
        addSignetConsumed: () => undefined,
        seenSpirit: () => undefined,
        addSpiritShot: () => undefined,
        addRestorationBurst: () => undefined,
        addLifeBurst: () => undefined,
        addDestructionBurst: () => undefined,
        addSpiritTurns: () => undefined,
        lightSpirits: () => undefined,
        addDiseaseRuns: () => undefined,
        struckTwice: () => undefined,
      },
      message,
      snapshot,
      0,
      { floatingText: true },
    );
    return strikes;
  };
  const by = (
    skillId: string,
    events: CombatMessage["events"],
    area?: CombatMessage["area"],
  ): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
    ...(area === undefined ? {} : { area }),
  });
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 41,
    unreduced: 41,
    critical: false,
  });
  const raging = (casterId: string) => ({
    id: "ancestors-rage" as StatusId,
    endsAt: 3,
    durationSeconds: 3,
    casterId,
  });
  const wearing = (id: string, ...casters: string[]): PlayerSnapshot => ({
    ...player(id),
    statuses: casters.map(raging),
  });
  const pulse = by("ritualist.ancestors-rage", [damage("them")]);
  const rageArt = signatureOf("ritualist.ancestors-rage")?.impact;

  it("sets bearerId to the one player wearing ancestors-rage from the strike's caster", () => {
    const strike = signatureStrikeOf(pulse);
    if (strike === undefined || rageArt === undefined) {
      throw new Error("Ancestors' Rage has an impact");
    }
    expect(strike.bearerId).toBeUndefined();
    const at = (players: PlayerSnapshot[]) =>
      strikeInSnapshot(strike, rageArt, { ...SNAPSHOT, players: [player("me"), ...players] })
        .bearerId;
    expect(at([wearing("ally", "me"), player("them")])).toBe("ally");
    // Another caster's rage, none, and two bearers: no join.
    expect(at([wearing("ally", "other"), player("them")])).toBeUndefined();
    expect(at([player("ally"), player("them")])).toBeUndefined();
    expect(at([wearing("ally", "me"), wearing("other-ally", "me")])).toBeUndefined();
    // On herself: her own status, her own casterId.
    const self = strikeInSnapshot(strike, rageArt, {
      ...SNAPSHOT,
      players: [wearing("me", "me"), player("them")],
    });
    expect(self.bearerId).toBe("me");
    // Through the feedback, as a match plays it.
    const routed = route(pulse, {
      ...SNAPSHOT,
      players: [player("me"), wearing("ally", "me"), player("them")],
    });
    expect(routed[0]?.bearerId).toBe("ally");
  });

  it("leaves bearerId undefined for an art without bearerStatus", () => {
    const burn = by("ritualist.spirit-burn", [
      { kind: "skill-used", casterId: "me", skillId: "ritualist.spirit-burn", targetId: "them" },
      damage("them"),
    ]);
    const strike = signatureStrikeOf(burn);
    const art = signatureOf("ritualist.spirit-burn")?.impact;
    if (strike === undefined || art === undefined) {
      throw new Error("Spirit Burn has an impact");
    }
    expect(art.bearerStatus).toBeUndefined();
    const snapshot = { ...SNAPSHOT, players: [player("me"), wearing("them", "me")] };
    expect(strikeInSnapshot(strike, art, snapshot).bearerId).toBeUndefined();
  });

  it("gives the bearer as the strike's source, before Tainted Flesh's rule, and keeps Tainted Flesh's", () => {
    const strike = signatureStrikeOf(pulse);
    if (strike === undefined) {
      throw new Error("Ancestors' Rage makes a strike");
    }
    const body = (id: string, x: number, statuses: { id: string }[] = []) => ({
      id,
      position: { x, y: 100 },
      radius: 14,
      statuses,
    });
    const bodies = [body("me", 0), body("ally", 200), body("them", 240)];
    expect(strikeSourceId({ ...strike, bearerId: "ally" }, bodies)).toBe("ally");
    expect(strikeSourceId(strike, bodies)).toBeUndefined();
    const tainted = signatureStrikeOf(
      by("necromancer.tainted-flesh", [
        { kind: "status-applied", targetId: "them", statusId: "disease", durationSeconds: 10 },
      ]),
    );
    if (tainted === undefined) {
      throw new Error("Tainted Flesh makes a strike");
    }
    const withBearer = [...bodies, body("bearer", 260, [{ id: "tainted-flesh" }])];
    expect(strikeSourceId(tainted, withBearer)).toBe("bearer");
  });

  it("makes Spirit Siphon's spirit a hit with energyLost 1 on energy-loss, with no energy-gain", () => {
    const snapshot = { ...SNAPSHOT, players: [player("me"), player("them"), player("ghost")] };
    const drained = route(
      by("ritualist.spirit-siphon", [
        { kind: "skill-used", casterId: "me", skillId: "ritualist.spirit-siphon", targetId: "me" },
        { kind: "energy-loss", targetId: "ghost", amount: 12 },
      ]),
      snapshot,
    );
    expect(drained).toHaveLength(1);
    expect(drained[0]?.energy).toBe(false);
    expect(drained[0]?.hits).toMatchObject([{ id: "ghost", energyLost: 1, damage: 0 }]);
    const gained = route(
      by("ritualist.spirit-siphon", [
        { kind: "skill-used", casterId: "me", skillId: "ritualist.spirit-siphon", targetId: "me" },
        { kind: "energy-loss", targetId: "ghost", amount: 12 },
        { kind: "energy-gain", targetId: "me", amount: 6 },
      ]),
      snapshot,
    );
    expect(gained[0]?.energy).toBe(true);
  });

  it("hands Spirit Rift's burst to addSignatureStrike with its area; the cast yields no hit", () => {
    const area = { x: 240, y: 180, radius: 40 };
    const burst = route(
      by(
        "ritualist.spirit-rift",
        [
          damage("them"),
          {
            kind: "status-applied",
            targetId: "them",
            statusId: "cracked-armor",
            durationSeconds: 16.2,
          },
        ],
        area,
      ),
    );
    expect(burst).toHaveLength(1);
    expect(burst[0]?.area).toEqual(area);
    expect(burst[0]?.hits).toMatchObject([{ id: "them", damage: 1, applied: ["cracked-armor"] }]);
    const cast = route(
      by("ritualist.spirit-rift", [
        { kind: "skill-used", casterId: "me", skillId: "ritualist.spirit-rift", targetId: "them" },
      ]),
    );
    expect(cast.flatMap((struck) => struck.hits)).toEqual([]);
  });
});

describe("Channeling's hexes and hand strikes: the fields each payoff keys on (#5660)", () => {
  const by = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 42,
    unreduced: 42,
    critical: false,
  });
  const used = (skillId: string, targetId: string): CombatMessage["events"][number] => ({
    kind: "skill-used",
    casterId: "me",
    skillId,
    targetId,
  });
  const strikeOf = (message: CombatMessage) => {
    const struck = signatureStrikeOf(message);
    if (struck === undefined) {
      throw new Error(`${message.skillId} makes a strike`);
    }
    return struck;
  };

  it("gives a Lamentation hit with status-applied and damage marked and damage 1", () => {
    const struck = strikeOf(
      by("ritualist.lamentation", [
        used("ritualist.lamentation", "them"),
        { kind: "status-applied", targetId: "them", statusId: "lamentation", durationSeconds: 17 },
        damage("them"),
      ]),
    );
    expect(struck.hits).toMatchObject([{ id: "them", marked: true, damage: 1 }]);
  });

  it("gives a Renewing Surge pulse a bitten hit", () => {
    const struck = strikeOf(by("ritualist.renewing-surge", [damage("them")]));
    expect(struck.hits).toMatchObject([{ id: "them", marked: false, damage: 1 }]);
    expect(struck.hits.map((hit) => bitten(hitOf(hit)))).toEqual([true]);
  });

  it("gives Renewing Surge's end energy, no hits, and plays it at the caster for SURGE_TAP", () => {
    const struck = strikeOf(
      by("ritualist.renewing-surge", [{ kind: "energy-gain", targetId: "me", amount: 6.6 }]),
    );
    expect(struck).toMatchObject({ onCaster: false, energy: true, hits: [] });
    expect(playsAtCaster(struck, SURGE_TAP)).toBe(true);
  });

  it("marks only Clamor's skill-used target targeted", () => {
    const struck = strikeOf(
      by("ritualist.clamor-of-souls", [
        used("ritualist.clamor-of-souls", "them"),
        damage("near"),
        damage("them"),
      ]),
    );
    expect(struck.hits).toMatchObject([
      { id: "near", targeted: false, damage: 1 },
      { id: "them", targeted: true, damage: 1 },
    ]);
  });

  it("gives Caretaker's heal on the caster a hit with healed 1 that is not targeted", () => {
    const struck = strikeOf(
      by("ritualist.caretakers-charge", [
        used("ritualist.caretakers-charge", "them"),
        damage("them"),
        { kind: "energy-gain", targetId: "me", amount: 7 },
        { kind: "heal", targetId: "me", amount: 41 },
      ]),
    );
    expect(struck.energy).toBe(true);
    expect(struck.hits).toMatchObject([
      { id: "them", targeted: true, damage: 1 },
      { id: "me", targeted: false, healed: 1, damage: 0 },
    ]);
  });
});

describe("Channeling's ashes and the offering: the fields each look keys on (#5661)", () => {
  const by = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 63,
    unreduced: 63,
    critical: false,
  });
  const knocked = (targetId: string): CombatMessage["events"][number] => ({
    kind: "knocked-down",
    targetId,
    durationSeconds: 2,
  });
  const strikeOf = (message: CombatMessage) => {
    const struck = signatureStrikeOf(message);
    if (struck === undefined) {
      throw new Error(`${message.skillId} makes a strike`);
    }
    return struck;
  };

  it("hands the scene a Kuurong drop with both foes hit, hurt and knocked", () => {
    const strikes: SignatureStrike[] = [];
    const sink = {
      addFloatingText: () => undefined,
      addAreaFlash: () => undefined,
      addSwingFlash: () => undefined,
      addBeaconBolt: () => undefined,
      addImpacts: () => undefined,
      addParticleBursts: () => undefined,
      addShoutMarks: () => undefined,
      addEliteCasts: () => undefined,
      addBodyFlash: () => undefined,
      addSignatureStrike: (struck: SignatureStrike) => strikes.push(struck),
      addSkillLocks: () => undefined,
      addGuardBeats: () => undefined,
      addSpentEnds: () => undefined,
      addSwingHits: () => undefined,
      addTurnBeats: () => undefined,
      addBackfires: () => undefined,
      addFired: () => undefined,
      addFavorDrops: () => undefined,
      addMinionBlow: () => undefined,
      addSpiritPayments: () => undefined,
      addSpiritDeaths: () => undefined,
      addSignetConsumed: () => undefined,
      seenSpirit: () => undefined,
      addSpiritShot: () => undefined,
      addRestorationBurst: () => undefined,
      addLifeBurst: () => undefined,
      addDestructionBurst: () => undefined,
      addSpiritTurns: () => undefined,
      lightSpirits: () => undefined,
      addDiseaseRuns: () => undefined,
      struckTwice: () => undefined,
    };
    const snapshot = { ...SNAPSHOT, players: [player("me"), player("them"), player("near")] };
    // The drop's `ends` trigger: no skill-used, the holder its own source.
    showCombatFeedback(
      sink,
      by("ritualist.grasping-was-kuurong", [
        damage("them"),
        knocked("them"),
        damage("near"),
        knocked("near"),
      ]),
      snapshot,
      0,
      { floatingText: true },
    );
    expect(strikes).toHaveLength(1);
    expect(strikes[0]?.skillId).toBe("ritualist.grasping-was-kuurong");
    expect(strikes[0]?.hits).toMatchObject([
      { id: "them", damage: 1, knocked: true, marked: false },
      { id: "near", damage: 1, knocked: true, marked: false },
    ]);
  });

  it("gives an item's cast only the holder's marked hit", () => {
    const struck = strikeOf(
      by("ritualist.grasping-was-kuurong", [
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "ritualist.grasping-was-kuurong",
          targetId: "me",
        },
        {
          kind: "status-applied",
          targetId: "me",
          statusId: "grasping-was-kuurong",
          durationSeconds: 51,
        },
      ]),
    );
    expect(struck.hits).toMatchObject([{ id: "me", marked: true, damage: 0, knocked: false }]);
  });

  it("gives Offering of Spirit's price and Energy no hit, on the caster", () => {
    const struck = strikeOf(
      by("ritualist.offering-of-spirit", [
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "ritualist.offering-of-spirit",
          targetId: "me",
        },
        { kind: "sacrifice", targetId: "me", amount: 82 },
        { kind: "energy-gain", targetId: "me", amount: 15.2 },
      ]),
    );
    expect(struck).toMatchObject({ onCaster: true, energy: true, hits: [] });
    expect(struck.casterPaid).toBeGreaterThan(0);
    expect(playsAtCaster(struck, OFFERING)).toBe(true);
  });
});

describe("Spawning Power board I: the fields the gifts key on (#5671)", () => {
  it("hands the scene Spirit Channeling with her marked hit and energy", () => {
    const strikes: SignatureStrike[] = [];
    const message: CombatMessage = {
      casterSessionId: "me",
      cause: "skill",
      skillId: "ritualist.spirit-channeling",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events: [
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "ritualist.spirit-channeling",
          targetId: "me",
        },
        {
          kind: "status-applied",
          targetId: "me",
          statusId: "spirit-channeling",
          durationSeconds: 12,
        },
        { kind: "energy-gain", targetId: "me", amount: 10.2 },
      ],
    };
    const struck = signatureStrikeOf(message);
    if (struck !== undefined) {
      strikes.push(struck);
    }
    expect(strikes).toHaveLength(1);
    expect(strikes[0]).toMatchObject({ energy: true, hits: [{ id: "me", marked: true }] });
  });
});

describe("Spawning Power board I: the creation triggers' fields (#5672)", () => {
  const by = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const strikeOf = (message: CombatMessage) => {
    const struck = signatureStrikeOf(message);
    if (struck === undefined) {
      throw new Error(`${message.skillId} makes a strike`);
    }
    return struck;
  };
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 56,
    unreduced: 56,
    critical: false,
  });

  it("hands the scene a Boon trigger with her healed hit and energy, not on its caster", () => {
    const struck = strikeOf(
      by("ritualist.boon-of-creation", [
        { kind: "heal", targetId: "me", amount: 41 },
        { kind: "energy-gain", targetId: "me", amount: 5 },
      ]),
    );
    expect(struck).toMatchObject({
      onCaster: false,
      energy: true,
      hits: [{ id: "me", healed: 1 }],
    });
  });

  it("gives a Boon trigger at full Health no hit, only energy, played at her", () => {
    const struck = strikeOf(
      by("ritualist.boon-of-creation", [{ kind: "energy-gain", targetId: "me", amount: 5 }]),
    );
    expect(struck).toMatchObject({ onCaster: false, energy: true, hits: [] });
    const art = signatureOf("ritualist.boon-of-creation")?.impact;
    expect(art).toBeDefined();
    if (art !== undefined) {
      expect(playsAtCaster(struck, art)).toBe(true);
    }
  });

  it("hands the scene an Explosive Growth trigger as a hit on each foe struck, no area", () => {
    const struck = strikeOf(by("ritualist.explosive-growth", [damage("foe-1"), damage("foe-2")]));
    expect(struck.area).toBeUndefined();
    expect(struck.hits).toMatchObject([
      { id: "foe-1", damage: 1 },
      { id: "foe-2", damage: 1 },
    ]);
  });

  it("makes a Spirit's Gift removal its own hit, beside the healed ally", () => {
    const struck = strikeOf(
      by("ritualist.spirits-gift", [
        { kind: "heal", targetId: "ally-1", amount: 41 },
        { kind: "status-removed", targetId: "ally-2", statusId: "bleeding" },
      ]),
    );
    expect(struck.hits).toMatchObject([
      { id: "ally-1", healed: 1, removed: 0 },
      { id: "ally-2", healed: 0, removed: 1 },
    ]);
  });
});

describe("Spawning Power board J: the spent spirits' fields (#5681)", () => {
  const by = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const strikeOf = (message: CombatMessage) => {
    const struck = signatureStrikeOf(message);
    if (struck === undefined) {
      throw new Error(`${message.skillId} makes a strike`);
    }
    return struck;
  };

  it("hands the scene a Feast of Souls with the last spirit spent and each member healed", () => {
    const struck = strikeOf(
      by("ritualist.feast-of-souls", [
        { kind: "skill-used", casterId: "me", skillId: "ritualist.feast-of-souls", targetId: "me" },
        { kind: "creature-destroyed", targetId: "spirit-1" },
        { kind: "creature-destroyed", targetId: "spirit-2" },
        { kind: "creature-destroyed", targetId: "spirit-3" },
        { kind: "heal", targetId: "me", amount: 270 },
        { kind: "heal", targetId: "ally", amount: 270 },
      ]),
    );
    expect(struck.spentId).toBe("spirit-3");
    expect(struck.onCaster).toBe(true);
    expect(struck.hits).toMatchObject([
      { id: "me", healed: 1 },
      { id: "ally", healed: 1 },
    ]);
  });

  it("hands the scene a Rupture Soul with the foe's Blind and the spirit spent", () => {
    const struck = strikeOf(
      by("ritualist.rupture-soul", [
        { kind: "damage", targetId: "foe", amount: 122, unreduced: 122, critical: false },
        { kind: "status-applied", targetId: "foe", statusId: "blind", durationSeconds: 10.2 },
        { kind: "creature-destroyed", targetId: "spirit" },
      ]),
    );
    expect(struck.spentId).toBe("spirit");
    expect(struck.hits).toMatchObject([{ id: "foe", damage: 1, applied: ["blind"] }]);
  });
});

describe("Spawning Power board I: the weapon-spell hands' fields (#5673)", () => {
  const by = (
    skillId: string,
    events: CombatMessage["events"],
    casterSessionId = "me",
  ): CombatMessage => ({
    casterSessionId,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const strikeOf = (message: CombatMessage) => {
    const struck = signatureStrikeOf(message);
    if (struck === undefined) {
      throw new Error(`${message.skillId} makes a strike`);
    }
    return struck;
  };

  it("hands the scene Renewal's rider from the bearer: no hit, energy, played at the bearer", () => {
    const struck = strikeOf(
      by(
        "ritualist.weapon-of-renewal",
        [{ kind: "energy-gain", targetId: "bearer", amount: 6 }],
        "bearer",
      ),
    );
    expect(struck).toMatchObject({ casterId: "bearer", onCaster: false, energy: true, hits: [] });
    const art = signatureOf("ritualist.weapon-of-renewal")?.impact;
    expect(art).toBeDefined();
    if (art !== undefined) {
      expect(playsAtCaster(struck, art)).toBe(true);
    }
  });

  it("records Renewal's end as spent by the attack skill whose message carried it", () => {
    const ends = new SpentEnds();
    ends.add(
      by(
        "warrior.sever-artery",
        [{ kind: "status-expired", targetId: "bearer", statusId: "weapon-of-renewal" }],
        "bearer",
      ),
      10,
    );
    expect(ends.of("bearer", "weapon-of-renewal", 10)).toBe("warrior.sever-artery");
  });

  it("gives a Zeal trigger no hit, only energy, played at her", () => {
    const struck = strikeOf(
      by("ritualist.wielders-zeal", [{ kind: "energy-gain", targetId: "me", amount: 4 }]),
    );
    expect(struck).toMatchObject({ onCaster: false, energy: true, hits: [] });
    const art = signatureOf("ritualist.wielders-zeal")?.impact;
    expect(art).toBeDefined();
    if (art !== undefined) {
      expect(playsAtCaster(struck, art)).toBe(true);
    }
  });

  it("makes a Remedy trigger's two removals one hit on the ally, removed 2", () => {
    const struck = strikeOf(
      by("ritualist.wielders-remedy", [
        { kind: "status-removed", targetId: "ally-1", statusId: "bleeding" },
        { kind: "status-removed", targetId: "ally-1", statusId: "poison" },
      ]),
    );
    expect(struck.hits).toMatchObject([{ id: "ally-1", removed: 2 }]);
  });
});

describe("Spawning Power board J: the signets' and the lords' fields (#5678)", () => {
  const by = (skillId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("hands the scene a Signet of Binding with the taken spirit's targeted hit and her price", () => {
    const struck = signatureStrikeOf(
      by("ritualist.signet-of-binding", [
        {
          kind: "skill-used",
          casterId: "me",
          skillId: "ritualist.signet-of-binding",
          targetId: "spirit",
        },
        { kind: "sacrifice", targetId: "me", amount: 80 },
      ]),
    );
    expect(struck?.hits).toMatchObject([{ id: "spirit", targeted: true }]);
    expect(struck?.casterPaid).toBeGreaterThan(0);
  });

  it("gives a failed Signet of Binding no hit and nothing at her", () => {
    const struck = signatureStrikeOf(
      by("ritualist.signet-of-binding", [
        { kind: "spell-failed", targetId: "me", skillId: "ritualist.signet-of-binding" },
      ]),
    );
    expect(struck?.hits ?? []).toEqual([]);
    expect(struck?.onCaster ?? false).toBe(false);
  });

  it("gives Ritual Lord's end no hit, nothing at her and nothing paid", () => {
    const struck = signatureStrikeOf(
      by("ritualist.ritual-lord", [
        { kind: "status-expired", targetId: "me", statusId: "ritual-lord" },
      ]),
    );
    expect(struck?.hits ?? []).toEqual([]);
    expect(struck?.onCaster ?? false).toBe(false);
    expect(struck?.casterPaid ?? 0).toBe(0);
  });
});

describe("Energetic Was Lee Sa: the drop and the cast, two messages (#5679)", () => {
  const LEE_SA = "ritualist.energetic-was-lee-sa";
  const by = (events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: "me",
    cause: "skill",
    skillId: LEE_SA,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("plays the drop at the holder on its Energy alone, with no hit", () => {
    const struck = signatureStrikeOf(by([{ kind: "energy-gain", targetId: "me", amount: 8 }]));
    expect(struck).toMatchObject({ onCaster: false, energy: true, hits: [] });
    expect(struck !== undefined && playsAtCaster(struck, LEE_SA_DROP)).toBe(true);
  });

  it("gives the cast only the holder's marked hit, and no Energy", () => {
    const struck = signatureStrikeOf(
      by([
        { kind: "skill-used", casterId: "me", skillId: LEE_SA, targetId: "me" },
        {
          kind: "status-applied",
          targetId: "me",
          statusId: "energetic-was-lee-sa",
          durationSeconds: 13,
        },
      ]),
    );
    expect(struck?.energy).toBe(false);
    expect(struck?.hits).toMatchObject([{ id: "me", marked: true }]);
    expect(struck?.hits).toHaveLength(1);
  });
});

describe("an impact that declines a message (#5921)", () => {
  const FIREBALL = "elementalist.fireball";
  const message: CombatMessage = {
    casterSessionId: "me",
    cause: "skill",
    skillId: FIREBALL,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events: [{ kind: "damage", targetId: "foe", amount: 34, unreduced: 34, critical: false }],
  };
  const impact = signatureOf(FIREBALL)?.impact;
  if (impact === undefined) {
    throw new Error("Fireball has no impact");
  }
  /** Runs `check` with Fireball's impact taking what `takes` says. */
  const taking = (takes: NonNullable<ImpactArt["takes"]>, check: () => void): void => {
    Object.assign(impact, { takes });
    try {
      check();
    } finally {
      Reflect.deleteProperty(impact, "takes");
    }
  };

  it("leaves it to the generic marks", () => {
    taking(
      () => false,
      () => {
        expect(signatureStrikeOf(message)).toBeUndefined();
        const { impacts, strikes } = marksShown(FIREBALL);
        expect(strikes).toBe(0);
        expect(impacts).toEqual(impactsFor(message));
        expect(impacts.map((mark) => mark.anchorId)).toEqual(["foe"]);
      },
    );
  });

  it("strikes as ever when it takes it, or has no say", () => {
    expect("takes" in impact).toBe(false);
    const plain = signatureStrikeOf(message);
    expect(plain?.hits.map((hit) => hit.id)).toEqual(["foe"]);
    expect(marksShown(FIREBALL)).toEqual({ impacts: [], strikes: 1 });
    const asked: unknown[] = [];
    taking(
      (strike) => {
        asked.push(strike);
        return true;
      },
      () => {
        expect(signatureStrikeOf(message)).toEqual(plain);
        expect(asked).toEqual([plain]);
        expect(marksShown(FIREBALL)).toEqual({ impacts: [], strikes: 1 });
      },
    );
  });

  it("draws nothing for a declined message that only ends a status", () => {
    const spent: CombatMessage = {
      ...message,
      events: [{ kind: "status-expired", targetId: "foe", statusId: "burning" }],
    };
    taking(
      () => false,
      () => {
        expect(signatureStrikeOf(spent)).toBeUndefined();
        expect(marksShown(FIREBALL, spent.events)).toEqual({ impacts: [], strikes: 0 });
        expect(impactsFor(spent)).toEqual([]);
        expect(particlesFor(spent)).toEqual([]);
      },
    );
  });

  it("declines what Brace Yourself! and Find Their Weakness! fire, so the foe keeps its burst", () => {
    for (const [skillId, event] of [
      ["paragon.brace-yourself", message.events[0]],
      [
        "paragon.find-their-weakness",
        { kind: "status-applied", targetId: "foe", statusId: "deep-wound", durationSeconds: 10 },
      ],
    ] as const) {
      const fired = { ...message, skillId, events: event === undefined ? [] : [event] };
      expect(signatureStrikeOf(fired), skillId).toBeUndefined();
      const { impacts, strikes } = marksShown(skillId, fired.events);
      expect(strikes, skillId).toBe(0);
      expect(impacts, skillId).toEqual(impactsFor(fired));
    }
    expect(marksShown("paragon.brace-yourself").impacts.map((mark) => mark.anchorId)).toEqual([
      "foe",
    ]);
  });
});
