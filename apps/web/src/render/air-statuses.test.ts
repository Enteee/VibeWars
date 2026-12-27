import { describe, expect, it } from "vitest";
import { FORM_SCALE } from "./arena-snapshot.js";
import { signatureOf, type ImpactHit, type OnBodyFrame } from "./skill-signatures.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  strikeSent,
  blowOn,
  bodyArt,
  onBody,
  bodyShapes,
} from "./signatures/test-support.js";

const AIR_STATUSES = [
  "elementalist.windborne-speed",
  "elementalist.gust",
  "elementalist.storm-djinns-haste",
  "elementalist.glimmering-mark",
  "elementalist.lightning-surge",
  "elementalist.chilling-winds",
  "elementalist.glyph-of-swiftness",
] as const;

describe("Air Magic's enchantments, hexes and glyph (#5293)", () => {
  it("gives each of the seven a look of its own", () => {
    expect(new Set(AIR_STATUSES.map(bodyArt)).size).toBe(AIR_STATUSES.length);
  });

  it.each(AIR_STATUSES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(AIR_STATUSES)("%s: holds one still frame under reduced motion, moving or not", (id) => {
    const art = bodyArt(id);
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      const still = (clock: number): Shapes =>
        bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    }
  });

  it.each(AIR_STATUSES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of ways) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const xs =
              shape.name === "fillCircle" || shape.name === "strokeCircle"
                ? [cx - round, cx + round]
                : shape.args.filter((_, index) => index % 2 === 0);
            const ys =
              shape.name === "fillCircle" || shape.name === "strokeCircle"
                ? [cy - round, cy + round]
                : shape.args.filter((_, index) => index % 2 === 1);
            const what = `${id} r ${String(radius)} ${shape.name}`;
            expect(Math.min(...xs), what).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs), what).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys), what).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys), what).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });

  it("builds Lightning Surge's static toward the strike", () => {
    const art = bodyArt("elementalist.lightning-surge");
    const arcs = (clock: number): number =>
      bodyShapes(art, onBody(clock)).filter((shape) => shape.name === "strokePoints").length;
    expect(arcs(15.8)).toBeGreaterThan(arcs(10.1) * 2);
  });

  it("streams the ankle ribbons behind a moving body, and gives Gust's a violet edge", () => {
    const ribbons = (id: string, moving: OnBodyFrame["moving"]): Shapes =>
      bodyShapes(bodyArt(id), onBody(11, { moving })).filter(
        (shape) => shape.name === "strokePoints",
      );
    const right = ribbons("elementalist.windborne-speed", { x: 1, y: 0 });
    const ends = right.map((shape) => Math.min(...shape.args.filter((_, i) => i % 2 === 0)));
    expect(Math.min(...ends)).toBeLessThan(200 - 14);
    expect(ribbons("elementalist.gust", undefined).length).toBeGreaterThan(
      ribbons("elementalist.windborne-speed", undefined).length,
    );
  });

  it("centres the ankle ribbons on the feet, whichever way the body walks", () => {
    const roots = (moving: OnBodyFrame["moving"]): number[] =>
      [
        ...new Set(
          bodyShapes(bodyArt("elementalist.windborne-speed"), onBody(11, { moving }))
            .filter((shape) => shape.name === "strokePoints")
            .map((shape) => Math.round((shape.args[0] ?? 0) * 100) / 100),
        ),
      ].sort((a, b) => a - b);
    // Walking up or down mirrors the ribbons across the line of travel: centred, their roots land on the same columns.
    expect(roots({ x: 0, y: 1 })).toEqual(roots({ x: 0, y: -1 }));
    expect(roots({ x: 0, y: 1 })).toHaveLength(5);
  });

  it("crackles Storm Djinn's Haste only while its body moves", () => {
    const art = bodyArt("elementalist.storm-djinns-haste");
    const count = (moving: OnBodyFrame["moving"]): number =>
      bodyShapes(art, onBody(11, { moving })).length;
    expect(count({ x: 1, y: 0 })).toBeGreaterThan(count(undefined));
  });

  it("strikes with Lightning Surge as it ends, not as it goes on", () => {
    const art = signatureOf("elementalist.lightning-surge")?.impact;
    expect(art?.life(strike(0, { hits: [hit({ damage: 0 })] }))).toBe(0);
    expect(art?.life(strike(0, { hits: [hit({ damage: 60, knocked: true })] }))).toBeGreaterThan(0);
  });

  it("jumps Glimmering Mark's sparks to the adjacent foes each damage second", () => {
    const art = signatureOf("elementalist.glimmering-mark")?.impact;
    expect(art?.life(strike(0, { hits: [hit({ damage: 0 })] }))).toBe(0);
    const sparks = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.05, { hits }))).length;
    expect(sparks([hit(), hit({ at: { x: 330, y: 300 } })])).toBeGreaterThan(sparks([hit()]));
  });

  describe("Glimmering Mark declines a message it does not draw (#5935)", () => {
    const MARK = "elementalist.glimmering-mark";
    const paints = (hits: ImpactHit[]): boolean =>
      seen((painter) => signatureOf(MARK)?.impact?.paintAir(painter, strike(0.05, { hits })))
        .length > 0;

    it("declines a pulse on the marked foe alone, and the hex going on", () => {
      expect(paints([hit()])).toBe(false);
      expect(strikeSent(MARK, [blowOn("foe")])).toBeUndefined();
      expect(
        strikeSent(MARK, [
          { kind: "skill-used", casterId: "me", skillId: MARK, targetId: "foe" },
          {
            kind: "status-applied",
            targetId: "foe",
            statusId: "glimmering-mark",
            durationSeconds: 10,
          },
        ]),
      ).toBeUndefined();
    });

    it("takes a pulse that reaches another foe", () => {
      expect(paints([hit(), hit({ at: { x: 330, y: 300 } })])).toBe(true);
      const pulse = strikeSent(MARK, [blowOn("foe"), blowOn("beside")]);
      expect(pulse?.hits.map((struck) => struck.id)).toEqual(["foe", "beside"]);
    });
  });
});
