import { getSkill, RANGE_MELEE } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { ATTACK_STAR_COLOUR } from "./body-impacts.js";
import { ENCHANT_RING_OFFSET, STANCE_COLOUR } from "./body-rings.js";
import { ASSASSIN_TONES } from "./character/definitions/assassin.js";
import type { Box } from "./graphics-cull.js";
import type { GuardBeat } from "./guard-beats.js";
import { AIR_CAP, STILL_FLASH } from "./signature-kit.js";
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
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { LYING_LIFTS, STACK_HEIGHT, STACK_STEP } from "./sprite-stack.js";
import { CRIT_FLASH, OPENER } from "./steel-axe.js";
import { paintFlare, placeAt, PLACES } from "./steel-blocks.js";
import {
  COUNTER_REACH,
  eyedLatchOf,
  eyeEndOf,
  handOf,
  handsOf,
  inBands,
  landingOf,
  landingTurn,
  latchOf,
  MAIN_HAND,
  OFF_HAND,
  restShadows,
  runThroughOf,
  secondStarAt,
  SHADOW,
  smallStarAt,
  spokeOf,
  stoopLandingOf,
  WHOLE_SECONDS,
} from "./steel-daggers.js";
import { FALL_SECONDS } from "./steel-blows.js";
import { bandsOf } from "./steel-hammers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  COLUMN,
  ELITE_GOLD,
  ENERGY,
  IRON,
  lineY,
  overBand,
  SPARK,
  STEEL,
} from "./steel-vocab.js";
import { VENOM } from "./steel-venoms.js";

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
function frames(riders = RIDERS, ages: readonly number[] = AGES): ImpactFrame[] {
  const out: ImpactFrame[] = [];
  for (const age of ages) {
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
  // One `expect` a frame, not one a point: a frame paints hundreds.
  const over = painted(id, frame)
    .flatMap((mark) => mark.points)
    .filter((point) =>
      bodies.some(
        (body) => Math.abs(point.x - body.at.x) <= ACTOR_RADIUS + 8 && point.y < lineY(body),
      ),
    );
  expect(over, `${id} over ${JSON.stringify(bodies)}, age ${String(frame.age)}`).toEqual([]);
}

/** Every painted point inside the culling box of the strike, of a body it struck, or of the Assassin. */
function expectInBounds(id: string, frame: ImpactFrame): void {
  const impact = art(id);
  const boxes = [
    impact.bounds(frame.at.x, frame.at.y, frame.radius),
    ...frame.hits.map((h) => impact.bounds(h.at.x, h.at.y, frame.radius)),
    ...frame.hits.map((h) => impact.hitBounds?.(h.at)),
    frame.caster === undefined ? undefined : impact.casterBounds?.(frame.caster),
  ].filter((box): box is Box => box !== undefined);
  const outside = painted(id, frame)
    .flatMap((mark) => mark.points)
    .filter((point) => !boxes.some((box) => inside(box, point)));
  expect(outside, id).toEqual([]);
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
    expect(handsOf(id)).toEqual([MAIN_HAND]);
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

/** The latches' steel and the blades', by their widths; the parry's is another. */
const LATCH_WIDE = 1.3;
const BLADE_WIDE = 1.7;
function latches(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, STEEL).filter((mark) => mark.width === LATCH_WIDE);
}
function blades(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, STEEL).filter((mark) => mark.width === BLADE_WIDE);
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
      expect(handsOf(id)).toEqual([OFF_HAND]);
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

const BLOSSOM = "assassin.death-blossom";
const HORNS = "assassin.horns-of-the-ox";
const TRAMPLING = "assassin.trampling-ox";
const EXHAUSTING = "assassin.exhausting-assault";
const NINE = "assassin.nine-tail-strike";
const BLADES = "assassin.blades-of-steel";
const DUALS = [BLOSSOM, HORNS, TRAMPLING, EXHAUSTING, NINE, BLADES] as const;
/** The two the server may knock down with. */
const OXEN: readonly string[] = [HORNS, TRAMPLING];

/** Our gold stars, each by its centre: its corners' mean. */
function stars(drawn: readonly Mark[]): Point[] {
  return coloured(drawn, ATTACK_STAR_COLOUR).map((mark) => ({
    x: mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length,
    y: mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length,
  }));
}
function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art(id).paintGround(painter, frame);
  });
}
function landOn(frame: ImpactFrame): { at: Point; angle: number } {
  const land = landingOf(frame, frame.hits[0] ?? hit());
  if (land === undefined) {
    throw new Error("no landing");
  }
  return land;
}
/** Both blades landed on the foe; each of `beside` splashed `times` times. */
function blossomed(
  age: number,
  beside: readonly Point[],
  times = 1,
  at: Partial<ImpactFrame> = {},
): ImpactFrame {
  const foe = hit({ at: FOE_AT, targeted: true, damage: 2 });
  const others = beside.map((p) => hit({ at: p, targeted: false, damage: times }));
  return lead(age, {}, { hits: [foe, ...others], ...at });
}

describe("the six duals' hooks (#5852)", () => {
  it.each(DUALS)("%s: an impact with casterBounds and nothing else, a dual", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["impact"]);
    const impact = art(id);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(id === BLOSSOM);
    expect(impact.emptyTarget).toBeUndefined();
    const skill = getSkill(id);
    const follows = id === EXHAUSTING ? "lead" : "off-hand";
    expect(skill?.attack?.chain).toMatchObject({ role: "dual", follows });
    expect(skill?.elite).not.toBe(true);
    expect(handsOf(id)).toEqual([MAIN_HAND, OFF_HAND]);
  });

  it.each(DUALS)("%s: capped, nothing in the air past AIR_CAP, nor past the still flash", (id) => {
    expect(air(id, lead(AIR_CAP - 0.01))).not.toEqual([]);
    expect(air(id, lead(AIR_CAP))).toEqual([]);
    expect(painted(id, lead(AIR_CAP + 0.01))).toEqual([]);
    expect(air(id, lead(STILL_FLASH - 0.01, {}, { reducedMotion: true }))).not.toEqual([]);
    expect(air(id, lead(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });
});

describe("the dual (#5852)", () => {
  it.each(DUALS)("%s: a thrust from each hand to one landing, no notch and no latch", (id) => {
    for (const at of [WEST, EAST]) {
      const frame = lead(0.1, {}, at);
      const drawn = painted(id, frame);
      expect(charcoal(drawn)).toHaveLength(2);
      expect(charcoal(air(id, frame))).toEqual([]);
      expect(latches(drawn)).toEqual([]);
      const land = landOn(frame);
      const both = blades(drawn);
      expect(both).toHaveLength(2);
      for (const [index, side] of [MAIN_HAND, OFF_HAND].entries()) {
        const [hilt, tip] = both[index]?.points ?? [];
        if (!hilt || !tip || frame.caster === undefined || frame.casterFeet === undefined) {
          throw new Error("no blade");
        }
        expect(tip).toEqual(land.at);
        const hand = handOf(frame.caster, along(frame.casterFeet, FOE_AT), side);
        expect(along(hilt, tip).x).toBeCloseTo(along(hand, tip).x, 6);
        expect(along(hilt, tip).y).toBeCloseTo(along(hand, tip).y, 6);
      }
    }
  });

  it.each(DUALS)("%s: the second star only when both blades landed, both blades always", (id) => {
    const both = lead(0.1, { damage: 2 });
    const [second, ...more] = stars(painted(id, both));
    expect(more).toEqual([]);
    const land = landOn(both);
    expect(second?.x).toBeCloseTo(land.at.x + Math.cos(land.angle) * 9.2, 6);
    expect(second?.y).toBeCloseTo(land.at.y + Math.sin(land.angle) * 9.2, 6);
    for (const foe of [{}, { blocked: true }, { interrupted: true }]) {
      const once = painted(id, lead(0.1, foe));
      expect(stars(once)).toEqual([]);
      expect(blades(once)).toHaveLength(2);
    }
  });

  it("the second star is left out where a bar's band reaches it, and never drawn in one", () => {
    let left = 0;
    for (let degrees = 0; degrees < 360; degrees += 5) {
      const frame = lead(0.1, { damage: 2 }, standing(degrees));
      const land = landingOf(frame, frame.hits[0] ?? hit());
      if (land === undefined) {
        continue;
      }
      const drawn = stars(painted(NINE, frame)).length;
      const over = inBands(secondStarAt(land), bandsOf(frame), 2.6);
      expect(over && drawn > 0, `${String(degrees)}°`).toBe(false);
      left += drawn === 0 ? 1 : 0;
    }
    expect(left).toBeGreaterThan(0);
  });

  it.each(DUALS)("%s: nothing with no blade landed", (id) => {
    expect(painted(id, lead(0.1, { damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(0.1, {}, { hits: [] }))).toEqual([]);
  });

  it.each(DUALS)("%s: with the Assassin gone, the second star alone", (id) => {
    const drawn = painted(id, lead(0.1, { damage: 2 }, GONE));
    expect(drawn).toHaveLength(1);
    expect(stars(drawn)).toHaveLength(1);
  });

  it.each(DUALS)("%s: with the foe due north of the Assassin, nothing of ours", (id) => {
    const foe = { damage: 2, critical: true, knocked: true, interrupted: true };
    expect(painted(id, lead(0.1, foe, FOE_NORTH))).toEqual([]);
  });

  it.each(DUALS)("%s: a stray untargeted hit takes no thrust", (id) => {
    expect(blades(painted(id, blossomed(0.1, [EASTWARD])))).toHaveLength(2);
  });
});

describe("Death Blossom's spokes (#5852)", () => {
  it("one to each splashed neighbour, however many blades landed, only on Death Blossom", () => {
    for (const id of DUALS) {
      const spokes = (frame: ImpactFrame): number => charcoal(ground(id, frame)).length - 2;
      const own = id === BLOSSOM ? 1 : 0;
      expect(spokes(blossomed(0.1, [EASTWARD, NORTH_EAST])), id).toBe(2 * own);
      expect(spokes(blossomed(0.1, [])), id).toBe(0);
      const once = [hit({ at: FOE_AT, targeted: true }), hit({ at: EASTWARD, targeted: false })];
      expect(spokes(lead(0.1, {}, { hits: once })), id).toBe(own);
    }
  });

  it("a small star of ours only on a neighbour splashed twice, beside the renderer's", () => {
    const at = { ...WEST, seed: 83 };
    expect(stars(painted(BLOSSOM, blossomed(0.1, [EASTWARD], 1, at)))).toHaveLength(1);
    const twice = stars(painted(BLOSSOM, blossomed(0.1, [EASTWARD], 2, at)));
    expect(twice).toHaveLength(2);
    const small = smallStarAt(FOE_AT, EASTWARD);
    expect(twice.some((p) => Math.hypot(p.x - small.x, p.y - small.y) < 1e-6)).toBe(true);
    expect(small.x).toBeCloseTo(EASTWARD.x - ACTOR_RADIUS + 2, 6);
    expect(Math.abs(small.y - (EASTWARD.y - 2))).toBeCloseTo(4.2, 6);
    for (const id of DUALS.filter((each) => each !== BLOSSOM)) {
      expect(stars(painted(id, blossomed(0.1, [EASTWARD], 2, at))), id).toHaveLength(1);
    }
  });

  it("the spokes and the small stars stand with no landing, and with the Assassin gone", () => {
    const gone = painted(BLOSSOM, blossomed(0.1, [EASTWARD], 2, GONE));
    expect(charcoal(gone)).toHaveLength(1);
    expect(blades(gone)).toEqual([]);
    expect(stars(gone)).toHaveLength(2);
    const lone = blossomed(0.1, [EASTWARD], 1, FOE_NORTH);
    expect(landingOf(lone, lone.hits[0] ?? hit())).toBeUndefined();
    expect(charcoal(painted(BLOSSOM, lone))).toHaveLength(1);
  });

  it("has a box round every body it struck", () => {
    const box = art(BLOSSOM).hitBounds?.(EASTWARD);
    expect(box !== undefined && inside(box, EASTWARD)).toBe(true);
  });
});

describe("the duals' payoffs (#5852)", () => {
  it("the fall only on the two Oxen, and only on a knocked foe, to the end of its life", () => {
    for (const id of DUALS) {
      const at = { ...WEST, seed: 84 };
      const plain = ground(id, lead(0.2, {}, at));
      const down = ground(id, lead(0.2, { knocked: true }, at));
      expect(down.length > plain.length, id).toBe(OXEN.includes(id));
      const late = lead(FALL_SECONDS - 0.1, { knocked: true }, at);
      expect(painted(id, late).length > 0, id).toBe(OXEN.includes(id));
      expect(art(id).life(late), id).toBe(OXEN.includes(id) ? FALL_SECONDS : AIR_CAP);
      expect(art(id).life(lead(0.1)), id).toBe(AIR_CAP);
    }
  });

  it("the fall stays when a body walks in under the landing", () => {
    const at = { ...standing(120), seed: 85 };
    const first = lead(0.01, { knocked: true }, at);
    const land = landOn(first);
    const under = [10, 20, 30, 40, 50, 60]
      .map((dy) =>
        lead(
          0.7,
          {},
          {
            ...at,
            hits: [
              hit({ at: FOE_AT, targeted: true, knocked: true }),
              hit({ at: { x: land.at.x, y: land.at.y + dy }, damage: 0 }),
            ],
          },
        ),
      )
      .find((frame) => landingOf(frame, frame.hits[0] ?? hit()) === undefined);
    if (under === undefined) {
      throw new Error("nothing covers the landing");
    }
    expect(ground(HORNS, under)).not.toEqual([]);
  });

  it("the parry only on Exhausting Assault, and only when it interrupted", () => {
    for (const id of DUALS) {
      const plain = painted(id, lead(0.1));
      const cut = painted(id, lead(0.1, { interrupted: true }));
      expect(cut.length > plain.length, id).toBe(id === EXHAUSTING);
    }
  });

  it.each(DUALS)("%s: the crit flash only on a critted hit, once", (id) => {
    expect(coloured(painted(id, lead(0.1)), CRIT_FLASH)).toEqual([]);
    const crit = painted(id, lead(0.1, { critical: true, damage: 2 }));
    expect(coloured(crit, CRIT_FLASH)).toHaveLength(1);
  });

  it.each(DUALS)("%s: nothing changes with a condition applied or any amount", (id) => {
    const plain = painted(id, lead(0.1));
    expect(painted(id, lead(0.1, { applied: ["crippled"] }))).toEqual(plain);
    expect(painted(id, lead(0.1, { healthLost: 40 }))).toEqual(plain);
    const twice = painted(id, lead(0.1, { damage: 2 }));
    expect(painted(id, lead(0.1, { damage: 3 }))).toEqual(twice);
  });
});

describe("the duals' bars, bounds and reduced motion (#5852)", () => {
  const FULL: Partial<ImpactHit> = {
    targeted: true,
    damage: 2,
    critical: true,
    interrupted: true,
    knocked: true,
  };
  /** `frames`, its neighbours splashed twice, and three neighbours at once. */
  const all = (): ImpactFrame[] => [
    ...frames(FULL, [...AGES, FALL_SECONDS - 0.01]).map((frame) => ({
      ...frame,
      hits: frame.hits.map((h) => (h.targeted ? h : { ...h, damage: 2 })),
    })),
    ...AGES.map((age) => blossomed(age, [EASTWARD, NORTH_EAST, { x: 274, y: 265 }], 2)),
  ];

  it.each(DUALS)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of all()) {
      expectUnderBars(id, frame);
    }
  });

  it.each(DUALS)("%s: every painted point inside its bounds", (id) => {
    for (const frame of all()) {
      expectInBounds(id, frame);
    }
  });

  it.each(DUALS)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] =>
      painted(id, blossomed(age, [EASTWARD], 2, { reducedMotion: true, seed: 86 }));
    const first = still(0.01);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });

  it.each(OXEN)("%s: the fall is one still for its life", (id) => {
    const still = (age: number): Mark[] =>
      ground(id, lead(age, { knocked: true }, { reducedMotion: true, seed: 87 }));
    expect(still(0.3)).toEqual(still(0.01));
    expect(still(0.7)).not.toEqual([]);
  });
});

// --- The elites (#5883) ------------------------------------------------------------------

const PROMISE = "assassin.foxs-promise";
const FLASHING = "assassin.flashing-blades";
/** test-support's body: feet at 200, 300, radius 14, its status from 10 s. */
const FEET = { x: 200, y: 300 };
const RING = 14;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
/** Fifteen degrees a step, all the way round. */
const FACINGS = Array.from({ length: 24 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 12),
  y: Math.sin((index * Math.PI) / 12),
}));
/** The four ends the pledge can meet: her own attack's miss, either way it is told, and the two that are not hers. */
const MISSED: readonly Partial<OnBodyFrame>[] = [
  { spentBy: JAGGED },
  { spentBy: null, endedBySwing: true },
];
const LEFT: readonly Partial<OnBodyFrame>[] = [
  { spentBy: null, endedBySwing: false },
  { spentBy: "mesmer.shatter-enchantment" },
];

function under(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    bodyArt(id).paintUnder(painter, frame);
  });
}

function over(id: string, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    bodyArt(id).paintOver(painter, frame);
  });
}

function ended(at: Partial<OnBodyFrame>, t: number): Mark[] {
  return marks((painter) => bodyArt(PROMISE).end?.paint(painter, onBody(12, at), t));
}

/** A `kind` beat `age` seconds before `clock`. */
function beatAgo(kind: "blocked" | "missed" | "held", age: number, clock = 12): GuardBeat {
  return { kind, at: clock - age };
}

/** Flashing Blades' counter: one struck attacker, the Assassin at `distance` from it, `degrees` round it. */
function counter(age: number, degrees = 180, distance = 30, at: Partial<ImpactFrame> = {}) {
  return lead(age, {}, { ...standing(degrees, distance), ...at });
}

/** How far the Assassin's main hand is from where the counter lands. */
function handToLanding(frame: ImpactFrame): number {
  const [struck] = frame.hits;
  if (frame.caster === undefined || frame.casterFeet === undefined || struck === undefined) {
    throw new Error("nobody counters");
  }
  const land = landingOf(frame, struck);
  const hand = handOf(frame.caster, along(frame.casterFeet, struck.at), MAIN_HAND);
  return land === undefined ? Infinity : Math.hypot(land.at.x - hand.x, land.at.y - hand.y);
}

describe("the elites' hooks (#5883)", () => {
  it("Fox's Promise is worn with an end, and nothing else", () => {
    expect(Object.keys(signatureOf(PROMISE) ?? {})).toEqual(["onBody"]);
    expect(bodyArt(PROMISE).end?.seconds).toBe(FADE_SECONDS);
  });

  it("Flashing Blades is worn with no end, and counters", () => {
    expect(Object.keys(signatureOf(FLASHING) ?? {}).sort()).toEqual(["impact", "onBody"]);
    expect("end" in bodyArt(FLASHING)).toBe(false);
    const impact = art(FLASHING);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(false);
    expect(impact.emptyTarget).toBeUndefined();
    expect(impact.energyOnly).toBeUndefined();
    expect(air(FLASHING, counter(AIR_CAP - 0.01))).not.toEqual([]);
    expect(air(FLASHING, counter(AIR_CAP))).toEqual([]);
  });

  it.each([PROMISE, FLASHING])("%s is an elite, worn under its own status", (id) => {
    expect(getSkill(id)?.elite).toBe(true);
    expect(statusOf(id)).toBe(id.slice("assassin.".length));
  });
});

describe("Fox's Promise: the pledge and its break (#5883)", () => {
  it("two charcoal shadows with a gold thread, each 2.8 u under its rest hand, out to the enchantment ring's line at most", () => {
    for (const facing of FACINGS) {
      const frame = onBody(12, { facing });
      const drawn = under(PROMISE, frame);
      expect(charcoal(drawn)).toHaveLength(2);
      expect(coloured(drawn, ELITE_GOLD)).toHaveLength(2);
      const shadows = restShadows(frame);
      expect(shadows).toHaveLength(2);
      for (const [index, side] of [MAIN_HAND, OFF_HAND].entries()) {
        const hand = handOf(FEET, facing, side);
        expect(shadows[index]?.hilt.x).toBeCloseTo(hand.x, 6);
        expect(shadows[index]?.hilt.y).toBeCloseTo(hand.y + 2.8, 6);
      }
      for (const p of drawn.flatMap((mark) => mark.points)) {
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThan(
          RING + ENCHANT_RING_OFFSET + 0.5,
        );
      }
      expect(over(PROMISE, frame)).toEqual([]);
    }
  });

  it("the same at every clock, renewed or hexed, and under reduced motion", () => {
    const still = under(PROMISE, onBody(12));
    for (const at of [{ renewedAt: 12.9 }, { hexed: true }, { reducedMotion: true }]) {
      expect(under(PROMISE, onBody(13, at))).toEqual(still);
    }
    expect(under(PROMISE, onBody(10.01))).toEqual(still);
    expect(under(PROMISE, onBody(15.99))).toEqual(still);
  });

  it("her own miss cuts each shadow in two, a spark at the cut, and it is over in 250 ms", () => {
    for (const at of MISSED) {
      const early = ended(at, 0.1);
      expect(charcoal(early)).toHaveLength(4);
      expect(coloured(early, SPARK)).toHaveLength(2);
      const cut = restShadows(onBody(12)).map(({ hilt, point }) => ({
        x: (hilt.x + point.x) / 2,
        y: (hilt.y + point.y) / 2,
      }));
      // No half touches the cut, and they part further as it goes.
      const gap = (drawn: readonly Mark[]): number =>
        Math.min(
          ...charcoal(drawn)
            .flatMap((mark) => mark.points)
            .flatMap((p) => cut.map((c) => Math.hypot(p.x - c.x, p.y - c.y))),
        );
      expect(gap(early)).toBeGreaterThan(1);
      expect(gap(ended(at, 0.6))).toBeGreaterThan(gap(early));
      expect(ended(at, 0.9)).toEqual([]);
    }
  });

  it("a run-out or a foe's removal fades the pledge whole, uncut", () => {
    const whole = under(PROMISE, onBody(12));
    for (const at of LEFT) {
      for (const t of [0.1, 0.5, 0.9]) {
        const drawn = ended(at, t);
        expect(coloured(drawn, SPARK)).toEqual([]);
        expect(drawn.map((mark) => mark.points)).toEqual(whole.map((mark) => mark.points));
        for (const [index, mark] of drawn.entries()) {
          expect(mark.alpha).toBeCloseTo((whole[index]?.alpha ?? 0) * (1 - t), 6);
        }
      }
    }
  });

  it("reduced motion: the break is one frame for its 250 ms", () => {
    const still = ended({ spentBy: JAGGED, reducedMotion: true }, 0.05);
    expect(charcoal(still)).toHaveLength(4);
    expect(ended({ spentBy: JAGGED, reducedMotion: true }, 0.8)).toEqual(still);
    expect(ended({ spentBy: JAGGED, reducedMotion: true }, 0.9)).toEqual([]);
  });
});

describe("Flashing Blades: the blades up and the flare (#5883)", () => {
  it("two 9 u blades on J's two flanks, points up, a gold hairline each, whatever the facing", () => {
    const drawn = over(FLASHING, onBody(12));
    const up = blades(drawn);
    expect(up).toHaveLength(2);
    expect(coloured(drawn, ELITE_GOLD)).toHaveLength(2);
    for (const [index, place] of [PLACES[0], PLACES[2]].entries()) {
      const grip = placeAt(FEET, RING, place ?? 0);
      const [hilt, tip] = up[index]?.points ?? [];
      expect(hilt?.x).toBeCloseTo(grip.x, 6);
      expect(hilt?.y).toBeCloseTo(grip.y + 1.2, 6);
      expect(tip?.x).toBeCloseTo(grip.x, 6);
      expect((hilt?.y ?? 0) - (tip?.y ?? 0)).toBeCloseTo(9, 6);
    }
    for (const facing of FACINGS) {
      expect(over(FLASHING, onBody(12, { facing }))).toEqual(drawn);
    }
    expect(under(FLASHING, onBody(12))).toEqual([]);
  });

  it("a block flares for 250 ms at J's place; a miss or a hold changes nothing", () => {
    const plain = over(FLASHING, onBody(12));
    for (const kind of ["missed", "held"] as const) {
      expect(over(FLASHING, onBody(12, { guardBeat: beatAgo(kind, 0.05) }))).toEqual(plain);
    }
    expect(over(FLASHING, onBody(12, { guardBeat: beatAgo("blocked", 0.3) }))).toEqual(plain);
    for (const facing of FACINGS) {
      const frame = onBody(12, { facing, guardBeat: beatAgo("blocked", 0.05) });
      const flare = marks((painter) => {
        paintFlare(painter, frame);
      });
      expect(flare).not.toEqual([]);
      expect(over(FLASHING, frame)).toEqual([...plain, ...flare]);
    }
  });

  it("reduced motion: the flare is one still at full", () => {
    const at = (age: number): Mark[] =>
      over(FLASHING, onBody(12, { reducedMotion: true, guardBeat: beatAgo("blocked", age) }));
    expect(at(0.2)).toEqual(at(0.01));
  });
});

describe("Flashing Blades' counter (#5883)", () => {
  it("one thrust from the main hand with its shadow, no notch, onto an attacker within reach", () => {
    for (const degrees of [0, 180]) {
      const frame = counter(0.1, degrees);
      expect(handToLanding(frame)).toBeLessThanOrEqual(COUNTER_REACH);
      const drawn = painted(FLASHING, frame);
      expect(blades(drawn)).toHaveLength(1);
      expect(charcoal(drawn)).toHaveLength(1);
      expect(coloured(drawn, ELITE_GOLD)).toEqual([]);
      const [hilt, tip] = blades(drawn)[0]?.points ?? [];
      if (!hilt || !tip || !frame.caster || !frame.casterFeet) {
        throw new Error("no blade");
      }
      const hand = handOf(frame.caster, along(frame.casterFeet, FOE_AT), MAIN_HAND);
      expect(along(hilt, tip).x).toBeCloseTo(along(hand, tip).x, 6);
      expect(along(hilt, tip).y).toBeCloseTo(along(hand, tip).y, 6);
    }
  });

  it("reaches a foe at full melee range from every side that lands, and nobody from 64 u", () => {
    let landed = 0;
    for (let degrees = 0; degrees < 360; degrees += 1) {
      expect(painted(FLASHING, counter(0.1, degrees, 64)), String(degrees)).toEqual([]);
      const frame = counter(0.1, degrees, RANGE_MELEE);
      if (handToLanding(frame) === Infinity) {
        continue;
      }
      landed += 1;
      // The blade itself may be cut short at a bar, as every dagger's is.
      expect(painted(FLASHING, frame), String(degrees)).not.toEqual([]);
    }
    expect(landed).toBeGreaterThan(240);
  });

  it("nothing of ours past its reach, from an archer, with the Assassin gone, or for no damage", () => {
    let reached = 0;
    for (let distance = 28; distance <= 80; distance += 2) {
      const frame = counter(0.1, 180, distance);
      const within = handToLanding(frame) <= COUNTER_REACH;
      reached += within ? 1 : 0;
      expect(painted(FLASHING, frame).length > 0, String(distance)).toBe(within);
    }
    expect(reached).toBeGreaterThan(0);
    expect(painted(FLASHING, counter(0.1, 180, 300))).toEqual([]);
    expect(painted(FLASHING, counter(0.1, 180, 30, GONE))).toEqual([]);
    expect(painted(FLASHING, lead(0.1, { damage: 0 }, standing(180, 30)))).toEqual([]);
  });

  it("declines a message it does not draw (#5935)", () => {
    const ended = { kind: "status-expired", targetId: "me", statusId: "flashing-blades" } as const;
    const crippled = {
      kind: "status-applied",
      targetId: "foe",
      statusId: "crippled",
      durationSeconds: 5,
    } as const;
    for (const events of [[], [ended], [crippled]]) {
      expect(strikeSent(FLASHING, events)).toBeUndefined();
    }
    expect(strikeSent(FLASHING, [blowOn("foe")])?.hits).toHaveLength(1);
    expect(painted(FLASHING, counter(0.1))).not.toEqual([]);
  });

  it("the same still at every age within the still flash", () => {
    const still = (age: number): Mark[] =>
      painted(FLASHING, counter(age, 180, 30, { reducedMotion: true, seed: 88 }));
    expect(still(0.01)).not.toEqual([]);
    expect(still(0.14)).toEqual(still(0.01));
  });
});

describe("the elites' bars and bounds (#5883)", () => {
  /** The bearer and a figure at melee range in each of the eight directions. */
  const bodies: readonly BarBody[] = [
    { at: FEET, tall: FIGURE },
    ...Array.from({ length: 8 }, (_, index) => ({
      at: {
        x: FEET.x + Math.cos((index * Math.PI) / 4) * 2 * RING,
        y: FEET.y + Math.sin((index * Math.PI) / 4) * 2 * RING,
      },
      tall: FIGURE,
    })),
  ];
  const overBars = (drawn: readonly Mark[], near: readonly BarBody[]): Point[] =>
    drawn.flatMap((mark) => mark.points).filter((point) => near.some((b) => overBand(point, b)));
  /** Everything both elites paint on a bearer facing `facing`: worn, flaring, breaking and fading. */
  const everything = (facing: Point): Mark[] => {
    const at = { facing, tall: FIGURE };
    return [
      ...under(PROMISE, onBody(12, at)),
      ...[0, 0.1, 0.24].flatMap((age) =>
        over(FLASHING, onBody(12, { ...at, guardBeat: beatAgo("blocked", age) })),
      ),
      ...[...MISSED, ...LEFT].flatMap((end) =>
        [0, 0.2, 0.5, 0.8, 1].flatMap((t) => ended({ ...at, ...end }, t)),
      ),
    ];
  };

  it("worn, flaring, breaking or fading: nothing reaches r+8 over the bearer or a melee neighbour", () => {
    for (const facing of FACINGS) {
      expect(overBars(everything(facing), bodies), JSON.stringify(facing)).toEqual([]);
    }
  });

  it("the blades up clear a melee neighbour due south", () => {
    const south = { at: { x: FEET.x, y: FEET.y + 2 * RING }, tall: FIGURE };
    const drawn = over(FLASHING, onBody(12, { tall: FIGURE }));
    expect(blades(drawn)).toHaveLength(2);
    expect(overBars(drawn, [south])).toEqual([]);
  });

  it("worn, flaring, breaking or fading: every painted point inside the bounds", () => {
    for (const id of [PROMISE, FLASHING]) {
      const box = bodyArt(id).bounds(FEET.x, FEET.y, FIGURE, RING);
      for (const facing of FACINGS) {
        const points = everything(facing).flatMap((mark) => mark.points);
        expect(points.filter((p) => !inside(box, p))).toEqual([]);
      }
    }
  });

  it("the counter: nothing over a bar, and inside its bounds, on any frame", () => {
    for (const frame of frames()) {
      expectUnderBars(FLASHING, frame);
      expectInBounds(FLASHING, frame);
    }
  });
});

// --- The off-hands out of order (C1, #5884) ----------------------------------------------

const SPIDER = "assassin.falling-spider";
const FALLING_LOTUS = "assassin.falling-lotus-strike";
const BLACK_SPIDER = "assassin.black-spider-strike";
const REPEATING = "assassin.repeating-strike";
const FOUR = [SPIDER, FALLING_LOTUS, BLACK_SPIDER, REPEATING] as const;
const STOOPS: readonly string[] = [SPIDER, FALLING_LOTUS];
const VENOMOUS: readonly string[] = [SPIDER, BLACK_SPIDER];
/** How tall a foe on its back stands on the frame, px. */
const LYING = LYING_LIFTS * STACK_STEP * ACTOR_RADIUS;
/** The eye's radius and its reach, u. */
const EYE = 1.4;
const EYE_OUT = 1.95;

function eyes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "strokeCircle" && mark.colour === IRON);
}
/** The middle of a circle kept by its four extremes. */
function middleOf(mark: Mark | undefined): Point {
  const [left, right] = mark?.points ?? [];
  if (left === undefined || right === undefined) {
    throw new Error("no circle");
  }
  return { x: (left.x + right.x) / 2, y: left.y };
}
/** The bolt's or latch's two ends. */
function endsOf(drawn: readonly Mark[]): readonly [Point, Point] {
  const [a, b] = latches(drawn)[0]?.points ?? [];
  if (a === undefined || b === undefined) {
    throw new Error("no latch");
  }
  return [a, b];
}

describe("the off-hands out of order: the hooks (C1)", () => {
  it.each(FOUR)("%s: an impact with casterBounds and nothing else, not elite", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["impact"]);
    const impact = art(id);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(false);
    expect(impact.emptyTarget).toBeUndefined();
    expect(impact.energyOnly).toBeUndefined();
    expect(impact.removalHits).toBeUndefined();
    expect(getSkill(id)?.attack?.chain?.role).toBe("off-hand");
    expect(getSkill(id)?.attack?.chain?.follows).not.toBe("lead");
    expect(getSkill(id)?.elite === true).toBe(false);
    expect(handsOf(id)).toEqual([OFF_HAND]);
  });

  it.each(FOUR)("%s: capped, nothing in the air past AIR_CAP, nor past the still flash", (id) => {
    expect(air(id, lead(AIR_CAP - 0.01))).not.toEqual([]);
    expect(painted(id, lead(AIR_CAP))).toEqual([]);
    expect(air(id, lead(STILL_FLASH - 0.01, {}, { reducedMotion: true }))).not.toEqual([]);
    expect(air(id, lead(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });

  it.each(FOUR)("%s: only on the struck foe it was used on", (id) => {
    expect(painted(id, lead(0.1, { damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(0.1, { targeted: false }))).toEqual([]);
    expect(painted(id, lead(0.1, {}, { hits: [] }))).toEqual([]);
  });
});

describe("the bolt and its eye (C1)", () => {
  it.each(FOUR)("%s: one thrust, one shadow, one bolt, and no notch", (id) => {
    for (const at of [WEST, EAST]) {
      const drawn = painted(id, lead(0.1, {}, at));
      expect(charcoal(drawn)).toHaveLength(1);
      expect(blades(drawn)).toHaveLength(1);
      expect(latches(drawn)).toHaveLength(1);
    }
  });

  it("Repeating Strike is Fox Fangs without the notch, and nothing else", () => {
    const at = { ...WEST, seed: 90 };
    const answer = painted(FANGS, lead(0.1, {}, at));
    const bolt = painted(REPEATING, lead(0.1, {}, at));
    const kept = answer.filter((mark) =>
      bolt.some((m) => JSON.stringify(m) === JSON.stringify(mark)),
    );
    expect(kept).toEqual(bolt);
    // The notch: its fill, its outline and its two lit lips.
    expect(answer).toHaveLength(bolt.length + 4);
    const frame = lead(0.1, {}, at);
    const land = landingOf(frame, frame.hits[0] ?? hit());
    expect(land && latchOf(land, bandsOf(frame))).toEqual(endsOf(bolt));
  });

  it("the eye only on Black Spider Strike, on the bolt's up-screen end", () => {
    for (const id of FOUR) {
      const drawn = painted(id, lead(0.1, { applied: ["poison"], critical: true }));
      expect(eyes(drawn), id).toHaveLength(id === BLACK_SPIDER ? 1 : 0);
    }
    for (const at of [WEST, EAST, GONE]) {
      const drawn = painted(BLACK_SPIDER, lead(0.1, {}, at));
      const [a, b] = endsOf(drawn);
      const ring = middleOf(eyes(drawn)[0]);
      const up = a.y < b.y ? a : b;
      expect(ring.x).toBeCloseTo(up.x, 6);
      expect(ring.y).toBeCloseTo(up.y, 6);
      expect(eyes(drawn)[0]?.points[1]?.x).toBeCloseTo(ring.x + EYE, 6);
    }
  });

  it("the eye's end: by the screen, and on a level bolt by the Assassin", () => {
    const steep = [
      { x: 0, y: 5 },
      { x: 0, y: -3 },
    ] as const;
    expect(eyeEndOf(steep, { x: 0, y: 40 }, "hex")).toBe(1);
    expect(eyeEndOf(steep, { x: 0, y: -40 }, "hex")).toBe(1);
    expect(eyeEndOf(steep, undefined, "enchantment")).toBe(0);
    const flat = [
      { x: -4, y: 0.004 },
      { x: 4, y: 0 },
    ] as const;
    expect(eyeEndOf(flat, { x: 20, y: 30 }, "hex")).toBe(0);
    expect(eyeEndOf(flat, { x: -20, y: 30 }, "hex")).toBe(1);
    expect(eyeEndOf(flat, { x: 20, y: 30 }, "enchantment")).toBe(1);
    expect(eyeEndOf(flat, undefined, "hex")).toBe(1);
  });

  it("the eye's end is drawn back by the eye's reach, and there is no eye without a bolt", () => {
    // The bolt upright on the foe's east side, its up-screen end by the band of a body over it.
    const land = { at: { x: 300, y: 300 }, angle: 0 };
    const covering = (line: number): BarBody => ({ at: { x: 303, y: line + 36 }, tall: 28 });
    const cut = [covering(297)];
    const plain = latchOf(land, cut);
    const eyed = eyedLatchOf(land, cut, undefined, "hex");
    if (plain === undefined || eyed === undefined) {
      throw new Error("no bolt");
    }
    expect(eyed.eye.y - EYE_OUT).toBeGreaterThanOrEqual(297);
    expect(eyed.eye.y).toBeGreaterThan(Math.min(...plain.map((p) => p.y)));
    expect(eyed.latch).toContainEqual(eyed.eye);
    expect(eyedLatchOf(land, [covering(301)], undefined, "hex")).toBeUndefined();
  });
});

describe("the stoop (C1)", () => {
  const toward = (frame: ImpactFrame): Point => along(FOE_AT, frame.casterFeet ?? FOE_AT);

  it("comes down by the lying foe's near side, its bolt level, its shadow under the blade", () => {
    for (const degrees of [0, 45, 100, 180, 225, 315]) {
      const frame = lead(0.1, { tall: LYING }, standing(degrees));
      const drawn = painted(SPIDER, frame);
      const way = toward(frame);
      const tip = blades(drawn)[0]?.points[1];
      expect(tip?.x).toBeCloseTo(FOE_AT.x + way.x * 9, 6);
      expect(tip?.y).toBeCloseTo(FOE_AT.y + 5 + way.y * 9, 6);
      const [a, b] = endsOf(drawn);
      expect(Math.abs(a.y - b.y)).toBeLessThan(0.01);
      expect(Math.abs(a.x - b.x)).toBeCloseTo(8.4, 6);
      expect(charcoal(drawn)[0]?.points[0]?.y).toBeCloseTo((tip?.y ?? 0) + 2.8, 6);
    }
  });

  /** A third body, its line far under the landing, whose column begins `from` u east of the landing's middle. */
  const beside = (from: number): Point => ({
    x: FOE_AT.x - 9 + from + ACTOR_RADIUS + 8,
    y: FOE_AT.y + 60,
  });
  const among = (from: number): ImpactFrame =>
    lead(
      0.1,
      {},
      {
        hits: [
          hit({ at: FOE_AT, targeted: true, tall: LYING }),
          hit({ at: beside(from), targeted: false }),
        ],
      },
    );
  const slidOf = (frame: ImpactFrame): number | undefined => {
    const land = stoopLandingOf(frame, frame.hits[0] ?? hit());
    return land && FOE_AT.x - 9 - land.at.x;
  };

  it("slides toward the Assassin in 0.2 u steps until the level bolt clears a third body's band", () => {
    expect(slidOf(among(12))).toBeCloseTo(0, 6);
    const slid = slidOf(among(2)) ?? 0;
    expect(slid).toBeGreaterThan(0);
    expect(slid).toBeLessThanOrEqual(4);
    expect(slid / 0.2).toBeCloseTo(Math.round(slid / 0.2), 6);
    const frame = among(2);
    for (const end of endsOf(painted(SPIDER, frame))) {
      expect(inBands(end, bandsOf(frame), 1)).toBe(false);
    }
  });

  it("past 4 u of slide, or with the Assassin gone, nothing of ours", () => {
    for (const id of STOOPS) {
      const full = { applied: ["poison"], critical: true } as const;
      const blocked = among(-10);
      const hits = blocked.hits.map((h) => ({ ...h, ...full }));
      expect(painted(id, { ...blocked, hits, energy: true }), id).toEqual([]);
      expect(painted(id, lead(0.1, full, { ...GONE, energy: true })), id).toEqual([]);
    }
  });

  it("needs no slide with the Assassin due south: a lying foe is on the floor, under her line", () => {
    const frame = lead(0.1, { tall: LYING }, standing(90, 39));
    const land = stoopLandingOf(frame, frame.hits[0] ?? hit());
    expect(land?.at.y).toBeCloseTo(FOE_AT.y + 14, 6);
    expect(painted(SPIDER, frame)).not.toEqual([]);
  });

  it("keys on the skill, not on the foe's pose or fall", () => {
    const at = { ...WEST, seed: 91 };
    expect(painted(SPIDER, lead(0.1, { knocked: true }, at))).toEqual(
      painted(SPIDER, lead(0.1, {}, at)),
    );
  });
});

describe("the riders (C1)", () => {
  it.each(FOUR)("%s: the smear only with poison, and only on the two Spiders", (id) => {
    expect(coloured(painted(id, lead(0.1)), VENOM)).toEqual([]);
    const poisoned = coloured(painted(id, lead(0.1, { applied: ["poison"] })), VENOM);
    expect(poisoned.length > 0).toBe(VENOMOUS.includes(id));
    expect(coloured(painted(id, lead(0.55, { applied: ["poison"] })), VENOM)).toEqual([]);
  });

  it("the smear runs down from the landing", () => {
    const frame = lead(0.1, { applied: ["poison"], tall: LYING });
    const drawn = painted(SPIDER, frame);
    const run = coloured(drawn, VENOM).find((mark) => mark.name === "lineBetween")?.points ?? [];
    expect(run[0]).toEqual(blades(drawn)[0]?.points[1]);
    expect(run[1]?.y).toBeGreaterThan(run[0]?.y ?? Infinity);
  });

  it.each(FOUR)("%s: the return only with energy, and only on Falling Lotus Strike", (id) => {
    expect(coloured(painted(id, lead(0.1)), ENERGY)).toEqual([]);
    const paid = coloured(painted(id, lead(0.1, {}, { energy: true })), ENERGY);
    expect(paid.map((mark) => mark.name)).toEqual(
      id === FALLING_LOTUS ? ["fillPoints", "fillCircle", "fillCircle"] : [],
    );
  });

  it("the return's star stands at the off hand", () => {
    const frame = lead(0.1, {}, { energy: true });
    if (frame.caster === undefined || frame.casterFeet === undefined) {
      throw new Error("no Assassin");
    }
    const hand = handOf(frame.caster, along(frame.casterFeet, FOE_AT), OFF_HAND);
    const points = coloured(painted(FALLING_LOTUS, frame), ENERGY)[0]?.points ?? [];
    const mean = (of: (p: Point) => number): number =>
      points.reduce((sum, p) => sum + of(p), 0) / points.length;
    expect(mean((p) => p.x)).toBeCloseTo(hand.x, 6);
    expect(mean((p) => p.y)).toBeCloseTo(hand.y, 6);
  });

  it("on a lying foe the return slides aside of its bar, and goes only behind it", () => {
    const starAt = (degrees: number): Point | undefined => {
      const frame = lead(0.1, { tall: LYING }, { ...standing(degrees), energy: true });
      const points = coloured(painted(FALLING_LOTUS, frame), ENERGY).find(
        (mark) => mark.name === "fillPoints",
      )?.points;
      return (
        points && {
          x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
          y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
        }
      );
    };
    for (const degrees of [0, 45, 90, 135, 180, 315]) {
      expect(starAt(degrees), String(degrees)).toBeDefined();
    }
    expect(starAt(270)).toBeUndefined();
    const frame = lead(0.1, { tall: LYING }, WEST);
    const land = stoopLandingOf(frame, frame.hits[0] ?? hit());
    if (land === undefined || frame.caster === undefined || frame.casterFeet === undefined) {
      throw new Error("no thrust");
    }
    const hand = handOf(frame.caster, along(frame.casterFeet, land.at), OFF_HAND);
    const star = starAt(180) ?? hand;
    expect(star.x).toBeLessThan(hand.x);
    expect(hand.x - star.x).toBeLessThanOrEqual(8);
  });

  it.each(FOUR)("%s: the crit flash on a critical; nothing for the longer recharge", (id) => {
    const at = { ...WEST, seed: 92 };
    const plain = painted(id, lead(0.1, {}, at));
    expect(coloured(plain, CRIT_FLASH)).toEqual([]);
    expect(coloured(painted(id, lead(0.1, { critical: true }, at)), CRIT_FLASH)).toHaveLength(1);
    expect(painted(id, lead(0.1, {}, { ...at, lengthened: true }))).toEqual(plain);
    expect(painted(id, lead(0.1, { damage: 3, healthLost: 40, enchantments: 2 }, at))).toEqual(
      plain,
    );
  });

  it("with the Assassin gone, a standing foe keeps the bolt, its eye and the smear", () => {
    const gone = { ...GONE, energy: true };
    const drawn = painted(BLACK_SPIDER, lead(0.1, { applied: ["poison"] }, gone));
    expect(charcoal(drawn)).toEqual([]);
    expect(blades(drawn)).toEqual([]);
    expect(latches(drawn)).toHaveLength(1);
    expect(eyes(drawn)).toHaveLength(1);
    expect(coloured(drawn, VENOM)).not.toEqual([]);
    const plain = painted(REPEATING, lead(0.1, {}, gone));
    expect(latches(plain)).toHaveLength(1);
    expect(blades(plain)).toEqual([]);
  });
});

describe("the off-hands' bars, bounds and reduced motion (C1)", () => {
  const FULL: Partial<ImpactHit> = { targeted: true, critical: true, applied: ["poison"] };
  /** `frames`, the foe standing and lying. */
  const all = (): ImpactFrame[] => [...frames(FULL), ...frames({ ...FULL, tall: LYING })];

  it.each(FOUR)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of all()) {
      expectUnderBars(id, frame);
    }
  });

  it.each(FOUR)("%s: every painted point inside its bounds", (id) => {
    for (const frame of all()) {
      expectInBounds(id, frame);
    }
  });

  it.each(FOUR)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] =>
      painted(id, lead(age, FULL, { reducedMotion: true, energy: true, seed: 93 }));
    const first = still(0.01);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });
});

const PHOENIX = "assassin.golden-phoenix-strike";
const MOEBIUS = "assassin.moebius-strike";
const SKULL = "assassin.golden-skull-strike";
const THREE = [PHOENIX, MOEBIUS, SKULL] as const;
const DAZED: Partial<ImpactHit> = { applied: ["dazed"] };

describe("the enchanted and the elites: the hooks (C2)", () => {
  it.each(THREE)("%s: an impact with casterBounds, and hitBounds only for the spokes", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["impact"]);
    const impact = art(id);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(id === PHOENIX);
    expect(impact.emptyTarget).toBeUndefined();
    expect(impact.energyOnly).toBeUndefined();
    expect(impact.removalHits).toBeUndefined();
    expect(getSkill(id)?.attack?.chain).toMatchObject({
      role: "off-hand",
      follows: id === MOEBIUS ? "dual" : undefined,
    });
    expect(getSkill(id)?.elite === true).toBe(id !== PHOENIX);
    expect(handsOf(id)).toEqual([OFF_HAND]);
  });

  it.each(THREE)("%s: capped, nothing in the air past AIR_CAP, nor past the still flash", (id) => {
    expect(air(id, lead(AIR_CAP - 0.01))).not.toEqual([]);
    expect(painted(id, lead(AIR_CAP))).toEqual([]);
    expect(air(id, lead(STILL_FLASH - 0.01, {}, { reducedMotion: true }))).not.toEqual([]);
    expect(air(id, lead(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });

  it.each(THREE)("%s: nothing on a miss, a block or a foe it was not used on", (id) => {
    expect(painted(id, lead(0.1, { damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(0.1, { targeted: false }))).toEqual([]);
    expect(painted(id, lead(0.1, {}, { hits: [] }))).toEqual([]);
  });
});

describe("the enchantment's eye (C2)", () => {
  /** The ring's middle on `id`'s bolt, with the bolt's two ends. */
  const eyed = (id: string, at: Partial<ImpactFrame>): { ring: Point; ends: readonly Point[] } => {
    const drawn = painted(id, lead(0.1, DAZED, { seed: 94, ...at }));
    const [ring, ...more] = eyes(drawn);
    expect(more, id).toEqual([]);
    expect(ring?.points[1]?.x, id).toBeCloseTo(middleOf(ring).x + EYE, 6);
    return { ring: middleOf(ring), ends: endsOf(drawn) };
  };

  it("on the bolt's down-screen end, across from the hex's", () => {
    for (const at of [WEST, EAST, GONE]) {
      for (const id of [PHOENIX, SKULL]) {
        const { ring, ends } = eyed(id, at);
        expect(ring.y, id).toBeCloseTo(Math.max(...ends.map((p) => p.y)), 6);
        expect(eyed(BLACK_SPIDER, at).ring.y).toBeLessThan(ring.y - 1);
      }
    }
  });

  it("on a level bolt on the end toward the Assassin, and up-screen with the Assassin gone", () => {
    const flat = [
      { x: -4, y: 0 },
      { x: 4, y: 0.004 },
    ] as const;
    expect(eyeEndOf(flat, { x: 20, y: 30 }, "enchantment")).toBe(1);
    expect(eyeEndOf(flat, { x: -20, y: 30 }, "enchantment")).toBe(0);
    expect(eyeEndOf(flat, undefined, "enchantment")).toBe(0);
    // The foe due south of her lays it level; due north, no landing clears her own bar.
    const { ring, ends } = eyed(PHOENIX, ASSASSIN_NORTH);
    const [a, b] = ends.map((p) => Math.hypot(p.x - FOE_AT.x, p.y - (FOE_AT.y - 30)));
    expect(ends[0]?.y).toBeCloseTo(ends[1]?.y ?? NaN, 6);
    expect(Math.hypot(ring.x - FOE_AT.x, ring.y - (FOE_AT.y - 30))).toBeCloseTo(
      Math.min(a ?? NaN, b ?? NaN),
      6,
    );
    expect(painted(PHOENIX, lead(0.1, {}, FOE_NORTH))).toEqual([]);
  });

  it("Golden Skull Strike's comes and goes with its Daze; Golden Phoenix Strike's always stands", () => {
    const rings = (id: string, applied: readonly string[]): number =>
      eyes(painted(id, lead(0.1, { applied }))).length;
    expect(rings(SKULL, ["dazed"])).toBe(1);
    expect(rings(SKULL, ["bleeding", "dazed"])).toBe(1);
    expect(rings(SKULL, [])).toBe(0);
    expect(rings(SKULL, ["bleeding"])).toBe(0);
    expect(rings(PHOENIX, [])).toBe(1);
    expect(rings(MOEBIUS, ["dazed"])).toBe(0);
  });

  it("Golden Skull Strike without its Daze is Moebius Strike", () => {
    const at = { ...WEST, seed: 95 };
    const plain = painted(SKULL, lead(0.1, {}, at));
    expect(latches(plain)).toHaveLength(1);
    expect(plain).toEqual(painted(MOEBIUS, lead(0.1, {}, at)));
  });
});

describe("the hairline and the spokes (C2)", () => {
  it.each(THREE)("%s: one thrust, one shadow, one bolt, no notch, gold on an elite", (id) => {
    for (const at of [WEST, EAST]) {
      const drawn = painted(id, lead(0.1, DAZED, at));
      expect(charcoal(drawn)).toHaveLength(1);
      expect(blades(drawn)).toHaveLength(1);
      expect(latches(drawn)).toHaveLength(1);
      expect(coloured(drawn, ELITE_GOLD)).toHaveLength(id === PHOENIX ? 0 : 2);
    }
  });

  it("the gold is Temple Strike's, which has a notch under it", () => {
    const at = { ...WEST, seed: 96 };
    const temple = painted(TEMPLE, lead(0.1, {}, at));
    const moebius = painted(MOEBIUS, lead(0.1, {}, at));
    expect(coloured(moebius, ELITE_GOLD)).toEqual(coloured(temple, ELITE_GOLD));
    expect(charcoal(temple)).toHaveLength(charcoal(moebius).length + 1);
  });

  it("Golden Phoenix Strike throws a spoke to each foe it splashed, and bolts only its own", () => {
    const frame = blossomed(0.1, [EASTWARD, NORTH_EAST], 1, WEST);
    const drawn = painted(PHOENIX, frame);
    const fills = charcoal(drawn).map((mark) => mark.points);
    expect(fills).toHaveLength(3);
    for (const beside of [EASTWARD, NORTH_EAST]) {
      const spoke = spokeOf(FOE_AT, beside, bandsOf(frame));
      expect(spoke).toBeDefined();
      expect(fills).toContainEqual(spoke);
    }
    expect(latches(drawn)).toHaveLength(1);
    expect(eyes(drawn)).toHaveLength(1);
    // The one star on each neighbour is the renderer's, as on Death Blossom's single splash.
    expect(stars(drawn)).toEqual([]);
  });

  it("no spoke with nobody beside, nor on the two elites", () => {
    expect(charcoal(painted(PHOENIX, blossomed(0.1, [])))).toHaveLength(1);
    for (const id of [MOEBIUS, SKULL]) {
      expect(charcoal(painted(id, blossomed(0.1, [EASTWARD, NORTH_EAST]))), id).toHaveLength(1);
    }
  });

  it("the crit flash only on a critted hit; Energy and a longer recharge add nothing", () => {
    for (const id of THREE) {
      const at = { ...WEST, seed: 97 };
      const plain = painted(id, lead(0.1, {}, at));
      expect(coloured(plain, CRIT_FLASH), id).toEqual([]);
      const critted = painted(id, lead(0.1, { critical: true }, at));
      expect(coloured(critted, CRIT_FLASH), id).toHaveLength(1);
      expect(painted(id, lead(0.1, {}, { ...at, energy: true, lengthened: true })), id).toEqual(
        plain,
      );
    }
  });

  it("with the Assassin gone: the bolt, its eye, its gold and the spokes, no blade", () => {
    for (const id of THREE) {
      const frame = lead(0.1, DAZED, GONE);
      const drawn = painted(id, { ...frame, hits: [...frame.hits, hit({ at: EASTWARD })] });
      expect(blades(drawn), id).toEqual([]);
      expect(latches(drawn), id).toHaveLength(1);
      expect(eyes(drawn), id).toHaveLength(id === MOEBIUS ? 0 : 1);
      expect(coloured(drawn, ELITE_GOLD), id).toHaveLength(id === PHOENIX ? 0 : 1);
      expect(charcoal(drawn), id).toHaveLength(id === PHOENIX ? 1 : 0);
    }
  });
});

describe("the enchanted and the elites' bars, bounds and reduced motion (C2)", () => {
  const FULL: Partial<ImpactHit> = { targeted: true, critical: true, ...DAZED };
  /** `frames`, and a foe with a neighbour splashed in all eight directions. */
  const all = (): ImpactFrame[] => [
    ...frames(FULL),
    ...AGES.flatMap((age) =>
      Array.from({ length: 24 }, (_, index) => blossomed(age, BESIDE, 1, standing(index * 15))),
    ),
    ...AGES.map((age) => blossomed(age, BESIDE, 1, GONE)),
  ];

  it.each(THREE)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of all()) {
      expectUnderBars(id, frame);
    }
  });

  it.each(THREE)("%s: every painted point inside its bounds", (id) => {
    for (const frame of all()) {
      expectInBounds(id, frame);
    }
  });

  it.each(THREE)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] => {
      const frame = lead(age, FULL, { reducedMotion: true, seed: 98 });
      return painted(id, { ...frame, hits: [...frame.hits, hit({ at: EASTWARD })] });
    };
    const first = still(0.01);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });
});

// --- Critical Strikes, the six dagger attacks (D1, #5930) ---------------------------------

const BLACK_LOTUS = "assassin.black-lotus-strike";
const UNSUSPECTING = "assassin.unsuspecting-strike";
const MALICIOUS = "assassin.malicious-strike";
const TWISTING = "assassin.twisting-fangs";
const CRITICAL = "assassin.critical-strike";
const SHATTERING = "assassin.shattering-assault";
const CRITS = [BLACK_LOTUS, UNSUSPECTING, MALICIOUS, TWISTING, CRITICAL, SHATTERING] as const;
const CRIT_DUALS: readonly string[] = [TWISTING, CRITICAL, SHATTERING];
const CRIT: Partial<ImpactHit> = { critical: true };
/** The foe's chest point, which the landing and the run-through turn about. */
const CHEST = chestAt(FOE_AT, hit().tall);

/** The run-through's slivers: the charcoal a critical adds to the same strike without one. */
function slivers(id: string, frame: ImpactFrame): (readonly Point[])[] {
  const plain = { ...frame, hits: frame.hits.map((h) => ({ ...h, critical: false })) };
  const without = charcoal(ground(id, plain)).map((mark) => JSON.stringify(mark.points));
  return charcoal(ground(id, frame))
    .map((mark) => mark.points)
    .filter((points) => !without.includes(JSON.stringify(points)));
}

/** A sliver's line: the middle of its wide end, its point, and the way between. */
function runOf(sliver: readonly Point[] | undefined): { from: Point; to: Point; way: Point } {
  const [a, to, b] = sliver ?? [];
  if (!a || !to || !b) {
    throw new Error("no sliver");
  }
  const from = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  return { from, to, way: along(from, to) };
}

/** The ways the drawn blades point, hilt to tip. */
function bladeWays(id: string, frame: ImpactFrame): Point[] {
  return blades(air(id, frame)).map(({ points: [hilt, tip] }) => {
    if (!hilt || !tip) {
      throw new Error("no blade");
    }
    return along(hilt, tip);
  });
}

function expectWay(way: Point, wanted: Point | undefined): void {
  expect(way.x).toBeCloseTo(wanted?.x ?? NaN, 6);
  expect(way.y).toBeCloseTo(wanted?.y ?? NaN, 6);
}

describe("Critical Strikes' dagger attacks: the hooks (D1)", () => {
  it.each(CRITS)("%s: an impact with casterBounds and nothing else", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["impact"]);
    const impact = art(id);
    expect("casterBounds" in impact).toBe(true);
    expect("hitBounds" in impact).toBe(false);
    const skill = getSkill(id);
    expect(skill?.attributeId).toBe("assassin.critical-strikes");
    expect(skill?.attack?.chain?.role).toBe(
      CRIT_DUALS.includes(id) ? "dual" : id === MALICIOUS ? undefined : "lead",
    );
    expect(handsOf(id)).toEqual(CRIT_DUALS.includes(id) ? [MAIN_HAND, OFF_HAND] : [MAIN_HAND]);
    expect(skill?.elite === true).toBe(id === SHATTERING);
  });

  it.each(CRITS)("%s: nothing on a miss or a block, nor past AIR_CAP", (id) => {
    expect(painted(id, lead(0.1, { ...CRIT, damage: 0 }))).toEqual([]);
    expect(painted(id, lead(0.1, { ...CRIT, damage: 0, blocked: true }))).toEqual([]);
    expect(painted(id, lead(AIR_CAP - 0.01, CRIT))).not.toEqual([]);
    expect(painted(id, lead(AIR_CAP, CRIT))).toEqual([]);
  });
});

describe("the run-through (D1)", () => {
  it.each(CRITS)("%s: on a critical only, one sliver a foe, under the bodies", (id) => {
    for (const at of [WEST, EAST]) {
      expect(slivers(id, lead(0.1, {}, at))).toEqual([]);
      const frame = lead(0.1, CRIT, at);
      expect(slivers(id, frame)).toHaveLength(1);
      expect(charcoal(air(id, frame))).toHaveLength(
        id === BLACK_LOTUS || id === UNSUSPECTING ? 1 : 0,
      );
    }
  });

  it("is these six's alone: a critical on a Dagger Mastery lead or dual adds no charcoal", () => {
    for (const id of [...SEVEN, ...SIX, ...DUALS]) {
      expect(slivers(id, lead(0.1, { ...CRIT, damage: 2 })), id).toEqual([]);
    }
  });

  it.each(CRITS)("%s: from r+1 to r+8, 5.6 u wide at the foe, on its far side", (id) => {
    for (const at of [WEST, EAST]) {
      const frame = lead(0.1, CRIT, at);
      const [sliver] = slivers(id, frame);
      const { from, to } = runOf(sliver);
      expect(Math.hypot(from.x - CHEST.x, from.y - CHEST.y)).toBeCloseTo(ACTOR_RADIUS + 1, 6);
      expect(Math.hypot(to.x - CHEST.x, to.y - CHEST.y)).toBeCloseTo(ACTOR_RADIUS + 8, 6);
      const [a, , b] = sliver ?? [];
      expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeCloseTo(5.6, 6);
      expect(Math.sign(to.x - FOE_AT.x)).toBe(at === WEST ? 1 : -1);
    }
  });

  it("lies on the one blade's line, on a dual straight in, and straight in with the Assassin gone", () => {
    for (const id of CRITS) {
      for (const at of [WEST, EAST, standing(45), GONE]) {
        const frame = lead(0.1, CRIT, at);
        const { angle } = landOn(frame);
        const inward = { x: -Math.cos(angle), y: -Math.sin(angle) };
        const alone = at !== GONE && !CRIT_DUALS.includes(id);
        const { way } = runOf(slivers(id, frame)[0]);
        expectWay(way, alone ? bladeWays(id, frame)[0] : inward);
      }
    }
  });

  it("forks on Critical Strike alone, and only when both blows landed", () => {
    for (const id of CRITS) {
      const frame = lead(0.1, { ...CRIT, damage: 2 });
      expect(slivers(id, frame), id).toHaveLength(id === CRITICAL ? 2 : 1);
    }
    const frame = lead(0.1, { ...CRIT, damage: 2 });
    const [main, off] = bladeWays(CRITICAL, frame);
    const [first, second] = slivers(CRITICAL, frame);
    expectWay(runOf(first).way, main);
    expectWay(runOf(second).way, off);
    // With the Assassin gone there is no blade to follow: one, straight in.
    expect(slivers(CRITICAL, lead(0.1, { ...CRIT, damage: 2 }, GONE))).toHaveLength(1);
  });

  it("comes out over its first 80 ms, and is whole at once under reduced motion", () => {
    const length = (age: number, reducedMotion = false): number => {
      const [sliver] = slivers(MALICIOUS, lead(age, CRIT, { seed: 5930, reducedMotion }));
      const { from, to } = runOf(sliver);
      return Math.hypot(to.x - from.x, to.y - from.y);
    };
    const whole = length(0.08);
    expect(length(0.04)).toBeCloseTo(whole / 2, 6);
    expect(length(0.3)).toBeCloseTo(whole, 6);
    expect(length(0, true)).toBeCloseTo(whole, 6);
    expect(slivers(MALICIOUS, lead(0, CRIT))).toEqual([]);
  });

  it("two Assassins on one foe: each sliver on its own far side", () => {
    const [east] = slivers(MALICIOUS, lead(0.1, CRIT, WEST));
    const [west] = slivers(MALICIOUS, lead(0.1, CRIT, EAST));
    expect(runOf(east).to.x).toBeGreaterThan(FOE_AT.x + ACTOR_RADIUS);
    expect(runOf(west).to.x).toBeLessThan(FOE_AT.x - ACTOR_RADIUS);
  });

  it("is cut before a band, and left out under 2.5 u", () => {
    const land = { at: { x: CHEST.x - 11, y: CHEST.y }, angle: Math.PI };
    const way = { x: 1, y: 0 };
    /** A body whose column starts `past` u beyond the foe's rim, its line far below the sliver. */
    const beside = (past: number): BarBody => ({
      at: { x: CHEST.x + ACTOR_RADIUS + past + COLUMN, y: CHEST.y + 100 },
      tall: 28,
    });
    const [from, full] = runThroughOf(CHEST, land, way, []) ?? [];
    expect(from?.x).toBeCloseTo(CHEST.x + ACTOR_RADIUS + 1, 6);
    expect(full?.x).toBeCloseTo(CHEST.x + ACTOR_RADIUS + 8, 6);
    const [, cut] = runThroughOf(CHEST, land, way, [beside(7)]) ?? [];
    expect(cut?.x).toBeLessThan(CHEST.x + ACTOR_RADIUS + 7);
    expect(cut?.x).toBeGreaterThan(CHEST.x + ACTOR_RADIUS + 3.5);
    expect(runThroughOf(CHEST, land, way, [beside(4.5)])).toBeUndefined();
    expect(runThroughOf(CHEST, land, way, [beside(2)])).toBeUndefined();
  });
});

describe("the run-through's bars and bounds (D1)", () => {
  /** The foe up the screen, 30 degrees off north: the landing clears, the far side is under its bar. */
  const FOE_UP = standing(120, 39);

  it.each(CRITS)("%s: left out whole with the foe up the screen", (id) => {
    const frame = lead(0.1, { ...CRIT, damage: 2 }, FOE_UP);
    expect(landOn(frame)).toBeDefined();
    expect(slivers(id, frame)).toEqual([]);
  });

  it("a fork with one sliver in a band keeps the other", () => {
    const counts = Array.from({ length: 360 }, (_, index) => {
      const frame = lead(0.1, { ...CRIT, damage: 2 }, standing(index, 39));
      return landingOf(frame, frame.hits[0] ?? hit()) === undefined
        ? undefined
        : slivers(CRITICAL, frame).length;
    });
    expect(new Set(counts)).toEqual(new Set([undefined, 0, 1, 2]));
  });

  it("the strike's box holds every point of the sliver and of both of the fork's, the far side included", () => {
    for (const id of [MALICIOUS, TWISTING, CRITICAL]) {
      const box = art(id).bounds(FOE_AT.x, FOE_AT.y, ACTOR_RADIUS);
      for (const degrees of [0, 30, 180, 270]) {
        const drawn = slivers(id, lead(0.1, { ...CRIT, damage: 2 }, standing(degrees)));
        expect(drawn, `${id} at ${String(degrees)}`).toHaveLength(id === CRITICAL ? 2 : 1);
        for (const p of drawn.flat()) {
          expect(inside(box, p), `${id} at ${String(degrees)}`).toBe(true);
        }
      }
    }
  });

  const FULL: Partial<ImpactHit> = {
    ...CRIT,
    targeted: true,
    damage: 2,
    applied: ["bleeding", "deep-wound"],
    removedEnchantments: 2,
  };

  it.each(CRITS)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of frames(FULL)) {
      expectUnderBars(id, frame);
    }
  });

  it.each(CRITS)("%s: every painted point inside its bounds", (id) => {
    for (const frame of frames(FULL)) {
      expectInBounds(id, frame);
    }
  });

  it.each(CRITS)("%s: the same still at every age within the still flash", (id) => {
    const still = (age: number): Mark[] =>
      painted(id, lead(age, FULL, { reducedMotion: true, seed: 5931, energy: true }));
    const first = still(0);
    expect(first).not.toEqual([]);
    for (const age of [0.05, 0.1, 0.14]) {
      expect(still(age)).toEqual(first);
    }
  });
});

describe("the six's marks and payoffs (D1)", () => {
  it("Malicious Strike is a lead's thrust and shadow, with no notch, latch or second star", () => {
    for (const damage of [1, 2]) {
      const at = { ...WEST, seed: 5932 };
      const alone = painted(MALICIOUS, lead(0.1, { damage }, at));
      expect(blades(alone)).toHaveLength(1);
      expect(charcoal(alone)).toHaveLength(1);
      expect(latches(alone)).toEqual([]);
      expect(stars(alone)).toEqual([]);
      const jagged = lead(0.1, { damage }, at);
      expect(ground(MALICIOUS, jagged)).toEqual(ground(JAGGED, jagged));
      expect(blades(alone)).toEqual(blades(painted(JAGGED, jagged)));
    }
    expect(painted(MALICIOUS, lead(0.1, {}, GONE))).toEqual([]);
  });

  it("without a critical, the other five are the chain's own lead and dual", () => {
    const at = { ...WEST, seed: 5933 };
    const plain = lead(0.1, { damage: 2 }, at);
    for (const id of [BLACK_LOTUS, UNSUSPECTING]) {
      expect(painted(id, plain), id).toEqual(painted(JAGGED, plain));
    }
    for (const id of [TWISTING, CRITICAL]) {
      expect(painted(id, plain), id).toEqual(painted(NINE, plain));
    }
    expect(coloured(painted(SHATTERING, plain), ELITE_GOLD)).toHaveLength(2);
    expect(blades(painted(SHATTERING, plain))).toEqual(blades(painted(NINE, plain)));
  });

  it("the glint only on Black Lotus Strike and Critical Strike, and only with Energy", () => {
    for (const id of CRITS) {
      const glints = coloured(painted(id, lead(0.1, {}, { energy: true })), ENERGY);
      expect(glints.length > 0, id).toBe(id === BLACK_LOTUS || id === CRITICAL);
      expect(coloured(painted(id, lead(0.1, CRIT)), ENERGY), id).toEqual([]);
    }
  });

  it("the opener only on Twisting Fangs, for its Deep Wound and not its Bleeding", () => {
    for (const id of CRITS) {
      const opened = painted(id, lead(0.1, { applied: ["bleeding", "deep-wound"] }));
      const openers = opened.filter((mark) => mark.width === OPENER.stain);
      expect(openers.length > 0, id).toBe(id === TWISTING);
      const at = { ...WEST, seed: 5935 };
      expect(painted(id, lead(0.1, { applied: ["bleeding"] }, at)), id).toEqual(
        painted(id, lead(0.1, {}, at)),
      );
    }
  });

  it("the hairline only on Shattering Assault; what it stripped adds nothing of ours", () => {
    const at = { ...WEST, seed: 5934 };
    for (const id of CRITS) {
      const drawn = painted(id, lead(0.1, {}, at));
      expect(coloured(drawn, ELITE_GOLD), id).toHaveLength(id === SHATTERING ? 2 : 0);
    }
    expect(painted(SHATTERING, lead(0.1, { removedEnchantments: 2 }, at))).toEqual(
      painted(SHATTERING, lead(0.1, {}, at)),
    );
  });
});
