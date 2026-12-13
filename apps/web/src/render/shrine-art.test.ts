import { CAPTURE_REACH_UNITS, vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import type { RenderableCapturePoint, Team } from "./flag-objects.js";
import { OBJECTIVE_BURST_SECONDS, shapeMark, teamShape } from "./objective-art.js";
import { hiddenAt } from "./layer-surfaces.js";
import {
  PLINTH_HEIGHT,
  PLINTH_RADIUS,
  VESSEL_HEIGHT,
  shrineArt,
  shrineOccluders,
} from "./shrine-art.js";

const AT = vec2(400, 300);
const STONE = { rock: 0x4b5a70, rockLit: 0x6b7a90, rockShade: 0x2b3a50 };
const SHAPE_Y = AT.y - PLINTH_HEIGHT / 2 + 2;

function point(over: Partial<RenderableCapturePoint>): RenderableCapturePoint {
  return { position: AT, layer: 0, owner: undefined, capture: undefined, contested: [], ...over };
}

function art(at: RenderableCapturePoint, clock = 0, still = false, burst?: number) {
  return shrineArt(at, STONE, clock, still, burst);
}

function points(command: DecorCommand): { x: number; y: number }[] {
  switch (command.kind) {
    case "poly":
    case "outline":
      return [...command.points];
    case "ellipse":
      return [
        { x: command.at.x - command.rx, y: command.at.y - command.ry },
        { x: command.at.x + command.rx, y: command.at.y + command.ry },
      ];
    case "line":
      return [command.from, command.to];
  }
}

/** The colours `commands` fill with. */
function fills(commands: readonly DecorCommand[]): Set<number> {
  return new Set(
    commands.flatMap((command) =>
      command.kind === "poly" || command.kind === "ellipse" ? [command.colour] : [],
    ),
  );
}

/** The top of `colour`'s fill inside the vessel: under its rim, over the plinth. */
function fillTop(commands: readonly DecorCommand[], colour: number): number {
  const foot = AT.y - PLINTH_HEIGHT;
  const underRim = foot - VESSEL_HEIGHT + 5;
  const ys = commands.flatMap((command) =>
    command.kind === "poly" &&
    command.colour === colour &&
    command.points.every((p) => p.y >= underRim && p.y <= foot + 0.01)
      ? command.points.map((p) => p.y)
      : [],
  );
  return Math.min(...ys);
}

/** Whether `team`'s shape is drawn on the plinth's front. */
function shapeOnPlinth(commands: readonly DecorCommand[], team: Team): boolean {
  const [mark] = shapeMark(team, { x: AT.x, y: SHAPE_Y });
  return commands.some((command) => JSON.stringify(command) === JSON.stringify(mark));
}

describe("teamShape (#4385)", () => {
  it("gives each team one mark: yours ●, the foe ▲, the third ◆", () => {
    expect(teamShape("self")).toBe("circle");
    expect(teamShape("ally")).toBe("circle");
    expect(teamShape("enemy")).toBe("triangle");
    expect(teamShape("third")).toBe("diamond");
  });
});

describe("shrineArt (#4385)", () => {
  it("draws a neutral shrine unlit, in no team's colour, a faint ring round it", () => {
    const { ground, shrine } = art(point({}));
    const teams = [teamColour("ally"), teamColour("enemy"), teamColour("third")];
    for (const colour of teams) {
      expect(fills([...ground, ...shrine]).has(colour)).toBe(false);
    }
    expect(ground.length).toBeGreaterThan(0);
  });

  it("fills the vessel from the bottom with the capturer's colour, up to its progress", () => {
    const colour = teamColour("enemy");
    for (const fraction of [0.25, 0.6]) {
      const { shrine, ground } = art(point({ capture: { team: "enemy", fraction } }));
      const foot = AT.y - PLINTH_HEIGHT;
      expect(fillTop(shrine, colour)).toBeCloseTo(foot - VESSEL_HEIGHT * fraction, 5);
      expect(fills(ground).has(colour)).toBe(true);
    }
  });

  it("drains the owner's colour down out of the vessel", () => {
    const colour = teamColour("ally");
    const full = art(point({ owner: "ally", capture: { team: "ally", fraction: 0.8 } }));
    const drained = art(point({ owner: "ally", capture: { team: "ally", fraction: 0.3 } }));
    expect(fillTop(drained.shrine, colour)).toBeGreaterThan(fillTop(full.shrine, colour));
  });

  it("stripes a contest in each present team's colour, and fills nothing at no progress", () => {
    const { shrine, ground } = art(point({ contested: ["ally", "enemy", "third"] }));
    for (const team of ["ally", "enemy", "third"] as const) {
      expect(fills(shrine).has(teamColour(team))).toBe(true);
      expect(fills(ground).has(teamColour(team))).toBe(true);
    }
    const foot = AT.y - PLINTH_HEIGHT;
    const vesselFill = shrine.filter(
      (command) =>
        command.kind === "poly" &&
        command.colour === teamColour("ally") &&
        command.points.every((p) => p.y > foot - VESSEL_HEIGHT + 5 && p.y < foot),
    );
    expect(vesselFill).toEqual([]);
  });

  it("draws no progress arc round a contest, frozen part way: only its stripes", () => {
    const contested = ["ally", "enemy"] as const;
    const frozen = art(point({ contested, capture: { team: "ally", fraction: 0.5 } }));
    expect(frozen.ground).toEqual(art(point({ contested })).ground);
  });

  it.each(["self", "enemy", "third"] as const)("glows owned in %s's colour and shape", (team) => {
    const { shrine, ground } = art(point({ owner: team }));
    expect(fills(shrine).has(teamColour(team))).toBe(true);
    expect(fills(ground).has(teamColour(team))).toBe(true);
    expect(shapeOnPlinth(shrine, team)).toBe(true);
  });

  it("shows the team's shape in every state it has a team", () => {
    expect(shapeOnPlinth(art(point({ owner: "enemy" })).shrine, "enemy")).toBe(true);
    const capturing = art(point({ capture: { team: "third", fraction: 0.5 } })).shrine;
    const [mark] = shapeMark("third", { x: 0, y: 0 });
    expect(
      capturing.some(
        (command) =>
          command.kind === "poly" &&
          mark?.kind === "poly" &&
          command.colour === mark.colour &&
          command.points.length === mark.points.length,
      ),
    ).toBe(true);
    expect(shapeOnPlinth(art(point({})).shrine, "ally")).toBe(false);
  });

  it("draws the same frame at any clock when still", () => {
    const states = [
      point({ owner: "ally" }),
      point({ capture: { team: "enemy", fraction: 0.4 } }),
      point({ owner: "enemy", contested: ["ally", "enemy"] }),
    ];
    for (const state of states) {
      expect(art(state, 0.3, true, 0.1)).toEqual(art(state, 1.7, true, 0.2));
    }
    expect(art(states[0] ?? point({}), 0.3)).not.toEqual(art(states[0] ?? point({}), 1.3));
  });

  it("bursts a fresh capture out to the presence ring, then stops", () => {
    const owned = point({ owner: "third" });
    expect(art(owned, 0, false, 0.3).ground.length).toBeGreaterThan(
      art(owned, 0, false).ground.length,
    );
    expect(art(owned, 0, false, OBJECTIVE_BURST_SECONDS).ground).toEqual(
      art(owned, 0, false).ground,
    );
  });

  it("keeps the shrine inside 0.35 × the presence reach", () => {
    const states = [
      point({}),
      point({ owner: "ally" }),
      point({ capture: { team: "enemy", fraction: 0.5 } }),
      point({ owner: "third", contested: ["ally", "enemy", "third"] }),
    ];
    for (const state of states) {
      const xs = art(state)
        .shrine.flatMap(points)
        .map((p) => Math.abs(p.x - AT.x));
      expect(Math.max(...xs)).toBeLessThanOrEqual(0.35 * CAPTURE_REACH_UNITS);
    }
  });
});

describe("shrineOccluders", () => {
  const occluders = shrineOccluders(AT, 0, 0);

  it("covers no body standing on the plinth (#5218)", () => {
    expect(hiddenAt(occluders, 0, AT.x, AT.y)).toBe(false);
    const reach = 0.8 * PLINTH_RADIUS;
    for (const [dx, dy] of [
      [reach, 0],
      [-reach, 0],
      [0, reach],
      [0, -reach],
    ] as const) {
      expect(hiddenAt(occluders, 0, AT.x + dx, AT.y + dy)).toBe(false);
    }
  });

  it("still covers a body behind the plinth whose figure overlaps the vessel", () => {
    expect(hiddenAt(occluders, 0, AT.x, AT.y - PLINTH_RADIUS - 6)).toBe(true);
  });

  it("covers no body due south of the plinth", () => {
    expect(hiddenAt(occluders, 0, AT.x, AT.y + PLINTH_RADIUS + 6)).toBe(false);
  });
});
