import { AREA_ADJACENT, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { STILL_FLASH, TURN } from "./signature-kit.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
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
import { STACK_HEIGHT } from "./sprite-stack.js";
import { lineY } from "./steel-vocab.js";
import { CYAN, DEEP_TEAL, ICE, MIST } from "./water-strikes.js";
import {
  ANSWER_SECONDS,
  COLLAR_FROM,
  COLLAR_IN,
  COLLAR_OUT,
  COLLAR_TO,
  collarOwner,
  DASH_TURN_SECONDS,
  DRAIN_SECONDS,
  END_SECONDS,
  FILL_SECONDS,
  FORM_SECONDS,
  LIGHT_SECONDS,
  mantleAt,
  MOTE_SECONDS,
  RAKE_SECONDS,
  RIBBON_SECONDS,
  RING_SECONDS,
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
/** The eight whose messages draw too (H2, H3). */
const DOING: readonly string[] = [
  "attackers-insight",
  "enchanted-haste",
  "grenths-grasp",
  "guiding-hands",
  "harriers-grasp",
  "harriers-haste",
  "lyssas-haste",
  WHIRLING,
];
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
      expect(Object.keys(signatureOf(skillOf(status)) ?? {}), status).toEqual(
        DOING.includes(status) ? ["impact", "onBody"] : ["onBody"],
      );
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

const impactOf = (status: string): ImpactArt => {
  const impact = signatureOf(skillOf(status))?.impact;
  if (impact === undefined) {
    throw new Error(`no impact for ${status}`);
  }
  return impact;
};
const air = (status: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(status).paintAir(painter, frame);
  });
const sent = (status: string, events: CombatMessage["events"]): boolean =>
  strikeSent(skillOf(status), events) !== undefined;
const given = (targetId: string, statusId: string): CombatMessage["events"][number] =>
  ({
    kind: "status-applied",
    targetId,
    statusId,
    durationSeconds: 3,
  }) as CombatMessage["events"][number];
/** A condition's motes: a dark dot in a pale rim. */
const motesIn = (painted: readonly Mark[]): Mark[] =>
  painted.filter(
    ({ name, width, colour }) => name === "fillCircle" && width === 1.8 && colour === DEEP_TEAL,
  );
/** The four that answer on a foe, the hit each answers, and how long for. */
const ANSWERS = [
  ["harriers-haste", hit({ damage: 10 }), RAKE_SECONDS],
  [WHIRLING, hit({ damage: 42 }), ANSWER_SECONDS],
  ["harriers-grasp", hit({ damage: 0, applied: ["crippled"] }), ANSWER_SECONDS],
  ["grenths-grasp", hit({ damage: 0, applied: ["crippled"] }), ANSWER_SECONDS],
] as const;

describe("the hunt and the engines (H2) (#6005)", () => {
  it("takes the message that is the answer, and leaves a plain cast to the generic marks", () => {
    for (const status of ["harriers-haste", WHIRLING]) {
      expect(sent(status, [blowOn("foe")]), status).toBe(true);
      expect(sent(status, [given("me", status)]), status).toBe(false);
    }
    expect(sent("grenths-grasp", [given("foe", "crippled")])).toBe(true);
    expect(sent("grenths-grasp", [given("me", "grenths-grasp")])).toBe(false);
    for (const status of ["harriers-grasp", "guiding-hands"]) {
      expect(sent(status, [given("me", status)]), status).toBe(true);
    }
  });

  it("draws on every foe answered, never on her, and is gone after its time", () => {
    for (const [status, foe, seconds] of ANSWERS) {
      const one = air(status, strike(0.1, { hits: [foe] }));
      expect(one.length, status).toBeGreaterThan(0);
      const other = { ...foe, at: { x: 300, y: 200 } };
      expect(air(status, strike(0.1, { hits: [foe, other] })), status).toHaveLength(2 * one.length);
      expect(air(status, strike(seconds, { hits: [foe] })), status).toEqual([]);
      const her = hit({ at: { x: 200, y: 281 }, damage: 0, marked: true });
      expect(air(status, strike(0.1, { hits: [her] })), status).toEqual([]);
    }
  });

  it("closes the talons and raises the fingers only on a foe left Crippled", () => {
    for (const status of ["harriers-grasp", "grenths-grasp"]) {
      const foe = hit({ damage: 20, applied: ["bleeding"] });
      expect(air(status, strike(0.1, { hits: [foe] })), status).toEqual([]);
    }
  });

  it("rakes and splashes the side of the foe toward her", () => {
    for (const status of ["harriers-haste", WHIRLING]) {
      const middle = mantleAt(hit());
      for (const way of EIGHT) {
        const casterFeet = { x: 300 + 60 * way.x, y: 300 + 60 * way.y };
        const ink = inkPoints(air(status, strike(0.1, { casterFeet })));
        const lean = ink.map((p) => (p.x - middle.x) * way.x + (p.y - middle.y) * way.y);
        expect(lean.reduce((sum, one) => sum + one, 0) / lean.length, status).toBeGreaterThan(0);
      }
    }
  });

  it("sends a mote off her for each condition lost, and none for none", () => {
    for (const status of ["harriers-grasp", "grenths-grasp"]) {
      for (const lost of [[], ["crippled"], ["crippled", "poison"]]) {
        const frame = strike(0.2, { hits: [], casterRemoved: lost });
        expect(motesIn(air(status, frame)), status).toHaveLength(lost.length);
        const nowhere = { ...frame, casterFeet: undefined };
        expect(air(status, nowhere), status).toEqual([]);
      }
    }
  });

  it("carries Grenth's motes over to the foe", () => {
    const foe = hit({ damage: 0, applied: ["crippled", "poison"] });
    const xAt = (age: number): number =>
      motesIn(air("grenths-grasp", strike(age, { hits: [foe], casterRemoved: ["poison"] })))[0]
        ?.points[2]?.x ?? NaN;
    expect(xAt(0.01)).toBeLessThan(200 + 1.5 * R);
    expect(xAt(MOTE_SECONDS - 0.01)).toBeGreaterThan(300 - 1.5 * R);
  });

  it("sends one mote off Guiding Hands' cast if she was Blind, else nothing", () => {
    expect(impactOf("guiding-hands").casterRemovedOnly).toBe(true);
    expect(impactOf("harriers-grasp").casterRemovedOnly).toBeUndefined();
    const cast = (casterRemoved: readonly string[]): Mark[] =>
      air(
        "guiding-hands",
        strike(0.2, { hits: [hit({ damage: 0, marked: true })], casterRemoved }),
      );
    expect(motesIn(cast(["blind"]))).toHaveLength(1);
    expect(cast([])).toEqual([]);
    expect(cast(["poison"])).toEqual([]);
  });

  it("lays its answers and motes still for their flash under reduced motion", () => {
    for (const [status, foe] of ANSWERS) {
      const at = (age: number): Mark[] =>
        air(status, strike(age, { hits: [foe], casterRemoved: ["poison"], reducedMotion: true }));
      expect(at(0).length, status).toBeGreaterThan(0);
      expect(at(STILL_FLASH - 0.01), status).toEqual(at(0));
      expect(at(STILL_FLASH), status).toEqual([]);
    }
    const [mote] = motesIn(
      air("guiding-hands", strike(0, { casterRemoved: ["blind"], reducedMotion: true })),
    );
    expect(outOf({ x: 200, y: 281 }, mote?.points[2] ?? FEET)).toBeLessThan(1.5 * R);
  });

  it("keeps every answer and mote inside its boxes", () => {
    for (const [status, foe] of ANSWERS) {
      const art = impactOf(status);
      const boxes = [art.hitBounds?.(foe.at), art.casterBounds?.({ x: 200, y: 281 })].filter(
        (box) => box !== undefined,
      );
      const first = air(status, strike(0, { hits: [foe], casterRemoved: ["poison"] }));
      expect(
        first.flatMap(({ points }) => points).every(({ x, y }) => Number.isFinite(x + y)),
      ).toBe(true);
      for (const age of [0.02, 0.05, 0.1, 0.2, 0.39]) {
        const painted = air(status, strike(age, { hits: [foe], casterRemoved: ["poison"] }));
        // A crossing mote is between the two boxes for a while.
        const ink = inkPoints(
          status === "grenths-grasp"
            ? painted.filter((m) => m.colour !== DEEP_TEAL && m.colour !== CYAN)
            : painted,
        );
        const outside = ink.filter(
          (p) =>
            !boxes.some((b) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom),
        );
        expect(outside, `${status} at ${String(age)}`).toEqual([]);
      }
    }
  });

  it("fills Zealous Vow's drop in 80 ms from a paid hit and drains it in 300 ms", () => {
    const hollow = sign("zealous-vow");
    /** The fill's height, px: 0 for the hollow drop. */
    const level = (since: number, still = false): number => {
      const drawn = sign("zealous-vow", { firedAt: 12 - since, reducedMotion: still });
      if (drawn.length === hollow.length) {
        return 0;
      }
      const ys = (drawn[1]?.points ?? []).map(({ y }) => y);
      return Math.max(...ys) - Math.min(...ys);
    };
    const whole = level(FILL_SECONDS);
    expect(FILL_SECONDS).toBe(0.08);
    expect(DRAIN_SECONDS).toBe(0.3);
    expect(level(FILL_SECONDS / 2)).toBeGreaterThan(0);
    expect(level(FILL_SECONDS / 2)).toBeLessThan(whole);
    expect(level(FILL_SECONDS + DRAIN_SECONDS / 2)).toBeLessThan(whole);
    expect(level(FILL_SECONDS + DRAIN_SECONDS + 0.01)).toBe(0);
    expect(level(0.01, true)).toBeCloseTo(whole, 6);
    expect(level(0.37, true)).toBeCloseTo(whole, 6);
    expect(signatureOf(skillOf("zealous-vow"))?.impact).toBeUndefined();
  });

  it("lights Attacker's Insight's lens for 250 ms on a block, and on nothing else", () => {
    const lens = (kind: "blocked" | "missed" | "held", since: number, still = false): Mark[] =>
      sign("attackers-insight", { guardBeat: { kind, at: 12 - since }, reducedMotion: still });
    const dark = sign("attackers-insight");
    expect(lens("blocked", 0.05).length).toBeGreaterThan(dark.length);
    expect(lens("blocked", GUARD_BEAT_SECONDS + 0.01)).toEqual(dark);
    expect(lens("missed", 0.05)).toEqual(dark);
    expect(lens("held", 0.05)).toEqual(dark);
    expect(lens("blocked", 0.05, true)).toEqual(lens("blocked", 0.2, true));
  });

  it("runs one light round Vow of Piety's fold for 400 ms on a renewal, the fold whole", () => {
    const fold = sign("vow-of-piety");
    const lit = (since: number, still = false): Mark[] =>
      sign("vow-of-piety", { renewedAt: 12 - since, reducedMotion: still });
    expect(LIGHT_SECONDS).toBe(0.4);
    const light = (since: number): Mark[] => {
      expect(lit(since).slice(0, fold.length)).toEqual(fold);
      return lit(since).slice(fold.length);
    };
    const across = (since: number): number => {
      const xs = inkPoints(light(since)).map(({ x }) => x);
      return xs.reduce((sum, x) => sum + x, 0) / xs.length;
    };
    expect(across(0.05)).toBeLessThan(across(0.2));
    expect(across(0.2)).toBeLessThan(across(0.35));
    expect(light(0.41)).toEqual([]);
    expect(lit(0.05, true)).toEqual(lit(0.35, true));
    expect(lit(0.05, true).length).toBeGreaterThan(fold.length);
  });
});

describe("the ends that strike and Lyssa's cast (H3) (#6006)", () => {
  const HER: Point = { x: 200, y: 281 };
  const INSIGHT = "attackers-insight";
  const LYSSA = "lyssas-haste";
  /** Two foes adjacent to her, east and south, each struck as `end` strikes, and she, marked. */
  const EAST_FOE: Point = { x: HER.x + 36, y: HER.y };
  const SOUTH_FOE: Point = { x: HER.x, y: HER.y + 36 };
  const struckBy = (end: string): Partial<ImpactHit> =>
    end === INSIGHT
      ? { damage: 0, applied: ["weakness"] }
      : { damage: 0, applied: [], interrupted: true };
  const her = (end: string): ImpactHit => hit({ ...struckBy(end), at: HER, marked: true });
  const foes = (end: string): ImpactHit[] =>
    [EAST_FOE, SOUTH_FOE].map((at) => hit({ ...struckBy(end), at }));
  const ground = (status: string, frame: ImpactFrame): Mark[] =>
    marks((painter) => {
      impactOf(status).paintGround(painter, frame);
    });
  const cast = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, { hits: [her(LYSSA)], casterApplied: [LYSSA], ...at });
  const rings = (painted: readonly Mark[]): Mark[] =>
    painted.filter(({ name }) => name === "strokeCircle");
  /** How far out a ring lies: its first point is its west edge. */
  const acrossOf = (ring: Mark | undefined): number => HER.x - (ring?.points[0]?.x ?? NaN);
  const cutShort = (targetId: string): CombatMessage["events"][number] =>
    ({ kind: "interrupted", targetId }) as CombatMessage["events"][number];

  it("takes the ends that struck and Lyssa's cast, and leaves the rest to the generic marks", () => {
    expect(sent(INSIGHT, [given("foe", "weakness")])).toBe(true);
    expect(sent(INSIGHT, [given("me", INSIGHT)])).toBe(false);
    expect(sent(INSIGHT, [given("foe", "bleeding")])).toBe(false);
    expect(sent(LYSSA, [given("me", LYSSA)])).toBe(true);
    expect(sent(LYSSA, [cutShort("foe")])).toBe(true);
    expect(sent(LYSSA, [blowOn("foe")])).toBe(false);
    expect(sent("enchanted-haste", [given("me", "enchanted-haste")])).toBe(false);
  });

  it("rings Lyssa's cast out to 40 u round her, foe or none, and gone when there", () => {
    const outAt = (age: number): number => acrossOf(rings(ground(LYSSA, cast(age)))[0]);
    for (const mark of rings(ground(LYSSA, cast(0.1)))) {
      expect([mark.points[2]?.x, mark.points[0]?.y]).toEqual([HER.x, HER.y]);
    }
    expect(outAt(0)).toBeLessThan(outAt(0.1));
    expect(outAt(RING_SECONDS - 1e-6)).toBeCloseTo(AREA_ADJACENT, 2);
    expect(ground(LYSSA, cast(RING_SECONDS))).toEqual([]);
    expect(air(LYSSA, cast(0.2))).toEqual([]);
    const box = impactOf(LYSSA).bounds(EAST_FOE.x, EAST_FOE.y, R);
    for (const { x, y } of inkPoints(ground(LYSSA, cast(RING_SECONDS - 1e-6)))) {
      expect(x >= box.left && x <= box.right && y >= box.top && y <= box.bottom).toBe(true);
    }
  });

  it("sends a ribbon to each foe an end struck, never to her, and no ring", () => {
    for (const end of [INSIGHT, LYSSA]) {
      const at = (hits: readonly ImpactHit[]): Mark[] => air(end, strike(0.1, { hits }));
      const [east, south] = foes(end);
      if (east === undefined || south === undefined) {
        throw new Error("two foes");
      }
      const one = at([east]);
      expect(one.length, end).toBeGreaterThan(0);
      expect(at([her(end), east, south]), end).toHaveLength(2 * one.length);
      expect(at([her(end)]), end).toEqual([]);
      expect(ground(end, strike(0.1, { hits: [east] })), end).toEqual([]);
      const mean = (ink: readonly Point[]): Point => ({
        x: ink.reduce((sum, p) => sum + p.x, 0) / ink.length,
        y: ink.reduce((sum, p) => sum + p.y, 0) / ink.length,
      });
      expect(mean(inkPoints(one)).x, end).toBeGreaterThan(HER.x);
      expect(mean(inkPoints(at([south]))).y, end).toBeGreaterThan(mean(inkPoints(one)).y);
    }
  });

  it("leaves its trace on each foe as the ribbon lands, and is gone after its time", () => {
    for (const end of [INSIGHT, LYSSA]) {
      for (const foe of foes(end)) {
        const at = (age: number): Mark[] => air(end, strike(age, { hits: [her(end), foe] }));
        const trace = inkPoints(at(RIBBON_SECONDS + 0.1));
        expect(trace.length, end).toBeGreaterThan(0);
        const chest = mantleAt(foe);
        expect(Math.max(...trace.map((p) => outOf(chest, p))), end).toBeLessThan(2 * R);
        expect(at(RIBBON_SECONDS + ANSWER_SECONDS), end).toEqual([]);
      }
    }
  });

  it("frosts only the hands Lyssa's cast cut short, as the ring passes them", () => {
    const [foe] = foes(LYSSA);
    if (foe === undefined) {
      throw new Error("a foe");
    }
    const idle = { ...foe, interrupted: false };
    expect(air(LYSSA, cast(0.2, { hits: [her(LYSSA), idle] }))).toEqual([]);
    expect(air(LYSSA, cast(0.2, { hits: [her(LYSSA), foe] })).length).toBeGreaterThan(0);
    expect(air(LYSSA, cast(0.01, { hits: [her(LYSSA), foe] }))).toEqual([]);
  });

  it("blows one mote straight back off her when Enchanted Haste's end cured her, and none else", () => {
    const { casterRemovedOnly } = impactOf("enchanted-haste");
    expect(casterRemovedOnly).toBe(true);
    for (const facing of EIGHT) {
      const shoutedFrom = { at: HER, facing, radius: R };
      const at = (age: number, casterRemoved: readonly string[]): Mark[] =>
        motesIn(air("enchanted-haste", strike(age, { hits: [], casterRemoved, shoutedFrom })));
      expect(at(0.2, [])).toEqual([]);
      const [early] = at(0.01, ["poison"]);
      const [late] = at(MOTE_SECONDS - 0.01, ["poison"]);
      const from = early?.points[0] ?? HER;
      const to = late?.points[0] ?? HER;
      // It lifts by 0.45 r on its way, whichever way it goes.
      const lifted = { x: to.x - from.x, y: to.y - from.y + 0.45 * R };
      expect(lifted.x * facing.x + lifted.y * facing.y).toBeLessThan(-0.8 * R);
    }
  });

  it("stands the ring at 40 u and lays the traces still, with no ribbon, under reduced motion", () => {
    const still = { reducedMotion: true };
    const ring = (age: number): Mark[] => ground(LYSSA, cast(age, still));
    expect(acrossOf(rings(ring(0))[0])).toBeCloseTo(AREA_ADJACENT, 6);
    expect(ring(RING_SECONDS - 0.01)).toEqual(ring(0));
    expect(ring(RING_SECONDS)).toEqual([]);
    for (const end of [INSIGHT, LYSSA]) {
      const hits = foes(end);
      const at = (age: number): Mark[] => air(end, strike(age, { hits, ...still }));
      expect(at(0).length, end).toBeGreaterThan(0);
      expect(at(STILL_FLASH - 0.01), end).toEqual(at(0));
      expect(at(STILL_FLASH), end).toEqual([]);
      // The same marks as the trace alone once a ribbon has gone: no ribbon among them.
      expect(at(0), end).toHaveLength(air(end, strike(RIBBON_SECONDS + 0.1, { hits })).length);
    }
  });
});
