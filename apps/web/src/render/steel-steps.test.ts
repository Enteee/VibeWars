import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { BUBBLE_COLOUR } from "./body-conditions.js";
import { GOLD } from "./fire-signatures.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  blowOn,
  hit,
  inkOf,
  marks,
  nearCaster,
  onBody,
  bodyArt,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { BLADE, inBands, MAIN_HAND, OFF_HAND, SHADOW } from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import {
  bandOf,
  BOUND_SECONDS,
  daggerOf,
  DROP_SECONDS,
  STEEL_STEP,
  STEP_SECONDS,
  STEP_STILL,
  stepBox,
  VEIN_SECONDS,
} from "./steel-steps.js";
import { LYING_LIFTS, STACK_STEP } from "./sprite-stack.js";
import { aimedAt, STICK_SECONDS } from "./steel-thrown.js";
import { CASTER_TALL, ELITE_GOLD, IRON, STEEL_EDGE, WOUND } from "./steel-vocab.js";

/** The skills that step the Assassin to the foe: the three hexes, and G2's two as they fire. */
const STEPPING = [
  "assassin.shadow-prison",
  "assassin.shadow-fang",
  "assassin.dark-prison",
  "assassin.augury-of-death",
  "assassin.scorpion-wire",
];
/** test-support's caster stands at 200, 281. */
const TO = { x: 200, y: 281 };
const FROM = { x: 80, y: 281 };

const frame = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, { step: { from: FROM, to: TO }, ...at });
const ground = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    STEEL_STEP.paintGround(painter, frame(age, at));
  });
const air = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    STEEL_STEP.paintAir(painter, frame(age, at));
  });
const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
/** The steel lines of `painted`: the cut's two sides, or the shells' inner edges. */
const edges = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour }) => colour === STEEL_EDGE);
/** How far off the landing the shells' inner edges run, u. */
const shellAt = (painted: readonly Mark[]): number =>
  Math.min(
    ...edges(painted)
      .flatMap(({ points }) => points)
      .map((p) => Math.hypot(p.x - TO.x, p.y - TO.y)),
  );

describe("steel's step (H1)", () => {
  it.each(STEPPING)("%s: is the strike that stepped her, out or back, and no other", (id) => {
    expect(signatureOf(id)?.impact).toBe(STEEL_STEP);
    const out = strikeSent(id, [
      { kind: "skill-used", casterId: "me", skillId: id, targetId: "them" },
      { kind: "shadow-stepped", targetId: "me", toId: "them" },
    ]);
    expect(out?.stepped).toBe(true);
    const back = strikeSent(id, [{ kind: "shadow-stepped-back", targetId: "me" }]);
    expect(back).toMatchObject({ stepped: true, hits: [] });
    // Shadow Fang's end, and another body's step.
    expect(
      strikeSent(id, [
        { kind: "status-applied", targetId: "them", statusId: "deep-wound", durationSeconds: 17 },
      ]),
    ).toBeUndefined();
    expect(strikeSent(id, [{ kind: "shadow-stepped-back", targetId: "them" }])).toBeUndefined();
  });

  it("draws nothing without a step", () => {
    expect([...ground(0.05, { step: undefined }), ...air(0.05, { step: undefined })]).toEqual([]);
  });

  it("cuts her shadow where she left along the way she went, the halves slipping apart", () => {
    const [near, far] = edges(ground(0));
    // Each half's cut side runs along the way: level, here.
    for (const edge of [near, far]) {
      expect(edge?.points[0]?.y).toBeCloseTo(edge?.points[1]?.y ?? 0);
    }
    const slipped = (age: number): Point => {
      const [one, other] = edges(ground(age)).map(({ points }) => middleOf(points));
      return { x: (one?.x ?? 0) - (other?.x ?? 0), y: (one?.y ?? 0) - (other?.y ?? 0) };
    };
    expect(slipped(0)).toEqual({ x: 0, y: 2 });
    expect(slipped(0.125).x).toBeCloseTo(4);
    expect(slipped(0.125).y).toBeCloseTo(6);
    expect(ground(STEP_SECONDS)).toEqual([]);
  });

  it("shuts two shells on her from r+7.5 by 110 ms, and is gone by 250", () => {
    const reach = Math.max(
      ...air(0)
        .filter(({ colour }) => colour === SHADOW)
        .flatMap(({ points }) => points)
        .map((p) => Math.hypot(p.x - TO.x, p.y - TO.y)),
    );
    expect(reach).toBeCloseTo(ACTOR_RADIUS + 7.5);
    expect(shellAt(air(0))).toBeCloseTo(ACTOR_RADIUS + 4.5);
    expect(shellAt(air(0.113))).toBeCloseTo(ACTOR_RADIUS + 1);
    expect(air(STEP_SECONDS)).toEqual([]);
    expect(STEEL_STEP.life(frame(0))).toBe(0.25);
  });

  it("turns with the way she came", () => {
    // From above, the shells stand left and right of her.
    const down = edges(air(0.12, { step: { from: { x: 200, y: 150 }, to: TO } }));
    const sides = down.map(({ points }) => middleOf(points));
    expect(sides.map(({ y }) => y - TO.y).every((y) => Math.abs(y) < 0.001)).toBe(true);
    expect(Math.abs((sides[0]?.x ?? 0) - (sides[1]?.x ?? 0))).toBeGreaterThan(ACTOR_RADIUS);
  });

  it("is two stills under reduced motion: the shells shut for 150 ms, the cut whole for 500", () => {
    const still = { reducedMotion: true };
    expect(shellAt(air(0, still))).toBeCloseTo(ACTOR_RADIUS + 1);
    expect(air(STILL_FLASH - 0.01, still)).toEqual(air(0, still));
    expect(air(STILL_FLASH, still)).toEqual([]);
    expect(ground(0, still)).toEqual(ground(0));
    expect(ground(STEP_STILL - 0.01, still)).toEqual(ground(0, still));
    expect(ground(STEP_STILL, still)).toEqual([]);
    expect(STEEL_STEP.life(frame(0, still))).toBe(0.5);
  });

  it("stays inside the boxes it is culled by, at both ends", () => {
    const box = stepBox(FROM);
    expect(STEEL_STEP.stepBounds?.(FROM)).toEqual(box);
    for (const age of [0, 0.06, 0.12, 0.24]) {
      for (const p of ground(age).flatMap(inkOf)) {
        expect(p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom).toBe(true);
      }
      const landed = nearCaster(STEEL_STEP, frame(age), 60);
      expect(landed.near).toBeGreaterThan(0);
      expect(landed.outside).toEqual([]);
    }
  });
});

const TOXIC = "assassin.signet-of-toxic-shock";
const SHADOWS = "assassin.signet-of-shadows";
const SADISTS = "assassin.sadists-signet";
const CORRUPTION = "assassin.signet-of-deadly-corruption";
const BRANDING = [TOXIC, SHADOWS, CORRUPTION] as const;
const SIGNETS = [...BRANDING, SADISTS] as const;

const EAST = { x: 1, y: 0 };
/** A signet's cast, `progress` through its second. */
const casting = (progress: number, at: Partial<CastFrame> = {}): CastFrame => ({
  hand: { x: 209, y: 267 },
  feet: { x: 200, y: 281 },
  facing: EAST,
  beat: { phase: "casting", skillId: TOXIC, progress, seconds: 1 },
  corpses: [],
  clock: 0,
  reducedMotion: false,
  seed: 3,
  ...at,
});
const cast = (frame: CastFrame, id: string = TOXIC): Mark[] =>
  marks((painter) => {
    signatureOf(id)?.cast?.paintGround(painter, frame);
    signatureOf(id)?.cast?.paintAir(painter, frame);
  });

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} lands nothing`);
  }
  return art;
}
/** Each frame its own strike: a landing's turn is kept by strike. */
let seeds = 5000;
const landed = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    impactOf(id).paintAir(painter, strike(age, { seed: (seeds += 1), ...at }));
  });
const aimed = (at: Partial<ImpactHit> = {}): Partial<ImpactFrame> => ({
  hits: [hit({ targeted: true, damage: 29, ...at })],
});
/** Her own hit, healed: what Sadist's lands on. */
const gained = (facing: Point = EAST): Partial<ImpactFrame> => ({
  hits: [hit({ at: { x: 200, y: 281 }, facing, damage: 0, healedFor: 68 })],
});
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const spanOf = ({ points: [from, to] }: Mark): number =>
  Math.hypot((to?.x ?? 0) - (from?.x ?? 0), (to?.y ?? 0) - (from?.y ?? 0));
const ringOf = (painted: readonly Mark[]): number =>
  Math.max(0, ...painted.filter(({ name }) => name === "strokeCircle").map(spanOf)) / 2;
/** The filled charcoal wedges behind Shadows' brand. */
const wedges = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, SHADOW).filter(({ name }) => name === "fillPoints");
/** The brand's middle: its iron disc's. */
function brandAt(painted: readonly Mark[]): Point | undefined {
  const disc = coloured(painted, IRON).find(({ name }) => name === "fillCircle");
  return disc && middleOf(disc.points);
}

describe("the signets' band (H2)", () => {
  it.each(SIGNETS)("%s: closes the same band, and neither step nor empty mark", (id) => {
    expect(cast(casting(0.5), id)).toEqual(cast(casting(0.5)));
    expect(Object.keys(signatureOf(id) ?? {}).sort()).toEqual(["cast", "impact"]);
    expect(impactOf(id).emptyTarget).toBeUndefined();
  });

  it("closes its ring and grows its gold line with the cast's progress", () => {
    const rings = [0, 0.5, 0.99].map((progress) => ringOf(cast(casting(progress))));
    expect(rings[0]).toBeCloseTo(9);
    expect(rings[1]).toBeCloseTo(6.25);
    expect(rings[2]).toBeLessThan(3.6);
    const lines = [0.25, 0.5, 1].map((progress) =>
      coloured(cast(casting(progress)), GOLD).map(spanOf),
    );
    expect(lines[0]?.[0]).toBeCloseTo(1.2);
    expect(lines[1]?.[0]).toBeCloseTo(2.4);
    expect(lines[2]?.[0]).toBeCloseTo(4.8);
    expect(coloured(cast(casting(0)), GOLD)).toEqual([]);
    expect(ringOf(cast(casting(1)))).toBe(0);
  });

  it("is let go with the cast, run out or stopped", () => {
    const beats: CastFrame["beat"][] = [
      { phase: "released", skillId: TOXIC, since: 0 },
      { phase: "stopped", skillId: TOXIC, since: 0, progress: 0.7 },
    ];
    for (const beat of beats) {
      expect(cast(casting(0, { beat }))).toEqual([]);
    }
  });

  it("is shut from the start under reduced motion", () => {
    const still = { reducedMotion: true };
    expect(cast(casting(0, still))).toEqual(cast(casting(1)));
    expect(cast(casting(0.6, still))).toEqual(cast(casting(1)));
  });

  it("sits in the hand her figure holds the dagger in, mirrored as the figure is", () => {
    // The drawn dagger's far end off her feet mid-cast, by facing: `CastFrame.hand` as the scene gives it.
    const hands: readonly [number, number, number][] = [
      [0, 8.3, -14.3],
      [45, -3.1, -19.1],
      [90, -10.3, -18],
      [135, 3.1, -19.1],
      [180, -8.3, -14.3],
      [-135, -14.2, -21.8],
      [-90, 9.2, -25.9],
      [-45, 14.2, -21.8],
    ];
    for (const [degrees, x, y] of hands) {
      const way = (degrees * Math.PI) / 180;
      const { at } = bandOf({ x: 0, y: 0 }, { x: Math.cos(way), y: Math.sin(way) });
      expect(Math.hypot(at.x - x, at.y - y), `facing ${String(degrees)}`).toBeLessThan(6);
    }
  });
});

describe("the signets' brands (H2)", () => {
  it.each(BRANDING)("%s: takes a hit that hurt the foe, and nothing else", (id) => {
    const used = { kind: "skill-used", casterId: "me", skillId: id, targetId: "them" } as const;
    expect(strikeSent(id, [used, blowOn("them")])).toBeDefined();
    expect(strikeSent(id, [used])).toBeUndefined();
  });

  it.each(BRANDING)("%s: brands the foe's near side for 300 ms", (id) => {
    const painted = landed(id, 0.05, aimed());
    const at = brandAt(painted);
    expect(at?.x).toBeLessThan(300);
    expect(at?.x).toBeGreaterThan(300 - ACTOR_RADIUS - 6);
    expect(coloured(painted, GOLD)).toHaveLength(1);
    expect(landed(id, STICK_SECONDS, aimed())).toEqual([]);
  });

  it("forces three beads of the renderer's poison out toward her", () => {
    const beads = (age: number, at: Partial<ImpactFrame> = {}): number[] => {
      const painted = landed(TOXIC, age, { ...aimed(), ...at });
      const brand = brandAt(painted);
      return coloured(painted, BUBBLE_COLOUR).map(({ points }) => {
        const bead = middleOf(points);
        expect(bead.x).toBeLessThan(brand?.x ?? 0);
        return Math.hypot(bead.x - (brand?.x ?? 0), bead.y - (brand?.y ?? 0));
      });
    };
    expect(beads(0)).toHaveLength(3);
    expect(beads(0.15)[1]).toBeGreaterThan((beads(0)[1] ?? 0) + 2);
    expect(beads(0.1, { reducedMotion: true })).toEqual(beads(0, { reducedMotion: true }));
  });

  it("strikes two shadows through the foe, four and longer on a foe whose first condition is Blind", () => {
    const longest = (painted: readonly Mark[]): number =>
      Math.max(...wedges(painted).flatMap(({ points }) => points.map((p) => p.x)));
    const plain = landed(SHADOWS, 0.05, aimed({ firstCondition: "bleeding" }));
    const blind = landed(SHADOWS, 0.05, aimed({ firstCondition: "blind" }));
    expect(wedges(landed(SHADOWS, 0.05, aimed()))).toHaveLength(2);
    expect(wedges(plain)).toHaveLength(2);
    expect(wedges(blind)).toHaveLength(4);
    expect(longest(plain)).toBeGreaterThan(brandAt(plain)?.x ?? Infinity);
    expect(longest(blind)).toBeGreaterThan(longest(plain) + 5);
  });

  it("runs three veins inward from Corruption's brand, over the dual's ghost", () => {
    const ends = (age: number): number[] => {
      const painted = landed(CORRUPTION, age, aimed());
      return coloured(painted, WOUND).map(
        ({ points }) => (points.at(-1)?.x ?? 0) - (brandAt(painted)?.x ?? 0),
      );
    };
    expect(ends(VEIN_SECONDS)).toHaveLength(3);
    expect(Math.min(...ends(VEIN_SECONDS))).toBeGreaterThan(4);
    expect(Math.max(...ends(0.03))).toBeLessThan(Math.max(...ends(VEIN_SECONDS)));
    const under = (id: string): Mark[] =>
      marks((painter) => {
        impactOf(id).paintGround(painter, strike(0.05, { seed: (seeds += 1), ...aimed() }));
      });
    expect(under(CORRUPTION)).toEqual(under("assassin.impale"));
    expect(under(CORRUPTION).length).toBeGreaterThan(0);
    expect([...under(TOXIC), ...under(SHADOWS)]).toEqual([]);
  });

  it.each(BRANDING)(
    "%s: keeps every point out of the bars, and its brand wherever steel lands, from any side",
    (id) => {
      for (const range of [40, 90]) {
        for (let degrees = 0; degrees < 360; degrees += 15) {
          const way = (degrees * Math.PI) / 180;
          const casterFeet = { x: 300 - range * Math.cos(way), y: 300 - range * Math.sin(way) };
          const at = {
            ...aimed({ firstCondition: "blind" }),
            casterFeet,
            caster: { x: casterFeet.x, y: casterFeet.y - 21 },
          };
          const painted = landed(id, 0.15, at);
          const over = painted.flatMap(inkOf).filter((p) => inBands(p, bandsOf(strike(0.15, at))));
          expect(over, `${String(degrees)} at ${String(range)}`).toEqual([]);
          // None only where no steel lands: her bars, over the whole of a foe close north of her.
          const lands = aimedAt(strike(0.15, at)) !== undefined;
          expect(brandAt(painted) !== undefined, `${String(degrees)} at ${String(range)}`).toBe(
            lands,
          );
          expect(lands || Math.abs(degrees - 270) <= 15).toBe(true);
        }
      }
    },
  );
});

describe("Sadist's gain (H2)", () => {
  it("takes her own heal alone", () => {
    const used = {
      kind: "skill-used",
      casterId: "me",
      skillId: SADISTS,
      targetId: "them",
    } as const;
    expect(strikeSent(SADISTS, [used, { kind: "heal", targetId: "me", amount: 68 }])).toBeDefined();
    expect(strikeSent(SADISTS, [used])).toBeUndefined();
    expect(strikeSent(SADISTS, [used, blowOn("them")])).toBeUndefined();
  });

  it("runs three red drops into her band, its line red, by 180 ms", () => {
    const { at } = bandOf({ x: 200, y: 281 }, EAST);
    const drops = (age: number): number[] =>
      coloured(landed(SADISTS, age, gained()), WOUND)
        .filter(({ name }) => name === "fillCircle")
        .map(({ points }) => Math.hypot(middleOf(points).x - at.x, middleOf(points).y - at.y));
    expect(drops(0)).toHaveLength(3);
    expect(Math.max(...drops(0.1))).toBeLessThan(Math.min(...drops(0)));
    expect(drops(DROP_SECONDS)).toEqual([]);
    const after = landed(SADISTS, DROP_SECONDS, gained());
    expect(coloured(after, WOUND)).toHaveLength(1);
    expect(coloured(after, GOLD)).toEqual([]);
    expect(landed(SADISTS, STICK_SECONDS, gained())).toEqual([]);
  });

  it("keeps every drop, ink and all, under her bars, whichever way she faces", () => {
    const her = [{ at: { x: 200, y: 281 }, tall: CASTER_TALL, out: 0 }];
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const way = (degrees * Math.PI) / 180;
      const facing = { x: Math.cos(way), y: Math.sin(way) };
      for (const [age, reducedMotion] of [
        [0, false],
        [0.05, false],
        [0.1, false],
        [0, true],
      ] as const) {
        const painted = landed(SADISTS, age, { ...gained(facing), reducedMotion });
        const which = `${String(degrees)} at ${String(age)}, still ${String(reducedMotion)}`;
        expect(
          painted.flatMap(inkOf).filter((p) => inBands(p, her)),
          which,
        ).toEqual([]);
        const drops = coloured(painted, WOUND).filter(({ name }) => name === "fillCircle");
        expect(drops, which).toHaveLength(3);
      }
    }
  });

  it("leaves the foe bare", () => {
    expect(landed(SADISTS, 0.05, aimed())).toEqual([]);
  });
});

describe("the signets' stills and boxes (H2)", () => {
  const frameOf = (id: string): Partial<ImpactFrame> => (id === SADISTS ? gained() : aimed());

  it.each(SIGNETS)("%s: is one still for 150 ms under reduced motion", (id) => {
    const still = { ...frameOf(id), reducedMotion: true };
    expect(landed(id, 0, still).length).toBeGreaterThan(0);
    expect(landed(id, STILL_FLASH - 0.01, still)).toEqual(landed(id, 0, still));
    expect(landed(id, STILL_FLASH, still)).toEqual([]);
  });

  it.each(SIGNETS)("%s: stays in its bounds", (id) => {
    const at = strike(0.05, frameOf(id));
    const box = impactOf(id).bounds(at.hits[0]?.at.x ?? 0, at.hits[0]?.at.y ?? 0, ACTOR_RADIUS);
    for (const p of landed(id, 0.05, frameOf(id)).flatMap(inkOf)) {
      expect(p.x).toBeGreaterThanOrEqual(box.left);
      expect(p.x).toBeLessThanOrEqual(box.right);
      expect(p.y).toBeGreaterThanOrEqual(box.top);
      expect(p.y).toBeLessThanOrEqual(box.bottom);
    }
  });
});

const EMPTY_PALM = "assassin.way-of-the-empty-palm";
const PARADOX = "assassin.deadly-paradox";
const OWN = [EMPTY_PALM, PARADOX] as const;
/** One of her own worn `seconds` since its cast at 10 s, whole by then unless a test asks sooner. */
const worn = (id: string, seconds: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    const statusId = id.replace("assassin.", "");
    const frame = onBody(10 + seconds, { statusId, endsAt: 23, tall: CASTER_TALL, ...at });
    bodyArt(id).paintUnder(painter, frame);
    bodyArt(id).paintOver(painter, frame);
  });
/** How high the hand's fingers reach over its palm's middle, u. */
const openness = (painted: readonly Mark[]): number => {
  const ys = coloured(painted, SHADOW).flatMap(({ points }) => points.map(({ y }) => y));
  return Math.max(...ys) - Math.min(...ys);
};
/** The cord's lengths: a bound turn is one straight piece, the loose end a bent one. */
const cords = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, SHADOW).filter(({ name }) => !name.startsWith("fill"));
/** The streaks: the edge's light strokes a whole unit wide, no blade's back. */
const streaks = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, STEEL_EDGE).filter(({ width }) => width === 1);

describe("the Empty Palm (H3)", () => {
  it("opens and lights through an off-hand or a dual, and nothing else", () => {
    const waiting = worn(EMPTY_PALM, 1);
    for (const id of ["assassin.jagged-strike", "assassin.shadow-prison", PARADOX]) {
      expect(worn(EMPTY_PALM, 1, { castSkillId: id }), id).toEqual(waiting);
    }
    for (const id of ["assassin.fox-fangs", "assassin.death-blossom"]) {
      const lit = worn(EMPTY_PALM, 1, { castSkillId: id });
      expect(openness(lit), id).toBeGreaterThan(openness(waiting) + 2);
      expect(lit[0]?.alpha, id).toBeLessThan(0.5);
    }
  });

  it("sits at her right shoulder whichever way she faces", () => {
    const gold = coloured(worn(EMPTY_PALM, 1), ELITE_GOLD)[0];
    const { x, y } = middleOf(gold?.points ?? []);
    expect(x).toBeGreaterThan(200 + ACTOR_RADIUS);
    expect(y).toBeLessThan(300);
    expect(worn(EMPTY_PALM, 1, { facing: { x: -1, y: 0 } })).toEqual(worn(EMPTY_PALM, 1));
  });
});

describe("the Paradox's cord (H3)", () => {
  /** The points of each cord: two in a bound turn, three hanging loose. */
  const shape = (seconds: number, at: Partial<OnBodyFrame> = {}): number[] =>
    cords(worn(PARADOX, seconds, at)).map(({ points }) => points.length);

  it("binds both daggers for 10 s, then hangs loose", () => {
    expect(shape(1)).toEqual([2, 2, 2, 2]);
    expect(shape(BOUND_SECONDS - 0.01)).toEqual([2, 2, 2, 2]);
    expect(shape(BOUND_SECONDS)).toEqual([3, 3]);
  });

  it("binds for 10 s more from a recast, and shows no loose end nor fade between", () => {
    const again = { renewedAt: 18 };
    for (const seconds of [8, 10, 17.9]) {
      expect(worn(PARADOX, seconds, again)).toEqual(worn(PARADOX, 5));
    }
    expect(shape(18, again)).toEqual([3, 3]);
    // The recast moves the start too, as the scene reads it off the new end.
    expect(worn(PARADOX, 8, { startedAt: 18, renewedAt: 18 })).toEqual(worn(PARADOX, 5));
  });

  it("is on the dagger in each hand, turning with her", () => {
    for (let degrees = 0; degrees < 360; degrees += 45) {
      const way = (degrees * Math.PI) / 180;
      const facing = { x: Math.cos(way), y: Math.sin(way) };
      const turns = cords(worn(PARADOX, 1, { facing })).map(({ points }) => middleOf(points));
      const daggers = [MAIN_HAND, OFF_HAND].map((hand) =>
        daggerOf({ x: 200, y: 300 }, facing, hand),
      );
      daggers.forEach(({ at }, index) => {
        for (const p of turns.slice(index * 2, index * 2 + 2)) {
          expect(Math.hypot(p.x - at.x, p.y - at.y), String(degrees)).toBeLessThan(BLADE);
        }
      });
    }
  });

  it("streaks through an Assassin skill that is no attack, and nothing else", () => {
    const quick = (castSkillId: string | null, at: Partial<OnBodyFrame> = {}): number =>
      streaks(worn(PARADOX, 11, { castSkillId, ...at })).length;
    expect(quick("assassin.shadow-prison")).toBe(4);
    expect(quick(TOXIC)).toBe(4);
    for (const id of [
      null,
      "assassin.jagged-strike",
      "assassin.death-blossom",
      "monk.word-of-healing",
    ]) {
      expect(quick(id), String(id)).toBe(0);
    }
    expect(quick("assassin.shadow-prison", { reducedMotion: true })).toBe(0);
  });
});

describe("her two own's stills, boxes and bars (H3)", () => {
  it.each(OWN)("%s: fades in, and is whole at once under reduced motion", (id) => {
    expect(worn(id, 0)).toEqual([]);
    expect(worn(id, 0.1)[0]?.alpha).toBeLessThan(worn(id, 1)[0]?.alpha ?? 0);
    expect(worn(id, 0, { reducedMotion: true })).toEqual(worn(id, 1));
  });

  it.each(OWN)("%s: fades out as it ends, and is cut under reduced motion", (id) => {
    const ended = (t: number, reducedMotion: boolean): Mark[] =>
      marks((painter) => {
        const statusId = id.replace("assassin.", "");
        bodyArt(id).end?.paint(painter, onBody(23, { statusId, reducedMotion }), t);
      });
    expect(ended(0.5, false)[0]?.alpha).toBeLessThan(ended(0, false)[0]?.alpha ?? 0);
    expect(ended(0, true)).toEqual([]);
  });

  it("Paradox paints nothing while she lies knocked down, worn or ending", () => {
    const tall = LYING_LIFTS * STACK_STEP * ACTOR_RADIUS;
    for (const seconds of [1, 11]) {
      expect(worn(PARADOX, seconds, { tall, castSkillId: "assassin.shadow-prison" })).toEqual([]);
    }
    const ending = (height: number): Mark[] =>
      marks((painter) => {
        const frame = onBody(23, { statusId: "deadly-paradox", tall: height });
        bodyArt(PARADOX).end?.paint(painter, frame, 0);
      });
    expect(ending(CASTER_TALL).length).toBeGreaterThan(0);
    expect(ending(tall)).toEqual([]);
  });

  it.each(OWN)("%s: stays in its box and under her bars, whichever way she faces", (id) => {
    const her = [{ at: { x: 200, y: 300 }, tall: CASTER_TALL }];
    const box = bodyArt(id).bounds(200, 300, CASTER_TALL, ACTOR_RADIUS);
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const way = (degrees * Math.PI) / 180;
      const facing = { x: Math.cos(way), y: Math.sin(way) };
      for (const seconds of [1, 11]) {
        for (const castSkillId of ["assassin.fox-fangs", "assassin.shadow-prison"]) {
          const ink = worn(id, seconds, { facing, castSkillId }).flatMap(inkOf);
          expect(ink.length).toBeGreaterThan(0);
          const which = `${String(degrees)} at ${String(seconds)}, ${castSkillId}`;
          expect(
            ink.filter((p) => inBands(p, her)),
            which,
          ).toEqual([]);
          const out = ink.filter(
            (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
          );
          expect(out, which).toEqual([]);
        }
      }
    }
  });
});
