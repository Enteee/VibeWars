import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { PARAGON_TONES } from "./character/definitions/paragon.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type ProjectileArt,
  type ProjectileFrame,
} from "./skill-signatures.js";
import { hit, marks, recorder, shot, strike, type Mark } from "./signatures/test-support.js";
import { notchOf, SHADOW, type Landing } from "./steel-daggers.js";
import {
  BITE_WHOLE,
  DOT,
  entryOf,
  keptWay,
  PARAGON_BRONZE,
  PARAGON_CREAM,
  PARAGON_GOLD,
  PARAGON_WOOD,
  shotBodies,
  SHOWING,
  standLength,
} from "./steel-spears.js";
import { MARK_UNDER } from "./steel-sweeps.js";
import {
  type BarBody,
  CASTER_TALL,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  overBand,
  STAIN,
  STEEL,
  WOUND,
} from "./steel-vocab.js";

const BARBED = "paragon.barbed-spear";
const MAIMING = "paragon.maiming-spear";
const CRUEL = "paragon.cruel-spear";
const MERCILESS = "paragon.merciless-spear";
const SLAYERS = "paragon.slayers-spear";
const THUMPER = "paragon.chest-thumper";
const VICIOUS = "paragon.vicious-attack";
const SEVEN = [BARBED, MAIMING, CRUEL, MERCILESS, SLAYERS, THUMPER, VICIOUS] as const;
const OPENERS = [CRUEL, MERCILESS, SLAYERS, THUMPER, VICIOUS] as const;

/** The foe's feet, every frame. */
const FOE_AT = { x: 300, y: 300 };
/** The frame's hand-height point over the Paragon's feet (`CASTER_HAND`). */
const HAND_UP = 0.75 * CASTER_TALL;

/** The Paragon at `distance` u from the foe, `degrees` round it (0 east, 90 south, 270 north). */
function from(degrees: number, distance = 77): Pick<ImpactFrame, "caster" | "casterFeet"> {
  const angle = (degrees * Math.PI) / 180;
  const feet = {
    x: FOE_AT.x + Math.cos(angle) * distance,
    y: FOE_AT.y + Math.sin(angle) * distance,
  };
  return { caster: { x: feet.x, y: feet.y - HAND_UP }, casterFeet: feet };
}

const WEST = from(180);
const GONE = { caster: undefined, casterFeet: undefined };

function impact(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function projectile(id: string): ProjectileArt {
  const art = signatureOf(id)?.projectile;
  if (art === undefined) {
    throw new Error(`${id} has no projectile`);
  }
  return art;
}

/** Each frame its own strike, unless a test names the seed: the line is kept by strike. */
let seeds = 1000;

/** A spear landing at `age` on one foe at `FOE_AT`, struck, from the west unless `at` says otherwise. */
function land(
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

/** The frame's first hit: every frame here has one. */
function firstHit(frame: ImpactFrame): ImpactHit {
  const first = frame.hits[0];
  if (first === undefined) {
    throw new Error("the frame has no hit");
  }
  return first;
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    impact(id).paintGround(painter, frame);
    impact(id).paintAir(painter, frame);
  });
}

function flown(id: string, frame: ProjectileFrame): Mark[] {
  return marks((painter) => {
    projectile(id).paintGround(painter, frame);
    projectile(id).paintAir(painter, frame);
  });
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour);
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/**
 * Every body on `frame` whose bars the land stays under: every hit, each with
 * its `tall`. The Paragon's band is not one (architect 12-23): nothing of the
 * land is drawn at the hand.
 */
function bodiesOf(frame: ImpactFrame): BarBody[] {
  return frame.hits.map((h) => ({ at: h.at, tall: h.tall }));
}
function overAny(drawn: readonly Mark[], bodies: readonly BarBody[]): Point[] {
  return drawn.flatMap((mark) => mark.points).filter((p) => bodies.some((b) => overBand(p, b)));
}

/** The chips: the iron strokes 3 u wide. */
function chips(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, IRON).filter((mark) => mark.width === 3);
}

/** The standing spear's wood: one shaft per struck hit (clipped pieces of it count once each). */
function wood(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, PARAGON_WOOD);
}

/** The entry dots: 2 u iron discs. */
function dots(drawn: readonly Mark[]): Mark[] {
  return coloured(drawn, IRON_DARK).filter(
    (mark) => mark.name === "fillCircle" && mark.width === DOT,
  );
}

/** The flight at `t` of a shot from `start` to `end`. */
function flight(start: Point, end: Point, t: number): ProjectileFrame {
  return shot(t, {
    from: start,
    to: end,
    at: { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t },
    heading: Math.atan2(end.y - start.y, end.x - start.x),
    t,
  });
}

describe("the seven spears' hooks (#5734)", () => {
  it.each(SEVEN)("%s has a projectile and an impact and nothing else", (id) => {
    const signature = signatureOf(id);
    expect(signature?.projectile).toBeDefined();
    expect(signature?.impact).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.spiritBody).toBeUndefined();
    expect(signature?.groundAura).toBeUndefined();
    expect(signature?.groundPulse).toBeUndefined();
    expect(signature?.impact).not.toHaveProperty("emptyTarget");
    expect(signature?.impact).not.toHaveProperty("energyOnly");
    expect(signature?.impact).not.toHaveProperty("removalHits");
    expect(signature?.impact).not.toHaveProperty("casterBounds");
    expect(signature?.impact).not.toHaveProperty("hitBounds");
  });

  it.each(SEVEN)("%s is a spear attack in Spear Mastery", (id) => {
    const skill = getSkill(id);
    expect(skill?.type).toBe("attack");
    expect(skill?.attributeId).toBe("paragon.spear-mastery");
    expect(skill?.attack?.weapon).toBe("spear");
  });

  it.each(SEVEN)("%s is capped: nothing past AIR_CAP, nor past the still flash", (id) => {
    expect(
      painted(id, land(AIR_CAP - 0.01, { applied: ["deep-wound"], critical: true })),
    ).not.toEqual([]);
    expect(painted(id, land(AIR_CAP, { applied: ["deep-wound"], critical: true }))).toEqual([]);
    expect(painted(id, land(STILL_FLASH, {}, { reducedMotion: true }))).toEqual([]);
  });

  it("uses the Paragon's own tones, converted, no new hex", () => {
    const hex = (value: string): number => Number.parseInt(value.slice(1), 16);
    expect(PARAGON_GOLD).toBe(hex(PARAGON_TONES.accent));
    expect(PARAGON_WOOD).toBe(hex(PARAGON_TONES.wood));
    expect(PARAGON_BRONZE).toBe(hex(PARAGON_TONES.cloth));
    expect(PARAGON_CREAM).toBe(hex(PARAGON_TONES.lining));
  });
});

describe("the flight (#5734)", () => {
  const start = { x: 0, y: 0 };
  const end = { x: 400, y: 0 };

  it("draws the smear and the javelin back from the head, never behind where it left", () => {
    for (const t of [0.01, 0.03, 0.06, 0.1, 0.5]) {
      const frame = flight(start, end, t);
      const drawn = flown(BARBED, frame);
      for (const p of drawn.flatMap((mark) => mark.points)) {
        expect(p.x).toBeGreaterThanOrEqual(start.x - 0.01);
      }
    }
    // Just out of the hand, the head has flown less than its own length: no smear yet.
    const early = flown(BARBED, flight(start, end, 0.004));
    expect(coloured(early, STEEL)).toEqual([]);
  });

  it("puts the gold on the spines, and the hairline only on Cruel Spear, never on the spine", () => {
    const frame = flight(start, end, 0.5);
    expect(coloured(flown(BARBED, frame), PARAGON_GOLD).length).toBeGreaterThan(0);
    for (const id of SEVEN) {
      const hair = coloured(flown(id, frame), ELITE_GOLD);
      expect(hair.length > 0).toBe(id === CRUEL);
      for (const mark of hair) {
        for (const p of mark.points) {
          expect(Math.abs(p.y - frame.at.y)).toBeGreaterThan(0.5);
        }
      }
    }
  });

  it("draws no point over the band of the thrower or the target, every 15 degrees", () => {
    const thrower = { x: 300, y: 300 };
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const angle = (degrees * Math.PI) / 180;
      const target = { x: thrower.x + Math.cos(angle) * 150, y: thrower.y + Math.sin(angle) * 150 };
      for (const t of [0.05, 0.2, 0.5, 0.8, 0.98]) {
        const frame = flight(thrower, target, t);
        expect(overAny(flown(CRUEL, frame), shotBodies(frame))).toEqual([]);
      }
    }
  });

  it("is a still round the sprite under reduced motion", () => {
    const frame = flight(start, end, 0.5);
    expect(flown(BARBED, { ...frame, reducedMotion: true })).toEqual(flown(BARBED, frame));
  });
});

describe("the bite (#5734)", () => {
  it("draws one bite per struck hit: two chips, one dot, one standing spear", () => {
    const drawn = painted(BARBED, land(0.1));
    expect(chips(drawn)).toHaveLength(2);
    expect(dots(drawn)).toHaveLength(1);
    expect(wood(drawn)).toHaveLength(1);
    const two = painted(
      BARBED,
      land(
        0.1,
        {},
        {
          hits: [hit({ at: FOE_AT }), hit({ at: { x: 380, y: 300 }, knocked: true, damage: 0 })],
        },
      ),
    );
    expect(dots(two)).toHaveLength(2);
  });

  it("draws nothing with no struck hit: none, blocked, or immune", () => {
    expect(painted(BARBED, land(0.1, {}, { hits: [] }))).toEqual([]);
    expect(painted(BARBED, land(0.1, { damage: 0, blocked: true }))).toEqual([]);
    expect(painted(MERCILESS, land(0.1, { damage: 0, applied: [] }))).toEqual([]);
  });

  it("is the same for any damage count", () => {
    const frame = land(0.1);
    expect(painted(SLAYERS, { ...frame, hits: [hit({ ...frame.hits[0], damage: 2 })] })).toEqual(
      painted(SLAYERS, frame),
    );
  });

  it("whole for 0.35 s, then faded out by AIR_CAP", () => {
    const alphaOf = (age: number): number => dots(painted(BARBED, land(age)))[0]?.alpha ?? 0;
    expect(alphaOf(0.05)).toBe(1);
    expect(alphaOf(BITE_WHOLE)).toBe(1);
    expect(alphaOf(0.5)).toBeLessThan(1);
    expect(alphaOf(0.5)).toBeGreaterThan(0);
  });

  it("holds one still under reduced motion: the same strokes at every age within it", () => {
    const at = (age: number): Mark[] =>
      painted(CRUEL, land(age, { applied: ["deep-wound"] }, { seed: 7 }));
    const first = painted(
      CRUEL,
      land(0.01, { applied: ["deep-wound"] }, { seed: 7, reducedMotion: true }),
    );
    for (const age of [0.05, 0.1, 0.14]) {
      expect(
        painted(CRUEL, land(age, { applied: ["deep-wound"] }, { seed: 7, reducedMotion: true })),
      ).toEqual(first);
    }
    expect(first).toEqual(at(0.01).map((mark) => ({ ...mark })));
  });

  it("keeps the line chosen on the strike's first frame", () => {
    const painter = recorder();
    const frame = land(0.05, {}, { seed: 42 });
    const way = keptWay(painter, frame, firstHit(frame));
    const moved = { ...frame, ...from(90), age: 0.2 };
    expect(keptWay(painter, moved, firstHit(moved))).toEqual(way);
  });

  it("never lends a line to another scene's strike under the same seed", () => {
    // Each scene paints through its own painter, and its strike seeds restart at 1.
    const old = land(0.016, {}, { ...from(180), seed: 1 });
    const oldWay = keptWay(recorder(), old, firstHit(old));
    const fresh = land(0.033, {}, { ...from(0), seed: 1 });
    const way = keptWay(recorder(), fresh, firstHit(fresh));
    expect(way).not.toEqual(oldWay);
    expect(way.x).toBeLessThan(0);
  });

  it("with the Paragon gone, lands against the way the foe faces", () => {
    const drawn = painted(BARBED, land(0.1, { facing: { x: 1, y: 0 } }, GONE));
    expect(dots(drawn)).toHaveLength(1);
    const dot = dots(drawn)[0]?.points[0];
    expect(dot?.x).toBeGreaterThan(FOE_AT.x);
  });

  it("draws every point inside its bounds", () => {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      for (const distance of [40, 77, 200]) {
        for (const id of [CRUEL, MAIMING, VICIOUS]) {
          const frame = land(
            0.1,
            { applied: ["deep-wound", "crippled"], critical: true },
            from(degrees, distance),
          );
          const box = impact(id).bounds(FOE_AT.x, FOE_AT.y, frame.radius);
          for (const p of painted(id, frame).flatMap((mark) => mark.points)) {
            expect(inside(box, p)).toBe(true);
          }
        }
      }
    }
  });
});

describe("the payoffs (#5734)", () => {
  it("the tear in place of the dot only on Barbed Spear with bleeding", () => {
    const wound = (id: string, applied: string[]): Mark[] =>
      coloured(painted(id, land(0.1, { applied })), WOUND);
    expect(wound(BARBED, ["bleeding"]).length).toBeGreaterThan(0);
    expect(dots(painted(BARBED, land(0.1, { applied: ["bleeding"] })))).toEqual([]);
    expect(wound(BARBED, [])).toEqual([]);
    expect(wound(MAIMING, ["bleeding"])).toEqual([]);
  });

  it("the low land only on Maiming Spear with crippled, 8 u down", () => {
    const dotY = (id: string, applied: string[]): number =>
      dots(painted(id, land(0.1, { applied })))[0]?.points[0]?.y ?? Number.NaN;
    expect(dotY(MAIMING, ["crippled"]) - dotY(MAIMING, [])).toBeCloseTo(8);
    expect(dotY(BARBED, ["crippled"])).toBeCloseTo(dotY(BARBED, []));
  });

  it("the opener only on the five with deep-wound", () => {
    for (const id of SEVEN) {
      const stained = coloured(painted(id, land(0.1, { applied: ["deep-wound"] })), STAIN);
      expect(stained.length > 0).toBe((OPENERS as readonly string[]).includes(id));
      expect(coloured(painted(id, land(0.1)), STAIN)).toEqual([]);
    }
  });

  it("the crit flash only on Vicious Attack, once per critted struck hit", () => {
    const flashes = (id: string, frame: ImpactFrame): Mark[] =>
      coloured(painted(id, frame), IRON_DARK).filter((mark) => mark.name === "fillPoints");
    expect(flashes(VICIOUS, land(0.1, { critical: true }))).toHaveLength(1);
    expect(flashes(VICIOUS, land(0.1))).toEqual([]);
    expect(flashes(BARBED, land(0.1, { critical: true }))).toEqual([]);
    expect(flashes(CRUEL, land(0.1, { critical: true }))).toEqual([]);
    const two = land(
      0.1,
      {},
      {
        hits: [
          hit({ at: FOE_AT, critical: true }),
          hit({ at: { x: 380, y: 300 }, critical: true }),
        ],
      },
    );
    expect(flashes(VICIOUS, two)).toHaveLength(2);
  });

  it("leaves the crit flash out where it cannot clear a bar line", () => {
    // A second hit just south-west of the foe puts its band over the entry.
    const frame = land(
      0.1,
      {},
      {
        ...from(270, 77),
        hits: [hit({ at: FOE_AT, critical: true }), hit({ at: { x: 300, y: 330 } })],
      },
    );
    const flashes = coloured(painted(VICIOUS, frame), IRON_DARK).filter(
      (m) => m.name === "fillPoints",
    );
    expect(overAny(flashes, bodiesOf(frame))).toEqual([]);
    expect(MARK_UNDER).toBeGreaterThan(0);
  });
});

describe("r+8 and the bar line (#5734)", () => {
  it("no painted point over any body's line, on every frame, from every side", () => {
    const ages = [0.01, 0.1, 0.2, 0.34, 0.45, 0.59];
    const applied = ["bleeding", "crippled", "deep-wound"];
    for (const distance of [40, 77, 200]) {
      for (let degrees = 0; degrees < 360; degrees += 15) {
        for (const id of SEVEN) {
          for (const age of ages) {
            const frame = land(age, { applied, critical: true }, from(degrees, distance));
            expect(overAny(painted(id, frame), bodiesOf(frame))).toEqual([]);
          }
        }
      }
    }
  });

  it("stays under a second hit at melee range in each of eight directions", () => {
    for (let index = 0; index < 8; index += 1) {
      const angle = (index * Math.PI) / 4;
      const second = { x: FOE_AT.x + Math.cos(angle) * 30, y: FOE_AT.y + Math.sin(angle) * 30 };
      for (let degrees = 0; degrees < 360; degrees += 45) {
        for (const id of SEVEN) {
          const frame = land(
            0.1,
            {},
            {
              ...from(degrees),
              hits: [
                hit({
                  at: FOE_AT,
                  applied: ["bleeding", "crippled", "deep-wound"],
                  critical: true,
                }),
                hit({ at: second, applied: ["deep-wound"], critical: true }),
              ],
            },
          );
          expect(overAny(painted(id, frame), bodiesOf(frame))).toEqual([]);
        }
      }
    }
  });
});

describe("the acceptance criteria (#5734)", () => {
  it("the cut spear's bite reads apart from Assassin A's notch at 1 px/u", () => {
    // A cut facing near the arc's edge, Paragon north-west, where neither chip meets the band.
    const frameAt = (age: number): ImpactFrame => land(age, {}, { ...from(226, 40), seed: 77 });
    for (const age of [0.05, 0.2, 0.34]) {
      const frame = frameAt(age);
      const target = firstHit(frame);
      const way = keptWay(recorder(), frame, target);
      const entry = entryOf(target, way, false);
      expect(standLength(entry, way, bodiesOf(frame))).toBe(0);
      const bite = painted(BARBED, frame);
      expect(wood(bite)).toEqual([]);
      // No charcoal fill in the bite.
      expect(coloured(bite, SHADOW)).toEqual([]);
      // Two separate iron-over-steel chips, at least 1.4 px wide, reaching 8 px back, diverging.
      const iron = chips(bite);
      expect(iron).toHaveLength(2);
      const steel = coloured(bite, STEEL).filter((m) => m.width >= 1.4);
      expect(steel).toHaveLength(2);
      const ends = iron.map((m) => m.points.at(-1) ?? entry);
      const back = { x: -way.x, y: -way.y };
      // Each chip runs back along -d, 8 px or more from the entry.
      for (const end of ends) {
        const reach = (end.x - entry.x) * back.x + (end.y - entry.y) * back.y;
        expect(reach).toBeGreaterThan(0);
        expect(Math.hypot(end.x - entry.x, end.y - entry.y)).toBeGreaterThanOrEqual(8 - 1e-6);
      }
      const [a, b] = ends as [Point, Point];
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(4);
      // The dot is the only mark at the entry.
      const atEntry = bite.filter((m) =>
        m.points.some((p) => Math.hypot(p.x - entry.x, p.y - entry.y) < 2.5),
      );
      expect(atEntry).toEqual(dots(bite));
      // The notch at the same place uses no iron-over-steel chip and is at most 3 px deep at the rim.
      const notchLand: Landing = { at: entry, angle: Math.atan2(back.y, back.x) };
      const notch = notchOf(notchLand);
      const depth = Math.max(
        ...notch.map((p) => (p.x - entry.x) * back.x + (p.y - entry.y) * back.y),
      );
      expect(depth).toBeLessThanOrEqual(3 + 1e-9);
    }
  });

  it("the standing spear is cut on 20% to 30% of facings, on one arc round due north", () => {
    for (const distance of [40, 77]) {
      const cut: boolean[] = [];
      for (let degrees = 0; degrees < 360; degrees += 1) {
        const frame = land(0.1, { tall: CASTER_TALL }, from(degrees, distance));
        const target = firstHit(frame);
        const way = keptWay(recorder(), frame, target);
        cut.push(standLength(entryOf(target, way, false), way, bodiesOf(frame)) === 0);
      }
      const share = cut.filter(Boolean).length / 360;
      expect(share).toBeGreaterThanOrEqual(0.2);
      expect(share).toBeLessThanOrEqual(0.3);
      expect(cut[270]).toBe(true);
      expect(cut[90]).toBe(false);
      // Contiguous round 270: one run of cut facings.
      let changes = 0;
      for (let degrees = 0; degrees < 360; degrees += 1) {
        if (cut[degrees] !== cut[(degrees + 1) % 360]) {
          changes += 1;
        }
      }
      expect(changes).toBe(2);
      expect(cut[90 + 0]).toBe(false);
    }
  });

  it("shows the whole spear due south", () => {
    const frame = land(0.1, {}, from(90));
    const target = firstHit(frame);
    const way = keptWay(recorder(), frame, target);
    expect(standLength(entryOf(target, way, false), way, bodiesOf(frame))).toBe(SHOWING);
  });
});
