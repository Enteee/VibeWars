import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import {
  CHAIN_LINKS,
  OVER_SIZE,
  PIP_GAP,
  faceOf,
  overOwnerOf,
  trailOf,
  trailOwnerOf,
} from "./arcane-burden.js";
import { centreOf, standOf } from "./arcane-illusion.js";
import { aheadOf } from "./arcane-misstep.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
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

const BURDENS = [
  "mesmer.imagined-burden",
  "mesmer.ethereal-burden",
  "mesmer.kitahs-burden",
  "mesmer.shared-burden",
] as const;
const MASKS = [
  "mesmer.soothing-images",
  "mesmer.sympathetic-visage",
  "mesmer.ancestors-visage",
  "mesmer.illusion-of-haste",
  "mesmer.illusion-of-weakness",
  "mesmer.illusionary-weaponry",
] as const;
const DISTORTION = "mesmer.distortion";
const SIGNET = "mesmer.signet-of-illusions";
/** The slice's twelve (#5426). */
const TWELVE = [...BURDENS, ...MASKS, DISTORTION, SIGNET];
const PAYS = ["mesmer.ethereal-burden", "mesmer.kitahs-burden"];
const VISAGES = ["mesmer.sympathetic-visage", "mesmer.ancestors-visage"];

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

function wornAlone(id: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { worn: [statusOf(id)], ...at });
}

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

/** Whether any shape is a circle of `radius` round `at`. */
function circleAt(shapes: Shapes, x: number, y: number, radius: number): boolean {
  return shapes.some(
    (shape) =>
      (shape.name === "fillCircle" || shape.name === "strokeCircle") &&
      Math.abs((shape.args[0] ?? 0) - x) < 1e-9 &&
      Math.abs((shape.args[1] ?? 0) - y) < 1e-9 &&
      Math.abs((shape.args[2] ?? 0) - radius) < 1e-9,
  );
}

/** The lowest y any shape reaches. */
function highest(shapes: Shapes): number {
  return Math.min(
    ...shapes.map((shape) => {
      const [, cy = 0, round = 0] = shape.args;
      const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
      return circle ? cy - round : Math.min(...shape.args.filter((_, index) => index % 2 === 1));
    }),
  );
}

describe("Illusion Magic's burdens and masks (#5426)", () => {
  it.each(TWELVE)("%s: is a real skill with its hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(id === SIGNET ? ["cast", "onBody"] : ["cast", "impact", "onBody"]);
    expect(bodyArt(id).end, id).toBeDefined();
  });

  it("wears each look on the body of the one skill that applies it", () => {
    for (const id of TWELVE) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("trails the burden's ghost under the body at (-1.35 r, 0.15 r), on a chain of three links", () => {
    const body = { at: { x: 200, y: 300 }, tall: 14, radius: 14 };
    const centre = centreOf(body);
    expect(trailOf(body)).toEqual({ x: centre.x - 1.35 * 14, y: centre.y + 0.15 * 14 });
    expect(CHAIN_LINKS).toBe(3);
    for (const id of BURDENS) {
      const art = bodyArt(id);
      const frame = wornAlone(id, 12);
      const under = seen((painter) => art.paintUnder(painter, frame));
      const at = trailOf(frame);
      expect(circleAt(under, at.x, at.y, 14), id).toBe(true);
      const links = under.filter((shape) => shape.name === "strokeCircle" && shape.args[2] === 1.5);
      // Each link is a plum ring under a glass one.
      expect(links.length, id).toBe(2 * CHAIN_LINKS);
      const over = seen((painter) => art.paintOver(painter, frame));
      expect(circleAt(over, at.x, at.y, 14), id).toBe(false);
    }
  });

  it("stands the mask's ghost over the body, 1.15 r round its centre, a face pane at its head", () => {
    for (const id of MASKS) {
      const art = bodyArt(id);
      const frame = wornAlone(id, 12);
      expect(
        seen((painter) => art.paintUnder(painter, frame)),
        id,
      ).toEqual([]);
      const over = seen((painter) => art.paintOver(painter, frame));
      const centre = centreOf(frame);
      const top = over.find(
        (shape) =>
          shape.name === "strokePoints" &&
          Math.abs((shape.args[0] ?? 0) - centre.x) < 1e-9 &&
          Math.abs((shape.args[1] ?? 0) - (centre.y + OVER_SIZE * 14)) < 1e-9,
      );
      expect(top, id).toBeDefined();
    }
  });

  it("draws one ghost per stand with all four stands worn", () => {
    const nightmare = "mesmer.conjure-nightmare";
    const clumsiness = "mesmer.clumsiness";
    const imagined = "mesmer.imagined-burden";
    const soothing = "mesmer.soothing-images";
    const worn = [nightmare, clumsiness, imagined, soothing].map(statusOf);
    const frame = onBody(12, { worn });
    const all = [nightmare, clumsiness, imagined, soothing].flatMap((id) =>
      bodyShapes(bodyArt(id), frame),
    );
    for (const at of [standOf(frame), aheadOf(frame), trailOf(frame)]) {
      expect(
        all.filter(
          (shape) =>
            shape.name === "fillCircle" &&
            Math.abs((shape.args[0] ?? 0) - at.x) < 1e-9 &&
            Math.abs((shape.args[1] ?? 0) - at.y) < 1e-9 &&
            Math.abs((shape.args[2] ?? 0) - 14) < 1e-9,
        ),
      ).toHaveLength(1);
    }
    expect(overOwnerOf(worn)).toBe(statusOf(soothing));
  });

  it("shares the trailing ghost between two burdens and the over-ghost between two Visages", () => {
    const ethereal = statusOf("mesmer.ethereal-burden");
    const kitahs = statusOf("mesmer.kitahs-burden");
    expect(trailOwnerOf([ethereal, kitahs])).toBe(ethereal);
    const both = onBody(12, { worn: [ethereal, kitahs] });
    expect(seen((painter) => bodyArt("mesmer.kitahs-burden").paintUnder(painter, both))).toEqual(
      [],
    );
    const sympathetic = statusOf("mesmer.sympathetic-visage");
    const ancestors = statusOf("mesmer.ancestors-visage");
    expect(overOwnerOf([sympathetic, ancestors])).toBe(sympathetic);
    expect(overOwnerOf([sympathetic, statusOf(DISTORTION)])).toBe("distortion");
    // The second face fans up and left of the first.
    const body = onBody(12);
    expect(faceOf(body, 1).x).toBeLessThan(faceOf(body, 0).x);
    expect(faceOf(body, 1).y).toBeLessThan(faceOf(body, 0).y);
  });

  it.each(TWELVE)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, wornAlone(id, clock)).length, id).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, wornAlone(id, 16))).toEqual([]);
  });

  it.each(TWELVE)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, wornAlone(id, clock, { reducedMotion: true, moving: { x: 1, y: 0 } }));
    expect(still(11).length).toBeGreaterThan(0);
    expect(still(11)).toEqual(still(14.2));
    expect(still(10.1)).not.toEqual(still(11));
    expect(still(10.1)).toEqual(still(10.25));
    const end = (t: number): Shapes =>
      seen((painter) => endOf(id).paint(painter, wornAlone(id, 15.9, { reducedMotion: true }), t));
    expect(end(0.2).length).toBeGreaterThan(0);
  });

  it.each(TWELVE)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const clock of [10, 10.2, 10.5, 12.5, 15.5]) {
          const frame = wornAlone(id, clock, {
            radius,
            tall,
            moving: { x: 1, y: 0 },
            facing: { x: -1, y: 0 },
            castProgress: 0.5,
            castType: "spell",
            guardBeat: { kind: "blocked", at: clock - 0.05 },
          });
          const shapes = [
            ...bodyShapes(art, frame),
            ...[0.1, 0.5, 0.9].flatMap((t) => seen((painter) => art.end?.paint(painter, frame, t))),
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

  it.each(TWELVE)("%s: reaches no higher than r+6 over the body's top", (id) => {
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        for (const clock of [10.1, 10.5, 12, 15.9]) {
          const frame = wornAlone(id, clock, {
            radius,
            tall,
            castProgress: 0.5,
            castType: "spell",
            moving: { x: 1, y: 0 },
            guardBeat: { kind: "blocked", at: clock - 0.05 },
          });
          const shapes = [
            ...bodyShapes(bodyArt(id), frame),
            ...[0.1, 0.4, 0.8].flatMap((t) =>
              seen((painter) => endOf(id).paint(painter, frame, t)),
            ),
          ];
          expect(highest(shapes), id).toBeGreaterThanOrEqual(300 - tall - 6);
        }
      }
    }
  });

  it.each([...BURDENS, "mesmer.soothing-images"])(
    "%s: its cast forms the pane, a thread from the hand to the first only",
    (id) => {
      const cast = [hit({ marked: true, damage: 0 })];
      expect(strikeShapes(id, 0.05, cast).length).toBeGreaterThan(0);
      expect(strikeShapes(id, 10, cast)).toEqual([]);
      expect(strikeShapes(id, 0.05, [hit({ damage: 0 })])).toEqual([]);
    },
  );

  it("forms a Shared Burden pane on every foe its cast marked", () => {
    const one = [hit({ marked: true, damage: 0 })];
    const three = [
      ...one,
      ...[330, 360].map((x) => hit({ marked: true, damage: 0, at: { x, y: 300 } })),
    ];
    const id = "mesmer.shared-burden";
    expect(strikeShapes(id, 0.05, three).length).toBeGreaterThan(
      strikeShapes(id, 0.05, one).length,
    );
  });

  it.each(PAYS)(
    "%s: brings four motes home to the caster's hand on energy, only with a caster",
    (id) => {
      expect(impactOf(id).energyOnly).toBe(true);
      const home = strikeShapes(id, 0.1, [], { energy: true });
      expect(home.length).toBeGreaterThan(0);
      expect(strikeShapes(id, 0.1, [], { energy: false })).toEqual([]);
      expect(strikeShapes(id, 0.1, [], { energy: true, caster: undefined })).toEqual([]);
      expect(impactOf(id).casterBounds !== undefined).toBe(true);
    },
  );

  it("brings nothing home for Imagined or Shared Burden", () => {
    for (const id of ["mesmer.imagined-burden", "mesmer.shared-burden"]) {
      expect(impactOf(id).energyOnly, id).toBeUndefined();
      expect(strikeShapes(id, 0.1, [], { energy: true }), id).toEqual([]);
    }
  });

  it.each(PAYS)("%s: its end breaks the chain and raises motes off the ghost's head", (id) => {
    const frame = wornAlone(id, 15.9);
    const ended = seen((painter) => endOf(id).paint(painter, frame, 0.5));
    const plain = seen((painter) =>
      endOf("mesmer.imagined-burden").paint(
        painter,
        onBody(15.9, { worn: [statusOf("mesmer.imagined-burden")] }),
        0.5,
      ),
    );
    expect(ended.length).toBeGreaterThan(plain.length);
  });

  it.each(VISAGES)(
    "%s: sheds three motes off each foe per energy lost, and flares the face",
    (id) => {
      const none = strikeShapes(id, 0.1, [hit({ damage: 0 })]);
      expect(none).toEqual([]);
      const one = strikeShapes(id, 0.1, [hit({ damage: 0, energyLost: 1 })]);
      const two = strikeShapes(id, 0.1, [
        hit({ damage: 0, energyLost: 1 }),
        hit({ damage: 0, energyLost: 1, at: { x: 340, y: 300 } }),
      ]);
      const doubled = strikeShapes(id, 0.1, [hit({ damage: 0, energyLost: 2 })]);
      expect(one.length).toBeGreaterThan(0);
      // The flare plays once; each foe adds its motes.
      expect(two.length - one.length).toBe(doubled.length - one.length);
      expect(two.length).toBeLessThan(2 * one.length);
      expect(strikeShapes(id, 0.1, [hit({ damage: 0, energyLost: 1, dead: true })])).toEqual([]);
    },
  );

  it("slides Illusion of Haste's mask down the body as it ends", () => {
    const id = "mesmer.illusion-of-haste";
    // Under another mask's ghost, so its face is the highest thing it draws.
    const worn = [statusOf("mesmer.sympathetic-visage"), statusOf(id)];
    const frame = onBody(15.9, { worn });
    const at = (t: number): number =>
      highest(seen((painter) => endOf(id).paint(painter, frame, t)));
    expect(at(0.6)).toBeGreaterThan(at(0.05));
  });

  it("leads Illusion of Haste's face the way the body faces", () => {
    const id = "mesmer.illusion-of-haste";
    const right = seen((painter) => bodyArt(id).paintOver(painter, wornAlone(id, 12)));
    const left = seen((painter) =>
      bodyArt(id).paintOver(painter, wornAlone(id, 12, { facing: { x: -1, y: 0 } })),
    );
    expect(right).not.toEqual(left);
  });

  it("flares Distortion's hoop on a blocked guard beat, not on a miss", () => {
    const art = bodyArt(DISTORTION);
    const plain = bodyShapes(art, wornAlone(DISTORTION, 12));
    const blocked = bodyShapes(
      art,
      wornAlone(DISTORTION, 12, { guardBeat: { kind: "blocked", at: 11.95 } }),
    );
    const missed = bodyShapes(
      art,
      wornAlone(DISTORTION, 12, { guardBeat: { kind: "missed", at: 11.95 } }),
    );
    const stale = bodyShapes(
      art,
      wornAlone(DISTORTION, 12, { guardBeat: { kind: "blocked", at: 11.5 } }),
    );
    expect(blocked.length).toBeGreaterThan(plain.length);
    expect(missed).toEqual(plain);
    expect(stale).toEqual(plain);
  });

  it("draws Illusion of Weakness' Health motes on its paid cast and its unmarked heal only", () => {
    const id = "mesmer.illusion-of-weakness";
    const cast = [hit({ marked: true, damage: 0 })];
    expect(strikeShapes(id, 0.2, cast, { casterPaid: 202 }).length).toBeGreaterThan(
      strikeShapes(id, 0.2, cast).length,
    );
    expect(
      strikeShapes(id, 0.2, [hit({ damage: 0, healed: 1, healedFor: 202 })]).length,
    ).toBeGreaterThan(0);
    expect(strikeShapes(id, 0.2, [hit({ damage: 0 })])).toEqual([]);
    expect(strikeShapes(id, 0.2, [], {})).toEqual([]);
  });

  it("swings Illusionary Weaponry's ghost blow only on a hit with damage", () => {
    const id = "mesmer.illusionary-weaponry";
    const blow = strikeShapes(id, 0.2, [hit({ damage: 1 })]);
    // The arc round the caster's hand at (200, 260).
    const atHand = blow.filter(
      (shape) =>
        shape.name === "strokePoints" &&
        Math.hypot((shape.args[0] ?? 0) - 200, (shape.args[1] ?? 0) - 260) < 10,
    );
    expect(atHand.length).toBeGreaterThan(0);
    expect(strikeShapes(id, 0.2, [hit({ damage: 0 })])).toEqual([]);
    expect(impactOf(id).casterBounds !== undefined).toBe(true);
  });

  it("lights three pips on Signet of Illusions' seal, 3.2 u apart", () => {
    const frame = wornAlone(SIGNET, 12);
    const shapes = seen((painter) => bodyArt(SIGNET).paintOver(painter, frame));
    const chest = { x: 200, y: 300 - 14 * 0.5 };
    const pips = shapes.filter(
      (shape) =>
        shape.name === "fillCircle" && shape.args[2] === 1.1 && (shape.args[1] ?? 0) > chest.y,
    );
    const offsets = pips.map((pip) => (pip.args[0] ?? 0) - chest.x);
    expect(offsets).toHaveLength(3);
    [-PIP_GAP, 0, PIP_GAP].forEach((gap, index) => {
      expect(offsets[index]).toBeCloseTo(gap);
    });
  });

  it("gives the three elites a gold edge as they land, gone by the second", () => {
    for (const id of ["mesmer.shared-burden", "mesmer.illusionary-weaponry", SIGNET]) {
      const art = bodyArt(id);
      const over = (clock: number): number =>
        seen((painter) => art.paintOver(painter, wornAlone(id, clock))).length;
      expect(over(10.5), id).toBeGreaterThan(over(12));
    }
  });
});
