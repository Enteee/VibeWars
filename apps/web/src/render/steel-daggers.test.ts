import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { STANCE_COLOUR } from "./body-rings.js";
import { ASSASSIN_TONES } from "./character/definitions/assassin.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { CRIT_FLASH, OPENER } from "./steel-axe.js";
import {
  handOf,
  inBands,
  landingOf,
  landingTurn,
  latchOf,
  MAIN_HAND,
  OFF_HAND,
  SHADOW,
  sideOf,
  spokeOf,
  WHOLE_SECONDS,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  ELITE_GOLD,
  ENERGY,
  lineY,
  STEEL,
} from "./steel-vocab.js";

const JAGGED = "assassin.jagged-strike";
const LEAPING = "assassin.leaping-mantis-sting";
const LOTUS = "assassin.golden-lotus-strike";
const BLACK = "assassin.black-mantis-thrust";
const FOX = "assassin.golden-fox-strike";
const STAB = "assassin.disrupting-stab";
const DESPERATE = "assassin.desperate-strike";
const SEVEN = [JAGGED, LEAPING, LOTUS, BLACK, FOX, STAB, DESPERATE] as const;

/** The foe's feet, every frame. */
const FOE_AT = { x: 300, y: 300 };
/** The frame's hand-height point over the Assassin's feet (`CASTER_HAND`). */
const HAND_UP = 0.75 * CASTER_TALL;

/** The Assassin at `distance` u from the foe, `degrees` round it (0 east, 90 south). */
function standing(degrees: number, distance = 34): Pick<ImpactFrame, "caster" | "casterFeet"> {
  const angle = (degrees * Math.PI) / 180;
  const feet = {
    x: FOE_AT.x + Math.cos(angle) * distance,
    y: FOE_AT.y + Math.sin(angle) * distance,
  };
  return { caster: { x: feet.x, y: feet.y - HAND_UP }, casterFeet: feet };
}

const WEST = standing(180);
const EAST = standing(0);
/** The foe due north of the Assassin: the Assassin south of it; and the Assassin due north. */
const FOE_NORTH = standing(90, 30);
const ASSASSIN_NORTH = standing(270, 30);
const GONE = { caster: undefined, casterFeet: undefined };

function art(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** Each frame its own strike, unless a test names the seed: the landing's turn is kept by strike. */
let seeds = 1000;

/** A lead at `age` on one foe at `FOE_AT`, struck, from the west unless `at` says otherwise. */
function lead(
  age: number,
  foe: Partial<ImpactHit> = {},
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, {
    ...WEST,
    at: FOE_AT,
    seed: (seeds += 1),
    hits: [hit({ at: FOE_AT, targeted: true, ...foe })],
    ...at,
  });
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art(id).paintGround(painter, frame);
    art(id).paintAir(painter, frame);
  });
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art(id).paintAir(painter, frame);
  });
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour && mark.alpha > 0);
}

/** The charcoal fills: one shadow and one notch per thrust. */
function charcoal(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, SHADOW).filter((mark) => mark.name === "fillPoints");
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** Every body on `frame` whose bars the art stays under: the Assassin and every hit. */
function bodiesOf(frame: ImpactFrame): BarBody[] {
  return [
    ...frame.hits.map((h) => ({ at: h.at, tall: h.tall })),
    ...(frame.casterFeet === undefined ? [] : [{ at: frame.casterFeet, tall: CASTER_TALL }]),
  ];
}

const AGES = [0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.59, 0.7];
/** Every field a lead's payoff reads, set. */
const RIDERS: Partial<ImpactHit> = {
  critical: true,
  interrupted: true,
  applied: ["bleeding", "crippled"],
};
/** A second struck body at melee range round the foe, in each of the eight directions. */
const BESIDE = Array.from({ length: 8 }, (_, index) => {
  const angle = (index * Math.PI) / 4;
  return { x: FOE_AT.x + Math.cos(angle) * 30, y: FOE_AT.y + Math.sin(angle) * 30 };
});
/**
 * Every age by every side: the Assassin round the foe, a second body round it,
 * the Assassin gone, the foe wearing `riders`.
 */
function frames(riders = RIDERS): ImpactFrame[] {
  const out: ImpactFrame[] = [];
  for (const age of AGES) {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      for (const distance of [30, 35, 40]) {
        out.push(lead(age, riders, { ...standing(degrees, distance), energy: true }));
      }
    }
    for (const beside of BESIDE) {
      for (const at of [WEST, EAST, FOE_NORTH, ASSASSIN_NORTH, standing(90), standing(45)]) {
        out.push(
          lead(
            age,
            {},
            {
              ...at,
              energy: true,
              hits: [hit({ at: FOE_AT, ...riders }), hit({ at: beside, critical: true })],
            },
          ),
        );
      }
    }
    out.push(lead(age, riders, { ...GONE, energy: true }));
    out.push(lead(age, { ...riders, facing: { x: 0, y: -1 } }, GONE));
  }
  return out;
}

/** No painted point over the bar line of any body on `frame`, within its column. */
function expectUnderBars(id: string, frame: ImpactFrame): void {
  const bodies = bodiesOf(frame);
  for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
    for (const body of bodies) {
      if (Math.abs(point.x - body.at.x) <= ACTOR_RADIUS + 8) {
        expect(
          point.y,
          `${id} at ${JSON.stringify(point)} over ${JSON.stringify(body.at)}, age ${String(frame.age)}`,
        ).toBeGreaterThanOrEqual(lineY(body));
      }
    }
  }
}

/** Every painted point inside the culling box of the strike, of a body it struck, or of the Assassin. */
function expectInBounds(id: string, frame: ImpactFrame): void {
  const impact = art(id);
  const boxes = [
    impact.bounds(frame.at.x, frame.at.y, frame.radius),
    ...frame.hits.map((h) => impact.bounds(h.at.x, h.at.y, frame.radius)),
    frame.caster === undefined ? undefined : impact.casterBounds?.(frame.caster),
  ].filter((box): box is Box => box !== undefined);
  for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
    expect(
      boxes.some((box) => inside(box, point)),
      `${id} at ${JSON.stringify(point)}`,
    ).toBe(true);
  }
}

describe("the seven leads' hooks (#5691)", () => {
  it.each(SEVEN)("%s: an impact with casterBounds and nothing else, a lead", (id) => {
    const signature = signatureOf(id);
    expect(Object.keys(signature ?? {})).toEqual(["impact"]);
    const impact = art(id);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(false);
    expect(impact.emptyTarget).toBeUndefined();
    expect(getSkill(id)?.attack?.chain?.role).toBe("lead");
    expect(sideOf(id)).toBe(MAIN_HAND);
  });

  it.each(SEVEN)("%s: capped, nothing in the air past AIR_CAP, nor past the still flash", (id) => {
    expect(air(id, lead(AIR_CAP - 0.01))).not.toEqual([]);
    expect(air(id, lead(AIR_CAP))).toEqual([]);
    expect(air(id, lead(STILL_FLASH - 0.01, {}, { reducedMotion: true }))).not.toEqual([]);
    expect(air(id, lead(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });

  it("draws the charcoal from the Assassin's own cloth, no new hex", () => {
    expect(SHADOW).toBe(Number.parseInt(ASSASSIN_TONES.cloth.slice(1), 16));
  });
});

describe("the thrust, the shadow and the opening (#5691)", () => {
  it.each(SEVEN)("%s: one thrust, one shadow and one notch per struck hit", (id) => {
    for (const at of [WEST, EAST]) {
      const one = painted(id, lead(0.1, {}, at));
      expect(charcoal(one)).toHaveLength(2);
      expect(coloured(one, STEEL)).toHaveLength(1);
      const second = hit({ at: { x: 400, y: 300 } });
      const two = painted(id, lead(0.1, {}, { ...at, hits: [hit({ at: FOE_AT }), second] }));
      expect(charcoal(two)).toHaveLength(4);
      expect(coloured(two, STEEL)).toHaveLength(2);
    }
  });

  it.each(SEVEN)("%s: nothing for no struck hit, nor for a blocked lead", (id) => {
    expect(painted(id, lead(0.1, { damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(0.1, {}, { hits: [] }))).toEqual([]);
  });

  it("comes from the main hand: the blade lies on the line from it to the landing", () => {
    for (const at of [WEST, EAST]) {
      const frame = lead(0.1, {}, at);
      const [blade] = coloured(air(JAGGED, frame), STEEL);
      const [hilt, tip] = blade?.points ?? [];
      if (frame.caster === undefined || frame.casterFeet === undefined || !hilt || !tip) {
        throw new Error("no blade");
      }
      const hand = handOf(frame.caster, along(frame.casterFeet, FOE_AT), MAIN_HAND);
      const blade0 = along(hilt, tip);
      const fromHand = along(hand, tip);
      expect(blade0.x).toBeCloseTo(fromHand.x, 6);
      expect(blade0.y).toBeCloseTo(fromHand.y, 6);
      const other = handOf(frame.caster, along(frame.casterFeet, FOE_AT), -MAIN_HAND);
      expect(Math.abs(along(other, tip).y - blade0.y)).toBeGreaterThan(0.05);
    }
  });

  it("with the Assassin gone, the opening alone: no thrust, blur or shadow", () => {
    const drawn = painted(JAGGED, lead(0.1, {}, GONE));
    expect(charcoal(drawn)).toHaveLength(1);
    expect(coloured(drawn, STEEL)).toEqual([]);
    expect(painted(LOTUS, lead(0.1, {}, { ...GONE, energy: true }))).toEqual(drawn);
  });
});

describe("the payoffs (#5691)", () => {
  it("the glint only on Golden Lotus Strike with energy, and never with the Assassin gone", () => {
    for (const id of SEVEN) {
      const glints = coloured(painted(id, lead(0.1, {}, { energy: true })), ENERGY);
      expect(glints.length > 0, id).toBe(id === LOTUS);
    }
    expect(coloured(painted(LOTUS, lead(0.1)), ENERGY)).toEqual([]);
    expect(coloured(painted(LOTUS, lead(0.1, {}, { ...GONE, energy: true })), ENERGY)).toEqual([]);
  });

  it("the parry only on Disrupting Stab, and only when it interrupted", () => {
    for (const id of SEVEN) {
      const plain = painted(id, lead(0.1));
      const cut = painted(id, lead(0.1, { interrupted: true }));
      expect(cut.length > plain.length, id).toBe(id === STAB);
    }
  });

  it.each(SEVEN)("%s: the crit flash only on a critted hit, once per critted hit", (id) => {
    expect(coloured(painted(id, lead(0.1)), CRIT_FLASH)).toEqual([]);
    expect(coloured(painted(id, lead(0.1, { critical: true })), CRIT_FLASH)).toHaveLength(1);
    const both = [
      hit({ at: FOE_AT, critical: true }),
      hit({ at: { x: 400, y: 300 }, critical: true }),
    ];
    expect(coloured(painted(id, lead(0.1, {}, { hits: both })), CRIT_FLASH)).toHaveLength(2);
  });

  it.each(SEVEN)("%s: nothing changes with a condition applied or any amount", (id) => {
    const plain = painted(id, lead(0.1));
    expect(painted(id, lead(0.1, { applied: ["bleeding"] }))).toEqual(plain);
    expect(painted(id, lead(0.1, { applied: ["crippled"] }))).toEqual(plain);
    expect(painted(id, lead(0.1, { damage: 3, healthLost: 40 }))).toEqual(plain);
  });
});

describe("the landing (#5691)", () => {
  it("turns the shorter way, and clears every band", () => {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const frame = lead(0.01, {}, standing(degrees));
      const turnBy = landingTurn(frame, frame.hits[0] ?? hit());
      const land = landingOf(frame, frame.hits[0] ?? hit());
      expect(turnBy === undefined, `${String(degrees)}°`).toBe(land === undefined);
      if (land !== undefined && turnBy !== undefined) {
        expect(inBands(land.at, bandsOf(frame), 1.5), `${String(degrees)}°`).toBe(false);
        // No smaller turn either way would have cleared.
        const sign = Math.sign(turnBy);
        expect(Math.abs(turnBy)).toBeLessThanOrEqual(2.2 + 1e-9);
        if (sign !== 0) {
          expect(Math.abs(turnBy) * 10).toBeCloseTo(Math.round(Math.abs(turnBy) * 10), 6);
        }
      }
    }
  });

  it("from due north of the foe, no turn", () => {
    const frame = lead(0.01, {}, ASSASSIN_NORTH);
    expect(landingTurn(frame, frame.hits[0] ?? hit())).toBe(0);
  });

  it("with the foe due north of the Assassin, nothing of ours, not the shadow either", () => {
    for (const id of SEVEN) {
      expect(painted(id, lead(0.1, { critical: true }, FOE_NORTH)), id).toEqual([]);
    }
  });

  it("keeps the turn chosen on the strike's first frame for its life", () => {
    const first = lead(0.01, {}, { ...standing(120, 34), seed: 77 });
    const turned = landingTurn(first, first.hits[0] ?? hit());
    expect(turned).not.toBe(0);
    const landFirst = landingOf(first, first.hits[0] ?? hit());
    // The Assassin steps due north: a fresh choice would not turn, the kept one does.
    const later = lead(0.2, {}, { ...ASSASSIN_NORTH, seed: 77 });
    expect(landingTurn(later, later.hits[0] ?? hit())).toBe(0);
    const landLater = landingOf(later, later.hits[0] ?? hit());
    expect(landFirst).toBeDefined();
    expect(landLater?.angle).toBeCloseTo(-Math.PI / 2 + (turned ?? 0), 6);
  });
});

describe("the kept landing among moving bodies (#5691)", () => {
  it.each(SEVEN)("%s: nothing while a body moves under it, then the kept turn again", (id) => {
    const seed = 80 + SEVEN.indexOf(id);
    const first = lead(0.01, {}, { ...standing(120, 34), seed });
    const turned = landingTurn(first, first.hits[0] ?? hit());
    const land = landingOf(first, first.hits[0] ?? hit());
    expect(land).toBeDefined();
    // A bystander, struck for nothing, walks in under the kept landing.
    const under = (dy: number): ImpactFrame =>
      lead(
        0.2,
        {},
        {
          ...standing(120, 34),
          seed,
          hits: [
            hit({ at: FOE_AT, targeted: true }),
            hit({ at: { x: land?.at.x ?? 0, y: (land?.at.y ?? 0) + dy }, damage: 0 }),
          ],
        },
      );
    const dy = [10, 20, 30, 40, 50, 60].find((y) => {
      const frame = under(y);
      return inBands(land?.at ?? FOE_AT, bandsOf(frame), 1.5);
    });
    expect(dy).toBeDefined();
    const moved = under(dy ?? 0);
    expect(landingOf(moved, moved.hits[0] ?? hit())).toBeUndefined();
    const bodies = bodiesOf(moved);
    for (const point of painted(id, moved).flatMap((mark) => mark.points)) {
      for (const body of bodies) {
        if (Math.abs(point.x - body.at.x) <= ACTOR_RADIUS + 8) {
          expect(point.y, JSON.stringify(point)).toBeGreaterThanOrEqual(lineY(body));
        }
      }
    }
    // The bystander gone and the Assassin due north: the kept turn, not a fresh one.
    const later = lead(0.3, {}, { ...ASSASSIN_NORTH, seed });
    expect(landingOf(later, later.hits[0] ?? hit())?.angle).toBeCloseTo(
      -Math.PI / 2 + (turned ?? 0),
      6,
    );
  });
});

describe("the bars and the bounds (#5691)", () => {
  it.each(SEVEN)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of frames()) {
      expectUnderBars(id, frame);
    }
  });

  it.each(SEVEN)("%s: every painted point inside bounds or casterBounds", (id) => {
    for (const frame of frames()) {
      expectInBounds(id, frame);
    }
  });
});

describe("reduced motion (#5691)", () => {
  it.each(SEVEN)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] =>
      painted(id, lead(age, { critical: true }, { reducedMotion: true, energy: true, seed: 78 }));
    const first = still(0.01);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });

  it.each(SEVEN)("%s: the shadow, ground art, holds whole to AIR_CAP and is then gone", (id) => {
    const still = (age: number): Mark[] => painted(id, lead(age, {}, { reducedMotion: true }));
    expect(still(STILL_FLASH + 0.01)).not.toEqual([]);
    expect(still(AIR_CAP - 0.01)).toEqual(still(STILL_FLASH + 0.01));
    expect(still(AIR_CAP)).toEqual([]);
  });

  it("the blur fades over the whole, the blade does not", () => {
    const blade = (age: number): number[] =>
      coloured(air(JAGGED, lead(age)), STEEL).map((mark) => mark.alpha);
    expect(blade(0.01)).toEqual(blade(WHOLE_SECONDS - 0.01));
    const blur = (age: number): number =>
      Math.max(
        ...air(JAGGED, lead(age))
          .filter((mark) => mark.width === 0.9)
          .map((m) => m.alpha),
      );
    expect(blur(WHOLE_SECONDS - 0.01)).toBeLessThan(blur(0.01));
  });
});

const FANGS = "assassin.fox-fangs";
const WILD = "assassin.wild-strike";
const JUNGLE = "assassin.jungle-strike";
const GOLDEN_FANG = "assassin.golden-fang-strike";
const LOTUS_ANSWER = "assassin.lotus-strike";
const TEMPLE = "assassin.temple-strike";
const SIX = [FANGS, WILD, JUNGLE, GOLDEN_FANG, LOTUS_ANSWER, TEMPLE] as const;

/** The latches' steel, by its width; the blade's is wider. */
const LATCH_WIDE = 1.3;
function latches(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, STEEL).filter((mark) => mark.width === LATCH_WIDE);
}
function blades(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, STEEL).filter((mark) => mark.width !== LATCH_WIDE);
}

/** Jungle Strike on a Crippled foe, two damage events, splashing whoever stands at `beside`. */
function splashed(
  age: number,
  beside: readonly Point[],
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  return lead(
    age,
    {},
    {
      hits: [
        hit({ at: FOE_AT, targeted: true, damage: 2 }),
        ...beside.map((p) => hit({ at: p, targeted: false })),
      ],
      ...at,
    },
  );
}
const EASTWARD = { x: 340, y: 300 };
const NORTH_EAST = { x: 326, y: 274 };

describe("the six answers' hooks (#5851)", () => {
  it.each(SIX)(
    "%s: an impact with casterBounds and nothing else, an off-hand after a lead",
    (id) => {
      expect(Object.keys(signatureOf(id) ?? {})).toEqual(["impact"]);
      const impact = art(id);
      expect("casterBounds" in impact).toBe(true);
      expect("hitBounds" in impact).toBe(id === JUNGLE);
      expect(impact.emptyTarget).toBeUndefined();
      const skill = getSkill(id);
      expect(skill?.attack?.chain).toMatchObject({ role: "off-hand", follows: "lead" });
      expect(skill?.elite === true).toBe(id === TEMPLE);
      expect(sideOf(id)).toBe(OFF_HAND);
    },
  );

  it.each(SIX)("%s: capped, nothing in the air past AIR_CAP, nor past the still flash", (id) => {
    expect(air(id, lead(AIR_CAP - 0.01))).not.toEqual([]);
    expect(air(id, lead(AIR_CAP))).toEqual([]);
    expect(painted(id, lead(AIR_CAP + 0.01))).toEqual([]);
    expect(air(id, lead(STILL_FLASH - 0.01, {}, { reducedMotion: true }))).not.toEqual([]);
    expect(air(id, lead(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });
});

describe("the answer (#5851)", () => {
  it.each(SIX)("%s: one thrust, one shadow, one notch and one latch on the struck foe", (id) => {
    for (const at of [WEST, EAST]) {
      const drawn = painted(id, lead(0.1, {}, at));
      expect(charcoal(drawn)).toHaveLength(2);
      expect(blades(drawn)).toHaveLength(1);
      expect(latches(drawn)).toHaveLength(1);
    }
  });

  it.each(SIX)("%s: nothing for no struck hit, nor for a blocked off-hand", (id) => {
    expect(painted(id, lead(0.1, { damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(0.1, {}, { hits: [] }))).toEqual([]);
  });

  it("comes from the off hand: the blade lies on the line from it to the landing", () => {
    for (const at of [WEST, EAST]) {
      const frame = lead(0.1, {}, at);
      const [hilt, tip] = blades(air(FANGS, frame))[0]?.points ?? [];
      if (frame.caster === undefined || frame.casterFeet === undefined || !hilt || !tip) {
        throw new Error("no blade");
      }
      const blade = along(hilt, tip);
      const fromHand = along(handOf(frame.caster, along(frame.casterFeet, FOE_AT), OFF_HAND), tip);
      expect(blade.x).toBeCloseTo(fromHand.x, 6);
      expect(blade.y).toBeCloseTo(fromHand.y, 6);
    }
  });

  it("lands where a lead lands, and a lead has no latch", () => {
    const at = { ...WEST, seed: 79 };
    const opening = painted(FOX, lead(0.1, {}, at));
    const tipOf = (drawn: readonly Mark[]): Point | undefined => blades(drawn)[0]?.points[1];
    expect(tipOf(painted(FANGS, lead(0.1, {}, at)))).toEqual(tipOf(opening));
    expect(latches(opening)).toEqual([]);
  });

  it("the latch lies level across the mouth, 8.4 u where nothing cuts it", () => {
    const frame = lead(0.1);
    const land = landingOf(frame, frame.hits[0] ?? hit());
    const [a, b] = latches(air(FANGS, frame))[0]?.points ?? [];
    if (land === undefined || a === undefined || b === undefined) {
      throw new Error("no latch");
    }
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(8.4, 6);
    expect(Math.hypot(a.x - land.at.x, a.y - land.at.y)).toBeCloseTo(
      Math.hypot(b.x - land.at.x, b.y - land.at.y),
      6,
    );
    const way = along(a, b);
    expect(way.x * Math.cos(land.angle) + way.y * Math.sin(land.angle)).toBeCloseTo(0, 6);
  });

  it("a band over one end shortens the latch from that end; over all of it, the notch alone", () => {
    const land = { at: { x: 300, y: 300 }, angle: Math.PI / 2 };
    const whole = latchOf(land, []);
    expect(whole).toBeDefined();
    // A body whose band covers everything west of x, its column's east edge there.
    const covering = (x: number): BarBody => ({
      at: { x: x - ACTOR_RADIUS - 8, y: 360 },
      tall: 28,
    });
    const lengthOf = (ends: readonly [Point, Point] | undefined): number =>
      ends === undefined ? 0 : Math.hypot(ends[1].x - ends[0].x, ends[1].y - ends[0].y);
    const cut = [covering(298)];
    const short = latchOf(land, cut);
    expect(lengthOf(short)).toBeGreaterThanOrEqual(3);
    expect(lengthOf(short)).toBeLessThan(8.4);
    expect(short?.some((p) => inBands(p, cut, 1))).toBe(false);
    expect(latchOf(land, [covering(312)])).toBeUndefined();
  });

  it("with the Assassin gone, the notch and the latch alone", () => {
    for (const id of SIX) {
      const drawn = painted(id, lead(0.1, {}, { ...GONE, energy: true }));
      expect(charcoal(drawn), id).toHaveLength(1);
      expect(blades(drawn), id).toEqual([]);
      expect(latches(drawn), id).toHaveLength(1);
      expect(coloured(drawn, ENERGY), id).toEqual([]);
    }
  });

  it("with the foe due north of the Assassin, nothing of ours", () => {
    for (const id of SIX) {
      expect(painted(id, lead(0.1, { critical: true, damage: 2 }, FOE_NORTH)), id).toEqual([]);
    }
  });
});

describe("the answers' payoffs (#5851)", () => {
  it("the breaker only on Wild Strike, and only when it took a stance", () => {
    for (const id of SIX) {
      const took = painted(id, lead(0.1, { removed: 1, removedIds: ["frenzy"] }));
      expect(coloured(took, STANCE_COLOUR).length > 0, id).toBe(id === WILD);
    }
    expect(painted(WILD, lead(0.1, { removed: 1, removedIds: ["burning"] }))).toEqual(
      painted(WILD, lead(0.1)),
    );
  });

  it("the opener only on Golden Fang Strike, and only with a Deep Wound", () => {
    for (const id of SIX) {
      const deep = painted(id, lead(0.1, { applied: ["deep-wound"] }));
      const openers = deep.filter((mark) => mark.width === OPENER.stain);
      expect(openers.length > 0, id).toBe(id === GOLDEN_FANG);
    }
    expect(painted(GOLDEN_FANG, lead(0.1, { applied: ["bleeding"] }))).toEqual(
      painted(GOLDEN_FANG, lead(0.1)),
    );
  });

  it("the glint only on Lotus Strike, and only with energy", () => {
    for (const id of SIX) {
      const glints = coloured(painted(id, lead(0.1, {}, { energy: true })), ENERGY);
      expect(glints.length > 0, id).toBe(id === LOTUS_ANSWER);
    }
    expect(coloured(painted(LOTUS_ANSWER, lead(0.1)), ENERGY)).toEqual([]);
  });

  it("the parry only on Temple Strike, and only when it interrupted", () => {
    for (const id of SIX) {
      const plain = painted(id, lead(0.1));
      const cut = painted(id, lead(0.1, { interrupted: true }));
      expect(cut.length > plain.length, id).toBe(id === TEMPLE);
    }
  });

  it("the gold hairline only on Temple Strike, on the blade and the latch; the latch's alone with the Assassin gone", () => {
    for (const id of SIX) {
      expect(coloured(painted(id, lead(0.1)), ELITE_GOLD), id).toHaveLength(id === TEMPLE ? 2 : 0);
    }
    expect(coloured(painted(TEMPLE, lead(0.1, {}, GONE)), ELITE_GOLD)).toHaveLength(1);
  });

  it.each(SIX)("%s: the crit flash only on a critted hit", (id) => {
    expect(coloured(painted(id, lead(0.1)), CRIT_FLASH)).toEqual([]);
    expect(coloured(painted(id, lead(0.1, { critical: true })), CRIT_FLASH)).toHaveLength(1);
  });

  it.each(SIX)("%s: nothing changes with Dazed or Blind applied, or any amount", (id) => {
    const plain = painted(id, lead(0.1));
    expect(painted(id, lead(0.1, { applied: ["dazed", "blind"] }))).toEqual(plain);
    expect(painted(id, lead(0.1, { damage: 3, healthLost: 40 }))).toEqual(plain);
  });
});

describe("Jungle Strike's spokes (#5851)", () => {
  const spokes = (id: string, frame: ImpactFrame): number =>
    charcoal(painted(id, frame)).length - 2;

  it("one to each splashed neighbour, only on Jungle Strike and only when the foe took both blows", () => {
    expect(spokes(JUNGLE, splashed(0.1, [EASTWARD, NORTH_EAST]))).toBe(2);
    expect(spokes(JUNGLE, splashed(0.1, [EASTWARD]))).toBe(1);
    expect(spokes(JUNGLE, splashed(0.1, []))).toBe(0);
    const once = [hit({ at: FOE_AT, targeted: true }), hit({ at: EASTWARD, targeted: false })];
    expect(spokes(JUNGLE, lead(0.1, {}, { hits: once }))).toBe(0);
  });

  it("the neighbour takes a spoke, not a thrust or a latch of its own", () => {
    const drawn = painted(JUNGLE, splashed(0.1, [EASTWARD, NORTH_EAST]));
    expect(blades(drawn)).toHaveLength(1);
    expect(latches(drawn)).toHaveLength(1);
  });

  it("is ground art: the air is the same with and without a neighbour", () => {
    const at = { ...WEST, seed: 81 };
    expect(air(JUNGLE, splashed(0.1, [EASTWARD], at))).toEqual(air(JUNGLE, splashed(0.1, [], at)));
  });

  it("runs from the foe to r+1 short of the neighbour's feet", () => {
    const neighbour = { x: 300, y: 345 };
    const spoke = spokeOf(FOE_AT, neighbour, []);
    const down = (spoke ?? []).map((p) => p.y - FOE_AT.y);
    expect(Math.min(...down)).toBeCloseTo(ACTOR_RADIUS - 2, 6);
    expect(Math.max(...down)).toBeCloseTo(45 - ACTOR_RADIUS - 1, 6);
    const across = (spoke ?? []).map((p) => Math.abs(p.x - FOE_AT.x));
    expect(Math.max(...across)).toBeCloseTo(3, 6);
    expect(Math.min(...across)).toBeCloseTo(1.5, 6);
  });

  it("is cut at a third body's band, and dropped between two bodies that overlap", () => {
    const neighbour = { x: 400, y: 300 };
    const reachOf = (spoke: readonly Point[] | undefined): number =>
      Math.max(...(spoke ?? []).map((p) => p.x));
    const third: BarBody = { at: { x: 360, y: 345 }, tall: 28 };
    const cut = spokeOf(FOE_AT, neighbour, [third]);
    expect(inBands({ x: 360, y: 300 }, [third], 1)).toBe(true);
    expect(cut).toBeDefined();
    expect(reachOf(cut)).toBeLessThan(reachOf(spokeOf(FOE_AT, neighbour, [])));
    expect(cut?.some((p) => inBands(p, [third], 1))).toBe(false);
    expect(spokeOf(FOE_AT, { x: 316, y: 300 }, [])).toBeUndefined();
  });

  it("has a box round every body it struck", () => {
    const box = art(JUNGLE).hitBounds?.(EASTWARD);
    expect(box !== undefined && inside(box, EASTWARD)).toBe(true);
  });
});

describe("the answers' bars, bounds and reduced motion (#5851)", () => {
  const FULL: Partial<ImpactHit> = {
    targeted: true,
    damage: 2,
    critical: true,
    interrupted: true,
    removed: 1,
    removedIds: ["frenzy"],
    applied: ["deep-wound", "dazed", "blind"],
  };

  it.each(SIX)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of frames(FULL)) {
      expectUnderBars(id, frame);
    }
  });

  it.each(SIX)("%s: every painted point inside its bounds", (id) => {
    for (const frame of frames(FULL)) {
      expectInBounds(id, frame);
    }
  });

  it.each(SIX)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] =>
      painted(id, lead(age, FULL, { reducedMotion: true, energy: true, seed: 82 }));
    const first = still(0.01);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });
});
