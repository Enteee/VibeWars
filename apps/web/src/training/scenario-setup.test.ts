import { describe, expect, it } from "vitest";

import {
  ARMOR_SLOTS,
  TRAINING_SCENARIOS,
  raisedMaxHealth,
  type ArmorSlot,
} from "@vibewars/game-core";
import { matchLayers } from "@vibewars/game-maps/layers";

import { runeName } from "../i18n/game-names.js";
import { t } from "../i18n/index.js";
import type { StoredCharacter } from "../storage/schema.js";
import { newCharacter, setProfessions, setSkill } from "../ui/build-editor.js";
import { TRAINING_MAPS } from "./maps.js";
import { SELF_ID, playerArming, playerSpawn, setupScenario } from "./scenario-setup.js";

describe("every training scenario", () => {
  it.each(TRAINING_SCENARIOS.map((scenario) => [scenario.id, scenario] as const))(
    "%s: its map exists and everyone stands inside it",
    (_id, scenario) => {
      const map = TRAINING_MAPS.get(scenario.mapId);
      expect(map, `no training map ${scenario.mapId}`).toBeDefined();
      if (map === undefined) {
        return;
      }
      const spawn = playerSpawn(map);
      for (const position of [spawn.position, ...scenario.dummies.map((dummy) => dummy.position)]) {
        expect(position.x).toBeGreaterThanOrEqual(0);
        expect(position.x).toBeLessThanOrEqual(map.width);
        expect(position.y).toBeGreaterThanOrEqual(0);
        expect(position.y).toBeLessThanOrEqual(map.height);
      }
    },
  );
});

describe("the participant cap", () => {
  it("no scenario puts more than 8 in the arena, the player included (ADR-0020)", () => {
    for (const scenario of TRAINING_SCENARIOS) {
      expect(scenario.dummies.length + 1, scenario.id).toBeLessThanOrEqual(8);
    }
  });
});

describe("setupScenario", () => {
  it("puts the player and every dummy in the simulation, and names the dummies", () => {
    const scenario = TRAINING_SCENARIOS[0];
    if (scenario === undefined) {
      throw new Error("no scenarios");
    }
    const setup = setupScenario(scenario, newCharacter("c1"));
    const ids = [...setup.simulation.participants()].map((p) => p.id);
    expect(ids).toEqual([SELF_ID, ...scenario.dummies.map((dummy) => dummy.id)]);
    for (const dummy of scenario.dummies) {
      expect(setup.names.get(dummy.id)).toBe(dummy.label);
    }
  });
});

describe("the heights scenario (#2937)", () => {
  it("starts each dummy on its own layer", () => {
    const scenario = TRAINING_SCENARIOS.find(({ id }) => id === "heights");
    if (scenario === undefined) throw new Error("no heights");
    const { simulation } = setupScenario(scenario, newCharacter("c1"));
    const layerOf = (id: string) => simulation.get(id)?.layer;
    for (const dummy of scenario.dummies) {
      expect(layerOf(dummy.id), dummy.id).toBe(dummy.layer);
    }
    expect(new Set(scenario.dummies.map(({ layer }) => layer))).toEqual(new Set([0, 1, 2, 3]));
  });
});

describe("playerArming", () => {
  it("keeps the bar's gaps, as the server does (#347)", () => {
    const character = setSkill(
      setProfessions(newCharacter("c1"), "elementalist", undefined),
      3,
      "elementalist.fireball",
    );
    const arming = playerArming(character);
    expect(arming.problem).toBeUndefined();
    expect(arming.skillBar).toEqual([
      null,
      null,
      null,
      "elementalist.fireball",
      null,
      null,
      null,
      null,
    ]);
  });

  it("an empty bar is legal", () => {
    expect(playerArming(newCharacter("c1")).problem).toBeUndefined();
  });

  it("an illegal build is parked with an empty bar, not given a starter build", () => {
    const character = newCharacter("c1");
    // A skill the profession cannot use. No path through the editor makes
    // this; a hand-edited or imported record could.
    const illegal = {
      ...character,
      skillBar: ["monk.orison-of-healing", ...character.skillBar.slice(1)],
    };
    const arming = playerArming(illegal);
    expect(arming.problem).toBeDefined();
    expect(arming.skillBar).toEqual([]);
  });
});

describe("matchLayers' water (#2983)", () => {
  it("hands the simulation deep water as one polygon a body on its layer, and no shallow water", () => {
    const map = TRAINING_MAPS.get("training-heights");
    if (map === undefined) throw new Error("no training-heights");
    const area = { kind: "rect", x: 10, y: 10, width: 20, height: 20 } as const;
    const layers = matchLayers({
      ...map,
      water: [
        { id: "pond", layer: 0, depth: "deep", area },
        { id: "ford", layer: 0, depth: "shallow", area: { ...area, x: 50 } },
      ],
    });
    expect(layers.deepWater).toHaveLength(map.layers);
    expect(layers.deepWater[0]).toHaveLength(1);
    expect(layers.deepWater[0]?.[0]?.every(({ x }) => x <= 30)).toBe(true);
    expect(layers.deepWater.slice(1).flat()).toEqual([]);
  });
});

describe("two Superior Runes of Vigor in the test area (#3822)", () => {
  function wearingVigor(pieces: number): StoredCharacter {
    const character = newCharacter("c1");
    const vigor = { kind: "universal", runeId: "vigor", tier: "superior" } as const;
    const rune = (slot: ArmorSlot) => (ARMOR_SLOTS.indexOf(slot) < pieces ? vigor : null);
    const { head, chest, hands, legs, feet } = character.equipment.armor;
    const armor = {
      head: { ...head, rune: rune("head") },
      chest: { ...chest, rune: rune("chest") },
      hands: { ...hands, rune: rune("hands") },
      legs: { ...legs, rune: rune("legs") },
      feet: { ...feet, rune: rune("feet") },
    };
    return { ...character, equipment: { ...character.equipment, armor } };
  }

  function maxHealthInTraining(character: StoredCharacter): number {
    const scenario = TRAINING_SCENARIOS[0];
    if (scenario === undefined) throw new Error("no scenarios");
    const self = setupScenario(scenario, character).simulation.get(SELF_ID);
    if (self === undefined) throw new Error("no player");
    return raisedMaxHealth(self.combatant);
  }

  it("gives +50 once, not +100", () => {
    const bare = maxHealthInTraining(newCharacter("c1"));
    expect(maxHealthInTraining(wearingVigor(1))).toBe(bare + 50);
    expect(maxHealthInTraining(wearingVigor(2))).toBe(bare + 50);
  });

  it("does not run the second one: the test area says the editor's Problem", () => {
    const vigor = { kind: "universal", runeId: "vigor", tier: "superior" } as const;
    const arming = playerArming(wearingVigor(2));
    expect(arming.problem).toBe(t("buildEditor.duplicateRune", { rune: runeName(vigor) }));
    expect(arming.skillBar).toEqual([]);
  });
});
