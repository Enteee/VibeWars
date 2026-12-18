import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { strikeHandOf, shieldHandOf } from "./dark-curses.js";
import { FORM_SCALE } from "./arena-snapshot.js";
import { onBodyOf, ownStatusesOf, signatureOf, type ImpactArt } from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
} from "./signatures/test-support.js";

/** The slice's twelve, and the hooks the card gives each (#5374). */
const HOOKS = {
  "necromancer.faintheartedness": ["cast", "onBody"],
  "necromancer.shadow-of-fear": ["cast", "onBody"],
  "necromancer.meekness": ["cast", "onBody"],
  "necromancer.reckless-haste": ["cast", "onBody"],
  "necromancer.price-of-failure": ["cast", "onBody", "impact"],
  "necromancer.insidious-parasite": ["cast", "onBody", "impact"],
  "necromancer.spiteful-spirit": ["cast", "onBody", "impact"],
  "necromancer.mark-of-pain": ["cast", "onBody", "impact"],
  "necromancer.barbs": ["cast", "onBody"],
  "necromancer.rigor-mortis": ["cast", "onBody"],
  "necromancer.defile-defenses": ["cast", "onBody", "impact"],
  "necromancer.order-of-apostasy": ["cast", "onBody", "impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
/** The curses that answer a trigger with the snap. */
const SNAPS = [
  "necromancer.price-of-failure",
  "necromancer.spiteful-spirit",
  "necromancer.mark-of-pain",
  "necromancer.defile-defenses",
];
/** The hexes: the leech each, and the curses whose mark waits on a hand. */
const HEXES = SLICE.filter((id) => id !== "necromancer.order-of-apostasy");
const STRIKING_HAND = [
  "necromancer.faintheartedness",
  "necromancer.shadow-of-fear",
  "necromancer.meekness",
  "necromancer.reckless-haste",
  "necromancer.price-of-failure",
  "necromancer.insidious-parasite",
];
const SHIELD_HAND = ["necromancer.rigor-mortis", "necromancer.defile-defenses"];
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** Everything an impact paints over its frames, on both layers. */
function impactShapes(id: string, frames: readonly ReturnType<typeof strike>[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

/** What a hex's look paints over the body besides the leech every Dark hex shares. */
function markOf(id: string, at: Parameters<typeof onBody>[1]): Shapes {
  const leech = seen((painter) =>
    bodyArt("necromancer.blood-bond").paintOver(painter, onBody(12, at)),
  );
  const over = seen((painter) => bodyArt(id).paintOver(painter, onBody(12, at)));
  return over.slice(leech.length);
}

/** The mean x of `shapes`' points and circles. */
function meanX(shapes: Shapes): number {
  const xs = shapes.flatMap((shape) =>
    shape.name === "fillCircle" || shape.name === "strokeCircle"
      ? [shape.args[0] ?? 0]
      : shape.args.filter((_, index) => index % 2 === 0),
  );
  return xs.reduce((sum, x) => sum + x, 0) / xs.length;
}

describe("Curses, the attack curses (#5374)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  it("wears each mark on the body of the one skill that applies it", () => {
    for (const id of SLICE) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each mark a look of its own", () => {
    const looks = SLICE.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(SLICE.length);
  });

  it("wears the leech every Dark hex wears, at the hex slot, under each mark", () => {
    const leech = seen((painter) =>
      bodyArt("necromancer.blood-bond").paintOver(painter, onBody(12, { facing: LEFT })),
    );
    for (const id of HEXES) {
      const over = seen((painter) => bodyArt(id).paintOver(painter, onBody(12, { facing: LEFT })));
      expect(over.slice(0, leech.length), id).toEqual(leech);
      expect(over.length, id).toBeGreaterThan(leech.length);
    }
  });

  it.each(STRIKING_HAND)("%s: waits on the striking hand, toward the facing", (id) => {
    expect(meanX(markOf(id, { facing: RIGHT }))).toBeGreaterThan(200);
    expect(meanX(markOf(id, { facing: LEFT }))).toBeLessThan(200);
  });

  it.each(SHIELD_HAND)("%s: waits on the shield hand, the striking hand's mirror", (id) => {
    expect(meanX(markOf(id, { facing: RIGHT }))).toBeLessThan(200);
    expect(meanX(markOf(id, { facing: LEFT }))).toBeGreaterThan(200);
  });

  it("keeps the hands on their sides however steeply the body faces", () => {
    const facing = (x: number, y: number) => onBody(12, { facing: { x, y } });
    expect(strikeHandOf(facing(0.2, -0.98)).x).toBeGreaterThan(200);
    expect(strikeHandOf(facing(-0.2, 0.98)).x).toBeLessThan(200);
    expect(shieldHandOf(facing(-0.2, 0.98)).x).toBeGreaterThan(200);
  });

  it.each(SLICE)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it.each(SLICE)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it("cycles Reckless Haste's smear on the match clock, one still ghost under reduced motion", () => {
    const art = bodyArt("necromancer.reckless-haste");
    expect(bodyShapes(art, onBody(12))).not.toEqual(bodyShapes(art, onBody(12.3)));
    const still = markOf("necromancer.reckless-haste", { reducedMotion: true });
    const moving = markOf("necromancer.reckless-haste", {});
    expect(still.length).toBeLessThan(moving.length);
  });

  it.each(SLICE)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const facing of [LEFT, RIGHT]) {
          for (const clock of [10, 10.2, 12.5, 15.5]) {
            const frame = onBody(clock, { radius, tall, facing });
            const shapes = [
              ...bodyShapes(art, frame),
              ...seen((painter) => art.end?.paint(painter, frame, 0.5)),
            ];
            for (const shape of shapes) {
              const [cx = 0, cy = 0, round = 0] = shape.args;
              const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
              const xs = circle
                ? [cx - round, cx + round]
                : shape.args.filter((_, index) => index % 2 === 0);
              const ys = circle
                ? [cy - round, cy + round]
                : shape.args.filter((_, index) => index % 2 === 1);
              const what = `${id} r ${String(radius)} tall ${String(tall)} ${shape.name}`;
              expect(Math.min(...xs), what).toBeGreaterThanOrEqual(box.left);
              expect(Math.max(...xs), what).toBeLessThanOrEqual(box.right);
              expect(Math.min(...ys), what).toBeGreaterThanOrEqual(box.top);
              expect(Math.max(...ys), what).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    }
  });

  it.each(SLICE)("%s: keeps inside r+6, clear of the health bar", (id) => {
    for (const tall of [14, 42]) {
      for (const facing of [LEFT, RIGHT]) {
        const frame = onBody(12, { radius: 14, tall, facing });
        for (const shape of bodyShapes(bodyArt(id), frame)) {
          const [cx = 0, cy = 0, round = 0] = shape.args;
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const xs = circle
            ? [cx - round, cx + round]
            : shape.args.filter((_, index) => index % 2 === 0);
          const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
          const what = `${id} tall ${String(tall)} ${shape.name}`;
          expect(Math.min(...ys), what).toBeGreaterThanOrEqual(300 - tall - 6);
          expect(Math.min(...xs), what).toBeGreaterThanOrEqual(200 - 14 - 6);
          expect(Math.max(...xs), what).toBeLessThanOrEqual(200 + 14 + 6);
        }
      }
    }
  });

  it.each(SLICE)("%s: ends in a short beat that fades out", (id) => {
    const end = bodyArt(id).end;
    expect(end?.seconds).toBeGreaterThan(0);
    expect(end?.seconds).toBeLessThanOrEqual(0.6);
    const frame = onBody(12.3);
    expect(seen((painter) => end?.paint(painter, frame, 0.2)).length).toBeGreaterThan(0);
    expect(seen((painter) => end?.paint(painter, frame, 1))).toEqual([]);
  });

  it("shatters Defile Defenses' pane when the block spent it, and sinks it when it ran out", () => {
    const end = bodyArt("necromancer.defile-defenses").end;
    const at = (clock: number): Shapes =>
      seen((painter) => end?.paint(painter, onBody(clock), 0.3));
    // Spent at 12 of its 16 s; run out at its end.
    expect(at(12)).not.toEqual(at(15.95));
    expect(at(12).length).toBeGreaterThan(at(15.95).length);
  });

  describe("the snap", () => {
    it.each([...SNAPS, "necromancer.insidious-parasite", "necromancer.order-of-apostasy"])(
      "%s: paints nothing for its cast's marked hit with no damage",
      (id) => {
        const cast = [0, 0.1, 0.2].map((age) =>
          strike(age, { hits: [hit({ damage: 0, marked: true })] }),
        );
        expect(impactShapes(id, cast)).toEqual([]);
      },
    );

    it.each(SNAPS)("%s: plays on a struck body for 300 ms, and never from the caster", (id) => {
      const at = (age: number, caster: { x: number; y: number } | undefined) =>
        impactShapes(id, [strike(age, { caster, casterFeet: caster })]);
      expect(at(0.1, { x: 200, y: 260 }).length).toBeGreaterThan(0);
      expect(at(0.1, { x: 200, y: 260 })).toEqual(at(0.1, undefined));
      expect(at(0.1, { x: 200, y: 260 })).toEqual(at(0.1, { x: 600, y: 100 }));
      expect(impactShapes(id, [strike(0.5)])).toEqual([]);
    });

    it.each(SNAPS)("%s: holds its mid frame under reduced motion", (id) => {
      const still = (age: number) => impactShapes(id, [strike(age, { reducedMotion: true })]);
      expect(still(0.02).length).toBeGreaterThan(0);
      expect(still(0.02)).toEqual(still(0.12));
    });

    it("starts the snap at the limb the curse waits on", () => {
      const left = impactShapes("necromancer.price-of-failure", [
        strike(0.1, { hits: [hit({ facing: LEFT })] }),
      ]);
      const right = impactShapes("necromancer.price-of-failure", [
        strike(0.1, { hits: [hit({ facing: RIGHT })] }),
      ]);
      expect(meanX(left)).toBeLessThan(300);
      expect(meanX(right)).toBeGreaterThan(300);
      const shield = impactShapes("necromancer.defile-defenses", [
        strike(0.1, { hits: [hit({ facing: LEFT })] }),
      ]);
      expect(meanX(shield)).toBeGreaterThan(300);
    });

    it("plays Mark of Pain on each struck foe, and nothing with no one adjacent", () => {
      expect(impactShapes("necromancer.mark-of-pain", [strike(0.1, { hits: [] })])).toEqual([]);
      const one = impactShapes("necromancer.mark-of-pain", [strike(0.1)]);
      const two = impactShapes("necromancer.mark-of-pain", [
        strike(0.1, { hits: [hit(), hit({ at: { x: 340, y: 300 } })] }),
      ]);
      expect(two.length).toBe(one.length * 2);
    });

    it("flies Spiteful Spirit's shards from the first struck body to the others", () => {
      const one = impactShapes("necromancer.spiteful-spirit", [strike(0.05)]);
      const two = impactShapes("necromancer.spiteful-spirit", [
        strike(0.05, { hits: [hit(), hit({ at: { x: 340, y: 300 } })] }),
      ]);
      expect(two.length).toBeGreaterThan(one.length);
      // The shard lands before the other body's snap; past both, nothing.
      expect(
        impactShapes("necromancer.spiteful-spirit", [
          strike(0.4, { hits: [hit(), hit({ at: { x: 340, y: 300 } })] }),
        ]).length,
      ).toBeGreaterThan(0);
      expect(
        impactShapes("necromancer.spiteful-spirit", [
          strike(0.46, { hits: [hit(), hit({ at: { x: 340, y: 300 } })] }),
        ]),
      ).toEqual([]);
    });
  });

  describe("Insidious Parasite's bite", () => {
    const parasite = "necromancer.insidious-parasite";
    const healed = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1, healedFor: 39 });

    it("draws the life thread to the caster only when the caster is healed in the message", () => {
      const alone = impactShapes(parasite, [strike(0.2)]);
      const gained = impactShapes(parasite, [strike(0.2, { hits: [hit(), healed] })]);
      expect(alone.length).toBeGreaterThan(0);
      expect(gained.length).toBeGreaterThan(alone.length);
      expect(alone).toEqual(impactShapes(parasite, [strike(0.2, { caster: undefined })]));
      expect(
        impactShapes(parasite, [strike(0.2, { hits: [hit(), healed], caster: undefined })]),
      ).toEqual(alone);
    });
  });

  describe("Order of Apostasy", () => {
    const apostasy = "necromancer.order-of-apostasy";

    it("asks for the bodies its strike only stripped", () => {
      expect(impactOf(apostasy).removalHits).toBe(true);
    });

    it("tears the ring only off a foe that lost an enchantment", () => {
      const struck = hit({ damage: 0, removed: 1 });
      expect(impactShapes(apostasy, [strike(0.1, { hits: [struck] })]).length).toBeGreaterThan(0);
      expect(impactShapes(apostasy, [strike(0.1, { hits: [hit({ damage: 0 })] })])).toEqual([]);
    });

    it("drops one droplet per Monk enchantment from the caster's hand, late", () => {
      const paid = (healthLost: number, age: number) =>
        impactShapes(apostasy, [strike(age, { hits: [hit({ damage: 0, healthLost })] })]);
      expect(paid(0, 0.35)).toEqual([]);
      expect(paid(1, 0.1).length).toBeGreaterThan(0);
      expect(paid(1, 0.35)).not.toEqual(paid(1, 0.1));
      expect(paid(2, 0.35).length).toBe(paid(1, 0.35).length * 2);
    });

    it("hangs the pennant from every bearer and draws nothing from the hitter", () => {
      const pennant = bodyShapes(bodyArt(apostasy), onBody(12));
      expect(pennant.length).toBeGreaterThan(0);
      const tear = (caster: { x: number; y: number } | undefined) =>
        impactShapes(apostasy, [strike(0.1, { caster, hits: [hit({ damage: 0, removed: 1 })] })]);
      expect(tear({ x: 200, y: 260 })).toEqual(tear(undefined));
    });
  });
});
