import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { standOf } from "./arcane-illusion.js";
import { BACKFIRE_SECONDS, DRAG_PACE, aheadOf, frontMisstepOf } from "./arcane-misstep.js";
import { STEEL } from "./arcane-statuses.js";
import { ENCHANTMENT_COLOUR } from "./body-rings.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  bodyShapes,
  hit,
  onBody,
  seen,
  statusOf,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

/** The slice's eleven hexes (#5425). */
const HEXES = [
  "mesmer.clumsiness",
  "mesmer.ineptitude",
  "mesmer.wandering-eye",
  "mesmer.frustration",
  "mesmer.fragility",
  "mesmer.arcane-conundrum",
  "mesmer.confusing-images",
  "mesmer.fevered-dreams",
  "mesmer.sum-of-all-fears",
  "mesmer.calculated-risk",
  "mesmer.air-of-disenchantment",
] as const;
/** The three that end on their trigger: their pane shatters when they leave early. */
const COCKED = ["mesmer.clumsiness", "mesmer.ineptitude", "mesmer.wandering-eye"];
/** The misstep hexes, and the two that flinch and stay. */
const MISSTEPS = COCKED;
const FLINCHES = ["mesmer.frustration", "mesmer.fragility"];
const SIGNET = "mesmer.signet-of-clumsiness";

function impactOf(id: string): ImpactArt {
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

/** A frame of `id` worn alone, so it is the front pane and draws the ghost ahead. */
function wornAlone(id: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { worn: [statusOf(id)], ...at });
}

/** Everything `id`'s strike paints at `age` over `hits`. */
function strikeShapes(
  id: string,
  age: number,
  hits: readonly ImpactHit[] = [hit()],
  at: Partial<ImpactFrame> = {},
): Shapes {
  const impact = impactOf(id);
  const frame = strike(age, { hits, ...at });
  return seen((painter) => {
    impact.paintGround(painter, frame);
    impact.paintAir(painter, frame);
  });
}

/** A painter keeping the colour of every stroke: the steel arc, the brass break. */
function strokeColours(paint: (painter: SignaturePainter) => void): number[] {
  const colours: number[] = [];
  let colour = 0;
  let alpha = 1;
  const stroked = (): void => {
    if (alpha > 0.001) {
      colours.push(colour);
    }
  };
  paint({
    fillStyle: () => undefined,
    fillCircle: () => undefined,
    fillPoints: () => undefined,
    fillTriangle: () => undefined,
    lineStyle: (_width: number, at: number, lineAlpha: number) => {
      colour = at;
      alpha = lineAlpha;
    },
    strokePoints: stroked,
    lineBetween: stroked,
    strokeCircle: stroked,
  });
  return colours;
}

/** The strokes `id`'s strike draws at `age` over `hits`, by colour. */
function strikeColours(id: string, age: number, hits: readonly ImpactHit[]): number[] {
  const impact = impactOf(id);
  return strokeColours((painter) => impact.paintAir(painter, strike(age, { hits })));
}

/** The lowest y any shape reaches. */
function topOf(shapes: Shapes): number {
  return Math.min(
    ...shapes.map((shape) => {
      const [, cy = 0, round = 0] = shape.args;
      const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
      return circle ? cy - round : Math.min(...shape.args.filter((_, index) => index % 2 === 1));
    }),
  );
}

/** The drag bar's filled length over a frame, px: the shorter of the two bars at its height. */
function dragFill(art: OnBodyArt, frame: OnBodyFrame): number | undefined {
  const y = frame.at.y - frame.tall - 4.5;
  const bars = seen((painter) => art.paintOver(painter, frame)).filter(
    (shape) => shape.name === "lineBetween" && shape.args[1] === y && shape.args[3] === y,
  );
  if (bars.length === 0) {
    return undefined;
  }
  return Math.min(...bars.map((bar) => (bar.args[2] ?? 0) - (bar.args[0] ?? 0)));
}

describe("Illusion Magic's images the foe strikes (#5425)", () => {
  it.each(HEXES)("%s: is a real skill with a cast, a strike and a look worn", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(["cast", "impact", "onBody"]);
  });

  it("gives Signet of Clumsiness, a signet, a cast and a strike and no look", () => {
    expect(getSkill(SIGNET)).toBeDefined();
    const signature = signatureOf(SIGNET);
    expect(signature?.cast).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.onBody).toBeUndefined();
  });

  it("wears each hex on the body of the one skill that applies it", () => {
    for (const id of HEXES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("stands the ghost ahead, at (0.7 r, 0.25 r) from the centre, over the body", () => {
    const body = { at: { x: 200, y: 300 }, tall: 14, radius: 14 };
    expect(aheadOf(body)).toEqual({ x: 200 + 0.7 * 14, y: 300 + 0.25 * 14 });
    for (const id of HEXES) {
      const art = bodyArt(id);
      const frame = wornAlone(id, 12);
      expect(
        seen((painter) => art.paintUnder(painter, frame)),
        id,
      ).toEqual([]);
      const ghost = seen((painter) => art.paintOver(painter, frame)).find(
        (shape) =>
          shape.name === "fillCircle" &&
          Math.abs((shape.args[0] ?? 0) - 209.8) < 1e-9 &&
          Math.abs((shape.args[1] ?? 0) - 303.5) < 1e-9,
      );
      expect(ghost?.args[2], id).toBeCloseTo(14);
    }
  });

  it("draws one ghost ahead per body: the front pane's, whole before cocked before frosted", () => {
    const clumsiness = statusOf("mesmer.clumsiness");
    const frustration = statusOf("mesmer.frustration");
    const conundrum = statusOf("mesmer.arcane-conundrum");
    expect(frontMisstepOf([conundrum, clumsiness, frustration])).toBe(frustration);
    expect(frontMisstepOf([conundrum, clumsiness])).toBe(clumsiness);
    expect(frontMisstepOf([statusOf("mesmer.conjure-nightmare")])).toBeUndefined();
    const art = bodyArt("mesmer.clumsiness");
    const alone = seen((painter) => art.paintOver(painter, wornAlone("mesmer.clumsiness", 12)));
    const behind = seen((painter) =>
      art.paintOver(painter, onBody(12, { worn: [frustration, clumsiness] })),
    );
    expect(behind.length).toBeLessThan(alone.length);
  });

  it("keeps board A's ghost behind beside it: one ghost per stand", () => {
    const nightmare = "mesmer.conjure-nightmare";
    const worn = [statusOf("mesmer.clumsiness"), statusOf(nightmare)];
    const frame = onBody(12, { worn });
    const under = seen((painter) => bodyArt(nightmare).paintUnder(painter, frame));
    const stand = standOf(frame);
    expect(under.some((shape) => shape.args[0] === stand.x && shape.args[1] === stand.y)).toBe(
      true,
    );
    const ahead = aheadOf(frame);
    const over = seen((painter) => bodyArt("mesmer.clumsiness").paintOver(painter, frame));
    expect(over.some((shape) => shape.args[0] === ahead.x && shape.args[1] === ahead.y)).toBe(true);
  });

  it.each(HEXES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(
        bodyShapes(art, wornAlone(id, clock)).length,
        `${id} at ${String(clock)}`,
      ).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, wornAlone(id, 16))).toEqual([]);
  });

  it.each(HEXES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, wornAlone(id, clock, { reducedMotion: true }));
    expect(still(11).length).toBeGreaterThan(0);
    expect(still(11)).toEqual(still(14.2));
    // The cast's still: the pane half formed and the ghost half way, for 300 ms.
    expect(still(10.1)).not.toEqual(still(11));
    expect(still(10.1)).toEqual(still(10.25));
  });

  it.each(HEXES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const clock of [10, 10.2, 10.5, 12.5, 15.5]) {
          const frame = wornAlone(id, clock, {
            radius,
            tall,
            moving: { x: 1, y: 0 },
            castProgress: 0.5,
            castType: "spell",
            backfiredAt: clock - 0.1,
          });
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

  it.each(HEXES)("%s: reaches no higher than r+6 over the body's top, but for the ghost", (id) => {
    for (const tall of [14, 42]) {
      for (const clock of [10.1, 10.5, 12, 15.9]) {
        // Not the front pane, so no ghost: the one look allowed past the band.
        const frame = onBody(clock, {
          radius: 14,
          tall,
          worn: [],
          castProgress: 0.5,
          castType: "spell",
          backfiredAt: clock - 0.1,
          moving: { x: 1, y: 0 },
        });
        const shapes = [
          ...seen((painter) => bodyArt(id).paintOver(painter, frame)),
          ...[0.1, 0.4, 0.8].flatMap((t) => seen((painter) => endOf(id).paint(painter, frame, t))),
        ];
        expect(topOf(shapes), id).toBeGreaterThanOrEqual(300 - tall - 6);
      }
    }
  });

  it.each(HEXES)("%s: its cast forms the pane, a thread from the hand to the first only", (id) => {
    const cast = [hit({ marked: true, damage: 0 })];
    expect(strikeShapes(id, 0.05, cast).length).toBeGreaterThan(0);
    expect(strikeShapes(id, 10, cast)).toEqual([]);
    const beside = hit({ marked: true, damage: 0, at: { x: 330, y: 300 } });
    const both = strikeShapes(id, 0.05, [...cast, beside]).length;
    const two = 2 * strikeShapes(id, 0.05, cast).length;
    expect(both).toBeLessThan(two);
  });

  it.each(MISSTEPS)("%s: the misstep on an unmarked hit with damage, never on the cast", (id) => {
    expect(strikeColours(id, 0.1, [hit({ damage: 1 })])).toContain(STEEL);
    expect(strikeColours(id, 0.1, [hit({ damage: 1, marked: true })])).not.toContain(STEEL);
    expect(strikeColours(id, 0.1, [hit({ damage: 0 })])).toEqual([]);
    expect(strikeShapes(id, 0.1, [hit({ damage: 1, dead: true })])).toEqual([]);
  });

  it("snaps a cancelled swing, and Ineptitude's goes through", () => {
    const cancelled = strikeShapes("mesmer.clumsiness", 0.1, [hit({ interrupted: true })]);
    const through = strikeShapes("mesmer.clumsiness", 0.1, [hit()]);
    expect(cancelled.length).toBeGreaterThan(through.length);
  });

  it("sparks every other foe Wandering Eye splashed, and only it", () => {
    const splash = [hit(), hit({ at: { x: 340, y: 300 } })];
    const eye = "mesmer.wandering-eye";
    expect(strikeShapes(eye, 0.1, splash).length).toBeGreaterThan(
      strikeShapes(eye, 0.1, [hit()]).length,
    );
    const clumsiness = "mesmer.clumsiness";
    expect(strikeShapes(clumsiness, 0.1, splash)).toEqual(strikeShapes(clumsiness, 0.1, [hit()]));
  });

  it.each(FLINCHES)("%s: flinches on a hurt, no steel arc, and the ghost stands", (id) => {
    const flinched = strikeColours(id, 0.1, [hit({ damage: 1 })]);
    expect(flinched.length).toBeGreaterThan(0);
    expect(flinched).not.toContain(STEEL);
    expect(strikeShapes(id, 0.1, [hit({ damage: 0 })])).toEqual([]);
  });

  it("draws nothing on an unmarked hit for the hexes with no trigger to strike", () => {
    for (const id of [
      "mesmer.confusing-images",
      "mesmer.sum-of-all-fears",
      "mesmer.calculated-risk",
      "mesmer.arcane-conundrum",
      "mesmer.air-of-disenchantment",
    ]) {
      expect(strikeShapes(id, 0.1, [hit({ damage: 1 })]), id).toEqual([]);
    }
  });

  it("draws Fevered Dreams' gain at each foe its spread reached", () => {
    const id = "mesmer.fevered-dreams";
    const one = strikeShapes(id, 0.1, [hit({ damage: 0, applied: ["bleeding"] })]).length;
    expect(one).toBeGreaterThan(0);
    const two = strikeShapes(id, 0.1, [
      hit({ damage: 0, applied: ["bleeding"] }),
      hit({ damage: 0, applied: ["bleeding"], at: { x: 340, y: 300 } }),
    ]).length;
    expect(two).toBe(2 * one);
  });

  it.each(COCKED)(
    "%s: shatters when it leaves early, dust and the ghost thinning when it ran out",
    (id) => {
      const end = endOf(id);
      const early = seen((painter) => end.paint(painter, wornAlone(id, 12), 0.3));
      const ranOut = seen((painter) => end.paint(painter, wornAlone(id, 15.95), 0.3));
      expect(early.length).toBeGreaterThan(0);
      expect(ranOut.length).toBeGreaterThan(0);
      expect(early).not.toEqual(ranOut);
      // The ghost thins at its stand when it ran out; a trigger's impact broke it when early.
      const ahead = aheadOf(onBody(12));
      const atStand = (shapes: Shapes): boolean =>
        shapes.some((shape) => shape.args[0] === ahead.x && shape.args[1] === ahead.y);
      expect(atStand(ranOut)).toBe(true);
      expect(atStand(early)).toBe(false);
    },
  );

  it("paces each drag bar by its hex, capped full", () => {
    expect(DRAG_PACE).toEqual({
      frustration: 1.5,
      "arcane-conundrum": 2,
      "confusing-images": 2,
      "sum-of-all-fears": 1.33,
    });
    const wide = 28;
    for (const [status, pace] of Object.entries(DRAG_PACE)) {
      const id = `mesmer.${status}`;
      const art = bodyArt(id);
      const frame = (progress: number | null): OnBodyFrame =>
        wornAlone(id, 12, { castProgress: progress, castType: "spell" });
      expect(dragFill(art, frame(0.3)), id).toBeCloseTo(wide * Math.min(1, 0.3 * pace));
      expect(dragFill(art, frame(0.9)), id).toBeCloseTo(wide);
      expect(dragFill(art, frame(null)), id).toBeUndefined();
    }
    for (const id of ["mesmer.clumsiness", "mesmer.calculated-risk"]) {
      expect(dragFill(bodyArt(id), wornAlone(id, 12, { castProgress: 0.3 })), id).toBeUndefined();
    }
  });

  it("drags each bar only on the casts game-core slows", () => {
    const drags = (id: string, castType: OnBodyFrame["castType"]): boolean =>
      dragFill(bodyArt(id), wornAlone(id, 12, { castProgress: 0.3, castType })) !== undefined;
    // Frustration, Arcane Conundrum and Sum of All Fears slow spells only.
    for (const id of ["mesmer.frustration", "mesmer.arcane-conundrum", "mesmer.sum-of-all-fears"]) {
      expect(drags(id, "spell"), id).toBe(true);
      expect(drags(id, "hex"), id).toBe(true);
      expect(drags(id, "signet"), id).toBe(false);
      expect(drags(id, "attack"), id).toBe(false);
      expect(drags(id, null), id).toBe(false);
    }
    // Confusing Images slows all but an attack or a pet's.
    const images = "mesmer.confusing-images";
    expect(drags(images, "spell")).toBe(true);
    expect(drags(images, "signet")).toBe(true);
    expect(drags(images, "attack")).toBe(false);
    expect(drags(images, "pet-attack")).toBe(false);
  });

  it("slows Sum of All Fears' arc only while its wearer moves", () => {
    const id = "mesmer.sum-of-all-fears";
    const art = bodyArt(id);
    const still = bodyShapes(art, wornAlone(id, 12)).length;
    expect(bodyShapes(art, wornAlone(id, 12, { moving: { x: 1, y: 0 } })).length).toBeGreaterThan(
      still,
    );
  });

  it("flinches Calculated Risk's bearer only within 400 ms of its backfire", () => {
    const id = "mesmer.calculated-risk";
    const art = bodyArt(id);
    const plain = bodyShapes(art, wornAlone(id, 12));
    expect(bodyShapes(art, wornAlone(id, 12, { backfiredAt: 11.9 })).length).toBeGreaterThan(
      plain.length,
    );
    expect(bodyShapes(art, wornAlone(id, 12, { backfiredAt: 12 - BACKFIRE_SECONDS }))).toEqual(
      plain,
    );
    expect(bodyShapes(art, wornAlone(id, 12, { backfiredAt: 8 }))).toEqual(plain);
    const other = "mesmer.frustration";
    expect(bodyShapes(bodyArt(other), wornAlone(other, 12, { backfiredAt: 11.9 }))).toEqual(
      bodyShapes(bodyArt(other), wornAlone(other, 12)),
    );
  });

  it("pays Arcane Conundrum's six motes to a caster in view on an Energy-only strike", () => {
    const id = "mesmer.arcane-conundrum";
    const impact = impactOf(id);
    expect(impact.energyOnly).toBe(true);
    expect(impact.casterBounds?.({ x: 0, y: 0 })).toBeDefined();
    expect(strikeShapes(id, 0.1, [], { energy: true }).length).toBeGreaterThan(0);
    expect(strikeShapes(id, 0.1, [], { energy: false })).toEqual([]);
    expect(strikeShapes(id, 0.1, [], { energy: true, caster: undefined })).toEqual([]);
    expect(impactOf("mesmer.clumsiness").energyOnly).toBeUndefined();
    // Its end draws the motes rising off the head too.
    const end = endOf(id);
    const frosted = endOf("mesmer.confusing-images");
    const frame = wornAlone(id, 15.95);
    expect(seen((painter) => end.paint(painter, frame, 0.3)).length).toBeGreaterThan(
      seen((painter) => frosted.paint(painter, wornAlone("mesmer.confusing-images", 15.95), 0.3))
        .length,
    );
  });

  it("breaks Air of Disenchantment's brass only where its cast stripped an enchantment", () => {
    const id = "mesmer.air-of-disenchantment";
    expect(strikeColours(id, 0.1, [hit({ marked: true, removed: 1 })])).toContain(
      ENCHANTMENT_COLOUR,
    );
    expect(strikeColours(id, 0.1, [hit({ marked: true, removed: 0 })])).not.toContain(
      ENCHANTMENT_COLOUR,
    );
    expect(
      strikeColours("mesmer.clumsiness", 0.1, [hit({ marked: true, removed: 1 })]),
    ).not.toContain(ENCHANTMENT_COLOUR);
  });

  it("strikes Signet of Clumsiness at each living head, the snap and the dust where due", () => {
    const one = strikeShapes(SIGNET, 0.1, [hit({ damage: 0 })]).length;
    expect(one).toBeGreaterThan(0);
    expect(strikeShapes(SIGNET, 0.1, [hit({ damage: 0, dead: true })])).toEqual([]);
    expect(strikeShapes(SIGNET, 0.1, [hit({ damage: 1 })]).length).toBeGreaterThan(one);
    expect(
      strikeShapes(SIGNET, 0.1, [hit({ damage: 0, interrupted: true })]).length,
    ).toBeGreaterThan(one);
    expect(strikeShapes(SIGNET, 0.1, [hit({ damage: 0, knocked: true })]).length).toBeGreaterThan(
      one,
    );
  });

  it.each([...HEXES, SIGNET])("%s: holds its strike still under reduced motion", (id) => {
    const hits = [hit({ marked: true, damage: 5 })];
    const early = strikeShapes(id, 0.01, hits, { reducedMotion: true });
    expect(early.length).toBeGreaterThan(0);
    expect(early).toEqual(strikeShapes(id, 0.1, hits, { reducedMotion: true }));
  });

  it.each([...HEXES, SIGNET])(
    "%s: nothing stays past the 600 ms cap, nor past the still flash under reduced motion",
    (id) => {
      const variants = [
        [hit({ marked: true, damage: 5, removed: 1 })],
        [hit({ damage: 5, interrupted: true })],
        [hit({ damage: 0, applied: ["bleeding"] })],
      ];
      for (const hits of variants) {
        for (const age of [AIR_CAP, 0.8, 1.5]) {
          expect(strikeShapes(id, age, hits), `${id} at ${String(age)} s`).toEqual([]);
        }
        for (const age of [STILL_FLASH, 0.4, 1.5]) {
          expect(
            strikeShapes(id, age, hits, { reducedMotion: true }),
            `${id} still at ${String(age)} s`,
          ).toEqual([]);
        }
      }
    },
  );
});
