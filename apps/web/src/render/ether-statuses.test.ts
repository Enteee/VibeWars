import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { COLUMN_RISE, ETHER_DEEP, ETHER_SILVER } from "./ether-vocab.js";
import { PRODIGY_BEADS, SASH_IDS, sashOwner, strungBeads, type SashId } from "./ether-statuses.js";
import { bodyArt, marks, onBody, type Mark } from "./signatures/test-support.js";
import type { OnBodyFrame } from "./skill-signatures.js";

const skillOf = (id: string): string => `elementalist.${id}`;
const GLYPHS = ["glyph-of-lesser-energy", "glyph-of-energy", "glyph-of-restoration"] as const;
const WORN = [...SASH_IDS, ...GLYPHS, "ether-prism"] as const;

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
