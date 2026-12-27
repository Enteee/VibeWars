import { describe, expect, it } from "vitest";
import {
  DRAFT_HIGH,
  DRAFT_LOW,
  KEPT_KNOT,
  KNOT_FLARE,
  KNOT_HALF,
  paintHook,
  smudgeLift,
  TURN_JOIN,
} from "./holy-bond.js";
import { BAND_IN, GUARD_OUT, guardBloom, SPAN_HALF } from "./holy-guard.js";
import { HEAL_SECONDS } from "./holy-mend.js";
import { HOLY_GOLD, HOLY_LIGHT } from "./holy-strikes.js";
import { onBodyOf, signatureOf, type OnBodyArt, type OnBodyFrame } from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";

/** The board's twelve, and the hooks the card gives each. */
const HOOKS = {
  "monk.reversal-of-fortune": ["cast", "onBody"],
  "monk.life-sheath": ["cast", "onBody", "impact"],
  "monk.mark-of-protection": ["cast", "onBody"],
  "monk.reverse-hex": ["cast", "onBody", "impact"],
  "monk.spirit-bond": ["cast", "onBody", "impact"],
  "monk.life-bond": ["cast", "onBody"],
  "monk.life-barrier": ["cast", "onBody"],
  "monk.life-attunement": ["cast", "onBody"],
  "monk.vital-blessing": ["cast", "onBody"],
  "monk.purifying-veil": ["cast", "onBody"],
  "monk.air-of-enchantment": ["cast", "onBody"],
  "monk.zealous-benediction": ["cast", "impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const WORN = SLICE.filter((id) => id !== "monk.zealous-benediction");

/** The feet every frame stands on, and the body's radius. */
const FEET = { x: 200, y: 300 };
const R = 14;

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

/** A body worn long enough to be whole: 12 s into a 10..16 s status, 28 tall. */
function at(clock: number, more: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { tall: 28, ...more });
}

/** A fill circle's centre: the marks keep its leftmost point first. */
function centreOf(mark: Mark): { x: number; y: number } {
  const [left] = mark.points;
  return { x: (left?.x ?? 0) + mark.width, y: left?.y ?? 0 };
}

/** The sizes of the blooms on the chest of a body `tall` high: their light disc at full. */
function blooms(shapes: readonly Mark[], tall: number, feet = FEET): number[] {
  return shapes
    .filter(
      (mark) =>
        mark.name === "fillCircle" &&
        mark.colour === HOLY_LIGHT &&
        Math.abs(mark.alpha - 0.55) < 1e-9 &&
        Math.abs(centreOf(mark).x - feet.x) < 1e-6 &&
        Math.abs(centreOf(mark).y - (feet.y - tall * 0.55)) < 1e-6,
    )
    .map((mark) => mark.width);
}

/** The strokes whose every point lies `radius` px round the feet. */
function onRing(shapes: readonly Mark[], radius: number): Mark[] {
  return shapes.filter(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.points.every((p) => Math.abs(Math.hypot(p.x - FEET.x, p.y - FEET.y) - radius) < 0.01),
  );
}

/** A stroke's angles off the top, clockwise, rad. */
function anglesOf(mark: Mark): number[] {
  return mark.points.map((p) => Math.atan2(p.x - FEET.x, FEET.y - p.y));
}

describe("Holy bond (#5394)", () => {
  it.each(SLICE)("%s: has the card's hooks", (id) => {
    const signature = signatureOf(id);
    const present = (
      ["cast", "onBody", "impact", "projectile", "groundPulse", "groundAura"] as const
    )
      .filter((hook) => signature?.[hook] !== undefined)
      .sort();
    expect(present).toEqual([...HOOKS[id]].sort());
  });

  it.each(WORN)("%s: is worn on its own status", (id) => {
    expect(onBodyOf(statusOf(id))?.art).toBe(bodyArt(id));
  });

  it.each(WORN)("%s: keeps every mark inside r+6, turned too", (id) => {
    const art = bodyArt(id);
    for (const turnBeat of [undefined, { amount: 200, at: 12 }]) {
      for (const tall of [14, 28, 40]) {
        const frame = at(12.05, { tall, turnBeat });
        const box = art.bounds(FEET.x, FEET.y, tall, R);
        expect(box.right - FEET.x).toBeLessThanOrEqual(R + 6);
        for (const mark of worn(art, frame)) {
          for (const p of mark.points) {
            const half = mark.name === "fillCircle" ? 0 : mark.width / 2;
            expect(p.x - half, id).toBeGreaterThanOrEqual(box.left);
            expect(p.x + half, id).toBeLessThanOrEqual(box.right);
            expect(p.y - half, id).toBeGreaterThanOrEqual(box.top);
            expect(p.y + half, id).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(WORN)("%s: is whole from its first frame, the same under reduced motion", (id) => {
    const art = bodyArt(id);
    const first = worn(art, at(10));
    expect(first.length).toBeGreaterThan(0);
    expect(first).toEqual(worn(art, at(13)));
    expect(worn(art, at(10, { reducedMotion: true }))).toEqual(first);
    expect(worn(art, at(16))).toEqual([]);
  });

  it.each(WORN)(
    "%s: fades in 400 ms as it ends, and is gone at once under reduced motion",
    (id) => {
      const end = bodyArt(id).end;
      expect(end).toBeDefined();
      if (end === undefined) {
        return;
      }
      const last = at(15.95);
      const drawn = (t: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
        marks((painter) => {
          end.paint(painter, { ...last, ...more }, t);
        });
      expect(drawn(0.1).length).toBeGreaterThan(0);
      expect(drawn(0.4 / end.seconds - 0.01).length).toBeGreaterThan(0);
      expect(drawn(0.4 / end.seconds + 0.01)).toEqual([]);
      expect(drawn(0.1, { reducedMotion: true })).toEqual([]);
    },
  );

  it("curls the hook's blow-side end inward to its drop, and the long one down to the chest", () => {
    const short = marks((painter) => {
      paintHook(painter, at(12), { lit: 1, flare: 0, thin: 0, long: false });
    });
    const guard = onRing(short, R + GUARD_OUT);
    expect(guard.length).toBeGreaterThan(0);
    for (const mark of guard) {
      for (const angle of anglesOf(mark)) {
        expect(Math.abs(angle)).toBeLessThanOrEqual(SPAN_HALF + 1e-9);
      }
    }
    // Everything but the guard's own arc lies inside the rim, on the blow side.
    const inside = short.filter((mark) => !guard.includes(mark));
    for (const mark of inside) {
      for (const p of mark.points) {
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(R + GUARD_OUT + 3);
        expect(p.x).toBeGreaterThan(FEET.x);
      }
    }
    const long = marks((painter) => {
      paintHook(painter, at(12), { lit: 1, flare: 0, thin: 0, long: true });
    });
    const chest = { x: FEET.x, y: FEET.y - 28 * 0.55 };
    const reaches = long.some(
      (mark) =>
        mark.name === "strokePoints" &&
        mark.points.some((p) => Math.hypot(p.x - chest.x, p.y - chest.y) < 1e-6),
    );
    expect(reaches).toBe(true);
  });

  describe("the spent hook's turn", () => {
    const end = bodyArt("monk.reversal-of-fortune").end;
    if (end === undefined) {
      throw new Error("Reversal of Fortune has no end");
    }
    /** The end `seconds` in, its last worn frame at 13 s, with `turnBeat`. */
    const ended = (seconds: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
      marks((painter) => {
        end.paint(painter, at(13, more), seconds / end.seconds);
      });

    it("lasts the heal's 0.6 s", () => {
      expect(end.seconds).toBe(HEAL_SECONDS);
    });

    it("opens a bloom of 4 + 67/18 when the beat came with the end, and none for 0", () => {
      const still = { reducedMotion: true };
      expect(blooms(ended(0.1, { ...still, turnBeat: { amount: 67, at: 13 } }), 28)).toEqual([
        guardBloom(67),
      ]);
      expect(guardBloom(67)).toBeCloseTo(4 + 67 / 18);
      expect(blooms(ended(0.1, { ...still, turnBeat: { amount: 0, at: 13 } }), 28)).toEqual([]);
      expect(ended(0.1, { ...still, turnBeat: { amount: 0, at: 13 } }).length).toBeGreaterThan(0);
    });

    it("turns in either arrival order: the beat before the end began or after", () => {
      for (const beatAt of [13 - TURN_JOIN + 0.01, 13, 13.1]) {
        const turned = ended(0.05, { reducedMotion: true, turnBeat: { amount: 67, at: beatAt } });
        expect(blooms(turned, 28).length, String(beatAt)).toBeGreaterThan(0);
      }
    });

    it("is the plain fade for a beat from before its join, or none", () => {
      const fade = ended(0.1);
      expect(blooms(fade, 28)).toEqual([]);
      expect(ended(0.1, { turnBeat: { amount: 67, at: 13 - TURN_JOIN - 0.05 } })).toEqual(fade);
      expect(ended(0.45)).toEqual([]);
    });

    it("is Life Sheath's too", () => {
      expect(bodyArt("monk.life-sheath").end).toBe(end);
    });
  });

  it("turns Mark of Protection while worn, and its hook stays", () => {
    const art = bodyArt("monk.mark-of-protection");
    const plain = worn(art, at(12, { reducedMotion: true }));
    const turned = worn(art, at(12, { reducedMotion: true, turnBeat: { amount: 49, at: 11.9 } }));
    expect(blooms(plain, 28)).toEqual([]);
    expect(blooms(turned, 28)).toEqual([guardBloom(49)]);
    expect(turned.length).toBeGreaterThan(plain.length);
  });

  it("keeps the keel on the bottom rim only", () => {
    const shapes = worn(bodyArt("monk.vital-blessing"), at(12));
    const keel = onRing(shapes, R + GUARD_OUT);
    expect(keel.length).toBe(shapes.length);
    for (const mark of keel) {
      for (const angle of anglesOf(mark)) {
        expect(Math.abs(angle)).toBeGreaterThanOrEqual(Math.PI - SPAN_HALF - 1e-9);
      }
    }
  });

  it("closes the barrier all round inside the rim, and never puts armor on it", () => {
    const shapes = worn(bodyArt("monk.life-barrier"), at(12));
    const band = onRing(shapes, R - BAND_IN);
    expect(band.length).toBe(shapes.length);
    expect(band.some((mark) => mark.colour === HOLY_GOLD)).toBe(true);
    for (const mark of band) {
      const first = mark.points[0];
      const last = mark.points[mark.points.length - 1];
      expect(first?.x).toBeCloseTo(last?.x ?? Number.NaN);
      expect(first?.y).toBeCloseTo(last?.y ?? Number.NaN);
    }
    for (const id of WORN) {
      const gold = worn(bodyArt(id), at(12)).filter((mark) => mark.colour === HOLY_GOLD);
      expect(onRing(gold, R + GUARD_OUT), id).toEqual([]);
    }
  });

  it("raises the draft over the head, the middle mote lowest", () => {
    const shapes = worn(bodyArt("monk.air-of-enchantment"), at(12));
    const head = FEET.y - 28;
    const motes = shapes
      .filter((mark) => mark.name === "fillCircle" && mark.width === 0.5)
      .map(centreOf)
      .sort((a, b) => a.x - b.x);
    const heights = motes.map((p) => head - p.y);
    [DRAFT_HIGH, DRAFT_LOW, DRAFT_HIGH].forEach((high, index) => {
      expect(heights[index]).toBeCloseTo(high);
    });
  });

  it("puts the knot on the top rim, and Life Bond's leash to its left", () => {
    const knot = worn(bodyArt("monk.spirit-bond"), at(12));
    const leashed = worn(bodyArt("monk.life-bond"), at(12));
    expect(leashed.length - knot.length).toBe(3);
    const reach = Math.max(
      ...knot.flatMap((mark) => mark.points.map((p) => Math.abs(p.x - FEET.x))),
    );
    expect(reach).toBeLessThanOrEqual(KNOT_HALF + 1e-6);
    const leash = leashed.slice(knot.length);
    for (const mark of leash) {
      expect(centreOf(mark).x).toBeLessThan(FEET.x);
    }
  });

  it("keeps Spirit Bond's knot for a maintained bond, with no leash and no end (Monk B) (#6122)", () => {
    const kept = at(400, { startedAt: null, endsAt: null });
    expect(worn(KEPT_KNOT, kept)).toEqual(worn(bodyArt("monk.spirit-bond"), kept));
    expect(worn(bodyArt("monk.life-bond"), kept).length - worn(KEPT_KNOT, kept).length).toBe(3);
    expect(KEPT_KNOT.end).toBeUndefined();
  });

  describe("the impacts", () => {
    const air = (id: string, age: number, more: Parameters<typeof strike>[1] = {}): Mark[] => {
      const impact = signatureOf(id)?.impact;
      if (impact === undefined) {
        throw new Error(`${id} has no impact`);
      }
      return marks((painter) => {
        impact.paintGround(painter, strike(age, more));
        impact.paintAir(painter, strike(age, more));
      });
    };
    const HIT = { x: 300, y: 300 };

    it.each(["monk.spirit-bond", "monk.zealous-benediction"])(
      "%s: blooms from healedFor, and paints nothing on a marked-only hit",
      (id) => {
        const healed = air(id, 0.2, {
          reducedMotion: true,
          hits: [hit({ healed: 1, healedFor: 150, damage: 0 })],
        });
        expect(blooms(healed, 28, HIT)).toEqual([guardBloom(150)]);
        expect(guardBloom(150)).toBeCloseTo(12.33, 2);
        expect(air(id, 0.2, { hits: [hit({ marked: true, damage: 0 })] })).toEqual([]);
        expect(air(id, HEAL_SECONDS, { hits: [hit({ healed: 1, healedFor: 150 })] })).toEqual([]);
      },
    );

    it("flares Spirit Bond's knot 40% wider for 250 ms on the body it healed", () => {
      const reach = (age: number): number =>
        Math.max(
          0,
          ...air("monk.spirit-bond", age, { hits: [hit({ healed: 1, healedFor: 78 })] })
            .filter((mark) => mark.name === "strokePoints")
            .flatMap((mark) => mark.points.map((p) => Math.abs(p.x - HIT.x))),
        );
      expect(reach(0)).toBeCloseTo(KNOT_HALF * (1 + KNOT_FLARE) * Math.cos(0.1 * 2 * Math.PI));
      expect(reach(0.26)).toBe(0);
    });

    it("returns Zealous Benediction's seven only with the energy and the Monk", () => {
      const healed = [hit({ healed: 1, healedFor: 150 })];
      const motes = (more: Parameters<typeof strike>[1]): number =>
        air("monk.zealous-benediction", 0.45, {
          hits: healed,
          reducedMotion: true,
          ...more,
        }).filter((mark) => mark.name === "fillCircle").length;
      const plain = motes({});
      expect(motes({ energy: true }) - plain).toBeGreaterThan(0);
      expect(motes({ energy: true, caster: undefined })).toBe(plain);
    });

    it("lifts min(removed, 2) of Life Sheath's smudges, and nothing with none", () => {
      const smudges = (removed: number): number =>
        marks((painter) => {
          smudgeLift(painter, strike(0.1, { reducedMotion: true }), hit({ removed }));
        }).filter((mark) => mark.name === "fillCircle").length / 4;
      expect([0, 1, 2, 3].map(smudges)).toEqual([0, 1, 2, 2]);
      expect(air("monk.life-sheath", 0.1, { hits: [hit({ marked: true, damage: 0 })] })).toEqual(
        [],
      );
      expect(air("monk.life-sheath", 0.1, { hits: [hit({ removed: 1 })] }).length).toBeGreaterThan(
        0,
      );
      expect(air("monk.life-sheath", 0.5, { hits: [hit({ removed: 1 })] })).toEqual([]);
    });

    it("lifts Reverse Hex's pane only on a hex removed", () => {
      expect(air("monk.reverse-hex", 0.1, { hits: [hit({ marked: true, damage: 0 })] })).toEqual(
        [],
      );
      expect(air("monk.reverse-hex", 0.1, { hits: [hit({ removed: 1 })] }).length).toBeGreaterThan(
        0,
      );
    });
  });
});
