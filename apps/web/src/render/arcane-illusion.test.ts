import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { FEED_MOTES, frontImageOf, standOf } from "./arcane-illusion.js";
import { ARCANE_MOTE } from "./arcane-vocab.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import {
  onBodyOf,
  ownStatusesOf,
  signatureOf,
  type ImpactArt,
  type OnBodyArt,
  type OnBodyFrame,
} from "./skill-signatures.js";
import {
  bodyArt,
  bodyShapes,
  fillRecorder,
  hit,
  onBody,
  seen,
  statusOf,
  strike,
  type Shapes,
} from "./signatures/test-support.js";

/** The slice's nine images and the hooks the card gives each (#5421). */
const IMAGES = [
  "mesmer.conjure-phantasm",
  "mesmer.conjure-nightmare",
  "mesmer.phantom-pain",
  "mesmer.shrinking-armor",
  "mesmer.crippling-anguish",
  "mesmer.migraine",
  "mesmer.images-of-remorse",
  "mesmer.illusion-of-pain",
  "mesmer.recurring-insecurity",
] as const;
/** The card's motes on each feed, in the order of `IMAGES`. */
const MOTES = [5, 8, 3, 3, 5, 7, 3, 9, 5];
/** The images whose end is the ghost stepping back into the body, a trigger's impact. */
const STEP_INS = ["mesmer.phantom-pain", "mesmer.shrinking-armor", "mesmer.illusion-of-pain"];
const ACCUMULATED = "mesmer.accumulated-pain";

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

/** A frame of `id` worn alone, so it is the front Illusion pane. */
function wornAlone(id: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { worn: [statusOf(id)], ...at });
}

/** How many Energy motes `art` paints over `frame`. */
function motesOf(art: OnBodyArt, frame: OnBodyFrame): number {
  const painter = fillRecorder();
  art.paintOver(painter, frame);
  return painter.fills.filter((fill) => fill.colour === ARCANE_MOTE && fill.alpha > 0.001).length;
}

/** Everything `id`'s strike paints at `age` over `frame`'s hits. */
function strikeShapes(id: string, age: number, hits = [hit()], reducedMotion = false): Shapes {
  const impact = impactOf(id);
  const frame = strike(age, { hits, reducedMotion });
  return seen((painter) => {
    impact.paintGround(painter, frame);
    impact.paintAir(painter, frame);
  });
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

describe("Illusion Magic's images (#5421)", () => {
  it.each(IMAGES)("%s: is a real skill with a cast, a strike and a look worn", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(["cast", "impact", "onBody"]);
  });

  it("gives Accumulated Pain, a spell, a cast and a strike and no look", () => {
    expect(getSkill(ACCUMULATED)).toBeDefined();
    const signature = signatureOf(ACCUMULATED);
    expect(signature?.cast).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.onBody).toBeUndefined();
  });

  it("wears each image on the body of the one skill that applies it", () => {
    for (const id of IMAGES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("counts the card's motes on each feed", () => {
    expect(IMAGES.map((id) => FEED_MOTES[statusOf(id) as keyof typeof FEED_MOTES])).toEqual(MOTES);
    IMAGES.forEach((id, index) => {
      const art = bodyArt(id);
      const front = motesOf(art, wornAlone(id, 12));
      const behind = motesOf(art, onBody(12, { worn: [] }));
      expect(front - behind, id).toBe(MOTES[index]);
    });
  });

  it("puts Recurring Insecurity, the one whole pane, in front of every frosted image", () => {
    const insecurity = statusOf("mesmer.recurring-insecurity");
    const phantasm = statusOf("mesmer.conjure-phantasm");
    const nightmare = statusOf("mesmer.conjure-nightmare");
    expect(frontImageOf([phantasm, insecurity, nightmare])).toBe(insecurity);
    expect(frontImageOf([nightmare, phantasm])).toBe(nightmare);
    expect(frontImageOf(["mesmer.backfire"])).toBeUndefined();
    expect(frontImageOf([])).toBeUndefined();
  });

  it.each(IMAGES)("%s: only the front image draws the ghost and the feed", (id) => {
    const art = bodyArt(id);
    const under = (frame: OnBodyFrame): Shapes => seen((painter) => art.paintUnder(painter, frame));
    expect(under(wornAlone(id, 12)).length).toBeGreaterThan(0);
    const ahead =
      id === "mesmer.recurring-insecurity" ? [] : [statusOf("mesmer.recurring-insecurity")];
    expect(under(onBody(12, { worn: [...ahead, statusOf(id)] })).length).toBe(
      ahead.length === 0 ? under(wornAlone(id, 12)).length : 0,
    );
  });

  it("stands the ghost up and behind the body", () => {
    const body = { at: { x: 200, y: 300 }, tall: 14, radius: 14 };
    const stand = standOf(body);
    expect(stand.x).toBeLessThan(200);
    expect(stand.y).toBeLessThan(300 - 14 + 14);
  });

  it.each(IMAGES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(
        bodyShapes(art, wornAlone(id, clock)).length,
        `${id} at ${String(clock)}`,
      ).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, wornAlone(id, 16))).toEqual([]);
    expect(bodyShapes(art, wornAlone(id, 20))).toEqual([]);
  });

  it.each(IMAGES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, wornAlone(id, clock, { reducedMotion: true }));
    expect(still(11).length).toBeGreaterThan(0);
    expect(still(11)).toEqual(still(14.2));
  });

  it.each(IMAGES)("%s: paints inside its bounds, on a body of any size", (id) => {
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
            renewedAt: 12.3,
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

  it.each(IMAGES)("%s: reaches no higher than r+6 over the body's top, but for the ghost", (id) => {
    for (const tall of [14, 42]) {
      for (const clock of [10.1, 10.5, 12, 15.9]) {
        const frame = wornAlone(id, clock, { radius: 14, tall });
        // The ghost is the one look whose far edge crosses the band, by design: it is
        // `paintUnder`, and an end draws it only for the front image.
        const behind = { ...frame, worn: [] };
        const shapes = [
          ...seen((painter) => bodyArt(id).paintOver(painter, frame)),
          ...[0.1, 0.4, 0.8].flatMap((t) => seen((painter) => endOf(id).paint(painter, behind, t))),
        ];
        expect(topOf(shapes), id).toBeGreaterThanOrEqual(300 - tall - 6);
      }
    }
  });

  it.each(STEP_INS)("%s: its end draws nothing; the trigger's strike steps the ghost in", (id) => {
    const frame = wornAlone(id, 16);
    for (const t of [0.1, 0.5, 0.9]) {
      expect(seen((painter) => endOf(id).paint(painter, frame, t))).toEqual([]);
    }
    const unmarked = hit({ damage: 0, marked: false });
    expect(strikeShapes(id, 0.1, [unmarked]).length).toBeGreaterThan(0);
    expect(strikeShapes(id, 0.1, [{ ...unmarked, dead: true }])).toEqual([]);
    // The cast is marked: it forms the pane as any frosted image's does, with no step-in.
    const cast = [hit({ damage: 0, marked: true })];
    expect(strikeShapes(id, 0.1, cast)).toEqual(strikeShapes("mesmer.conjure-phantasm", 0.1, cast));
  });

  it.each(IMAGES.filter((id) => !STEP_INS.includes(id)))(
    "%s: ends in a short beat of dust; none of its triggers step a ghost in",
    (id) => {
      const end = endOf(id);
      expect(end.seconds).toBeGreaterThan(0);
      expect(end.seconds).toBeLessThanOrEqual(0.6);
      expect(seen((painter) => end.paint(painter, wornAlone(id, 16), 0.3)).length).toBeGreaterThan(
        0,
      );
      expect(strikeShapes(id, 0.1, [hit({ damage: 0, marked: false })])).toEqual([]);
    },
  );

  it.each(IMAGES)("%s: its cast forms the pane, a thread from the hand", (id) => {
    expect(strikeShapes(id, 0.05, [hit({ marked: true, damage: 0 })]).length).toBeGreaterThan(0);
    expect(strikeShapes(id, 10, [hit({ marked: true, damage: 0 })])).toEqual([]);
  });

  it("sparks Images of Remorse's cast only when it hurts", () => {
    const id = "mesmer.images-of-remorse";
    const hurt = strikeShapes(id, 0.1, [hit({ marked: true, damage: 12 })]);
    const unhurt = strikeShapes(id, 0.1, [hit({ marked: true, damage: 0 })]);
    expect(hurt.length).toBeGreaterThan(unhurt.length);
  });

  it("pulses Illusion of Pain on each hurt, not on others", () => {
    const pain = "mesmer.illusion-of-pain";
    expect(strikeShapes(pain, 0.1, [hit({ damage: 10 })]).length).toBeGreaterThan(0);
    expect(strikeShapes("mesmer.conjure-phantasm", 0.1, [hit({ damage: 10 })])).toEqual([]);
  });

  it("drags Migraine's bar only while its wearer casts", () => {
    const id = "mesmer.migraine";
    const art = bodyArt(id);
    const idle = bodyShapes(art, wornAlone(id, 12)).length;
    const casting = (castProgress: number, castType: OnBodyFrame["castType"] = "spell"): Shapes =>
      bodyShapes(art, wornAlone(id, 12, { castProgress, castType }));
    expect(casting(0.4).length).toBeGreaterThan(idle);
    // As game-core slows it: every cast but an attack's or a pet's.
    expect(casting(0.4, "signet").length).toBeGreaterThan(idle);
    expect(casting(0.4, "attack").length).toBe(idle);
    expect(casting(0.4, "pet-attack").length).toBe(idle);
    // The bar fills at twice the cast, full from its half.
    const at = (castProgress: number): Shapes => casting(castProgress);
    expect(at(0.5)).toEqual(at(0.9));
    expect(at(0.2)).not.toEqual(at(0.5));
    const other = bodyArt("mesmer.conjure-phantasm");
    const phantasm = wornAlone("mesmer.conjure-phantasm", 12);
    expect(bodyShapes(other, { ...phantasm, castProgress: 0.4 })).toEqual(
      bodyShapes(other, phantasm),
    );
  });

  it("slows Crippling Anguish's arc only while its wearer moves", () => {
    const id = "mesmer.crippling-anguish";
    const art = bodyArt(id);
    const still = bodyShapes(art, wornAlone(id, 12)).length;
    expect(bodyShapes(art, wornAlone(id, 12, { moving: { x: 1, y: 0 } })).length).toBeGreaterThan(
      still,
    );
  });

  it("shatters and re-forms Recurring Insecurity on a reapply, and no other image", () => {
    const id = "mesmer.recurring-insecurity";
    const art = bodyArt(id);
    const plain = bodyShapes(art, wornAlone(id, 13));
    expect(bodyShapes(art, wornAlone(id, 13, { renewedAt: 12.9 }))).not.toEqual(plain);
    // Its beat over, it looks as if it was never renewed.
    expect(bodyShapes(art, wornAlone(id, 13, { renewedAt: 11 }))).toEqual(plain);
    const other = "mesmer.conjure-nightmare";
    expect(bodyShapes(bodyArt(other), wornAlone(other, 13, { renewedAt: 12.9 }))).toEqual(
      bodyShapes(bodyArt(other), wornAlone(other, 13)),
    );
  });

  it("shatters Accumulated Pain round the head, the spark only on damage", () => {
    const hurt = strikeShapes(ACCUMULATED, 0.2, [hit({ damage: 20 })]);
    const unhurt = strikeShapes(ACCUMULATED, 0.2, [hit({ damage: 0 })]);
    expect(unhurt.length).toBeGreaterThan(0);
    expect(hurt.length).toBeGreaterThan(unhurt.length);
    expect(strikeShapes(ACCUMULATED, 10)).toEqual([]);
  });

  it.each([...IMAGES, ACCUMULATED])("%s: holds its strike still under reduced motion", (id) => {
    const hits = [hit({ marked: true, damage: 5 })];
    const early = strikeShapes(id, 0.01, hits, true);
    expect(early.length).toBeGreaterThan(0);
    expect(early).toEqual(strikeShapes(id, 0.1, hits, true));
  });

  it.each([...IMAGES, ACCUMULATED])(
    "%s: nothing stays past the 600 ms cap, nor past the still flash under reduced motion",
    (id) => {
      const variants = [
        [hit({ marked: true, damage: 5, healed: 1, healedFor: 40 })],
        [hit({ damage: 5 })],
        [hit({ damage: 0, healed: 1, healedFor: 40 })],
      ];
      for (const hits of variants) {
        for (const age of [AIR_CAP, 0.8, 1.5]) {
          expect(strikeShapes(id, age, hits), `${id} at ${String(age)} s`).toEqual([]);
        }
        for (const age of [STILL_FLASH, 0.4, 1.5]) {
          expect(strikeShapes(id, age, hits, true), `${id} still at ${String(age)} s`).toEqual([]);
        }
      }
    },
  );
});
