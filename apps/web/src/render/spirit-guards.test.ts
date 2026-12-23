import { getStatusDefinition, isStatusId, isUnderAnother } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, onBody, statusOf, strike, type Mark } from "./signatures/test-support.js";
import {
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  BLIND_SECONDS,
  pulledTight,
  STEAL_LIT_SECONDS,
  STEAL_SECONDS,
  stealOf,
} from "./spirit-guards.js";
import { HAND_GATHER } from "./spirit-gifts.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { ASH, ASH_DARK, ASH_PALE, IRON, SPIRIT_CORE } from "./spirit-vocab.js";
import { SHED_SECONDS, WEAPON_LAY } from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

const SEVEN = [
  ["ritualist.weapon-of-warding", "weapon-of-warding"],
  ["ritualist.spirit-light-weapon", "spirit-light-weapon"],
  ["ritualist.weapon-of-remedy", "weapon-of-remedy"],
  ["ritualist.vengeful-weapon", "vengeful-weapon"],
  ["ritualist.xinraes-weapon", "xinraes-weapon"],
  ["ritualist.resilient-weapon", "resilient-weapon"],
  ["ritualist.weapon-of-shadow", "weapon-of-shadow"],
] as const;
/** Board C's seven and Spawning board I's Weapon of Renewal (#5673). */
const RENEWAL = "ritualist.weapon-of-renewal";
const EIGHT = [...SEVEN, [RENEWAL, "weapon-of-renewal"]] as const;
const WARDING = "ritualist.weapon-of-warding";
const REMEDY = "ritualist.weapon-of-remedy";
const VENGEFUL = "ritualist.vengeful-weapon";
const RESILIENT = "ritualist.resilient-weapon";
const SHADOW = "ritualist.weapon-of-shadow";
const ONE_LINK: readonly string[] = [REMEDY, VENGEFUL, "ritualist.xinraes-weapon", RENEWAL];
const STEALS = SEVEN.filter(([id]) => ONE_LINK.includes(id));

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

/** A player body of 28 px at 200, 300, its status 10 s old, its blade held forward at chest height. */
function bearer(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, {
    statusId,
    tall: 28,
    radius: 14,
    worn: [statusId],
    tip: { x: 232, y: chestAt({ x: 200, y: 300 }, 28).y },
    ...at,
  });
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter: SignaturePainter) => art.end?.paint(painter, frame, t));
}

function struck(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The cuff's links: its iron ovals at their full weight. */
const links = (all: Mark[]): Mark[] =>
  all.filter((m) => m.name === "strokePoints" && m.colour === IRON && m.width === 1.7);

/** The guard's bars: its ash strokes. */
const bars = (all: Mark[]): Mark[] =>
  all.filter((m) => m.name === "lineBetween" && (m.colour === ASH || m.colour === ASH_DARK));

const centre = (mark: Mark): Point => ({
  x: mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length,
  y: mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length,
});

/** How low the first cuff link sits, px; NaN with none, so a test on it fails. */
const linkY = (all: Mark[]): number => {
  const [first] = links(all);
  return first === undefined ? Number.NaN : centre(first).y;
};

const lit = (all: Mark[]): boolean => all.some((mark) => mark.colour === SPIRIT_CORE);

/** Whether the cuff's edge or its tag is lit: the core in an iron stroke. */
const cuffLit = (all: Mark[]): boolean =>
  all.some((mark) => mark.name === "strokePoints" && mark.colour === SPIRIT_CORE);

/** How much a stroke runs along the unit `d`: 1 along it, 0 across it. */
function alongness(mark: Mark, d: Point): number {
  const [a, b] = mark.points;
  if (a === undefined || b === undefined) {
    return Number.NaN;
  }
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return Math.abs(((b.x - a.x) * d.x + (b.y - a.y) * d.y) / length);
}

/** The highest point any mark reaches, world y. */
const highest = (all: Mark[]): number =>
  all.reduce((top, mark) => Math.min(top, ...mark.points.map((p) => p.y)), Infinity);

function inside(box: Box, all: Mark[]): boolean {
  return all.every((mark) =>
    mark.points.every(
      (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
    ),
  );
}

/** A foe the bearer's guard stole from, and the bearer it paid, side by side. */
const offender = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 260, y: 300 }, damage: 1, ...at });
const paid = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 300, y: 300 }, damage: 0, healed: 1, ...at });

describe("Restoration, the weapon spells (#5571)", () => {
  it.each(SEVEN)("%s has the lay, a guard on the blade and a strike", (id, status) => {
    const { cast, onBody: art, impact } = signature(id);
    expect(cast).toBe(WEAPON_LAY);
    expect(art.wantsTip).toBe(true);
    expect(art.end?.seconds).toBe(SHED_SECONDS);
    expect("casterBounds" in impact).toBe(false);
    expect(statusOf(id)).toBe(status);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  describe("the worn look", () => {
    it("paints each of the eight its own bar and tag", () => {
      const looks = EIGHT.map(([id, status]) =>
        JSON.stringify(worn(signature(id).onBody, bearer(status))),
      );
      expect(new Set(looks).size).toBe(8);
    });

    it.each(EIGHT)("%s: the bar lies across the blade, never along it", (id, status) => {
      const all = bars(worn(signature(id).onBody, bearer(status)));
      const blade = { x: 1, y: 0 };
      expect(all.length).toBeGreaterThan(0);
      for (const bar of all) {
        expect(alongness(bar, blade)).toBeLessThan(0.8);
      }
      if (id !== RESILIENT) {
        const [first] = all;
        expect(first === undefined ? 1 : alongness(first, blade)).toBeLessThan(0.05);
      }
      // Board B's band, against it, runs along the blade.
      const brutal = bars(
        worn(signature("ritualist.brutal-weapon").onBody, bearer("brutal-weapon")),
      );
      for (const band of brutal) {
        expect(alongness(band, blade)).toBeGreaterThan(0.95);
      }
    });

    it.each(EIGHT)(
      "%s: the bar sits just past the hand, a blade back from the tip",
      (id, status) => {
        const frame = bearer(status);
        const [first] = bars(worn(signature(id).onBody, frame));
        const at = first === undefined ? { x: Number.NaN, y: 0 } : centre(first);
        const hand = 232 - 17;
        expect(at.x).toBeGreaterThan(hand + 3);
        expect(at.x).toBeLessThan(hand + 9);
      },
    );

    it.each(EIGHT)(
      "%s: one cuff link for the three steal backs and Renewal, two for the rest",
      (id, status) => {
        expect(links(worn(signature(id).onBody, bearer(status)))).toHaveLength(
          ONE_LINK.includes(id) ? 1 : 2,
        );
      },
    );

    it.each(EIGHT)("%s: with no blade, no bar and the cuff at the rim's front", (id, status) => {
      const frame = bearer(status, { tip: undefined, facing: { x: -1, y: 0 } });
      const all = worn(signature(id).onBody, frame);
      expect(bars(all)).toHaveLength(0);
      const rim = { x: frame.at.x - frame.radius, y: chestAt(frame.at, frame.tall).y };
      for (const link of links(all)) {
        const at = centre(link);
        expect(Math.hypot(at.x - rim.x, at.y - rim.y)).toBeLessThan(2.5);
      }
    });
  });

  describe("Warding's block", () => {
    const art = () => signature(WARDING).onBody;

    it("lights the bar and the cuff on a block, and on nothing else", () => {
      const at = (guardBeat: OnBodyFrame["guardBeat"]) =>
        worn(art(), bearer("weapon-of-warding", { guardBeat }));
      const flared = at({ kind: "blocked", at: 19.9 });
      expect(lit(flared)).toBe(true);
      // The core in the bar's flakes, at 1.1 of their size.
      expect(
        flared.some((m) => m.name === "fillCircle" && m.colour === SPIRIT_CORE && m.width > 2.4),
      ).toBe(true);
      expect(lit(at({ kind: "missed", at: 19.9 }))).toBe(false);
      expect(lit(at({ kind: "held", at: 19.9 }))).toBe(false);
      expect(lit(at(undefined))).toBe(false);
    });

    it("never flares another guard", () => {
      const frame = bearer("vengeful-weapon", { guardBeat: { kind: "blocked", at: 19.9 } });
      expect(lit(worn(signature(VENGEFUL).onBody, frame))).toBe(false);
    });

    it("is one lit frame under reduced motion", () => {
      const at = (clock: number) =>
        worn(
          art(),
          bearer("weapon-of-warding", {
            clock,
            reducedMotion: true,
            guardBeat: { kind: "blocked", at: 20 },
          }),
        );
      expect(lit(at(20.01))).toBe(true);
      expect(lit(at(20.1))).toBe(false);
    });

    it.each([
      { spentBy: null, endedBySwing: false },
      { spentBy: null, endedBySwing: true },
      { spentBy: "ranger.power-shot", endedBySwing: false },
      { spentBy: WARDING, endedBySwing: false },
    ])("sheds whole on every end: %o", (end) => {
      const frame = bearer("weapon-of-warding", end);
      expect(cuffLit(ended(art(), frame, 0.5))).toBe(false);
      expect(linkY(ended(art(), frame, 0.9))).toBeGreaterThan(linkY(ended(art(), frame, 0)) + 3);
    });
  });

  describe("the end", () => {
    it.each(SEVEN.filter(([id]) => id !== WARDING))(
      "%s: spent by its own steal, the plain fade at half alpha; run out or spent by another skill, the full shed",
      (id, status) => {
        const art = signature(id).onBody;
        const spent = bearer(status, { spentBy: id });
        expect(ended(art, spent, 0.2)).toEqual(ended(art, spent, 0.8));
        expect(Math.max(...links(ended(art, spent, 0.5)).map((m) => m.alpha))).toBeCloseTo(0.5);
        for (const out of [bearer(status), bearer(status, { spentBy: "ranger.power-shot" })]) {
          expect(cuffLit(ended(art, out, 0.5))).toBe(false);
          expect(linkY(ended(art, out, 0.9))).toBeGreaterThan(linkY(ended(art, out, 0)) + 3);
        }
      },
    );

    it("is the worn look at half alpha under reduced motion, no springing", () => {
      const art = signature(SHADOW).onBody;
      const frame = bearer("weapon-of-shadow", { reducedMotion: true });
      expect(ended(art, frame, 0.2)).toEqual(ended(art, frame, 0.8));
      expect(Math.max(...links(ended(art, frame, 0.5)).map((m) => m.alpha))).toBeCloseTo(0.5);
    });
  });

  describe("the settle", () => {
    it.each(EIGHT)("%s: plays for its first 0.4 s, lit only in the last 0.15 s", (id, status) => {
      const art = signature(id).onBody;
      const age = (seconds: number) => worn(art, bearer(status, { clock: 10 + seconds }));
      const settled = age(0.9);
      expect(age(0.1)).not.toEqual(settled);
      expect(lit(age(0.1))).toBe(id === "ritualist.spirit-light-weapon");
      expect(age(0.3).some((m) => m.name === "strokePoints" && m.colour === SPIRIT_CORE)).toBe(
        true,
      );
      expect(settled.some((m) => m.name === "strokePoints" && m.colour === SPIRIT_CORE)).toBe(
        false,
      );
    });

    it("is a still under reduced motion: the worn look, no gathering ash", () => {
      const art = signature(REMEDY).onBody;
      const frame = (clock: number) => bearer("weapon-of-remedy", { clock, reducedMotion: true });
      expect(worn(art, frame(10.05))).toEqual(worn(art, frame(10.15)));
      expect(worn(art, frame(10.05))).toEqual(worn(art, frame(25)));
    });
  });

  describe("Resilient's knot", () => {
    const art = () => signature(RESILIENT).onBody;
    const knot = (worn: readonly string[]) => bearer("resilient-weapon", { worn });

    it("pulls tight under a condition or a hex, by the sim's own rule", () => {
      const under = getStatusDefinition("resilient-weapon").whileUnder;
      for (const ids of [
        ["resilient-weapon"],
        ["resilient-weapon", "bleeding"],
        ["resilient-weapon", "dulled-weapon"],
        ["resilient-weapon", "protective-spirit"],
      ]) {
        const statuses = ids.filter(isStatusId).map((id) => ({ id }));
        const self = statuses[0];
        const rule =
          under !== undefined && self !== undefined && isUnderAnother(statuses, self, under);
        expect(pulledTight(knot(ids)), ids.join()).toBe(rule);
      }
      expect(pulledTight(knot(["resilient-weapon", "bleeding"]))).toBe(true);
      expect(pulledTight(knot(["resilient-weapon", "dulled-weapon"]))).toBe(true);
      expect(pulledTight(knot(["resilient-weapon"]))).toBe(false);
      expect(pulledTight(knot(["resilient-weapon", "protective-spirit"]))).toBe(false);
    });

    it("draws core at the crossings and full alpha only when tight", () => {
      const loose = worn(art(), knot(["resilient-weapon", "protective-spirit"]));
      const tight = worn(art(), knot(["resilient-weapon", "bleeding"]));
      expect(lit(loose)).toBe(false);
      expect(lit(tight)).toBe(true);
      expect(Math.max(...bars(loose).map((m) => m.alpha))).toBeCloseTo(0.55 * 0.75);
      expect(Math.max(...bars(tight).map((m) => m.alpha))).toBeCloseTo(0.55);
    });

    it("never animates", () => {
      const at = (clock: number) =>
        worn(art(), bearer("resilient-weapon", { clock, worn: ["resilient-weapon", "bleeding"] }));
      expect(at(20)).toEqual(at(20.3));
    });
  });

  describe("the steal back", () => {
    it.each(STEALS)("%s: plays for an offender's damage and the bearer's heal", (id) => {
      const art = signature(id).impact;
      const frame = strike(0.4, { hits: [offender(), paid()], at: { x: 260, y: 300 } });
      expect(art.life(frame)).toBe(STEAL_SECONDS);
      const all = struck(art, frame);
      // The run lies along the ground between the two feet; the mend climbs the bearer.
      expect(all.some((m) => m.name === "lineBetween" && m.colour === ASH_DARK)).toBe(true);
      expect(lit(all)).toBe(true);
    });

    it.each(STEALS)("%s: nothing with either end missing", (id) => {
      const art = signature(id).impact;
      expect(art.life(strike(0.1, { hits: [offender()] }))).toBe(0);
      expect(art.life(strike(0.1, { hits: [paid()] }))).toBe(0);
      expect(art.life(strike(0.1, { hits: [] }))).toBe(0);
    });

    it.each(EIGHT)("%s: nothing for the cast's own mark", (id, status) => {
      const art = signature(id).impact;
      const mark = hit({ marked: true, damage: 0, healed: 1, applied: [status] });
      expect(art.life(strike(0.05, { hits: [mark] }))).toBe(0);
      expect(art.life(strike(0.05, { hits: [offender(), { ...paid(), marked: true }] }))).toBe(0);
    });

    it("plays for Remedy on a removal alone, a flake off a shoulder per status, two at most", () => {
      const art = signature(REMEDY).impact;
      const at = (removedIds: readonly string[]) =>
        strike(0.3, {
          hits: [offender(), paid({ healed: 0, removed: removedIds.length, removedIds })],
        });
      expect(art.life(at(["bleeding", "poison"]))).toBe(STEAL_SECONDS);
      expect(signature(VENGEFUL).impact.life(at(["bleeding", "poison"]))).toBe(0);
      const flakes = (all: Mark[]) =>
        all.filter((m) => m.name === "fillPoints" && m.colour === ASH).length;
      const bare = flakes(struck(art, strike(0.3, { hits: [offender(), paid()] })));
      expect(flakes(struck(art, at(["bleeding"])))).toBe(bare + 1);
      expect(flakes(struck(art, at(["bleeding", "poison"])))).toBe(bare + 2);
    });

    it("lights the tag at the bearer for its first 0.3 s", () => {
      const art = signature(VENGEFUL).impact;
      const core = (age: number) =>
        struck(art, strike(age, { hits: [offender(), paid()] })).filter(
          (m) => m.colour === SPIRIT_CORE && m.name === "fillPoints",
        );
      expect(core(0.1).length).toBeGreaterThan(0);
      expect(core(STEAL_LIT_SECONDS + 0.05)).toHaveLength(0);
    });

    it.each(STEALS)("%s: never reads the frame's caster", (id) => {
      const art = signature(id).impact;
      const frame = strike(0.4, { hits: [offender(), paid()] });
      const away = { ...frame, caster: undefined, casterFeet: undefined, shoutedFrom: undefined };
      const far = { ...frame, caster: { x: -900, y: 40 }, casterFeet: { x: -900, y: 60 } };
      expect(struck(art, away)).toEqual(struck(art, frame));
      expect(struck(art, far)).toEqual(struck(art, frame));
    });

    it("is a still under reduced motion: the thread whole, the mend at full height", () => {
      const art = signature(VENGEFUL).impact;
      const at = (age: number) =>
        struck(art, strike(age, { hits: [offender(), paid()], reducedMotion: true }));
      expect(at(0.05)).toEqual(at(0.25));
      expect(at(0.35)).toEqual(at(0.55));
    });

    it("is found by both ends, never on the guard that does not steal", () => {
      expect(stealOf("vengeful", { hits: [offender(), paid()] })).toBeDefined();
      expect(stealOf("warding", { hits: [offender(), paid()] })).toBeUndefined();
    });
  });

  describe("Shadow's blind", () => {
    const art = () => signature(SHADOW).impact;
    const blind = (at: Partial<ImpactHit> = {}) =>
      hit({ at: { x: 320, y: 300 }, damage: 0, applied: ["blind"], ...at });
    const bands = (all: Mark[]) =>
      all.filter((m) => m.name === "lineBetween" && m.colour === ASH_PALE);

    it("bands the blinded foe's eyes, on either rider", () => {
      const frame = strike(0.2, { hits: [blind()] });
      expect(art().life(frame)).toBe(BLIND_SECONDS);
      const [band] = bands(struck(art(), frame));
      expect(band === undefined ? Number.NaN : centre(band).y).toBeCloseTo(300 - 28 * 0.85);
      const two = strike(0.2, { hits: [blind(), blind({ at: { x: 400, y: 280 } })] });
      expect(bands(struck(art(), two))).toHaveLength(2);
    });

    it("draws nothing for a marked hit or a foe it did not blind", () => {
      expect(art().life(strike(0.2, { hits: [blind({ marked: true })] }))).toBe(0);
      expect(art().life(strike(0.2, { hits: [hit({ applied: ["bleeding"] })] }))).toBe(0);
    });

    it("never plays for another guard", () => {
      expect(signature(WARDING).impact.life(strike(0.2, { hits: [blind()] }))).toBe(0);
    });
  });

  describe("on any body", () => {
    const BODIES = [
      { tall: 28, radius: 14 },
      { tall: 12, radius: 9 },
      { tall: TALLEST_BODY, radius: 22 },
    ];

    /** Every frame a look paints: settling, worn, flaring, each end beat; plain, spent and swung. */
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const end of [
          { spentBy: null, endedBySwing: false },
          { spentBy: null, endedBySwing: true },
          { spentBy: "x", endedBySwing: false },
        ]) {
          const at = { ...frame, reducedMotion, ...end };
          for (const age of [0, 0.1, 0.25, 0.35, 5]) {
            out.push(...worn(art, { ...at, clock: 10 + age }));
            out.push(
              ...worn(art, {
                ...at,
                clock: 10 + age,
                guardBeat: { kind: "blocked", at: 10 + age },
              }),
            );
          }
          for (const t of [0, 0.2, 0.5, 0.8, 1]) {
            out.push(...ended(art, at, t));
          }
        }
      }
      return out;
    }

    /** Every frame a strike paints: the steal back, the cleanse and the blind, moving and still. */
    function everyStrike(art: ImpactArt, tall: number): Mark[] {
      const hits = [
        offender({ tall }),
        paid({ tall, removed: 2, removedIds: ["bleeding", "poison"] }),
        hit({ at: { x: 330, y: 300 }, tall, damage: 0, applied: ["blind"] }),
      ];
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.1, 0.25, 0.35, 0.45, 0.59]) {
          out.push(...struck(art, strike(age, { hits, reducedMotion, at: { x: 300, y: 300 } })));
        }
      }
      return out;
    }

    it.each(EIGHT)(
      "%s: nothing reaches r+8 over the body, the tip straight above its head",
      (id, status) => {
        const { onBody: art, impact } = signature(id);
        for (const body of BODIES) {
          const line = 300 - body.tall - 8;
          for (const over of [2, 10, 30]) {
            for (const ids of [[status], [status, "bleeding"]]) {
              const frame = bearer(status, {
                ...body,
                worn: ids,
                tip: { x: 200, y: 300 - body.tall - over },
              });
              expect(highest(everything(art, frame))).toBeGreaterThanOrEqual(line - 1e-9);
            }
          }
          expect(highest(everyStrike(impact, body.tall))).toBeGreaterThanOrEqual(line - 1e-9);
        }
      },
    );

    it.each(EIGHT)("%s: everything stays in its bounds, wherever the blade is", (id, status) => {
      const { onBody: art, impact } = signature(id);
      for (const body of BODIES) {
        for (const tip of [
          { x: 200 + body.tall, y: 300 - body.tall * 0.5 },
          { x: 200 - body.tall, y: 300 },
          { x: 200, y: 300 - body.tall - 10 },
          undefined,
        ]) {
          const frame = bearer(status, { ...body, tip });
          const box = art.bounds(200, 300, body.tall, body.radius);
          expect(inside(box, everything(art, frame))).toBe(true);
        }
        // The strike's box round its first hit, or round each hit on its own.
        const all = everyStrike(impact, body.tall);
        const boxes = [
          impact.bounds(300, 300, 14),
          ...[260, 300, 330].map((x) => impact.hitBounds?.({ x, y: 300 })),
        ];
        const loose = all
          .flatMap((m) => m.points)
          .filter(
            (p) =>
              !boxes.some(
                (box) =>
                  box !== undefined &&
                  p.x >= box.left &&
                  p.x <= box.right &&
                  p.y >= box.top &&
                  p.y <= box.bottom,
              ),
          );
        expect(loose).toEqual([]);
      }
    });
  });
});

describe("Spawning Power board I, Weapon of Renewal (#5673)", () => {
  it("has the lay, the guard on the blade and the gather at the bearer's hand", () => {
    const { cast, onBody: art, impact } = signature(RENEWAL);
    expect(cast).toBe(WEAPON_LAY);
    expect(art.wantsTip).toBe(true);
    expect(art.end?.seconds).toBe(SHED_SECONDS);
    expect(impact).toBe(HAND_GATHER);
    expect(impact.energyOnly).toBe(true);
    expect("casterBounds" in impact).toBe(true);
    expect(statusOf(RENEWAL)).toBe("weapon-of-renewal");
    expect(onBodyOf("weapon-of-renewal")?.skillId).toBe(RENEWAL);
  });

  it("wears Vengeful's plain bar and one link, with its own tag, the return", () => {
    const renewal = worn(signature(RENEWAL).onBody, bearer("weapon-of-renewal"));
    const vengeful = worn(signature(VENGEFUL).onBody, bearer("vengeful-weapon"));
    expect(bars(renewal)).toEqual(bars(vengeful));
    expect(links(renewal)).toEqual(links(vengeful));
    expect(renewal).not.toEqual(vengeful);
  });

  it("paints the gather only on the rider's energy, with no hit", () => {
    const { impact } = signature(RENEWAL);
    const bearerHand = { casterFeet: { x: 300, y: 300 }, caster: { x: 300, y: 279 } };
    const rider = strike(0.3, { ...bearerHand, hits: [], energy: true });
    expect(impact.life(rider)).toBeGreaterThan(0);
    expect(struck(impact, rider).length).toBeGreaterThan(0);
    expect(impact.life({ ...rider, energy: false })).toBe(0);
    expect(struck(impact, { ...rider, energy: false })).toEqual([]);
    // A steal back's hits never set it off: Renewal steals nothing.
    expect(impact.life(strike(0.1, { ...bearerHand, hits: [offender(), paid()] }))).toBe(0);
  });

  it.each([null, "ranger.power-shot", "warrior.sever-artery"])(
    "sheds unlit on every end, spent by %s",
    (spentBy) => {
      const art = signature(RENEWAL).onBody;
      const frame = bearer("weapon-of-renewal", { spentBy });
      expect(cuffLit(ended(art, frame, 0.5))).toBe(false);
      expect(linkY(ended(art, frame, 0.9))).toBeGreaterThan(linkY(ended(art, frame, 0)) + 3);
    },
  );
});
