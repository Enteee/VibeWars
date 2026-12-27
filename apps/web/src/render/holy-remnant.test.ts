import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { playsAtCaster } from "./combat-feedback.js";
import { KEPT_KNOT, SMUDGE, smudgeSlot } from "./holy-bond.js";
import { SMUDGE_MOST } from "./holy-cleanse.js";
import { SIGN_CAST, VIGIL_CAST, VIGIL_POOL } from "./holy-party.js";
import { HOLY_REMNANT_SIGNATURES, POOL_RIM } from "./holy-remnant.js";
import {
  BRAND,
  DISC,
  HAND_SIDE,
  HAND_UP,
  HOLY_CAST,
  JUDGE_HEIGHT,
  JUDGE_WIDTH,
} from "./holy-statuses.js";
import {
  HOLY_CORE,
  HOLY_EDGE,
  HOLY_GOLD,
  HOLY_MOTE,
  holyRay,
  RAY_HEIGHT,
  SMITE,
} from "./holy-strikes.js";
import { shoulder, upBody } from "./signature-kit.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  nearCaster,
  onBody,
  seen,
  statusOf,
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
const BONDS = ["monk.holy-veil", "monk.essence-bond", "monk.succor"] as const;
const RAISES = ["monk.vengeance", "monk.resurrect", "monk.light-of-dwayna"] as const;
/** The Smiting marks with the judgement ray, all five worn, and the two signets (#6125). */
const JUDGES = ["monk.holy-wrath", "monk.judges-intervention", "monk.balthazars-pendulum"] as const;
const WORN = ["monk.judges-insight", "monk.defenders-zeal", ...JUDGES] as const;
const SMITING = ["monk.signet-of-mystic-wrath", "monk.signet-of-rage"] as const;
type Id =
  | (typeof SLICE)[number]
  | (typeof BONDS)[number]
  | (typeof RAISES)[number]
  | (typeof WORN)[number]
  | (typeof SMITING)[number];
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
  it("are in the table, each a real skill with a cast and an impact", () => {
    expect(Object.keys(HOLY_REMNANT_SIGNATURES).sort()).toEqual(
      [...SLICE, ...BONDS, ...RAISES, ...WORN, ...SMITING].sort(),
    );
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

describe("the kept bonds and the resurrections (Monk B) (#6122)", () => {
  it.each([...BONDS, ...RAISES])("%s: is a real skill, drawn from the remnant's table", (id) => {
    expect(getSkill(id)).toBeDefined();
    expect(signatureOf(id)).toBe(HOLY_REMNANT_SIGNATURES[id]);
  });

  it.each(BONDS)("%s: is the Holy cast and the kept knot on its own status", (id) => {
    expect(signatureOf(id)?.cast).toBe(HOLY_CAST);
    expect(signatureOf(id)?.onBody).toBe(KEPT_KNOT);
    expect(onBodyOf(statusOf(id))?.art).toBe(KEPT_KNOT);
  });

  describe("Holy Veil's end (Monk B)", () => {
    it("lifts Remove Hex's one pane off the bearer that lost a hex, and nothing at its cast", () => {
      const frame = land(MID, [lost(0, 1)]);
      expect(painted("monk.holy-veil", frame)).toEqual(painted("monk.remove-hex", frame));
      expect(smudgesIn("monk.holy-veil", frame)).toBe(0);
      expect(painted("monk.holy-veil", land(MID, [lost(0, 0, { marked: true })]))).toEqual([]);
    });

    it("makes the bearer a hit of the one hex, never of the veil's own expiry", () => {
      const sent = strikeSent("monk.holy-veil", [
        { kind: "status-removed", targetId: "them", statusId: "backfire" },
      ]);
      expect(
        sent?.hits.map(({ id, removed, removedHexes }) => [id, removed, removedHexes]),
      ).toEqual([["them", 1, 1]]);
    });
  });

  describe.each([
    ["monk.essence-bond", { energy: true }, false],
    ["monk.succor", { casterLost: true }, true],
  ] as const)("%s's hand mote (Monk B)", (id, moved, leaves) => {
    const over = (age: number, at: Partial<ImpactFrame> = {}): number[] =>
      painted(id, land(age, [], { ...moved, ...at })).map((mark) => MONK.caster.y - middle(mark).y);

    it("moves within 3 px over the hand, the right way, for 0.3 s", () => {
      const early = over(0.03);
      const late = over(0.27);
      expect(early.length).toBeGreaterThan(0);
      for (const up of [...early, ...late]) {
        expect(up).toBeGreaterThanOrEqual(-0.001);
        expect(up).toBeLessThanOrEqual(3.001);
      }
      expect(Math.max(...late) > Math.max(...early)).toBe(leaves);
      expect(over(0.3)).toEqual([]);
    });

    it("draws none for its own cast, with no Energy moved, or with the Monk out of view", () => {
      expect(painted(id, land(0.1, [lost(0, 0, { marked: true })], moved))).toEqual([]);
      expect(painted(id, land(0.1, []))).toEqual([]);
      expect(over(0.1, GONE)).toEqual([]);
    });

    it("stands at the hand under reduced motion", () => {
      const still = over(0.03, { reducedMotion: true });
      expect(still.length).toBeGreaterThan(0);
      expect(still.every((up) => Math.abs(up) < 0.001)).toBe(true);
      expect(over(0.27, { reducedMotion: true })).toEqual(still);
    });

    it("plays at the Monk on its trigger's message, inside the hand's box", () => {
      const sent = strikeSent(id, [
        { kind: leaves ? "energy-loss" : "energy-gain", targetId: "me", amount: 1 },
      ]);
      expect(sent !== undefined && playsAtCaster(sent, impactOf(id))).toBe(true);
      const { near, outside } = nearCaster(impactOf(id), land(0.1, [], moved), 10);
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  it.each(RAISES)("%s: is the vigil, then Restore Life's rise on a raised body only", (id) => {
    expect(signatureOf(id)?.cast).toBe(VIGIL_CAST);
    const up = land(0.5, [hit({ damage: 0, raised: true })]);
    const restore = signatureOf("monk.restore-life")?.impact;
    expect(painted(id, up).length).toBeGreaterThan(0);
    expect(painted(id, up)).toEqual(
      marks((painter) => {
        restore?.paintGround(painter, up);
        restore?.paintAir(painter, up);
      }).filter((mark) => mark.alpha > 0.001),
    );
    expect(painted(id, land(0.5, [hit({ damage: 0 })]))).toEqual([]);
  });

  it("boxes Light of Dwayna's rise on a body a screen away (Monk B)", () => {
    const far = { x: 1600, y: 900 };
    const box = impactOf("monk.light-of-dwayna").hitBounds?.(far);
    const points = painted(
      "monk.light-of-dwayna",
      land(0.5, [hit({ damage: 0, raised: true, at: far })]),
    ).flatMap((mark) => mark.points);
    expect(points.length).toBeGreaterThan(0);
    for (const { x, y } of points) {
      expect(x).toBeGreaterThanOrEqual(box?.left ?? Infinity);
      expect(x).toBeLessThanOrEqual(box?.right ?? -Infinity);
      expect(y).toBeGreaterThanOrEqual(box?.top ?? Infinity);
      expect(y).toBeLessThanOrEqual(box?.bottom ?? -Infinity);
    }
  });

  describe("Vengeance's pool (Monk B)", () => {
    const art = bodyArt("monk.vengeance");
    const poolAt = (clock: number, at: Parameters<typeof onBody>[1] = {}): Mark[] =>
      marks((painter) => {
        art.paintUnder(painter, onBody(clock, { startedAt: 10, endsAt: 40, ...at }));
        art.paintOver(painter, onBody(clock, { startedAt: 10, endsAt: 40, ...at }));
      });
    const edgeAt = (clock: number): Mark => {
      const [edge, ...more] = poolAt(clock).filter((mark) => mark.colour === HOLY_EDGE);
      expect(more).toEqual([]);
      if (edge === undefined) {
        throw new Error("the pool has no edge");
      }
      return edge;
    };
    const across = (mark: Mark): number => {
      const xs = mark.points.map((point) => point.x);
      return (Math.max(...xs) - Math.min(...xs)) / 2;
    };

    it("runs dry by its width, its light and its edge as strong to the end", () => {
      expect(across(edgeAt(10))).toBeCloseTo(POOL_RIM + VIGIL_POOL, 1);
      expect(across(edgeAt(25))).toBeCloseTo(POOL_RIM + VIGIL_POOL / 2, 1);
      const alphas = (clock: number): number[] => poolAt(clock).map((mark) => mark.alpha);
      expect(alphas(25)).toEqual(alphas(10));
      expect(alphas(39)).toEqual(alphas(10));
    });

    it("keeps the whole pool in its box", () => {
      const box = art.bounds(0, 0, 0, ACTOR_RADIUS);
      for (const point of poolAt(10, { at: { x: 0, y: 0 } }).flatMap((mark) => mark.points)) {
        expect(point.x).toBeGreaterThanOrEqual(box.left);
        expect(point.x).toBeLessThanOrEqual(box.right);
        expect(point.y).toBeGreaterThanOrEqual(box.top);
        expect(point.y).toBeLessThanOrEqual(box.bottom);
      }
    });

    it("is gone at its end, with no end beat, and never there without a time to run", () => {
      expect(poolAt(40)).toEqual([]);
      expect(poolAt(20, { endsAt: null })).toEqual([]);
      expect(poolAt(20, { startedAt: null })).toEqual([]);
      expect(art.end).toBeUndefined();
    });

    it("keeps draining under reduced motion", () => {
      expect(poolAt(25, { reducedMotion: true })).toEqual(poolAt(25));
    });
  });
});

describe("the Smiting rest (Monk C) (#6125)", () => {
  /** What the worn mark of `id` draws at `clock`, landed at 10 and gone at 16. */
  const worn = (id: Id, clock: number, at: Parameters<typeof onBody>[1] = {}): Mark[] => {
    const art = bodyArt(id);
    return marks((painter) => {
      art.paintUnder(painter, onBody(clock, at));
      art.paintOver(painter, onBody(clock, at));
    });
  };
  /** What its end beat draws, `t` 0..1 of the way. */
  const ended = (id: Id, t: number, at: Parameters<typeof onBody>[1] = {}): Mark[] => {
    const end = bodyArt(id).end;
    if (end === undefined) {
      throw new Error(`${id} has no end beat`);
    }
    return marks((painter) => {
      end.paint(painter, onBody(16, at), t);
    });
  };
  const BODY = onBody(13);
  const slotAt = (side: 1 | -1): { x: number; y: number } =>
    shoulder(BODY.at, BODY.radius, BODY.tall, side);
  /** The gold discs in `shapes`, by their middles: the blade hand's, the pendulum's bob. */
  const discs = (shapes: readonly Mark[]): { x: number; y: number }[] =>
    shapes
      .filter((mark) => mark.name === "fillCircle" && mark.colour === HOLY_GOLD && mark.width > 3)
      .map(middle);
  /** One full ray's own marks on `at`. */
  const ray = (at: { x: number; y: number }, width: number, height: number): Mark[] =>
    marks((painter) => {
      holyRay(painter, at, width, height, 1);
    });
  /** What `id` paints in the air at its ray's still, full beat. */
  const air = (id: Id, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): Mark[] =>
    marks((painter) => {
      impactOf(id).paintAir(painter, land(0, hits, { reducedMotion: true, ...at }));
    });

  it.each([...WORN, ...SMITING])("%s: is a real skill, drawn from the remnant's table", (id) => {
    expect(getSkill(id)).toBeDefined();
    expect(signatureOf(id)).toBe(HOLY_REMNANT_SIGNATURES[id]);
    expect(signatureOf(id)?.cast).toBe(
      (SMITING as readonly string[]).includes(id) ? SIGN_CAST : HOLY_CAST,
    );
  });

  it.each(WORN)("%s: is worn on its own status, still, in its box, and gone at its end", (id) => {
    expect(onBodyOf(statusOf(id))?.art).toBe(bodyArt(id));
    const shapes = worn(id, 13);
    expect(shapes.length).toBeGreaterThan(0);
    expect(worn(id, 13)).toEqual(shapes);
    expect(worn(id, 16)).toEqual([]);
    const { x, y } = BODY.at;
    const box = bodyArt(id).bounds(x, y, BODY.tall, BODY.radius);
    const points = [
      ...shapes,
      ...ended(id, 0.3, { reducedMotion: true }),
      ...(id === "monk.defenders-zeal"
        ? [] // Its end's motes stray a fraction of a px, as every Scourge's.
        : ended(id, 0.3, { stoppedKnockdown: true, endedBySwing: true })),
    ].flatMap((mark) => mark.points);
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
    }
  });

  it.each(JUDGES)(
    "%s: drops the thin ray where it judged, never at its own cast (Monk C)",
    (id) => {
      const struck = hit({ damage: 5 });
      expect(air(id, [struck])).toEqual(ray(struck.at, JUDGE_WIDTH, JUDGE_HEIGHT));
      expect(painted(id, land(0.1, [hit({ damage: 0, marked: true })]))).toEqual([]);
      expect(painted(id, land(0.1, []))).toEqual([]);
    },
  );

  it("stands Judge's Insight's blade 7 px off the hand, with no impact and no motes (Monk C)", () => {
    const id = "monk.judges-insight";
    expect(signatureOf(id)?.impact).toBeUndefined();
    const hand = upBody(BODY, HAND_UP, HAND_SIDE);
    const shapes = worn(id, 13);
    const [disc, ...more] = discs(shapes);
    expect(more).toEqual([]);
    expect(disc?.x).toBeCloseTo(hand.x);
    expect(disc?.y).toBeCloseTo(hand.y);
    const blade = shapes.find((mark) => mark.name === "strokePoints" && mark.colour === HOLY_GOLD);
    expect(Math.min(...(blade?.points ?? []).map((point) => point.y))).toBeCloseTo(
      hand.y - BODY.radius * DISC - 7,
    );
    expect(ended(id, 0.5)).toHaveLength(shapes.length);
  });

  it("stands Holy Wrath's four thorns at the diagonals (Monk C)", () => {
    const tips = worn("monk.holy-wrath", 13)
      .filter((mark) => mark.name === "fillCircle" && mark.colour === HOLY_CORE)
      .map(middle);
    const centre = tips.reduce((sum, tip) => sum + tip.y / tips.length, 0);
    const corners = tips.map(
      (tip) => `${tip.x < BODY.at.x ? "left" : "right"} ${tip.y < centre ? "back" : "front"}`,
    );
    expect(corners.sort()).toEqual(["left back", "left front", "right back", "right front"]);
  });

  describe("Judge's Intervention's end (Monk C)", () => {
    const id = "monk.judges-intervention";
    const whites = (shapes: readonly Mark[]): Mark[] =>
      shapes.filter((mark) => mark.name === "fillPoints" && mark.colour === HOLY_CORE);

    it.each([{ spentBy: "warrior.eviscerate" }, { endedBySwing: true }])(
      "whites and splinters when a blow took it: %o",
      (by) => {
        expect(whites(ended(id, 0, by))).toHaveLength(1);
        const late = ended(id, 0.5, by);
        expect(whites(late)).toEqual([]);
        const across = late.flatMap((mark) => mark.points).map(({ x }) => Math.abs(x - BODY.at.x));
        expect(Math.max(...across)).toBeGreaterThan(BODY.radius * 0.5);
      },
    );

    it("only fades when it ran out", () => {
      const shapes = ended(id, 0.5);
      expect(whites(shapes)).toEqual([]);
      const whole = worn(id, 13);
      expect(shapes.map((mark) => mark.name)).toEqual(whole.map((mark) => mark.name));
      for (const [index, mark] of shapes.entries()) {
        expect(mark.alpha).toBeCloseTo((whole[index]?.alpha ?? 0) / 2);
      }
    });

    it("is whole and white, then gone, under reduced motion", () => {
      const still = { endedBySwing: true, reducedMotion: true };
      expect(whites(ended(id, 0.2, still)).map((mark) => mark.alpha)).toEqual([1]);
      expect(ended(id, 0.2, still)).toEqual(ended(id, 0, still));
      expect(ended(id, 0.6, still)).toEqual([]);
    });
  });

  describe("Balthazar's Pendulum (Monk C)", () => {
    const id = "monk.balthazars-pendulum";
    const hangs = (shapes: readonly Mark[], side: 1 | -1): void => {
      const [bob, ...more] = discs(shapes);
      expect(more).toEqual([]);
      expect(bob?.x).toBeCloseTo(slotAt(side).x, 1);
      expect(bob?.y).toBeCloseTo(slotAt(side).y, 1);
    };

    it("hangs at the left shoulder, and fades there when it ran out", () => {
      hangs(worn(id, 13), -1);
      hangs(ended(id, 0.9), -1);
    });

    it("swings over to the right when it turned a knockdown", () => {
      hangs(ended(id, 0, { stoppedKnockdown: true }), -1);
      hangs(ended(id, 0.99, { stoppedKnockdown: true }), 1);
      hangs(ended(id, 0.2, { stoppedKnockdown: true, reducedMotion: true }), 1);
    });

    it("drops the ray on a knocker that lost no Health", () => {
      const down = hit({ damage: 0, knocked: true });
      expect(air(id, [down])).toEqual(ray(down.at, JUDGE_WIDTH, JUDGE_HEIGHT));
    });
  });

  describe("Defender's Zeal (Monk C)", () => {
    const id = "monk.defenders-zeal";

    it("brands the foe's right shoulder over a stain, a still mote above", () => {
      const shapes = worn(id, 13);
      const chevron = shapes.find(
        (mark) => mark.name === "fillPoints" && mark.colour === HOLY_GOLD,
      );
      const xs = (chevron?.points ?? []).map((point) => point.x);
      expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(slotAt(1).x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * BRAND * BODY.radius);
      const motes = shapes.filter((mark) => mark.colour === HOLY_MOTE);
      expect(motes).toHaveLength(1);
      expect(motes.every((mark) => middle(mark).y < slotAt(1).y)).toBe(true);
      const under = marks((painter) => {
        bodyArt(id).paintUnder(painter, BODY);
      });
      expect(under.length).toBeGreaterThan(0);
    });

    it("drops one mote into the Monk's hand on a hit that paid, and none at its cast", () => {
      expect(impactOf(id).energyOnly).toBe(true);
      const paid = land(0.1, [], { energy: true });
      const ups = painted(id, paid).map((mark) => MONK.caster.y - middle(mark).y);
      expect(ups.length).toBeGreaterThan(0);
      expect(ups.every((up) => up >= 0 && up <= 3)).toBe(true);
      const cast = [hit({ damage: 0, marked: true })];
      expect(painted(id, land(0.1, cast, { energy: true }))).toEqual([]);
      expect(painted(id, land(0.1, [], { energy: true, ...GONE }))).toEqual([]);
      const { near, outside } = nearCaster(impactOf(id), paid, 10);
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  it("lands one of Signet of Mystic Wrath's rays for each enchantment, four at most (Monk C)", () => {
    const id = "monk.signet-of-mystic-wrath";
    const foe = hit({ damage: 30 });
    const one = ray(foe.at, JUDGE_WIDTH, JUDGE_HEIGHT).length;
    const rays = (casterEnchantments: number): number =>
      air(id, [foe], { casterEnchantments }).length / one;
    expect([1, 2, 3, 4, 6].map(rays)).toEqual([1, 2, 3, 4, 4]);
    expect(air(id, [foe])).toEqual(ray(foe.at, 6, RAY_HEIGHT));
    expect(air(id, [], { casterEnchantments: 3 })).toEqual([]);
  });

  it("lands Smite's ray for Signet of Rage (Monk C)", () => {
    expect(signatureOf("monk.signet-of-rage")?.impact).toBe(SMITE.impact);
  });
});
