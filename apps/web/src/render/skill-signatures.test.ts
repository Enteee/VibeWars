import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import { DEBRIS_SECONDS, ROCK, ROCK_GLOW, SHADOW, TELEGRAPH_SECONDS } from "./meteor-shower.js";
import {
  pulsesBetween,
  pulseTimes,
  signatureOf,
  SKILL_SIGNATURES,
  type CastFrame,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactFrame,
  type ImpactHit,
  type ProjectileFrame,
  type SignaturePainter,
} from "./skill-signatures.js";

const METEOR = "elementalist.meteor-shower";

/** A painter keeping each shape with the fill colour it was drawn in. */
function recorder(): SignaturePainter & {
  shapes: { name: string; colour: number; args: number[] }[];
} {
  const shapes: { name: string; colour: number; args: number[] }[] = [];
  let colour = -1;
  const shape =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, colour, args });
    };
  return {
    shapes,
    fillStyle: (fill: number) => {
      colour = fill;
    },
    fillCircle: shape("fillCircle"),
    fillPoints: (points: readonly unknown[]) => {
      shapes.push({ name: "fillPoints", colour, args: [points.length] });
    },
    strokePoints: () => undefined,
    fillTriangle: shape("fillTriangle"),
    lineStyle: () => undefined,
    lineBetween: shape("lineBetween"),
    strokeCircle: shape("strokeCircle"),
  };
}

function meteorArt(): GroundPulseArt {
  const art = signatureOf(METEOR)?.groundPulse;
  if (art === undefined) {
    throw new Error("Meteor Shower has no pulse art");
  }
  return art;
}

/** A Meteor Shower that began at 10 s: strikes at 10, 13 and 16, over at 19. */
function frame(clock: number, at: Partial<GroundPulseFrame> = {}): GroundPulseFrame {
  return {
    x: 200,
    y: 300,
    radius: 40,
    clock,
    startedAt: 10,
    endsAt: 19,
    pulses: [10, 13, 16],
    reducedMotion: false,
    seed: 7,
    ...at,
  };
}

function painted(at: GroundPulseFrame): ReturnType<typeof recorder>["shapes"] {
  const painter = recorder();
  const art = meteorArt();
  art.paintGround(painter, at);
  art.paintBurst(painter, at);
  art.paintAir(painter, at);
  return painter.shapes;
}

/** The widest shadow drawn, px: the telegraph's outer ring; 0 for none. */
function shadowWidth(at: GroundPulseFrame): number {
  return Math.max(
    0,
    ...painted(at)
      .filter((shape) => shape.name === "fillCircle" && shape.colour === SHADOW)
      .map((shape) => 2 * (shape.args[2] ?? 0)),
  );
}

/** The rock shapes drawn: the thrown chunks, between strikes. */
function chunks(at: GroundPulseFrame): number {
  return painted(at).filter((shape) => shape.name === "fillPoints" && shape.colour === ROCK).length;
}

function rocks(at: GroundPulseFrame): number {
  return painted(at).filter((shape) => shape.colour === ROCK_GLOW).length;
}

describe("the signature registry (#5272)", () => {
  it("names only real skills", () => {
    for (const id of Object.keys(SKILL_SIGNATURES)) {
      expect(getSkill(id), id).toBeDefined();
    }
  });

  it("has no look for a skill it does not name", () => {
    expect(signatureOf("no-such-skill")).toBeUndefined();
  });

  it("works out Meteor Shower's strikes from when it began", () => {
    const skill = getSkill(METEOR);
    expect(skill).toBeDefined();
    expect(skill === undefined ? [] : pulseTimes(skill, 10)).toEqual([10, 13, 16]);
  });

  it("names the strikes since the last frame, once each", () => {
    expect(pulsesBetween([10, 13, 16], 12.9, 13)).toEqual([13]);
    expect(pulsesBetween([10, 13, 16], 13, 13.1)).toEqual([]);
  });
});

describe("Meteor Shower's look (#5272)", () => {
  it("foretells no strike sooner than a second ahead", () => {
    expect(shadowWidth(frame(13 - TELEGRAPH_SECONDS - 0.05))).toBe(0);
    expect(rocks(frame(13 - TELEGRAPH_SECONDS - 0.05))).toBe(0);
    expect(rocks(frame(13 - TELEGRAPH_SECONDS + 0.05))).toBeGreaterThan(0);
  });

  it("grows the shadow to the whole area by the strike", () => {
    const widths = [0, 0.25, 0.5, 0.75, 0.999].map((t) =>
      shadowWidth(frame(13 - TELEGRAPH_SECONDS + t * TELEGRAPH_SECONDS)),
    );
    for (let index = 1; index < widths.length; index += 1) {
      expect(widths[index]).toBeGreaterThan(widths[index - 1] ?? 0);
    }
    expect(widths[0]).toBeCloseTo(2 * 40 * 0.3, 0);
    expect(widths[4]).toBeCloseTo(2 * 40, 0);
  });

  it("foretells no strike the area ends before", () => {
    const early = { endsAt: 14 };
    expect(shadowWidth(frame(15.5, early))).toBe(0);
    expect(rocks(frame(15.5, early))).toBe(0);
  });

  it("throws rock as a strike lands, and none once it has come down", () => {
    expect(chunks(frame(13.2))).toBeGreaterThanOrEqual(8);
    expect(chunks(frame(13.2))).toBeLessThanOrEqual(12);
    expect(chunks(frame(13 + DEBRIS_SECONDS + 0.01))).toBe(0);
  });

  it("holds still under reduced motion: no fall, no thrown rock, the shadow whole", () => {
    const still = { reducedMotion: true };
    expect(rocks(frame(12.5, still))).toBe(0);
    expect(chunks(frame(13.2, still))).toBe(0);
    expect(shadowWidth(frame(12.1, still))).toBeCloseTo(2 * 40, 5);
  });

  it("leaves a scorch from the first strike, fading once the area is gone", () => {
    const art = meteorArt();
    expect(painted(frame(9.5))).toEqual([]);
    expect(painted(frame(11)).length).toBeGreaterThan(0);
    const faded = recorder();
    art.paintAftermath(faded, frame(19.5), 0.5);
    expect(faded.shapes.length).toBeGreaterThan(0);
  });

  it("reaches up and to the left of the area, where the rock falls from", () => {
    const box = meteorArt().bounds(200, 300, 40);
    expect(box.left).toBeLessThan(200 - 40);
    expect(box.top).toBeLessThan(300 - 40);
    expect(box.right).toBeGreaterThanOrEqual(200 + 40);
  });
});

/** A painter keeping each shape with the alpha it was drawn at, and its points. */
function alphaRecorder(): SignaturePainter & {
  shapes: { name: string; alpha: number; args: number[] }[];
} {
  const shapes: { name: string; alpha: number; args: number[] }[] = [];
  let fill = 1;
  let line = 1;
  const filled =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, alpha: fill, args });
    };
  const stroked =
    (name: string) =>
    (...args: number[]): void => {
      shapes.push({ name, alpha: line, args });
    };
  const points =
    (name: string, alpha: () => number) =>
    (list: readonly { x: number; y: number }[]): void => {
      shapes.push({ name, alpha: alpha(), args: list.flatMap((point) => [point.x, point.y]) });
    };
  return {
    shapes,
    fillStyle: (_colour: number, alpha: number) => {
      fill = alpha;
    },
    lineStyle: (_width: number, _colour: number, alpha: number) => {
      line = alpha;
    },
    fillCircle: filled("fillCircle"),
    fillTriangle: filled("fillTriangle"),
    fillPoints: points("fillPoints", () => fill),
    strokePoints: points("strokePoints", () => line),
    lineBetween: stroked("lineBetween"),
    strokeCircle: stroked("strokeCircle"),
  };
}

type Shapes = ReturnType<typeof alphaRecorder>["shapes"];

/** The shapes `paint` draws that can be seen: any alpha above nothing. */
function seen(paint: (painter: SignaturePainter) => void): Shapes {
  const painter = alphaRecorder();
  paint(painter);
  return painter.shapes.filter((shape) => shape.alpha > 0.001);
}

const FIRE_SKILLS = [
  "elementalist.fireball",
  "elementalist.flare",
  "elementalist.lava-arrows",
  "elementalist.meteor",
  "elementalist.immolate",
  "elementalist.searing-flames",
  "elementalist.rodgorts-invocation",
  "elementalist.mind-burn",
  "elementalist.mind-blast",
  "elementalist.glowing-gaze",
  "elementalist.phoenix",
  "elementalist.star-burst",
];

function hit(at: Partial<ImpactHit> = {}): ImpactHit {
  return { at: { x: 300, y: 300 }, tall: 28, damage: 1, burned: false, healed: false, ...at };
}

function strike(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return {
    at: { x: 300, y: 300 },
    radius: 40,
    caster: { x: 200, y: 260 },
    hits: [hit()],
    energy: false,
    burnSeconds: 3,
    age,
    reducedMotion: false,
    seed: 5,
    ...at,
  };
}

function cast(clock: number, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 90 },
    feet: { x: 100, y: 110 },
    beat: { phase: "casting", skillId: "x", progress: (clock % 2) / 2, seconds: 2 },
    clock,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function shot(clock: number, at: Partial<ProjectileFrame> = {}): ProjectileFrame {
  return {
    from: { x: 0, y: 0 },
    to: { x: 200, y: 0 },
    at: { x: 100, y: 0 },
    heading: 0,
    t: 0.5,
    flightSeconds: 1,
    clock,
    reducedMotion: false,
    seed: 2,
    ...at,
  };
}

describe("Fire Magic's signatures (#5279)", () => {
  it("gives each of the twelve a look of its own", () => {
    for (const id of FIRE_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      const signature = signatureOf(id);
      expect(signature?.impact ?? signature?.projectile, id).toBeDefined();
    }
    const impacts = FIRE_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
  });

  it.each(FIRE_SKILLS)("%s: a strike draws while it plays, nothing once it has played", (id) => {
    const art = signatureOf(id)?.impact;
    if (art === undefined) {
      return;
    }
    const paint = (frame: ImpactFrame) => (painter: SignaturePainter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    const healed = { hits: [hit({ healed: true, damage: 0 })] };
    expect(seen(paint(strike(0.05))).length).toBeGreaterThan(0);
    const life = art.life(strike(0));
    expect(life).toBeGreaterThan(0);
    expect(life).toBeLessThanOrEqual(10);
    for (const after of [strike(life + 0.01), strike(life + 0.01, healed)]) {
      expect(seen(paint(after))).toEqual([]);
    }
  });

  it.each(FIRE_SKILLS)(
    "%s: nothing stays over a body past the 600 ms cap, nor past the still flash under reduced motion",
    (id) => {
      const art = signatureOf(id)?.impact;
      if (art === undefined) {
        return;
      }
      const air = (frame: ImpactFrame) => (painter: SignaturePainter) => {
        art.paintAir(painter, frame);
      };
      const variants: Partial<ImpactFrame>[] = [
        {},
        { energy: true },
        { hits: [hit({ healed: true, damage: 0 })] },
      ];
      for (const variant of variants) {
        for (const age of [AIR_CAP, 0.8, 1.5]) {
          expect(seen(air(strike(age, variant))), `${id} at ${String(age)} s`).toEqual([]);
        }
        for (const age of [STILL_FLASH, 0.4, 1.5]) {
          const still = strike(age, { ...variant, reducedMotion: true });
          expect(seen(air(still)), `${id} still at ${String(age)} s`).toEqual([]);
        }
      }
    },
  );
  it.each(FIRE_SKILLS)("%s: a strike holds still under reduced motion", (id) => {
    const art = signatureOf(id)?.impact;
    if (art === undefined) {
      return;
    }
    const paint = (age: number) => (painter: SignaturePainter) => {
      const frame = strike(age, { reducedMotion: true, energy: true });
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    // Past the still flash, which shows for its first frames as a pop, not a motion.
    expect(seen(paint(0.2))).toEqual(seen(paint(0.41)));
  });

  it.each(FIRE_SKILLS)("%s: a shot draws in flight, and holds still under reduced motion", (id) => {
    const art = signatureOf(id)?.projectile;
    if (art === undefined) {
      return;
    }
    const paint = (frame: ProjectileFrame) => (painter: SignaturePainter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    };
    expect(seen(paint(shot(3))).length).toBeGreaterThan(0);
    expect(seen(paint(shot(3, { reducedMotion: true })))).toEqual(
      seen(paint(shot(3.37, { reducedMotion: true }))),
    );
  });

  it.each(FIRE_SKILLS)(
    "%s: a cast draws as it grows, and holds still under reduced motion",
    (id) => {
      const art = signatureOf(id)?.cast;
      if (art === undefined) {
        return;
      }
      const paint = (frame: CastFrame) => (painter: SignaturePainter) => {
        art.paintGround(painter, frame);
        art.paintAir(painter, frame);
      };
      expect(seen(paint(cast(1))).length).toBeGreaterThan(0);
      expect(seen(paint(cast(0.4, { reducedMotion: true })))).toEqual(
        seen(paint(cast(1.3, { reducedMotion: true }))),
      );
    },
  );

  it("flares Searing Flames white-hot on a foe already burning, bigger than a fresh burn", () => {
    const art = signatureOf("elementalist.searing-flames")?.impact;
    const paint = (struck: ImpactHit) => (painter: SignaturePainter) => {
      art?.paintAir(painter, strike(0.1, { hits: [struck] }));
    };
    const hot = seen(paint(hit({ damage: 1 })));
    const fresh = seen(paint(hit({ damage: 0, burned: true })));
    expect(hot.length).toBeGreaterThan(fresh.length);
  });

  it("doubles Mind Burn's burst on the energy bonus", () => {
    const art = signatureOf("elementalist.mind-burn")?.impact;
    const widest = (struck: ImpactHit): number => {
      const painter = alphaRecorder();
      art?.paintAir(painter, strike(0.1, { hits: [struck] }));
      return Math.max(
        ...painter.shapes.filter((s) => s.name === "fillCircle").map((s) => s.args[2] ?? 0),
      );
    };
    expect(widest(hit({ damage: 2 }))).toBeGreaterThan(widest(hit({ damage: 1 })) * 1.5);
  });

  it("streams Mind Blast's motes back only when the caster gained energy", () => {
    const art = signatureOf("elementalist.mind-blast")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("drifts Phoenix's golden embers only onto an ally it healed", () => {
    const art = signatureOf("elementalist.phoenix")?.impact;
    const count = (healed: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.35, { hits: [hit({ healed })] }))).length;
    expect(count(false)).toBe(0);
    expect(count(true)).toBeGreaterThan(0);
  });

  it("stands Immolate's pillar under the body, not over it", () => {
    const art = signatureOf("elementalist.immolate")?.impact;
    const triangles = (paint: (painter: SignaturePainter) => void): Shapes =>
      seen(paint).filter((shape) => shape.name === "fillTriangle");
    expect(triangles((painter) => art?.paintAir(painter, strike(0.1)))).toEqual([]);
    const tips = triangles((painter) => art?.paintGround(painter, strike(0.1))).map(
      (shape) => shape.args[5] ?? 0,
    );
    expect(Math.min(...tips)).toBeLessThan(300 - 28);
  });

  it("twists Rodgort's vortex no higher than its top tier, however wide the area", () => {
    const art = signatureOf("elementalist.rodgorts-invocation")?.impact;
    const top = seen((painter) => art?.paintAir(painter, strike(0.3, { radius: 109 })))
      .filter((shape) => shape.name === "fillTriangle")
      .map((shape) => shape.args[5] ?? 0);
    expect(top.length).toBeGreaterThan(0);
    // The top tier: lifted 32, out 12 on a flattened ring, a lick 12 tall.
    expect(Math.min(...top)).toBeGreaterThan(300 - 32 - 12 * 0.45 - 12 - 1);
  });

  it("shakes the camera for Meteor alone", () => {
    for (const id of FIRE_SKILLS) {
      expect(signatureOf(id)?.impact?.shake !== undefined, id).toBe(id === "elementalist.meteor");
    }
  });
});
