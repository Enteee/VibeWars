import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { SMUDGE, smudgeSlot } from "./holy-bond.js";
import { SMUDGE_MOST } from "./holy-cleanse.js";
import { SIGN_CAST } from "./holy-party.js";
import { HOLY_REMNANT_SIGNATURES } from "./holy-remnant.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_MOTE } from "./holy-strikes.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  hit,
  marks,
  nearCaster,
  seen,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";

const SLICE = [
  "monk.remove-hex",
  "monk.purge-conditions",
  "monk.signet-of-removal",
  "monk.purge-signet",
  "monk.empathic-removal",
  "monk.martyr",
] as const;
type Id = (typeof SLICE)[number];
const SIGNETS: readonly Id[] = ["monk.signet-of-removal", "monk.purge-signet"];

/** The Monk beside the target: hand and feet. */
const MONK = { caster: { x: 220, y: 272 }, casterFeet: { x: 220, y: 300 } };
const GONE = { caster: undefined, casterFeet: undefined };
/** A cleanse's beats, s: the stroke and the lift both under way. */
const MID = 0.2;

function impactOf(id: Id): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A strike `age` s after it landed on `hits`, a body's radius 14, the Monk beside. */
function land(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { radius: 14, ...MONK, hits, ...at });
}

function paint(id: Id, frame: ImpactFrame): (painter: SignaturePainter) => void {
  const art = impactOf(id);
  return (painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  };
}

const painted = (id: Id, frame: ImpactFrame): Mark[] =>
  marks(paint(id, frame)).filter((mark) => mark.alpha > 0.001);

/** A body that lost `conditions` and `hexes`. */
const lost = (conditions: number, hexes: number, at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ damage: 0, removed: conditions + hexes, removedHexes: hexes, ...at });

/** The middle of `mark`'s ink. */
function middle(mark: Mark): { x: number; y: number } {
  const xs = mark.points.map((point) => point.x);
  const ys = mark.points.map((point) => point.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

/** The smudges in `shapes`: two of each one's four discs are the dark grey, wider than a thread's motes. */
const darkDiscs = (shapes: readonly Mark[]): Mark[] =>
  shapes.filter((mark) => {
    const xs = mark.points.map((point) => point.x);
    return (
      mark.name === "fillCircle" &&
      mark.colour === SMUDGE &&
      Math.max(...xs) - Math.min(...xs) > 2.4
    );
  });
const smudgesIn = (id: Id, frame: ImpactFrame): number => darkDiscs(painted(id, frame)).length / 2;

/** What `id` draws at `frame` more than on the same body with no hex lost, in panes' own marks. */
function panesIn(id: Id, conditions: number, hexes: number): number {
  const count = (n: number): number => painted(id, land(MID, [lost(conditions, n)])).length;
  const one = painted("monk.remove-hex", land(MID, [lost(0, 1)])).length;
  expect(one).toBeGreaterThan(0);
  return (count(hexes) - count(0)) / one;
}

const threads = (shapes: readonly Mark[]): Mark[] =>
  shapes.filter((mark) => mark.name === "strokePoints" && mark.colour === SMUDGE);

describe("the six cleanses with no attribute (Monk A) (#6112)", () => {
  it("are the slice's table, each a real skill with a cast and an impact", () => {
    expect(Object.keys(HOLY_REMNANT_SIGNATURES).sort()).toEqual([...SLICE].sort());
    for (const id of SLICE) {
      expect(getSkill(id), id).toBeDefined();
      expect(signatureOf(id), id).toBe(HOLY_REMNANT_SIGNATURES[id]);
      expect(Object.keys(signatureOf(id) ?? {}).sort()).toEqual(["cast", "impact"]);
      expect(signatureOf(id)?.cast, id).toBe(SIGNETS.includes(id) ? SIGN_CAST : HOLY_CAST);
    }
  });

  it.each(SLICE)("%s: paints nothing on a body that lost nothing", (id) => {
    for (const age of [0.05, 0.2, 0.4, 0.55]) {
      expect(seen(paint(id, land(age, [lost(0, 0)])))).toEqual([]);
    }
  });

  it.each(SLICE)("%s: holds one still under reduced motion", (id) => {
    const still = (age: number): Mark[] =>
      painted(
        id,
        land(age, [lost(1, 1)], {
          reducedMotion: true,
          casterLost: true,
          casterApplied: ["bleeding"],
        }),
      );
    expect(still(0.05).length).toBeGreaterThan(0);
    expect(still(0.29)).toEqual(still(0.05));
  });

  it("lifts and wipes what each one takes", () => {
    const wiped = (id: Id, conditions: number, hexes: number): number =>
      smudgesIn(id, land(MID, [lost(conditions, hexes)]));
    expect(panesIn("monk.remove-hex", 0, 1)).toBe(1);
    expect(wiped("monk.remove-hex", 0, 1)).toBe(0);
    expect(wiped("monk.purge-conditions", 2, 0)).toBe(2);
    expect(wiped("monk.purge-conditions", 7, 0)).toBe(SMUDGE_MOST);
    expect(wiped("monk.signet-of-removal", 1, 1)).toBe(1);
    expect(panesIn("monk.signet-of-removal", 1, 1)).toBe(1);
    expect(wiped("monk.purge-signet", 5, 2)).toBe(SMUDGE_MOST);
    expect(panesIn("monk.purge-signet", 5, 2)).toBe(2);
    expect(wiped("monk.purge-signet", 0, 1)).toBe(0);
    expect(wiped("monk.empathic-removal", 1, 1)).toBe(1);
    expect(panesIn("monk.empathic-removal", 1, 1)).toBe(1);
  });

  // Every cleanse a Monk can cast on themselves, Protection's and Blessed Light too.
  it.each([
    "monk.remove-hex",
    "monk.purge-conditions",
    "monk.signet-of-removal",
    "monk.purge-signet",
    "monk.mend-ailment",
    "monk.dismiss-condition",
    "monk.mending-touch",
    "monk.divert-hexes",
    "monk.blessed-light",
  ])("%s: shows on the Monk who cast it on themselves (Monk A)", (id) => {
    const sent = strikeSent(id, [
      { kind: "skill-used", casterId: "me", skillId: id, targetId: "me" },
      { kind: "status-removed", targetId: "me", statusId: "bleeding" },
      { kind: "status-removed", targetId: "me", statusId: "backfire" },
    ]);
    expect(sent?.hits.map((body) => [body.id, body.removed, body.removedHexes])).toEqual([
      ["me", 2, 1],
    ]);
    const art = signatureOf(id)?.impact;
    const shown = marks((painter) => {
      art?.paintAir(painter, land(MID, [lost(1, 1, { at: MONK.casterFeet })]));
    });
    expect(shown.length).toBeGreaterThan(0);
  });

  describe("Purge Signet's mote (Monk A)", () => {
    /** The motes and hearts within 8 px of the Monk's hand. */
    const atHand = (age: number, casterLost: boolean): Mark[] =>
      painted("monk.purge-signet", land(age, [lost(1, 1)], { casterLost })).filter((mark) => {
        const at = middle(mark);
        return Math.hypot(at.x - MONK.caster.x, at.y - MONK.caster.y) < 8;
      });

    it("leaves the hand when the Monk paid, no more than 3 px up, and never otherwise", () => {
      for (const age of [0, 0.15, 0.29]) {
        const colours = atHand(age, true).map((mark) => mark.colour);
        expect(colours).toContain(HOLY_MOTE);
        expect(colours).toContain(HOLY_CORE);
        for (const mark of atHand(age, true)) {
          const over = MONK.caster.y - middle(mark).y;
          expect(over).toBeGreaterThanOrEqual(-0.001);
          expect(over).toBeLessThanOrEqual(3);
        }
        expect(atHand(age, false)).toEqual([]);
      }
      expect(atHand(0.3, true)).toEqual([]);
    });

    it("draws inside the hand's own box", () => {
      const { near, outside } = nearCaster(
        impactOf("monk.purge-signet"),
        land(0.1, [lost(1, 0)], { casterLost: true }),
        10,
      );
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  describe("Empathic Removal (Monk A)", () => {
    const ally = lost(1, 1, { targeted: true, healed: 1, healedFor: 50 });
    const monk = lost(1, 1, { at: MONK.casterFeet });

    it("makes the Monk at full Health a hit, both statuses on one body", () => {
      const sent = strikeSent("monk.empathic-removal", [
        { kind: "skill-used", casterId: "me", skillId: "monk.empathic-removal", targetId: "them" },
        { kind: "status-removed", targetId: "them", statusId: "bleeding" },
        { kind: "status-removed", targetId: "me", statusId: "bleeding" },
        { kind: "status-removed", targetId: "me", statusId: "poison" },
      ]);
      expect(sent?.hits.map(({ id, removed }) => [id, removed])).toEqual([
        ["them", 1],
        ["me", 2],
      ]);
    });

    it("wipes and lifts on both alike, and pours only where it healed", () => {
      expect(smudgesIn("monk.empathic-removal", land(MID, [ally, monk]))).toBe(2);
      const alone = (body: ImpactHit, age: number): number =>
        painted("monk.empathic-removal", land(age, [body])).length;
      expect(alone(monk, MID)).toBe(alone({ ...ally, healed: 0 }, MID));
      expect(alone(ally, 0.6)).toBeGreaterThan(0);
      expect(alone(monk, 0.6)).toBe(0);
    });
  });

  describe("Martyr (Monk A)", () => {
    const near = lost(1, 0, { at: { x: 300, y: 300 } });
    const far = lost(3, 0, { at: { x: 420, y: 340 } });
    const burning = lost(0, 0, { at: MONK.casterFeet, burned: true });
    const given = { casterApplied: ["bleeding", "poison", "burning", "dazed"] };

    it("makes each giver a hit", () => {
      const sent = strikeSent("monk.martyr", [
        { kind: "skill-used", casterId: "me", skillId: "monk.martyr", targetId: "me" },
        { kind: "status-removed", targetId: "a", statusId: "bleeding" },
        { kind: "status-removed", targetId: "b", statusId: "poison" },
      ]);
      expect(sent?.hits.map(({ id }) => id)).toEqual(["a", "b"]);
    });

    it("runs one thread from each giver to the Monk, and none from the Monk", () => {
      const drawn = threads(painted("monk.martyr", land(0.1, [near, far, burning], given)));
      expect(drawn).toHaveLength(2);
      const to = smudgeSlot(MONK.casterFeet, 14, near.tall, 0);
      for (const [index, giver] of [near, far].entries()) {
        const from = smudgeSlot(giver.at, 14, giver.tall, 0);
        const points = drawn[index]?.points ?? [];
        expect(points[0]?.x).toBeCloseTo(from.x);
        expect(points[0]?.y).toBeCloseTo(from.y);
        expect(points.at(-1)?.x).toBeCloseTo(to.x);
        expect(points.at(-1)?.y).toBeCloseTo(to.y);
      }
      expect(painted("monk.martyr", land(0.1, [burning], given))).toEqual([]);
    });

    it("lands as many smudges on the Monk as stuck, three at most, after the draw", () => {
      const landed = (casterApplied: string[], age = 0.46): number =>
        smudgesIn("monk.martyr", land(age, [near, far], { casterApplied }));
      expect(landed(["bleeding"])).toBe(1);
      expect(landed(given.casterApplied)).toBe(SMUDGE_MOST);
      expect(landed([])).toBe(0);
      // Before it lands, only what travels.
      expect(landed(given.casterApplied, 0.1)).toBe(2);
      const life = impactOf("monk.martyr").life(land(0, [near]));
      expect(landed(given.casterApplied, life)).toBe(0);
    });

    it("lifts in place with the Monk out of view", () => {
      const shapes = painted("monk.martyr", land(0.1, [near, far], { ...given, ...GONE }));
      expect(threads(shapes)).toEqual([]);
      expect(darkDiscs(shapes)).toHaveLength(2 * (1 + 3));
      for (const mark of darkDiscs(shapes)) {
        expect(middle(mark).x).toBeGreaterThan(270);
      }
    });

    it("has no thread under reduced motion: the smudges are on the Monk at once", () => {
      const shapes = painted(
        "monk.martyr",
        land(0, [near, far], { ...given, reducedMotion: true }),
      );
      expect(threads(shapes)).toEqual([]);
      const onMonk = darkDiscs(shapes).filter((mark) => middle(mark).x < 250);
      expect(onMonk).toHaveLength(2 * SMUDGE_MOST);
      expect(
        painted("monk.martyr", land(0.3, [near, far], { ...given, reducedMotion: true })),
      ).toEqual([]);
    });

    it("boxes every giver and the Monk's end of the threads", () => {
      const art = impactOf("monk.martyr");
      const box = art.hitBounds?.(far.at);
      for (const mark of darkDiscs(painted("monk.martyr", land(0.1, [far], GONE)))) {
        for (const point of mark.points) {
          expect(point.x).toBeGreaterThan(box?.left ?? Infinity);
          expect(point.y).toBeGreaterThan(box?.top ?? Infinity);
          expect(point.x).toBeLessThan(box?.right ?? -Infinity);
          expect(point.y).toBeLessThan(box?.bottom ?? -Infinity);
        }
      }
      const { near: count, outside } = nearCaster(art, land(0.46, [near], given), 40);
      expect(count).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });
});
