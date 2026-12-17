import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { MAROON } from "./dark-strikes.js";
import {
  SIGNATURE_TABLES,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  fillRecorder,
  hit,
  hueOf,
  recorder,
  seen,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

const DARK_STRIKES = [
  "necromancer.vampiric-gaze",
  "necromancer.vampiric-touch",
  "necromancer.vampiric-bite",
  "necromancer.vampiric-swarm",
  "necromancer.unholy-feast",
  "necromancer.ravenous-gaze",
  "necromancer.shadow-strike",
  "necromancer.lifebane-strike",
  "necromancer.blood-of-the-aggressor",
  "necromancer.dark-pact",
  "necromancer.touch-of-agony",
  "necromancer.wallows-bite",
] as const;

/** The looks that run a thread between the caster and a body: every steal, and Dark Pact's reverse. */
const THREADED = [
  "necromancer.vampiric-gaze",
  "necromancer.vampiric-touch",
  "necromancer.vampiric-bite",
  "necromancer.vampiric-swarm",
  "necromancer.unholy-feast",
  "necromancer.ravenous-gaze",
  "necromancer.blood-of-the-aggressor",
  "necromancer.dark-pact",
] as const;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact art`);
  }
  return art;
}

/** Everything a strike paints this frame, on both layers. */
function both(art: ImpactArt, frame: ImpactFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The polylines `shapes` holds that run further than a body is wide: a thread or a lash. */
function longLines(shapes: Shapes): Shapes {
  return shapes.filter(({ name, args }) => {
    if (name !== "strokePoints") {
      return false;
    }
    const xs = args.filter((_, index) => index % 2 === 0);
    const ys = args.filter((_, index) => index % 2 === 1);
    return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) > 40;
  });
}

/** How many maroon droplets `paint` draws: each has one maroon body. */
function maroonDrops(paint: (painter: SignaturePainter) => void): number {
  const painter = recorder();
  paint(painter);
  return painter.shapes.filter(({ name, colour }) => name === "fillCircle" && colour === MAROON)
    .length;
}

const NO_CASTER: Partial<ImpactFrame> = { caster: undefined, casterFeet: undefined };

describe("Blood Magic's life-steals and strikes (#5332)", () => {
  it("gives each of the twelve real Necromancer skills a look of its own, an impact only", () => {
    for (const id of DARK_STRIKES) {
      expect(getSkill(id)?.profession, id).toBe("necromancer");
      expect(SIGNATURE_TABLES.necromancer[id], id).toBeDefined();
      expect(signatureOf(id)?.projectile, id).toBeUndefined();
      expect(signatureOf(id)?.cast, id).toBeUndefined();
    }
    const impacts = DARK_STRIKES.map(impactOf);
    expect(new Set(impacts).size).toBe(impacts.length);
  });

  it.each(DARK_STRIKES)("%s: draws inside its life, with or without a caster", (id) => {
    const art = impactOf(id);
    for (const variant of [{}, NO_CASTER]) {
      for (const reducedMotion of [false, true]) {
        for (const age of [0.02, 0.1]) {
          expect(
            both(art, strike(age, { ...variant, reducedMotion })).length,
            `${id} at ${String(age)} s`,
          ).toBeGreaterThan(0);
        }
      }
    }
    for (const age of [0.2, 0.35, 0.5]) {
      expect(both(art, strike(age)).length, `${id} at ${String(age)} s`).toBeGreaterThan(0);
    }
  });

  it.each(DARK_STRIKES)("%s: draws nothing on either layer past its life", (id) => {
    const art = impactOf(id);
    const life = art.life(strike(0));
    for (const variant of [{}, NO_CASTER, { hits: [hit(), hit({ at: { x: 340, y: 310 } })] }]) {
      for (const reducedMotion of [false, true]) {
        for (const age of [life + 0.01, life + 1]) {
          expect(both(art, strike(age, { ...variant, reducedMotion }))).toEqual([]);
        }
      }
    }
  });

  it.each(DARK_STRIKES)("%s: holds one still frame under reduced motion", (id) => {
    const art = impactOf(id);
    const still = (age: number) => both(art, strike(age, { reducedMotion: true }));
    expect(still(0.02).length).toBeGreaterThan(0);
    expect(still(0.02)).toEqual(still(0.12));
    const ground = (age: number) =>
      seen((painter) => art.paintGround(painter, strike(age, { reducedMotion: true })));
    expect(ground(0.2)).toEqual(ground(art.life(strike(0)) - 0.01));
  });

  it.each(DARK_STRIKES)("%s: never fills a large saturated red: blood stays small", (id) => {
    const art = impactOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      NO_CASTER,
      { hits: [hit(), hit({ at: { x: 330, y: 310 } }), hit({ at: { x: 280, y: 330 } })] },
    ];
    for (const variant of variants) {
      for (const age of [0, 0.05, 0.15, 0.3, 0.45, 0.7]) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, { ...variant, reducedMotion });
          art.paintGround(painter, frame);
          art.paintAir(painter, frame);
        }
      }
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const red = (hue >= 330 || hue <= 20) && saturation > 0.4;
      expect(red, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`).toBe(false);
    }
  });

  it.each(THREADED)("%s: runs a thread to the caster, and none once it has gone", (id) => {
    const art = impactOf(id);
    for (const reducedMotion of [false, true]) {
      const age = reducedMotion ? 0.05 : 0.4;
      expect(longLines(both(art, strike(age, { reducedMotion }))).length).toBeGreaterThan(0);
      for (const at of [0.05, 0.2, 0.4]) {
        const alone = both(art, strike(at, { ...NO_CASTER, reducedMotion }));
        expect(longLines(alone), `${id} at ${String(at)} s`).toEqual([]);
        expect(alone.filter(({ name }) => name === "strokeCircle")).toEqual([]);
      }
    }
  });

  it.each(["necromancer.shadow-strike", "necromancer.lifebane-strike"])(
    "%s: runs no thread: its steal is not on the frame",
    (id) => {
      const art = impactOf(id);
      for (const age of [0.05, 0.2, 0.4]) {
        expect(longLines(both(art, strike(age)))).toEqual([]);
      }
    },
  );

  it("paints Vampiric Swarm's threads one per hit", () => {
    const art = impactOf("necromancer.vampiric-swarm");
    const hits = [hit(), hit({ at: { x: 330, y: 320 } }), hit({ at: { x: 290, y: 340 } })];
    for (const [age, reducedMotion] of [
      [0.5, false],
      [0.05, true],
    ] as const) {
      const drops = (count: number): number =>
        maroonDrops((painter) =>
          art.paintAir(painter, strike(age, { hits: hits.slice(0, count), reducedMotion })),
        );
      expect(drops(1)).toBeGreaterThan(0);
      expect(drops(3)).toBe(3 * drops(1));
      const threads = (count: number): number =>
        longLines(
          seen((painter) =>
            art.paintAir(painter, strike(age, { hits: hits.slice(0, count), reducedMotion })),
          ),
        ).length;
      expect(threads(3)).toBe(3 * threads(1));
    }
  });

  it.each(DARK_STRIKES)(
    "%s: draws nothing for the caster a steal heals, a hit with no damage",
    (id) => {
      const art = impactOf(id);
      const healed = hit({ at: { x: 120, y: 300 }, damage: 0, healed: true });
      for (const age of [0.05, 0.2, 0.4]) {
        const drawn = (hits: ReturnType<typeof hit>[]) =>
          seen((painter) => {
            const frame = strike(age, { hits });
            art.paintGround(painter, frame);
            art.paintAir(painter, frame);
          });
        expect(drawn([healed])).toEqual([]);
        expect(drawn([hit(), healed])).toEqual(drawn([hit()]));
      }
    },
  );

  it("drops Touch of Agony's and Wallow's Bite's sacrifice from the caster's hand only", () => {
    for (const id of ["necromancer.touch-of-agony", "necromancer.wallows-bite"]) {
      const art = impactOf(id);
      expect(maroonDrops((painter) => art.paintAir(painter, strike(0.1)))).toBeGreaterThan(0);
      expect(maroonDrops((painter) => art.paintAir(painter, strike(0.1, NO_CASTER)))).toBe(0);
    }
  });

  it("draws Wallow's Bite as Touch of Agony's shapes in another colour", () => {
    const shapes = (id: string) => both(impactOf(id), strike(0.2));
    expect(shapes("necromancer.wallows-bite")).toEqual(shapes("necromancer.touch-of-agony"));
    const colours = (id: string): number[] => {
      const painter = recorder();
      impactOf(id).paintAir(painter, strike(0.2));
      return painter.shapes.map(({ colour }) => colour);
    };
    expect(colours("necromancer.wallows-bite")).not.toEqual(colours("necromancer.touch-of-agony"));
  });

  it.each(DARK_STRIKES.filter((id) => id !== "necromancer.unholy-feast"))(
    "%s: lays nothing round the caster's feet: only Unholy Feast pools there",
    (id) => {
      // The caster stands far left of the foe at 300, so nothing of theirs lies west of 200.
      const casterFeet = { x: 100, y: 300 };
      const caster = { x: 100, y: 279 };
      const xs = [0.05, 0.3, 0.6].flatMap((age) =>
        seen((painter) =>
          impactOf(id).paintGround(painter, strike(age, { caster, casterFeet })),
        ).flatMap(({ name, args }) =>
          name.endsWith("Circle") ? [args[0] ?? 0] : args.filter((_, index) => index % 2 === 0),
        ),
      );
      expect(xs.every((x) => x > 200)).toBe(true);
    },
  );

  it("pools Unholy Feast's smoke at the caster's feet", () => {
    const casterFeet = { x: 100, y: 300 };
    const ground = seen((painter) =>
      impactOf("necromancer.unholy-feast").paintGround(
        painter,
        strike(0.3, { caster: { x: 100, y: 279 }, casterFeet }),
      ),
    );
    expect(ground.some(({ args }) => args.some((x, index) => index % 2 === 0 && x < 120))).toBe(
      true,
    );
  });
});
