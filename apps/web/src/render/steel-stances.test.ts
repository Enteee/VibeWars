import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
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
import { FALL_AT } from "./steel-blows.js";
import {
  DRAG_REACH,
  EIGHT,
  FADE_SECONDS,
  paintStride,
  paintTeeth,
  SPEND_SECONDS,
  STANCE_REACH,
  stridePlace,
  strideTip,
  TAKEN_SECONDS,
  teethPlace,
  teethTips,
  type Tooth,
} from "./steel-stances.js";
import {
  ELITE_GOLD,
  ENERGY,
  IRON,
  overBand,
  SPARK,
  STEEL,
  STEEL_EDGE,
  WOUND,
} from "./steel-vocab.js";

const STANCES = [
  "warrior.sprint",
  "warrior.rush",
  "warrior.enraging-charge",
  "warrior.bulls-charge",
  "warrior.charging-strike",
  "warrior.battle-rage",
] as const;
const CHARGES = ["warrior.enraging-charge", "warrior.bulls-charge", "warrior.charging-strike"];
const ELITES = ["warrior.bulls-charge", "warrior.charging-strike", "warrior.battle-rage"];

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** Worn 2 s in, facing east, walking north. */
const WALKING: Partial<OnBodyFrame> = { moving: { x: 0, y: -1 } };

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

/** The mean of `painted`'s points, off the feet. */
function centreOf(painted: readonly Mark[]): Point {
  const all = points(painted);
  const sum = all.reduce((acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / all.length - FEET.x, y: sum.y / all.length - FEET.y };
}

function reach(painted: readonly Mark[]): number {
  return Math.max(...points(painted).map((p) => Math.hypot(p.x - FEET.x, p.y - FEET.y)));
}

/** The spurs: the steel fills (each spur one). */
function spurs(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.name === "fillPoints");
}

const sparks = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === SPARK);

describe("the speed stances (#5485)", () => {
  it("are each onBody for its own status with an end, only Bull's Charge has an impact, none a cast", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(id === "warrior.bulls-charge");
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
  });

  it("stride out behind along `moving`, two spurs, and turn with the walk, never the facing", () => {
    for (const id of STANCES) {
      const walking = spurs(worn(id, onBody(12, WALKING)));
      expect(walking, id).toHaveLength(2);
      // Walking north, the spurs lie south of the feet, whichever way it faces.
      expect(centreOf(walking).y, id).toBeGreaterThan(R);
      const facingWest = spurs(worn(id, onBody(12, { ...WALKING, facing: { x: -1, y: 0 } })));
      expect(points(facingWest), id).toEqual(points(walking));
    }
  });

  it("fold to one short spur behind `facing` standing", () => {
    for (const id of STANCES) {
      const standing = spurs(worn(id, onBody(12)));
      expect(standing, id).toHaveLength(1);
      expect(centreOf(standing).x, id).toBeLessThan(-R);
      expect(reach(standing)).toBeLessThan(reach(spurs(worn(id, onBody(12, WALKING)))));
    }
  });

  it("put the charge, only on the three, low on the weapon side ahead of the facing, its point past r+7", () => {
    for (const id of STANCES) {
      // Walking north, the spurs lie south; a chevron whose point is out east is the charge.
      const far = worn(id, onBody(12, WALKING)).filter((mark) => {
        const tip = mark.points[1];
        return (
          mark.points.length === 3 &&
          tip !== undefined &&
          tip.x - FEET.x > R &&
          Math.hypot(tip.x - FEET.x, tip.y - FEET.y) > R + 7
        );
      });
      expect(far.length > 0, id).toBe(CHARGES.includes(id));
      if (far.length > 0) {
        // Facing east, turned 0.8 rad toward +y: east and down.
        const at = centreOf(far);
        expect(at.x, id).toBeGreaterThan(0);
        expect(at.y, id).toBeGreaterThan(0);
      }
    }
  });

  it("draw the gold hairline on the elites only", () => {
    for (const id of STANCES) {
      const gold = worn(id, onBody(12, WALKING)).some((mark) => mark.colour === ELITE_GOLD);
      expect(gold, id).toBe(ELITES.includes(id));
    }
  });

  it("stay under r+12 and inside their bounds, worn and ending", () => {
    for (const id of STANCES) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 28, R);
      for (const frame of [onBody(12), onBody(12, WALKING), onBody(10.05, WALKING)]) {
        const painted = worn(id, frame);
        expect(reach(painted), id).toBeLessThanOrEqual(R + STANCE_REACH);
        const spent = ending(id, { ...frame, endedBySwing: true }, 0.7);
        for (const p of points([...painted, ...spent])) {
          expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
        }
      }
    }
  });

  it("ring the band as it is taken, 150 ms from `startedAt`, never under reduced motion", () => {
    const ring = (frame: OnBodyFrame) =>
      worn("warrior.sprint", frame).filter((mark) => mark.name === "strokeCircle");
    expect(ring(onBody(10 + TAKEN_SECONDS / 2))).toHaveLength(1);
    expect(ring(onBody(10 + TAKEN_SECONDS))).toHaveLength(0);
    expect(ring(onBody(10.05, { reducedMotion: true }))).toHaveLength(0);
  });

  it("are spent, thrown along `facing` off a spark, only by a use or a swing; fade otherwise", () => {
    for (const id of STANCES) {
      const last = onBody(12, WALKING);
      const faded = ending(id, last, 0.5);
      expect(sparks(faded), id).toHaveLength(0);
      expect(faded.length, id).toBeGreaterThan(0);
      expect(ending(id, last, 1)).toHaveLength(0);
      for (const spent of [{ spentBy: "warrior.power-attack" }, { endedBySwing: true }]) {
        const thrown = ending(id, { ...last, ...spent }, 0.2);
        expect(sparks(thrown), id).toHaveLength(1);
        // Thrown east, the way it faces.
        expect(centreOf(spurs(thrown).filter((m) => m.colour !== SPARK)).x).toBeGreaterThan(
          centreOf(spurs(worn(id, last))).x,
        );
        expect(ending(id, { ...last, ...spent }, SPEND_SECONDS / FADE_SECONDS), id).toHaveLength(0);
      }
    }
  });

  it("under reduced motion, spend as one held spark and fade as a cut", () => {
    const last = onBody(12, { ...WALKING, reducedMotion: true });
    for (const t of [0, 0.5, 0.99]) {
      const spent = ending("warrior.enraging-charge", { ...last, endedBySwing: true }, t);
      expect(spent.length).toBeGreaterThan(0);
      expect(spent.every((mark) => mark.colour !== IRON)).toBe(true);
      expect(ending("warrior.enraging-charge", last, t)).toHaveLength(0);
    }
  });

  it("change with no amount: the same marks however long it has left", () => {
    for (const id of STANCES) {
      expect(worn(id, onBody(12, { ...WALKING, endsAt: 30 }))).toEqual(
        worn(id, onBody(12, WALKING)),
      );
    }
  });
});

describe("Bull's Charge's knockdown (#5485)", () => {
  const impact = signatureOf("warrior.bulls-charge")?.impact;
  const land = (knocked: boolean, marked = false) =>
    strike(0.3, {
      radius: R,
      caster: { x: 276, y: 286 },
      casterFeet: { x: 262, y: 300 },
      hits: [hit({ facing: { x: -1, y: 0 }, knocked, marked, damage: marked ? 0 : 20 })],
    });
  const painted = (knocked: boolean, marked = false): Mark[] =>
    marks((painter) => {
      impact?.paintGround(painter, land(knocked, marked));
      impact?.paintAir(painter, land(knocked, marked));
    });

  it("plays board A's fall at the foe on a hit with `knocked`, after its first beat", () => {
    expect(painted(true).length).toBeGreaterThan(0);
    expect(FALL_AT).toBeLessThan(0.3);
  });

  it("draws nothing for a hit that knocked nothing, or for its self-cast", () => {
    expect(painted(false)).toHaveLength(0);
    expect(painted(false, true)).toHaveLength(0);
  });
});

const TEETH_AND_PLATE = [
  "warrior.frenzy",
  "warrior.flail",
  "warrior.tiger-stance",
  "warrior.berserker-stance",
  "warrior.dwarven-battle-stance",
  "warrior.burst-of-aggression",
  "warrior.primal-rage",
  "warrior.defy-pain",
  "warrior.warriors-endurance",
] as const;
const ELITES_B2 = [
  "warrior.dwarven-battle-stance",
  "warrior.primal-rage",
  "warrior.defy-pain",
  "warrior.warriors-endurance",
];
const IMPACTS = ["warrior.dwarven-battle-stance", "warrior.warriors-endurance"];
const WEST = { x: -1, y: 0 };
const SOUTH = { x: 0, y: 1 };

/** What `id` paints on the floor, under the body: the drag. */
function under(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => art.paintUnder(painter, frame));
}

/** What `id` paints over the body: its band marks. */
function over(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => art.paintOver(painter, frame));
}

/** The spend's six-point spark, not the claws' four-point stars. */
const spendSparks = (painted: readonly Mark[]): Mark[] =>
  sparks(painted).filter((mark) => mark.points.length === 12);

describe("the teeth and the plate (#5490)", () => {
  it("are each onBody for its own status with an end, only Dwarven and Endurance have an impact, none a cast", () => {
    for (const id of TEETH_AND_PLATE) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.impact !== undefined, id).toBe(IMPACTS.includes(id));
      expect(statusOf(id)).toBe(id.slice("warrior.".length));
    }
  });

  it("stand the teeth off the band's front, turned with `facing`, away from the charge's side", () => {
    for (const id of [
      "warrior.tiger-stance",
      "warrior.berserker-stance",
      "warrior.burst-of-aggression",
    ]) {
      // Facing south, where nothing crosses a line (#5714), 0.3 rad off toward +x, away from the charge.
      const south = centreOf(over(id, onBody(12, { facing: SOUTH })));
      expect(south.y, id).toBeGreaterThan(R);
      expect(south.x, id).toBeGreaterThan(0);
      const west = centreOf(over(id, onBody(12, { facing: WEST })));
      expect(west.x, id).toBeLessThan(-R);
      // Walking changes nothing: the teeth hold to the facing.
      expect(over(id, onBody(12, { ...WALKING, facing: SOUTH }))).toEqual(
        over(id, onBody(12, { facing: SOUTH })),
      );
    }
  });

  it("give each stance its own tooth: the stub shortest, the hammer head next, the points longest", () => {
    const of = (id: string) => reach(over(id, onBody(12, { facing: SOUTH })));
    expect(of("warrior.burst-of-aggression")).toBeLessThan(of("warrior.dwarven-battle-stance"));
    expect(of("warrior.dwarven-battle-stance")).toBeLessThan(of("warrior.frenzy"));
    expect(of("warrior.frenzy")).toBeLessThanOrEqual(R + 6.6 + 0.5);
    expect(over("warrior.tiger-stance", onBody(12)).filter((m) => m.colour === SPARK)).toHaveLength(
      3,
    );
  });

  it("cut the nicks at the flanks for Frenzy and Primal Rage only", () => {
    for (const id of TEETH_AND_PLATE) {
      const nicks = over(id, onBody(12)).filter((mark) => mark.colour === WOUND);
      expect(nicks.length > 0, id).toBe(id === "warrior.frenzy" || id === "warrior.primal-rage");
      for (const nick of nicks) {
        // Facing east, the flanks are north and south.
        expect(Math.abs(centreOf([nick]).y), id).toBeGreaterThan(R - 1);
      }
    }
  });

  it("drag Flail's links on the floor along `moving`, bunched behind `facing` standing", () => {
    const walking = under("warrior.flail", onBody(12, WALKING));
    expect(walking.length).toBeGreaterThan(0);
    expect(centreOf(walking).y).toBeGreaterThan(R);
    const standing = under("warrior.flail", onBody(12));
    expect(centreOf(standing).x).toBeLessThan(-R);
    expect(reach(standing)).toBeLessThan(reach(walking));
    for (const id of TEETH_AND_PLATE.filter((id) => id !== "warrior.flail")) {
      expect(under(id, onBody(12, WALKING)), id).toHaveLength(0);
    }
  });

  it("stride Primal Rage along `moving` and turn its teeth with `facing`", () => {
    const walking = over("warrior.primal-rage", onBody(12, WALKING));
    const facingWest = over("warrior.primal-rage", onBody(12, { ...WALKING, facing: WEST }));
    const spursOf = (painted: readonly Mark[]) =>
      painted.filter((mark) => mark.name === "fillPoints" && centreOf([mark]).y > R);
    expect(points(spursOf(facingWest))).toEqual(points(spursOf(walking)));
    expect(centreOf(walking).x).toBeGreaterThan(centreOf(facingWest).x);
  });

  it("lay Defy Pain's four plates on the band's diagonals, whatever the facing", () => {
    const plate = over("warrior.defy-pain", onBody(12));
    expect(plate.filter((mark) => mark.name === "fillPoints")).toHaveLength(4);
    expect(over("warrior.defy-pain", onBody(12, { facing: WEST }))).toEqual(plate);
  });

  it("set Warrior's Endurance's blue bead on the charge's side of the facing", () => {
    const bead = over("warrior.warriors-endurance", onBody(12)).filter(
      (mark) => mark.colour === ENERGY,
    );
    expect(bead).toHaveLength(1);
    const at = centreOf(bead);
    expect(at.x).toBeGreaterThan(0);
    expect(at.y).toBeGreaterThan(0);
  });

  it("draw the gold hairline on the elites only", () => {
    for (const id of TEETH_AND_PLATE) {
      const gold = worn(id, onBody(12, WALKING)).some((mark) => mark.colour === ELITE_GOLD);
      expect(gold, id).toBe(ELITES_B2.includes(id));
    }
  });

  it("stay under r+12, Flail's drag under r+13, and inside their bounds, worn and ending", () => {
    for (const id of TEETH_AND_PLATE) {
      const art = bodyArt(id);
      const box = art.bounds(FEET.x, FEET.y, 28, R);
      const far = id === "warrior.flail" ? DRAG_REACH : STANCE_REACH;
      for (const frame of [onBody(12), onBody(12, WALKING), onBody(10.05, WALKING)]) {
        const painted = worn(id, frame);
        expect(reach(painted), id).toBeLessThanOrEqual(R + far);
        const spent = ending(id, { ...frame, endedBySwing: true }, 0.7);
        for (const p of points([...painted, ...spent])) {
          expect(p.x >= box.left && p.x <= box.right, id).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, id).toBe(true);
        }
      }
    }
  });

  it("are spent, thrown along `facing` off a spark, only by a use or a swing; fade otherwise", () => {
    for (const id of TEETH_AND_PLATE) {
      const last = onBody(12, WALKING);
      expect(spendSparks(ending(id, last, 0.5)), id).toHaveLength(0);
      expect(ending(id, last, 0.5).length, id).toBeGreaterThan(0);
      for (const spent of [{ spentBy: "warrior.power-attack" }, { endedBySwing: true }]) {
        const thrown = ending(id, { ...last, ...spent }, 0.2);
        expect(spendSparks(thrown), id).toHaveLength(1);
        expect(centreOf(thrown).x, id).toBeGreaterThan(centreOf(worn(id, last)).x);
      }
    }
  });

  it("under reduced motion, hold the marks still: no change with the clock", () => {
    for (const id of TEETH_AND_PLATE) {
      const still = (clock: number) => worn(id, onBody(clock, { ...WALKING, reducedMotion: true }));
      expect(still(10.05), id).toEqual(still(13.7));
    }
  });

  it("change with no amount: the same marks however long it has left", () => {
    for (const id of TEETH_AND_PLATE) {
      expect(worn(id, onBody(12, { ...WALKING, endsAt: 30 }))).toEqual(
        worn(id, onBody(12, WALKING)),
      );
    }
  });
});

describe("Dwarven Battle Stance's interrupt (#5490)", () => {
  const impact = signatureOf("warrior.dwarven-battle-stance")?.impact;
  const painted = (interrupted: boolean, marked = false): Mark[] => {
    const land = strike(0.1, {
      radius: R,
      caster: { x: 276, y: 286 },
      casterFeet: { x: 262, y: 300 },
      hits: [hit({ facing: { x: -1, y: 0 }, interrupted, marked, damage: 0 })],
    });
    return marks((painter) => {
      impact?.paintGround(painter, land);
      impact?.paintAir(painter, land);
    });
  };

  it("plays board A's parry at the foe on a hit with `interrupted`", () => {
    expect(painted(true).some((mark) => mark.colour === SPARK)).toBe(true);
  });

  it("draws nothing for a hit that cut nothing short, or for its self-cast", () => {
    expect(painted(false)).toHaveLength(0);
    expect(painted(false, true)).toHaveLength(0);
  });
});

describe("Warrior's Endurance's Energy (#5490)", () => {
  const impact = signatureOf("warrior.warriors-endurance")?.impact;
  const painted = (energy: boolean): Mark[] => {
    const land = strike(0.15, { radius: R, energy, hits: [] });
    return marks((painter) => {
      impact?.paintGround(painter, land);
      impact?.paintAir(painter, land);
    });
  };

  it("plays at the caster for an Energy-only message, round the hand", () => {
    expect(impact?.energyOnly).toBe(true);
    const box = impact?.casterBounds?.({ x: 200, y: 260 });
    expect(box?.left).toBeLessThan(200 - 5);
    expect(box?.right).toBeGreaterThan(200 + 5);
  });

  it("plays board A's glint at the Warrior's hand only with `energy`", () => {
    expect(painted(true).some((mark) => mark.colour === ENERGY)).toBe(true);
    expect(painted(false)).toHaveLength(0);
  });

  it("is gone past the still flash under reduced motion", () => {
    const land = strike(1, { radius: R, energy: true, hits: [], reducedMotion: true });
    expect(marks((painter) => impact?.paintAir(painter, land))).toHaveLength(0);
  });

  it("draws nothing with the Warrior gone", () => {
    const land = strike(0.15, { radius: R, energy: true, hits: [], caster: undefined });
    expect(marks((painter) => impact?.paintAir(painter, land))).toHaveLength(0);
  });
});

describe("the spend's spark (#5704)", () => {
  /** A figure's height over its feet, a standing body's `tall`. */
  const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
  const spent = (id: string, frame: OnBodyFrame, t: number): Mark[] =>
    spendSparks(ending(id, { ...frame, spentBy: "warrior.power-attack" }, t));

  it("reaches nothing over r+8 of the bearer or a body at melee range in any of the eight directions, on any frame", () => {
    for (const id of [...STANCES, ...TEETH_AND_PLATE]) {
      for (const facing of EIGHT) {
        for (const tall of [14, FIGURE]) {
          const bodies = [
            { at: FEET, tall },
            ...EIGHT.map((way) => ({
              at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
              tall: FIGURE,
            })),
          ];
          for (const reducedMotion of [false, true]) {
            for (const age of [0, 0.05, 0.1, 0.2, 0.24]) {
              const frame = onBody(12, { facing, tall, reducedMotion });
              const painted = spent(id, frame, age / FADE_SECONDS);
              const where = `${id} facing ${JSON.stringify(facing)}, tall ${String(tall)}, reduced ${String(reducedMotion)}, at ${String(age)}`;
              expect(painted, where).toHaveLength(1);
              const over = painted
                .flatMap((mark) => mark.points)
                .filter((p) => bodies.some((body) => overBand(p, body)));
              expect(over, where).toEqual([]);
            }
          }
        }
      }
    }
  });

  it("stays at the band's front facing south, and steps down the band, never up, facing north", () => {
    const centre = (facing: Point): Point => {
      const [spark] = spent("warrior.frenzy", onBody(12, { facing, tall: FIGURE }), 0);
      const all = spark?.points ?? [];
      return {
        x: all.reduce((sum, p) => sum + p.x, 0) / all.length - FEET.x,
        y: all.reduce((sum, p) => sum + p.y, 0) / all.length - FEET.y,
      };
    };
    const south = centre({ x: 0, y: 1 });
    expect(south.x).toBeCloseTo(0);
    expect(south.y).toBeCloseTo(R + STANCE_BAND_OFFSET + 1.75);
    const north = centre({ x: 0, y: -1 });
    // Clockwise from straight up, to the east, still above the feet.
    expect(north.x).toBeGreaterThan(0);
    expect(north.y).toBeLessThan(0);
  });
});

describe("the teeth and the stride under the lines (#5714)", () => {
  /** A figure's height over its feet, a standing body's `tall`. */
  const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
  const TEETH: readonly Tooth[] = ["tooth", "claw", "heavy", "block", "short"];
  /** K's tick on a tip (#5616): 1.6 u across. */
  const tick = (tip: Point): Point[] =>
    [-0.8, 0.8].flatMap((dx) => [-0.8, 0.8].map((dy) => ({ x: tip.x + dx, y: tip.y + dy })));
  const bodies = (tall: number) => [
    { at: FEET, tall },
    ...EIGHT.map((way) => ({
      at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
      tall: FIGURE,
    })),
  ];
  const teeth = (frame: OnBodyFrame, tooth: Tooth): Mark[] =>
    marks((painter) => {
      paintTeeth(painter, frame, frame.at, tooth, true, 1);
    });
  const stride = (frame: OnBodyFrame): Mark[] =>
    marks((painter) => {
      paintStride(painter, frame, frame.at, true, 1);
    });

  it("reach nothing over r+8 of the bearer or a standing body at melee range all round, the ticks on their tips neither", () => {
    for (const facing of EIGHT) {
      for (const moving of [undefined, facing, { x: -facing.y, y: facing.x }]) {
        for (const tall of [14, FIGURE]) {
          const frame = onBody(12, { facing, moving, tall });
          const where = `facing ${JSON.stringify(facing)}, moving ${JSON.stringify(moving)}, tall ${String(tall)}`;
          const over = (all: readonly Point[]) =>
            all.filter((p) => bodies(tall).some((body) => overBand(p, body)));
          const striding = stride(frame);
          expect(spurs(striding).length, where).toBeGreaterThan(0);
          expect(
            over([...points(striding), ...strideTip(frame, FEET).flatMap(tick)]),
            where,
          ).toEqual([]);
          for (const tooth of TEETH) {
            const tips = teethTips(frame, FEET, tooth);
            expect(tips, `${tooth} ${where}`).toHaveLength(3);
            expect(
              over([...points(teeth(frame, tooth)), ...tips.flatMap(tick)]),
              `${tooth} ${where}`,
            ).toEqual([]);
          }
        }
      }
    }
  });

  it("keep their place on the facings that already clear: the teeth full length facing south or west, the stride behind", () => {
    for (const facing of [SOUTH, WEST]) {
      const frame = onBody(12, { facing, tall: FIGURE });
      const place = teethPlace(frame, FEET, "tooth");
      expect(place?.long).toBe(6);
      expect(place?.facing.x).toBeCloseTo(facing.x);
      expect(place?.facing.y).toBeCloseTo(facing.y);
      expect(reach(teeth(frame, "tooth"))).toBeCloseTo(R + 6.6);
    }
    // Facing east, standing, the spur sits straight behind; walking north, straight south.
    const standing = stridePlace(onBody(12), FEET);
    expect(standing?.back.x).toBeCloseTo(-1);
    expect(standing?.back.y).toBeCloseTo(0);
    const walking = stridePlace(onBody(12, WALKING), FEET);
    expect(walking?.back.x).toBeCloseTo(0);
    expect(walking?.back.y).toBeCloseTo(1);
  });

  it("shorten the teeth before they move, and slide them down the band, never up, when that is not enough", () => {
    // Facing east the top tooth crosses a southern neighbour's line: shortened, still on the facing.
    const east = teethPlace(onBody(12), FEET, "tooth");
    expect(east?.facing.x).toBeCloseTo(1);
    expect(east?.facing.y).toBeCloseTo(0);
    expect(east?.long).toBeLessThan(6);
    // Facing north even the band's edge crosses: slid round to the west, down the screen.
    const north = teethPlace(onBody(12, { facing: { x: 0, y: -1 } }), FEET, "tooth");
    expect(north?.facing.x).toBeLessThan(0);
    expect(north?.facing.y).toBeGreaterThan(-1);
    // Facing south, the stride slides off the top of the band.
    const behind = stridePlace(onBody(12, { facing: SOUTH }), FEET);
    expect(behind?.back.y).toBeGreaterThan(-1);
  });

  it("light the teeth and the stride in the `edge` given, the iron outline kept, steel without one (#6037)", () => {
    const SAND = 0xe0a040;
    const frame = onBody(12, WALKING);
    const colours = (edge?: number) =>
      [
        marks((painter) => {
          paintTeeth(painter, frame, FEET, "tooth", false, 1, edge);
        }),
        marks((painter) => {
          paintStride(painter, frame, FEET, false, 1, edge);
        }),
      ].map((drawn) => new Set(drawn.map((mark) => mark.colour)));
    for (const drawn of colours()) {
      expect(drawn).toEqual(new Set([STEEL, IRON, STEEL_EDGE]));
    }
    for (const drawn of colours(SAND)) {
      expect(drawn).toEqual(new Set([STEEL, IRON, SAND]));
    }
  });

  it("lay two teeth half a step to either side of where three have their middle, under the lines all round (#6037)", () => {
    const frame = onBody(12, { facing: SOUTH });
    const two = teethTips(frame, FEET, "tooth", 2);
    const [left, middle, right] = teethTips(frame, FEET, "tooth");
    const turnOf = (p: Point | undefined) =>
      p === undefined ? NaN : Math.atan2(p.y - FEET.y, p.x - FEET.x);
    expect(two).toHaveLength(2);
    expect(turnOf(two[0])).toBeCloseTo((turnOf(left) + turnOf(middle)) / 2);
    expect(turnOf(two[1])).toBeCloseTo((turnOf(middle) + turnOf(right)) / 2);
    for (const facing of EIGHT) {
      const turned = onBody(12, { facing, tall: FIGURE });
      const drawn = marks((painter) => {
        paintTeeth(painter, turned, FEET, "tooth", false, 1, undefined, 2);
      });
      const tips = teethTips(turned, FEET, "tooth", 2);
      expect(spurs(drawn)).toHaveLength(2);
      for (const tip of tips) {
        const nearest = Math.min(...points(drawn).map((p) => Math.hypot(p.x - tip.x, p.y - tip.y)));
        expect(nearest).toBeCloseTo(0);
      }
      const over = [...points(drawn), ...tips.flatMap(tick)].filter((p) =>
        bodies(FIGURE).some((body) => overBand(p, body)),
      );
      expect(over).toEqual([]);
    }
  });

  it("hold still or step one way round at a time while the body turns, each place with its one length, and stay under the lines", () => {
    const STEP = Math.PI / 16;
    const angleOf = (p: Point) => Math.atan2(p.y, p.x);
    const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const fine = Array.from({ length: 720 }, (_, index) => ({
      x: Math.cos((index * Math.PI) / 360),
      y: Math.sin((index * Math.PI) / 360),
    }));
    for (const tall of [14, FIGURE]) {
      const over = (all: readonly Point[]) =>
        all.filter((p) => bodies(tall).some((body) => overBand(p, body)));
      for (const tooth of TEETH) {
        const lengths = new Map<number, number>();
        let jumps = 0;
        let last: number | undefined;
        for (const facing of fine) {
          const frame = onBody(12, { facing, tall });
          const place = teethPlace(frame, FEET, tooth);
          const where = `${tooth} facing ${String(angleOf(facing))}, tall ${String(tall)}`;
          expect(place, where).toBeDefined();
          if (place === undefined) {
            continue;
          }
          const at = Math.round(angleOf(place.facing) / STEP);
          expect(lengths.get(at) ?? place.long, where).toBe(place.long);
          lengths.set(at, place.long);
          if (last !== undefined && apart(last, angleOf(place.facing)) > STEP + 1e-6) {
            jumps += 1;
          }
          last = angleOf(place.facing);
          expect(
            over([...points(teeth(frame, tooth)), ...teethTips(frame, FEET, tooth).flatMap(tick)]),
            where,
          ).toEqual([]);
        }
        // Past straight up the slide turns the other way round: one flip there, no other.
        expect(jumps, `${tooth} tall ${String(tall)}`).toBeLessThanOrEqual(1);
      }
      for (const moving of [false, true]) {
        let jumps = 0;
        let last: number | undefined;
        for (const facing of fine) {
          const frame = onBody(12, { facing, moving: moving ? facing : undefined, tall });
          const place = stridePlace(frame, FEET);
          const where = `stride facing ${String(angleOf(facing))}, moving ${String(moving)}, tall ${String(tall)}`;
          expect(place, where).toBeDefined();
          if (place === undefined) {
            continue;
          }
          if (last !== undefined && apart(last, angleOf(place.back)) > STEP + 1e-6) {
            jumps += 1;
          }
          last = angleOf(place.back);
          expect(
            over([...points(stride(frame)), ...strideTip(frame, FEET).flatMap(tick)]),
            where,
          ).toEqual([]);
        }
        expect(jumps, `stride moving ${String(moving)} tall ${String(tall)}`).toBeLessThanOrEqual(
          1,
        );
      }
    }
  });
});
