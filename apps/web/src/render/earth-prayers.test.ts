import { AREA_ADJACENT, AREA_NEARBY, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  FORM_SECONDS,
  HEM_FROM,
  HEM_IN,
  HEM_TO,
  hemOwner,
  LANDING_SECONDS,
  RING_FADE,
  RING_SECONDS,
} from "./earth-prayers.js";
import { OBSIDIAN, OBSIDIAN_GLINT, OBSIDIAN_MID } from "./earth-strikes.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { SAND_GRAIN, SAND_SHADE } from "./steel-scythes.js";
import { headAt } from "./steel-vocab.js";

const EBON = "ebon-dust-aura";
const SANCTITY = "armor-of-sanctity";
/** The six whose ring runs to nearby. */
const NEARBY = [
  "staggering-force",
  "dust-cloak",
  "aura-of-thorns",
  "mirage-cloak",
  "veil-of-thorns",
  EBON,
] as const;
const SEVEN = [...NEARBY, SANCTITY] as const;
const skillOf = (status: string): string => `dervish.${status}`;

const FEET: Point = { x: 200, y: 300 };
const FOE: Point = { x: 250, y: 300 };
const R = ACTOR_RADIUS;
const outOf = (from: Point, p: Point): number => Math.hypot(p.x - from.x, p.y - from.y);
const facesOf = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === colour);

/** `status`'s look on test-support's body, long formed, worn with `others`. */
function wearing(
  status: string,
  others: readonly string[] = [],
  at: Partial<OnBodyFrame> = {},
): OnBodyFrame {
  return onBody(12, { statusId: status, worn: [status, ...others].sort(), ...at });
}
const under = (frame: OnBodyFrame): Mark[] =>
  marks((painter) => {
    bodyArt(skillOf(frame.statusId)).paintUnder(painter, frame);
  });
const over = (frame: OnBodyFrame): Mark[] =>
  marks((painter) => {
    bodyArt(skillOf(frame.statusId)).paintOver(painter, frame);
  });
const ended = (frame: OnBodyFrame, t: number): Mark[] =>
  marks((painter) => bodyArt(skillOf(frame.statusId)).end?.paint(painter, frame, t));

function impactOf(status: string): ImpactArt {
  const art = signatureOf(skillOf(status))?.impact;
  if (art === undefined) {
    throw new Error(`${status} has no impact`);
  }
  return art;
}
/** She at `FEET`, marked by her own cast, and a foe at `FOE`. */
function casting(status: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, {
    at: FEET,
    casterFeet: FEET,
    casterApplied: [status],
    hits: [hit({ at: FEET, marked: true, damage: 0 }), hit({ at: FOE })],
    ...at,
  });
}
const ground = (status: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(status).paintGround(painter, frame);
  });
const air = (status: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(status).paintAir(painter, frame);
  });
/** The ring's radius round `FEET`: its shade line's. */
function ringOut(painted: readonly Mark[]): number {
  const line = painted.find((mark) => mark.name === "strokeCircle");
  if (line === undefined) {
    throw new Error("no ring");
  }
  return outOf(FEET, line.points[0] ?? FEET);
}

describe("the dust worn (C1) (#5994)", () => {
  it("are seven flash enchantments of Earth Prayers, each an impact and an onBody", () => {
    for (const status of SEVEN) {
      const skill = getSkill(skillOf(status));
      expect(skill?.attributeId, status).toBe("dervish.earth-prayers");
      expect(skill?.elite, status).toBe(status === EBON);
      expect(statusOf(skillOf(status)), status).toBe(status);
      expect(Object.keys(signatureOf(skillOf(status)) ?? {}).sort(), status).toEqual([
        "impact",
        "onBody",
      ]);
    }
  });

  it("hang one hem on a body: the first worn draws it, under every sign", () => {
    const worn = ["armor-of-earth", ...SEVEN].sort();
    expect(hemOwner(worn)).toBe(SANCTITY);
    expect(hemOwner(["armor-of-earth", "veil-of-thorns"])).toBe("veil-of-thorns");
    expect(hemOwner(["armor-of-earth"])).toBeUndefined();
    // Five black lobes and its own seven scales from the owner, not one from the other six.
    const lobes = SEVEN.map((status) => facesOf(over(wearing(status, worn)), OBSIDIAN_MID).length);
    expect(lobes).toEqual(SEVEN.map((status) => (status === SANCTITY ? 5 + 7 : 0)));
  });

  it("is sand, and black exactly while Ebon Dust Aura is worn, whoever draws it", () => {
    expect(facesOf(over(wearing("dust-cloak")), SAND_GRAIN)).toHaveLength(5);
    expect(facesOf(over(wearing("dust-cloak")), OBSIDIAN_MID)).toEqual([]);
    expect(facesOf(over(wearing("dust-cloak", [EBON])), OBSIDIAN_MID)).toHaveLength(5);
    expect(facesOf(over(wearing("dust-cloak", [EBON])), SAND_GRAIN)).toEqual([]);
    expect(facesOf(over(wearing(EBON)), OBSIDIAN_MID)).toHaveLength(5);
  });

  it("stays black under the scales and the cracks laid over it", () => {
    // It draws the hem too: five lobes and its seven scales.
    const scales = (others: readonly string[], colour: number) =>
      facesOf(over(wearing(SANCTITY, others)), colour).length;
    expect(scales([], SAND_GRAIN)).toBe(5 + 7);
    expect(scales([EBON], SAND_GRAIN)).toBe(0);
    expect(scales([EBON], OBSIDIAN_MID)).toBe(5 + 7);
    const cracks = (others: readonly string[]) =>
      over(wearing("staggering-force", ["dust-cloak", ...others])).map(({ colour }) => colour);
    expect(cracks([])).not.toContain(OBSIDIAN_GLINT);
    expect(cracks([EBON])).toContain(OBSIDIAN_GLINT);
    expect(cracks([EBON])).toHaveLength(cracks([]).length);
  });

  it("lies on the south arc, from about 0.68 r to the rim", () => {
    for (const lobe of facesOf(over(wearing("dust-cloak")), SAND_GRAIN)) {
      const mid = {
        x: lobe.points.reduce((sum, p) => sum + p.x, 0) / lobe.points.length,
        y: lobe.points.reduce((sum, p) => sum + p.y, 0) / lobe.points.length,
      };
      const angle = Math.atan2(mid.y - FEET.y, mid.x - FEET.x);
      expect(angle).toBeGreaterThan(HEM_FROM);
      expect(angle).toBeLessThan(HEM_TO);
      for (const point of lobe.points) {
        expect(outOf(FEET, point)).toBeGreaterThan(HEM_IN * R - 1);
        expect(outOf(FEET, point)).toBeLessThan(R + 1.5);
      }
    }
  });

  it("gives each its own sign in its own place, nothing past r + 6", () => {
    const signs = SEVEN.map((status) => {
      // Another owns the hem, so what is left is the sign.
      const owner = status === SANCTITY ? "aura-of-thorns" : SANCTITY;
      const hemless = wearing(status, [], { worn: [owner, status] });
      return { status, under: under(hemless), over: over(hemless) };
    });
    for (const sign of signs) {
      for (const point of [...sign.under, ...sign.over].flatMap(inkOf)) {
        expect(outOf(FEET, point), sign.status).toBeLessThan(R + 6.5);
      }
      const below = sign.status === "mirage-cloak" || sign.status === "aura-of-thorns";
      expect(sign.under.length > 0, sign.status).toBe(below);
      expect(sign.over.length > 0, sign.status).toBe(!below && sign.status !== EBON);
    }
    const reach = (status: string): number[] =>
      signs
        .filter((sign) => sign.status === status)
        .flatMap((sign) => [...sign.under, ...sign.over])
        .flatMap((mark) => mark.points.map((p) => outOf(FEET, p)));
    expect(Math.max(...reach("dust-cloak"))).toBeLessThan(0.65 * R + 2);
    expect(Math.max(...reach("veil-of-thorns"))).toBeLessThan(R + 0.5);
    expect(Math.max(...reach("aura-of-thorns"))).toBeGreaterThan(R + 5);
  });

  it("forms over 400 ms, and is whole renewed, still, or over another's hem", () => {
    const inkAt = (at: Partial<OnBodyFrame>): number =>
      Math.max(
        0,
        ...over(wearing("mirage-cloak", [], { clock: 10 + FORM_SECONDS / 2, ...at }))
          .filter((mark) => mark.name === "fillPoints")
          .map((mark) => outOf(mark.points[0] ?? FEET, mark.points[4] ?? FEET)),
      );
    const lobes = (at: Partial<OnBodyFrame>): number =>
      facesOf(over(wearing("mirage-cloak", [], at)), SAND_GRAIN).length;
    const whole = over(wearing("mirage-cloak"));
    expect(lobes({ clock: 10 })).toBe(0);
    expect(inkAt({})).toBeGreaterThan(0);
    expect(over(wearing("mirage-cloak", [], { clock: 10 + FORM_SECONDS / 2 }))).not.toEqual(whole);
    expect(over(wearing("mirage-cloak", [], { clock: 10 + FORM_SECONDS }))).toEqual(whole);
    expect(over(wearing("mirage-cloak", [], { clock: 10, renewedAt: 10 }))).toEqual(whole);
    expect(over(wearing("mirage-cloak", [], { clock: 10, reducedMotion: true }))).toEqual(whole);
    expect(over(wearing("mirage-cloak", ["veil-of-thorns"], { clock: 10 }))).toEqual(whole);
  });

  it("holds its grains still under reduced motion, and draws nothing past its end", () => {
    const at = (clock: number, reducedMotion: boolean): Mark[] =>
      over(wearing("dust-cloak", [], { clock, reducedMotion }));
    expect(at(12, true)).toEqual(at(14, true));
    expect(at(12, false)).not.toEqual(at(14, false));
    for (const status of SEVEN) {
      const past = wearing(status, [], { clock: 16 });
      expect([...under(past), ...over(past)], status).toEqual([]);
    }
  });

  it("crumbles at its end in the hem's coat, and paints nothing where a release took it", () => {
    for (const status of SEVEN) {
      const last = wearing(status);
      const coat = status === EBON ? OBSIDIAN_MID : SAND_GRAIN;
      expect(facesOf(ended(last, 0.5), coat), status).toHaveLength(5);
      const lowest = (t: number): number =>
        Math.max(...ended(last, t).flatMap((mark) => mark.points.map((p) => p.y)));
      expect(lowest(0.9), status).toBeGreaterThan(lowest(0));
      const box = bodyArt(skillOf(status)).bounds(FEET.x, FEET.y, last.tall, R);
      expect(lowest(1), status).toBeLessThan(box.bottom);
      expect(ended({ ...last, releasedBy: "dervish.wounding-strike" }, 0.5), status).toEqual([]);
      const still = { ...last, reducedMotion: true };
      expect(ended(still, 0.1), status).toEqual(ended(still, 0.9));
    }
  });
});

describe("the dust cast (C1) (#5994)", () => {
  it("runs one closed ring from her feet to its reach in 250 ms, gone 100 ms after", () => {
    for (const status of SEVEN) {
      const reach = status === SANCTITY ? AREA_ADJACENT : AREA_NEARBY;
      // Whether the strike is placed at her feet, as Ebon Dust Aura's, or on a hit.
      for (const at of [FEET, FOE]) {
        const ring = (age: number): Mark[] => ground(status, casting(status, age, { at }));
        expect(ringOut(ring(0)), status).toBeCloseTo(R);
        expect(ringOut(ring(RING_SECONDS / 2)), status).toBeCloseTo((R + reach) / 2);
        expect(ringOut(ring(RING_SECONDS)), status).toBeCloseTo(reach);
        expect(ring(RING_SECONDS + RING_FADE + 0.001), status).toEqual([]);
        const box = impactOf(status).bounds(at.x, at.y, R);
        for (const point of ring(RING_SECONDS).flatMap(inkOf)) {
          expect(point.x > box.left && point.x < box.right, status).toBe(true);
          expect(point.y > box.top && point.y < box.bottom, status).toBe(true);
        }
      }
    }
  });

  it("runs with no foe near, and lays its shade line under the grains", () => {
    const alone = casting("dust-cloak", 0.1, { hits: [hit({ at: FEET, marked: true })] });
    const ring = ground("dust-cloak", alone);
    expect(ring.slice(0, 2).map((mark) => mark.name)).toEqual(["strokeCircle", "strokeCircle"]);
    expect(ring[1]?.colour).toBe(SAND_SHADE);
    expect(ring.filter((mark) => mark.colour === SAND_GRAIN).length).toBeGreaterThan(100);
    expect(air("dust-cloak", alone)).toEqual([]);
  });

  it("lands on each foe as the ring passes it, never on her, for 300 ms", () => {
    const passes = (RING_SECONDS * (50 - R)) / (AREA_NEARBY - R);
    for (const status of NEARBY) {
      expect(air(status, casting(status, passes - 0.01)), status).toEqual([]);
      const landed = air(status, casting(status, passes + 0.05));
      expect(landed.length, status).toBeGreaterThan(0);
      const { at, tall } = hit({ at: FOE });
      const middle = status === EBON ? headAt(at, tall) : at;
      for (const point of landed.flatMap(inkOf)) {
        expect(outOf(middle, point), status).toBeLessThan(R + 9);
      }
      expect(air(status, casting(status, passes + LANDING_SECONDS + 0.01)), status).toEqual([]);
    }
    expect(air(SANCTITY, casting(SANCTITY, 0.2))).toEqual([]);
  });

  it("slaps with sand, or sticks thorns", () => {
    const landed = (status: string): Mark[] => air(status, casting(status, 0.2));
    for (const status of ["staggering-force", "dust-cloak", "mirage-cloak"]) {
      expect(facesOf(landed(status), SAND_GRAIN), status).toHaveLength(3);
    }
    for (const status of ["aura-of-thorns", "veil-of-thorns"]) {
      const thorns = landed(status).filter((mark) => mark.name === "fillTriangle");
      expect(thorns, status).toHaveLength(3);
      // On her side, points in.
      for (const thorn of thorns) {
        expect(thorn.points[1]?.x, status).toBeLessThan(FOE.x);
        expect(outOf(FOE, thorn.points[1] ?? FEET), status).toBeLessThan(R);
      }
    }
  });

  it("blinds at the head, however tall the body stands", () => {
    for (const tall of [20, 60]) {
      const frame = casting(EBON, 0.2, { hits: [hit({ at: FOE, tall })] });
      const eyes = air(EBON, frame).filter((mark) => mark.colour === OBSIDIAN);
      expect(eyes).toHaveLength(12);
      for (const { points } of eyes) {
        expect(outOf(headAt(FOE, tall), points[0] ?? FEET), String(tall)).toBeLessThan(8);
      }
    }
  });

  it("stands at its reach with its landings for 150 ms under reduced motion", () => {
    for (const status of SEVEN) {
      const still = (age: number): Mark[] => {
        const frame = casting(status, age, { reducedMotion: true });
        return [...ground(status, frame), ...air(status, frame)];
      };
      expect(ringOut(still(0)), status).toBeCloseTo(
        status === SANCTITY ? AREA_ADJACENT : AREA_NEARBY,
      );
      expect(still(0.1), status).toEqual(still(0));
      expect(still(STILL_FLASH), status).toEqual([]);
      const lands = air(status, casting(status, 0, { reducedMotion: true })).length > 0;
      expect(lands, status).toBe(status !== SANCTITY);
    }
  });

  it("takes the cast alone: not the end, the extra damage nor the cure under its id", () => {
    const sent = (status: string, events: Parameters<typeof strikeSent>[1]): boolean =>
      strikeSent(skillOf(status), events) !== undefined;
    for (const status of SEVEN) {
      expect(
        sent(status, [
          { kind: "status-applied", targetId: "me", statusId: status, durationSeconds: 30 },
        ]),
        status,
      ).toBe(true);
      expect(
        sent(status, [
          { kind: "status-applied", targetId: "foe", statusId: "blind", durationSeconds: 3 },
        ]),
        status,
      ).toBe(false);
    }
    expect(sent(EBON, [{ kind: "status-removed", targetId: "me", statusId: "blind" }])).toBe(false);
  });
});
