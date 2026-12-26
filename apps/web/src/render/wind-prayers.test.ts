import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { TURN } from "./signature-kit.js";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
import { bodyArt, inkOf, marks, onBody, statusOf, type Mark } from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { lineY } from "./steel-vocab.js";
import { DEEP_TEAL, ICE, MIST } from "./water-strikes.js";
import {
  COLLAR_FROM,
  COLLAR_IN,
  COLLAR_OUT,
  COLLAR_TO,
  collarOwner,
  DASH_TURN_SECONDS,
  END_SECONDS,
  FORM_SECONDS,
  mantleAt,
  tailOwner,
  TAIL_LONG,
  TAIL_STILL,
} from "./wind-prayers.js";

const COIN = "signet-of-mystic-speed";
const WHIRLING = "whirling-charge";
/** The twelve enchantments, sorted as `worn` is. */
const TWELVE = [
  "attackers-insight",
  "enchanted-haste",
  "featherfoot-grace",
  "grenths-grasp",
  "guiding-hands",
  "harriers-grasp",
  "harriers-haste",
  "lyssas-haste",
  "onslaught",
  "vow-of-piety",
  WHIRLING,
  "zealous-vow",
] as const;
const THIRTEEN = [...TWELVE, COIN] as const;
const FAST: readonly string[] = [
  "enchanted-haste",
  "featherfoot-grace",
  "harriers-haste",
  WHIRLING,
];
/** The signs that turn with her, and those that are the screen's. */
const TURNING = [
  "harriers-haste",
  "harriers-grasp",
  "grenths-grasp",
  "onslaught",
  "attackers-insight",
] as const;
const FIXED = ["featherfoot-grace", "vow-of-piety", "zealous-vow", "lyssas-haste", COIN] as const;
const ELITES: readonly string[] = ["grenths-grasp", "onslaught", "zealous-vow"];

const R = ACTOR_RADIUS;
const TALL = STACK_HEIGHT * R;
const FEET: Point = { x: 200, y: 300 };
const CHEST = mantleAt({ at: FEET, tall: TALL });
const EAST: Point = { x: 1, y: 0 };
const EIGHT = Array.from({ length: 8 }, (_, k) => ({
  x: Math.cos((k / 8) * TURN),
  y: Math.sin((k / 8) * TURN),
}));

const skillOf = (status: string): string => `dervish.${status}`;
const outOf = (from: Point, p: Point): number => Math.hypot(p.x - from.x, p.y - from.y);
const inkPoints = (painted: readonly Mark[]): Point[] => painted.flatMap(inkOf);

/** `status`'s look on a standing body, long formed, worn with `others`. */
function wearing(
  status: string,
  others: readonly string[] = [],
  at: Partial<OnBodyFrame> = {},
): OnBodyFrame {
  return onBody(12, {
    statusId: status,
    worn: [status, ...others].sort(),
    at: FEET,
    tall: TALL,
    tip: { x: FEET.x + 16, y: FEET.y - 30 },
    ...at,
  });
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
/** `status`'s sign alone: another prayer has the collar. */
const sign = (status: string, at: Partial<OnBodyFrame> = {}): Mark[] => {
  const owner = status === "enchanted-haste" ? "attackers-insight" : "enchanted-haste";
  return over(wearing(status, [], { worn: [owner, status], ...at }));
};
/** The collar alone: Enchanted Haste adds no sign. */
const collar = (at: Partial<OnBodyFrame> = {}): Mark[] => over(wearing("enchanted-haste", [], at));

describe("the wind worn (H1) (#6004)", () => {
  it("are thirteen Wind Prayers, each with an onBody", () => {
    for (const status of THIRTEEN) {
      expect(getSkill(skillOf(status))?.elite, status).toBe(ELITES.includes(status));
      expect(statusOf(skillOf(status)), status).toBe(status);
      expect(Object.keys(signatureOf(skillOf(status)) ?? {}), status).toEqual(["onBody"]);
      const { wantsTip } = bodyArt(skillOf(status));
      expect(wantsTip === true, status).toBe(status === "guiding-hands");
    }
  });

  it("hang one collar on a body: the first worn of the twelve draws it, never the signet", () => {
    expect(collarOwner(["armor-of-earth", ...TWELVE])).toBe("attackers-insight");
    expect(collarOwner(["harriers-haste", COIN, "zealous-vow"])).toBe("harriers-haste");
    expect(collarOwner([COIN])).toBeUndefined();
    const plain = collar();
    expect(plain.length).toBeGreaterThan(0);
    for (const status of TWELVE) {
      const others = TWELVE.filter((other) => other !== status);
      const alone = over(wearing(status)).length - sign(status).length;
      expect(alone, status).toBe(plain.length);
      const among = over(wearing(status, others)).length - sign(status).length;
      expect(among, status).toBe(status === "attackers-insight" ? plain.length : 0);
    }
    expect(over(wearing(COIN))).toEqual(sign(COIN));
  });

  it("wears the collar on the north arc, 0.70 r to 0.94 r, whichever way she faces", () => {
    const [band] = collar();
    expect(band?.colour).toBe(MIST);
    for (const p of band?.points ?? []) {
      const out = outOf(CHEST, p) / R;
      expect(out).toBeGreaterThanOrEqual(COLLAR_IN - 1e-6);
      expect(out).toBeLessThanOrEqual(COLLAR_OUT + 1e-6);
      const angle = (Math.atan2(p.y - CHEST.y, p.x - CHEST.x) + TURN) % TURN;
      expect(angle).toBeGreaterThanOrEqual(COLLAR_FROM - 1e-6);
      expect(angle).toBeLessThanOrEqual(COLLAR_TO + 1e-6);
    }
    expect(COLLAR_FROM / TURN).toBeCloseTo(0.56);
    expect(COLLAR_TO / TURN).toBeCloseTo(0.94);
    for (const facing of EIGHT) {
      expect(collar({ facing })).toEqual(collar());
    }
  });

  it("winds on from the middle, but is there whole over another's and on a renewal", () => {
    const young = { clock: 10 + FORM_SECONDS / 2 };
    const wide = (painted: readonly Mark[]): number => {
      const xs = (painted[0]?.points ?? []).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(wide(collar(young))).toBeLessThan(0.8 * wide(collar()));
    expect(collar({ ...young, worn: ["enchanted-haste", "zealous-vow"] })).toEqual(collar());
    expect(collar({ ...young, renewedAt: 10 })).toEqual(collar());
    expect(collar({ ...young, reducedMotion: true })).toEqual(collar());
  });

  it("keeps every sign inside r + 6 of the chest and under the bar line, at eight facings", () => {
    const bar = lineY({ at: FEET, tall: TALL });
    for (const status of THIRTEEN) {
      for (const facing of EIGHT) {
        const ink = inkPoints(sign(status, { facing }));
        if (status === "enchanted-haste" || status === WHIRLING) {
          expect(ink, status).toEqual([]);
          continue;
        }
        expect(ink.length, status).toBeGreaterThan(0);
        for (const p of ink) {
          expect(p.y, status).toBeGreaterThan(bar);
          // The lens is on the brow and the rime on the blade: neither is on the chest.
          if (status === "attackers-insight" || status === "guiding-hands") {
            continue;
          }
          expect(outOf(CHEST, p), status).toBeLessThanOrEqual(R + 6);
        }
      }
    }
    const feathers = inkPoints(sign("featherfoot-grace")).map((p) => outOf(CHEST, p));
    expect(Math.max(...feathers)).toBeGreaterThan(R + 4);
  });

  it("counts the signs: one talon, two talons, four dark fingers, four gusts, six feathers, three dashes", () => {
    const fills = (status: string): number[] =>
      sign(status)
        .filter((mark) => mark.name === "fillPoints")
        .map((mark) => mark.colour);
    expect(fills("harriers-haste")).toHaveLength(1);
    expect(fills("harriers-grasp")).toHaveLength(2);
    expect(fills("grenths-grasp")).toEqual(Array.from({ length: 4 }, () => DEEP_TEAL));
    expect(fills("onslaught")).toHaveLength(4);
    expect(fills("featherfoot-grace")).toHaveLength(6);
    expect(fills("lyssas-haste")).toHaveLength(3);
    // Hollow: nothing white in it until H2 fills it.
    expect(fills("zealous-vow")).toEqual([DEEP_TEAL]);
  });

  it("turns the talons, fingers, gusts and lens with her, and nothing else", () => {
    for (const status of TURNING) {
      const seen = new Set(EIGHT.map((facing) => JSON.stringify(sign(status, { facing }))));
      expect(seen.size, status).toBe(8);
    }
    for (const status of FIXED) {
      for (const facing of EIGHT) {
        expect(sign(status, { facing }), status).toEqual(sign(status));
      }
    }
    // The talon points the way she faces.
    for (const facing of EIGHT) {
      const ink = inkPoints(sign("harriers-haste", { facing }));
      for (const p of ink) {
        expect((p.x - CHEST.x) * facing.x + (p.y - CHEST.y) * facing.y).toBeGreaterThan(0);
      }
    }
  });

  it("turns Lyssa's dashes once in 3 s, and holds them still under reduced motion", () => {
    const at = (clock: number, reducedMotion = false): Point | undefined =>
      sign("lyssas-haste", { clock, reducedMotion })[0]?.points[0];
    const [from, half, whole] = [
      at(12),
      at(12 + DASH_TURN_SECONDS / 2),
      at(12 + DASH_TURN_SECONDS),
    ];
    expect((from?.x ?? 0) + (half?.x ?? 0)).toBeCloseTo(2 * CHEST.x);
    expect(whole?.x).toBeCloseTo(from?.x ?? 0);
    expect(DASH_TURN_SECONDS).toBe(3);
    expect(at(13, true)).toEqual(at(12, true));
  });

  it("rimes the blade where the scythe is, and nothing with no weapon", () => {
    const tip = { x: 150, y: 260 };
    const ink = inkPoints(sign("guiding-hands", { tip }));
    expect(ink.length).toBeGreaterThan(0);
    for (const p of ink) {
      expect(outOf(tip, p)).toBeLessThan(R + 1);
    }
    // From the side the blade leaves the shaft forward of her, else over her hood.
    const way = (facing: Point, dx: number): number => {
      const at = { x: FEET.x + dx, y: 260 };
      const xs = inkPoints(sign("guiding-hands", { tip: at, facing })).map((p) => p.x - at.x);
      return Math.sign(Math.max(...xs) + Math.min(...xs));
    };
    expect(way(EAST, 6)).toBe(1);
    expect(way({ x: -1, y: 0 }, -6)).toBe(-1);
    expect(way({ x: 0, y: 1 }, -8)).toBe(1);
    expect(way({ x: 0, y: -1 }, 8)).toBe(-1);
    expect(sign("guiding-hands", { tip: undefined })).toEqual([]);
  });

  it("trails one tail behind a moving body, for the four speeds alone", () => {
    for (const status of THIRTEEN) {
      expect(under(wearing(status)), `${status} standing`).toEqual([]);
      const tail = under(wearing(status, [], { moving: EAST }));
      expect(tail.length > 0, status).toBe(FAST.includes(status));
    }
    expect(tailOwner(["attackers-insight", "harriers-haste", WHIRLING])).toBe("harriers-haste");
    expect(tailOwner(["attackers-insight", COIN])).toBeUndefined();
    const mist = (painted: readonly Mark[]): Mark[] =>
      painted.filter((mark) => mark.name === "fillPoints" && mark.colour === MIST);
    const worn = ["featherfoot-grace", "harriers-haste"];
    const both = worn.flatMap((status) => under(wearing(status, [], { worn, moving: EAST })));
    expect(mist(both)).toHaveLength(1);
    expect(both).toEqual(under(wearing("harriers-haste", [], { moving: EAST })));
  });

  it("lays the tail along the way she came from, 2 r past her, 0.7 r and still under reduced motion", () => {
    for (const moving of EIGHT) {
      const reach = (at: Partial<OnBodyFrame>): number[] =>
        under(wearing("harriers-haste", [], { moving, ...at }))
          .flatMap((mark) => mark.points)
          .map((p) => -((p.x - CHEST.x) * moving.x + (p.y - CHEST.y) * moving.y) / R);
      expect(Math.max(...reach({}))).toBeCloseTo(1 + TAIL_LONG, 0);
      expect(Math.min(...reach({}))).toBeGreaterThan(0);
      expect(Math.max(...reach({ reducedMotion: true }))).toBeCloseTo(1 + TAIL_STILL, 0);
    }
    const still = (clock: number): Mark[] =>
      under(wearing("harriers-haste", [], { moving: EAST, clock, reducedMotion: true }));
    expect(still(12)).toEqual(still(12.4));
  });

  it("carries Whirling Charge's three shards in the tail, whoever draws it, and only there", () => {
    const facets = (frame: OnBodyFrame): number =>
      under(frame).filter((mark) => mark.name === "fillTriangle" && mark.colour === ICE).length;
    expect(facets(wearing(WHIRLING, [], { moving: EAST }))).toBe(3);
    expect(facets(wearing(WHIRLING, ["harriers-haste"], { moving: EAST }))).toBe(3);
    expect(facets(wearing("harriers-haste", [WHIRLING], { moving: EAST }))).toBe(0);
    expect(sign(WHIRLING)).toEqual([]);
  });

  it("unwinds at a run-out or a strip, 300 ms, one held frame under reduced motion", () => {
    for (const status of TWELVE) {
      expect(bodyArt(skillOf(status)).end?.seconds, status).toBe(END_SECONDS);
      const loose = ended(wearing(status), 0.5);
      expect(loose.length, status).toBeGreaterThan(0);
      const still = wearing(status, [], { reducedMotion: true });
      expect(ended(still, 0.1), status).toEqual(ended(still, 0.9));
    }
    expect(END_SECONDS).toBeCloseTo(0.3);
    const right = (t: number): number =>
      Math.max(...inkPoints(ended(wearing("enchanted-haste"), t)).map((p) => p.x));
    expect(right(0.9)).toBeGreaterThan(right(0.3) + R / 2);
  });

  it("leaves the collar on when another than its owner ends, and only blows that sign off", () => {
    const worn = ["enchanted-haste", "zealous-vow"];
    expect(ended(wearing("zealous-vow", [], { worn }), 0)).toEqual(sign("zealous-vow"));
    expect(ended(wearing("enchanted-haste", [], { worn }), 0.5).length).toBeGreaterThan(0);
  });

  it("paints nothing under a release, which spent it", () => {
    for (const status of TWELVE) {
      const frame = wearing(status, [], { releasedBy: "dervish.wearying-strike" });
      expect(ended(frame, 0.3), status).toEqual([]);
    }
  });

  it("is gone at once with the attack that ends Whirling Charge or Guiding Hands", () => {
    for (const status of TWELVE) {
      const thrown = status === WHIRLING || status === "guiding-hands";
      for (const by of [{ endedBySwing: true }, { spentBy: "dervish.wearying-strike" }]) {
        expect(ended(wearing(status, [], by), 0.3).length === 0, status).toBe(thrown);
      }
      const spell = wearing(status, [], { spentBy: "dervish.zealous-vow" });
      expect(ended(spell, 0.3).length, status).toBeGreaterThan(0);
    }
  });

  it("fades the coin where it is, and never unwinds a collar for it", () => {
    const early = ended(wearing(COIN), 0);
    const late = ended(wearing(COIN), 0.5);
    expect(early).toEqual(sign(COIN));
    expect(late.map((mark) => mark.points)).toEqual(early.map((mark) => mark.points));
    expect(late.map((mark) => mark.alpha)).toEqual(early.map((mark) => mark.alpha / 2));
  });

  it("keeps all it paints inside its bounds", () => {
    for (const status of THIRTEEN) {
      const box = bodyArt(skillOf(status)).bounds(FEET.x, FEET.y, TALL, R);
      for (const moving of EIGHT) {
        const frame = wearing(status, [], { moving, facing: moving });
        const ink = [under(frame), over(frame), ended(frame, 1), ended(frame, 0.5)];
        const outside = inkPoints(ink.flat()).filter(
          (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
        );
        expect(outside, status).toEqual([]);
      }
    }
  });
});
