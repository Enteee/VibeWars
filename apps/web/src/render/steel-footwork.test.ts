import { describe, expect, it } from "vitest";
import { onBodyOf, signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import { bodyArt, marks, onBody, statusOf, type Mark } from "./signatures/test-support.js";
import { FLETCH, OVER_HEAD } from "./steel-arrows.js";
import { FADE_SECONDS, SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, IRON } from "./steel-vocab.js";

const STANCES = [
  "ranger.lightning-reflexes",
  "ranger.escape",
  "ranger.dodge",
  "ranger.zojuns-haste",
  "ranger.trappers-speed",
] as const;

/** test-support's body: feet at 200, 300, radius 14, 14 tall. */
const FEET = { x: 200, y: 300 };
const TOP = FEET.y - 14 - OVER_HEAD;
const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
/** Worn 2 s in, past the take. */
const WORN = 12;

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, t));
}

/** The vanes: each one green feather. */
function vanes(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.name === "fillPoints" && mark.colour === FLETCH);
}

/** A vane's base to its tip: the feather is base, belly, tip, belly. */
function wayOf(vane: Mark): Point {
  const [base, , tip] = vane.points;
  if (base === undefined || tip === undefined) {
    throw new Error("not a vane");
  }
  const long = Math.hypot(tip.x - base.x, tip.y - base.y);
  return { x: (tip.x - base.x) / long, y: (tip.y - base.y) / long };
}

/** A vane's middle, off the feet. */
function centreOf(vane: Mark): Point {
  const [base, , tip] = vane.points;
  if (base === undefined || tip === undefined) {
    throw new Error("not a vane");
  }
  return { x: (base.x + tip.x) / 2 - FEET.x, y: (base.y + tip.y) / 2 - FEET.y };
}

const dot = (a: Point, b: Point): number => a.x * b.x + a.y * b.y;

/** The vanes ahead of the feet along `facing`, and those behind. */
function ahead(painted: readonly Mark[], facing: Point): Mark[] {
  return vanes(painted).filter((vane) => dot(centreOf(vane), facing) > 0);
}
function behind(painted: readonly Mark[], facing: Point): Mark[] {
  return vanes(painted).filter((vane) => dot(centreOf(vane), facing) < 0);
}

describe("the Ranger's footwork (#5532)", () => {
  it("are each onBody for its own status with an end, and no cast, shot or strike", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.projectile, id).toBeUndefined();
      expect(signature?.impact, id).toBeUndefined();
      const status = statusOf(id);
      expect(status).toBe(id.slice("ranger.".length));
      expect(onBodyOf(status)).toEqual({ skillId: id, art: signature?.onBody });
    }
  });

  it("fan five vanes and half-fan three toward `facing`, at every facing, up-screen too", () => {
    const fans: Record<string, number> = {
      "ranger.lightning-reflexes": 5,
      "ranger.escape": 5,
      "ranger.dodge": 3,
      "ranger.zojuns-haste": 3,
      "ranger.trappers-speed": 0,
    };
    for (const id of STANCES) {
      for (const facing of FACINGS) {
        const front = ahead(worn(id, onBody(WORN, { facing })), facing);
        expect(front, `${id} ${JSON.stringify(facing)}`).toHaveLength(fans[id] ?? -1);
      }
    }
    // Facing up, the fan's middle vane points straight up-screen: no slide.
    const up = { x: 0, y: -1 };
    const fan = ahead(worn("ranger.lightning-reflexes", onBody(WORN, { facing: up })), up);
    expect(fan.some((vane) => Math.abs(wayOf(vane).x) < 1e-9 && wayOf(vane).y < 0)).toBe(true);
  });

  it("spread the full fan wider than the half fan, its outer vanes shorter", () => {
    const facing = { x: 1, y: 0 };
    const spread = (id: string) => {
      const angles = ahead(worn(id, onBody(WORN)), facing).map((vane) =>
        Math.atan2(wayOf(vane).y, wayOf(vane).x),
      );
      return Math.max(...angles) - Math.min(...angles);
    };
    expect(spread("ranger.lightning-reflexes")).toBeCloseTo(2.4, 6);
    expect(spread("ranger.dodge")).toBeCloseTo(1.1, 6);
    const longOf = (vane: Mark) => {
      const [base, , tip] = vane.points;
      return Math.hypot((tip?.x ?? 0) - (base?.x ?? 0), (tip?.y ?? 0) - (base?.y ?? 0));
    };
    const lengths = ahead(worn("ranger.lightning-reflexes", onBody(WORN)), facing).map(longOf);
    expect(Math.max(...lengths)).toBeGreaterThan(Math.min(...lengths));
    expect(lengths[0]).toBeCloseTo(lengths[4] ?? 0, 6);
    expect(lengths[2]).toBe(Math.max(...lengths));
  });

  it("wake along `moving`: Escape's two streaming, one folded standing", () => {
    const facing = { x: 1, y: 0 };
    for (const moving of FACINGS) {
      const wake = behind(worn("ranger.escape", onBody(WORN, { facing: moving, moving })), moving);
      expect(wake, JSON.stringify(moving)).toHaveLength(2);
      for (const vane of wake) {
        expect(dot(wayOf(vane), moving)).toBeCloseTo(-1, 6);
      }
    }
    expect(behind(worn("ranger.escape", onBody(WORN)), facing)).toHaveLength(1);
  });

  it("step aside on Dodge's wake and run straight on Zojun's Haste's", () => {
    const moving = { x: -1, y: 0 };
    const frame = onBody(WORN, { facing: moving, moving });
    const sidestep = behind(worn("ranger.dodge", frame), moving).map(wayOf);
    expect(sidestep).toHaveLength(2);
    const [a, b] = sidestep;
    expect(Math.acos(dot(a ?? moving, b ?? moving))).toBeCloseTo(1.1, 6);
    const run = behind(worn("ranger.zojuns-haste", frame), moving).map(wayOf);
    expect(run).toHaveLength(3);
    for (const way of run) {
      expect(dot(way, moving)).toBeCloseTo(-1, 6);
    }
    // Standing, the twins are kin: both one folded vane behind.
    expect(behind(worn("ranger.dodge", onBody(WORN)), { x: 1, y: 0 })).toHaveLength(1);
    expect(behind(worn("ranger.zojuns-haste", onBody(WORN)), { x: 1, y: 0 })).toHaveLength(1);
  });

  it("draw no wake on Lightning Reflexes or Trapper's Speed, moving or standing", () => {
    for (const id of ["ranger.lightning-reflexes", "ranger.trappers-speed"]) {
      const standing = worn(id, onBody(WORN));
      const moving = worn(id, onBody(WORN, { moving: { x: 0, y: -1 } }));
      expect(moving, id).toEqual(standing);
    }
  });

  it("lash Trapper's Speed's two vanes crossed under an iron knot at the back", () => {
    for (const facing of FACINGS) {
      const painted = worn("ranger.trappers-speed", onBody(WORN, { facing }));
      const lashing = vanes(painted);
      expect(lashing).toHaveLength(2);
      expect(behind(painted, facing)).toHaveLength(2);
      const [a, b] = lashing.map(wayOf);
      expect(Math.acos(dot(a ?? facing, b ?? facing))).toBeCloseTo(2.1, 6);
      expect(painted.some((mark) => mark.name === "fillCircle" && mark.colour === IRON)).toBe(true);
    }
  });

  it("gild the quills of Escape alone", () => {
    for (const id of STANCES) {
      for (const moving of [undefined, { x: 0, y: -1 }]) {
        const gold = worn(id, onBody(WORN, { moving })).some((mark) => mark.colour === ELITE_GOLD);
        expect(gold, id).toBe(id === "ranger.escape");
      }
    }
  });

  it("shed on a swing or an attack skill: the mark slides off along `facing` and two vanes tumble", () => {
    const facing = { x: 1, y: 0 };
    for (const id of STANCES) {
      const count = vanes(worn(id, onBody(WORN))).length;
      const fade = ending(id, onBody(WORN), 0.5);
      expect(vanes(fade), id).toHaveLength(count);
      for (const spent of [{ endedBySwing: true }, { spentBy: "ranger.savage-shot" }]) {
        const shed = ending(id, onBody(WORN, spent), 0.5);
        expect(vanes(shed), id).toHaveLength(count + 2);
        const slid = (painted: Mark[]) =>
          vanes(painted)
            .slice(0, count)
            .reduce((sum, vane) => sum + dot(centreOf(vane), facing), 0) / count;
        expect(slid(shed) - slid(fade), id).toBeGreaterThan(2);
        // Over within 250 ms of the 300 ms end.
        expect(ending(id, onBody(WORN, spent), (SPEND_SECONDS + 0.01) / FADE_SECONDS)).toEqual([]);
      }
    }
  });

  it("fade in place when the time, a new stance or a strip ended it", () => {
    for (const id of STANCES) {
      const still = vanes(worn(id, onBody(WORN)));
      const fade = vanes(ending(id, onBody(WORN), 0.25));
      expect(fade.map((vane) => vane.points)).toEqual(still.map((vane) => vane.points));
      expect(fade.every((vane) => Math.abs(vane.alpha - 0.75) < 1e-9)).toBe(true);
    }
  });

  it("take with the Warrior's ring, cut under reduced motion", () => {
    const ring = (id: string, at: Partial<OnBodyFrame>) =>
      marks((painter) => bodyArt(id).paintOver(painter, onBody(10 + TAKEN_SECONDS / 2, at))).filter(
        (mark) => mark.name === "strokeCircle",
      );
    const warrior = ring("warrior.sprint", {});
    expect(warrior).toHaveLength(1);
    for (const id of STANCES) {
      expect(ring(id, {}), id).toEqual(warrior);
      expect(ring(id, { reducedMotion: true }), id).toEqual([]);
      expect(ring(id, { startedAt: 10 - TAKEN_SECONDS }), id).toEqual([]);
    }
  });

  it("keep every mark, wake and shed inside its bounds and under the bar line", () => {
    for (const id of STANCES) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 14, 14);
      for (const facing of FACINGS) {
        for (const moving of [undefined, facing, { x: -facing.y, y: facing.x }]) {
          for (const spent of [{}, { endedBySwing: true }]) {
            const frame = onBody(10.05, { facing, moving, ...spent });
            const painted = [
              ...worn(id, frame),
              ...[0, 0.3, 0.6, 0.83].flatMap((t) => ending(id, frame, t)),
              ...ending(id, { ...frame, reducedMotion: true }, 0.5),
            ];
            expect(painted.length).toBeGreaterThan(0);
            for (const p of painted.flatMap((mark) => mark.points)) {
              const where = `${id} ${JSON.stringify(facing)} ${JSON.stringify(p)}`;
              expect(p.y, where).toBeGreaterThanOrEqual(TOP - 1e-9);
              expect(p.x, where).toBeGreaterThanOrEqual(box.left);
              expect(p.x, where).toBeLessThanOrEqual(box.right);
              expect(p.y, where).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    }
  });

  it("hold the shed still under reduced motion, a third off with the loose vanes apart, and skip the fade", () => {
    for (const id of STANCES) {
      const frame = onBody(WORN, { reducedMotion: true, endedBySwing: true });
      const first = ending(id, frame, 0.05);
      expect(vanes(first).length, id).toBe(vanes(worn(id, onBody(WORN))).length + 2);
      expect(ending(id, frame, 0.95), id).toEqual(first);
      expect(ending(id, onBody(WORN, { reducedMotion: true }), 0.5), id).toEqual([]);
    }
  });

  it("keep the wake's two states under reduced motion", () => {
    const moving = { x: 0, y: -1 };
    const frame = onBody(WORN, { reducedMotion: true, facing: moving, moving });
    expect(behind(worn("ranger.escape", frame), moving)).toHaveLength(2);
    expect(
      behind(worn("ranger.escape", onBody(WORN, { reducedMotion: true })), { x: 1, y: 0 }),
    ).toHaveLength(1);
  });
});
