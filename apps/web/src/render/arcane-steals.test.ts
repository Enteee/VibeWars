import { AREA_NEARBY, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { discharge, paneLift } from "./arcane-steals.js";
import { RING_BRASS } from "./arcane-statuses.js";
import { ARCANE_MOTE, ARCANE_PANE, ARCANE_PINK, ARCANE_PLUM } from "./arcane-vocab.js";
import { LOCK } from "./arcane-locks.js";
import { signatureOf, type ImpactArt, type ImpactFrame } from "./skill-signatures.js";
import { hit, marks, nearCaster, strike } from "./signatures/test-support.js";

/** The slice's eight steals (#5455). */
const EIGHT = [
  "mesmer.inspired-enchantment",
  "mesmer.revealed-enchantment",
  "mesmer.inspired-hex",
  "mesmer.revealed-hex",
  "mesmer.drain-enchantment",
  "mesmer.discharge-enchantment",
  "mesmer.drain-delusions",
  "mesmer.extend-conditions",
] as const;

const FEAST = 0x7ee787;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function painted(id: string, frame: ImpactFrame) {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** How many mote squares a frame paints: each sheet of a split counts. */
function motes(id: string, frame: ImpactFrame): number {
  return painted(id, frame).filter(
    (mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE,
  ).length;
}

/** How many riding copies a frame paints: the small clear pane's lilac fill. */
function copies(id: string, frame: ImpactFrame): number {
  return painted(id, frame).filter((mark) => {
    if (mark.name !== "fillPoints" || mark.colour !== ARCANE_PANE) {
      return false;
    }
    // Square, a share of the held pane: the glyph ring and shards are neither.
    const xs = mark.points.map((point) => point.x);
    const ys = mark.points.map((point) => point.y);
    const wide = Math.max(...xs) - Math.min(...xs);
    return (
      mark.points.length === 4 &&
      wide < LOCK &&
      Math.abs(wide - (Math.max(...ys) - Math.min(...ys))) < 0.01
    );
  }).length;
}

/** What a strike paints over the bodies alone: its ground lies under them. */
function air(id: string, frame: ImpactFrame) {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintAir(painter, frame);
  });
}

/** The siphon threads a frame paints: their plum under-stroke. */
function threads(id: string, frame: ImpactFrame) {
  return air(id, frame).filter(
    (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.6,
  );
}

/** A still frame: one beat held, every mote on the thread or the arc. */
function still(at: Partial<ImpactFrame>): ImpactFrame {
  return strike(0.05, { reducedMotion: true, ...at });
}

const stripped = hit({ damage: 0, removed: 1, removedEnchantments: 1 });
const mended = hit({ damage: 0, removed: 1, removedHexes: 1 });
const brass = (id: string, frame: ImpactFrame) =>
  painted(id, frame).some((mark) => mark.colour === RING_BRASS);

describe("Inspiration Magic's steals (#5455)", () => {
  it.each(EIGHT)("%s: is a real skill with its hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(["cast", "impact"]);
  });

  it("asks for the removal's hits on every removal, and Extend's empty target", () => {
    expect(EIGHT.filter((id) => impactOf(id).removalHits === true)).toEqual(EIGHT.slice(0, 7));
    expect(EIGHT.filter((id) => impactOf(id).emptyTarget === true)).toEqual([
      "mesmer.extend-conditions",
    ]);
    expect(EIGHT.filter((id) => impactOf(id).energyLossHits === true)).toEqual([]);
  });

  it("lifts the ring only on an enchantment removed and the pane only on a hex removed", () => {
    for (const id of [
      "mesmer.inspired-enchantment",
      "mesmer.drain-enchantment",
      "mesmer.discharge-enchantment",
    ]) {
      expect(brass(id, still({ hits: [stripped] })), id).toBe(true);
      expect(painted(id, still({ hits: [mended] })), id).toEqual([]);
      expect(painted(id, still({ hits: [hit({ damage: 0 })] })), id).toEqual([]);
    }
    for (const id of ["mesmer.inspired-hex", "mesmer.drain-delusions"]) {
      const lift = painted(id, still({ hits: [mended] }));
      expect(lift.length, id).toBeGreaterThan(0);
      expect(
        lift.some((mark) => mark.colour === RING_BRASS),
        id,
      ).toBe(false);
      // No pink spark: nothing is hurt.
      expect(lift.some((mark) => mark.name === "fillCircle" && mark.colour === ARCANE_PINK)).toBe(
        false,
      );
      expect(painted(id, still({ hits: [stripped] })), id).toEqual([]);
    }
  });

  it("ends the thread on the status, never on the head", () => {
    const [ring] = threads("mesmer.inspired-enchantment", still({ hits: [stripped] }));
    const ringEnd = ring?.points.at(-1) ?? { x: 0, y: 0 };
    // On the ring round the feet, not up at the head.
    expect(ringEnd.y).toBeGreaterThan(300 - 28 * 0.7);
    const [pane] = threads("mesmer.inspired-hex", still({ hits: [mended] }));
    const paneEnd = pane?.points.at(-1) ?? { x: 0, y: 0 };
    // The slot is beside the head, on the body's right.
    expect(paneEnd.x).toBeGreaterThan(300);
  });

  it("forms the motes in the crack only with Energy, and the copy either way", () => {
    expect(motes("mesmer.inspired-enchantment", still({ hits: [stripped], energy: true }))).toBe(
      10 + 13,
    );
    expect(motes("mesmer.inspired-hex", still({ hits: [mended], energy: true }))).toBe(9 + 9);
    // A full caster: the lift and the thread with nothing on it, the copy still riding.
    expect(motes("mesmer.inspired-enchantment", still({ hits: [stripped] }))).toBe(0);
    expect(threads("mesmer.inspired-enchantment", still({ hits: [stripped] })).length).toBe(1);
    expect(copies("mesmer.inspired-enchantment", still({ hits: [stripped] }))).toBe(1);
    expect(copies("mesmer.inspired-hex", still({ hits: [mended] }))).toBe(1);
  });

  it("draws the twins identically", () => {
    for (const age of [0.05, 0.2, 0.4]) {
      for (const [a, b, removal] of [
        ["mesmer.inspired-enchantment", "mesmer.revealed-enchantment", stripped],
        ["mesmer.inspired-hex", "mesmer.revealed-hex", mended],
      ] as const) {
        const frame = strike(age, { hits: [removal], energy: true });
        expect(painted(a, frame)).toEqual(painted(b, frame));
      }
    }
  });

  it("draws Revealed Hex when the hit is the caster: the thread a head wide", () => {
    const self = hit({ at: { x: 200, y: 281 }, damage: 0, removed: 1, removedHexes: 1 });
    const frame = still({ hits: [self], at: self.at, energy: true });
    const [thread] = threads("mesmer.revealed-hex", frame);
    const [from, to] = [thread?.points[0], thread?.points.at(-1)];
    expect(Math.abs((to?.x ?? 0) - (from?.x ?? 0))).toBeLessThan(28);
    expect(motes("mesmer.revealed-hex", frame)).toBe(9 + 9);
    expect(copies("mesmer.revealed-hex", frame)).toBe(1);
  });

  it("finds Drain Enchantment's foe by count and feasts at the healed hit's chest", () => {
    const fed = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1, healedFor: 104 });
    const frame = still({ hits: [fed, stripped], at: fed.at, energy: true });
    expect(brass("mesmer.drain-enchantment", frame)).toBe(true);
    expect(motes("mesmer.drain-enchantment", frame)).toBe(10 + 15 + 2);
    const flash = painted("mesmer.drain-enchantment", frame).filter(
      (mark) => mark.colour === FEAST && mark.width >= 4,
    );
    expect(flash.length).toBe(1);
    const [left, right, top, bottom] = flash[0]?.points ?? [];
    expect(((left?.x ?? 0) + (right?.x ?? 0)) / 2).toBeCloseTo(200);
    expect(((top?.y ?? 0) + (bottom?.y ?? 0)) / 2).toBeCloseTo(281 - fed.tall * 0.5);
    expect(copies("mesmer.drain-enchantment", frame)).toBe(0);
    // No heal, no feast; no removal, no lift.
    const dry = painted("mesmer.drain-enchantment", still({ hits: [stripped] }));
    expect(dry.some((mark) => mark.colour === FEAST)).toBe(false);
    expect(brass("mesmer.drain-enchantment", still({ hits: [fed] }))).toBe(false);
  });

  it("draws Discharge with no mote and no copy, its shards at the feet", () => {
    const frame = still({ hits: [stripped], energy: true });
    expect(motes("mesmer.discharge-enchantment", frame)).toBe(0);
    expect(copies("mesmer.discharge-enchantment", frame)).toBe(0);
    const shards = painted("mesmer.discharge-enchantment", frame).filter(
      (mark) => mark.name === "fillCircle" && mark.colour === RING_BRASS && mark.width < 3,
    );
    expect(shards.length).toBeGreaterThan(0);
    for (const shard of shards) {
      expect(shard.points[0]?.y ?? 0).toBeGreaterThan(295);
    }
    // The thread is gone once the ring has cracked.
    expect(threads("mesmer.discharge-enchantment", frame)).toEqual([]);
    const early = strike(0.02, { hits: [stripped] });
    expect(threads("mesmer.discharge-enchantment", early).length).toBe(1);
  });

  it("takes Drain Delusions' four off the head only with Energy lost, split four past the midpoint", () => {
    const took = hit({ damage: 0, removed: 1, removedHexes: 1, energyLost: 1 });
    // Still: four on the thread, the far two in four sheets each.
    expect(motes("mesmer.drain-delusions", still({ hits: [took] }))).toBe(2 + 2 * 4);
    expect(motes("mesmer.drain-delusions", still({ hits: [took], energy: true }))).toBe(
      2 + 2 * 4 + 16,
    );
    // At 0 Energy: the pane lift alone.
    expect(motes("mesmer.drain-delusions", still({ hits: [mended] }))).toBe(0);
    expect(threads("mesmer.drain-delusions", still({ hits: [mended] }))).toEqual([]);
    // Nothing else splits: ten born in the crack are ten squares.
    expect(motes("mesmer.drain-enchantment", still({ hits: [stripped] }))).toBe(0);
    expect(motes("mesmer.inspired-hex", still({ hits: [mended], energy: true }))).toBe(18);
  });

  it("stretches one thread per spread foe from the empty target, and nothing with none", () => {
    const target = hit({ at: { x: 300, y: 300 }, damage: 0 });
    const spread = [
      hit({ at: { x: 360, y: 300 }, damage: 0, applied: ["bleeding", "poison"] }),
      hit({
        at: { x: 250, y: 340 },
        damage: 0,
        applied: ["bleeding", "poison", "dazed", "blind", "cracked-armor"],
      }),
    ];
    const frame = still({ hits: [...spread, target], at: { x: 360, y: 300 } });
    // The hand to the target, and the target to each.
    expect(threads("mesmer.extend-conditions", frame).length).toBe(1 + 2);
    expect(painted("mesmer.extend-conditions", still({ hits: [target] }))).toEqual([]);
    const sheets = painted("mesmer.extend-conditions", frame).filter(
      (mark) => mark.name === "fillPoints" && mark.colour === 0xf7ecff,
    );
    expect(sheets.length).toBe(2 + 4);
    expect(motes("mesmer.extend-conditions", frame)).toBe(0);
  });

  it("bounds Extend's threads twice the area past the nearest spread foe", () => {
    const box = impactOf("mesmer.extend-conditions").bounds(0, 0, 40);
    expect(box.right).toBeGreaterThanOrEqual(2 * AREA_NEARBY);
    expect(box.left).toBeLessThanOrEqual(-2 * AREA_NEARBY);
    expect(box.top).toBeLessThanOrEqual(-2 * AREA_NEARBY);
  });

  it("bounds what each draws round the caster's hand", () => {
    const answered: Record<(typeof EIGHT)[number], Partial<ImpactFrame>> = {
      "mesmer.inspired-enchantment": { hits: [stripped], energy: true },
      "mesmer.revealed-enchantment": { hits: [stripped], energy: true },
      "mesmer.inspired-hex": { hits: [mended], energy: true },
      "mesmer.revealed-hex": {
        hits: [hit({ at: { x: 200, y: 281 }, damage: 0, removed: 1, removedHexes: 1 })],
        energy: true,
      },
      "mesmer.drain-enchantment": {
        hits: [hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 }), stripped],
        energy: true,
      },
      "mesmer.discharge-enchantment": { hits: [stripped] },
      "mesmer.drain-delusions": {
        hits: [hit({ damage: 0, removedHexes: 1, energyLost: 1 })],
        energy: true,
      },
      "mesmer.extend-conditions": {
        hits: [
          hit({ at: { x: 360, y: 300 }, damage: 0, applied: ["bleeding"] }),
          hit({ damage: 0 }),
        ],
      },
    };
    for (const id of EIGHT) {
      for (const age of [0.02, 0.05, 0.25, 0.35, 0.45, 0.55]) {
        const { near, outside } = nearCaster(impactOf(id), strike(age, answered[id]), 40);
        // Discharge's thread is gone as the ring cracks: then nothing is at the hand.
        if (id !== "mesmer.discharge-enchantment" || age < 0.1) {
          expect(near, `${id} ${String(age)}`).toBeGreaterThan(0);
        }
        expect(outside, id).toEqual([]);
      }
      const life = impactOf(id).life(strike(0, answered[id]));
      expect(life).toBeGreaterThan(0);
      expect(painted(id, strike(life + 0.01, answered[id]))).toEqual([]);
    }
  });

  it("keeps everything under r+8 over the foe's and the caster's bodies", () => {
    const casterTop = 281 - (281 - 260) / 0.75;
    for (const id of EIGHT) {
      for (const foeTall of [14, 28]) {
        const foe = hit({
          tall: foeTall,
          damage: 0,
          removed: 1,
          removedEnchantments: 1,
          removedHexes: 1,
          energyLost: 1,
          healed: 1,
        });
        const spread = hit({
          at: { x: 380, y: 300 },
          tall: foeTall,
          damage: 0,
          applied: ["bleeding", "poison", "dazed", "blind"],
        });
        for (const age of [0.02, 0.05, 0.15, 0.25, 0.35, 0.45, 0.55]) {
          for (const reducedMotion of [false, true]) {
            const frame = strike(age, { hits: [foe, spread], energy: true, reducedMotion });
            for (const point of air(id, frame).flatMap((mark) => mark.points)) {
              for (const body of [foe, spread]) {
                if (Math.abs(point.x - body.at.x) <= 12) {
                  expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(
                    body.at.y - foeTall - 8,
                  );
                }
              }
              if (Math.abs(point.x - 200) <= 12) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(casterTop - 8);
              }
            }
          }
        }
      }
    }
  });

  it("draws Discharge as the shared discharge, and the hex steals with one pane (#5486)", () => {
    for (const age of [0.05, 0.25, 0.45]) {
      const frame = strike(age, { hits: [stripped] });
      expect(painted("mesmer.discharge-enchantment", frame)).toEqual(
        marks((painter) => {
          discharge(painter, frame, stripped, true);
        }),
      );
    }
    const edges = (count: number) =>
      marks((painter) => {
        paneLift(painter, still({ hits: [mended] }), mended, count);
      }).filter(
        (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.3,
      ).length;
    expect(edges(1)).toBe(1);
    expect(edges(2)).toBe(2);
    expect(
      painted("mesmer.drain-delusions", still({ hits: [mended] })).filter(
        (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.3,
      ),
    ).toHaveLength(1);
  });

  it("holds one frame under reduced motion", () => {
    for (const id of EIGHT) {
      const hits = [
        hit({ damage: 0, removed: 1, removedEnchantments: 1, removedHexes: 1, energyLost: 1 }),
        hit({ at: { x: 360, y: 300 }, damage: 0, applied: ["bleeding"] }),
      ];
      const at = (age: number) =>
        painted(id, strike(age, { hits, energy: true, reducedMotion: true }));
      expect(at(0.01), id).toEqual(at(0.1));
    }
  });
});
