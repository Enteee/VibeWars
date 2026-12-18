import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { beltOf } from "./dark-casting.js";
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

/** The slice's eleven, and the hooks the card gives each (#5376). */
const HOOKS = {
  "necromancer.malaise": ["cast", "onBody"],
  "necromancer.wither": ["cast", "onBody", "impact"],
  "necromancer.depravity": ["cast", "onBody"],
  "necromancer.cacophony": ["cast", "onBody", "impact"],
  "necromancer.vocal-minority": ["cast", "onBody"],
  "necromancer.ulcerous-lungs": ["cast", "onBody", "impact"],
  "necromancer.soul-bind": ["cast", "onBody", "impact"],
  "necromancer.soul-barbs": ["cast", "onBody", "impact"],
  "necromancer.spinal-shivers": ["cast", "onBody"],
  "necromancer.shivers-of-dread": ["cast", "onBody"],
  "necromancer.atrophy": ["cast", "onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
/** The curses that answer a damaging trigger with the snap. */
const SNAPS = [
  "necromancer.wither",
  "necromancer.cacophony",
  "necromancer.soul-bind",
  "necromancer.soul-barbs",
];
/** The curses whose mark is the vial at the belt. */
const VIALS = ["necromancer.malaise", "necromancer.wither", "necromancer.depravity"];
const LUNGS = "necromancer.ulcerous-lungs";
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
function markOf(id: string, at: Parameters<typeof onBody>[1], clock = 12): Shapes {
  const leech = seen((painter) =>
    bodyArt("necromancer.blood-bond").paintOver(painter, onBody(clock, at)),
  );
  const over = seen((painter) => bodyArt(id).paintOver(painter, onBody(clock, at)));
  return over.slice(leech.length);
}

/** The x and y of `shapes`' points, and their circles' edges. */
function extent(shapes: Shapes): { xs: number[]; ys: number[] } {
  const xs: number[] = [];
  const ys: number[] = [];
  for (const shape of shapes) {
    const [cx = 0, cy = 0, round = 0] = shape.args;
    if (shape.name === "fillCircle" || shape.name === "strokeCircle") {
      xs.push(cx - round, cx + round);
      ys.push(cy - round, cy + round);
    } else {
      xs.push(...shape.args.filter((_, index) => index % 2 === 0));
      ys.push(...shape.args.filter((_, index) => index % 2 === 1));
    }
  }
  return { xs, ys };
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

describe("Curses, the casting curses (#5376)", () => {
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

  it.each(SLICE)("%s: wears the leech every Dark hex wears, under its mark", (id) => {
    const leech = seen((painter) =>
      bodyArt("necromancer.blood-bond").paintOver(painter, onBody(12, { facing: LEFT })),
    );
    const over = seen((painter) => bodyArt(id).paintOver(painter, onBody(12, { facing: LEFT })));
    expect(over.slice(0, leech.length)).toEqual(leech);
    expect(over.length).toBeGreaterThan(leech.length);
  });

  it.each(VIALS)("%s: hangs the vial at the belt on the shield side, mirrored by facing", (id) => {
    expect(beltOf(onBody(12, { facing: RIGHT })).x).toBeLessThan(200);
    expect(beltOf(onBody(12, { facing: LEFT })).x).toBeGreaterThan(200);
    const vialOnly = id !== "necromancer.wither";
    if (vialOnly) {
      expect(meanX(markOf(id, { facing: RIGHT }))).toBeLessThan(200);
      expect(meanX(markOf(id, { facing: LEFT }))).toBeGreaterThan(200);
    }
  });

  it("keeps the belt on one side when the body faces straight up", () => {
    const up = { x: 0, y: -1 };
    expect(beltOf(onBody(12, { facing: up })).x).toBe(beltOf(onBody(12, { facing: RIGHT })).x);
  });

  it("puts the voice under the mind and the soul under the voice, none at one height", () => {
    const top = (id: string): number => Math.min(...extent(markOf(id, {}, 12)).ys);
    const brow = top("necromancer.atrophy");
    expect(brow).toBeLessThan(top("necromancer.cacophony"));
    expect(top("necromancer.cacophony")).toBeLessThan(top("necromancer.soul-bind"));
    expect(top("necromancer.vocal-minority")).toBeLessThan(top("necromancer.malaise"));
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

  it("drips Malaise's vial on the match clock, every 1.2 s", () => {
    const at = (clock: number): Shapes => markOf("necromancer.malaise", {}, clock);
    expect(at(12)).not.toEqual(at(12.3));
    expect(at(12.1)).not.toEqual(at(12.7));
  });

  it("breathes the lungs over 3 s, still under reduced motion", () => {
    const at = (clock: number): Shapes => markOf(LUNGS, {}, clock);
    expect(at(12)).not.toEqual(at(12.75));
    expect(at(12)).toEqual(at(15));
  });

  it("squeezes Atrophy's band over its first 400 ms, then holds it", () => {
    const at = (clock: number): Shapes => markOf("necromancer.atrophy", {}, clock);
    expect(at(10.45)).toEqual(at(12));
    expect(at(10.2)).not.toEqual(at(12));
    // Reduced motion: the band unsqueezed, its dents still there.
    const still = markOf("necromancer.atrophy", { reducedMotion: true });
    expect(still).not.toEqual(at(12));
    expect(still.length).toBe(at(12).length);
  });

  it("hoods the brow only on Shivers of Dread", () => {
    const spinal = markOf("necromancer.spinal-shivers", {});
    const dread = markOf("necromancer.shivers-of-dread", {});
    expect(dread.slice(0, spinal.length)).toEqual(spinal);
    expect(Math.min(...extent(dread).ys)).toBeLessThan(Math.min(...extent(spinal).ys));
  });

  it.each(SLICE)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const facing of [LEFT, RIGHT]) {
          for (const clock of [10, 10.2, 12.5, 15.5]) {
            const frame = onBody(clock, { radius, tall, facing });
            const { xs, ys } = extent([
              ...bodyShapes(art, frame),
              ...seen((painter) => art.end?.paint(painter, frame, 0.5)),
            ]);
            const what = `${id} r ${String(radius)} tall ${String(tall)}`;
            expect(Math.min(...xs), what).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs), what).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys), what).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys), what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(SLICE)("%s: keeps inside r+6, clear of the health bar", (id) => {
    for (const tall of [14, 42]) {
      for (const facing of [LEFT, RIGHT]) {
        const { xs, ys } = extent(
          bodyShapes(bodyArt(id), onBody(12, { radius: 14, tall, facing })),
        );
        const what = `${id} tall ${String(tall)}`;
        expect(Math.min(...ys), what).toBeGreaterThanOrEqual(300 - tall - 6);
        expect(Math.min(...xs), what).toBeGreaterThanOrEqual(200 - 14 - 6);
        expect(Math.max(...xs), what).toBeLessThanOrEqual(200 + 14 + 6);
      }
    }
  });

  it("stops Soul Barbs' spines at r+4, on the slot's flank", () => {
    for (const tall of [14, 42]) {
      for (const facing of [LEFT, RIGHT]) {
        const spines = markOf("necromancer.soul-barbs", { radius: 14, tall, facing });
        expect(Math.max(...extent(spines).xs)).toBeLessThanOrEqual(200 + 14 + 4);
        expect(meanX(spines)).toBeGreaterThan(200);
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

  it("puts Shivers of Dread's beads out from the waist up, the hood last", () => {
    const end = bodyArt("necromancer.shivers-of-dread").end;
    const leech = bodyArt("necromancer.blood-bond").end;
    // What the end paints past the sinking leech and pool every Dark hex shares.
    const at = (t: number): Shapes =>
      seen((painter) => end?.paint(painter, onBody(12.3), t)).slice(
        seen((painter) => leech?.paint(painter, onBody(12.3), t)).length,
      );
    // A pale bead's lit point is 0.3 of its size: the rime's and the hood's sizes.
    const cores = [1.15, 0.85, 0.9].map((size) => size * 0.3);
    const beads = (t: number): number[] =>
      at(t)
        .filter((shape) => shape.name === "fillCircle")
        .filter((shape) => cores.some((core) => Math.abs((shape.args[2] ?? 0) - core) < 1e-9))
        .map((shape) => shape.args[1] ?? 0);
    // Early, every bead is there; then the lowest goes first; late, only the hood.
    const whole = beads(0.05);
    expect(whole).toHaveLength(8);
    expect(Math.max(...beads(0.25))).toBeLessThan(Math.max(...whole));
    expect(beads(0.9)).toEqual(whole.slice(5));
  });

  describe("the answers", () => {
    it.each([...SNAPS, LUNGS])("%s: paints nothing for its cast's marked hit", (id) => {
      const cast = [0, 0.1, 0.2].map((age) =>
        strike(age, { hits: [hit({ damage: 0, marked: true })] }),
      );
      expect(impactShapes(id, cast)).toEqual([]);
    });

    it.each(SNAPS)("%s: snaps on a hit with damage for 300 ms, never from the caster", (id) => {
      const at = (age: number, caster: { x: number; y: number } | undefined) =>
        impactShapes(id, [strike(age, { caster, casterFeet: caster })]);
      expect(at(0.1, { x: 200, y: 260 }).length).toBeGreaterThan(0);
      expect(at(0.1, { x: 200, y: 260 })).toEqual(at(0.1, undefined));
      expect(at(0.1, { x: 200, y: 260 })).toEqual(at(0.1, { x: 600, y: 100 }));
      expect(impactShapes(id, [strike(0.35)])).toEqual([]);
      expect(impactShapes(id, [strike(0.1, { hits: [hit({ damage: 0 })] })])).toEqual([]);
    });

    it.each([...SNAPS, LUNGS])("%s: holds its mid frame under reduced motion", (id) => {
      const struck = id === LUNGS ? [hit({ damage: 0 })] : [hit()];
      const still = (age: number) =>
        impactShapes(id, [strike(age, { reducedMotion: true, hits: struck })]);
      expect(still(0.02).length).toBeGreaterThan(0);
      expect(still(0.02)).toEqual(still(0.12));
    });

    it("bursts Wither's vial from the belt, mirrored by facing", () => {
      const left = impactShapes("necromancer.wither", [
        strike(0.1, { hits: [hit({ facing: LEFT })] }),
      ]);
      const right = impactShapes("necromancer.wither", [
        strike(0.1, { hits: [hit({ facing: RIGHT })] }),
      ]);
      expect(meanX(left)).toBeGreaterThan(meanX(right));
    });

    it("takes Soul Bind's knot at the hit, the healer, and nowhere else", () => {
      const healer = { x: 420, y: 300 };
      const shapes = impactShapes("necromancer.soul-bind", [
        strike(0.15, { hits: [hit({ at: healer })] }),
      ]);
      const { xs } = extent(shapes);
      expect(Math.min(...xs)).toBeGreaterThan(healer.x - 30);
      expect(Math.max(...xs)).toBeLessThan(healer.x + 30);
    });

    it("coughs Ulcerous Lungs on an unmarked hit with no damage, the Bleeding it applies", () => {
      const bled = impactShapes(LUNGS, [strike(0.15, { hits: [hit({ damage: 0 })] })]);
      expect(bled.length).toBeGreaterThan(0);
      expect(impactShapes(LUNGS, [strike(0.15)])).toEqual([]);
      expect(impactShapes(LUNGS, [strike(0.35, { hits: [hit({ damage: 0 })] })])).toEqual([]);
    });
  });
});
