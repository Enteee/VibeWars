import { findStatusDefinition } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { DROP_COLOUR } from "./body-conditions.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { CRIT_FLASH } from "./steel-axe.js";
import { BLOW_SECONDS, HEAVY_BITE, TRIGGER_GLINT } from "./steel-blows.js";
import { DIM } from "./steel-blocks.js";
import {
  CHEVRONS,
  clampOf,
  CLEAT,
  FLAT_LEAST,
  FLATTENS,
  PALM,
  PALM_IN,
  pushOf,
  RAISE,
  RAM,
  RAM_HALF,
  SOLE,
  SOLE_IN,
  TICK,
} from "./steel-footing.js";
import { BREATH } from "./steel-signets.js";
import { SPEND_SECONDS, TAKEN_SECONDS } from "./steel-stances.js";
import { CHEST_UP } from "./steel-swords.js";
import {
  type BarBody,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  ENERGY,
  IRON,
  IRON_DARK,
  overBand,
  RIM,
  SPARK,
  STAIN,
  stampRing,
  STEEL,
  STEEL_EDGE,
  WOUND,
} from "./steel-vocab.js";

const SIGNET = "warrior.healing-signet";
const BALANCED = "warrior.balanced-stance";
const STEADY = "warrior.steady-stance";
const SOLDIERS = "warrior.soldiers-stance";
const SPEED = "warrior.soldiers-speed";
const FOOTINGS = [BALANCED, STEADY] as const;
const DRILLS = [SOLDIERS, SPEED] as const;
const STANCES = [...FOOTINGS, ...DRILLS] as const;

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));
/** A shout, a chant and an enchantment, by category. */
const SHOUT = "call-of-haste";
const CHANT = "defensive-anthem";
const ENCHANTMENT = "regeneration";

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, t));
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

const steel = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === STEEL && mark.name !== "strokePoints");
const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.colour === SPARK);

/** `p`'s angle round the feet off screen down, rad, and its distance past the rim. */
function polar(p: Point): { off: number; past: number } {
  const angle = Math.atan2(p.y - FEET.y, p.x - FEET.x);
  const off = Math.abs(Math.atan2(Math.sin(angle - Math.PI / 2), Math.cos(angle - Math.PI / 2)));
  return { off, past: Math.hypot(p.x - FEET.x, p.y - FEET.y) - R };
}

describe("the worn footing (#5616)", () => {
  it("maps the four stances to onBody from their own status, Steady with A's glint; Healing Signet C's breath alone", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(id === STEADY);
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
    const glint = signatureOf(STEADY)?.impact;
    expect(glint?.energyOnly).toBe(true);
    const hand = { x: 200, y: 260 };
    expect(glint?.casterBounds?.(hand)).toEqual(TRIGGER_GLINT.casterBounds?.(hand));
    expect(glint?.casterBounds?.(hand)).toBeDefined();
    const signet = signatureOf(SIGNET);
    expect(signet?.impact).toBe(BREATH);
    expect(signet?.onBody).toBeUndefined();
    expect(signet?.cast).toBeUndefined();
    expect(signet?.groundPulse).toBeUndefined();
  });

  it("lays the sole within ±0.38 rad of screen down, r+0.2..r+3.6, whatever the facing", () => {
    for (const id of FOOTINGS) {
      const south = points(worn(id, onBody(12)));
      expect(south.length, id).toBeGreaterThan(0);
      for (const facing of EIGHT) {
        const painted = points(worn(id, onBody(12, { facing })));
        expect(painted, id).toEqual(south);
        for (const p of painted) {
          const { off, past } = polar(p);
          expect(off, id).toBeLessThanOrEqual(SOLE + 1e-9);
          expect(past, id).toBeGreaterThanOrEqual(SOLE_IN - 1e-9);
          expect(past, id).toBeLessThanOrEqual(CLEAT + 1e-9);
        }
      }
    }
  });

  it("is iron-outlined steel: Balanced's two cleats, Steady's one anchor and gold hairline, distinct in data", () => {
    const balanced = worn(BALANCED, onBody(12, { startedAt: null }));
    const steady = worn(STEADY, onBody(12, { startedAt: null }));
    // The sole and its cleats.
    expect(steel(balanced)).toHaveLength(3);
    expect(steel(steady)).toHaveLength(2);
    for (const painted of [balanced, steady]) {
      expect(painted.some((mark) => mark.colour === IRON)).toBe(true);
    }
    expect(balanced.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
    expect(steady.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(points(balanced)).not.toEqual(points(steady));
  });

  it("drills B's teeth, the middle gold-haired, and B's stride, no hairline, folded standing", () => {
    const teeth = worn(SOLDIERS, onBody(12, { startedAt: null, worn: [SHOUT] }));
    expect(steel(teeth)).toHaveLength(3);
    expect(teeth.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    const standing = worn(SPEED, onBody(12, { startedAt: null, worn: [SHOUT] }));
    const moving = worn(
      SPEED,
      onBody(12, { startedAt: null, worn: [SHOUT], moving: { x: 0, y: -1 } }),
    );
    expect(standing.some((mark) => mark.colour === ELITE_GOLD)).toBe(false);
    expect(steel(standing)).toHaveLength(1);
    expect(steel(moving)).toHaveLength(2);
    expect(sparks(standing)).toHaveLength(1);
    expect(sparks(moving)).toHaveLength(1);
  });

  it("lights the drill with a shout or chant worn, a tick on each tip; at 40% and no tick with neither, never by an enchantment", () => {
    expect(findStatusDefinition(SHOUT)?.category).toBe("shout");
    expect(findStatusDefinition(CHANT)?.category).toBe("chant");
    expect(findStatusDefinition(ENCHANTMENT)?.category).toBe("enchantment");
    for (const id of DRILLS) {
      const at = (wearing: string[]) => worn(id, onBody(12, { startedAt: null, worn: wearing }));
      for (const wearing of [[], [ENCHANTMENT], ["balanced-stance"]]) {
        const dim = at(wearing);
        expect(dim.length, id).toBeGreaterThan(0);
        expect(
          dim.every((mark) => Math.abs(mark.alpha - DIM) < 1e-9),
          id,
        ).toBe(true);
        expect(sparks(dim), id).toHaveLength(0);
      }
      for (const wearing of [[SHOUT], [CHANT], [ENCHANTMENT, SHOUT], [SHOUT, CHANT]]) {
        const lit = at(wearing);
        expect(
          lit.every((mark) => mark.alpha === 1),
          id,
        ).toBe(true);
        expect(sparks(lit).length, id).toBe(id === SOLDIERS ? 3 : 1);
      }
    }
    // The footing never dims.
    for (const id of FOOTINGS) {
      expect(worn(id, onBody(12)).every((mark) => mark.alpha === 1)).toBe(true);
    }
  });

  it("rings the band as taken, 150 ms from `startedAt`; never under reduced motion or with no start", () => {
    for (const id of STANCES) {
      const ring = (frame: OnBodyFrame) => worn(id, frame).filter((mark) => mark.colour === RIM);
      expect(ring(onBody(10 + TAKEN_SECONDS / 2)).length, id).toBeGreaterThan(0);
      expect(ring(onBody(10 + TAKEN_SECONDS)), id).toHaveLength(0);
      expect(ring(onBody(10.05, { reducedMotion: true })), id).toHaveLength(0);
      expect(ring(onBody(10.05, { startedAt: null })), id).toHaveLength(0);
    }
  });

  it("ends as B's: the fade from the mark's own alpha with no `spentBy`, the spend off a spark with it", () => {
    for (const id of STANCES) {
      const last = onBody(12);
      const faded = ending(id, last, 0.5);
      expect(faded.length, id).toBeGreaterThan(0);
      expect(sparks(faded), id).toHaveLength(0);
      expect(ending(id, last, 1), id).toHaveLength(0);
      const spent = { ...last, spentBy: "warrior.power-attack" };
      expect(sparks(ending(id, spent, 0.2)), id).toHaveLength(1);
      expect(ending(id, spent, SPEND_SECONDS / 0.3), id).toHaveLength(0);
    }
    // A dim drill fades from 40%, never flashing to full.
    for (const id of DRILLS) {
      const faded = ending(id, onBody(12), 0.5);
      expect(faded.every((mark) => Math.abs(mark.alpha - DIM * 0.5) < 1e-9)).toBe(true);
      const lit = ending(id, onBody(12, { worn: [SHOUT] }), 0.5);
      expect(lit.every((mark) => Math.abs(mark.alpha - 0.5) < 1e-9)).toBe(true);
    }
    // A sole fades as itself.
    for (const id of FOOTINGS) {
      expect(points(ending(id, onBody(12), 0.5))).toEqual(
        points(worn(id, onBody(12, { startedAt: null }))),
      );
    }
  });

  it("under reduced motion, holds the marks still: no take, the dim drill a state", () => {
    for (const id of STANCES) {
      for (const wearing of [[], [SHOUT]]) {
        const at = (clock: number) =>
          worn(id, onBody(clock, { reducedMotion: true, worn: wearing }));
        expect(at(10.01), id).toEqual(at(13));
      }
    }
  });

  it("changes with no amount: the same marks however long it has left", () => {
    for (const id of STANCES) {
      expect(worn(id, onBody(12, { endsAt: 30 }))).toEqual(worn(id, onBody(12)));
    }
  });

  it("paints inside its bounds, worn, taken and ending, facing and moving every way", () => {
    for (const id of STANCES) {
      const box = bodyArt(id).bounds(FEET.x, FEET.y, 14, R);
      for (const facing of EIGHT) {
        for (const moving of [undefined, facing, { x: -facing.y, y: facing.x }]) {
          const frame = onBody(10.05, { facing, moving, worn: [SHOUT] });
          const painted = [
            ...worn(id, frame),
            ...ending(id, { ...frame, spentBy: "warrior.frenzy" }, 0.2),
            ...ending(id, frame, 0.5),
          ];
          for (const p of points(painted)) {
            expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
            expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
          }
        }
      }
    }
  });

  it("reaches nothing over r+8 of the bearer or a body at melee range all round, facing every way (#5714)", () => {
    const over = (painted: readonly Mark[], bodies: readonly { at: Point; tall: number }[]) =>
      points(painted).filter((p) => bodies.some((body) => overBand(p, body)));
    const near = (way: Point) => ({
      at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
      tall: FIGURE,
    });
    for (const id of STANCES) {
      for (const facing of EIGHT) {
        for (const moving of [undefined, facing]) {
          for (const tall of [14, FIGURE]) {
            const bearer = { at: FEET, tall };
            for (const age of [0.01, 0.05, 0.1, 0.2]) {
              const frame = onBody(10 + age, { facing, moving, tall, worn: [SHOUT] });
              const where = `${id} facing ${JSON.stringify(facing)}, tall ${String(tall)}, at ${String(age)}`;
              // The marks, the take and the fade, under the bearer's own line on any body.
              const own = [...worn(id, frame), ...ending(id, frame, age * 4)];
              expect(over(own, [bearer]), "own " + where).toEqual([]);
              // B's spend, unchanged, as B holds it: its spark always (dim, so no tick is
              // taken for it), the thrown marks over a standing figure.
              const spend = ending(id, { ...frame, spentBy: "warrior.frenzy" }, age * 4);
              const spark = sparks(
                ending(id, { ...frame, worn: [], spentBy: "warrior.frenzy" }, age * 4),
              );
              expect(over(spark, [bearer]), "spark " + where).toEqual([]);
              if (tall === FIGURE) {
                expect(over(spend, [bearer]), where).toEqual([]);
              }
              const still = [...worn(id, { ...frame, startedAt: null }), ...ending(id, frame, age)];
              // The sole and the drill, its ticks with it, under every neighbour.
              expect(over(still, EIGHT.map(near)), "still " + where).toEqual([]);
            }
          }
        }
      }
    }
  });

  it("keeps the tick small: six points, 1.6 u, spark-white", () => {
    const tick = sparks(worn(SOLDIERS, onBody(12, { startedAt: null, worn: [SHOUT] })));
    expect(tick).toHaveLength(3);
    for (const mark of tick) {
      expect(mark.points).toHaveLength(12);
      const xs = mark.points.map((p) => p.x);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(TICK + 1e-9);
    }
  });
});

describe("Steady Stance's stop and Healing Signet's breath (#5616)", () => {
  it("glints Steady's stop only on the trigger's message with `energy`, nothing on the use's own", () => {
    const impact = signatureOf(STEADY)?.impact;
    const painted = (energy: boolean): Mark[] => {
      const land = strike(0.15, { radius: R, energy, hits: [] });
      return marks((painter) => {
        impact?.paintGround(painter, land);
        impact?.paintAir(painter, land);
      });
    };
    expect(painted(true).some((mark) => mark.colour === ENERGY)).toBe(true);
    expect(painted(false)).toHaveLength(0);
  });

  it("breathes only on a hit with `healed >= 1`; nothing at full health, the strike at the caster with no hit", () => {
    const at = { x: 200, y: 300 };
    const breath = (frame: Parameters<typeof BREATH.paintAir>[1]) =>
      marks((painter) => {
        BREATH.paintGround(painter, frame);
        BREATH.paintAir(painter, frame);
      });
    const impact = signatureOf(SIGNET)?.impact;
    expect(impact).toBe(BREATH);
    expect(breath(strike(0.1, { at, hits: [hit({ at, healed: 40, damage: 0 })] })).length).toBe(
      breath(strike(0.1, { at, hits: [hit({ at, healed: 1, damage: 0 })] })).length,
    );
    expect(
      breath(strike(0.1, { at, hits: [hit({ at, healed: 40, damage: 0 })] })).length,
    ).toBeGreaterThan(0);
    expect(breath(strike(0.1, { at, hits: [hit({ at, healed: 0, damage: 0 })] }))).toEqual([]);
    expect(breath(strike(0.1, { at, hits: [] }))).toEqual([]);
  });
});

const THRILL = "warrior.thrill-of-victory";
const DESPERATION = "warrior.desperation-blow";
const STRIKE = "warrior.soldiers-strike";
const DRUNKEN = "warrior.drunken-blow";
const SHOVE = "warrior.shove";
const BLOWS = [THRILL, DESPERATION, STRIKE, DRUNKEN] as const;
const FALLS = [DESPERATION, DRUNKEN] as const;
const K2 = [...BLOWS, SHOVE] as const;
/** Each blow beside the board A row whose blow it is: plain, heavy, quick. */
const A_ROWS = [
  [THRILL, "warrior.power-attack"],
  [DESPERATION, "warrior.body-blow"],
  [STRIKE, "warrior.protectors-strike"],
  [DRUNKEN, "warrior.body-blow"],
] as const;
const CONDITIONS = ["deep-wound", "weakness", "bleeding", "crippled"] as const;

/** The Warrior beside the foe, in melee, as boards F's, G's and H's tests. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
/** The study's rows 12 and 13: the foe due south of the Warrior, and due north, 38.6 u apart. */
const APART = 38.6;
const FOE_SOUTH = {
  caster: { x: 300, y: 300 - APART - 14 },
  casterFeet: { x: 300, y: 300 - APART },
};
const FOE_NORTH = {
  caster: { x: 300, y: 300 + APART - 14 },
  casterFeet: { x: 300, y: 300 + APART },
};
const GONE = { caster: undefined, casterFeet: undefined };
const PLACES = [WARRIOR, EAST, FOE_SOUTH, FOE_NORTH] as const;

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A body standing by, unharmed. */
function beside(x: number, y: number): ImpactHit {
  return hit({ at: { x, y }, damage: 0 });
}

/** The Warrior's own fall at `feet`: struck, knocked, no damage, facing `facing`. */
function own(feet: Point, facing: Point = { x: 1, y: 0 }): ImpactHit {
  return hit({ at: feet, tall: CASTER_TALL, facing, damage: 0, knocked: true });
}

/** The blow on the foe at 300, 300, from `place`, with `others` standing by. */
function land(
  age: number,
  at: Partial<ImpactHit> = {},
  place: Partial<ImpactFrame> = WARRIOR,
  others: readonly ImpactHit[] = [],
): ImpactFrame {
  return strike(age, { radius: 14, ...place, hits: [hit({ ...FOE, ...at }), ...others] });
}

/** The blow on the foe and the Warrior's own fall under it, one strike. */
function fell(
  age: number,
  at: Partial<ImpactHit> = {},
  place: { caster: Point; casterFeet: Point } = WARRIOR,
  others: readonly ImpactHit[] = [],
): ImpactFrame {
  const foe = hit({ ...FOE, ...at });
  const feet = place.casterFeet;
  const facing = { x: Math.sign(foe.at.x - feet.x), y: Math.sign(foe.at.y - feet.y) };
  return strike(age, { radius: 14, ...place, hits: [foe, own(feet, facing), ...others] });
}

/** Blocked or missed: the foe no hit, the Warrior's fall the only one, and the frame's `at`. */
function alone(age: number, facing: Point = { x: 1, y: 0 }, others: readonly ImpactHit[] = []) {
  const feet = WARRIOR.casterFeet;
  return strike(age, { radius: 14, ...WARRIOR, at: feet, hits: [own(feet, facing), ...others] });
}

function groundOf(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function airOf(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function all(id: string, frame: ImpactFrame): Mark[] {
  return [...groundOf(id, frame), ...airOf(id, frame)];
}

/** The fall's parts: the ring's fills and rim, and the ticks. */
const rings = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON_DARK && mark.name === "fillPoints");
const ticks = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON && mark.width === 1.6);
const crits = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === CRIT_FLASH);
/** A's bite at weight `k`: its iron chevron. */
const bites = (drawn: readonly Mark[], k: number): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON && mark.width === 3.2 * k);
/** The push's steel: the ram and the palm. */
const pushes = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === STEEL && mark.name === "fillPoints");

function mid(mark: Mark): Point {
  const sum = mark.points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / mark.points.length, y: sum.y / mark.points.length };
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** What the self-fall alone paints: the frame's floor past what the blow on the foe paints there. */
function selfFall(id: string, frame: ImpactFrame): Mark[] {
  const blow = { ...frame, hits: frame.hits.filter((each) => each.at !== frame.casterFeet) };
  return groundOf(id, frame).slice(groundOf(id, blow).length);
}

/** Every body in the frame: the Warrior and each hit. */
function bodiesOf(frame: ImpactFrame): BarBody[] {
  return [
    ...(frame.casterFeet === undefined ? [] : [{ at: frame.casterFeet, tall: CASTER_TALL }]),
    ...frame.hits,
  ];
}

/** The crowd: a body standing by on every side of the Warrior and the foe. */
const CROWD = [
  beside(262, 338),
  beside(224, 300),
  beside(262, 262),
  beside(338, 300),
  beside(300, 338),
];

/** Every placing and case the over-body rule is held to, for the five. */
function hardFrames(age: number, at: Partial<ImpactHit> = {}): ImpactFrame[] {
  return [
    ...PLACES.flatMap((place) => [
      land(age, at, place),
      fell(age, at, place),
      land(age, { ...at, knocked: true }, place),
    ]),
    land(age, { ...at, facing: { x: 0, y: -1 } }, GONE),
    land(age, { ...at, knocked: true, facing: { x: 0, y: 1 } }, GONE),
    fell(age, at, WARRIOR, CROWD),
    land(age, { ...at, knocked: true }, WARRIOR, CROWD),
    fell(age, at, FOE_NORTH, [beside(338, 300), beside(262, 300)]),
    alone(age),
    alone(age, { x: 0, y: 1 }, [beside(262, 338)]),
    alone(age, { x: -1, y: 0 }, CROWD),
  ];
}

describe("the blows (#5617)", () => {
  it("maps the five to an impact alone with casterBounds; the two falls also hitBounds", () => {
    for (const id of K2) {
      const signature = signatureOf(id);
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.onBody, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.impact?.emptyTarget, id).toBeUndefined();
      expect(signature?.impact?.energyOnly, id).toBeUndefined();
      expect(signature?.impact?.casterBounds !== undefined, id).toBe(true);
      expect(signature?.impact?.hitBounds !== undefined, id).toBe(
        (FALLS as readonly string[]).includes(id),
      );
    }
  });

  it.each(A_ROWS)("%s paints board A's blow, %s's, shape for shape", (id, row) => {
    for (const place of PLACES) {
      for (const age of [0.01, 0.05, 0.2, 0.5]) {
        const frame = land(age, {}, place);
        expect(all(id, frame), `${id} at ${String(age)}`).toEqual(all(row, frame));
      }
    }
    // The weights: plain and quick bite at 1, the heavy at A's heavy bite.
    const heavy = (FALLS as readonly string[]).includes(id);
    expect(bites(airOf(id, land(0.05)), heavy ? HEAVY_BITE : 1)).toHaveLength(1);
  });

  it("Desperation Blow and Drunken Blow are one look", () => {
    expect(signatureOf(DRUNKEN)).toBe(signatureOf(DESPERATION));
    for (const frame of hardFrames(0.05, { applied: ["bleeding"], critical: true })) {
      expect(all(DRUNKEN, frame)).toEqual(all(DESPERATION, frame));
    }
  });

  it.each(BLOWS)("%s: no edge, bite or stamp at the Warrior's own hit", (id) => {
    for (const place of PLACES) {
      for (const age of [0.01, 0.05, 0.2]) {
        const blow = land(age, {}, place);
        const both = fell(age, {}, place);
        expect(airOf(id, both)).toEqual(airOf(id, blow));
        expect(groundOf(id, both).slice(0, groundOf(id, blow).length)).toEqual(groundOf(id, blow));
      }
    }
    // Blocked or missed: the Warrior's own fall the only hit, and no blow at all.
    expect(airOf(id, alone(0.05))).toEqual([]);
  });

  it.each(FALLS)(
    "%s: the self-fall, a full ring and three ticks, at the Warrior's feet only",
    (id) => {
      const drawn = selfFall(id, fell(0.2));
      expect(rings(drawn).length).toBeGreaterThan(0);
      expect(ticks(drawn)).toHaveLength(3);
      for (const p of drawn.flatMap((mark) => mark.points)) {
        expect(Math.hypot(p.x - 262, (p.y - 300) / 0.42)).toBeLessThan(ACTOR_RADIUS + 18 + 1);
      }
      // A's timing: the Warrior up for a frame first, gone by FALL_SECONDS.
      expect(selfFall(id, fell(0.02))).toEqual([]);
      expect(selfFall(id, fell(0.8))).toEqual([]);
      // Thrill and Soldier's Strike throw no Warrior down.
      expect(selfFall(THRILL, fell(0.2))).toEqual([]);
      expect(selfFall(STRIKE, fell(0.2))).toEqual([]);
    },
  );

  it.each(FALLS)("%s: keyed on the hit at the Warrior's feet, never on casterDown", (id) => {
    const frame = fell(0.2);
    expect(groundOf(id, { ...frame, casterDown: true })).toEqual(groundOf(id, frame));
    // Down already, with no fall of its own in the message: nothing under it.
    const blow = land(0.2);
    expect(groundOf(id, { ...blow, casterDown: true })).toEqual(groundOf(id, blow));
    // A fallen body anywhere else is no self-fall.
    const near = hit({ ...own({ x: 262, y: 301 }) });
    const moved = { ...frame, hits: [frame.hits[0] ?? hit(), near] };
    expect(selfFall(id, moved)).toEqual([]);
  });

  it.each(FALLS)(
    "%s: its ticks away from the targeted foe, or back from its facing alone",
    (id) => {
      const feet = WARRIOR.casterFeet;
      for (const place of PLACES) {
        const frame = fell(0.2, {}, place);
        const f = place.casterFeet;
        const away = { x: f.x - 300, y: f.y - 300 };
        for (const tick of ticks(selfFall(id, frame))) {
          const p = mid(tick);
          expect((p.x - f.x) * away.x + (p.y - f.y) * away.y).toBeGreaterThan(0);
        }
      }
      for (const facing of [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
      ]) {
        const drawn = ticks(groundOf(id, alone(0.2, facing)));
        expect(drawn).toHaveLength(3);
        for (const tick of drawn) {
          const p = mid(tick);
          expect((p.x - feet.x) * facing.x + (p.y - feet.y) * facing.y).toBeLessThan(0);
        }
      }
    },
  );

  it("the clamp: flattened to 1, 0.75 or 0.55 as the bands allow, never less", () => {
    const feet = WARRIOR.casterFeet;
    const foe = { at: { x: 300, y: 300 }, tall: 28 };
    const warrior = { at: feet, tall: CASTER_TALL };
    expect(FLATTENS).toEqual([1, 0.75, 0.55]);
    expect(clampOf(feet, foe.at, [warrior, foe]).flat).toBe(1);
    // The foe due south: its line lies over the Warrior's feet, and A's ring crosses it.
    const south = FOE_SOUTH.casterFeet;
    const flat = clampOf(south, foe.at, [{ at: south, tall: CASTER_TALL }, foe]).flat;
    expect(flat).toBeLessThan(1);
    expect(flat).toBeGreaterThanOrEqual(FLAT_LEAST);
    // A crowd: never smaller than 0.55, whatever still lies in a band.
    const crowd = bodiesOf(fell(0.2, {}, WARRIOR, CROWD));
    expect(clampOf(feet, foe.at, crowd).flat).toBe(FLAT_LEAST);
    // The flatten is about the feet: the ring keeps its width and 0.55 of its depth.
    const full = stampRing(feet, foe.at, 2);
    const least = stampRing(feet, foe.at, 2, FLAT_LEAST);
    const depth = (points: readonly Point[]) =>
      Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y));
    expect(depth(least.rim) / depth(full.rim)).toBeCloseTo(FLAT_LEAST, 6);
    expect(least.rim.map((p) => p.x)).toEqual(full.rim.map((p) => p.x));
  });

  it.each(FALLS)(
    "%s: after the clamp, no ring segment or tick lies in a band, the ticks that clear still drawn",
    (id) => {
      const frames = [
        fell(0.2, {}, FOE_SOUTH),
        fell(0.2, {}, WARRIOR, CROWD),
        fell(0.2, {}, FOE_NORTH, [beside(338, 300), beside(262, 300)]),
        alone(0.2, { x: -1, y: 0 }, CROWD),
      ];
      for (const frame of frames) {
        const drawn = selfFall(id, frame);
        expect(rings(drawn).length).toBeGreaterThan(0);
        for (const p of drawn.flatMap((mark) => mark.points)) {
          for (const body of bodiesOf(frame)) {
            expect(overBand(p, body), JSON.stringify(p)).toBe(false);
          }
        }
      }
      // In the crowd the ring is cut: fewer segments than the open field's 18.
      expect(rings(selfFall(id, fell(0.2, {}, WARRIOR, CROWD))).length).toBeLessThan(18);
      expect(rings(selfFall(id, fell(0.2))).length).toBe(1);
    },
  );

  it.each(BLOWS)("%s: the crit mark only on a critical foe hit", (id) => {
    expect(crits(airOf(id, land(0.05)))).toEqual([]);
    expect(crits(airOf(id, land(0.05, { critical: true }))).length).toBeGreaterThan(0);
    expect(
      crits(airOf(id, land(0.05, { critical: true }, WARRIOR, [beside(338, 300)]))),
    ).toHaveLength(crits(airOf(id, land(0.05, { critical: true }))).length);
    expect(crits(airOf(id, land(BLOW_SECONDS, { critical: true })))).toEqual([]);
  });

  it.each(FALLS)(
    "%s: the condition's mark only for its own status; none of ours for a Weakness",
    (id) => {
      const plain = airOf(id, land(0.05));
      const with_ = (status: string) => airOf(id, land(0.05, { applied: [status] }));
      expect(with_("weakness")).toEqual(plain);
      expect(with_("deep-wound").filter((mark) => mark.colour === STAIN).length).toBeGreaterThan(0);
      expect(
        with_("bleeding").filter((mark) => mark.colour === DROP_COLOUR).length,
      ).toBeGreaterThan(0);
      // The hamstring: the parted tendon's two iron strokes, no blade.
      const tendon = with_("crippled").filter((mark) => mark.colour === IRON && mark.width === 2.4);
      expect(tendon.length).toBeGreaterThan(0);
      expect(
        with_("crippled").filter((mark) => mark.colour === WOUND && mark.width === 1.1),
      ).toEqual([]);
      for (const status of CONDITIONS) {
        expect(airOf(THRILL, land(0.05, { applied: [status] }))).toEqual(airOf(THRILL, land(0.05)));
      }
    },
  );

  it("the push: ram, two chevrons, gold hairline and the palm on the foe's near rim, at the chest", () => {
    const drawn = airOf(SHOVE, land(0.05));
    const steel = pushes(drawn);
    expect(steel).toHaveLength(2);
    const [ram, palm] = steel;
    const xs = (mark: Mark | undefined) => (mark?.points ?? []).map((p) => p.x);
    const ys = (mark: Mark | undefined) => (mark?.points ?? []).map((p) => p.y);
    // From the Warrior's west side, the palm's face on the near rim, r - 1.5 in.
    expect(Math.max(...xs(palm))).toBeCloseTo(300 - (ACTOR_RADIUS - PALM_IN), 6);
    expect(Math.max(...ys(palm)) - Math.min(...ys(palm))).toBeCloseTo(2 * PALM, 6);
    expect(Math.max(...ys(ram)) - Math.min(...ys(ram))).toBeCloseTo(2 * RAM_HALF, 6);
    expect(Math.min(...xs(palm)) - Math.min(...xs(ram))).toBeLessThan(RAM);
    // At H's chest line.
    const chest = 300 - 28 / 2 - CHEST_UP;
    expect((Math.max(...ys(ram)) + Math.min(...ys(ram))) / 2).toBeCloseTo(chest, 6);
    expect(drawn.filter((mark) => mark.colour === IRON && mark.width === 0.7)).toHaveLength(
      CHEVRONS.length,
    );
    expect(drawn.filter((mark) => mark.colour === ELITE_GOLD)).toHaveLength(1);
    expect(drawn.filter((mark) => mark.colour === STEEL_EDGE).length).toBeGreaterThanOrEqual(2);
    expect(drawn.filter((mark) => mark.colour === SPARK)).toHaveLength(1);
    // Never critical, never a bite.
    expect(crits(airOf(SHOVE, land(0.05, { critical: true })))).toEqual([]);
    // From the east, mirrored.
    const east = pushes(airOf(SHOVE, land(0.05, {}, EAST)))[1];
    expect(Math.min(...xs(east))).toBeCloseTo(300 + (ACTOR_RADIUS - PALM_IN), 6);
  });

  it("the push steps: raised from due north, the waist and the knee under a neighbour, none if none clears", () => {
    const foe = hit({ ...FOE });
    const chest = 300 - 28 / 2 - CHEST_UP;
    expect(pushOf(land(0.05), foe)?.y).toBeCloseTo(chest, 6);
    expect(pushOf(land(0.05, {}, FOE_NORTH), hit({ ...FOE }))?.y).toBeCloseTo(chest - RAISE, 6);
    // A neighbour's line over the chest and the palm: the waist, then the knee.
    const waist = pushOf(land(0.05, {}, WARRIOR, [beside(270, 315)]), foe);
    expect(waist?.y).toBeCloseTo(300 - 14 + 4, 6);
    const knee = pushOf(land(0.05, {}, WARRIOR, [beside(270, 320)]), foe);
    expect(knee?.y).toBeCloseTo(300 - 14 + 8, 6);
    // A line over every height: left out.
    const none = land(0.05, {}, WARRIOR, [beside(270, 340)]);
    expect(pushOf(none, foe)).toBeUndefined();
    expect(pushes(airOf(SHOVE, none))).toEqual([]);
  });

  it("A's fall under the Shoved foe only when it went down, clamped, its ticks away from the Warrior", () => {
    expect(groundOf(SHOVE, land(0.2))).toEqual([]);
    const fall = groundOf(SHOVE, land(0.2, { knocked: true }));
    expect(rings(fall)).toHaveLength(1);
    expect(ticks(fall)).toHaveLength(3);
    for (const tick of ticks(fall)) {
      expect(mid(tick).x).toBeGreaterThan(300);
    }
    // From due north, the Warrior's line lies over the foe's feet: the clamp cuts.
    const north = land(0.2, { knocked: true }, FOE_NORTH);
    for (const p of groundOf(SHOVE, north).flatMap((mark) => mark.points)) {
      for (const body of bodiesOf(north)) {
        expect(overBand(p, body)).toBe(false);
      }
    }
  });

  it.each(K2)("%s: nothing changes with any amount", (id) => {
    for (const frame of hardFrames(0.05, { applied: ["deep-wound"], critical: true })) {
      const more = {
        ...frame,
        casterPaid: 9,
        hits: frame.hits.map((each) =>
          each.damage > 0 ? { ...each, damage: 63, healthLost: 63, energyLost: 4 } : each,
        ),
      };
      expect(all(id, more)).toEqual(all(id, frame));
    }
  });

  it.each(K2)("%s: every painted point lies inside bounds, casterBounds or hitBounds", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.2, 0.5].flatMap((age) =>
      hardFrames(age, { applied: ["bleeding"], critical: true }),
    )) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...frame.hits.flatMap((each) =>
          art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
        ),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ].filter((box): box is Box => box !== undefined);
      for (const point of all(id, frame).flatMap((mark) => mark.points)) {
        expect(
          boxes.some((box) => inside(box, point)),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(true);
      }
    }
  });

  it.each(K2)(
    "%s: nothing reaches r+8 over the Warrior, the foe or any hit, on any frame",
    (id) => {
      for (const status of CONDITIONS) {
        for (const frame of [0.01, 0.05, 0.1, 0.2, 0.3, 0.5].flatMap((age) =>
          hardFrames(age, { applied: [status], critical: true }),
        )) {
          const foe = frame.hits[0] ?? hit();
          const blocked = foe.at === frame.casterFeet;
          const chest = chestAt(foe.at, foe.tall);
          const bodies = bodiesOf(frame);
          // The falls are held to every line, no exceptions.
          const floor = new Set(
            [...selfFall(id, frame), ...(id === SHOVE ? groundOf(id, frame) : [])].map((mark) =>
              JSON.stringify(mark),
            ),
          );
          // A's stamp is A's, on the floor behind the foe, held as on board A.
          const stamps = new Set(
            (id === SHOVE ? [] : groundOf(id, frame)).map((mark) => JSON.stringify(mark)),
          );
          for (const mark of all(id, frame)) {
            const key = JSON.stringify(mark);
            const falls = floor.has(key);
            for (const body of bodies) {
              // Where the foe's chest stands in a body's band, the blow lands on it over that
              // line, as on boards A and H; a neighbour's line does not hold A's stamp.
              const exempt =
                !falls &&
                !blocked &&
                body.at !== foe.at &&
                (overBand(chest, body) || (stamps.has(key) && body.at !== frame.casterFeet));
              if (exempt) {
                continue;
              }
              for (const p of mark.points) {
                expect(overBand(p, body), `${id} at ${JSON.stringify(p)}`).toBe(false);
              }
            }
          }
        }
      }
    },
  );

  it.each(K2)("%s: stills under reduced motion", (id) => {
    const still = (age: number) =>
      fell(age, { applied: ["bleeding"], critical: true, knocked: id === SHOVE }, WARRIOR);
    const early = all(id, { ...still(0.01), reducedMotion: true });
    expect(early.length).toBeGreaterThan(0);
    expect(all(id, { ...still(0.1), reducedMotion: true })).toEqual(early);
    expect(airOf(id, { ...still(0.3), reducedMotion: true })).toEqual([]);
    // The fall and the bite at once: no frame up first.
    if ((FALLS as readonly string[]).includes(id) || id === SHOVE) {
      expect(rings(groundOf(id, { ...still(0.01), reducedMotion: true })).length).toBeGreaterThan(
        0,
      );
    }
  });
});
