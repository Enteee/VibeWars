import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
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
import { CRIT_FLASH } from "./steel-axe.js";
import {
  handOf,
  inBands,
  landingOf,
  landingTurn,
  MAIN_HAND,
  SHADOW,
  sideOf,
  WHOLE_SECONDS,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import { along, type BarBody, CASTER_TALL, ENERGY, lineY, STEEL } from "./steel-vocab.js";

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
  const AGES = [0.01, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.59, 0.7];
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
  function frames(): ImpactFrame[] {
    const out: ImpactFrame[] = [];
    for (const age of AGES) {
      for (let degrees = 0; degrees < 360; degrees += 15) {
        for (const distance of [30, 35, 40]) {
          out.push(lead(age, RIDERS, { ...standing(degrees, distance), energy: true }));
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
                hits: [hit({ at: FOE_AT, ...RIDERS }), hit({ at: beside, critical: true })],
              },
            ),
          );
        }
      }
      out.push(lead(age, RIDERS, { ...GONE, energy: true }));
      out.push(lead(age, { ...RIDERS, facing: { x: 0, y: -1 } }, GONE));
    }
    return out;
  }

  it.each(SEVEN)("%s: nothing reaches r+8 over any body, on any frame", (id) => {
    for (const frame of frames()) {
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
  });

  it.each(SEVEN)("%s: every painted point inside bounds or casterBounds", (id) => {
    const impact = art(id);
    for (const frame of frames()) {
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
