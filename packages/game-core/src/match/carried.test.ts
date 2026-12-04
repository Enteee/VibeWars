import { describe, expect, it } from "vitest";
import { vec2 } from "../vec2.js";
import {
  AT_SPAWN,
  BUNDLE_CARRIER_SPEED,
  bundlePoint,
  bundleRefusal,
  carriedObjectId,
  dropCarried,
  takeBundle,
  type CarriedKind,
  type CarriedObject,
} from "./carried.js";

/**
 * What every bundle shares (#4631, GW1), a flag or a relic alike: taken
 * up by its own side, sent home from the ground by the other, one in a
 * hand at a time, and dropped where its carrier stands.
 */

const SPAWNS = [
  { team: 0, position: vec2(100, 100), layer: 0 },
  { team: 1, position: vec2(900, 100), layer: 0 },
];
const AT_HOME: readonly CarriedObject[] = [
  { team: 0, place: AT_SPAWN },
  { team: 1, place: AT_SPAWN },
];
/** Each side carries its own, as a flag is and a Relic Run's relic. */
const OWN = (bundleTeam: number, team: number): boolean => bundleTeam === team;
/** Either side carries either, so one player may reach a second. */
const ANY = (): boolean => true;
/** Where whoever reaches a bundle stands. */
const FEET = vec2(500, 600);

describe.each<CarriedKind>(["flag", "relic"])("a %s", (kind) => {
  const id = (team: number): string => carriedObjectId(kind, team);
  const reach = (
    objects: readonly CarriedObject[],
    playerId: string,
    team: number,
    of: number,
    carries = OWN,
  ) =>
    takeBundle(kind, SPAWNS, objects, carries, {
      kind: "interact",
      playerId,
      team,
      targetId: id(of),
      position: FEET,
      layer: 1,
    });
  const lying = dropCarried(reach(AT_HOME, "a", 0, 0), "a", vec2(400, 300), 0);

  it("is taken up by its own side", () => {
    expect(reach(AT_HOME, "a", 0, 0)[0]).toEqual({
      team: 0,
      place: { kind: "carried", carrierId: "a" },
    });
  });

  it("lies where it was dropped, and is walked to there", () => {
    expect(lying[0]).toEqual({
      team: 0,
      place: { kind: "ground", position: vec2(400, 300), layer: 0 },
    });
    expect(bundlePoint(kind, SPAWNS, lying, id(0))).toEqual({ position: vec2(400, 300), layer: 0 });
  });

  it("is sent home by a foe from the ground, never from its spawn", () => {
    expect(bundleRefusal(kind, SPAWNS, AT_HOME, OWN, 1, id(0))).toBe("not-yours");
    expect(reach(lying, "x", 1, 0)[0]).toEqual({ team: 0, place: AT_SPAWN });
  });

  it("is one in a hand at a time: taking a second drops the first where they stand (GW1)", () => {
    const carrying = reach(lying, "x", 1, 1, ANY);
    expect(bundleRefusal(kind, SPAWNS, carrying, ANY, 1, id(0))).toBeUndefined();
    expect(reach(carrying, "x", 1, 0, ANY)).toEqual([
      { team: 0, place: { kind: "carried", carrierId: "x" } },
      { team: 1, place: { kind: "ground", position: FEET, layer: 1 } },
    ]);
  });

  it("is sent home by a foe whose hands are full, who keeps what they hold", () => {
    const carrying = reach(lying, "x", 1, 1);
    expect(reach(carrying, "x", 1, 0)).toEqual([
      { team: 0, place: AT_SPAWN },
      { team: 1, place: { kind: "carried", carrierId: "x" } },
    ]);
  });
});

describe("a carrier's burden", () => {
  it("is GW1's 25% slow, for a flag and a relic alike", () => {
    expect(BUNDLE_CARRIER_SPEED).toBe(0.75);
  });
});
