import { getSkill, SKILLS_BY_ID } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { HOP_SECONDS, waveReaches, whirlOf } from "./air-areas.js";
import { sandLeft, SHOCK_RINGS } from "./earth-areas.js";
import { BOLT_FADE, BOLT_HOLD, boltStrength, lightningPath } from "./air-strikes.js";
import { ACTOR_RADIUS, FORM_SCALE } from "./arena-snapshot.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import { DEBRIS_SECONDS, ROCK, ROCK_GLOW, SHADOW, TELEGRAPH_SECONDS } from "./meteor-shower.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  onBodyOf,
  ownStatusesOf,
  pulsesBetween,
  pulseTimes,
  signatureOf,
  SKILL_SIGNATURES,
  type CastFrame,
  type GroundAuraArt,
  type GroundAuraFrame,
  type GroundPulseArt,
  type GroundPulseFrame,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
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
  // The caster bursts and splash of slice 2 (#5280).
  "elementalist.inferno",
  "elementalist.flame-burst",
  "elementalist.liquid-flame",
];

const AIR_SKILLS = [
  "elementalist.lightning-orb",
  "elementalist.shock-arrow",
  "elementalist.lightning-javelin",
  "elementalist.lightning-bolt",
  "elementalist.lightning-strike",
  "elementalist.lightning-hammer",
  "elementalist.enervating-charge",
  "elementalist.mind-shock",
  "elementalist.blinding-flash",
  "elementalist.gale",
  "elementalist.shock",
  "elementalist.shell-shock",
];

const AIR_AREAS = [
  "elementalist.chain-lightning",
  "elementalist.invoke-lightning",
  "elementalist.arc-lightning",
  "elementalist.ride-the-lightning",
  "elementalist.lightning-touch",
  "elementalist.thunderclap",
  "elementalist.blinding-surge",
  "elementalist.teinais-wind",
  "elementalist.whirlwind",
];

const WATER_SKILLS = [
  "elementalist.shard-storm",
  "elementalist.water-trident",
  "elementalist.ice-spear",
  "elementalist.ice-spikes",
  "elementalist.shatterstone",
  "elementalist.mind-freeze",
  "elementalist.steam",
  "elementalist.icy-prism",
  "elementalist.glowing-ice",
  "elementalist.vapor-blade",
  "elementalist.freezing-gust",
  "elementalist.slippery-ground",
  "elementalist.deep-freeze",
  "elementalist.frozen-burst",
  "elementalist.mirror-of-ice",
  "elementalist.rust",
];

const EARTH_SKILLS = [
  "elementalist.ebon-hawk",
  "elementalist.stoning",
  "elementalist.glowstone",
  "elementalist.stone-daggers",
  "elementalist.obsidian-flame",
  "elementalist.teinais-crystals",
  "elementalist.magnetic-surge",
  "elementalist.ash-blast",
  "elementalist.earthen-shackles",
];

/** The strikes among Earth Magic's areas (#5318). */
const EARTH_STRIKE_AREAS = [
  "elementalist.earthquake",
  "elementalist.dragons-stomp",
  "elementalist.aftershock",
  "elementalist.shockwave",
  "elementalist.crystal-wave",
  "elementalist.grasping-earth",
] as const;

/**
 * Every strike and shot with a signature: the fire family's (#5279), the
 * air family's (#5287, #5291), the water family's (#5296, #5299) and the
 * earth family's (#5310, #5318).
 */
const STRIKE_SKILLS = [
  ...FIRE_SKILLS,
  ...AIR_SKILLS,
  ...AIR_AREAS,
  ...WATER_SKILLS,
  ...EARTH_SKILLS,
  ...EARTH_STRIKE_AREAS,
];

function hit(at: Partial<ImpactHit> = {}): ImpactHit {
  return {
    at: { x: 300, y: 300 },
    tall: 28,
    damage: 1,
    burned: false,
    healed: false,
    knocked: false,
    marked: false,
    ...at,
  };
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
  it("gives each of its strikes and shots a look of its own", () => {
    for (const id of FIRE_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      const signature = signatureOf(id);
      expect(signature?.impact ?? signature?.projectile, id).toBeDefined();
    }
    const impacts = FIRE_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
  });

  it.each(STRIKE_SKILLS)("%s: a strike draws while it plays, nothing once it has played", (id) => {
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

  it.each(STRIKE_SKILLS)(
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
        { hits: [hit({ knocked: true }), hit({ at: { x: 330, y: 310 } })] },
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
  it.each(STRIKE_SKILLS)("%s: a strike holds still under reduced motion", (id) => {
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

  it.each(STRIKE_SKILLS)(
    "%s: a shot draws in flight, and holds still under reduced motion",
    (id) => {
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
    },
  );

  it.each(STRIKE_SKILLS)(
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

describe("Air Magic's strikes and shots (#5287)", () => {
  it("gives each of its strikes a look of its own, and its four shots theirs", () => {
    for (const id of AIR_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      expect(signatureOf(id)?.impact, id).toBeDefined();
    }
    const impacts = AIR_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    const shots = AIR_SKILLS.filter((id) => getSkill(id)?.projectile !== undefined);
    expect(shots).toHaveLength(4);
    for (const id of shots) {
      expect(signatureOf(id)?.projectile, id).toBeDefined();
    }
    expect(signatureOf("elementalist.shock")?.cast).toBeDefined();
  });

  it("draws the same bolt for the same seed, from its start to its end", () => {
    const from = { x: 10, y: -200 };
    const to = { x: 40, y: 15 };
    const path = lightningPath(9, from, to, 10);
    expect(lightningPath(9, from, to, 10)).toEqual(path);
    expect(lightningPath(10, from, to, 10)).not.toEqual(path);
    expect(path[0]).toEqual(from);
    expect(path.at(-1)).toEqual(to);
    expect(path.length).toBeGreaterThan(3);
  });

  it("strikes whole the frame it lands, then fades to an afterimage", () => {
    expect(boltStrength(0)).toBe(1);
    expect(boltStrength(BOLT_HOLD)).toBe(1);
    expect(boltStrength(BOLT_HOLD + 0.01)).toBeLessThan(1);
    expect(boltStrength(BOLT_HOLD + BOLT_FADE)).toBeCloseTo(0);
  });

  it.each(AIR_SKILLS)("%s: shakes no camera, and its white never grows past a body", (id) => {
    const art = signatureOf(id)?.impact;
    expect(art?.shake).toBeUndefined();
    for (const age of [0, 0.03, 0.1, 0.2, 0.4]) {
      for (const reducedMotion of [false, true]) {
        const painter = recorder();
        const frame = strike(age, { reducedMotion, energy: true, hits: [hit({ knocked: true })] });
        art?.paintGround(painter, frame);
        art?.paintAir(painter, frame);
        const whites = painter.shapes.filter(
          (shape) => shape.name === "fillCircle" && shape.colour === 0xffffff,
        );
        for (const white of whites) {
          expect(white.args[2], `${id} at ${String(age)} s`).toBeLessThanOrEqual(ACTOR_RADIUS);
        }
      }
    }
  });

  it("holds Blinding Flash's glow still under reduced motion: never a flash", () => {
    const art = signatureOf("elementalist.blinding-flash")?.impact;
    const alphas = (age: number): number[] =>
      seen((painter) => art?.paintAir(painter, strike(age, { reducedMotion: true }))).map(
        (shape) => shape.alpha,
      );
    expect(alphas(0.01).length).toBeGreaterThan(0);
    expect(alphas(0.01)).toEqual(alphas(0.12));
    expect(Math.max(...alphas(0.01))).toBeLessThan(0.5);
  });

  it("twins Mind Shock's bolt and rings the ground on the bonus that knocks its foe down", () => {
    const art = signatureOf("elementalist.mind-shock")?.impact;
    const count = (knocked: boolean): number =>
      seen((painter) => {
        const frame = strike(0.1, { hits: [hit({ knocked })] });
        art?.paintGround(painter, frame);
        art?.paintAir(painter, frame);
      }).length;
    expect(count(true)).toBeGreaterThan(count(false) + 10);
  });

  it("jumps Shell Shock's bolts to the foes beside it only when Overcast struck them", () => {
    const art = signatureOf("elementalist.shell-shock")?.impact;
    const strokes = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.05, { hits }))).filter(
        (shape) => shape.name === "strokePoints",
      ).length;
    const target = hit();
    const beside = [hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    expect(strokes([target, ...beside])).toBeGreaterThan(strokes([target]) * 2);
  });

  it("sends Shock Arrow's mote back only when the caster gained energy", () => {
    const art = signatureOf("elementalist.shock-arrow")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { energy }))).length;
    expect(count(true)).toBe(count(false) + 2);
  });

  it("sweeps Gale's gusts in from the caster's side", () => {
    const art = signatureOf("elementalist.gale")?.impact;
    const firstX = (caster: { x: number; y: number }): number => {
      const [first] = seen((painter) => art?.paintAir(painter, strike(0.05, { caster }))).filter(
        (shape) => shape.name === "strokePoints",
      );
      return first?.args[0] ?? 0;
    };
    expect(firstX({ x: 100, y: 300 })).toBeLessThan(300);
    expect(firstX({ x: 500, y: 300 })).toBeGreaterThan(300);
  });
});

const FIRE_AREAS = [
  "elementalist.fire-storm",
  "elementalist.lava-font",
  "elementalist.bed-of-coals",
  "elementalist.breath-of-fire",
  "elementalist.searing-heat",
  "elementalist.savannah-heat",
];

function areaArt(id: string): GroundPulseArt {
  const art = signatureOf(id)?.groundPulse;
  if (art === undefined) {
    throw new Error(`${id} has no pulse art`);
  }
  return art;
}

/** `id`'s area as it lands at 10 s, its pulses and its end from the catalog. */
function area(id: string, clock: number, at: Partial<GroundPulseFrame> = {}): GroundPulseFrame {
  const skill = getSkill(id);
  const effect = skill?.effects.find((candidate) => candidate.kind === "create-ground-effect");
  const seconds =
    effect?.kind === "create-ground-effect" && "flat" in effect.durationSeconds
      ? effect.durationSeconds.flat
      : 0;
  return {
    ...frame(clock, { startedAt: 10, endsAt: 10 + seconds, radius: 40, seed: 11 }),
    pulses: skill === undefined ? [] : pulseTimes(skill, 10),
    ...at,
  };
}

/** Everything an area paints this frame while it lasts: its ground, its burst and what flies. */
function areaShapes(art: GroundPulseArt, at: GroundPulseFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintBurst(painter, at);
    art.paintAir(painter, at);
  });
}

describe("Fire Magic's ground areas (#5280)", () => {
  it("draws every pulse area from a skill whose ground effect pulses", () => {
    for (const [id, signature] of Object.entries(SKILL_SIGNATURES)) {
      if (signature?.groundPulse === undefined) {
        continue;
      }
      const skill = getSkill(id);
      expect(skill === undefined ? [] : pulseTimes(skill, 0), id).not.toEqual([]);
    }
  });

  it("gives each of the six a look of its own", () => {
    const arts = FIRE_AREAS.map(areaArt);
    expect(new Set([...arts, meteorArt()]).size).toBe(arts.length + 1);
  });

  it.each(FIRE_AREAS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = areaArt(id);
    for (const clock of [10, 10.4, 11.6]) {
      expect(areaShapes(art, area(id, clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(
        0,
      );
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(FIRE_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = areaArt(id);
    const still = (clock: number): Shapes =>
      areaShapes(art, area(id, clock, { reducedMotion: true }));
    expect(still(10.2).length).toBeGreaterThan(0);
    expect(still(10.2)).toEqual(still(12.7));
    const over = area(id, 30, { reducedMotion: true });
    expect(seen((painter) => art.paintAftermath(painter, { ...over, clock: 30 }, 0.5))).toEqual(
      seen((painter) => art.paintAftermath(painter, { ...over, clock: 30.3 }, 0.5)),
    );
  });

  it("grows Savannah Heat's fire taller with each pulse", () => {
    const art = areaArt("elementalist.savannah-heat");
    const tallest = (clock: number): number => {
      // A tongue's height: from its base's corners down at y0 to its tip at y2.
      const heights = areaShapes(art, area("elementalist.savannah-heat", clock, { radius: 81 }))
        .filter((shape) => shape.name === "fillTriangle")
        .map((shape) => (shape.args[1] ?? 0) - (shape.args[5] ?? 0));
      return Math.max(...heights);
    };
    expect(tallest(14.5)).toBeGreaterThan(tallest(10.5) * 2);
  });

  it("jolts the camera for Lava Font's geyser alone, and lightly", () => {
    for (const id of FIRE_AREAS) {
      const { shake } = areaArt(id);
      expect(shake.intensity > 0, id).toBe(id === "elementalist.lava-font");
      expect(shake.intensity).toBeLessThan(meteorArt().shake.intensity);
    }
  });

  it("leaves every fire area's aftermath for the study's 2 s", () => {
    for (const id of FIRE_AREAS) {
      expect(areaArt(id).aftermathSeconds, id).toBe(2);
    }
  });

  it("draws its own fire in place of a fire area's tongues", () => {
    expect(FIRE_AREAS.every((id) => areaArt(id).ownFire)).toBe(true);
    expect(meteorArt().ownFire).toBe(false);
  });

  it("flies Liquid Flame's burning droplets out only to the foes it splashed", () => {
    const art = signatureOf("elementalist.liquid-flame")?.impact;
    const splashed = [hit(), hit({ at: { x: 360, y: 320 } }), hit({ at: { x: 250, y: 340 } })];
    const count = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits }))).length;
    expect(count(splashed)).toBeGreaterThan(count([hit()]));
  });

  it("rings Inferno flat round the caster, and blooms Flame Burst round and wider", () => {
    const widest = (id: string, radius: number): number => {
      const painter = alphaRecorder();
      signatureOf(id)?.impact?.paintGround(painter, strike(0.4, { radius }));
      return Math.max(
        ...painter.shapes
          .filter((shape) => shape.alpha > 0 && shape.name.includes("Circle"))
          .map((shape) => shape.args[2] ?? 0),
      );
    };
    expect(widest("elementalist.inferno", 40)).toBeCloseTo(40, 0);
    expect(widest("elementalist.flame-burst", 81)).toBeGreaterThan(
      widest("elementalist.inferno", 40),
    );
  });
});

const FIRE_STATUSES = [
  "elementalist.mark-of-rodgort",
  "elementalist.incendiary-bonds",
  "elementalist.smoldering-embers",
  "elementalist.elemental-flame",
  "elementalist.burning-speed",
  "elementalist.flame-djinns-haste",
  "elementalist.glyph-of-immolation",
  "elementalist.double-dragon",
] as const;

/** The one status `skillId` applies whose look is its `onBody` art. */
function statusOf(skillId: string): string {
  const skill = getSkill(skillId);
  const [status] = skill === undefined ? [] : ownStatusesOf(skill);
  if (status === undefined) {
    throw new Error(`${skillId} applies no status of its own`);
  }
  return status;
}

function bodyArt(skillId: string): OnBodyArt {
  const art = signatureOf(skillId)?.onBody;
  if (art === undefined) {
    throw new Error(`${skillId} has no onBody art`);
  }
  return art;
}

/** A status applied at 10 s for 6 s, on a body of radius 14 standing at 200, 300. */
function onBody(clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return {
    at: { x: 200, y: 300 },
    tall: 14,
    radius: 14,
    moving: undefined,
    clock,
    startedAt: 10,
    endsAt: 16,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function bodyShapes(art: OnBodyArt, at: OnBodyFrame): Shapes {
  return seen((painter) => {
    art.paintUnder(painter, at);
    art.paintOver(painter, at);
  });
}

describe("Fire Magic's hexes, enchantments and glyph (#5283)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of FIRE_STATUSES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each of the eight a look of its own", () => {
    expect(new Set(FIRE_STATUSES.map(bodyArt)).size).toBe(FIRE_STATUSES.length);
  });

  it.each(FIRE_STATUSES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(FIRE_STATUSES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(FIRE_STATUSES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    // A plain body, and the largest: a form's (FORM_SCALE); each stands about three radii tall.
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

  it("draws Incendiary Bonds' chains in as the blast nears", () => {
    const art = bodyArt("elementalist.incendiary-bonds");
    const across = (clock: number): number => {
      const xs = bodyShapes(art, onBody(clock))
        .filter((shape) => shape.name === "fillCircle" && (shape.args[2] ?? 0) < 1)
        .map((shape) => shape.args[0] ?? 0);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(across(15.5)).toBeLessThan(across(10.1) * 0.85);
  });

  it("streams Burning Speed's trail behind a moving body, none while it stands", () => {
    const art = bodyArt("elementalist.burning-speed");
    const licks = (moving: OnBodyFrame["moving"]): number[] =>
      bodyShapes(art, onBody(11, { moving }))
        .filter((shape) => shape.name === "fillTriangle")
        .map((shape) => shape.args[0] ?? 0);
    expect(licks(undefined)).toEqual([]);
    const right = licks({ x: 1, y: 0 });
    expect(right.length).toBeGreaterThan(0);
    expect(Math.max(...right)).toBeLessThan(200);
  });
});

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
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of AIR_STATUSES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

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
});

/** How light `colour` is, 0..1. */
function lightness(colour: number): number {
  return (
    (0.2126 * ((colour >> 16) & 0xff) +
      0.7152 * ((colour >> 8) & 0xff) +
      0.0722 * (colour & 0xff)) /
    255
  );
}

/**
 * How much lighter the lightest thing `paint` draws is than its darkest
 * fill: a dark mark with nothing lighter vanishes on a dark floor.
 */
function rimContrast(paint: (painter: SignaturePainter) => void): number {
  const shapes: { fill: boolean; light: number }[] = [];
  let fill = { colour: 0, alpha: 0 };
  let line = { colour: 0, alpha: 0 };
  const push = (style: { colour: number; alpha: number }, isFill: boolean): void => {
    if (style.alpha > 0.05) {
      shapes.push({ fill: isFill, light: lightness(style.colour) });
    }
  };
  paint({
    fillStyle: (colour: number, alpha: number) => {
      fill = { colour, alpha };
    },
    lineStyle: (_width: number, colour: number, alpha: number) => {
      line = { colour, alpha };
    },
    fillCircle: () => push(fill, true),
    fillTriangle: () => push(fill, true),
    fillPoints: () => push(fill, true),
    strokePoints: () => push(line, false),
    lineBetween: () => push(line, false),
    strokeCircle: () => push(line, false),
  });
  const darkest = Math.min(...shapes.filter((shape) => shape.fill).map((shape) => shape.light));
  return Math.max(...shapes.map((shape) => shape.light)) - darkest;
}

describe("dark marks keep a lit rim on dark floors (#5289)", () => {
  const LIT = 0.25;

  it.each([false, true])(
    "rims Meteor Shower's telegraph shadow in ember (reduced motion %s)",
    (reducedMotion) => {
      // One strike only, so the shadow falls on clean ground.
      const telegraph = frame(12.5, { pulses: [13], reducedMotion });
      expect(rimContrast((painter) => meteorArt().paintGround(painter, telegraph))).toBeGreaterThan(
        LIT,
      );
    },
  );

  it("holds the shadow's rim still under reduced motion", () => {
    const still = (clock: number): number =>
      seen((painter) =>
        meteorArt().paintGround(painter, frame(clock, { pulses: [13], reducedMotion: true })),
      ).reduce((sum, shape) => sum + shape.alpha, 0);
    expect(still(12.1)).toBeCloseTo(still(12.9), 6);
  });

  it("rims Meteor Shower's cooled scorch", () => {
    expect(
      rimContrast((painter) => meteorArt().paintAftermath(painter, frame(19.5), 1)),
    ).toBeGreaterThan(LIT);
  });

  it("rims Meteor's scorch once its cracks have cooled", () => {
    const meteor = signatureOf("elementalist.meteor")?.impact;
    expect(rimContrast((painter) => meteor?.paintGround(painter, strike(2.5)))).toBeGreaterThan(
      LIT,
    );
  });

  it("rims Inferno's settling soot once its flames are gone", () => {
    const inferno = signatureOf("elementalist.inferno")?.impact;
    expect(rimContrast((painter) => inferno?.paintGround(painter, strike(1.3)))).toBeGreaterThan(
      LIT,
    );
  });

  it.each(FIRE_AREAS)("%s: rims its aftermath in ember", (id) => {
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(rimContrast((painter) => areaArt(id).paintAftermath(painter, over, 1))).toBeGreaterThan(
      LIT,
    );
  });
});

describe("Air Magic's chains and areas (#5291)", () => {
  /** Three foes in a row, struck in this order. */
  const row = [
    hit({ at: { x: 300, y: 300 } }),
    hit({ at: { x: 360, y: 310 } }),
    hit({ at: { x: 420, y: 300 } }),
  ];
  const chest = (body: ImpactHit) => [body.at.x, body.at.y - body.tall * 0.55];

  /** The bolts `id` draws from one body's chest to the next's, as `from` → `to` hit indexes. */
  function hops(id: string, frame: ImpactFrame): string[] {
    const art = signatureOf(id)?.impact;
    const found = new Set<string>();
    for (const shape of seen((painter) => art?.paintAir(painter, frame))) {
      if (shape.name !== "strokePoints") {
        continue;
      }
      const start = shape.args.slice(0, 2);
      const end = shape.args.slice(-2);
      for (const [index, body] of frame.hits.entries()) {
        const before = frame.hits[index - 1];
        if (before !== undefined && equal(start, chest(before)) && equal(end, chest(body))) {
          found.add(`${String(index - 1)}→${String(index)}`);
        }
      }
    }
    return [...found].sort();
  }
  const equal = (a: number[], b: number[]) =>
    a.length === b.length && a.every((value, index) => Math.abs(value - (b[index] ?? NaN)) < 1e-9);

  it("gives each of the nine a look of its own", () => {
    for (const id of AIR_AREAS) {
      expect(getSkill(id)?.id).toBe(id);
      expect(signatureOf(id)?.impact, id).toBeDefined();
    }
    const impacts = AIR_AREAS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    expect(signatureOf("elementalist.ride-the-lightning")?.cast).toBeDefined();
  });

  it.each(["elementalist.chain-lightning", "elementalist.invoke-lightning"])(
    "%s: hops body to body in hit order, one hop at a time",
    (id) => {
      expect(hops(id, strike(0.02, { hits: row }))).toEqual([]);
      expect(hops(id, strike(HOP_SECONDS * 1.5, { hits: row }))).toEqual(["0→1"]);
      expect(hops(id, strike(HOP_SECONDS * 2.5, { hits: row }))).toEqual(["0→1", "1→2"]);
    },
  );

  it.each(["elementalist.chain-lightning", "elementalist.invoke-lightning"])(
    "%s: draws every hop at once under reduced motion",
    (id) => {
      expect(hops(id, strike(0, { hits: row, reducedMotion: true }))).toEqual(["0→1", "1→2"]);
    },
  );

  it("draws Invoke Lightning clearly bigger than Chain Lightning", () => {
    const count = (id: string): number =>
      seen((painter) => {
        const frame = strike(0.15, { hits: row });
        signatureOf(id)?.impact?.paintGround(painter, frame);
        signatureOf(id)?.impact?.paintAir(painter, frame);
      }).length;
    expect(count("elementalist.invoke-lightning")).toBeGreaterThan(
      count("elementalist.chain-lightning") * 1.5,
    );
  });

  it("fans Arc Lightning out from its target only when Overcast struck the others", () => {
    const art = signatureOf("elementalist.arc-lightning")?.impact;
    const fan = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.06, { hits }))).filter(
        (shape) =>
          shape.name === "strokePoints" &&
          hits.slice(1).some((body) => equal(shape.args.slice(-2), chest(body))),
      ).length;
    expect(fan(row.slice(0, 1))).toBe(0);
    expect(fan(row)).toBeGreaterThan(0);
  });

  it("brightens Blinding Surge's flare and throws sparks when it struck an attacker", () => {
    const art = signatureOf("elementalist.blinding-surge")?.impact;
    const count = (damage: number): number =>
      seen((painter) => {
        const frame = strike(0.1, {
          hits: [row[0] ?? hit(), hit({ at: { x: 330, y: 310 }, damage })],
        });
        art?.paintGround(painter, frame);
        art?.paintAir(painter, frame);
      }).length;
    expect(count(1)).toBeGreaterThan(count(0) + 10);
  });

  it("holds Blinding Surge's glow still under reduced motion: never a flash", () => {
    const art = signatureOf("elementalist.blinding-surge")?.impact;
    const alphas = (age: number): number[] =>
      seen((painter) => art?.paintAir(painter, strike(age, { reducedMotion: true }))).map(
        (shape) => shape.alpha,
      );
    expect(alphas(0.01)).toEqual(alphas(0.12));
  });

  it("tumbles Whirlwind's knocked-down foes away from the caster", () => {
    const art = signatureOf("elementalist.whirlwind")?.impact;
    const tumbles = (knocked: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [hit({ knocked })] }))).filter(
        (shape) => shape.name === "lineBetween",
      ).length;
    expect(tumbles(false)).toBe(0);
    expect(tumbles(true)).toBeGreaterThan(0);
  });

  it("reaches as far for Whirlwind's foe due south as for one due east (#5298)", () => {
    const reach = (at: { x: number; y: number }): number | undefined =>
      whirlOf(strike(0.2, { caster: undefined, hits: [hit({ at })] }))?.radius;
    expect(reach({ x: 300, y: 335 })).toBe(reach({ x: 335, y: 300 }));
    expect(reach({ x: 300, y: 335 })).toBeLessThan(60);
  });

  it("reaches Thunderclap's foe due south as soon as one due east (#5298)", () => {
    const reaches = (at: { x: number; y: number }): number =>
      waveReaches(strike(0.2, { radius: 81, hits: [hit({ at })] }), hit({ at }));
    expect(reaches({ x: 300, y: 350 })).toBeCloseTo(reaches({ x: 350, y: 300 }), 6);
    expect(reaches({ x: 300, y: 350 })).toBeLessThan(0.35);
  });

  it.each(AIR_AREAS)(
    "%s: shakes only if Thunderclap, lightly; its white never grows past a body",
    (id) => {
      const art = signatureOf(id)?.impact;
      if (id === "elementalist.thunderclap") {
        expect(art?.shake?.intensity).toBeLessThanOrEqual(0.002);
      } else {
        expect(art?.shake).toBeUndefined();
      }
      for (const age of [0, 0.03, 0.1, 0.2, 0.4]) {
        for (const reducedMotion of [false, true]) {
          const painter = recorder();
          const frame = strike(age, {
            reducedMotion,
            hits: [hit({ knocked: true }), ...row.slice(1)],
          });
          art?.paintGround(painter, frame);
          art?.paintAir(painter, frame);
          const whites = painter.shapes.filter(
            (shape) => shape.name === "fillCircle" && shape.colour === 0xffffff,
          );
          for (const white of whites) {
            expect(white.args[2], `${id} at ${String(age)} s`).toBeLessThanOrEqual(ACTOR_RADIUS);
          }
        }
      }
    },
  );
});

const WATER_STATUSES = [
  "elementalist.shard-storm",
  "elementalist.ice-spikes",
  "elementalist.shatterstone",
  "elementalist.mind-freeze",
  "elementalist.freezing-gust",
  "elementalist.deep-freeze",
  "elementalist.frozen-burst",
  "elementalist.mirror-of-ice",
  "elementalist.rust",
] as const;

/** `colour`'s HSL hue, degrees, and saturation, 0..1. */
function hueOf(colour: number): { hue: number; saturation: number } {
  const r = ((colour >> 16) & 0xff) / 255;
  const g = ((colour >> 8) & 0xff) / 255;
  const b = (colour & 0xff) / 255;
  const most = Math.max(r, g, b);
  const least = Math.min(r, g, b);
  const chroma = most - least;
  const light = (most + least) / 2;
  if (chroma === 0) {
    return { hue: 0, saturation: 0 };
  }
  const saturation = chroma / (1 - Math.abs(2 * light - 1));
  const sector =
    most === r ? ((g - b) / chroma) % 6 : most === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  return { hue: (sector * 60 + 360) % 360, saturation };
}

/** A painter keeping each fill's colour, alpha and size: a circle's radius, a shape's half extent. */
function fillRecorder(): SignaturePainter & {
  fills: { colour: number; alpha: number; size: number }[];
} {
  const fills: { colour: number; alpha: number; size: number }[] = [];
  let colour = 0;
  let alpha = 1;
  const extent = (xs: number[], ys: number[]): number =>
    Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
  return {
    fills,
    fillStyle: (fill: number, at: number) => {
      colour = fill;
      alpha = at;
    },
    fillCircle: (_x: number, _y: number, radius: number) => {
      fills.push({ colour, alpha, size: radius });
    },
    fillPoints: (points: readonly { x: number; y: number }[]) => {
      const size = extent(
        points.map((point) => point.x),
        points.map((point) => point.y),
      );
      fills.push({ colour, alpha, size });
    },
    fillTriangle: (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number) => {
      fills.push({ colour, alpha, size: extent([x0, x1, x2], [y0, y1, y2]) });
    },
    strokePoints: () => undefined,
    lineStyle: () => undefined,
    lineBetween: () => undefined,
    strokeCircle: () => undefined,
  };
}

describe("Water Magic's strikes and shots (#5296)", () => {
  it("gives each of its strikes and shots a look of its own", () => {
    for (const id of WATER_SKILLS) {
      expect(getSkill(id)?.id).toBe(id);
      const signature = signatureOf(id);
      expect(signature?.impact ?? signature?.projectile, id).toBeDefined();
    }
    const impacts = WATER_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(new Set(impacts).size).toBe(impacts.length);
    for (const id of ["shard-storm", "water-trident", "ice-spear"]) {
      expect(signatureOf(`elementalist.${id}`)?.projectile, id).toBeDefined();
    }
  });

  it.each(WATER_SKILLS)("%s: never fills a large saturated blue", (id) => {
    const signature = signatureOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      { energy: true },
      { hits: [hit({ damage: 2, burned: true, knocked: true }), hit({ at: { x: 330, y: 310 } })] },
      { hits: [hit({ marked: true })] },
    ];
    for (const variant of variants) {
      for (const age of [0, 0.05, 0.15, 0.3, 0.5]) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, { ...variant, reducedMotion });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
    }
    for (const clock of [3, 3.1, 3.37]) {
      signature?.projectile?.paintGround(painter, shot(clock));
      signature?.projectile?.paintAir(painter, shot(clock));
    }
    for (const clock of [10, 12, 15.9]) {
      signature?.onBody?.paintUnder(painter, onBody(clock));
      signature?.onBody?.paintOver(painter, onBody(clock));
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      expect(blue, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`).toBe(
        false,
      );
    }
  });

  it("knows a saturated blue when it sees one", () => {
    const { hue, saturation } = hueOf(0x2a6aff);
    expect(hue).toBeGreaterThanOrEqual(SATURATED_BLUE.fromHue);
    expect(hue).toBeLessThanOrEqual(SATURATED_BLUE.toHue);
    expect(saturation).toBeGreaterThan(SATURATED_BLUE.saturation);
  });

  it("encases Shatterstone's foe as the hex goes on, and bursts into shards as it ends", () => {
    const art = signatureOf("elementalist.shatterstone")?.impact;
    const air = (frame: ImpactFrame): Shapes => seen((painter) => art?.paintAir(painter, frame));
    const goesOn = air(strike(0.1, { hits: [hit({ marked: true })] }));
    const bursts = air(strike(0.1, { hits: [hit(), hit({ at: { x: 330, y: 310 } })] }));
    // The block is drawn as a faceted shape; the burst is all shards.
    expect(goesOn.some((shape) => shape.name === "fillPoints")).toBe(true);
    expect(bursts.some((shape) => shape.name === "fillPoints")).toBe(false);
    const shards = (shapes: Shapes): number =>
      shapes.filter((shape) => shape.name === "fillTriangle").length;
    expect(shards(bursts)).toBeGreaterThan(shards(goesOn) * 2);
  });

  it("cracks Shatterstone's block more as its end nears, and shows it fully cracked when still", () => {
    const art = bodyArt("elementalist.shatterstone");
    const cracks = (frame: OnBodyFrame): number =>
      bodyShapes(art, frame).filter((shape) => shape.name === "strokePoints").length;
    expect(cracks(onBody(15.8))).toBeGreaterThan(cracks(onBody(10.1)) + 4);
    expect(cracks(onBody(10.1, { reducedMotion: true }))).toBe(cracks(onBody(15.99)));
  });

  it("crowns Mind Freeze's foe only on the bonus", () => {
    const art = signatureOf("elementalist.mind-freeze")?.impact;
    const count = (damage: number): number =>
      seen((painter) => art?.paintAir(painter, strike(0.1, { hits: [hit({ damage })] }))).length;
    expect(count(2)).toBeGreaterThan(count(1));
  });

  it("bursts Steam's cloud only off a burning foe", () => {
    const art = signatureOf("elementalist.steam")?.impact;
    const clouds = (struck: ImpactHit): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits: [struck] }))).length;
    expect(clouds(hit({ burned: true }))).toBeGreaterThan(clouds(hit()));
    expect(clouds(hit({ damage: 2 }))).toBeGreaterThan(clouds(hit()));
  });

  it("refracts Icy Prism's beam to each splashed foe", () => {
    const art = signatureOf("elementalist.icy-prism")?.impact;
    const beams = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits }))).filter(
        (shape) => shape.name === "lineBetween",
      ).length;
    const splashed = [hit(), hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    expect(beams(splashed)).toBe(beams([hit()]) + 4);
  });

  it("sends Glowing Ice's mote home only when the caster gained energy", () => {
    const art = signatureOf("elementalist.glowing-ice")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("topples a knocked foe under Water Trident's crest, and splashes no more than three", () => {
    const art = signatureOf("elementalist.water-trident")?.impact;
    const strokes = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.2, { hits }))).filter(
        (shape) => shape.name === "strokePoints",
      ).length;
    expect(strokes([hit({ knocked: true })])).toBeGreaterThan(strokes([hit()]));
    const drops = (count: number): number =>
      seen((painter) =>
        art?.paintAir(painter, strike(0.2, { hits: Array.from({ length: count }, () => hit()) })),
      ).length;
    expect(drops(4)).toBe(drops(3));
  });

  it("slips only a knocked foe on Slippery Ground's sheen", () => {
    const art = signatureOf("elementalist.slippery-ground")?.impact;
    const air = (knocked: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { hits: [hit({ knocked })] }))).length;
    expect(air(false)).toBe(0);
    expect(air(true)).toBeGreaterThan(0);
  });
});

describe("Water Magic's slow hexes on the body (#5296)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of WATER_STATUSES) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives each of them a look of its own", () => {
    expect(new Set(WATER_STATUSES.map(bodyArt)).size).toBe(WATER_STATUSES.length);
    const crystals = WATER_STATUSES.map((id) =>
      JSON.stringify(bodyShapes(bodyArt(id), onBody(12))),
    );
    expect(new Set(crystals).size).toBe(WATER_STATUSES.length);
  });

  it.each(WATER_STATUSES)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WATER_STATUSES)("%s: holds one still frame under reduced motion", (id) => {
    const art = bodyArt(id);
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true }));
    expect(still(10.5).length).toBeGreaterThan(0);
    expect(still(10.5)).toEqual(still(14.2));
  });

  it.each(WATER_STATUSES)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const shape of bodyShapes(art, onBody(clock, { radius, tall }))) {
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
  });
});

/** Water Magic's hexes and enchantments (#5305): four more slows, a veil, armours and an aura. */
const WATER_BODY = [
  "elementalist.ice-prison",
  "elementalist.teinais-prison",
  "elementalist.winters-embrace",
  "elementalist.icy-shackles",
  "elementalist.blurred-vision",
  "elementalist.armor-of-mist",
  "elementalist.armor-of-frost",
  "elementalist.frigid-armor",
  "elementalist.mist-form",
  "elementalist.swirling-aura",
] as const;

/** The ones drawn in lines alone. */
const STROKED: readonly string[] = ["elementalist.teinais-prison"];

describe("Water Magic's hexes and enchantments on the body (#5305)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of WATER_BODY) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it("gives every Water status a look of its own, the nine slows among them", () => {
    const all = [...WATER_STATUSES, ...WATER_BODY];
    expect(new Set(all.map(bodyArt)).size).toBe(all.length);
    const looks = all.map((id) => JSON.stringify(bodyShapes(bodyArt(id), onBody(12))));
    expect(new Set(looks).size).toBe(all.length);
  });

  it.each(WATER_BODY)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
    expect(bodyShapes(art, onBody(20))).toEqual([]);
  });

  it.each(WATER_BODY)("%s: holds one still frame under reduced motion, moving or not", (id) => {
    const art = bodyArt(id);
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      const still = (clock: number): Shapes =>
        bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    }
  });

  it.each(WATER_BODY)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of ways) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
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

  it.each([
    ["elementalist.mist-form", 0],
    ["elementalist.armor-of-mist", 0.5],
  ] as const)("%s: stays inside r + %s px across, still, so the rings stay clear", (id, past) => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      for (const [clock, seed] of [10.1, 10.3, 12.5, 15.5].flatMap((at) =>
        [1, 7, 42, 99, 1234].map((s) => [at, s] as const),
      )) {
        const frame = onBody(clock, { radius, tall: 3 * radius, seed });
        for (const shape of bodyShapes(art, frame)) {
          const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
          const [cx = 0, , round = 0] = shape.args;
          const xs = circle
            ? [cx - round, cx + round]
            : shape.args.filter((_, index) => index % 2 === 0);
          const reach = Math.max(...xs.map((x) => Math.abs(x - frame.at.x)));
          expect(reach, `${id} r ${String(radius)} ${shape.name}`).toBeLessThanOrEqual(
            radius + past,
          );
        }
      }
    }
  });

  it.each(WATER_BODY)("%s: never fills a large saturated blue", (id) => {
    const art = bodyArt(id);
    const painter = fillRecorder();
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      for (const reducedMotion of [false, true]) {
        for (const clock of [10, 10.1, 12, 15.9]) {
          const frame = onBody(clock, { moving, reducedMotion, radius: 14, tall: 42 });
          art.paintUnder(painter, frame);
          art.paintOver(painter, frame);
        }
      }
    }
    // One is lines alone: it fills nothing at all.
    if (STROKED.includes(id)) {
      expect(painter.fills).toEqual([]);
    } else {
      expect(painter.fills.length).toBeGreaterThan(0);
    }
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      expect(blue, `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`).toBe(
        false,
      );
    }
  });

  it("chips ice off Winter's Embrace while its body walks, calm while it stands", () => {
    const art = bodyArt("elementalist.winters-embrace");
    const fills = (moving: OnBodyFrame["moving"]): number =>
      [11.1, 11.5, 12.3, 13.8]
        .flatMap((clock) => bodyShapes(art, onBody(clock, { moving })))
        .filter((shape) => shape.name.startsWith("fill")).length;
    expect(fills({ x: 1, y: 0 })).toBeGreaterThan(fills(undefined));
  });

  it("streams Armor of Mist's wisps behind a walking body", () => {
    const art = bodyArt("elementalist.armor-of-mist");
    const leftmost = (moving: OnBodyFrame["moving"]): number =>
      Math.min(
        ...bodyShapes(art, onBody(12, { moving, tall: 42 })).flatMap((shape) =>
          shape.name === "fillCircle" || shape.name === "strokeCircle"
            ? [(shape.args[0] ?? 0) - (shape.args[2] ?? 0)]
            : shape.args.filter((_, index) => index % 2 === 0),
        ),
      );
    expect(leftmost({ x: 1, y: 0 })).toBeLessThan(leftmost(undefined) - 5);
  });
});

describe("Water statuses' end beats (#5313)", () => {
  const ENDING = [
    "elementalist.blurred-vision",
    "elementalist.swirling-aura",
    "elementalist.armor-of-mist",
  ] as const;

  function endOf(id: string): NonNullable<OnBodyArt["end"]> {
    const end = bodyArt(id).end;
    if (end === undefined) {
      throw new Error(`${id} has no end beat`);
    }
    return end;
  }

  it.each(ENDING)("%s: plays a short end beat from its last frame", (id) => {
    const end = endOf(id);
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    for (const t of [0, 0.5]) {
      expect(seen((painter) => end.paint(painter, onBody(12.3), t)).length).toBeGreaterThan(0);
    }
  });

  it.each(ENDING)("%s: under reduced motion only fades, it never moves", (id) => {
    const end = endOf(id);
    const frame = onBody(12.3, { reducedMotion: true });
    const at = (t: number): { shapes: string; alpha: number } => {
      const shapes = seen((painter) => end.paint(painter, frame, t));
      return {
        shapes: JSON.stringify(shapes.map(({ name, args }) => ({ name, args }))),
        alpha: Math.max(...shapes.map((shape) => shape.alpha)),
      };
    };
    expect(at(0.2).shapes).toBe(at(0.7).shapes);
    expect(at(0.7).alpha).toBeLessThan(at(0.2).alpha);
  });

  it.each(ENDING)("%s: moves when motion is on", (id) => {
    const end = endOf(id);
    const shapes = (t: number): string =>
      JSON.stringify(
        seen((painter) => end.paint(painter, onBody(12.3), t)).map(({ args }) => args),
      );
    expect(shapes(0.2)).not.toBe(shapes(0.7));
  });

  it("leaves the other Water statuses without one", () => {
    const ending: readonly string[] = ENDING;
    for (const id of [...WATER_BODY, ...WATER_STATUSES]) {
      expect(bodyArt(id).end !== undefined, id).toBe(ending.includes(id));
    }
  });
});

const WARDS = ["elementalist.ward-against-harm", "elementalist.teinais-heat"] as const;

function auraArt(id: string): GroundAuraArt {
  const art = signatureOf(id)?.groundAura;
  if (art === undefined) {
    throw new Error(`${id} has no aura art`);
  }
  return art;
}

/** `id`'s ward placed at 10 s for 12 s. */
function ward(clock: number, at: Partial<GroundAuraFrame> = {}): GroundAuraFrame {
  return { ...frame(clock, { startedAt: 10, endsAt: 22, radius: 40, seed: 11 }), ...at };
}

/** Everything a ward paints this frame while it lasts: its ground and its edge. */
function wardShapes(art: GroundAuraArt, at: GroundAuraFrame): Shapes {
  return seen((painter) => {
    art.paintGround(painter, at);
    art.paintEdge(painter, at);
  });
}

describe("ground auras: wards that never pulse (#5299)", () => {
  it("draws every aura from a skill whose ground effect never pulses", () => {
    const auras = Object.entries(SKILL_SIGNATURES).filter(([, signature]) => signature?.groundAura);
    expect(auras.map(([id]) => id).sort()).toEqual([...WARDS].sort());
    for (const [id] of auras) {
      const skill = getSkill(id);
      expect(
        skill?.effects.some((effect) => effect.kind === "create-ground-effect"),
        id,
      ).toBe(true);
      expect(skill === undefined ? undefined : pulseTimes(skill, 0), id).toEqual([]);
    }
  });

  it("gives no skill both a pulse and an aura", () => {
    for (const [id, signature] of Object.entries(SKILL_SIGNATURES)) {
      expect(signature?.groundPulse !== undefined && signature.groundAura !== undefined, id).toBe(
        false,
      );
    }
  });

  it.each(WARDS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = auraArt(id);
    for (const clock of [10, 10.4, 16, 21.9]) {
      expect(wardShapes(art, ward(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    const over = ward(22.01);
    expect(wardShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(WARDS)("%s: holds one still frame under reduced motion", (id) => {
    const art = auraArt(id);
    const still = (clock: number): Shapes => wardShapes(art, ward(clock, { reducedMotion: true }));
    expect(still(10.1).length).toBeGreaterThan(0);
    expect(still(10.1)).toEqual(still(21.8));
  });

  it.each(WARDS)("%s: paints its edge where the area ends, and inside its bounds", (id) => {
    const art = auraArt(id);
    const at = ward(15);
    const edge = seen((painter) => art.paintEdge(painter, at));
    const rings = edge.filter((shape) => shape.name === "strokeCircle");
    expect(rings.some((shape) => shape.args[2] === at.radius)).toBe(true);
    const box = art.bounds(at.x, at.y, at.radius);
    for (const shape of wardShapes(art, at).filter((one) => one.name === "fillCircle")) {
      const [cx = 0, cy = 0, round = 0] = shape.args;
      expect(cx - round).toBeGreaterThanOrEqual(box.left);
      expect(cx + round).toBeLessThanOrEqual(box.right);
      expect(cy - round).toBeGreaterThanOrEqual(box.top);
      expect(cy + round).toBeLessThanOrEqual(box.bottom);
    }
  });

  it("never fills a large saturated blue in the Water ward nor the Maelstrom", () => {
    const painter = fillRecorder();
    const aura = auraArt("elementalist.ward-against-harm");
    const vortex = signatureOf("elementalist.maelstrom")?.groundPulse;
    for (const clock of [10, 10.2, 11, 15, 21.8]) {
      const at = ward(clock);
      aura.paintGround(painter, at);
      aura.paintEdge(painter, at);
      const pulsing = area("elementalist.maelstrom", clock);
      vortex?.paintGround(painter, pulsing);
      vortex?.paintBurst(painter, pulsing);
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        fill.alpha > 0.3 &&
        fill.size > 6 &&
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      expect(blue, fill.colour.toString(16)).toBe(false);
    }
  });

  it("sinks Ward Against Harm's crystals into the stubs its aftermath melts, with no pop", () => {
    const art = auraArt("elementalist.ward-against-harm");
    const crystals = (paint: (painter: SignaturePainter) => void): Shapes =>
      seen(paint).filter((shape) => shape.name === "fillTriangle");
    const last = crystals((painter) => art.paintEdge(painter, ward(22 - 1e-6)));
    const first = crystals((painter) => art.paintAftermath(painter, ward(22), 1));
    expect(last.length).toBeGreaterThan(0);
    expect(first).toHaveLength(last.length);
    for (const [index, shape] of first.entries()) {
      expect(shape.alpha).toBeCloseTo(last[index]?.alpha ?? -1, 4);
      for (const [arg, value] of shape.args.entries()) {
        expect(value).toBeCloseTo(last[index]?.args[arg] ?? Number.NaN, 3);
      }
    }
  });

  it("keeps Teinai's Heat warm orange, never red", () => {
    const painter = fillRecorder();
    const heat = auraArt("elementalist.teinais-heat");
    for (const clock of [10, 10.2, 15, 21.8]) {
      heat.paintGround(painter, ward(clock));
      heat.paintEdge(painter, ward(clock));
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      const { hue } = hueOf(fill.colour);
      expect(hue, fill.colour.toString(16)).toBeGreaterThanOrEqual(20);
      expect(hue, fill.colour.toString(16)).toBeLessThanOrEqual(60);
    }
  });
});

describe("Maelstrom's vortex (#5299)", () => {
  const id = "elementalist.maelstrom";

  it("draws while it lasts, then only its wet sheen, then nothing", () => {
    const art = areaArt(id);
    for (const clock of [10, 10.1, 14.5]) {
      expect(areaShapes(art, area(id, clock)).length, String(clock)).toBeGreaterThan(0);
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it("throws spray off its arms as a pulse lands, none between pulses", () => {
    const art = areaArt(id);
    const burst = (clock: number): Shapes =>
      seen((painter) => art.paintBurst(painter, area(id, clock)));
    expect(burst(12.05).length).toBeGreaterThan(0);
    expect(burst(12.6)).toEqual([]);
  });

  it("turns its arms, and holds a still spiral under reduced motion", () => {
    const art = areaArt(id);
    const ground = (clock: number, reducedMotion = false): Shapes =>
      seen((painter) => art.paintGround(painter, area(id, clock, { reducedMotion })));
    expect(ground(11)).not.toEqual(ground(11.5));
    expect(ground(11, true)).toEqual(ground(15.5, true));
    expect(
      seen((painter) => art.paintBurst(painter, area(id, 12.05, { reducedMotion: true }))),
    ).toEqual([]);
  });
});

const EARTH_BODY = [
  "elementalist.magnetic-surge",
  "elementalist.ash-blast",
  "elementalist.earthen-shackles",
] as const;

describe("Earth Magic's strikes and shots (#5310)", () => {
  it("gives each of its strikes and shots a look of its own, its four shots a flight", () => {
    const impacts = EARTH_SKILLS.map((id) => signatureOf(id)?.impact);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set(impacts).size).toBe(impacts.length);
    for (const id of ["ebon-hawk", "stoning", "glowstone", "stone-daggers"]) {
      expect(signatureOf(`elementalist.${id}`)?.projectile, id).toBeDefined();
    }
  });

  it.each(EARTH_SKILLS)("%s: never fills a large saturated red or blue", (id) => {
    const signature = signatureOf(id);
    const painter = fillRecorder();
    const variants: Partial<ImpactFrame>[] = [
      {},
      { energy: true },
      { hits: [hit({ burned: true, knocked: true }), hit({ at: { x: 330, y: 310 } })] },
      { hits: [hit({ marked: true })] },
    ];
    for (const variant of variants) {
      for (const age of [0, 0.05, 0.15, 0.3, 0.5]) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, { ...variant, reducedMotion });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
    }
    for (const clock of [3, 3.1, 3.37]) {
      signature?.projectile?.paintGround(painter, shot(clock));
      signature?.projectile?.paintAir(painter, shot(clock));
    }
    for (const clock of [10, 12, 15.9]) {
      signature?.onBody?.paintUnder(painter, onBody(clock, { moving: { x: 1, y: 0 } }));
      signature?.onBody?.paintOver(painter, onBody(clock));
    }
    expect(painter.fills.length).toBeGreaterThan(0);
    for (const fill of painter.fills) {
      if (fill.alpha <= 0.3 || fill.size <= 6) {
        continue;
      }
      const { hue, saturation } = hueOf(fill.colour);
      const blue =
        hue >= SATURATED_BLUE.fromHue &&
        hue <= SATURATED_BLUE.toHue &&
        saturation > SATURATED_BLUE.saturation;
      const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
      expect(
        blue || red,
        `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`,
      ).toBe(false);
    }
  });

  it("cracks a wider ground and rings the dust out under a foe Stoning knocked down", () => {
    const art = signatureOf("elementalist.stoning")?.impact;
    const ground = (knocked: boolean): number =>
      seen((painter) => art?.paintGround(painter, strike(0.2, { hits: [hit({ knocked })] })))
        .length;
    expect(ground(true)).toBeGreaterThan(ground(false));
  });

  it("arcs Stoning's boulder over its shadow, highest mid-flight", () => {
    const art = signatureOf("elementalist.stoning")?.projectile;
    const top = (t: number): number =>
      Math.min(
        ...seen((painter) => art?.paintAir(painter, shot(3, { t }))).flatMap((shape) =>
          shape.args.filter((_, index) => index % 2 === 1),
        ),
      );
    expect(top(0.5)).toBeLessThan(top(0.05) - 8);
  });

  it("sends Glowstone's amber mote home only when the caster gained energy", () => {
    const art = signatureOf("elementalist.glowstone")?.impact;
    const count = (energy: boolean): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { energy }))).length;
    expect(count(true)).toBeGreaterThan(count(false));
  });

  it("juts Teinai's Crystals round the target's feet, and one more under each foe it splashed", () => {
    const art = signatureOf("elementalist.teinais-crystals")?.impact;
    const juts = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits }))).filter(
        (shape) => shape.name === "fillTriangle",
      ).length;
    const splashed = [hit(), hit({ at: { x: 330, y: 300 } }), hit({ at: { x: 280, y: 320 } })];
    // Each crystal is two facets.
    expect(juts(splashed)).toBe(juts([hit()]) + 4);
  });

  it("blasts more ash off a burning foe, or one it hexed", () => {
    const art = signatureOf("elementalist.ash-blast")?.impact;
    const ash = (struck: ImpactHit): number =>
      seen((painter) => art?.paintAir(painter, strike(0.15, { hits: [struck] }))).length;
    expect(ash(hit({ burned: true }))).toBeGreaterThan(ash(hit()));
    expect(ash(hit({ marked: true }))).toBe(ash(hit({ burned: true })));
  });

  it("draws Magnetic Surge's filings in, then scatters them", () => {
    const art = signatureOf("elementalist.magnetic-surge")?.impact;
    const spread = (age: number): number => {
      const xs = seen((painter) => art?.paintAir(painter, strike(age)))
        .filter((shape) => shape.name === "lineBetween")
        .flatMap((shape) => [shape.args[0] ?? 0, shape.args[2] ?? 0]);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(spread(0.28)).toBeLessThan(spread(0.02));
    expect(spread(0.5)).toBeGreaterThan(spread(0.28));
  });

  it("cracks Earthen Shackles' manacles as the hex runs out, and shows them cracked when still", () => {
    const art = bodyArt("elementalist.earthen-shackles");
    const cracks = (frame: OnBodyFrame): number =>
      bodyShapes(art, frame).filter((shape) => shape.name === "strokePoints").length;
    expect(cracks(onBody(15.8))).toBeGreaterThan(cracks(onBody(10.1)));
    expect(cracks(onBody(10.1, { reducedMotion: true }))).toBe(cracks(onBody(15.99)));
  });

  it("drags dust behind Earthen Shackles' feet only while the body walks", () => {
    const art = bodyArt("elementalist.earthen-shackles");
    const under = (moving: OnBodyFrame["moving"]): number =>
      seen((painter) => art.paintUnder(painter, onBody(12.1, { moving }))).length;
    expect(under(undefined)).toBe(0);
    expect(under({ x: 1, y: 0 })).toBeGreaterThan(0);
  });

  it("crumbles Earthen Shackles' manacles into falling chunks when the hex ends", () => {
    const end = bodyArt("elementalist.earthen-shackles").end;
    if (end === undefined) {
      throw new Error("Earthen Shackles has no end beat");
    }
    expect(end.seconds).toBeGreaterThan(0);
    expect(end.seconds).toBeLessThanOrEqual(0.6);
    const shapes = (frame: OnBodyFrame, t: number): string =>
      JSON.stringify(seen((painter) => end.paint(painter, frame, t)).map(({ args }) => args));
    expect(shapes(onBody(12.3), 0.2)).not.toBe(shapes(onBody(12.3), 0.5));
    // Under reduced motion the cracked manacles only fade.
    const still = onBody(12.3, { reducedMotion: true });
    const alpha = (t: number): number =>
      Math.max(...seen((painter) => end.paint(painter, still, t)).map((shape) => shape.alpha));
    expect(shapes(still, 0.2)).toBe(shapes(still, 0.7));
    expect(alpha(0.7)).toBeLessThan(alpha(0.2));
  });
});

describe("Earth Magic's statuses on the body (#5310)", () => {
  it("wears each status on the body of the one skill that applies it", () => {
    for (const id of EARTH_BODY) {
      const status = statusOf(id);
      expect(onBodyOf(status)?.skillId, id).toBe(id);
      const appliers = [...SKILLS_BY_ID.values()].filter(
        (skill) =>
          signatureOf(skill.id)?.onBody !== undefined && ownStatusesOf(skill).includes(status),
      );
      expect(appliers.map((skill) => skill.id)).toEqual([id]);
    }
  });

  it.each(EARTH_BODY)("%s: draws while it holds, nothing once it ends", (id) => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it.each(EARTH_BODY)("%s: holds one still frame under reduced motion, moving or not", (id) => {
    const art = bodyArt(id);
    for (const moving of [undefined, { x: 1, y: 0 }]) {
      const still = (clock: number): Shapes =>
        bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    }
  });

  it.each(EARTH_BODY)("%s: paints inside its bounds, on a body of any size", (id) => {
    const art = bodyArt(id);
    const ways = [undefined, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of ways) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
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
});

const EARTH_AREAS = [
  "elementalist.unsteady-ground",
  "elementalist.eruption",
  "elementalist.churning-earth",
  "elementalist.sandstorm",
] as const;

describe("Earth Magic's areas (#5318)", () => {
  it("gives each of the ten a look of its own, and a pulse area only to a pulsing skill", () => {
    const arts = EARTH_AREAS.map(areaArt);
    const impacts = EARTH_STRIKE_AREAS.map((id) => signatureOf(id)?.impact);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set([...arts, ...impacts]).size).toBe(10);
    for (const id of EARTH_AREAS) {
      const skill = getSkill(id);
      expect(skill === undefined ? [] : pulseTimes(skill, 0), id).not.toEqual([]);
    }
  });

  it.each(EARTH_AREAS)("%s: draws while it lasts, then only its aftermath, then nothing", (id) => {
    const art = areaArt(id);
    for (const clock of [10, 10.4, 11.6, area(id, 0).endsAt - 0.5]) {
      expect(areaShapes(art, area(id, clock)).length, `${id} at ${String(clock)}`).toBeGreaterThan(
        0,
      );
    }
    const over = area(id, area(id, 0).endsAt + 0.01);
    expect(areaShapes(art, over)).toEqual([]);
    expect(seen((painter) => art.paintAftermath(painter, over, 1)).length).toBeGreaterThan(0);
    expect(seen((painter) => art.paintAftermath(painter, over, 0))).toEqual([]);
  });

  it.each(EARTH_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = areaArt(id);
    const still = (clock: number): Shapes =>
      areaShapes(art, area(id, clock, { reducedMotion: true }));
    expect(still(10.2).length).toBeGreaterThan(0);
    expect(still(10.2)).toEqual(still(12.7));
    const over = area(id, 30, { reducedMotion: true });
    expect(seen((painter) => art.paintAftermath(painter, { ...over, clock: 30 }, 0.5))).toEqual(
      seen((painter) => art.paintAftermath(painter, { ...over, clock: 30.3 }, 0.5)),
    );
  });

  it.each(EARTH_AREAS)("%s: moves when motion is on, and never shakes the camera", (id) => {
    const art = areaArt(id);
    expect(areaShapes(art, area(id, 11.2))).not.toEqual(areaShapes(art, area(id, 11.7)));
    expect(art.shake.intensity).toBe(0);
  });

  it("jolts the camera for Earthquake and Dragon's Stomp alone, and lightly", () => {
    for (const id of EARTH_STRIKE_AREAS) {
      const shake = signatureOf(id)?.impact?.shake?.intensity ?? 0;
      const heaves = id === "elementalist.earthquake" || id === "elementalist.dragons-stomp";
      expect(shake > 0, id).toBe(heaves);
      expect(shake).toBeLessThan(meteorArt().shake.intensity);
    }
  });

  it.each(EARTH_STRIKE_AREAS)("%s: holds one still frame under reduced motion", (id) => {
    const art = signatureOf(id)?.impact;
    const still = (age: number): Shapes =>
      seen((painter) =>
        art?.paintGround(painter, strike(age, { reducedMotion: true, radius: 81 })),
      );
    expect(still(0.05).length).toBeGreaterThan(0);
    expect(still(0.05)).toEqual(still(0.5));
  });

  it.each([...EARTH_AREAS, ...EARTH_STRIKE_AREAS])(
    "%s: never fills a large saturated red or blue",
    (id) => {
      const signature = signatureOf(id);
      const painter = fillRecorder();
      for (const reducedMotion of [false, true]) {
        for (const clock of [10, 10.1, 11.3, 14.9, 19.5]) {
          const at = area(id, clock, { reducedMotion, radius: 109 });
          signature?.groundPulse?.paintGround(painter, at);
          signature?.groundPulse?.paintBurst(painter, at);
          signature?.groundPulse?.paintAir(painter, at);
          signature?.groundPulse?.paintAftermath(painter, at, 1);
        }
        for (const age of [0, 0.1, 0.25, 0.5, 1.2]) {
          const frame = strike(age, {
            reducedMotion,
            radius: 81,
            hits: [hit({ knocked: true, damage: 2 }), hit({ at: { x: 240, y: 280 } })],
          });
          signature?.impact?.paintGround(painter, frame);
          signature?.impact?.paintAir(painter, frame);
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
      for (const fill of painter.fills) {
        if (fill.alpha <= 0.3 || fill.size <= 6) {
          continue;
        }
        const { hue, saturation } = hueOf(fill.colour);
        const blue =
          hue >= SATURATED_BLUE.fromHue &&
          hue <= SATURATED_BLUE.toHue &&
          saturation > SATURATED_BLUE.saturation;
        const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
        expect(
          blue || red,
          `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`,
        ).toBe(false);
      }
    },
  );

  it("bursts Shockwave's three rings round the caster, outer first, at their own radii", () => {
    const art = signatureOf("elementalist.shockwave")?.impact;
    const caster = { x: 200, y: 260 };
    // Half the width of every ring it strokes, rounded: a ring's radius.
    const radii = (age: number, reducedMotion = false): number[] => {
      const shapes = seen((painter) =>
        art?.paintGround(painter, strike(age, { caster, reducedMotion, radius: 14 })),
      ).filter((shape) => shape.name === "strokePoints");
      const xs = shapes.map((shape) => shape.args.filter((_, index) => index % 2 === 0));
      return [...new Set(xs.map((x) => Math.round((Math.max(...x) - Math.min(...x)) / 2)))];
    };
    // Each ring wobbles a px or two off its radius.
    const near = (found: number[]): void => {
      expect(found).toHaveLength(SHOCK_RINGS.length);
      for (const radius of SHOCK_RINGS) {
        expect(
          found.some((ring) => Math.abs(ring - radius) <= 2),
          String(radius),
        ).toBe(true);
      }
    };
    near(radii(0.55));
    near(radii(0.05, true));
    expect(radii(0.05)).toHaveLength(1);
  });

  it("thins Sandstorm out in its last second", () => {
    const id = "elementalist.sandstorm";
    const art = areaArt(id);
    const end = area(id, 0).endsAt;
    expect(areaShapes(art, area(id, end - 0.5)).length).toBeLessThan(
      areaShapes(art, area(id, 15)).length,
    );
    expect(sandLeft(area(id, end - 0.5), end - 0.5)).toBeLessThan(1);
  });

  it("jolts Aftershock again under a foe struck for being down, once the ripple reaches it", () => {
    const art = signatureOf("elementalist.aftershock")?.impact;
    const caster = { x: 300, y: 300 };
    const air = (damage: number, age: number): number =>
      seen((painter) =>
        art?.paintAir(
          painter,
          strike(age, { caster, radius: 81, hits: [hit({ damage, at: { x: 340, y: 300 } })] }),
        ),
      ).length;
    expect(air(1, 0.3)).toBe(0);
    expect(air(2, 0.3)).toBeGreaterThan(0);
    expect(air(2, 0.01)).toBe(0);
  });

  it("kicks Earthquake's dust up under a foe it knocks down", () => {
    const art = signatureOf("elementalist.earthquake")?.impact;
    const ground = (knocked: boolean): number =>
      seen((painter) => art?.paintGround(painter, strike(0.2, { hits: [hit({ knocked })] })))
        .length;
    expect(ground(true)).toBeGreaterThan(ground(false));
  });

  it("flies Crystal Wave's shards off every foe it cleanses", () => {
    const art = signatureOf("elementalist.crystal-wave")?.impact;
    const count = (hits: ImpactHit[]): number =>
      seen((painter) => art?.paintAir(painter, strike(0.3, { hits }))).length;
    expect(count([hit(), hit({ at: { x: 330, y: 320 } })])).toBeGreaterThan(count([hit()]));
  });
});

describe("Grasping Earth's clods on the body (#5318)", () => {
  const id = "elementalist.grasping-earth";

  it("wears its hex on the body of Grasping Earth alone", () => {
    const status = statusOf(id);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  it("draws while it holds, nothing once it ends", () => {
    const art = bodyArt(id);
    for (const clock of [10, 11.3, 15.9]) {
      expect(bodyShapes(art, onBody(clock)).length, String(clock)).toBeGreaterThan(0);
    }
    expect(bodyShapes(art, onBody(16))).toEqual([]);
  });

  it("drops a clump while it walks, and holds its clods still under reduced motion", () => {
    const art = bodyArt(id);
    const moving = { x: 1, y: 0 };
    expect(bodyShapes(art, onBody(11, { moving })).length).toBeGreaterThan(
      bodyShapes(art, onBody(11)).length,
    );
    const still = (clock: number): Shapes =>
      bodyShapes(art, onBody(clock, { reducedMotion: true, moving }));
    expect(still(10.5)).toEqual(still(14.2));
  });

  it("crumbles its clods when the hex ends, only fading under reduced motion", () => {
    const end = bodyArt(id).end;
    expect(end?.seconds).toBeLessThanOrEqual(0.6);
    const shapes = (t: number, reducedMotion: boolean): Shapes =>
      seen((painter) => end?.paint(painter, onBody(16, { reducedMotion }), t));
    expect(shapes(0.2, false)).not.toEqual(shapes(0.6, false));
    const still = (t: number): string =>
      JSON.stringify(shapes(t, true).map(({ name, args }) => ({ name, args })));
    expect(still(0.2)).toBe(still(0.7));
  });

  it("paints inside its bounds, on a body of any size", () => {
    const art = bodyArt(id);
    for (const radius of [14, 14 * FORM_SCALE]) {
      const tall = 3 * radius;
      const box = art.bounds(200, 300, tall, radius);
      for (const clock of [10, 10.2, 12.5, 15.5]) {
        for (const moving of [undefined, { x: 1, y: 0 }]) {
          for (const shape of bodyShapes(art, onBody(clock, { radius, tall, moving }))) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle
              ? [cy - round, cy + round]
              : shape.args.filter((_, index) => index % 2 === 1);
            expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.left);
            expect(Math.max(...xs)).toBeLessThanOrEqual(box.right);
            expect(Math.min(...ys)).toBeGreaterThanOrEqual(box.top);
            expect(Math.max(...ys)).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    }
  });
});
