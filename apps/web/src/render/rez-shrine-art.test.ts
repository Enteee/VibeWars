import { vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { SHRINE_RADIUS, teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableShrine, Team } from "./flag-objects.js";
import { OBJECTIVE_BURST_SECONDS, teamShape } from "./objective-art.js";
import { hiddenAt } from "./layer-surfaces.js";
import {
  REZ_DRUM_RADIUS,
  REZ_SHRINE_FOOTPRINT,
  rezShrineArt,
  rezShrineOccluders,
} from "./rez-shrine-art.js";

const AT = vec2(400, 300);
const STONE = { rock: 0x4b5a70, rockLit: 0x6b7a90, rockShade: 0x2b3a50 };
const TEAMS: readonly Team[] = ["ally", "enemy", "third"];

function shrine(team: Team): RenderableShrine {
  return { position: AT, layer: 0, team };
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

function wearsShape(commands: readonly DecorCommand[], team: Team): boolean {
  const corners = { circle: 24, triangle: 3, diamond: 4 }[teamShape(team)];
  return commands.some(
    (command) =>
      command.kind === "poly" &&
      command.glow &&
      command.colour === teamColour(team) &&
      command.points.length === corners,
  );
}

describe("rezShrineArt (#4387)", () => {
  it.each(TEAMS)("stands idle in %s's colour and shape, inside its footprint", (team) => {
    const art = rezShrineArt(shrine(team), STONE, 0, false, undefined);
    expect(wearsShape(art.top, team)).toBe(true);
    expect(reach([...art.base, ...art.top])).toBeLessThanOrEqual(REZ_SHRINE_FOOTPRINT);
    expect(REZ_SHRINE_FOOTPRINT).toBeLessThanOrEqual(0.45 * SHRINE_RADIUS);
    // Its tinted circle where the dead rise, at the shrine's radius.
    expect(reach(art.ground)).toBeCloseTo(SHRINE_RADIUS, 0);
  });

  it("bursts in its team's colour after a wave rises, and not once it is over", () => {
    const idle = shrine("third");
    const ground = (age: number | undefined) => rezShrineArt(idle, STONE, 0, false, age).ground;
    const burst = ground(0.1).filter(
      (command) => !ground(undefined).some((c) => JSON.stringify(c) === JSON.stringify(command)),
    );
    expect(burst.length).toBeGreaterThan(0);
    expect(
      burst.every((command) => command.kind !== "line" && command.colour === teamColour("third")),
    ).toBe(true);
    expect(ground(OBJECTIVE_BURST_SECONDS)).toEqual(ground(undefined));
  });

  it("draws the same frames over two clocks under reduced motion, burst or not", () => {
    const idle = shrine("enemy");
    expect(rezShrineArt(idle, STONE, 0.3, true, 0.1)).toEqual(
      rezShrineArt(idle, STONE, 1.9, true, undefined),
    );
    expect(rezShrineArt(idle, STONE, 0.5, false, undefined)).not.toEqual(
      rezShrineArt(idle, STONE, 0, false, undefined),
    );
  });
});

describe("rezShrineOccluders", () => {
  const at = vec2(700, 980);
  const occluders = rezShrineOccluders(at, 1, 0);

  it("covers no body standing on the drum: the priest on its shrine (#5218)", () => {
    expect(hiddenAt(occluders, 1, at.x, at.y)).toBe(false);
    const reach = 0.8 * REZ_DRUM_RADIUS;
    for (const [dx, dy] of [
      [reach, 0],
      [-reach, 0],
      [0, reach],
      [0, -reach],
    ] as const) {
      expect(hiddenAt(occluders, 1, at.x + dx, at.y + dy)).toBe(false);
    }
  });

  it("still covers a body just behind the drum", () => {
    expect(hiddenAt(occluders, 1, at.x, at.y - REZ_DRUM_RADIUS - 2)).toBe(true);
  });

  it("covers no body due south of the drum", () => {
    expect(hiddenAt(occluders, 1, at.x, at.y + REZ_DRUM_RADIUS + 6)).toBe(false);
  });
});
