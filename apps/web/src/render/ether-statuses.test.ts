import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { COLUMN_RISE, ETHER_DEEP, ETHER_PUDDLE, ETHER_SILVER, GLYPH_OUTER } from "./ether-vocab.js";
import {
  ARC_SECONDS,
  GLYPH_END_SECONDS,
  NOTCH,
  PRODIGY_BEADS,
  SEALED_BAND,
  TICKS,
  SASH_IDS,
  sashOwner,
  strungBeads,
  type SashId,
} from "./ether-statuses.js";
import { bodyArt, marks, onBody, type Mark } from "./signatures/test-support.js";
import type { OnBodyFrame } from "./skill-signatures.js";

const skillOf = (id: string): string => `elementalist.${id}`;
const GLYPHS = ["glyph-of-lesser-energy", "glyph-of-energy", "glyph-of-restoration"] as const;
const STRUCTURES = [
  "glyph-of-concentration",
  "glyph-of-sacrifice",
  "glyph-of-renewal",
  "glyph-of-essence",
  "glyph-of-elemental-power",
] as const;
const WORN = [...SASH_IDS, ...GLYPHS, ...STRUCTURES, "ether-prism"] as const;

/** Every sash status `worn` paints on one body, in the scene's order, as one list of marks. */
function body(worn: readonly SashId[], at: Partial<OnBodyFrame> = {}): Mark[] {
  const sorted = [...worn].sort();
  return marks((painter) => {
    for (const id of sorted) {
      bodyArt(skillOf(id)).paintOver(painter, onBody(12, { worn: sorted, ...at }));
    }
  });
}

/** The ribbons in `drawn`: one dark step each, the line the sash keeps on pale floors. */
function ribbons(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "strokePoints" && mark.colour === ETHER_DEEP);
}

describe("the Ether sash (#5386)", () => {
  it.each([1, 2, 3, 4, 5, 6])("draws one ribbon for %i sash statuses", (count) => {
    const worn = SASH_IDS.filter((id) => id !== "master-of-magic").slice(0, Math.min(count, 5));
    const withMaster = count === 6 ? [...worn, "master-of-magic" as const] : worn;
    // Master's cross is its feature, a second ribbon on purpose.
    expect(ribbons(body(withMaster))).toHaveLength(count === 6 ? 2 : 1);
  });

  it("is Energy Boon's broad 3.4 px with it on, 2.2 px without", () => {
    const silver = (drawn: Mark[]): number[] =>
      drawn
        .filter((mark) => mark.name === "strokePoints" && mark.colour === ETHER_SILVER)
        .map((mark) => mark.width);
    expect(silver(body(["aura-of-restoration"]))).toEqual([2.2]);
    expect(silver(body(["aura-of-restoration", "energy-boon"]))).toEqual([3.4]);
    expect(silver(body(["energy-boon"]))).toEqual([3.4]);
  });

  it("hands the ribbon to the next status in paint order when its owner drops", () => {
    const worn = ["aura-of-restoration", "ether-renewal"] as const;
    expect(sashOwner(onBody(12, { worn }), "ether-renewal")).toBe("aura-of-restoration");
    expect(sashOwner(onBody(12, { worn: ["ether-renewal"] }), "ether-renewal")).toBe(
      "ether-renewal",
    );
    expect(ribbons(body(["ether-renewal"]))).toHaveLength(1);
    // A status always owns its own sash, listed or not.
    expect(sashOwner(onBody(12), "master-of-magic")).toBe("master-of-magic");
  });

  it("strings one bead per enchantment worn, Renewal counted, not the prism, at most 8", () => {
    expect(strungBeads(onBody(12, { worn: [] }))).toBe(1);
    expect(strungBeads(onBody(12, { worn: ["ether-renewal", "aura-of-restoration"] }))).toBe(2);
    expect(strungBeads(onBody(12, { worn: ["ether-renewal", "ether-prism"] }))).toBe(1);
    const many = [
      "aura-of-restoration",
      "elemental-attunement",
      "energy-boon",
      "ether-renewal",
      "master-of-magic",
      "armor-of-earth",
      "stone-sheath",
      "obsidian-flesh",
      "kinetic-armor",
      "armor-of-frost",
    ];
    expect(strungBeads(onBody(12, { worn: many }))).toBe(8);
  });

  it("stays inside r+6 with all five features on, the column apart", () => {
    const worn = [...SASH_IDS].filter((id) => id !== "ether-prodigy");
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const at = { x: 200, y: 300 };
        for (const mark of body(worn, { radius, tall })) {
          for (const point of mark.points) {
            expect(Math.abs(point.x - at.x)).toBeLessThanOrEqual(radius + 6);
            expect(point.y).toBeGreaterThanOrEqual(at.y - tall - radius - 6);
            expect(point.y).toBeLessThanOrEqual(at.y + radius + 6);
          }
        }
      }
    }
  });

  it("keeps Prodigy's column under the cast bar, so it never covers the name", () => {
    for (const tall of [14, 42]) {
      for (const clock of [10.1, 10.6, 11.3, 14]) {
        const drawn = marks((painter) =>
          bodyArt(skillOf("ether-prodigy")).paintOver(painter, onBody(clock, { tall })),
        );
        for (const point of drawn.flatMap((mark) => mark.points)) {
          expect(point.y).toBeGreaterThanOrEqual(300 - tall - COLUMN_RISE - 3);
          expect(point.y).toBeGreaterThan(300 - tall - 19);
        }
      }
    }
  });

  it("hangs Prodigy's beads under reduced motion, and lets them fall without", () => {
    const art = bodyArt(skillOf("ether-prodigy"));
    const at = (clock: number, reducedMotion: boolean): Mark[] =>
      marks((painter) => art.paintOver(painter, onBody(clock, { reducedMotion })));
    expect(at(11, true)).toEqual(at(13.3, true));
    expect(at(11, false)).not.toEqual(at(11.4, false));
    const beads = at(11, true).filter(
      (mark) => mark.name === "fillCircle" && mark.colour === ETHER_SILVER,
    );
    expect(beads).toHaveLength(PRODIGY_BEADS);
  });
});

describe("Ether's worn looks (#5386)", () => {
  it.each(WORN)("%s paints inside its bounds, its end too", (id) => {
    const art = bodyArt(skillOf(id));
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const tall of [radius, 3 * radius]) {
        const box = art.bounds(200, 300, tall, radius);
        for (const clock of [10, 10.1, 10.3, 12.5, 15.5]) {
          const frame = onBody(clock, { radius, tall, worn: [id] });
          const drawn = marks((painter) => {
            art.paintUnder(painter, frame);
            art.paintOver(painter, frame);
            art.end?.paint(painter, frame, 0.3);
            art.end?.paint(painter, frame, 0.8);
          });
          for (const point of drawn.flatMap((mark) => mark.points)) {
            expect(point.x, id).toBeGreaterThanOrEqual(box.left);
            expect(point.x, id).toBeLessThanOrEqual(box.right);
            expect(point.y, id).toBeGreaterThanOrEqual(box.top);
            expect(point.y, id).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it.each(WORN)("%s holds one still frame under reduced motion, and its end is gone", (id) => {
    const art = bodyArt(skillOf(id));
    const still = (clock: number): Mark[] =>
      marks((painter) => {
        const frame = onBody(clock, { reducedMotion: true, worn: [id] });
        art.paintUnder(painter, frame);
        art.paintOver(painter, frame);
      });
    expect(still(10.05).length).toBeGreaterThan(0);
    expect(still(10.05)).toEqual(still(14.2));
    const ended = marks((painter) =>
      art.end?.paint(painter, onBody(16, { reducedMotion: true }), 0.5),
    );
    expect(ended).toEqual([]);
  });

  it.each(GLYPHS)("%s lies under the body, and turns on the status clock", (id) => {
    const art = bodyArt(skillOf(id));
    const under = (clock: number): Mark[] =>
      marks((painter) => art.paintUnder(painter, onBody(clock)));
    expect(marks((painter) => art.paintOver(painter, onBody(12)))).toEqual([]);
    expect(under(12).length).toBeGreaterThan(0);
    expect(under(12)).not.toEqual(under(14));
  });

  it("tells the three glyphs apart by their marks", () => {
    const shapes = GLYPHS.map((id) =>
      marks((painter) => bodyArt(skillOf(id)).paintUnder(painter, onBody(12))).map(
        (mark) => `${mark.name}:${String(mark.colour)}`,
      ),
    );
    expect(new Set(shapes.map((list) => list.join())).size).toBe(3);
  });

  it("draws the glyph in from the centre over 0.6 s, its marks after", () => {
    const art = bodyArt(skillOf("glyph-of-energy"));
    const reach = (clock: number): number =>
      Math.max(
        ...marks((painter) => art.paintUnder(painter, onBody(clock)))
          .flatMap((mark) => mark.points)
          .map((point) => Math.abs(point.x - 200)),
      );
    expect(reach(10.05)).toBeLessThan(reach(10.3));
    expect(reach(10.3)).toBeLessThan(reach(10.7));
    const beads = (clock: number): number =>
      marks((painter) => art.paintUnder(painter, onBody(clock))).filter(
        (mark) => mark.name === "fillCircle",
      ).length;
    expect(beads(10.01)).toBe(0);
    expect(beads(12)).toBeGreaterThan(0);
  });
});

describe("the glyphs by their rings (Ether A)", () => {
  const under = (id: string, clock: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    marks((painter) => bodyArt(skillOf(id)).paintUnder(painter, onBody(clock, at)));
  const silver = (drawn: readonly Mark[], name: string): Mark[] =>
    drawn.filter((mark) => mark.name === name && mark.colour === ETHER_SILVER);
  const widths = (id: string): number[] =>
    silver(under(id, 12), "strokePoints").map((mark) => mark.width);
  /** How far out on the default body's feet ellipse a point lies, and at which angle. */
  const polar = (point: { x: number; y: number }): { out: number; angle: number } => {
    const x = (point.x - 200) / (14 * 1.25);
    const y = (point.y - 300) / (14 * 0.55);
    return { out: Math.hypot(x, y), angle: Math.atan2(y, x) };
  };
  const reach = (drawn: readonly Mark[]): number =>
    Math.max(...drawn.flatMap((mark) => mark.points).map((point) => Math.abs(point.x - 200)));
  const end = (id: string, seconds: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    marks((painter) =>
      bodyArt(skillOf(id)).end?.paint(painter, onBody(15, at), seconds / GLYPH_END_SECONDS),
    );
  /** What being spent adds to the end: the marks after the plain fade's. */
  const arc = (id: string, seconds: number): Mark[] =>
    end(id, seconds, { spentBy: skillOf(id) }).slice(end(id, seconds).length);

  it("seals Concentration in a 2.4 px band, nothing on it", () => {
    expect(widths("glyph-of-concentration")).toEqual([SEALED_BAND, 0.5]);
    const names = under("glyph-of-concentration", 12).map((mark) => mark.name);
    expect(new Set(names)).toEqual(new Set(["strokePoints"]));
  });

  it("opens Sacrifice's outer ring 50 degrees at the front, a bead on either end", () => {
    const drawn = under("glyph-of-sacrifice", 12, { reducedMotion: true });
    const [ring] = silver(drawn, "strokePoints");
    const off = (ring?.points ?? []).map((point) => Math.abs(polar(point).angle - Math.PI / 2));
    expect(Math.min(...off)).toBeCloseTo(NOTCH / 2, 5);
    expect((NOTCH * 180) / Math.PI).toBeCloseTo(50, 5);
    expect(silver(drawn, "fillCircle").map((mark) => mark.width)).toEqual([1.9, 1.9]);
  });

  it("rings Renewal three times, thinner inward", () => {
    expect(widths("glyph-of-renewal")).toEqual([1.3, 1, 0.8]);
    const outs = silver(under("glyph-of-renewal", 12), "strokePoints").map((mark) =>
      Math.max(...mark.points.map((point) => polar(point).out)),
    );
    for (const [index, out] of [1.08, 0.82, 0.56].entries()) {
      expect(outs[index]).toBeCloseTo(out, 5);
    }
  });

  it("fills Essence's floor grey under its rings, and no other glyph's", () => {
    const [outer, inner, ...rings] = under("glyph-of-essence", 12);
    expect(outer).toMatchObject({ name: "fillPoints", colour: ETHER_PUDDLE, alpha: 0.5 });
    expect(inner).toMatchObject({ name: "fillPoints", colour: ETHER_SILVER, alpha: 0.3 });
    expect(rings.every((mark) => mark.name === "strokePoints")).toBe(true);
    for (const id of [...GLYPHS, ...STRUCTURES].filter((each) => each !== "glyph-of-essence")) {
      expect(
        under(id, 12).filter((mark) => mark.name === "fillPoints"),
        id,
      ).toEqual([]);
    }
  });

  it("ticks Elemental Power ten times from first to last", () => {
    for (const clock of [11, 13, 15.9]) {
      const ticks = silver(under("glyph-of-elemental-power", clock), "lineBetween");
      expect(ticks).toHaveLength(TICKS);
      for (const tick of ticks) {
        const [from, to] = tick.points.map((point) => polar(point).out);
        expect(from).toBeCloseTo(GLYPH_OUTER, 5);
        expect(to).toBeCloseTo(0.62, 5);
      }
    }
  });

  it.each(STRUCTURES.filter((id) => id !== "glyph-of-concentration"))(
    "%s draws its rings in before its structure",
    (id) => {
      const early = under(id, 10.02);
      expect(early.length).toBeGreaterThan(0);
      expect(early.every((mark) => mark.name === "strokePoints")).toBe(true);
      expect(early.length).toBeLessThan(under(id, 12).length);
      expect(reach(early)).toBeLessThan(reach(under(id, 12)));
    },
  );

  it("turns the notch and the ticks on the status clock, and nothing else", () => {
    const turning = STRUCTURES.filter(
      (id) => JSON.stringify(under(id, 12)) !== JSON.stringify(under(id, 14)),
    );
    expect(turning).toEqual(["glyph-of-sacrifice", "glyph-of-elemental-power"]);
  });

  it.each(STRUCTURES)("%s spent runs the front arc from 8 to 22 px in 250 ms", (id) => {
    expect(reach(arc(id, 0))).toBeCloseTo(8, 5);
    expect(reach(arc(id, ARC_SECONDS / 2))).toBeCloseTo(15, 5);
    expect(reach(arc(id, ARC_SECONDS - 0.0001))).toBeCloseTo(22, 1);
    expect(arc(id, ARC_SECONDS + 0.001)).toEqual([]);
    const box = bodyArt(skillOf(id)).bounds(200, 300, 14, 14);
    for (const mark of [0, 0.1, 0.2499].flatMap((seconds) => arc(id, seconds))) {
      for (const point of mark.points) {
        // The half toward the viewer: never above the feet, so never over the legs.
        expect(point.y).toBeGreaterThanOrEqual(300 - 1e-9);
        expect(point.y + mark.width / 2).toBeLessThanOrEqual(box.bottom);
        expect(point.x - mark.width / 2).toBeGreaterThanOrEqual(box.left);
        expect(point.x + mark.width / 2).toBeLessThanOrEqual(box.right);
      }
    }
  });

  it.each(STRUCTURES)("%s flashes whichever skill spent it, and only fades unspent", (id) => {
    expect(end(id, 0.1, { spentBy: "elementalist.flare" })).toEqual(
      end(id, 0.1, { spentBy: skillOf(id) }),
    );
    const faded = end(id, 0.1);
    expect(faded).toHaveLength(under(id, 12).length);
    expect(Math.max(...faded.map((mark) => mark.alpha))).toBeLessThan(0.35);
  });

  it.each(GLYPHS)("%s keeps its plain fade when spent", (id) => {
    expect(arc(id, 0.1)).toEqual([]);
  });

  it.each(STRUCTURES)("%s spent holds a still arc at 16 px under reduced motion", (id) => {
    const still = (seconds: number): Mark[] =>
      end(id, seconds, { reducedMotion: true, spentBy: skillOf(id) });
    expect(reach(still(0))).toBeCloseTo(16, 5);
    expect(still(0)).toEqual(still(0.24));
    expect(still(0.26)).toEqual([]);
  });
});
