import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import type { CastBeat } from "./attack-clock.js";
import { FLASH_SECONDS } from "./cast-beats.js";
// First: the tables and their art import each other, and load only from this end.
import { SIGNATURE_TABLES, type ImpactFrame } from "./skill-signatures.js";
import {
  COMMON_SIGNET_SIGNATURES,
  NEUTRAL_CLASP,
  NEUTRAL_SHADE,
  NEUTRAL_WHITE,
  SEAM_FADE,
  SEAM_RING,
  SEAM_STILL,
  SEAM_UP,
  WHITE_SEAM,
} from "./common-signet.js";
import { hit, inkOf, marks, strike, type Mark } from "./signatures/test-support.js";
import { FLAT } from "./steel-vocab.js";

const SIGNET = "common.resurrection-signet";
const R = 14;
const AT = { x: 300, y: 300 };
const RAISED = hit({ at: AT, tall: 28, raised: true });

function cast(beat: CastBeat, reducedMotion = false): Mark[] {
  const frame = {
    hand: { x: 214, y: 270 },
    feet: { x: 200, y: 300 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 3,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => {
    NEUTRAL_CLASP.paintGround(painter, frame);
    NEUTRAL_CLASP.paintAir(painter, frame);
  });
}
const casting = (progress: number): CastBeat => ({
  phase: "casting",
  skillId: SIGNET,
  progress,
  seconds: 3,
});

const frameAt = (age: number, at: Partial<ImpactFrame>): ImpactFrame =>
  strike(age, { at: AT, radius: R, hits: [RAISED], ...at });
const ground = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    WHITE_SEAM.paintGround(painter, frameAt(age, at));
  });
const air = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    WHITE_SEAM.paintAir(painter, frameAt(age, at));
  });
const topOf = (painted: readonly Mark[]): number =>
  Math.min(...painted.flatMap((mark) => mark.points.map((p) => p.y)));

describe("the Resurrection Signet (Res Signet) (#6117)", () => {
  it("has its look in the common table and no other", () => {
    expect(getSkill(SIGNET)).toBeDefined();
    expect(Object.keys(COMMON_SIGNET_SIGNATURES)).toEqual([SIGNET]);
    const owners = Object.entries(SIGNATURE_TABLES).filter(([, table]) => SIGNET in table);
    expect(owners.map(([name]) => name)).toEqual(["common"]);
  });

  it("closes a clasp of white and grey alone, its ring white", () => {
    const beats: CastBeat[] = [
      casting(0),
      casting(0.5),
      { phase: "released", skillId: SIGNET, since: 0 },
    ];
    for (const beat of beats) {
      const colours = new Set(cast(beat).map((mark) => mark.colour));
      expect([...colours].sort()).toEqual([NEUTRAL_SHADE, NEUTRAL_WHITE].sort());
    }
    const ring = cast(casting(0.5)).find((mark) => mark.name === "strokeCircle");
    expect(ring?.colour).toBe(NEUTRAL_WHITE);
  });

  it("draws nothing of the clasp once stopped, or let go", () => {
    expect(cast({ phase: "stopped", skillId: SIGNET, since: 0, progress: 0.5 })).toEqual([]);
    expect(cast({ phase: "released", skillId: SIGNET, since: FLASH_SECONDS })).toEqual([]);
  });
});

describe("the white seam (Res Signet) (#6117)", () => {
  it("is drawn on each body raised, and on no other hit", () => {
    const hits = [hit({ healed: 1, targeted: true })];
    expect([...ground(0.2, { hits }), ...air(0.2, { hits })]).toEqual([]);
    const other = hit({ raised: true, at: { x: 400, y: 300 } });
    expect(ground(0.2, { hits: [RAISED, other] })).toHaveLength(2);
    expect(air(0.2, { hits: [RAISED, other] })).toHaveLength(4);
  });

  it("rises from the feet to the head by its time, and never past it", () => {
    const tops = [0.1, 0.2, SEAM_UP].map((age) => topOf(air(age)));
    expect(tops[1]).toBeLessThan(tops[0] ?? 0);
    expect(tops[2]).toBeCloseTo(AT.y - RAISED.tall, 9);
    for (let age = 0.05; age < SEAM_UP + SEAM_FADE; age += 0.05) {
      expect(topOf(air(age))).toBeGreaterThanOrEqual(AT.y - RAISED.tall - 1e-9);
    }
  });

  it("opens its ring on the feet ellipse to just past the body", () => {
    const reach = (age: number): number =>
      Math.max(...ground(age).flatMap((mark) => mark.points.map((p) => p.x - AT.x)));
    expect(reach(0.1)).toBeLessThan(reach(0.2));
    expect(reach(0.2)).toBeLessThan(R + SEAM_RING);
    expect(reach(SEAM_UP)).toBeCloseTo(R + SEAM_RING, 9);
    expect(AT.y - topOf(ground(SEAM_UP))).toBeCloseTo((R + SEAM_RING) * FLAT, 9);
    expect(ground(SEAM_UP).map((mark) => mark.colour)).toEqual([NEUTRAL_WHITE]);
  });

  it("is white between two grey edges, for pale ground", () => {
    const [edge, seam] = air(SEAM_UP);
    expect([edge?.colour, seam?.colour]).toEqual([NEUTRAL_SHADE, NEUTRAL_WHITE]);
    expect(((edge?.width ?? 0) - (seam?.width ?? 0)) / 2).toBeCloseTo(0.6, 9);
    expect(edge?.points).toEqual(seam?.points);
  });

  it("fades with its ring, and both are gone after 0.7 s", () => {
    const over = SEAM_UP + SEAM_FADE;
    expect(over).toBeCloseTo(0.7, 9);
    for (const paint of [ground, air]) {
      const alphas = [SEAM_UP, SEAM_UP + 0.1, SEAM_UP + 0.2].map((age) => paint(age)[0]?.alpha);
      expect(alphas[0]).toBe(1);
      expect(alphas[1]).toBeLessThan(1);
      expect(alphas[2]).toBeLessThan(alphas[1] ?? 0);
      expect(paint(over)).toEqual([]);
    }
    expect(WHITE_SEAM.life(frameAt(0, {}))).toBeCloseTo(over, 9);
  });

  it("stands whole and still under reduced motion, then goes", () => {
    const still = { reducedMotion: true };
    for (const age of [0, 0.15, 0.29]) {
      expect(ground(age, still)).toEqual(ground(SEAM_UP));
      expect(air(age, still)).toEqual(air(SEAM_UP));
    }
    expect([...ground(SEAM_STILL, still), ...air(SEAM_STILL, still)]).toEqual([]);
  });

  it("stays inside its bounds", () => {
    const box = WHITE_SEAM.bounds(AT.x, AT.y, R);
    for (const age of [0.05, 0.2, SEAM_UP, 0.6]) {
      for (const p of [...ground(age), ...air(age)].flatMap(inkOf)) {
        expect(p.x).toBeGreaterThanOrEqual(box.left);
        expect(p.x).toBeLessThanOrEqual(box.right);
        expect(p.y).toBeGreaterThanOrEqual(box.top);
        expect(p.y).toBeLessThanOrEqual(box.bottom);
      }
    }
  });
});
