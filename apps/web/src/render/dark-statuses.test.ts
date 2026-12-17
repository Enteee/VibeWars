import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { onBodyOf, ownStatusesOf, signatureOf, type OnBodyArt } from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  hueOf,
  fillRecorder,
} from "./signatures/test-support.js";

/** The slice's thirteen, and the hooks the card gives each (#5354). */
const HOOKS = {
  "necromancer.life-siphon": ["onBody"],
  "necromancer.life-transfer": ["onBody"],
  "necromancer.soul-leech": ["onBody", "impact"],
  "necromancer.spoil-victor": ["onBody", "impact"],
  "necromancer.mark-of-fury": ["onBody"],
  "necromancer.mark-of-subversion": ["onBody", "impact"],
  "necromancer.blood-bond": ["onBody", "impact"],
  "necromancer.strip-enchantment": ["cast", "impact"],
  "necromancer.jaundiced-gaze": ["cast", "onBody"],
  "necromancer.vampiric-spirit": ["impact", "onBody"],
  "necromancer.blood-drinker": ["cast", "impact"],
  "necromancer.oppressive-gaze": ["impact"],
  "necromancer.barbed-signet": ["impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const WORN = SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("onBody"));
/** The hexes: a leech each. */
const HEXES = [
  "necromancer.life-siphon",
  "necromancer.life-transfer",
  "necromancer.soul-leech",
  "necromancer.spoil-victor",
  "necromancer.mark-of-fury",
  "necromancer.mark-of-subversion",
  "necromancer.blood-bond",
];
/** The hexes that bite. */
const BITES = [
  "necromancer.soul-leech",
  "necromancer.spoil-victor",
  "necromancer.mark-of-subversion",
];

function impactOf(id: string): NonNullable<NonNullable<ReturnType<typeof signatureOf>>["impact"]> {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function endOf(id: string): NonNullable<OnBodyArt["end"]> {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end beat`);
  }
  return end;
}

/** Everything an impact paints over `ages`, on both layers. */
function impactShapes(id: string, frames: readonly ReturnType<typeof strike>[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

describe("Blood Magic's hexes and takes (#5354)", () => {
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
    for (const id of WORN) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("counts a status a skill gives its caster as its own: Vampiric Spirit's orbit", () => {
    const skill = getSkill("necromancer.vampiric-spirit");
    expect(skill === undefined ? [] : ownStatusesOf(skill)).toEqual(["vampiric-spirit"]);
  });

  it("gives each mark a look of its own", () => {
    const looks = WORN.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(WORN.length);
  });

  it("wears one leech and one pool for every Dark hex on a body, whoever cast it and when", () => {
    const over = (id: string, at: Parameters<typeof onBody>[1]): Shapes =>
      seen((painter) => bodyArt(id).paintOver(painter, onBody(12, at)));
    const under = (id: string, at: Parameters<typeof onBody>[1]): Shapes =>
      seen((painter) => bodyArt(id).paintUnder(painter, onBody(12, at)));
    // Blood Bond's leech has nothing over it: it is the leech alone.
    const leech = over("necromancer.blood-bond", { seed: 1, startedAt: 9 });
    const pool = under("necromancer.mark-of-fury", { seed: 1, startedAt: 9 });
    expect(leech.length).toBeGreaterThan(0);
    // Life Transfer's leech is a third larger: the elite's, on a group.
    for (const id of HEXES.filter((hex) => hex !== "necromancer.life-transfer")) {
      const at = { seed: 40, startedAt: 11 };
      expect(over(id, at).slice(0, leech.length), id).toEqual(leech);
      expect(under(id, at).slice(0, pool.length), id).toEqual(pool);
    }
  });

  it.each(WORN)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WORN)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(WORN)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const clock of [10, 10.2, 10.5, 12.5, 15.5]) {
          const frame = onBody(clock, { radius, tall });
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
  });

  it.each(WORN)(
    "%s: reaches no higher than r+6 over the body's top, under the health bar",
    (id) => {
      for (const tall of [14, 42]) {
        const frame = onBody(12, { radius: 14, tall });
        for (const shape of bodyShapes(bodyArt(id), frame)) {
          const [, cy = 0, round = 0] = shape.args;
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
          expect(Math.min(...ys), `${id} ${shape.name}`).toBeGreaterThanOrEqual(300 - tall - 6);
        }
      }
    },
  );

  it.each(WORN)("%s: sinks in a short end beat; under reduced motion it only fades", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    const frame = onBody(12.3, { reducedMotion: true });
    const at = (t: number): { shapes: string; alpha: number } => {
      const shapes = seen((painter) => end.paint(painter, frame, t));
      return {
        shapes: JSON.stringify(shapes.map(({ name, args }) => ({ name, args }))),
        alpha: Math.max(...shapes.map((shape) => shape.alpha)),
      };
    };
    expect(at(0.2).shapes).toBe(at(0.7).shapes);
    expect(at(0.7).alpha).toBeLessThan(at(0.2).alpha);
  });

  it.each(WORN)("%s: goes down, never up, as it ends", (id) => {
    const end = endOf(id);
    const lowest = (t: number): number => {
      const ys = seen((painter) => end.paint(painter, onBody(12.3), t)).flatMap((shape) =>
        shape.name === "fillCircle" ? [shape.args[1] ?? 0] : [],
      );
      return ys.reduce((sum, y) => sum + y, 0) / Math.max(1, ys.length);
    };
    expect(lowest(0.7)).toBeGreaterThan(lowest(0.1));
  });

  it.each(SLICE)(
    "%s: never fills a large saturated red or blue; green only in Jaundiced Gaze",
    (id) => {
      const painter = fillRecorder();
      const signature = signatureOf(id);
      for (const reducedMotion of [false, true]) {
        if (signature?.onBody !== undefined) {
          for (const clock of [10, 10.1, 12, 15.9]) {
            const frame = onBody(clock, { reducedMotion, radius: 14, tall: 42 });
            signature.onBody.paintUnder(painter, frame);
            signature.onBody.paintOver(painter, frame);
            signature.onBody.end?.paint(painter, frame, 0.3);
          }
        }
        for (const age of [0.05, 0.15, 0.3, 0.5]) {
          const frame = strike(age, {
            reducedMotion,
            hits: [
              hit({ damage: 1, at: { x: 330, y: 300 } }),
              hit({ damage: 0, at: { x: 360, y: 300 } }),
              hit({ damage: 0, healed: true, at: { x: 200, y: 281 } }),
            ],
          });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
      for (const fill of painter.fills) {
        const { hue, saturation } = hueOf(fill.colour);
        const what = `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`;
        if (id !== "necromancer.jaundiced-gaze") {
          expect(hue > 70 && hue < 160 && saturation > 0.25, `${what}: green`).toBe(false);
        }
        if (fill.alpha <= 0.3 || fill.size <= 6) {
          continue;
        }
        const blue =
          hue >= SATURATED_BLUE.fromHue &&
          hue <= SATURATED_BLUE.toHue &&
          saturation > SATURATED_BLUE.saturation;
        const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
        expect(blue || red, what).toBe(false);
      }
    },
  );
});

describe("The bite (#5354)", () => {
  it.each([...BITES, "necromancer.blood-bond"])(
    "%s: a cast's own marked hit, with no damage, paints nothing",
    (id) => {
      const frames = [0.05, 0.1, 0.25].map((age) =>
        strike(age, { hits: [hit({ marked: true, damage: 0 })] }),
      );
      expect(impactShapes(id, frames)).toEqual([]);
    },
  );

  it.each(BITES)("%s: bites on the hit and draws nothing near a far caster", (id) => {
    const caster = { x: 600, y: 100 };
    const target = { x: 200, y: 300 };
    const frames = [0.05, 0.15, 0.25].map((age) =>
      strike(age, {
        caster,
        casterFeet: { x: 600, y: 140 },
        radius: 14,
        hits: [
          hit({ damage: 1, at: target, tall: 42 }),
          // The hex's caster healed by the steal: nothing is drawn on it.
          hit({ damage: 0, healed: true, at: { x: 600, y: 140 } }),
        ],
      }),
    );
    const shapes = impactShapes(id, frames);
    expect(shapes.length).toBeGreaterThan(0);
    for (const shape of shapes) {
      const xs = shape.args.filter((_, index) => index % 2 === 0);
      const ys = shape.args.filter((_, index) => index % 2 === 1);
      for (const [index, x] of xs.entries()) {
        const y = ys[index] ?? 0;
        expect(Math.hypot(x - caster.x, y - caster.y), shape.name).toBeGreaterThan(40);
      }
    }
    // The beads stand between the hit's chest and its mark.
    expect(
      shapes.some(
        (shape) =>
          shape.name === "fillCircle" &&
          Math.abs((shape.args[0] ?? 0) - target.x) < 20 &&
          Math.abs((shape.args[1] ?? 0) - (target.y - 25)) < 20,
      ),
    ).toBe(true);
  });

  it.each(BITES)("%s: holds the bite still under reduced motion", (id) => {
    const still = (age: number): Shapes =>
      impactShapes(id, [
        strike(age, { reducedMotion: true, radius: 14, hits: [hit({ damage: 1 })] }),
      ]);
    expect(still(0.05).length).toBeGreaterThan(0);
    expect(still(0.05)).toEqual(still(0.12));
  });

  it.each(BITES)("%s: draws nothing once the bite has played, still or moving", (id) => {
    for (const reducedMotion of [false, true]) {
      const after = strike(0.31, { reducedMotion, hits: [hit({ damage: 1 })] });
      expect(impactShapes(id, [after])).toEqual([]);
    }
  });

  it("Blood Bond's gift beats only at a healed ally's feet", () => {
    const ally = { x: 150, y: 320 };
    expect(
      impactShapes("necromancer.blood-bond", [strike(0.1, { hits: [hit({ damage: 1 })] })]),
    ).toEqual([]);
    const gift = impactShapes("necromancer.blood-bond", [
      strike(0.1, { hits: [hit({ damage: 0, healed: true, at: ally })] }),
    ]);
    expect(gift.length).toBeGreaterThan(0);
    for (const shape of gift) {
      const [x = 0, y = 0] = shape.args;
      expect(Math.hypot(x - ally.x, y - ally.y), shape.name).toBeLessThan(20);
    }
  });

  it("Blood Bond draws nothing once its bond and gift have played, still or moving", () => {
    const hits = [
      hit({ damage: 0, marked: true, at: { x: 300, y: 300 } }),
      hit({ damage: 0, marked: true, at: { x: 330, y: 300 } }),
      hit({ damage: 0, healed: true, at: { x: 200, y: 281 } }),
    ];
    for (const reducedMotion of [false, true]) {
      const after = strike(0.51, { reducedMotion, hits });
      expect(impactShapes("necromancer.blood-bond", [after])).toEqual([]);
    }
  });

  it("Blood Bond's cast lays a tendril between the foes it bonded, and none for one", () => {
    const bond = (count: number): Shapes =>
      impactShapes("necromancer.blood-bond", [
        strike(0.15, {
          hits: Array.from({ length: count }, (_, index) =>
            hit({ damage: 0, marked: true, at: { x: 300 + 30 * index, y: 300 } }),
          ),
        }),
      ]);
    expect(bond(1)).toEqual([]);
    expect(bond(2).length).toBeGreaterThan(0);
  });
});

describe("The takes (#5354)", () => {
  it("Barbed Signet drives three barbs into the first foe and two into each other", () => {
    const barbs = (count: number): number =>
      impactShapes("necromancer.barbed-signet", [
        strike(0.1, {
          hits: Array.from({ length: count }, (_, index) =>
            hit({ damage: 0, at: { x: 300 + 40 * index, y: 300 } }),
          ),
        }),
      ]).filter((shape) => shape.name === "fillTriangle").length;
    expect(barbs(1)).toBe(3);
    expect(barbs(3)).toBe(7);
  });

  it("Strip Enchantment that removed nothing has no hits and draws nothing", () => {
    expect(impactShapes("necromancer.strip-enchantment", [strike(0.15, { hits: [] })])).toEqual([]);
    expect(
      impactShapes("necromancer.strip-enchantment", [strike(0.15, { hits: [hit({ damage: 1 })] })])
        .length,
    ).toBeGreaterThan(0);
  });

  it.each([
    "necromancer.strip-enchantment",
    "necromancer.blood-drinker",
    "necromancer.vampiric-spirit",
  ])("%s: runs its thread to the caster, and nothing back once it has gone", (id) => {
    const caster = { x: 100, y: 200 };
    const near = (shapes: Shapes): boolean =>
      shapes.some(
        (shape) =>
          Math.hypot((shape.args[0] ?? 0) - caster.x, (shape.args[1] ?? 0) - caster.y) < 12,
      );
    const frames = (at: { caster: typeof caster | undefined }) =>
      [0.2, 0.35, 0.45].map((age) => strike(age, { ...at, hits: [hit({ damage: 1 })] }));
    expect(near(impactShapes(id, frames({ caster })))).toBe(true);
    expect(near(impactShapes(id, frames({ caster: undefined })))).toBe(false);
  });
});
