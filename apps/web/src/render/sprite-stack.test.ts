import { describe, expect, it } from "vitest";

import { CREATURE_LOOKS, type CreatureLook } from "@vibewars/game-core";
import type { FigureBody } from "@vibewars/game-protocol";

import { AVERAGE_BODY } from "./figure-body.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
import { STACK_BAKE_RADIUS } from "./stack-atlas.js";

import {
  KNOCKDOWN_FALL_SECONDS,
  KNOCKDOWN_RISE_SECONDS,
  STACK_BAKED_HEADINGS,
  STACK_CAPE_SETTLE_SECONDS,
  STACK_HEADINGS,
  STACK_HEIGHT,
  STACK_POSES,
  STACK_SLICES,
  STACK_STEP,
  LIMP_DIP,
  STACK_STRIDE_UNITS,
  STACK_TURN_SECONDS,
  bakedFrame,
  creatureBucket,
  creatureFacing,
  creatureLayers,
  creaturePose,
  creatureSlices,
  creatureStack,
  bucketFacing,
  headingBucket,
  knockdownBlend,
  lyingShadow,
  stackLayers,
  stackLifts,
  limpDip,
  stackPose,
  type StackPoseState,
  stackSlices,
  stackShade,
  stackTones,
  shortTurn,
  stepTurn,
  type StackSlice,
} from "./sprite-stack.js";
import { VIEW_SQUASH } from "./camera.js";
import { WARRIOR_OUTFIT } from "./creature-outfits.js";

const stackShadeOfVisor = stackShade(0x101014, 1);

const centreX = (pose: (typeof STACK_POSES)[number], tone: string, part = 0): number => {
  const slice = stackSlices(pose, WARRIOR_OUTFIT, undefined, AVERAGE_BODY).find(
    (s) => s.tone === tone,
  );
  const points = slice?.parts[part] ?? [];
  return points.reduce((sum, p) => sum + p.x, 0) / points.length;
};

describe("sprite-stack (ADR-0057, #4031)", () => {
  it("has the gothic preset's 28 slices in every pose, a slice a twelfth of a radius", () => {
    expect(STACK_SLICES).toBe(28);
    for (const pose of STACK_POSES) {
      expect(stackLifts(stackSlices(pose, WARRIOR_OUTFIT, undefined, AVERAGE_BODY))).toBe(
        STACK_SLICES,
      );
    }
    expect(STACK_STEP).toBeCloseTo(1 / 12);
    expect(STACK_HEIGHT).toBeCloseTo(28 / 12);
  });

  it("is helmeted, visored and crested, with a cape at its back", () => {
    const tones = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY).map(
      (slice) => slice.tone,
    );
    expect(tones).toContain("metal");
    expect(tones.filter((tone) => tone === "visor")).toHaveLength(2);
    expect(tones.at(-1)).toBe("crest");
    expect(tones.filter((tone) => tone === "cape")).toHaveLength(11);
    expect(tones).not.toContain("hair");
    // The cape hangs behind: every cape slice is centred behind the body.
    for (const slice of stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY).filter(
      (s) => s.tone === "cape",
    )) {
      const points = slice.parts[0] ?? [];
      expect(points.reduce((sum, p) => sum + p.x, 0) / points.length).toBeLessThan(0);
    }
  });

  it("strides its boots apart one way, then the other, and leans its helmet into a cast", () => {
    expect(centreX("stand", "boot", 0)).toBeCloseTo(centreX("stand", "boot", 1));
    expect(centreX("contact-a", "boot", 0)).toBeGreaterThan(centreX("contact-a", "boot", 1));
    expect(centreX("contact-b", "boot", 0)).toBeLessThan(centreX("contact-b", "boot", 1));
    expect(centreX("pass-a", "boot", 0)).toBeCloseTo(centreX("pass-a", "boot", 1));
    expect(centreX("cast", "visor")).toBeGreaterThan(centreX("stand", "visor"));
  });

  /** Every slice's polygons of `pose`, placed, as one comparable list. */
  /**
   * Every polygon of `pose` placed at `facing`, mirrored across the feet
   * if `flip`, each as its colour and its sorted corners, in no order: what
   * a frame shows, whichever way its polygons are listed or wound.
   */
  const placed = (pose: (typeof STACK_POSES)[number], facing = 0, flip = false): string[] => {
    const at = (v: number): number => (Math.round(v * 1000) + 0) / 1000;
    return stackLayers(
      stackSlices(pose, WARRIOR_OUTFIT, undefined, AVERAGE_BODY),
      facing,
      12,
      stackTones(0x59c2ff, undefined, WARRIOR_OUTFIT, undefined),
      "average",
    )
      .map((layer) =>
        [
          layer.colour,
          ...layer.points.map((p) => `${String(at(flip ? -p.x : p.x))},${String(at(p.y))}`).sort(),
        ].join(" "),
      )
      .sort();
  };

  it("has four walk frames, each its own (#4060)", () => {
    const walk = ["contact-a", "pass-a", "contact-b", "pass-b"] as const;
    expect(new Set(walk.map((pose) => placed(pose))).size).toBe(4);
    expect(walk.map((pose) => placed(pose).join("|"))).not.toContain(placed("stand").join("|"));
  });

  /** How far `pose` lifts the slices of `tone` over standing, in steps. */
  const lifted = (pose: (typeof STACK_POSES)[number], tone: string): number[] =>
    stackSlices(pose, WARRIOR_OUTFIT, undefined, AVERAGE_BODY)
      .filter((slice) => slice.tone === tone)
      .map((slice) => slice.rise);

  it("breathes its torso and helmet up one step, and bobs only its helmet as it passes (#4060)", () => {
    expect(lifted("stand", "visor")).toEqual([0, 0]);
    expect(lifted("breath-a", "visor")).toEqual([0.5, 0.5]);
    expect(lifted("breath-b", "visor")).toEqual([1, 1]);
    expect(lifted("breath-b", "skin")).toEqual([1]);
    expect(lifted("breath-b", "boot")).toEqual([0, 0]);
    expect(lifted("pass-a", "visor")).toEqual([1, 1]);
    expect(lifted("pass-a", "skin")).toEqual([0]);
    expect(lifted("contact-a", "visor")).toEqual([0, 0]);
  });

  it("turns in the nearest of sixteen heading buckets (#4060)", () => {
    expect(STACK_HEADINGS).toBe(16);
    expect(headingBucket(0)).toBe(0);
    expect(headingBucket(Math.PI / 2)).toBe(4);
    expect(headingBucket(Math.PI)).toBe(8);
    expect(headingBucket(-Math.PI / 8)).toBe(15);
    expect(headingBucket(Math.PI * 2)).toBe(0);
    expect(headingBucket(Math.PI / 16 - 0.01)).toBe(0);
    expect(headingBucket(Math.PI / 16 + 0.01)).toBe(1);
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(headingBucket(bucketFacing(bucket))).toBe(bucket);
    }
  });

  it("draws a heading it does not bake as its mirror image, in the mirrored pose (#4060)", () => {
    expect(STACK_BAKED_HEADINGS).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      for (const pose of STACK_POSES) {
        const frame = bakedFrame(bucket, pose);
        expect(STACK_BAKED_HEADINGS).toContain(frame.bucket);
        if (!frame.flipped) {
          expect(frame).toEqual({ bucket, pose, flipped: false });
          continue;
        }
        // Flipped, the baked frame is the one wanted, polygon for polygon.
        expect(placed(frame.pose, bucketFacing(frame.bucket), true)).toEqual(
          placed(pose, bucketFacing(bucket)),
        );
      }
    }
  });


  it("eases to a new heading the short way, one bucket a frame at most, in 0.12 s (#4060)", () => {
    expect(shortTurn(1, 15)).toBe(-2);
    expect(shortTurn(15, 1)).toBe(2);
    expect(shortTurn(0, 8)).toBe(8);
    let turn = stepTurn(undefined, 14, 0);
    expect(turn.drawn).toBe(14);
    const drawn: number[] = [];
    for (let now = 1; now <= 1 + STACK_TURN_SECONDS + 0.05; now += 1 / 60) {
      const before = turn.drawn;
      turn = stepTurn(turn, 3, now);
      expect(Math.abs(shortTurn(before, turn.drawn))).toBeLessThanOrEqual(1);
      drawn.push(turn.drawn);
    }
    // 14 to 3 is five buckets on through 0, not eleven back.
    expect([...new Set(drawn)]).toEqual([14, 15, 0, 1, 2, 3]);
    expect(turn.drawn).toBe(3);
  });

  /** `stackPose` of a body that has walked `walked` units, stopped `stoppedFor` seconds ago. */
  const pose = (walked: number, stoppedFor: number, now = 0, reducedMotion = false) =>
    stackPose({ casting: false, walked, stoppedFor, now, phase: 0, reducedMotion, limping: false });

  it("walks its four frames by the distance walked, however fast (#4060)", () => {
    const quarter = STACK_STRIDE_UNITS / 4;
    expect([0, 1, 2, 3, 4].map((k) => pose(k * quarter + 1, 0))).toEqual([
      "contact-a",
      "pass-a",
      "contact-b",
      "pass-b",
      "contact-a",
    ]);
  });

  it("settles its cape through a passing frame once it stops, then breathes every 3 s", () => {
    expect(pose(1, 0.1)).toBe("pass-a");
    expect(pose(STACK_STRIDE_UNITS / 2 + 1, 0.1)).toBe("pass-b");
    expect(pose(1, STACK_CAPE_SETTLE_SECONDS)).toBe("stand");
    const breaths = Array.from({ length: 30 }, (_, i) => pose(0, 10, i / 10));
    expect(breaths[0]).toBe("stand");
    expect(breaths[15]).toBe("breath-b");
    expect(new Set(breaths)).toEqual(new Set(["stand", "breath-a", "breath-b"]));
    expect(
      stackPose({
        casting: false,
        walked: 0,
        stoppedFor: 10,
        now: 0,
        phase: 0.5,
        reducedMotion: false,
        limping: false,
      }),
    ).toBe("breath-b");
  });

  it("strides, sways, breathes and leans only when reduced motion is off", () => {
    expect(
      stackPose({
        casting: true,
        walked: 0,
        stoppedFor: 0,
        now: 0,
        phase: 0,
        reducedMotion: false,
        limping: true,
      }),
    ).toBe("cast");
    expect(
      stackPose({
        casting: true,
        walked: 0,
        stoppedFor: 0,
        now: 0,
        phase: 0,
        reducedMotion: true,
        limping: false,
      }),
    ).toBe("stand");
    expect(pose(20, 0, 0, true)).toBe("stand");
    expect(pose(1, 0.1, 0, true)).toBe("stand");
    expect(pose(0, 10, 1.5, true)).toBe("stand");
  });

  /** A crippled body (#4728) that has walked `walked` units, walking still unless `stoppedFor`. */
  const limp = (walked: number, overrides: Partial<StackPoseState> = {}): StackPoseState => ({
    casting: false,
    walked,
    stoppedFor: 0,
    now: 0,
    phase: 0,
    reducedMotion: false,
    limping: true,
    ...overrides,
  });
  /** How much of one stride, sampled every unit, each walk frame holds. */
  const shares = (limping: boolean): Record<string, number> => {
    const held: Record<string, number> = {};
    for (let walked = 0.5; walked < STACK_STRIDE_UNITS; walked += 1) {
      const frame = stackPose(limp(walked, { limping }));
      held[frame] = (held[frame] ?? 0) + 1 / STACK_STRIDE_UNITS;
    }
    return held;
  };

  it("strides evenly without a limp (#4728)", () => {
    for (const share of Object.values(shares(false))) {
      expect(share).toBeCloseTo(0.25, 2);
    }
  });

  it("limps: long on the bad leg, contact-a, short on contact-b (#4728)", () => {
    const held = shares(true);
    expect(held["contact-a"]).toBeCloseTo(0.45, 1);
    expect(held["pass-a"]).toBeCloseTo(0.2, 1);
    expect(held["contact-b"]).toBeCloseTo(0.15, 1);
    expect(held["pass-b"]).toBeCloseTo(0.2, 1);
    // Every stride the same: the bad leg never changes.
    expect(stackPose(limp(STACK_STRIDE_UNITS * 3 + 1))).toBe("contact-a");
  });

  it("sinks onto the bad leg, mid contact-a, and nowhere else (#4728)", () => {
    const r = 12;
    const dips = Array.from({ length: STACK_STRIDE_UNITS }, (_, walked) =>
      limpDip(limp(walked + 0.5), r),
    );
    const deepest = Math.max(...dips);
    expect(deepest).toBeGreaterThan(LIMP_DIP * 0.95);
    expect(deepest).toBeLessThanOrEqual(LIMP_DIP);
    // Deepest in the middle of contact-a, its first 45 %.
    expect(dips.indexOf(deepest) / STACK_STRIDE_UNITS).toBeCloseTo(0.225, 1);
    dips.forEach((dip, walked) => {
      const frame = stackPose(limp(walked + 0.5));
      if (frame === "contact-a") {
        expect(dip).toBeGreaterThan(0);
      } else {
        expect(dip).toBe(0);
      }
    });
    // A bigger body sinks further.
    expect(limpDip(limp(STACK_STRIDE_UNITS * 0.225), 24)).toBeCloseTo(
      2 * limpDip(limp(STACK_STRIDE_UNITS * 0.225), 12),
    );
  });

  it("does not sink standing, casting, unhurt or under reduced motion (#4728)", () => {
    const middle = STACK_STRIDE_UNITS * 0.225;
    expect(limpDip(limp(middle), 12)).toBeGreaterThan(0);
    expect(limpDip(limp(middle, { reducedMotion: true }), 12)).toBe(0);
    expect(limpDip(limp(middle, { casting: true }), 12)).toBe(0);
    expect(limpDip(limp(middle, { limping: false }), 12)).toBe(0);
    expect(limpDip(limp(middle, { stoppedFor: 1 }), 12)).toBe(0);
  });

  it("faces its visor the way it faces, and rises a full stack", () => {
    const tones = stackTones(0x59c2ff, undefined, WARRIOR_OUTFIT, undefined);
    const layers = stackLayers(
      stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY),
      Math.PI / 2,
      12,
      tones,
      "average",
    );
    const visor = layers.filter((layer) => layer.colour === stackShadeOfVisor);
    const mid = (points: readonly { readonly x: number; readonly y: number }[]) =>
      points.reduce((sum, p) => sum + p.x, 0) / points.length;
    // Facing down the screen: the visor sits on the helmet's centre line, at its front.
    expect(visor).toHaveLength(2);
    for (const layer of visor) {
      expect(mid(layer.points)).toBeCloseTo(0, 5);
    }
    const top = Math.min(...layers.flatMap((layer) => layer.points.map((p) => p.y)));
    expect(top).toBeLessThan(-STACK_HEIGHT * 12);
    expect(top).toBeGreaterThan(-STACK_HEIGHT * 12 - 12);
  });

  it("wears its own cape's colours, or the body colour darker without one", () => {
    expect(stackTones(0x59c2ff, undefined, WARRIOR_OUTFIT, undefined).cape).toBe(0x357499);
    expect(stackTones(0x59c2ff, undefined, WARRIOR_OUTFIT, undefined).trim).toBe(0x357499);
    const cape = { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] };
    expect(stackTones(0x59c2ff, cape, WARRIOR_OUTFIT, undefined)).toMatchObject({
      cape: 0x203040,
      trim: 0xc0a060,
      crest: 0xc0a060,
    });
  });

  it("trims a cape's hem and leaves the rest of its back plain", () => {
    const tones = stackTones(
      0x59c2ff,
      { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] },
      WARRIOR_OUTFIT,
      undefined,
    );
    const slices = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY);
    const layers = stackLayers(slices, 0, 12, tones, "average");
    let cape = 0;
    let at = 0;
    for (const slice of slices) {
      if (slice.tone === "cape") {
        const tone = cape === 0 ? tones.trim : tones.cape;
        expect(layers[at]?.colour).toBe(stackShade(tone, slice.light));
        cape += 1;
      }
      at += slice.parts.length;
    }
    expect(cape).toBeGreaterThan(2);
  });

  it("keeps the body's frames as they were when lifts replaced `same` (#4171)", () => {
    // FNV-1a of the stand and contact-a layers, measured before the change;
    // contact-a again when its cape stopped swaying with the walk (#4312).
    const fingerprint = (pose: (typeof STACK_POSES)[number]): number => {
      const tones = stackTones(
        0x3366cc,
        { main: 0x8a2a2a, trim: 0xc9a227, emblem: "", palette: [] },
        WARRIOR_OUTFIT,
        undefined,
      );
      const text = JSON.stringify(
        stackLayers(
          stackSlices(pose, WARRIOR_OUTFIT, undefined, AVERAGE_BODY),
          1.3,
          21,
          tones,
          "average",
        ).map((layer) => [layer.colour, layer.points.map((p) => [p.x.toFixed(4), p.y.toFixed(4)])]),
      );
      let hash = 2166136261;
      for (let i = 0; i < text.length; i += 1) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
      }
      return hash;
    };
    expect(fingerprint("stand")).toBe(1718110711);
    expect(fingerprint("contact-a")).toBe(1771380668);
  });

  describe("height and build (#4176)", () => {
    const tones = stackTones(0x59c2ff, undefined, WARRIOR_OUTFIT, undefined);
    const layersOf = (body: FigureBody, facing = Math.PI / 2) =>
      stackLayers(
        stackSlices("stand", WARRIOR_OUTFIT, undefined, body),
        facing,
        12,
        tones,
        body.height,
      );
    const top = (body: FigureBody): number =>
      Math.min(...layersOf(body).flatMap((layer) => layer.points.map((p) => p.y)));
    const width = (body: FigureBody): number => {
      const ys = stackSlices("stand", WARRIOR_OUTFIT, undefined, body).flatMap((slice) =>
        slice.parts.flat().map((p) => p.y),
      );
      return Math.max(...ys) - Math.min(...ys);
    };

    it("stands a short figure lower and a tall one higher than the average, as wide", () => {
      const short = top({ height: "short", build: "average" });
      const tall = top({ height: "tall", build: "average" });
      expect(short).toBeGreaterThan(top(AVERAGE_BODY));
      expect(tall).toBeLessThan(top(AVERAGE_BODY));
      expect(
        stackSlices("stand", WARRIOR_OUTFIT, undefined, { height: "tall", build: "average" }),
      ).toEqual(stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY));
    });

    it("widens a heavy figure and narrows a lean one, the slices and lifts the same", () => {
      const lean = { height: "average", build: "lean" } as const;
      const heavy = { height: "average", build: "heavy" } as const;
      expect(width(lean)).toBeLessThan(width(AVERAGE_BODY));
      expect(width(heavy)).toBeGreaterThan(width(AVERAGE_BODY));
      const lifts = (body: FigureBody) =>
        stackSlices("stand", WARRIOR_OUTFIT, undefined, body).map((slice) => slice.lift);
      expect(lifts(lean)).toEqual(lifts(AVERAGE_BODY));
      expect(lifts(heavy)).toEqual(lifts(AVERAGE_BODY));
    });

    it("leans a heavy figure's head forward along its heading, its boots where they were", () => {
      const heavy = { height: "average", build: "heavy" } as const;
      const head = (body: FigureBody) => {
        const slices = stackSlices("stand", WARRIOR_OUTFIT, undefined, body);
        return slices[slices.length - 1]?.parts.flat().map((p) => p.x) ?? [];
      };
      const boots = (body: FigureBody) =>
        stackSlices("stand", WARRIOR_OUTFIT, undefined, body)[0]
          ?.parts.flat()
          .map((p) => p.x);
      expect(Math.max(...head(heavy))).toBeGreaterThan(Math.max(...head(AVERAGE_BODY)));
      expect(boots(heavy)).toEqual(boots(AVERAGE_BODY));
    });
  });

  it("drops a cape's slices, not their lifts, from a figure without one", () => {
    const caped = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY);
    const bare = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY, false);
    expect(bare.some((slice) => slice.tone === "cape")).toBe(false);
    expect(stackLifts(bare)).toBe(stackLifts(caped));
    const helmet = (slices: typeof caped): number | undefined =>
      slices.find((slice) => slice.tone === "visor")?.lift;
    expect(helmet(bare)).toBe(helmet(caped));
  });
});

describe("creature figures (#4171)", () => {
  const radius = (slice: StackSlice<number>): number =>
    Math.max(...slice.parts.flatMap((part) => part.map((p) => Math.hypot(p.x, p.y))));

  it("turns a nature spirit's holy stag in 16 headings: long in profile, antlered over its head, gold, its legs fading below (#4430)", () => {
    expect(creatureStack("nature-spirit")).toEqual({ headings: STACK_HEADINGS, poses: ["stand"] });
    const slices = creatureSlices("nature-spirit", "stand") ?? [];
    // Its hooves float over the ground, its antlers no higher than a ghost's head.
    const lowest = Math.min(...slices.map((slice) => slice.lift));
    const top = stackLifts(slices) - 1;
    expect(lowest).toBeGreaterThanOrEqual(4);
    expect(top).toBeLessThanOrEqual(STACK_SLICES - 2);
    expect(top - lowest).toBeGreaterThanOrEqual(18);
    // An animal side on: far longer nose to tail than it is wide.
    const points = slices.flatMap((slice) => slice.parts.flat());
    const long = Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x));
    const wide = Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y));
    expect(long).toBeGreaterThan(2.5 * wide);
    // The head is the darkest-eyed lift; antlers and halo rise above it, forking to both sides.
    const eye = slices.find((slice) => slice.tone === 0x101418);
    const crown = slices.filter((slice) => slice.lift > (eye?.lift ?? top) + 2);
    expect(crown.length).toBeGreaterThanOrEqual(5);
    const crownPoints = crown.flatMap((slice) => slice.parts.flat());
    expect(crownPoints.some((p) => p.y < -0.15) && crownPoints.some((p) => p.y > 0.15)).toBe(true);
    // Gold, never the ritualist's green: red over green over blue, but its eyes.
    for (const slice of slices.filter((slice) => slice !== eye && slice.tone !== 0x101418)) {
      const [r, g, b] = [slice.tone >> 16, (slice.tone >> 8) & 0xff, slice.tone & 0xff];
      expect(r >= g && g > b, slice.tone.toString(16)).toBe(true);
    }
    const alpha = (lift: number): number =>
      Math.max(...slices.filter((slice) => slice.lift === lift).map((slice) => slice.alpha));
    expect(alpha(lowest)).toBeLessThan(0.5);
    expect(alpha(top)).toBe(1);
    for (let lift = lowest + 1; lift <= top; lift += 1) {
      expect(alpha(lift), `lift ${String(lift)}`).toBeGreaterThanOrEqual(alpha(lift - 1));
    }
  });

  it("turns a binding spirit's ghost in 16 headings, wider at its reaching arm than at its hem, its mist fading below (#4428)", () => {
    expect(creatureStack("binding-spirit")).toEqual({ headings: STACK_HEADINGS, poses: ["stand"] });
    const slices = creatureSlices("binding-spirit", "stand") ?? [];
    // A bare head's height, a body's but its crest, its hem floating over the ground.
    expect(stackLifts(slices)).toBe(STACK_SLICES - 1);
    const lowest = Math.min(...slices.map((slice) => slice.lift));
    expect(lowest).toBeGreaterThanOrEqual(4);
    const at = (lift: number): readonly StackSlice<number>[] =>
      slices.filter((slice) => slice.lift === lift);
    const reach = (lift: number): number => Math.max(...at(lift).map((slice) => radius(slice)));
    const alpha = (lift: number): number => Math.max(...at(lift).map((slice) => slice.alpha));
    const arm = Math.max(...slices.map((slice) => radius(slice)));
    expect(arm).toBeGreaterThan(2 * reach(lowest));
    // The arm reaches forward, on one side: `x` forward, `y` right.
    const hand = slices
      .flatMap((slice) => slice.parts.flat())
      .reduce((a, b) => (b.x > a.x ? b : a));
    expect(hand.x).toBeGreaterThan(0.9);
    expect(hand.y).toBeGreaterThan(0.5);
    const top = stackLifts(slices) - 1;
    expect(alpha(lowest)).toBeLessThan(0.5);
    expect(alpha(top)).toBe(1);
    for (let lift = lowest + 1; lift <= top; lift += 1) {
      expect(alpha(lift), `lift ${String(lift)}`).toBeGreaterThanOrEqual(alpha(lift - 1));
    }
  });

  it("turns a ghostly hero in 8 headings and walks it in 3 poses, translucent and caped in nothing", () => {
    const stack = creatureStack("ghostly-hero");
    expect(stack?.headings).toBe(8);
    expect(stack?.poses).toEqual(["stand", "stride-a", "stride-b"]);
    for (const pose of stack?.poses ?? []) {
      const slices = creatureSlices("ghostly-hero", pose) ?? [];
      expect(slices.length).toBeGreaterThan(0);
      expect(slices.every((slice) => slice.alpha === 0.75)).toBe(true);
    }
    expect(creatureSlices("ghostly-hero", "stride-a")).not.toEqual(
      creatureSlices("ghostly-hero", "stride-b"),
    );
  });

  it("restarts the ghost's axe at the hand and paints it under the head above it", () => {
    const slices = creatureSlices("ghostly-hero", "stand") ?? [];
    const haft = slices.find((slice) => slice.tone === 0x6a4a2c);
    expect(haft?.lift).toBe(8);
    // A body's 28 lifts; the axe, restarting at the hand, adds none.
    expect(stackLifts(slices)).toBe(STACK_SLICES);
    // Listed after the helmet, painted before it: slices go up by lift.
    const layers = creatureLayers(slices, 0, 12);
    const haftAt = layers.findIndex((layer) => layer.colour === stackShade(0x6a4a2c, 0.8));
    const visorAt = layers.findIndex((layer) => layer.colour === stackShade(0x101014, 1));
    expect(haftAt).toBeGreaterThanOrEqual(0);
    expect(haftAt).toBeLessThan(visorAt);
  });

  const MINIONS = [
    "bone-minion",
    "bone-horror",
    "bone-fiend",
    "vampiric-horror",
    "shambling-horror",
    "jagged-horror",
    "flesh-golem",
  ] as const;
  /** How far `look`'s figure reaches from its feet, drawn, at its widest. */
  const footprint = (look: (typeof MINIONS)[number]): number =>
    Math.max(...(creatureSlices(look, "stand") ?? []).map(radius)) * CREATURE_DRAWN_RADIUS[look];

  it("turns every minion in 8 headings and walks it in 3 poses (#4172)", () => {
    for (const look of MINIONS) {
      const stack = creatureStack(look);
      expect(stack?.headings).toBe(8);
      expect(stack?.poses).toEqual(["stand", "stride-a", "stride-b"]);
      for (const pose of stack?.poses ?? []) {
        expect(creatureSlices(look, pose)?.length).toBeGreaterThan(0);
      }
      expect(creatureSlices(look, "stride-a")).not.toEqual(creatureSlices(look, "stride-b"));
    }
  });

  it("makes the flesh golem the widest minion and taller than a horror, the bone minion the smallest", () => {
    const golem = footprint("flesh-golem");
    const minion = footprint("bone-minion");
    for (const look of MINIONS) {
      expect(footprint(look)).toBeLessThanOrEqual(golem);
      expect(footprint(look)).toBeGreaterThanOrEqual(minion);
    }
    expect(footprint("bone-horror")).toBeGreaterThan(minion);
    expect(footprint("bone-horror")).toBeLessThan(golem);
    const tall = (look: (typeof MINIONS)[number]): number =>
      stackLifts(creatureSlices(look, "stand") ?? []) * CREATURE_DRAWN_RADIUS[look];
    expect(tall("flesh-golem")).toBeGreaterThan(tall("bone-horror"));
    expect(tall("bone-minion")).toBeLessThan(tall("bone-horror"));
  });

  it("gives each horror its own cue over the shared build", () => {
    const horrors = MINIONS.filter((look) => look.endsWith("horror") || look === "bone-fiend");
    const builds = horrors.map((look) => JSON.stringify(creatureSlices(look, "stand")));
    expect(new Set(builds).size).toBe(horrors.length);
    expect(creatureSlices("vampiric-horror", "stand")?.some((s) => s.tone === 0x7a1f2b)).toBe(true);
  });

  it("draws every creature look as a figure (#4173)", () => {
    for (const look of CREATURE_LOOKS) {
      expect(creatureStack(look), look).toBeDefined();
      expect(creatureSlices(look, "stand")?.length, look).toBeGreaterThan(0);
    }
  });

  it("picks a creature's heading and pose from a body's", () => {
    const ghost = creatureStack("ghostly-hero");
    expect(ghost && creatureBucket(ghost, 2)).toBe(1);
    expect(ghost && creatureBucket(ghost, 15)).toBe(0);
    const spirit = creatureStack("nature-spirit");
    expect(spirit && creatureBucket(spirit, 7)).toBe(7);
    expect(ghost && creaturePose(ghost, "contact-a")).toBe("stride-a");
    expect(spirit && creaturePose(spirit, "contact-a")).toBe("stand");
    expect(ghost && creaturePose(ghost, "contact-b")).toBe("stride-b");
    expect(ghost && creaturePose(ghost, "pass-a")).toBe("stand");
    expect(ghost && creaturePose(ghost, "cast")).toBe("stand");
  });

  it("keeps the humanoid creatures' layers as they were when the player body path went (#5183)", () => {
    // FNV-1a of every pose in every heading, measured before the legacy
    // player outfits were deleted: these creatures still draw through slices.
    const fingerprint = (look: CreatureLook): number => {
      const stack = creatureStack(look);
      const text = JSON.stringify(
        stack?.poses.flatMap((pose) =>
          Array.from({ length: stack.headings }, (_, bucket) =>
            creatureLayers(creatureSlices(look, pose) ?? [], creatureFacing(stack, bucket), 21).map(
              (layer) => [layer.colour, layer.points.map((p) => [p.x.toFixed(4), p.y.toFixed(4)])],
            ),
          ),
        ),
      );
      let hash = 2166136261;
      for (let i = 0; i < text.length; i += 1) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
      }
      return hash;
    };
    expect({
      "guild-lord": fingerprint("guild-lord"),
      priest: fingerprint("priest"),
      "ghostly-hero": fingerprint("ghostly-hero"),
    }).toMatchInlineSnapshot(`
      {
        "ghostly-hero": 3397323185,
        "guild-lord": 1376020168,
        "priest": 1191405589,
      }
    `);
  });
});

describe("pet and NPC figures (#4173)", () => {
  const WALKERS = ["beast", "rat", "guard", "priest", "guild-lord"] as const;

  it("turns every pet and NPC in 8 headings and walks it in 3 poses, each stride its own figure", () => {
    for (const look of WALKERS) {
      const stack = creatureStack(look);
      expect(stack?.headings).toBe(8);
      expect(stack?.poses).toEqual(["stand", "stride-a", "stride-b"]);
      for (const pose of stack?.poses ?? []) {
        expect((creatureSlices(look, pose) ?? []).length).toBeGreaterThan(0);
      }
      expect(creatureSlices(look, "stride-a")).not.toEqual(creatureSlices(look, "stride-b"));
    }
  });

  it("swaps a beast's diagonal legs in a stride and keeps the rest of it still", () => {
    const [a, b, still] = (["stride-a", "stride-b", "stand"] as const).map(
      (pose) => creatureSlices("beast", pose) ?? [],
    );
    const legs = (slices: readonly StackSlice<number>[]): readonly StackSlice<number>[] =>
      slices.slice(0, 3);
    expect(legs(a ?? [])).not.toEqual(legs(b ?? []));
    expect(legs(a ?? [])).not.toEqual(legs(still ?? []));
    // The body, head and ears do not stride; only the tail sways.
    const body = (slices: readonly StackSlice<number>[]): readonly StackSlice<number>[] =>
      slices.slice(3, 8);
    expect(body(a ?? [])).toEqual(body(b ?? []));
  });

  it("gives a rat a longer tail than a beast, and no ears", () => {
    const tail = (look: "beast" | "rat"): number =>
      (creatureSlices(look, "stand") ?? []).filter((slice) =>
        slice.parts.every((part) => part.every((p) => p.x < -0.6)),
      ).length;
    expect(tail("rat")).toBeGreaterThan(tail("beast"));
    const triangles = (look: "beast" | "rat"): number =>
      (creatureSlices(look, "stand") ?? []).filter((slice) =>
        slice.parts.some((part) => part.length === 3),
      ).length;
    expect(triangles("beast")).toBe(1);
    expect(triangles("rat")).toBe(0);
  });

  it("raises a guard's spear from the hand to over its helmet, beside a shield", () => {
    const slices = creatureSlices("guard", "stand") ?? [];
    const haft = slices.filter((slice) => slice.tone === 0x6a4a2c);
    expect(haft[0]?.lift).toBe(8);
    // Its helmet, crestless, tops out a lift under a body's; the spear clears it.
    const helmet = Math.max(
      ...slices.filter((slice) => slice.tone === 0x9aa0a8).map((slice) => slice.lift),
    );
    const tip = slices.filter((slice) => slice.tone === 0xc9ced6);
    expect(tip.length).toBe(3);
    expect(Math.min(...tip.map((slice) => slice.lift))).toBeGreaterThan(helmet);
    expect(slices.some((slice) => slice.tone === 0xc9a227)).toBe(true);
  });

  it("stands a guild lord 1.25 of a warrior's height, helm to feet (#4173)", () => {
    const height = (layers: readonly { points: readonly { y: number }[] }[]): number => {
      const ys = layers.flatMap((layer) => layer.points.map((p) => p.y));
      return Math.max(...ys) - Math.min(...ys);
    };
    const warrior = WARRIOR_OUTFIT;
    const body = stackLayers(
      stackSlices("stand", warrior, undefined, AVERAGE_BODY),
      0,
      STACK_BAKE_RADIUS,
      stackTones(0x59c2ff, undefined, warrior, undefined),
      "average",
    );
    const lord = creatureLayers(
      creatureSlices("guild-lord", "stand") ?? [],
      0,
      CREATURE_DRAWN_RADIUS["guild-lord"],
    );
    expect(height(lord) / height(body)).toBeCloseTo(1.25, 2);
  });

  it("wears no cape, crest or team on a guard or a priest; a guild lord its red cape", () => {
    const tones = (look: "guard" | "priest" | "guild-lord"): Set<number> =>
      new Set((creatureSlices(look, "stand") ?? []).map((slice) => slice.tone));
    for (const look of ["guard", "priest"] as const) {
      expect(tones(look).has(0x8a2a2a)).toBe(false);
    }
    expect(tones("guild-lord").has(0x8a2a2a)).toBe(true);
    // A guard is steel, never a body's friend or foe colour.
    expect(tones("guard").has(0x6c727c)).toBe(true);
    expect(stackLifts(creatureSlices("guard", "stand") ?? [])).toBe(
      stackLifts(creatureSlices("guard", "stride-a") ?? []),
    );
  });
});

describe("a figure lying on its back (#4286)", () => {

  it("lays its shadow 1.5 by 0.65 radii along its body, centred 1.2 radii behind its feet", () => {
    const shadow = lyingShadow(100, 50, 10, 0);
    const xs = shadow.map((p) => p.x);
    const ys = shadow.map((p) => p.y);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(88);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(30);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThanOrEqual(13 * VIEW_SQUASH);
    // Facing the camera, it lies up the screen, squashed onto the ground.
    const down = lyingShadow(100, 50, 10, Math.PI / 2).map((p) => p.y);
    expect((Math.min(...down) + Math.max(...down)) / 2).toBeCloseTo(50 - 12 * VIEW_SQUASH);
  });
});

describe("knockdownBlend (#4286)", () => {
  it("tips over at the start of a 2 s knockdown, lies in the middle, and gets up at the end", () => {
    expect(knockdownBlend(2, 2, false)).toEqual({
      standingAlpha: 1,
      lyingAlpha: 0,
      lyingStretch: 1.3,
    });
    const half = knockdownBlend(2 - KNOCKDOWN_FALL_SECONDS / 2, 2, false);
    expect(half.lyingAlpha).toBeCloseTo(0.5);
    expect(half.standingAlpha).toBeCloseTo(0.5);
    expect(half.lyingStretch).toBeCloseTo(1.15);
    expect(knockdownBlend(1, 2, false)).toEqual({
      standingAlpha: 0,
      lyingAlpha: 1,
      lyingStretch: 1,
    });
    const rising = knockdownBlend(KNOCKDOWN_RISE_SECONDS / 2, 2, false);
    expect(rising.lyingAlpha).toBeCloseTo(0.5);
    expect(rising.standingAlpha).toBeCloseTo(0.5);
    expect(knockdownBlend(0, 2, false).standingAlpha).toBe(1);
  });

  it("shares a 0.3 s knockdown between its fall and its rise, never both faded out", () => {
    const share = 0.3 / (KNOCKDOWN_FALL_SECONDS + KNOCKDOWN_RISE_SECONDS);
    const fall = KNOCKDOWN_FALL_SECONDS * share;
    // Down at the moment the fall ends and the rise begins.
    expect(knockdownBlend(0.3 - fall, 0.3, false).lyingAlpha).toBeCloseTo(1);
    for (let remaining = 0.3; remaining >= 0; remaining -= 0.01) {
      const blend = knockdownBlend(remaining, 0.3, false);
      expect(blend.standingAlpha).toBeGreaterThanOrEqual(0);
      expect(blend.lyingAlpha).toBeGreaterThanOrEqual(0);
      expect(blend.standingAlpha + blend.lyingAlpha).toBeCloseTo(1);
    }
  });

  it("lies the whole knockdown, unstretched, with reduced motion", () => {
    for (const remaining of [2, 1.95, 1, 0.1, 0]) {
      expect(knockdownBlend(remaining, 2, true)).toEqual({
        standingAlpha: 0,
        lyingAlpha: 1,
        lyingStretch: 1,
      });
    }
  });
});

describe("a body without its arms (#4349)", () => {
  it("keeps every lift of the body, and has fewer slices", () => {
    const whole = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY);
    const bare = stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY, true, false);
    expect(bare.length).toBeLessThan(whole.length);
    expect(stackLifts(bare)).toBe(stackLifts(whole));
    expect(bare.length).toBe(whole.length - 7);
  });
});
