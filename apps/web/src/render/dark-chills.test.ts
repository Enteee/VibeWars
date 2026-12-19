import { AREA_IN_THE_AREA, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { HEX_COLOUR } from "./body-rings.js";
import { paintMiasma, paintRimeStar, starBeat } from "./dark-chills.js";
import { colourOf } from "./dark-rot.js";
import { DARK_PULSE, DARK_RIM } from "./dark-strikes.js";
import { AIR_CAP } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import { signatureOf, type ImpactArt, type ImpactFrame, type Point } from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, shot, strike } from "./signatures/test-support.js";

/** The slice's ten, and the hooks the card gives each (#5413). */
const HOOKS = {
  "necromancer.deathly-chill": ["cast", "impact"],
  "necromancer.taste-of-pain": ["cast", "impact"],
  "necromancer.fetid-ground": ["cast", "impact"],
  "necromancer.toxic-chill": ["cast", "impact"],
  "necromancer.bitter-chill": ["cast", "impact"],
  "necromancer.vile-touch": ["cast", "impact"],
  "necromancer.virulence": ["cast", "impact"],
  "necromancer.deathly-swarm": ["cast", "impact", "projectile"],
  "necromancer.discord": ["cast", "impact"],
  "necromancer.vile-miasma": ["cast", "impact", "onBody"],
} as const;

const WHITE = 0xffffff;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function marksOf(id: string, frame: ImpactFrame): ReturnType<typeof marks> {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** How many marks of `colour` a strike draws: a star's tips, a clot's motes. */
function countOf(id: string, frame: ImpactFrame, colour: number): number {
  return marksOf(id, frame).filter((mark) => mark.colour === colour).length;
}

function inside(point: Point, box: Box): boolean {
  return point.x >= box.left && point.x <= box.right && point.y >= box.top && point.y <= box.bottom;
}

/** A box `r + 6` round a body's middle, as tall as it stands. */
function bodyBox(at: Point, tall: number): Box {
  const r = ACTOR_RADIUS + 6;
  return { left: at.x - r, top: at.y - tall - r, right: at.x + r, bottom: at.y + r };
}

describe("Death Magic, the chills (#5413)", () => {
  it.each(Object.entries(HOOKS))(
    "%s: is a real skill with exactly the card's hooks",
    (id, want) => {
      expect(getSkill(id), id).toBeDefined();
      const hooks = Object.entries(signatureOf(id) ?? {})
        .filter(([, art]) => art !== undefined)
        .map(([hook]) => hook)
        .sort();
      expect(hooks).toEqual([...want].sort());
    },
  );

  describe("the rime star", () => {
    it("has six white tips, the echo six pale ones on rim spines", () => {
      const star = marks((painter) => paintRimeStar(painter, { x: 0, y: 0 }, 1, 1, 1));
      expect(star.filter((mark) => mark.colour === WHITE)).toHaveLength(6);
      const echo = marks((painter) => paintRimeStar(painter, { x: 0, y: 0 }, 1, 1, 1, true));
      expect(echo.filter((mark) => mark.colour === WHITE)).toHaveLength(0);
      expect(echo.filter((mark) => mark.colour === DARK_RIM)).toHaveLength(6);
    });

    it("stays inside r+6 of the chest, the echo too", () => {
      const box = bodyBox({ x: 0, y: 0 }, 0);
      for (const deep of [false, true]) {
        const star = marks((painter) => paintRimeStar(painter, { x: 0, y: 0 }, 1, 1, 1, deep));
        for (const mark of star) {
          for (const point of mark.points) {
            expect(inside(point, box), JSON.stringify(point)).toBe(true);
          }
        }
      }
    });

    it("lands after its delay, grows, and is gone by the cap; whole at once under reduced motion", () => {
      expect(starBeat(strike(0.05), 0.1)).toEqual({ k: 0, alpha: 0 });
      expect(starBeat(strike(0.15), 0.1).k).toBeGreaterThan(0);
      expect(starBeat(strike(AIR_CAP), 0).alpha).toBe(0);
      expect(starBeat(strike(0, { reducedMotion: true }), 0.1)).toEqual({ k: 1, alpha: 1 });
    });
  });

  describe("Deathly Chill", () => {
    const id = "necromancer.deathly-chill";

    it("draws one star per damage event: the second is the echo, 100 ms behind", () => {
      const twice = strike(0.15, { hits: [hit({ damage: 2 })] });
      expect(countOf(id, twice, WHITE)).toBe(6);
      expect(countOf(id, twice, DARK_RIM)).toBe(6);
      // Not yet at 50 ms: the first star alone.
      expect(countOf(id, strike(0.05, { hits: [hit({ damage: 2 })] }), DARK_RIM)).toBe(0);
      // Below half Health, one event: no echo, however hard it hit.
      const once = strike(0.15, { hits: [hit({ damage: 1, healthLost: 0 })] });
      expect(countOf(id, once, WHITE)).toBe(6);
      expect(countOf(id, once, DARK_RIM)).toBe(0);
    });

    it("draws nothing on a body it did not damage", () => {
      expect(marksOf(id, strike(0.15, { hits: [hit({ damage: 0 })] }))).toEqual([]);
    });
  });

  describe("the clots follow `applied`", () => {
    const poison = colourOf("poison");

    it("Toxic Chill: Poison's clot only on a body given Poison", () => {
      const id = "necromancer.toxic-chill";
      expect(countOf(id, strike(0.3, { hits: [hit()] }), poison)).toBe(0);
      expect(countOf(id, strike(0.3, { hits: [hit({ applied: ["poison"] })] }), poison)).toBe(3);
    });

    it("Fetid Ground: poisoned, star and clot sit on the fallen ellipse, not the chest", () => {
      const id = "necromancer.fetid-ground";
      const down = hit({ applied: ["poison"] });
      const tips = marksOf(id, strike(0.3, { hits: [down] })).filter((m) => m.colour === WHITE);
      expect(tips).toHaveLength(6);
      const lowest = Math.max(...tips.flatMap((mark) => mark.points.map((point) => point.y)));
      expect(lowest).toBeGreaterThan(down.at.y);
      const standing = marksOf(id, strike(0.3, { hits: [hit()] })).filter(
        (mark) => mark.colour === WHITE,
      );
      expect(
        Math.max(...standing.flatMap((mark) => mark.points.map((point) => point.y))),
      ).toBeLessThan(lowest - 10);
      expect(countOf(id, strike(0.3, { hits: [hit()] }), poison)).toBe(0);
    });

    it("Virulence: one mote and one clot per condition, in the order given; none, nothing", () => {
      const id = "necromancer.virulence";
      const given = ["disease", "poison", "weakness"];
      const three = strike(0.36, { hits: [hit({ damage: 0, applied: given })] });
      for (const statusId of given) {
        expect(countOf(id, three, colourOf(statusId)), statusId).toBeGreaterThan(0);
      }
      const clotX = (statusId: string): number => {
        const xs = marksOf(id, strike(0.38, { hits: [hit({ damage: 0, applied: given })] }))
          .filter((mark) => mark.colour === colourOf(statusId))
          .flatMap((mark) => mark.points.map((point) => point.x));
        return xs.reduce((sum, x) => sum + x, 0) / xs.length;
      };
      expect(clotX("disease")).toBeLessThan(clotX("poison"));
      expect(clotX("poison")).toBeLessThan(clotX("weakness"));
      expect(marksOf(id, strike(0.36, { hits: [] }))).toEqual([]);
    });

    it("Virulence: the clots have gone by the air cap, not cut while seen", () => {
      const id = "necromancer.virulence";
      const given = ["disease", "poison", "weakness"];
      const late = marksOf(
        id,
        strike(AIR_CAP - 0.01, { hits: [hit({ damage: 0, applied: given })] }),
      );
      for (const statusId of given) {
        const clots = late.filter((mark) => mark.colour === colourOf(statusId));
        expect(Math.max(0, ...clots.map((mark) => mark.alpha)), statusId).toBeLessThan(0.05);
      }
    });
  });

  describe("Taste of Pain", () => {
    const id = "necromancer.taste-of-pain";
    const caster = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1, healedFor: 126 });
    const target = hit({ damage: 0, targeted: true });

    it("draws nothing without a heal: the failed test", () => {
      expect(marksOf(id, strike(0.3, { hits: [target] }))).toEqual([]);
    });

    it("healed: the thread from the target's chest, the pulse at the hand", () => {
      const both = marksOf(id, strike(0.3, { hits: [caster, target] }));
      const alone = marksOf(id, strike(0.3, { hits: [caster] }));
      expect(both.length).toBeGreaterThan(alone.length);
      expect(alone.length).toBeGreaterThan(0);
      // The target out of sight: only the pulse, at the hand.
      const hand = { x: 200, y: 260 };
      for (const mark of alone) {
        for (const point of mark.points) {
          expect(Math.hypot(point.x - hand.x, point.y - hand.y)).toBeLessThan(20);
        }
      }
    });

    it("has a box at the hand", () => {
      const hand = { x: 200, y: 260 };
      const box = impactOf(id).casterBounds?.(hand);
      expect(box !== undefined && inside(hand, box)).toBe(true);
      expect(impactOf(id).emptyTarget).toBe(true);
    });
  });

  describe("Deathly Swarm", () => {
    const id = "necromancer.deathly-swarm";
    const target = hit({ at: { x: 300, y: 300 }, targeted: true });
    const splash = hit({ at: { x: 300 + AREA_IN_THE_AREA, y: 300 } });
    const untouched = hit({ at: { x: 300 - AREA_IN_THE_AREA, y: 300 }, damage: 0 });

    it("lands the star on the target and the small star on each other foe it damaged", () => {
      const frame = strike(0.3, { hits: [splash, untouched, target] });
      const tips = marksOf(id, frame).filter((mark) => mark.colour === WHITE);
      expect(tips).toHaveLength(12);
      const xs = tips.map((mark) => mark.points[0]?.x ?? 0);
      expect(xs.some((x) => Math.abs(x - target.at.x) < 20)).toBe(true);
      expect(xs.some((x) => Math.abs(x - splash.at.x) < 20)).toBe(true);
      expect(xs.some((x) => Math.abs(x - untouched.at.x) < 20)).toBe(false);
    });

    it("has the small star gone by the air cap, not cut while seen", () => {
      const late = marksOf(id, strike(AIR_CAP - 0.01, { hits: [target, splash] }));
      const near = late.filter((mark) =>
        mark.points.some((point) => Math.abs(point.x - splash.at.x) < 20),
      );
      expect(Math.max(0, ...near.map((mark) => mark.alpha))).toBeLessThan(0.05);
    });

    it("with no foe beside it, the star alone", () => {
      expect(countOf(id, strike(0.3, { hits: [target] }), WHITE)).toBe(6);
    });

    it("keeps every mark of a full splash inside its box", () => {
      const art = impactOf(id);
      const frame = strike(0.3, {
        at: target.at,
        hits: [target, splash, hit({ at: { x: 300, y: 300 - AREA_IN_THE_AREA } })],
      });
      const box = art.bounds(frame.at.x, frame.at.y, frame.radius);
      for (const mark of marksOf(id, frame)) {
        for (const point of mark.points) {
          expect(inside(point, box), JSON.stringify(point)).toBe(true);
        }
      }
    });

    it("flies as the cold motes, and as a pale line under reduced motion", () => {
      const flight = signatureOf(id)?.projectile;
      expect(flight).toBeDefined();
      const flying = marks((painter) => flight?.paintAir(painter, shot(1)));
      expect(flying.filter((mark) => mark.colour === DARK_PULSE)).toHaveLength(7);
      const still = marks((painter) => flight?.paintAir(painter, shot(1, { reducedMotion: true })));
      expect(still.every((mark) => mark.name === "lineBetween")).toBe(true);
    });
  });

  describe("Discord", () => {
    const id = "necromancer.discord";

    it("draws the hex's violet left and the first condition's cue right", () => {
      const frame = strike(0.2, { hits: [hit({ firstCondition: "poison" })] });
      expect(countOf(id, frame, HEX_COLOUR)).toBe(1);
      expect(countOf(id, frame, colourOf("poison"))).toBe(1);
    });

    it("falls back to the Dark grey with no condition read", () => {
      const frame = strike(0.2, { hits: [hit({ firstCondition: undefined })] });
      expect(countOf(id, frame, HEX_COLOUR)).toBe(1);
      expect(countOf(id, frame, colourOf("poison"))).toBe(0);
      expect(countOf(id, frame, 0x8a8594)).toBe(1);
    });

    it("draws nothing without damage: the hex alone failed the test", () => {
      expect(marksOf(id, strike(0.2, { hits: [hit({ damage: 0 })] }))).toEqual([]);
    });
  });

  describe("Vile Touch", () => {
    it("draws the palm and the bruise ring, and no star", () => {
      const id = "necromancer.vile-touch";
      const frame = strike(0.2);
      expect(marksOf(id, frame).length).toBeGreaterThan(0);
      expect(countOf(id, frame, WHITE)).toBe(0);
    });
  });

  describe("Vile Miasma", () => {
    it("lands the star on every damaged hit", () => {
      const id = "necromancer.vile-miasma";
      const frame = strike(0.2, { hits: [hit(), hit({ at: { x: 340, y: 300 } })] });
      expect(countOf(id, frame, WHITE)).toBe(12);
    });

    it("wears the miasma over the pool, inside r+6, still under reduced motion", () => {
      const worn = onBody(12);
      const drawn = marks((painter) =>
        bodyArt("necromancer.vile-miasma").paintUnder(painter, worn),
      );
      const wisps = drawn.filter((mark) => mark.colour === colourOf("disease"));
      expect(wisps).toHaveLength(3);
      const box = bodyBox(worn.at, worn.tall);
      for (const mark of drawn) {
        for (const point of mark.points) {
          expect(inside(point, box), JSON.stringify(point)).toBe(true);
        }
      }
      const at = (clock: number) =>
        marks((painter) => paintMiasma(painter, onBody(clock, { reducedMotion: true }), 1, 1));
      expect(at(12)).toEqual(at(13.3));
    });
  });

  describe("reduced motion", () => {
    it.each(Object.keys(HOOKS))("%s: holds one still look through its flash", (id) => {
      const caster = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 });
      const frame = (age: number) =>
        strike(age, {
          reducedMotion: true,
          hits: [
            hit({ damage: 2, targeted: true, applied: ["poison"], firstCondition: "poison" }),
            caster,
          ],
        });
      expect(marksOf(id, frame(0))).toEqual(marksOf(id, frame(0.1)));
    });
  });
});
