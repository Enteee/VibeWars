import { describe, expect, it } from "vitest";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ProjectileArt,
} from "./skill-signatures.js";
import { ELITE_RIM, STEEL_IRON, STEEL_SPINE, strikeBounds } from "./steel-arrows.js";
import { returnBounds } from "./steel-payoffs.js";
import { ELITE_GOLD, ENERGY, IRON_DARK } from "./steel-vocab.js";
import { hit, marks, nearCaster, shot, strike, type Mark } from "./signatures/test-support.js";

/** Marksmanship and Expertise board D (#5506): the nine payoffs. */
const NINE = [
  "ranger.determined-shot",
  "ranger.keen-arrow",
  "ranger.prepared-shot",
  "ranger.sloth-hunters-shot",
  "ranger.marauders-shot",
  "ranger.body-shot",
  "ranger.oath-shot",
  "ranger.zojuns-shot",
  "ranger.point-blank-shot",
] as const;
const RETURNS = ["ranger.prepared-shot", "ranger.body-shot"];
const ELITES = ["ranger.prepared-shot", "ranger.oath-shot"];
const DRIVEN = ["ranger.determined-shot", "ranger.marauders-shot"];
const FULL_PUSH = ["ranger.marauders-shot", "ranger.zojuns-shot", "ranger.point-blank-shot"];
/** The plain strike's shape, from board A, for comparison. */
const PLAIN_STRIKE = "ranger.power-shot";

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

const FLYING = shot(1, { from: { x: 0, y: 0 }, to: { x: 400, y: 0 }, at: { x: 200, y: 0 } });

const flying = (id: string): Mark[] =>
  marks((painter) => {
    flightOf(id).paintAir(painter, FLYING);
  });
const air = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintAir(painter, frame);
  });
const ground = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintGround(painter, frame);
  });
const of = (list: readonly Mark[], name: string, colour: number, width?: number): Mark[] =>
  list.filter(
    (mark) =>
      mark.name === name && mark.colour === colour && (width === undefined || mark.width === width),
  );
const length = (mark: Mark | undefined): number => {
  const [from, to] = mark?.points ?? [];
  return from === undefined || to === undefined ? 0 : Math.hypot(to.x - from.x, to.y - from.y);
};

/** The sparks, early in the strike: board A's 1.3 px steel lines. */
const sparksOf = (id: string): Mark[] => of(air(id, strike(0.05)), "lineBetween", STEEL_SPINE, 1.3);
/** How much of the shaft shows: its iron outline, board A's 3 px. */
const showing = (id: string): number =>
  length(of(air(id, strike(0.05)), "lineBetween", STEEL_IRON, 3)[0]);
/** The push's weight: its iron half-ring's stroke on the floor. */
const pushOf = (id: string): number =>
  of(ground(id, strike(0.05)), "strokePoints", STEEL_IRON)[0]?.width ?? 0;
const reach = (list: readonly Mark[]): number => Math.max(...list.map((mark) => length(mark)));

const glints = (id: string, frame: ImpactFrame): Mark[] =>
  of(air(id, frame), "lineBetween", 0xffffff, 0.6);
const returns = (id: string, frame: ImpactFrame): Mark[] =>
  air(id, frame).filter((mark) => mark.colour === ENERGY);

describe("the nine payoffs (#5506)", () => {
  it.each(NINE)("%s: projectile and impact, no cast, board A's plain flight", (id) => {
    const signature = signatureOf(id);
    expect(signature?.projectile).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    // No fan, twin, lob, shriek or needle: the smear's own outline, once.
    expect(of(flying(id), "strokePoints", STEEL_IRON, 1)).toHaveLength(1);
  });

  it("Zojun's Shot and Point Blank Shot are one signature object", () => {
    expect(signatureOf("ranger.point-blank-shot")).toBe(signatureOf("ranger.zojuns-shot"));
  });

  it("rims gold only Prepared Shot's and Oath Shot's smears", () => {
    for (const id of NINE) {
      expect(of(flying(id), "strokePoints", ELITE_RIM).length > 0, id).toBe(ELITES.includes(id));
    }
  });

  it("drives the shaft in to 10 px on the weight and the drive, 18 elsewhere", () => {
    for (const id of NINE) {
      expect(showing(id), id).toBeCloseTo(DRIVEN.includes(id) ? 10 : 18, 5);
    }
  });

  it("throws six sparks a third longer on the weight, four on the rest", () => {
    const plain = reach(sparksOf(PLAIN_STRIKE));
    for (const id of NINE) {
      expect(sparksOf(id), id).toHaveLength(id === "ranger.marauders-shot" ? 6 : 4);
    }
    expect(reach(sparksOf("ranger.marauders-shot"))).toBeGreaterThan(plain);
    expect(reach(sparksOf("ranger.determined-shot"))).toBeCloseTo(plain, 5);
  });

  it("slaps the close's sparks wide and squares the square's into a tight cone", () => {
    const spreadOf = (id: string): number => {
      const ends = sparksOf(id).map((mark) => mark.points[1] ?? { x: 0, y: 0 });
      const ys = ends.map((point) => point.y);
      return Math.max(...ys) - Math.min(...ys);
    };
    const plain = spreadOf(PLAIN_STRIKE);
    expect(spreadOf("ranger.zojuns-shot")).toBeGreaterThan(plain);
    expect(spreadOf("ranger.body-shot")).toBeLessThan(plain);
  });

  it("pushes at 1 on Marauder's, Zojun's and Point Blank, at 0.8 on the other six", () => {
    for (const id of NINE) {
      expect(pushOf(id), id).toBeCloseTo(3.2 * (FULL_PUSH.includes(id) ? 1 : 0.8), 5);
    }
  });

  it("draws the shade only on Sloth Hunter's, and the oath only on Oath Shot", () => {
    for (const id of NINE) {
      const lands = air(id, strike(0.05));
      expect(of(lands, "strokePoints", IRON_DARK, 2.6).length > 0, id).toBe(
        id === "ranger.sloth-hunters-shot",
      );
      expect(of(lands, "lineBetween", ELITE_GOLD, 1.4).length > 0, id).toBe(
        id === "ranger.oath-shot",
      );
    }
  });

  it("glints Keen Arrow on a critical only, never another id, never on damage alone", () => {
    const critical = strike(0.1, { hits: [hit({ critical: true })] });
    expect(glints("ranger.keen-arrow", critical).length).toBeGreaterThan(0);
    expect(glints("ranger.keen-arrow", strike(0.1))).toEqual([]);
    expect(glints("ranger.keen-arrow", strike(0.1, { hits: [hit({ damage: 2 })] }))).toEqual([]);
    for (const id of NINE.filter((other) => other !== "ranger.keen-arrow")) {
      expect(glints(id, critical), id).toEqual([]);
    }
    // 400 ms, then gone while the strike plays on.
    expect(glints("ranger.keen-arrow", strike(0.41, { hits: [hit({ critical: true })] }))).toEqual(
      [],
    );
  });

  it("returns Energy at the bow on Prepared and Body with `energy`, never without, never another id", () => {
    const gained = strike(0.1, { energy: true });
    for (const id of NINE) {
      expect(returns(id, gained).length > 0, id).toBe(RETURNS.includes(id));
      expect(returns(id, strike(0.1)), id).toEqual([]);
    }
  });

  it("skips the return, not moves it, once the Ranger has gone; the strike still plays", () => {
    const gone = strike(0.1, { energy: true, caster: undefined, casterFeet: undefined });
    for (const id of RETURNS) {
      expect(returns(id, gone), id).toEqual([]);
      expect(sparksOf(id).length, id).toBeGreaterThan(0);
      expect(air(id, gone).length, id).toBeGreaterThan(0);
    }
  });

  it("declares casterBounds on the two with the return, holding its star and motes", () => {
    for (const id of NINE) {
      expect(impactOf(id).casterBounds !== undefined, id).toBe(RETURNS.includes(id));
    }
    for (const id of RETURNS) {
      for (const age of [0.01, 0.2, 0.39]) {
        for (const caster of [
          { x: 200, y: 260 },
          { x: 420, y: 330 },
          { x: 300, y: 180 },
        ]) {
          const frame = strike(age, { energy: true, caster });
          const { near, outside } = nearCaster(impactOf(id), frame, 30);
          expect(near, `${id} at ${String(age)}`).toBeGreaterThan(0);
          expect(outside, `${id} at ${String(age)}`).toEqual([]);
        }
      }
    }
    const box = returnBounds({ x: 0, y: 0 });
    expect(box.right).toBe(-box.left);
    expect(box.bottom).toBe(-box.top);
  });

  it.each(NINE)("%s: every land inside strikeBounds and under the head's r+8", (id) => {
    const radius = 40;
    const foe = hit({ critical: true });
    for (const age of [0.01, 0.05, 0.2, 0.45]) {
      for (const caster of [
        { x: 200, y: 260 },
        { x: 300, y: 500 },
        { x: 420, y: 120 },
      ]) {
        const frame = strike(age, { hits: [foe], caster, radius });
        const box = strikeBounds(foe.at.x, foe.at.y, radius);
        const top = foe.at.y - foe.tall - 8;
        const points = [...air(id, frame), ...ground(id, frame)].flatMap((mark) => mark.points);
        for (const point of points) {
          expect(point.x, id).toBeGreaterThanOrEqual(box.left);
          expect(point.x, id).toBeLessThanOrEqual(box.right);
          expect(point.y, id).toBeGreaterThanOrEqual(Math.max(box.top, top));
          expect(point.y, id).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });

  it("holds the glint whole and stands the return's motes at the grip under reduced motion", () => {
    const keen = strike(0.1, { hits: [hit({ critical: true })], reducedMotion: true });
    const alphas = glints("ranger.keen-arrow", keen).map((mark) => mark.alpha);
    expect(alphas).toEqual([0.9]);
    const hand = { x: 200, y: 260 };
    const still = strike(0.1, { energy: true, caster: hand, reducedMotion: true });
    const motes = returns("ranger.prepared-shot", still).filter(
      (mark) => mark.name === "fillCircle",
    );
    const distances = motes.map((mark) => {
      const [left, right] = mark.points;
      const x = ((left?.x ?? 0) + (right?.x ?? 0)) / 2;
      const y = left?.y ?? 0;
      return Math.round(Math.hypot(x - hand.x, y - hand.y));
    });
    expect(distances).toEqual([6, 12]);
  });
});
