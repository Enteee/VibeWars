import { describe, expect, it } from "vitest";

import {
  BUBBLE_PERIOD,
  CRACK_PERIOD,
  CROWN_LIFT,
  DROP_PERIOD,
  FLAME_PERIOD,
  HEAD_LIFT,
  TORSO_LIFT,
  WOUND_BEAT,
  conditionCues,
  conditionMarks,
  cuePhase,
  figureCueMarks,
  hangFromBody,
  isDiscCue,
  placeFigureMark,
  type CueMark,
  type DiscCue,
  type FigureCue,
  type FigureMark,
} from "./body-conditions.js";
import { VIEW_SQUASH } from "./camera.js";

const CUES: readonly DiscCue[] = ["burning", "bleeding", "poisoned"];
const FIGURE_CUES: readonly FigureCue[] = [
  "deep-wound",
  "crippled",
  "blind",
  "dazed",
  "diseased",
  "weakened",
  "cracked-armor",
];

function flameTips(marks: readonly CueMark[]): number[] {
  return marks.map((mark) => (mark.kind === "flame" ? mark.points[2].y : Number.NaN));
}

function circle(mark: CueMark | undefined): Extract<CueMark, { kind: "drop" | "bubble" }> {
  if (mark === undefined || mark.kind === "flame") {
    throw new Error("not a drop or bubble");
  }
  return mark;
}

/** The cues for a body wearing `ids`, as the renderable carries them (#5283). */
const cuesOf = (ids: readonly string[]) =>
  conditionCues(ids.map((id) => ({ id, endsAt: null, durationSeconds: null })));

describe("conditionCues (#1138, #4661)", () => {
  it("maps each condition to its cue", () => {
    expect(cuesOf([])).toEqual([]);
    expect(cuesOf(["burning"])).toEqual(["burning"]);
    expect(cuesOf(["bleeding"])).toEqual(["bleeding"]);
    expect(cuesOf(["poison"])).toEqual(["poisoned"]);
    expect(cuesOf(["deep-wound"])).toEqual(["deep-wound"]);
    expect(cuesOf(["crippled"])).toEqual(["crippled"]);
    expect(cuesOf(["blind"])).toEqual(["blind"]);
    expect(cuesOf(["dazed"])).toEqual(["dazed"]);
    expect(cuesOf(["disease"])).toEqual(["diseased"]);
    expect(cuesOf(["weakness"])).toEqual(["weakened"]);
    expect(cuesOf(["cracked-armor"])).toEqual(["cracked-armor"]);
  });

  it("keeps the two first by priority", () => {
    const order = [
      "burning",
      "bleeding",
      "poison",
      "deep-wound",
      "crippled",
      "blind",
      "dazed",
      "disease",
      "weakness",
      "cracked-armor",
    ];
    const cues = order.map((id) => cuesOf([id])[0]);
    for (let i = 0; i + 1 < order.length; i += 1) {
      // Every pair, given in reverse, comes back in priority order.
      const pair = [order[i + 1] ?? "", order[i] ?? ""];
      expect(cuesOf(pair)).toEqual([cues[i], cues[i + 1]]);
    }
    expect(cuesOf([...order].reverse())).toEqual(["burning", "bleeding"]);
    expect(cuesOf(["cracked-armor", "weakness", "disease"])).toEqual(["diseased", "weakened"]);
    expect(cuesOf(["poison", "bleeding"])).toEqual(["bleeding", "poisoned"]);
  });

  it("draws burning, bleeding and poison round the disc, the rest on the figure", () => {
    expect(CUES.every(isDiscCue)).toBe(true);
    expect(FIGURE_CUES.some(isDiscCue)).toBe(false);
  });

  it("ignores conditions with no cue, hexes and unknown ids", () => {
    expect(cuesOf(["empathy"])).toEqual([]);
    expect(cuesOf(["no-such-status"])).toEqual([]);
  });
});

describe("cuePhase", () => {
  it("is stable per id, in [0, 1), and differs between ids", () => {
    expect(cuePhase("alice")).toBe(cuePhase("alice"));
    expect(cuePhase("alice")).not.toBe(cuePhase("bob"));
    for (const id of ["", "a", "alice", "dummy-3", "x".repeat(64)]) {
      expect(cuePhase(id)).toBeGreaterThanOrEqual(0);
      expect(cuePhase(id)).toBeLessThan(1);
    }
  });
});

describe("conditionMarks", () => {
  it("flickers three flames, and freezes them under reduced motion", () => {
    const now = flameTips(conditionMarks("burning", 14, 0, 0, false));
    const later = flameTips(conditionMarks("burning", 14, FLAME_PERIOD / 2, 0, false));
    expect(now).toHaveLength(3);
    expect(later).not.toEqual(now);
    const frozen = conditionMarks("burning", 14, 0, 0, true);
    expect(conditionMarks("burning", 14, 7.3, 0.6, true)).toEqual(frozen);
    // Tips at 4.5, 6 and 4.5 past the edge, the middle straight up.
    expect(flameTips(frozen)[1]).toBeCloseTo(-20);
  });

  it("drops one at a time, falling, then the next on the other side", () => {
    const [start] = conditionMarks("bleeding", 14, 0, 0, false);
    const [falling] = conditionMarks("bleeding", 14, DROP_PERIOD / 2, 0, false);
    const [next] = conditionMarks("bleeding", 14, DROP_PERIOD * 1.01, 0, false);
    expect(circle(falling).y).toBeGreaterThan(circle(start).y);
    expect(circle(falling).alpha).toBeLessThan(circle(start).alpha);
    expect(circle(next).y).toBeLessThan(circle(falling).y);
    expect(circle(next).x).toBe(-circle(start).x);
    expect(conditionMarks("bleeding", 14, 3.1, 0.2, true)).toEqual(
      conditionMarks("bleeding", 14, 0, 0, true),
    );
  });

  it("raises two bubbles, growing as they rise", () => {
    const now = conditionMarks("poisoned", 14, 0, 0, false);
    const later = conditionMarks("poisoned", 14, BUBBLE_PERIOD / 4, 0, false);
    expect(now).toHaveLength(2);
    expect(circle(later[0]).y).toBeLessThan(circle(now[0]).y);
    expect(circle(later[0]).radius).toBeGreaterThan(circle(now[0]).radius);
    expect(conditionMarks("poisoned", 14, 5, 0.9, true)).toEqual(
      conditionMarks("poisoned", 14, 0, 0, true),
    );
  });

  it("stays inside r + 6, moving or frozen", () => {
    for (const radius of [14, 10]) {
      const cap = radius + 6 + 1e-9;
      for (const cue of CUES) {
        for (const reducedMotion of [false, true]) {
          for (let t = 0; t < 2.4; t += 0.01) {
            for (const mark of conditionMarks(cue, radius, t, 0.37, reducedMotion)) {
              if (mark.kind === "flame") {
                for (const point of mark.points) {
                  expect(Math.hypot(point.x, point.y)).toBeLessThanOrEqual(cap);
                }
              } else if (mark.kind === "bubble") {
                expect(Math.hypot(mark.x, mark.y) + mark.radius).toBeLessThanOrEqual(cap);
              } else {
                // A drop stops at the bodies' outer limit, r + 6 below the centre.
                expect(mark.y + mark.radius).toBeLessThanOrEqual(cap);
              }
            }
          }
        }
      }
    }
  });
});

/** Where a mark's points hang, as a fraction of the figure's height: their mean lift. */
function lift(mark: FigureMark): number {
  return mark.points.reduce((sum, p) => sum + p.lift, 0) / mark.points.length;
}

const FRONT = Math.PI / 2;
const BACK = -Math.PI / 2;
const R = 14;
const TALL = 35;

describe("figureCueMarks (#4661)", () => {
  it("hangs each cue at its place on the figure", () => {
    const at = (cue: FigureCue, t = 0.1): readonly FigureMark[] =>
      figureCueMarks(cue, t, 0, false, true);
    for (const mark of at("blind")) {
      expect(lift(mark)).toBeCloseTo(HEAD_LIFT);
    }
    for (const mark of at("dazed")) {
      expect(lift(mark)).toBeCloseTo(CROWN_LIFT);
    }
    // The wound's stain and core on the torso, its drops below it.
    for (const mark of at("deep-wound")) {
      expect(lift(mark)).toBeLessThanOrEqual(TORSO_LIFT + 1e-9);
    }
    expect(
      at("deep-wound").filter((m) => Math.abs(lift(m) - TORSO_LIFT) < 1e-9).length,
    ).toBeGreaterThan(0);
    // The crack runs over the torso, collar to belt.
    const cracks = at("cracked-armor").filter((m) => m.shape === "crack");
    expect(cracks).toHaveLength(4);
    for (const mark of cracks) {
      expect(lift(mark)).toBeGreaterThan(0.4);
      expect(lift(mark)).toBeLessThan(0.75);
    }
    // Weakness at the weapon, its dull glow at the tip and flakes under it.
    for (const mark of at("weakened")) {
      expect(mark.anchor).toBe("weapon");
      expect(lift(mark)).toBeLessThanOrEqual(1);
    }
    // Dust on the ground at the feet, under the figure.
    for (const mark of at("crippled")) {
      expect(mark.depth).toBe("under");
      expect(lift(mark)).toBeLessThan(0.1);
    }
    // Disease from the hips to over the head.
    for (const mark of at("diseased")) {
      expect(lift(mark)).toBeGreaterThanOrEqual(0.3);
      expect(lift(mark)).toBeLessThanOrEqual(1.05);
    }
  });

  it("moves, and holds still under reduced motion", () => {
    for (const cue of FIGURE_CUES) {
      const still = figureCueMarks(cue, 0, 0, true, true);
      expect(figureCueMarks(cue, 3.7, 0.6, true, true)).toEqual(still);
    }
    for (const cue of ["blind", "dazed", "diseased", "weakened", "crippled"] as const) {
      expect(figureCueMarks(cue, 0.4, 0, false, true)).not.toEqual(
        figureCueMarks(cue, 0, 0, false, true),
      );
    }
    // Crippled dust only kicks up from a moving body, and not under reduced motion.
    expect(figureCueMarks("crippled", 0.2, 0, false, false)).toEqual([]);
    expect(figureCueMarks("crippled", 0.2, 0, true, true)).toEqual([]);
    expect(figureCueMarks("weakened", 0, 0, true, true)).toHaveLength(1);
  });

  it("keeps the crack and the wound the whole time, flashing and beating", () => {
    for (let t = 0; t < 3; t += 0.05) {
      const cracks = figureCueMarks("cracked-armor", t, 0, false, true);
      expect(cracks.filter((m) => m.shape === "crack")).toHaveLength(4);
      const wound = figureCueMarks("deep-wound", t, 0, false, true);
      expect(
        wound.filter((m) => m.colour === 0x7a1018 && Math.abs(lift(m) - TORSO_LIFT) < 1e-9),
      ).toHaveLength(2);
    }
    const flash = figureCueMarks("cracked-armor", 0, 0, false, true);
    const dull = figureCueMarks("cracked-armor", CRACK_PERIOD / 2, 0, false, true);
    expect(flash.some((m) => m.bright === true)).toBe(true);
    expect(dull.some((m) => m.bright === true)).toBe(false);
    // Chips fall on the flash.
    expect(flash.length).toBeGreaterThan(dull.length);
    const peak = figureCueMarks("deep-wound", WOUND_BEAT * 0.15, 0, false, true);
    const rest = figureCueMarks("deep-wound", WOUND_BEAT * 0.8, 0, false, true);
    // The halo past the silhouette at the beat's peak.
    expect(peak.length).toBeGreaterThan(rest.length);
  });
});

describe("placeFigureMark (#4661)", () => {
  const blindAt = (turn: number): FigureMark | undefined =>
    figureCueMarks("blind", turn, 0, false, true)[0];

  it("puts a circling cue behind the figure on the far half of its turn", () => {
    for (const cue of ["blind", "dazed"] as const) {
      const sides = new Set<boolean>();
      for (let t = 0; t < 2; t += 0.05) {
        for (const mark of figureCueMarks(cue, t, 0, false, true)) {
          const placed = placeFigureMark(mark, FRONT, R, TALL, 0);
          if (placed !== undefined) {
            sides.add(placed.behind);
            // Behind is up the screen from the axis, in front down it.
            const middle = placed.points.reduce((sum, p) => sum + p.y, 0) / placed.points.length;
            const towards = middle + lift(mark) * TALL;
            if (Math.abs(towards) > 1e-6) {
              expect(towards < 0).toBe(placed.behind);
            }
          }
        }
      }
      expect([...sides].sort()).toEqual([false, true]);
    }
    expect(blindAt(0)).toBeDefined();
  });

  it("lifts a body mark by its share of the figure's height, squashing its depth", () => {
    const mark: FigureMark = {
      shape: "blob",
      points: [{ x: 1, y: 0, lift: 0.5 }],
      anchor: "body",
      colour: 0,
      alpha: 1,
      depth: "over",
    };
    // Facing the camera, forward is down the screen.
    const front = placeFigureMark(mark, FRONT, R, TALL, 0)?.points[0];
    expect(front?.x).toBeCloseTo(0);
    expect(front?.y).toBeCloseTo(R * VIEW_SQUASH - 0.5 * TALL);
    // A weapon mark hangs from the tip: 1 at it, 0 on the ground under it.
    const flake = placeFigureMark(
      { ...mark, anchor: "weapon", points: [{ x: 0, y: 0, lift: 0.25 }] },
      FRONT,
      R,
      TALL,
      20,
    );
    expect(flake?.points[0]?.y).toBeCloseTo(15);
  });

  it("shows the wound and the crack on the side facing the camera", () => {
    for (const cue of ["deep-wound", "cracked-armor"] as const) {
      for (const facing of [FRONT, BACK, 0.4, 2.8, -1.1]) {
        const shown = figureCueMarks(cue, 0, 0, false, true)
          .map((mark) => placeFigureMark(mark, facing, R, TALL, 0))
          .filter((placed) => placed !== undefined);
        expect(shown.length).toBeGreaterThan(0);
        expect(shown.every((placed) => !placed.behind)).toBe(true);
      }
      // One plate of two at a time, front or back, and side on the chest.
      const all = figureCueMarks(cue, 0, 0, false, true);
      for (const facing of [FRONT, BACK, 0, Math.PI, 0.4, 2.8]) {
        const shown = all.filter((m) => placeFigureMark(m, facing, R, TALL, 0) !== undefined);
        expect(shown.length * 2).toBe(all.length);
      }
    }
  });

  it("hangs weakness from the torso of a body with no weapon tip", () => {
    for (const reduced of [false, true]) {
      const hung = figureCueMarks("weakened", 0.3, 0, reduced, true).map(hangFromBody);
      expect(hung.length).toBeGreaterThan(0);
      for (const mark of hung) {
        expect(mark.anchor).toBe("body");
        for (const p of mark.points) {
          expect(p.lift).toBeGreaterThanOrEqual(0);
          expect(p.lift).toBeLessThanOrEqual(TORSO_LIFT);
        }
        expect(placeFigureMark(mark, FRONT, R, TALL, 0)).toBeDefined();
      }
      // The dull patch sits on the torso.
      expect(hung[0]?.points[0]?.lift).toBeCloseTo(TORSO_LIFT);
    }
    // Body marks are left as they are.
    const wound = figureCueMarks("deep-wound", 0, 0, false, true);
    expect(wound.map(hangFromBody)).toEqual(wound);
  });
});
