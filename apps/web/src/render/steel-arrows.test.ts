import { describe, expect, it } from "vitest";
import {
  BARB_DUST,
  BRAND_FLAME,
  CUT_DROP,
  DRAIN_BLUE,
  ELITE_RIM,
  FLETCH,
  SMEAR_LENGTH,
  STEEL,
  STEEL_IRON,
  strikeBounds,
} from "./steel-arrows.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type Point,
  type ProjectileArt,
  type ProjectileFrame,
} from "./skill-signatures.js";
import { hit, marks, shot, strike, type Mark } from "./signatures/test-support.js";

/** Marksmanship board A (#5472). */
const TWELVE = [
  "ranger.power-shot",
  "ranger.pin-down",
  "ranger.crippling-shot",
  "ranger.hunters-shot",
  "ranger.screaming-shot",
  "ranger.melandrus-shot",
  "ranger.burning-arrow",
  "ranger.debilitating-shot",
  "ranger.penetrating-attack",
  "ranger.sundering-attack",
  "ranger.focused-shot",
  "ranger.needling-shot",
] as const;
const ELITES = ["ranger.crippling-shot", "ranger.melandrus-shot", "ranger.burning-arrow"];
/** The push's scale per skill; a skill not named here has none. */
const PUSHES: Readonly<Record<string, number>> = {
  "ranger.power-shot": 1,
  "ranger.focused-shot": 1,
  "ranger.screaming-shot": 0.8,
  "ranger.melandrus-shot": 0.8,
  "ranger.burning-arrow": 0.8,
  "ranger.penetrating-attack": 0.8,
  "ranger.sundering-attack": 0.8,
  "ranger.needling-shot": 0.8,
};

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function flightOf(id: string): ProjectileArt {
  const art = signatureOf(id)?.projectile;
  if (art === undefined) {
    throw new Error(`${id} has no projectile`);
  }
  return art;
}

const air = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintAir(painter, frame);
  });
const ground = (id: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(id).paintGround(painter, frame);
  });
const both = (id: string, frame: ImpactFrame): Mark[] => [...ground(id, frame), ...air(id, frame)];
const flying = (id: string, frame: ProjectileFrame): Mark[] =>
  marks((painter) => {
    flightOf(id).paintGround(painter, frame);
    flightOf(id).paintAir(painter, frame);
  });
const coloured = (list: readonly Mark[], colour: number): Mark[] =>
  list.filter((mark) => mark.colour === colour);

/** A shot far into a long flight, heading right, its sprite at x 100. */
const far = (at: Partial<ProjectileFrame> = {}): ProjectileFrame =>
  shot(3, { from: { x: -900, y: 0 }, at: { x: 100, y: 0 }, ...at });

/** The smear's length in `frame`, px: the steel streak's extent along the flight. */
function smear(id: string, frame: ProjectileFrame = far()): number {
  const streak = flying(id, frame).find(
    (mark) => mark.name === "fillPoints" && mark.colour === STEEL,
  );
  if (streak === undefined) {
    throw new Error(`${id} has no smear`);
  }
  const xs = streak.points.map((point) => point.x);
  return Math.max(...xs) - Math.min(...xs);
}

/** The shaft's line (its steel body): where it enters, and its end. */
function shaftOf(id: string, frame: ImpactFrame): { entry: Point; tail: Point } {
  const shaft = air(id, frame).find(
    (mark) => mark.name === "lineBetween" && (mark.colour === STEEL || mark.width === 1),
  );
  const [entry, tail] = shaft?.points ?? [];
  if (entry === undefined || tail === undefined) {
    throw new Error(`${id} has no shaft`);
  }
  return { entry, tail };
}

describe("the steel arrows (#5472)", () => {
  it.each(TWELVE)("%s has a flight and a strike, and nothing else", (id) => {
    const signature = signatureOf(id);
    expect(Object.keys(signature ?? {}).sort()).toEqual(["impact", "projectile"]);
  });

  it("draws the smear 38 px times the catalog's speed: Focused three times, Needling one and a half", () => {
    const plain = smear("ranger.power-shot");
    expect(plain).toBeCloseTo(SMEAR_LENGTH, 5);
    expect(smear("ranger.focused-shot")).toBeCloseTo(plain * 3, 5);
    expect(smear("ranger.needling-shot")).toBeCloseTo(plain * 1.5, 5);
    expect(smear("ranger.pin-down")).toBeCloseTo(plain, 5);
  });

  it("never draws the smear behind where the shot left", () => {
    const early = far({ from: { x: 90, y: 0 } });
    expect(smear("ranger.focused-shot", early)).toBeCloseTo(20, 5);
  });

  it.each(TWELVE)("%s flies green vanes, and holds still under reduced motion", (id) => {
    expect(coloured(flying(id, far()), FLETCH).length).toBeGreaterThan(0);
    const still = (clock: number) => flying(id, far({ clock, reducedMotion: true }));
    expect(still(3)).toEqual(still(3.4));
  });

  it("rims only the three elites' heads gold", () => {
    for (const id of TWELVE) {
      expect(coloured(flying(id, far()), ELITE_RIM).length > 0, id).toBe(ELITES.includes(id));
    }
  });

  it("gives only Screaming Shot its speed lines and only Needling Shot its needle", () => {
    const strokes = (id: string) =>
      flying(id, far()).filter((mark) => mark.name === "lineBetween").length;
    const plain = strokes("ranger.power-shot");
    expect(strokes("ranger.screaming-shot")).toBe(plain + 4);
    expect(strokes("ranger.needling-shot")).toBe(plain + 1);
  });

  it.each(TWELVE)("%s draws nothing for a strike with no damage", (id) => {
    const missed = strike(0.1, {
      hits: [hit({ damage: 0, applied: ["crippled", "bleeding", "burning"], energyLost: 1 })],
    });
    expect(both(id, missed)).toEqual([]);
  });

  it.each(TWELVE)("%s keys its handovers on what was applied, never on an amount", (id) => {
    const at = (applied: string[], energyLost = 0) =>
      air(id, strike(0.1, { hits: [hit({ applied, energyLost })] }));
    const plain = at([]);
    for (const colour of [BARB_DUST, CUT_DROP, BRAND_FLAME, DRAIN_BLUE]) {
      expect(coloured(plain, colour)).toEqual([]);
    }
    expect(coloured(at(["crippled"]), BARB_DUST).length).toBeGreaterThan(0);
    expect(coloured(at(["bleeding"]), CUT_DROP).length).toBeGreaterThan(0);
    expect(coloured(at(["burning"]), BRAND_FLAME).length).toBeGreaterThan(0);
    expect(coloured(at([], 1), DRAIN_BLUE).length).toBeGreaterThan(0);
    expect(at([], 5)).toEqual(at([], 1));
  });

  it("hands over for 400 ms, then leaves the renderer's cue alone", () => {
    const at = (age: number) =>
      air("ranger.hunters-shot", strike(age, { hits: [hit({ applied: ["bleeding"] })] }));
    expect(coloured(at(0.35), CUT_DROP).length).toBeGreaterThan(0);
    expect(coloured(at(0.42), CUT_DROP)).toEqual([]);
    expect(at(0.42).length).toBeGreaterThan(0);
  });

  it("pushes only the skills that push, at their own scale", () => {
    for (const id of TWELVE) {
      const scale = PUSHES[id];
      const crippled = strike(0.1, { hits: [hit({ applied: ["crippled"] })] });
      const iron = coloured(ground(id, crippled), STEEL_IRON);
      if (scale === undefined) {
        expect(iron, id).toEqual([]);
      } else {
        expect(
          iron.map((mark) => mark.width),
          id,
        ).toEqual([3.2 * scale]);
      }
    }
  });

  it("lays every push past the body's rim, whatever its scale", () => {
    for (const id of Object.keys(PUSHES)) {
      const frame = strike(0.1, { radius: 14, hits: [hit({ applied: ["crippled"] })] });
      const reach = coloured(ground(id, frame), STEEL_IRON)
        .flatMap((mark) => mark.points)
        .map((point) => Math.hypot(point.x - 300, (point.y - 300) / 0.5));
      expect(Math.min(...reach), id).toBeGreaterThan(14);
    }
  });

  it("pushes Melandru's Shot only with crippled applied", () => {
    expect(ground("ranger.melandrus-shot", strike(0.1))).toEqual([]);
    expect(
      ground("ranger.melandrus-shot", strike(0.1, { hits: [hit({ applied: ["bleeding"] })] })),
    ).toEqual([]);
  });

  it("pierces with Penetrating and Sundering only, and draws the two alike", () => {
    const tips = (id: string) =>
      air(id, strike(0.1)).filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
    for (const id of TWELVE) {
      const pierces = id === "ranger.penetrating-attack" || id === "ranger.sundering-attack";
      expect(tips(id).length > 0, id).toBe(pierces);
    }
    const frame = strike(0.1, { hits: [hit({ applied: ["crippled"] })] });
    expect(both("ranger.sundering-attack", frame)).toEqual(
      both("ranger.penetrating-attack", frame),
    );
    const out = air("ranger.penetrating-attack", strike(0.1, { radius: 14 })).find(
      (mark) => mark.name === "fillPoints" && mark.colour === STEEL,
    );
    // Past the far rim, on the far side from the Ranger at x 200.
    expect(Math.max(...(out?.points ?? []).map((point) => point.x))).toBeGreaterThan(300 + 14 + 4);
  });

  it("lands on the legs for a barb, at the chest otherwise", () => {
    const entryY = (id: string, applied: string[] = []) =>
      shaftOf(id, strike(0.1, { hits: [hit({ applied })] })).entry.y;
    const chest = entryY("ranger.power-shot");
    expect(entryY("ranger.pin-down")).toBeGreaterThan(chest + 6);
    expect(entryY("ranger.crippling-shot", ["crippled"])).toBeGreaterThan(chest + 6);
    // Melandru's bleeds at the chest and lays its barb's dust at the feet.
    expect(entryY("ranger.melandrus-shot", ["crippled", "bleeding"])).toBeCloseTo(chest, 0);
  });

  it("stands the shaft back along the line from the caster, or against the facing once it has gone", () => {
    const end = (frame: ImpactFrame) => {
      const { entry, tail } = shaftOf("ranger.power-shot", frame);
      return tail.x - entry.x;
    };
    expect(end(strike(0.1, { caster: { x: 200, y: 260 } }))).toBeLessThan(0);
    expect(end(strike(0.1, { caster: { x: 400, y: 260 } }))).toBeGreaterThan(0);
    expect(
      end(strike(0.1, { caster: undefined, hits: [hit({ facing: { x: 1, y: 0 } })] })),
    ).toBeGreaterThan(0);
    expect(
      end(strike(0.1, { caster: undefined, hits: [hit({ facing: { x: -1, y: 0 } })] })),
    ).toBeLessThan(0);
  });

  it("draws a smaller strike for the needle", () => {
    const length = (id: string) => {
      const { entry, tail } = shaftOf(id, strike(0.1, { caster: undefined }));
      return Math.hypot(tail.x - entry.x, tail.y - entry.y);
    };
    expect(length("ranger.needling-shot")).toBeCloseTo(length("ranger.power-shot") * 0.85, 5);
  });

  it.each(TWELVE)("%s keeps inside its bounds and under r+8 over the head", (id) => {
    const everything = { applied: ["crippled", "bleeding", "burning"], energyLost: 1 };
    for (const tall of [14, 28]) {
      for (const caster of [
        { x: 200, y: 260 },
        { x: 300, y: 500 },
        { x: 300, y: 100 },
        undefined,
      ]) {
        const foe = hit({ tall, ...everything, facing: { x: 0, y: 1 } });
        for (const age of [0.02, 0.1, 0.2, 0.35, 0.45]) {
          for (const reducedMotion of [false, true]) {
            const frame = strike(age, { hits: [foe], caster, radius: 14, reducedMotion });
            const box = strikeBounds(300, 300, 14);
            for (const point of both(id, frame).flatMap((mark) => mark.points)) {
              expect(point.x).toBeGreaterThanOrEqual(box.left);
              expect(point.x).toBeLessThanOrEqual(box.right);
              expect(point.y).toBeGreaterThanOrEqual(box.top);
              expect(point.y).toBeLessThanOrEqual(box.bottom);
              if (Math.abs(point.x - 300) <= 12) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(300 - tall - 8);
              }
            }
          }
        }
      }
    }
  });

  it.each(TWELVE)("%s holds one frame under reduced motion", (id) => {
    const everything = hit({ applied: ["crippled", "bleeding", "burning"], energyLost: 1 });
    const still = (age: number) =>
      both(id, strike(age, { hits: [everything], reducedMotion: true }));
    expect(still(0.02)).toEqual(still(0.12));
    expect(ground(id, strike(0.2, { hits: [everything], reducedMotion: true }))).toEqual(
      ground(id, strike(0.45, { hits: [everything], reducedMotion: true })),
    );
  });
});
