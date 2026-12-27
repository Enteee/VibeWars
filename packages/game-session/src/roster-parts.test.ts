import { MAX_WIRE_ACTORS, type WireRoster, type WireRosterEntry } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import { packRoster, rosterAssembler } from "./roster-parts.js";
import { messageBytes } from "./transport.js";

function entry(index: number): WireRosterEntry {
  return {
    id: `player-${String(index)}`,
    name: `Name ${String(index)}`,
    guildTag: null,
    heroRank: 0,
    team: index % 2 === 0 ? 0 : 1,
    primaryProfession: "warrior",
    secondaryProfession: null,
    creature: null,
    bot: false,
    signet: null,
  };
}

function roster(tick: number, size: number): WireRoster {
  return { tick, entries: Array.from({ length: size }, (_, i) => entry(i)) };
}

const names = (who: ReadonlyMap<string, { readonly name: string }> | undefined) =>
  who === undefined ? undefined : [...who].map(([id, { name }]) => [id, name]);
const namesOf = ({ entries }: WireRoster) => entries.map(({ id, name }) => [id, name]);

const BYTES = 600;

describe("a roster in parts (#5797)", () => {
  it("goes in one part when it fits, an empty one too", () => {
    expect(packRoster(roster(3, 2), 16_000)).toEqual([{ ...roster(3, 2), part: 0, parts: 1 }]);
    expect(packRoster(roster(3, 0), 16_000)).toEqual([{ ...roster(3, 0), part: 0, parts: 1 }]);
  });

  it("is cut within the budget, and put back together whole", () => {
    const whole = roster(3, 9);
    const parts = packRoster(whole, BYTES);
    expect(parts.length).toBeGreaterThan(2);
    const assemble = rosterAssembler();
    const got = parts.map((part) => {
      expect(messageBytes(part)).toBeLessThanOrEqual(BYTES);
      return names(assemble(part));
    });
    expect(got.slice(0, -1).every((each) => each === undefined)).toBe(true);
    expect(got.at(-1)).toEqual(namesOf(whole));
  });

  it("replaces the last, and never by an older one", () => {
    const assemble = rosterAssembler();
    const [newer] = packRoster(roster(5, 1), 16_000);
    const [again] = packRoster(roster(5, 2), 16_000);
    const [older] = packRoster(roster(4, 3), 16_000);
    if (newer === undefined || again === undefined || older === undefined) {
      throw new Error("expected a part each");
    }
    expect(names(assemble(newer))).toEqual(namesOf(roster(5, 1)));
    expect(names(assemble(again))).toEqual(namesOf(roster(5, 2)));
    expect(assemble(older)).toBeUndefined();
  });

  it("is dropped with a part missing, and the next one taken", () => {
    const assemble = rosterAssembler();
    const [first, , ...rest] = packRoster(roster(3, 9), BYTES);
    for (const part of [first, ...rest]) {
      expect(part === undefined ? undefined : assemble(part)).toBeUndefined();
    }
    const next = packRoster(roster(4, 9), BYTES).map((part) => names(assemble(part)));
    expect(next.at(-1)).toEqual(namesOf(roster(4, 9)));
  });

  it("is dropped when its parts together name more bodies than a match holds", () => {
    const assemble = rosterAssembler();
    const half = roster(3, Math.floor(MAX_WIRE_ACTORS / 2) + 1);
    expect(assemble({ ...half, part: 0, parts: 2 })).toBeUndefined();
    expect(assemble({ ...half, part: 1, parts: 2 })).toBeUndefined();
  });
});
