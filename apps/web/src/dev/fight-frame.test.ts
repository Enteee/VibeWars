import { describe, expect, it } from "vitest";
import { fightCentre, fightFrame, fullFrame } from "./fight-frame.js";

const player = (team: number, x: number, y: number, extra: object = {}) => ({
  team,
  x,
  y,
  health: 100,
  castingSkillId: undefined,
  ...extra,
});

const shot = (from: { x: number; y: number }, to: { x: number; y: number }) => ({
  from,
  to,
  launchedAt: 10,
  flightSeconds: 1,
});

const beacon = { kind: "storm-beacon", layer: 0, position: { x: 150, y: 100 } } as const;
const spawn = { kind: "ghost-spawn", team: 0, layer: 0, position: { x: 100, y: 100 } } as const;
const half = { x: 100, y: 50 };

describe("fightCentre (#4923)", () => {
  it("is halfway between the two closest living foes", () => {
    expect(
      fightCentre([player(0, 0, 0), player(1, 100, 0), player(1, 30, 40), player(0, 500, 0)]),
    ).toEqual({ x: 15, y: 20 });
  });

  it("skips the dead, and is undefined without two living foes", () => {
    expect(fightCentre([player(0, 0, 0), player(1, 10, 0, { health: 0 })])).toBeUndefined();
    expect(fightCentre([player(0, 0, 0), player(0, 10, 0)])).toBeUndefined();
  });
});

describe("fightFrame (#4923)", () => {
  const snapshot = (extra: object) => ({
    players: [player(0, 80, 100), player(1, 120, 100)],
    projectiles: [],
    groundEffects: [],
    elapsedSeconds: 10.5,
    ...extra,
  });

  it("counts what is in the frame round the fight: a shot where it has flown to, a ward, a cast, an objective", () => {
    const frame = fightFrame(
      snapshot({
        players: [player(0, 80, 100, { castingSkillId: "healing-breeze" }), player(1, 120, 100)],
        // Halfway along its flight: 300,100 is out of frame, 100,100 in it.
        projectiles: [
          shot({ x: -100, y: 100 }, { x: 300, y: 100 }),
          shot({ x: 600, y: 0 }, { x: 800, y: 0 }),
        ],
        groundEffects: [
          { x: 110, y: 120 },
          { x: 110, y: 400 },
        ],
      }),
      [spawn, beacon],
      half,
    );
    expect(frame).toEqual({
      x: 100,
      y: 100,
      projectiles: 1,
      telegraphs: 2,
      objective: "storm-beacon",
    });
    expect(fullFrame(frame, [spawn, beacon])).toBe(true);
  });

  it("is not full without a shot, a telegraph or a drawn objective the map has (#5037)", () => {
    expect(fullFrame(fightFrame(snapshot({}), [beacon], half), [beacon])).toBe(false);
    const noObjective = fightFrame(
      snapshot({
        projectiles: [shot({ x: 90, y: 100 }, { x: 110, y: 100 })],
        groundEffects: [{ x: 100, y: 100 }],
      }),
      [spawn],
      half,
    );
    expect(noObjective?.objective).toBeUndefined();
    expect(fullFrame(noObjective, [beacon])).toBe(false);
    // An annihilation map draws no objective: its fight is full without one.
    expect(fullFrame(noObjective, [spawn])).toBe(true);
    expect(fullFrame(undefined, [])).toBe(false);
  });
});
