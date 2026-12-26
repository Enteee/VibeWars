import { AREA_ADJACENT, AREA_NEARBY, getSkill, type StatusId } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  pulseTimes,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  CURE_SECONDS,
  FLIGHT_SECONDS,
  FORM_SECONDS,
  HEM_FROM,
  HEM_IN,
  HEM_TO,
  hemOwner,
  LANDING_SECONDS,
  PIECE_SECONDS,
  RING_FADE,
  RING_SECONDS,
} from "./earth-prayers.js";
import { SANDSTORM } from "./earth-areas.js";
import { CRACK, OBSIDIAN, OBSIDIAN_GLINT, OBSIDIAN_MID } from "./earth-strikes.js";
import { CASTER_HAND, STILL_FLASH } from "./signature-kit.js";
import { playsAtCaster } from "./combat-feedback.js";
import {
  blowOn,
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
import { chestAt, headAt } from "./steel-vocab.js";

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

  it("takes the cast, and no weapon hit's extra damage under its id", () => {
    for (const status of SEVEN) {
      expect(sent(status, [given("me", status)]), status).toBe(true);
      expect(sent(status, [blowOn("foe")]), status).toBe(false);
    }
  });
});

const given = (targetId: string, statusId: StatusId): CombatMessage["events"][number] => ({
  kind: "status-applied",
  targetId,
  statusId,
  durationSeconds: 3,
});
const sent = (status: string, events: CombatMessage["events"]): boolean =>
  strikeSent(skillOf(status), events) !== undefined;

/** The three whose end strikes, and the condition it lays. */
const ENDS = [
  ["staggering-force", "cracked-armor"],
  ["dust-cloak", "blind"],
  ["aura-of-thorns", "crippled"],
] as const;

describe("the dust that flies (C2) (#5995)", () => {
  /** She at `FEET`, and the end's condition `lays` on a foe at `FOE` and one north of her. */
  const NORTH: Point = { x: 200, y: 230 };
  const ending = (lays: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, {
      at: FOE,
      casterFeet: FEET,
      hits: [FOE, NORTH].map((foe) => hit({ at: foe, damage: 0, applied: [lays] })),
      ...at,
    });

  it("takes an end that struck, and none that struck nobody", () => {
    for (const [status, lays] of ENDS) {
      expect(sent(status, [given("foe", lays)]), status).toBe(true);
      expect(sent(status, []), status).toBe(false);
    }
    for (const status of ["mirage-cloak", "veil-of-thorns", SANCTITY, EBON]) {
      expect(sent(status, [given("foe", "blind")]), status).toBe(false);
    }
  });

  it("flies one piece straight to each foe in 200 ms, with no ring", () => {
    for (const [status, lays] of ENDS) {
      const lumps = (age: number): Mark[] =>
        facesOf(air(status, ending(lays, age)), SAND_GRAIN).filter((m) => m.points.length === 9);
      const middle = ({ points }: Pick<Mark, "points">): Point => ({
        x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
        y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
      });
      const { tall } = hit();
      // To the chest, the face or the feet of each.
      const up = { "cracked-armor": chestAt, blind: headAt, crippled: (at: Point) => at }[lays];
      for (const [index, foe] of [FOE, NORTH].entries()) {
        const to = up(foe, tall);
        const way = Math.atan2(to.y - FEET.y, to.x - FEET.x);
        const flown = [0.05, 0.1, 0.15].map((age) => {
          expect(lumps(age), status).toHaveLength(2);
          const at = middle(lumps(age)[index] ?? { points: [] });
          const off = Math.atan2(at.y - FEET.y, at.x - FEET.x) - way;
          expect(Math.abs(off) * outOf(FEET, at), status).toBeLessThan(4);
          return outOf(to, at);
        });
        expect(flown, status).toEqual([...flown].sort((a, b) => b - a));
      }
      for (const age of [0, 0.1, FLIGHT_SECONDS, 0.4]) {
        expect(ground(status, ending(lays, age)), status).toEqual([]);
      }
      expect(air(status, ending(lays, 0.1, { hits: [] })), status).toEqual([]);
      // Only what the end laid its condition on.
      const other = ending(lays, 0.1, { hits: [hit({ at: FOE, applied: ["burning"] })] });
      expect(air(status, other), status).toEqual([]);
      // She left as it ended: nothing flies, and it still lands.
      expect(air(status, ending(lays, 0.1, { casterFeet: undefined })), status).toEqual([]);
      const landed = ending(lays, FLIGHT_SECONDS, { casterFeet: undefined });
      expect(air(status, landed).length, status).toBeGreaterThan(0);
    }
  });

  /** `status`'s landing on one foe at `FOE` facing `facing`. */
  const landing = (status: string, lays: string, facing: Point, at?: Partial<ImpactFrame>) =>
    air(
      status,
      ending(lays, FLIGHT_SECONDS, { hits: [hit({ at: FOE, facing, applied: [lays] })], ...at }),
    );
  const EAST: Point = { x: 1, y: 0 };
  const WEST: Point = { x: -1, y: 0 };

  it("splits on the chest, or lies across the face, turned with the foe", () => {
    const split = landing("staggering-force", "cracked-armor", EAST);
    expect(facesOf(split, SAND_GRAIN)).toHaveLength(2);
    expect(split.some((mark) => mark.colour === CRACK)).toBe(true);
    const { tall } = hit();
    const middleX = (points: readonly Point[]): number =>
      points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const bandOf = (facing: Point): readonly Point[] => {
      const band = facesOf(landing("dust-cloak", "blind", facing), SAND_GRAIN);
      expect(band).toHaveLength(1);
      return band[0]?.points ?? [];
    };
    expect(bandOf(EAST).every((p) => outOf(headAt(FOE, tall), p) < 10)).toBe(true);
    expect(middleX(bandOf(EAST))).toBeGreaterThan(FOE.x);
    expect(middleX(bandOf(WEST))).toBeLessThan(FOE.x);
    for (const { points } of facesOf(split, SAND_GRAIN)) {
      expect(points.every((p) => outOf(chestAt(FOE, tall), p) < 10)).toBe(true);
    }
    expect(landing("staggering-force", "cracked-armor", WEST)).not.toEqual(split);
  });

  it("stands three barbs in the ground at the feet, however the foe faces", () => {
    const snare = landing("aura-of-thorns", "crippled", EAST);
    const barbs = snare.filter((mark) => mark.name === "fillTriangle");
    expect(barbs).toHaveLength(3);
    for (const { points } of barbs) {
      // Its butt south of the rim's middle, its point up.
      expect(points[0]?.y).toBeGreaterThan(FOE.y + R / 2);
      expect(points[1]?.y).toBeLessThan(points[0]?.y ?? 0);
    }
    expect(landing("aura-of-thorns", "crippled", WEST)).toEqual(snare);
  });

  it("is gone 300 ms after it lands, and stands landed for 150 ms under reduced motion", () => {
    for (const [status, lays] of ENDS) {
      const over = FLIGHT_SECONDS + PIECE_SECONDS;
      expect(impactOf(status).life(ending(lays, 0)), status).toBeCloseTo(over);
      expect(air(status, ending(lays, over - 0.05)).length, status).toBeGreaterThan(0);
      const still = (age: number): Mark[] =>
        air(status, ending(lays, age, { reducedMotion: true }));
      expect(still(0), status).toEqual(air(status, ending(lays, FLIGHT_SECONDS)));
      expect(still(0.1), status).toEqual(still(0));
      expect(still(STILL_FLASH), status).toEqual([]);
    }
  });

  it("lifts the black grains off her eyes, only when Ebon Dust Aura cured her", () => {
    const cure: CombatMessage["events"] = [
      { kind: "status-removed", targetId: "me", statusId: "blind" },
    ];
    const cured = strikeSent(skillOf(EBON), cure);
    expect(cured && playsAtCaster(cured, impactOf(EBON))).toBe(true);
    expect(sent(EBON, [{ kind: "status-removed", targetId: "me", statusId: "bleeding" }])).toBe(
      false,
    );
    const HER_TALL = 40;
    const grains = (age: number, reducedMotion = false): Point[] =>
      air(
        EBON,
        strike(age, {
          at: FEET,
          casterFeet: FEET,
          hits: [],
          casterRemoved: ["blind"],
          caster: { x: FEET.x, y: FEET.y - HER_TALL * CASTER_HAND },
          reducedMotion,
        }),
      )
        .filter((mark) => mark.colour === OBSIDIAN)
        .map((mark) => mark.points[1] ?? FEET);
    const mean = (points: readonly Point[]): number =>
      points.reduce((sum, p) => sum + p.y, 0) / points.length;
    expect(grains(0)).toHaveLength(12);
    expect(grains(0).every((p) => outOf(headAt(FEET, HER_TALL), p) < 9)).toBe(true);
    // Up off her eyes, then down to the ground.
    expect(mean(grains(0.2))).toBeLessThan(mean(grains(0)) - 3);
    expect(mean(grains(CURE_SECONDS - 0.01))).toBeGreaterThan(mean(grains(0)) + 3);
    expect(grains(CURE_SECONDS)).toEqual([]);
    expect(mean(grains(0, true))).toBeGreaterThan(mean(grains(0)) + 3);
    expect(grains(0.1, true)).toEqual(grains(0, true));
  });

  it("gives Mystic Sandstorm the Elementalist's storm, a gust each second", () => {
    const id = "dervish.mystic-sandstorm";
    expect(signatureOf(id)).toEqual({ groundPulse: SANDSTORM });
    const skill = getSkill(id);
    expect(skill && pulseTimes(skill, 10)).toEqual([10, 11, 12, 13, 14, 15]);
  });
});
