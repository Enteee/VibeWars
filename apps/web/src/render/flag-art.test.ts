import { vec2 } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { teamColour } from "./arena-snapshot.js";
import type { DecorCommand } from "./decor-art.js";
import { FLAG_FOOTPRINT, RELIC_FOOTPRINT, STAND_FOOTPRINT, flagArt, standArt } from "./flag-art.js";
import type { FlagSpot, RenderableFlag, RenderableStand, Team } from "./flag-objects.js";
import { OBJECTIVE_BURST_SECONDS, teamShape } from "./objective-art.js";

const AT = vec2(400, 300);
const STONE = { rock: 0x4b5a70, rockLit: 0x6b7a90, rockShade: 0x2b3a50 };
const TEAMS: readonly Team[] = ["self", "enemy", "third"];

function flag(kind: RenderableFlag["kind"], team: Team, spot: FlagSpot): RenderableFlag {
  return { id: `${kind}/0`, kind, team, position: AT, layer: 0, spot };
}

function stand(holder: Team | undefined, held: number): RenderableStand {
  return { id: "flag-stand", position: AT, layer: 0, holder, held };
}

/** How far from `AT` sideways anything in `commands` reaches. */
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

/** Whether `team`'s shape is drawn: a glowing mark of its corners in its colour. */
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

/** The area a polygon covers, by the shoelace formula. */
function area(points: readonly { x: number; y: number }[]): number {
  const twice = points.reduce((sum, from, k) => {
    const to = points[(k + 1) % points.length] ?? from;
    return sum + from.x * to.y - to.x * from.y;
  }, 0);
  return Math.abs(twice) / 2;
}

function colours(commands: readonly DecorCommand[]): Set<number> {
  return new Set(commands.flatMap((command) => (command.kind === "line" ? [] : [command.colour])));
}

describe("flagArt (#4387)", () => {
  it.each(TEAMS)(
    "stands home as a banner in %s's colour and shape, inside its footprint",
    (team) => {
      const art = flagArt(flag("flag", team, { place: "home" }), AT, undefined, STONE, 0, false);
      expect(wearsShape(art.standing, team)).toBe(true);
      expect(colours(art.ground).has(teamColour(team))).toBe(true);
      expect(reach(art.standing)).toBeLessThanOrEqual(FLAG_FOOTPRINT);
    },
  );

  it("sways at home, and stands still under reduced motion", () => {
    const home = flag("flag", "enemy", { place: "home" });
    const at = (clock: number, still: boolean) => flagArt(home, AT, undefined, STONE, clock, still);
    expect(at(0.5, false).standing).not.toEqual(at(0, false).standing);
    expect(at(0.5, true)).toEqual(at(1.3, true));
  });

  it("rides small on its carrier's back, a ring in the carrier's colour under them", () => {
    const carried = flag("flag", "self", { place: "carried", carrierId: "x" });
    const art = flagArt(carried, vec2(AT.x, AT.y - 40), "enemy", STONE, 0, true);
    const home = flagArt(flag("flag", "self", { place: "home" }), AT, undefined, STONE, 0, true);
    expect(wearsShape(art.standing, "self")).toBe(true);
    expect(reach(art.standing)).toBeLessThan(reach(home.standing));
    expect(colours(art.ground)).toEqual(new Set([teamColour("enemy")]));
  });

  it("lies on the ground in a ring of its own colour, nothing standing, pulsing unless still", () => {
    const dropped = flag("flag", "third", { place: "ground" });
    const art = flagArt(dropped, AT, undefined, STONE, 0, false);
    expect(art.standing).toEqual([]);
    expect(wearsShape(art.ground, "third")).toBe(true);
    expect(flagArt(dropped, AT, undefined, STONE, 0.4, false).ground).not.toEqual(art.ground);
    expect(flagArt(dropped, AT, undefined, STONE, 0.4, true)).toEqual(
      flagArt(dropped, AT, undefined, STONE, 1.1, true),
    );
  });

  it("stands on the stand as a banner, with no glow of its own", () => {
    const art = flagArt(flag("flag", "enemy", { place: "stand" }), AT, undefined, STONE, 0, true);
    expect(art.ground).toEqual([]);
    expect(wearsShape(art.standing, "enemy")).toBe(true);
  });
});

describe("flagArt for a relic (#4387)", () => {
  it("is an unlit reliquary at home, inside its footprint", () => {
    const art = flagArt(flag("relic", "enemy", { place: "home" }), AT, undefined, STONE, 0, true);
    expect(colours(art.standing).has(teamColour("enemy"))).toBe(false);
    expect(reach(art.standing)).toBeLessThanOrEqual(RELIC_FOOTPRINT);
  });

  it.each(TEAMS)("lights its gem and ring in its carrier's colour, %s", (carrier) => {
    const carried = flag("relic", "ally", { place: "carried", carrierId: "x" });
    const art = flagArt(carried, AT, carrier, STONE, 0, true);
    expect(colours(art.standing).has(teamColour(carrier))).toBe(true);
    expect(colours(art.ground)).toEqual(new Set([teamColour(carrier)]));
    expect(wearsShape(art.standing, carrier)).toBe(true);
    expect(reach(art.standing)).toBeLessThanOrEqual(RELIC_FOOTPRINT);
  });

  it("lies dropped in a ring of its own team's colour", () => {
    const art = flagArt(flag("relic", "third", { place: "ground" }), AT, undefined, STONE, 0, true);
    expect(art.standing).toEqual([]);
    expect(colours(art.ground).has(teamColour("third"))).toBe(true);
  });
});

describe("standArt (#4387)", () => {
  it("is unlit when empty: no team's colour anywhere, its pole up", () => {
    const art = standArt(stand(undefined, 0), false, STONE, 0, false, undefined);
    const all = [...art.ground, ...art.base, ...art.top];
    for (const team of TEAMS) {
      expect(colours(all).has(teamColour(team))).toBe(false);
    }
    expect(art.top.some((command) => command.kind === "line")).toBe(true);
    expect(reach([...art.base, ...art.top])).toBeLessThanOrEqual(STAND_FOOTPRINT);
  });

  it.each(TEAMS)("lights its sockets for %s and fills the arc halfway at 0.5", (team) => {
    const half = standArt(stand(team, 0.5), true, STONE, 0, true, undefined);
    const full = standArt(stand(team, 1), true, STONE, 0, true, undefined);
    expect(colours(half.top).has(teamColour(team))).toBe(true);
    // No pole of its own with a flag in it.
    expect(half.top.some((command) => command.kind === "line")).toBe(false);
    const lit = (commands: readonly DecorCommand[]) =>
      commands.reduce(
        (sum, command) =>
          command.kind === "poly" && command.colour === teamColour(team) && command.alpha === 1
            ? sum + area(command.points)
            : sum,
        0,
      );
    expect(lit(half.ground) / lit(full.ground)).toBeCloseTo(0.5, 2);
  });

  it("bursts once full, and draws the same frames under reduced motion", () => {
    const full = stand("enemy", 1);
    const at = (age: number | undefined, still: boolean, clock = 0) =>
      standArt(full, true, STONE, clock, still, age).ground;
    expect(at(0.2, false).length).toBeGreaterThan(at(undefined, false).length);
    expect(at(OBJECTIVE_BURST_SECONDS, false)).toEqual(at(undefined, false));
    expect(at(0.2, true, 0.3)).toEqual(at(undefined, true, 1.7));
  });
});
