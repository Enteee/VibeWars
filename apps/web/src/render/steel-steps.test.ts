import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STILL_FLASH } from "./signature-kit.js";
import { signatureOf, type ImpactFrame, type Point } from "./skill-signatures.js";
import {
  inkOf,
  marks,
  nearCaster,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { SHADOW } from "./steel-daggers.js";
import { STEEL_STEP, STEP_SECONDS, STEP_STILL, stepBox } from "./steel-steps.js";
import { STEEL_EDGE } from "./steel-vocab.js";

/** The skills that step the Assassin to the foe: the three hexes, and G2's two as they fire. */
const STEPPING = [
  "assassin.shadow-prison",
  "assassin.shadow-fang",
  "assassin.dark-prison",
  "assassin.augury-of-death",
  "assassin.scorpion-wire",
];
/** test-support's caster stands at 200, 281. */
const TO = { x: 200, y: 281 };
const FROM = { x: 80, y: 281 };

const frame = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, { step: { from: FROM, to: TO }, ...at });
const ground = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    STEEL_STEP.paintGround(painter, frame(age, at));
  });
const air = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    STEEL_STEP.paintAir(painter, frame(age, at));
  });
const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
/** The steel lines of `painted`: the cut's two sides, or the shells' inner edges. */
const edges = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour }) => colour === STEEL_EDGE);
/** How far off the landing the shells' inner edges run, u. */
const shellAt = (painted: readonly Mark[]): number =>
  Math.min(
    ...edges(painted)
      .flatMap(({ points }) => points)
      .map((p) => Math.hypot(p.x - TO.x, p.y - TO.y)),
  );

describe("steel's step (H1)", () => {
  it.each(STEPPING)("%s: is the strike that stepped her, out or back, and no other", (id) => {
    expect(signatureOf(id)?.impact).toBe(STEEL_STEP);
    const out = strikeSent(id, [
      { kind: "skill-used", casterId: "me", skillId: id, targetId: "them" },
      { kind: "shadow-stepped", targetId: "me", toId: "them" },
    ]);
    expect(out?.stepped).toBe(true);
    const back = strikeSent(id, [{ kind: "shadow-stepped-back", targetId: "me" }]);
    expect(back).toMatchObject({ stepped: true, hits: [] });
    // Shadow Fang's end, and another body's step.
    expect(
      strikeSent(id, [
        { kind: "status-applied", targetId: "them", statusId: "deep-wound", durationSeconds: 17 },
      ]),
    ).toBeUndefined();
    expect(strikeSent(id, [{ kind: "shadow-stepped-back", targetId: "them" }])).toBeUndefined();
  });

  it("draws nothing without a step", () => {
    expect([...ground(0.05, { step: undefined }), ...air(0.05, { step: undefined })]).toEqual([]);
  });

  it("cuts her shadow where she left along the way she went, the halves slipping apart", () => {
    const [near, far] = edges(ground(0));
    // Each half's cut side runs along the way: level, here.
    for (const edge of [near, far]) {
      expect(edge?.points[0]?.y).toBeCloseTo(edge?.points[1]?.y ?? 0);
    }
    const slipped = (age: number): Point => {
      const [one, other] = edges(ground(age)).map(({ points }) => middleOf(points));
      return { x: (one?.x ?? 0) - (other?.x ?? 0), y: (one?.y ?? 0) - (other?.y ?? 0) };
    };
    expect(slipped(0)).toEqual({ x: 0, y: 2 });
    expect(slipped(0.125).x).toBeCloseTo(4);
    expect(slipped(0.125).y).toBeCloseTo(6);
    expect(ground(STEP_SECONDS)).toEqual([]);
  });

  it("shuts two shells on her from r+7.5 by 110 ms, and is gone by 250", () => {
    const reach = Math.max(
      ...air(0)
        .filter(({ colour }) => colour === SHADOW)
        .flatMap(({ points }) => points)
        .map((p) => Math.hypot(p.x - TO.x, p.y - TO.y)),
    );
    expect(reach).toBeCloseTo(ACTOR_RADIUS + 7.5);
    expect(shellAt(air(0))).toBeCloseTo(ACTOR_RADIUS + 4.5);
    expect(shellAt(air(0.113))).toBeCloseTo(ACTOR_RADIUS + 1);
    expect(air(STEP_SECONDS)).toEqual([]);
    expect(STEEL_STEP.life(frame(0))).toBe(0.25);
  });

  it("turns with the way she came", () => {
    // From above, the shells stand left and right of her.
    const down = edges(air(0.12, { step: { from: { x: 200, y: 150 }, to: TO } }));
    const sides = down.map(({ points }) => middleOf(points));
    expect(sides.map(({ y }) => y - TO.y).every((y) => Math.abs(y) < 0.001)).toBe(true);
    expect(Math.abs((sides[0]?.x ?? 0) - (sides[1]?.x ?? 0))).toBeGreaterThan(ACTOR_RADIUS);
  });

  it("is two stills under reduced motion: the shells shut for 150 ms, the cut whole for 500", () => {
    const still = { reducedMotion: true };
    expect(shellAt(air(0, still))).toBeCloseTo(ACTOR_RADIUS + 1);
    expect(air(STILL_FLASH - 0.01, still)).toEqual(air(0, still));
    expect(air(STILL_FLASH, still)).toEqual([]);
    expect(ground(0, still)).toEqual(ground(0));
    expect(ground(STEP_STILL - 0.01, still)).toEqual(ground(0, still));
    expect(ground(STEP_STILL, still)).toEqual([]);
    expect(STEEL_STEP.life(frame(0, still))).toBe(0.5);
  });

  it("stays inside the boxes it is culled by, at both ends", () => {
    const box = stepBox(FROM);
    expect(STEEL_STEP.stepBounds?.(FROM)).toEqual(box);
    for (const age of [0, 0.06, 0.12, 0.24]) {
      for (const p of ground(age).flatMap(inkOf)) {
        expect(p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom).toBe(true);
      }
      const landed = nearCaster(STEEL_STEP, frame(age), 60);
      expect(landed.near).toBeGreaterThan(0);
      expect(landed.outside).toEqual([]);
    }
  });
});
