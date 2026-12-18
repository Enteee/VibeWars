import { AREA_ADJACENT, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { SMUDGE } from "./holy-bond.js";
import { SNAP_SECONDS, WIPE_SECONDS } from "./holy-cleanse.js";
import { BANKED_DARK } from "./holy-mend.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD } from "./holy-strikes.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  bodyShapes,
  fillRecorder,
  hit,
  marks,
  nearCaster,
  onBody,
  seen,
  strike,
  type Mark,
} from "./signatures/test-support.js";

/** The slice's twelve and their hooks (#5395). */
const HOOKS = {
  "monk.mend-condition": ["cast", "impact"],
  "monk.mend-ailment": ["cast", "impact"],
  "monk.dismiss-condition": ["cast", "impact"],
  "monk.mending-touch": ["cast", "impact"],
  "monk.restore-condition": ["cast", "impact"],
  "monk.draw-conditions": ["cast", "impact"],
  "monk.extinguish": ["cast", "impact"],
  "monk.convert-hexes": ["cast", "impact", "onBody"],
  "monk.divert-hexes": ["cast", "impact"],
  "monk.pacifism": ["cast", "onBody"],
  "monk.amity": ["cast", "impact", "onBody"],
  "monk.rebirth": ["cast", "impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
/** The single-target cleanses: they land their target when they only stripped it. */
const STRIPPING = [
  "monk.mend-condition",
  "monk.mend-ailment",
  "monk.dismiss-condition",
  "monk.mending-touch",
  "monk.restore-condition",
  "monk.draw-conditions",
  "monk.convert-hexes",
  "monk.divert-hexes",
] as const;
/** The cleanses that wipe conditions with a stroke. */
const WIPING = [
  "monk.mend-condition",
  "monk.mend-ailment",
  "monk.dismiss-condition",
  "monk.mending-touch",
  "monk.restore-condition",
  "monk.divert-hexes",
] as const;

/** The Monk beside its target: hand and feet. */
const MONK = { caster: { x: 260, y: 272 }, casterFeet: { x: 260, y: 300 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A cleanse `age` s after it landed on `hits`, its body's radius 14, the Monk beside. */
function land(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { radius: 14, ...MONK, hits, ...at });
}

function paint(id: string, frame: ImpactFrame): (painter: SignaturePainter) => void {
  const art = impactOf(id);
  return (painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  };
}

/** How many smudges are drawn: two of each smudge's four discs are the dark grey. */
function smudgesIn(id: string, frame: ImpactFrame): number {
  const painter = fillRecorder();
  paint(id, frame)(painter);
  return painter.fills.filter((fill) => fill.colour === SMUDGE && fill.alpha > 0.001).length / 2;
}

/** The horizontal span of every fill of `marks`, px. */
function spanOf(shapes: readonly Mark[]): number {
  const xs = shapes.flatMap((mark) => mark.points.map((point) => point.x));
  return Math.max(...xs) - Math.min(...xs);
}

/** Every point `shapes` touch, for bounds. */
function pointsOf(shapes: readonly Mark[]): Point[] {
  return shapes.flatMap((mark) => mark.points);
}

describe("Protection Prayers' cleanses, pacts and Rebirth (#5395)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]]);
    expect(signature.cast === HOLY_CAST).toBe(id !== "monk.rebirth");
    const asks = signature.impact?.emptyTarget === true;
    expect(asks).toBe((STRIPPING as readonly string[]).includes(id));
  });

  it.each(STRIPPING)("%s: paints nothing on a body it neither stripped nor healed", (id) => {
    for (const age of [0.05, 0.2, 0.5, 0.8]) {
      expect(seen(paint(id, land(age, [hit({ damage: 0 })])))).toEqual([]);
    }
  });

  it("wipes as many smudges as each cleanse takes, three at most", () => {
    const at = (removed: number, removedHexes = 0): ImpactFrame =>
      land(0.2, [hit({ damage: 0, removed, removedHexes })]);
    expect(smudgesIn("monk.mend-condition", at(3))).toBe(1);
    expect(smudgesIn("monk.mend-ailment", at(1))).toBe(1);
    expect(smudgesIn("monk.dismiss-condition", at(1))).toBe(1);
    expect(smudgesIn("monk.mending-touch", at(1))).toBe(1);
    expect(smudgesIn("monk.mending-touch", at(3))).toBe(2);
    expect(smudgesIn("monk.restore-condition", at(2))).toBe(2);
    expect(smudgesIn("monk.restore-condition", at(6))).toBe(3);
    expect(smudgesIn("monk.divert-hexes", at(4, 2))).toBe(2);
    expect(smudgesIn("monk.divert-hexes", at(2, 2))).toBe(0);
    expect(smudgesIn("monk.convert-hexes", at(2, 2))).toBe(0);
  });

  it.each(WIPING)("%s: the stroke stands over a clear shoulder under reduced motion", (id) => {
    const still = (age: number): Mark[] =>
      marks(paint(id, land(age, [hit({ damage: 0, removed: 1 })], { reducedMotion: true })));
    const shown = still(0.05);
    expect(
      smudgesIn(id, land(0.2, [hit({ damage: 0, removed: 1 })], { reducedMotion: true })),
    ).toBe(0);
    expect(shown.some((mark) => mark.name === "strokePoints")).toBe(true);
    expect(still(0.3)).toEqual(shown);
  });

  it("pours after the wipe by the ladder: twice as wide at 150 as at 70, and no pour without a heal", () => {
    const pour = (healedFor: number, healed = 1): Mark[] =>
      marks((painter) => {
        impactOf("monk.restore-condition").paintAir(
          painter,
          land(0.6, [hit({ damage: 0, removed: 1, healed, healedFor })]),
        );
      }).filter((mark) => mark.name === "fillPoints");
    expect(spanOf(pour(150)) / spanOf(pour(70))).toBeCloseTo(2, 1);
    expect(pour(0, 0)).toEqual([]);
    // It starts at 0.3 s and is over by the cleanse's 0.9 s.
    expect(
      marks((painter) => {
        impactOf("monk.restore-condition").paintAir(
          painter,
          land(0.25, [hit({ damage: 0, healed: 1, healedFor: 150 })]),
        );
      }).filter((mark) => mark.name === "fillPoints"),
    ).toEqual([]);
    expect(impactOf("monk.restore-condition").life(land(0, []))).toBe(WIPE_SECONDS);
    expect(seen(paint("monk.restore-condition", land(WIPE_SECONDS, [hit({ healed: 1 })])))).toEqual(
      [],
    );
  });

  it("gilds Convert Hexes' panes only on the body its armor went on", () => {
    const gold = (marked: boolean, reducedMotion = false): number => {
      const painter = fillRecorder();
      paint(
        "monk.convert-hexes",
        land(0.3, [hit({ damage: 0, removed: 2, removedHexes: 2, marked })], { reducedMotion }),
      )(painter);
      return painter.fills.filter((fill) => fill.colour === HOLY_GOLD && fill.alpha > 0.001).length;
    };
    expect(gold(true)).toBe(2);
    expect(gold(false)).toBe(0);
    expect(gold(true, true)).toBe(2);
  });

  it("wears Convert Hexes' one tile inside the rim, and fades it out", () => {
    const art = bodyArt("monk.convert-hexes");
    const frame = onBody(12);
    const tile = pointsOf(marks((painter) => art.paintOver(painter, frame)));
    expect(tile.length).toBeGreaterThan(0);
    for (const point of tile) {
      // Centred 1.5 px inside the rim, its corners at most a hair past it.
      expect(Math.hypot(point.x - frame.at.x, point.y - frame.at.y)).toBeLessThan(frame.radius + 1);
    }
    expect(art.end?.seconds).toBe(0.4);
  });

  it.each(["monk.pacifism", "monk.amity"])(
    "%s: binds the weapon hand inside r+6 from its first frame, and snaps at its end",
    (id) => {
      const art = bodyArt(id);
      const first = onBody(10);
      const bound = marks((painter) => art.paintOver(painter, first));
      expect(bound.length).toBeGreaterThan(0);
      for (const point of pointsOf(bound)) {
        expect(Math.abs(point.x - first.at.x)).toBeLessThanOrEqual(first.radius + 6);
      }
      expect(marks((painter) => art.paintOver(painter, onBody(15)))).toEqual(bound);
      expect(art.end?.seconds).toBe(SNAP_SECONDS);
      const snap = (t: number, reducedMotion = false): Mark[] =>
        marks((painter) => art.end?.paint(painter, onBody(16, { reducedMotion }), t));
      expect(snap(0.5).filter((mark) => mark.name === "strokePoints").length).toBeGreaterThan(0);
      expect(snap(0.2, true)).toEqual(snap(0.8, true));
    },
  );

  it("runs Amity's adjacent ring out to 40 u by 0.3 s, gone by 0.5 s", () => {
    const ring = (age: number): Mark[] =>
      marks((painter) => {
        impactOf("monk.amity").paintGround(painter, land(age, []));
      });
    expect(spanOf(ring(0.3)) / 2).toBeCloseTo(AREA_ADJACENT, 0);
    expect(spanOf(ring(0.1)) / 2).toBeLessThan(AREA_ADJACENT);
    expect(seen((painter) => impactOf("monk.amity").paintGround(painter, land(0.5, [])))).toEqual(
      [],
    );
  });

  describe("Draw Conditions", () => {
    const ally = hit({ at: { x: 340, y: 300 }, damage: 0, removed: 2 });
    const monk = hit({ at: MONK.casterFeet, damage: 0, healed: 1, healedFor: 44 });
    const threads = (frame: ImpactFrame): Mark[] =>
      marks(paint("monk.draw-conditions", frame)).filter(
        (mark) => mark.name === "strokePoints" && mark.colour === SMUDGE,
      );

    it("runs one thread per smudge to the Monk, and none with the Monk out of view", () => {
      expect(threads(land(0.15, [ally, monk]))).toHaveLength(2);
      expect(
        threads(land(0.15, [ally, monk], { caster: undefined, casterFeet: undefined })),
      ).toEqual([]);
      expect(
        smudgesIn(
          "monk.draw-conditions",
          land(0.15, [ally], { caster: undefined, casterFeet: undefined }),
        ),
      ).toBe(2);
    });

    it("blooms the Monk's gain after the draw, and stands the thread 300 ms under reduced motion", () => {
      const blooms = (age: number): number =>
        marks(paint("monk.draw-conditions", land(age, [ally, monk]))).filter(
          (mark) => mark.name === "fillCircle" && mark.colour === HOLY_CORE,
        ).length;
      expect(blooms(0.5)).toBeGreaterThan(blooms(0.1));
      expect(threads(land(0.1, [ally, monk], { reducedMotion: true }))).toEqual(
        threads(land(0.25, [ally, monk], { reducedMotion: true })),
      );
      expect(threads(land(0.31, [ally, monk], { reducedMotion: true }))).toEqual([]);
    });
  });

  describe("Extinguish", () => {
    const burning = hit({
      at: { x: 420, y: 300 },
      damage: 0,
      removed: 1,
      healed: 1,
      healedFor: 82,
    });

    it("plays the spill alone on a party with no Burning", () => {
      expect(smudgesIn("monk.extinguish", land(0.5, []))).toBe(0);
      expect(
        seen((painter) => impactOf("monk.extinguish").paintGround(painter, land(0.3, []))),
      ).not.toEqual([]);
    });

    it("wipes the ember on each body it healed once the spill reaches it", () => {
      const orange = (age: number): number => {
        const painter = fillRecorder();
        paint("monk.extinguish", land(age, [burning]))(painter);
        return painter.fills.filter((fill) => fill.colour === 0xe0883a && fill.alpha > 0.001)
          .length;
      };
      expect(orange(0.05)).toBe(0);
      expect(orange(0.4)).toBeGreaterThan(0);
      expect(impactOf("monk.extinguish").life(land(0, [burning]))).toBeGreaterThan(WIPE_SECONDS);
    });
  });

  describe("Rebirth", () => {
    const risen = hit({ at: { x: 280, y: 300 }, damage: 0, raised: true });

    it("stands the rise on the raised body and opens the hollow at the Monk's heart", () => {
      const painter = fillRecorder();
      paint("monk.rebirth", land(0.4, [risen]))(painter);
      expect(painter.fills.some((fill) => fill.colour === BANKED_DARK)).toBe(true);
      const plain = fillRecorder();
      paint(
        "monk.rebirth",
        land(0.4, [risen], { caster: undefined, casterFeet: undefined }),
      )(plain);
      expect(plain.fills.some((fill) => fill.colour === BANKED_DARK)).toBe(false);
      expect(plain.fills.length).toBeGreaterThan(0);
    });

    it("draws the hollow on every land, raised or not, for its 1 s", () => {
      const dark = (age: number): boolean => {
        const painter = fillRecorder();
        paint("monk.rebirth", land(age, []))(painter);
        return painter.fills.some((fill) => fill.colour === BANKED_DARK && fill.alpha > 0.001);
      };
      expect(dark(0.5)).toBe(true);
      expect(dark(1)).toBe(false);
    });
  });

  it.each(SLICE.filter((id) => signatureOf(id)?.impact !== undefined))(
    "%s: paints inside its bounds",
    (id) => {
      const art = impactOf(id);
      const hits = [
        hit({
          at: { x: 330, y: 300 },
          damage: 0,
          removed: 3,
          removedHexes: 1,
          healed: 1,
          healedFor: 150,
          marked: true,
        }),
        hit({ at: MONK.casterFeet, damage: 0, healed: 1, healedFor: 60, raised: true }),
      ];
      for (const age of [0.05, 0.2, 0.4, 0.7, 1]) {
        const frame = land(age, hits);
        const box = art.bounds(frame.at.x, frame.at.y, frame.radius);
        for (const point of pointsOf(marks(paint(id, frame)))) {
          expect(point.x, `${id} at ${String(age)}`).toBeGreaterThanOrEqual(box.left);
          expect(point.x).toBeLessThanOrEqual(box.right);
          expect(point.y).toBeGreaterThanOrEqual(box.top);
          expect(point.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    },
  );

  it.each(["monk.convert-hexes", "monk.pacifism"])("%s: its worn look fits its bounds", (id) => {
    const art = bodyArt(id);
    const frame = onBody(12);
    const box = art.bounds(frame.at.x, frame.at.y, frame.tall, frame.radius);
    const shapes = [
      ...marks((painter) => art.paintOver(painter, frame)),
      ...marks((painter) => art.end?.paint(painter, frame, 0.99)),
    ];
    for (const point of pointsOf(shapes)) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
    }
    expect(bodyShapes(art, frame).length).toBeGreaterThan(0);
  });

  it("monk.draw-conditions: its casterBounds hold the thread's end and the Monk's smudges, the ally a screen off (#5403)", () => {
    const art = impactOf("monk.draw-conditions");
    const hits = [
      hit({ at: { x: 1400, y: 300 }, damage: 0, removed: 3 }),
      hit({ at: MONK.casterFeet, damage: 0, healed: 1, healedFor: 60 }),
    ];
    for (const age of [0.05, 0.2, 0.3, 0.4, 0.6]) {
      const { near, outside } = nearCaster(art, land(age, hits), 60);
      expect(near, String(age)).toBeGreaterThan(0);
      expect(outside, String(age)).toEqual([]);
    }
  });
});
