import { describe, expect, it } from "vitest";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type Point,
  type ProjectileArt,
  type ProjectileFrame,
} from "./skill-signatures.js";
import { ELITE_RIM, STEEL as ARROW_STEEL, STEEL_IRON } from "./steel-arrows.js";
import {
  LOB_APEX,
  lobAt,
  splinterBounds,
  SPRITE_HEAD_REACH,
  SPRITE_SHAFT_HALF,
  SPRITE_TAIL_REACH,
} from "./steel-volleys.js";
import { SPARK, STEEL_EDGE } from "./steel-vocab.js";
import { hit, marks, shot, strike, type Mark } from "./signatures/test-support.js";

/** Marksmanship board C (#5499): the ten volleys and flights. */
const TEN = [
  "ranger.barrage",
  "ranger.volley",
  "ranger.splinter-shot",
  "ranger.arcing-shot",
  "ranger.crossfire",
  "ranger.precision-shot",
  "ranger.dual-shot",
  "ranger.forked-arrow",
  "ranger.called-shot",
  "ranger.quick-shot",
] as const;
const PUSHED = [
  "ranger.barrage",
  "ranger.volley",
  "ranger.splinter-shot",
  "ranger.arcing-shot",
  "ranger.crossfire",
  "ranger.precision-shot",
];

function flightOf(id: string): ProjectileArt {
  const art = signatureOf(id)?.projectile;
  if (art === undefined) {
    throw new Error(`${id} has no projectile`);
  }
  return art;
}

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

/** A shot far into its flight: every smear, at the fastest's length, has room behind it. */
const FLYING = shot(1, { from: { x: 0, y: 0 }, to: { x: 400, y: 0 }, at: { x: 200, y: 0 } });

const flying = (id: string, frame: ProjectileFrame = FLYING): Mark[] =>
  marks((painter) => {
    flightOf(id).paintAir(painter, frame);
  });
const air = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintAir(painter, frame);
  });
const ground = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintGround(painter, frame);
  });
const coloured = (list: readonly Mark[], colour: number): Mark[] =>
  list.filter((mark) => mark.colour === colour);
const lines = (list: readonly Mark[], colour: number, width: number): Mark[] =>
  list.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === colour && mark.width === width,
  );

/** Board A's smears: the steel streaks, their tail the middle point. */
const smears = (list: readonly Mark[]): Mark[] =>
  list.filter(
    (mark) =>
      mark.name === "fillPoints" &&
      mark.colour === ARROW_STEEL &&
      mark.alpha < 0.76 &&
      mark.points.length === 3,
  );
const tailOf = (mark: Mark): Point => mark.points[1] ?? { x: Number.NaN, y: Number.NaN };

/** The shafts standing in a body: board A's steel line. */
const shafts = (list: readonly Mark[]): Mark[] => lines(list, ARROW_STEEL, 1.6);

const landed = (at: Parameters<typeof hit>[0] = {}): ImpactFrame =>
  strike(0.1, { radius: 14, hits: [hit(at)] });

describe("the steel volleys (#5499)", () => {
  it("gives the ten a flight and a land, and no cast", () => {
    for (const id of TEN) {
      const signature = signatureOf(id);
      expect(signature?.projectile, id).toBeDefined();
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
    }
  });

  it("frays the tail into tines on Barrage and Volley only, the same on every arrow", () => {
    const tines = (id: string): Mark[] => lines(flying(id), STEEL_IRON, 1.8);
    for (const id of TEN) {
      const fanned = id === "ranger.barrage" || id === "ranger.volley";
      expect(tines(id).length, id).toBe(fanned ? 3 : 0);
    }
    const other = shot(1, {
      from: { x: 0, y: 0 },
      to: { x: 400, y: 0 },
      at: { x: 200, y: 0 },
      seed: 9,
    });
    expect(flying("ranger.barrage", other)).toEqual(flying("ranger.barrage"));
  });

  it("rims gold on Barrage and Quick Shot only", () => {
    for (const id of TEN) {
      const gold = coloured(flying(id), ELITE_RIM).length > 0;
      expect(gold, id).toBe(id === "ranger.barrage" || id === "ranger.quick-shot");
    }
  });

  it("draws each flight shape on its own skill only", () => {
    const twin = (id: string) => lines(flying(id), STEEL_IRON, 2.2).length === 2;
    const call = (id: string) =>
      flying(id).some(
        (mark) => mark.colour === STEEL_EDGE && mark.points.some((p) => p.x === 400 && p.y === 0),
      );
    const ghost = (id: string) => smears(flying(id)).some((mark) => mark.alpha < 0.5);
    // The fork's two halves both tail off the line; the cross's one does.
    const offLine = (id: string) =>
      smears(flying(id)).filter((mark) => Math.abs(tailOf(mark).y) > 0.5).length;
    for (const id of TEN) {
      expect(twin(id), id).toBe(id === "ranger.dual-shot");
      expect(call(id), id).toBe(id === "ranger.called-shot");
      expect(ghost(id), id).toBe(id === "ranger.quick-shot");
      const expected = id === "ranger.forked-arrow" ? 2 : id === "ranger.crossfire" ? 1 : 0;
      if (id !== "ranger.arcing-shot") {
        expect(offLine(id), id).toBe(expected);
      }
    }
    // Focused Shot flies at ×3 too, and keeps board A's plain long smear.
    expect(call("ranger.focused-shot")).toBe(false);
  });

  it("keeps the twin's shafts and the cross's ends clear of the sprite", () => {
    // FLYING's sprite sits at x 200 on the y 0 line, heading +x.
    const under = (p: Point): boolean =>
      p.x >= FLYING.at.x - SPRITE_TAIL_REACH &&
      p.x <= FLYING.at.x + SPRITE_HEAD_REACH &&
      Math.abs(p.y) <= SPRITE_SHAFT_HALF;
    const twin = lines(flying("ranger.dual-shot"), STEEL_IRON, 2.2);
    expect(twin).toHaveLength(2);
    for (const shaft of twin) {
      // Each shaft clears the sprite's shaft by its own half width, and its head leads the sprite's.
      expect(shaft.points.every((p) => Math.abs(p.y) - 1.1 > SPRITE_SHAFT_HALF)).toBe(true);
      expect(Math.max(...shaft.points.map((p) => p.x))).toBeGreaterThan(
        FLYING.at.x + SPRITE_HEAD_REACH,
      );
    }
    const cross = smears(flying("ranger.crossfire")).filter(
      (mark) => Math.abs(tailOf(mark).y) > 0.5,
    );
    expect(cross).toHaveLength(1);
    expect(cross[0]?.points.some(under)).toBe(false);
  });

  it("keeps the forked tail's two halves in place of the one smear", () => {
    expect(smears(flying("ranger.forked-arrow")).length).toBe(2);
  });

  it("lifts the lob above the straight line, meeting it at either end", () => {
    const from = { x: 0, y: 0 };
    const to = { x: 400, y: 0 };
    expect(lobAt(from, to, 0).at).toEqual(from);
    expect(lobAt(from, to, 1).at.x).toBeCloseTo(400);
    expect(lobAt(from, to, 1).at.y).toBeCloseTo(0);
    for (const t of [0.1, 0.5, 0.9]) {
      expect(lobAt(from, to, t).at.y, String(t)).toBeLessThan(0);
    }
    expect(lobAt(from, to, 0.5).at.y).toBeCloseTo(-LOB_APEX * 400);
    // Mid-flight, the lob's own marks are up the arc, not on the sprite's line.
    const lob = flying("ranger.arcing-shot").flatMap((mark) => mark.points);
    expect(Math.min(...lob.map((p) => p.y))).toBeLessThan(-LOB_APEX * 400 + 10);
  });

  it("bounds the lob's apex and the call's target", () => {
    const early = shot(1, {
      from: { x: 0, y: 0 },
      to: { x: 400, y: 0 },
      at: { x: 40, y: 0 },
      t: 0.1,
    });
    const lob = flightOf("ranger.arcing-shot").bounds?.(early);
    expect(lob?.top).toBeLessThanOrEqual(-LOB_APEX * 400);
    const call = flightOf("ranger.called-shot").bounds?.(early);
    expect(call?.right).toBeGreaterThanOrEqual(400);
    for (const id of TEN) {
      const bounded = id === "ranger.arcing-shot" || id === "ranger.called-shot";
      expect(flightOf(id).bounds !== undefined, id).toBe(bounded);
    }
  });

  it("stands two shafts for Dual and Forked on two blows, one on one, whatever the amount", () => {
    for (const id of ["ranger.dual-shot", "ranger.forked-arrow"]) {
      expect(shafts(air(id, landed({ damage: 2 }))).length, id).toBe(2);
      expect(shafts(air(id, landed({ damage: 1 }))).length, id).toBe(1);
      // One blow blocked: the guard beat is the renderer's; ours is board A's strike.
      expect(shafts(air(id, landed({ damage: 1, blocked: true }))).length, id).toBe(1);
    }
    // Dual's stand side by side, Forked's in a V from one entry.
    const [a, b] = shafts(air("ranger.forked-arrow", landed({ damage: 2 })));
    expect(a?.points[0]).toEqual(b?.points[0]);
    const [c, d] = shafts(air("ranger.dual-shot", landed({ damage: 2 })));
    expect(c?.points[0]).not.toEqual(d?.points[0]);
  });

  it("bursts a blocked Splinter at the guard, with a sliver in each splashed foe", () => {
    const slivers = (list: readonly Mark[]) => lines(list, STEEL_EDGE, 1).length;
    const blocked = strike(0.1, {
      radius: 14,
      hits: [
        hit({ blocked: true }),
        hit({ at: { x: 360, y: 300 } }),
        hit({ at: { x: 330, y: 340 } }),
      ],
    });
    const alone = strike(0.1, { radius: 14, hits: [hit({ blocked: true })] });
    const burst = air("ranger.splinter-shot", blocked);
    expect(coloured(burst, SPARK).length).toBeGreaterThan(0);
    expect(shafts(burst)).toEqual([]);
    expect(ground("ranger.splinter-shot", blocked)).toEqual([]);
    expect(slivers(burst) - slivers(air("ranger.splinter-shot", alone))).toBe(2);
    // Each sliver stands in its own foe.
    const tips = lines(burst, STEEL_EDGE, 1).map((mark) => mark.points[0]);
    expect(tips.some((p) => p !== undefined && Math.abs(p.x - 360) < 14)).toBe(true);
    // Unblocked: board A's strike and the push.
    const clean = landed();
    expect(shafts(air("ranger.splinter-shot", clean)).length).toBe(1);
    expect(coloured(air("ranger.splinter-shot", clean), SPARK)).toEqual([]);
    expect(ground("ranger.splinter-shot", clean).length).toBeGreaterThan(0);
  });

  it("bursts on a blocked Splinter its onBlocked damage kills", () => {
    const killed = strike(0.1, { radius: 14, hits: [hit({ blocked: true, dead: true })] });
    expect(coloured(air("ranger.splinter-shot", killed), SPARK).length).toBeGreaterThan(0);
  });

  it("pushes at 0.8 on the six with a bonus, and never on Dual, Forked, Called or Quick", () => {
    for (const id of TEN) {
      const iron = coloured(ground(id, landed()), STEEL_IRON);
      if (PUSHED.includes(id)) {
        expect(
          iron.map((mark) => mark.width),
          id,
        ).toEqual([3.2 * 0.8]);
      } else {
        expect(iron, id).toEqual([]);
      }
    }
  });

  it("rings the bullseye on every Precision hit, inside r+5", () => {
    const radius = 14;
    const frame = landed();
    const middle = { x: 300, y: 300 - 28 * 0.5 };
    const rings = air("ranger.precision-shot", frame).filter(
      (mark) => mark.name === "strokeCircle",
    );
    expect(rings.length).toBe(4);
    for (const point of rings.flatMap((mark) => mark.points)) {
      expect(Math.hypot(point.x - middle.x, point.y - middle.y)).toBeLessThanOrEqual(radius + 5);
    }
    for (const id of TEN) {
      if (id !== "ranger.precision-shot") {
        expect(
          air(id, frame).filter((mark) => mark.name === "strokeCircle"),
          id,
        ).toEqual([]);
      }
    }
  });

  it("draws nothing for a shot with no hit", () => {
    for (const id of TEN) {
      expect(air(id, strike(0.1, { hits: [] })), id).toEqual([]);
      expect(ground(id, strike(0.1, { hits: [] })), id).toEqual([]);
    }
  });

  it("keeps every land inside its bounds and under r+8", () => {
    const frame = strike(0.05, {
      radius: 14,
      hits: [hit({ damage: 2 }), hit({ at: { x: 380, y: 320 } })],
    });
    const blocked = strike(0.05, {
      radius: 14,
      hits: [hit({ blocked: true }), hit({ at: { x: 380, y: 320 } })],
    });
    for (const id of TEN) {
      for (const at of [frame, blocked]) {
        const box = impactOf(id).bounds(300, 300, 14);
        const points = [...air(id, at), ...ground(id, at)].flatMap((mark) => mark.points);
        for (const point of points) {
          expect(point.x, id).toBeGreaterThanOrEqual(box.left);
          expect(point.x, id).toBeLessThanOrEqual(box.right);
          expect(point.y, id).toBeLessThanOrEqual(box.bottom);
          // Nothing reaches r+8 over a head (28 tall).
          expect(point.y, id).toBeGreaterThanOrEqual(300 - 28 - 8 - 2);
        }
      }
    }
    expect(splinterBounds(300, 300, 14).right).toBeGreaterThan(380);
  });

  it("holds each land still under reduced motion", () => {
    for (const id of TEN) {
      const at = (age: number, blocked: boolean) =>
        air(
          id,
          strike(age, { radius: 14, reducedMotion: true, hits: [hit({ damage: 2, blocked })] }),
        );
      expect(at(0.02, false), id).toEqual(at(0.12, false));
      expect(at(0.02, true), id).toEqual(at(0.12, true));
    }
  });

  it("is gone once the strike's half second is up", () => {
    for (const id of TEN) {
      expect(air(id, strike(0.5, { radius: 14, hits: [hit({ damage: 2 })] })), id).toEqual([]);
    }
  });
});
