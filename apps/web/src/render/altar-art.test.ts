import { vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { ALTAR_FOOTPRINT, altarArt } from "./altar-art.js";
import { teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableAltar, Team } from "./flag-objects.js";
import { OBJECTIVE_BURST_SECONDS, teamShape } from "./objective-art.js";

const AT = vec2(400, 300);
const STONE = { rock: 0x4b5a70, rockLit: 0x6b7a90, rockShade: 0x2b3a50 };
const TEAMS: readonly Team[] = ["self", "enemy", "third"];

function altar(holder: Team | undefined): RenderableAltar {
  return { position: AT, layer: 0, holder };
}

function reach(commands: readonly DecorCommand[]): number {
  const xs = commands.flatMap((command) => {
    switch (command.kind) {
      case "poly":
      case "outline":
        return command.points.map((p) => p.x);
      case "ellipse":
        return [command.at.x - command.rx, command.at.x + command.rx];
      case "line":
        return [command.from.x, command.to.x];
    }
  });
  return Math.max(...xs.map((x) => Math.abs(x - AT.x)));
}

/** Whether `team`'s shape is drawn: a glowing mark of its corners in its colour, 11 across. */
function wearsShape(commands: readonly DecorCommand[], team: Team): boolean {
  const corners = { circle: 24, triangle: 3, diamond: 4 }[teamShape(team)];
  return commands.some(
    (command) =>
      command.kind === "poly" &&
      command.glow &&
      command.colour === teamColour(team) &&
      command.points.length === corners &&
      reach([command]) <= 6,
  );
}

function colours(commands: readonly DecorCommand[]): Set<number> {
  return new Set(commands.flatMap((command) => (command.kind === "line" ? [] : [command.colour])));
}

describe("altarArt (#4387)", () => {
  it("is plain grey stone with nobody holding it, inside its footprint", () => {
    const art = altarArt(altar(undefined), STONE, 0, false, undefined);
    // Lit stone grey, never black.
    expect(colours(art.top).has(0x7d8898)).toBe(true);
    for (const team of TEAMS) {
      expect(colours([...art.ground, ...art.top]).has(teamColour(team))).toBe(false);
    }
    expect(reach([...art.base, ...art.top])).toBeLessThanOrEqual(ALTAR_FOOTPRINT);
  });

  it.each(TEAMS)("glows for %s with its shape on the front and its glow round it", (team) => {
    const art = altarArt(altar(team), STONE, 0, false, undefined);
    expect(wearsShape(art.top, team)).toBe(true);
    expect(colours(art.ground).has(teamColour(team))).toBe(true);
    expect(reach([...art.base, ...art.top])).toBeLessThanOrEqual(ALTAR_FOOTPRINT);
    for (const other of TEAMS.filter((t) => t !== team)) {
      expect(wearsShape(art.top, other)).toBe(false);
    }
  });

  it("bursts when its holder changes, and only while motion is on", () => {
    const held = altar("enemy");
    const ground = (age: number | undefined, still: boolean, clock = 0) =>
      altarArt(held, STONE, clock, still, age).ground;
    expect(ground(0.2, false).length).toBeGreaterThan(ground(undefined, false).length);
    expect(ground(OBJECTIVE_BURST_SECONDS, false)).toEqual(ground(undefined, false));
    expect(altarArt(held, STONE, 0.3, true, 0.2)).toEqual(
      altarArt(held, STONE, 1.6, true, undefined),
    );
  });
});
