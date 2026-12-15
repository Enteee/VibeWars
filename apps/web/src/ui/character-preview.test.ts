import { defaultBuildEquipment } from "@vibewars/game-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CHARACTER_SCHEMA_VERSION, type StoredCharacter } from "../storage/schema.js";
import { PROFESSION_COLOUR, STACK_GLYPH_TINT } from "../render/profession-colours.js";
import { createProfessionGlyph, cssColour, miniSkillCells } from "./character-preview.js";
import { professionIcon } from "./icons.js";

function character(skillBar: (string | null)[]): StoredCharacter {
  return {
    schemaVersion: CHARACTER_SCHEMA_VERSION,
    id: "a",
    name: "a",
    primaryProfession: "warrior",
    secondaryProfession: undefined,
    attributes: [],
    skillBar,
    equipment: defaultBuildEquipment("warrior"),
    updatedAt: 1,
  };
}

describe("miniSkillCells (#578)", () => {
  it("gives eight cells with each skill's name and icon, null where empty (#727)", () => {
    const cells = miniSkillCells(
      character([
        "monk.orison-of-healing",
        null,
        "warrior.backbreaker",
        null,
        null,
        null,
        null,
        null,
      ]),
    );
    expect(cells).toHaveLength(8);
    expect(cells[0]).toEqual({
      name: "Orison of Healing",
      icon: "/icons/skill-small/monk.orison-of-healing.svg",
    });
    expect(cells[1]).toBeNull();
    expect(cells[2]).toEqual({
      name: "Backbreaker",
      icon: "/icons/skill-small/warrior.backbreaker.svg",
    });
  });

  it("shows an unknown id by its id, on the bare plate, and pads a short bar", () => {
    const cells = miniSkillCells(character(["gone.skill"]));
    expect(cells).toHaveLength(8);
    expect(cells[0]).toEqual({ name: "gone.skill", icon: "/icons/skill-small/unknown.svg" });
    expect(cells.slice(1).every((cell) => cell === null)).toBe(true);
  });
});

/** Just enough DOM for a glyph; the unit tests run in Node. */
class FakeElement {
  className = "";
  textContent = "";
  title = "";
  src = "";
  alt = "";
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  readonly properties = new Map<string, string>();
  readonly style = {
    width: "",
    height: "",
    setProperty: (name: string, value: string): void => {
      this.properties.set(name, value);
    },
  };

  readonly setAttribute = (name: string, value: string): void => {
    this.attributes.set(name, value);
  };

  appendChild(child: FakeElement): FakeElement {
    this.children.push(child);
    return child;
  }

  /** Every element under this one with class `name`, in document order. */
  all(name: string): FakeElement[] {
    return this.children.flatMap((child) => [
      ...(child.className === name ? [child] : []),
      ...child.all(name),
    ]);
  }

  /** All the text under this one, as a reader would get it. */
  text(): string {
    return this.textContent + this.children.map((child) => child.text()).join("");
  }
}

describe("createProfessionGlyph (#4520)", () => {
  beforeEach(() => {
    vi.stubGlobal("document", { createElement: () => new FakeElement() });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const glyph = (...args: Parameters<typeof createProfessionGlyph>): FakeElement =>
    createProfessionGlyph(...args) as unknown as FakeElement;

  it("masks the primary's icon over the pale tint with no secondary, named for it", () => {
    const shown = glyph("elementalist", undefined);
    expect(shown.text()).toBe("");
    expect(shown.properties.get("mask-image")).toBe(`url("${professionIcon("elementalist")}")`);
    expect(shown.properties.get("background-color")).toBe(cssColour(STACK_GLYPH_TINT));
    expect(shown.title).toBe("Elementalist");
    expect(shown.attributes.get("aria-label")).toBe("Elementalist");
  });

  it("fills the primary's icon in the secondary's colour, and names both", () => {
    const shown = glyph("elementalist", "monk");
    expect(shown.properties.get("mask-image")).toBe(`url("${professionIcon("elementalist")}")`);
    expect(shown.properties.get("background-color")).toBe(cssColour(PROFESSION_COLOUR.monk));
    expect(shown.children).toEqual([]);
    expect(shown.title).toBe("Elementalist / Monk");
    expect(shown.attributes.get("aria-label")).toBe("Elementalist / Monk");
  });
});
