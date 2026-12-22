import { describe, expect, it } from "vitest";
import type { CreatureLook } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import type { ImpactFrame, Point, SignaturePainter } from "./skill-signatures.js";
import { flakesFor, paintSpiritGround, PILE_CAP, type SpiritFrame } from "./spirit-bindings.js";
import {
  columnHigh,
  HEADROOM,
  lidUrn,
  lineOf,
  mend,
  MEND_CHEST,
  mendRun,
  mendThread,
  rainHeadroom,
  type RainBody,
  type RainUrn,
  THREAD_OUT,
  THREAD_SHORT,
} from "./spirit-mend-vocab.js";
import {
  lidUrnOf,
  lifeBurstOf,
  lifeRainBounds,
  lifeUrnBounds,
  MEND_PULSE,
  MEND_SECONDS,
  paintLifeRain,
  paymentCrumble,
  pulseCasterBounds,
  RAIN_SECONDS,
  rainLow,
  spiritMendsOf,
  TALLEST_BODY,
} from "./spirit-menders.js";
import {
  ASH,
  ASH_DARK,
  IRON,
  IRON_LIT,
  paintStance,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  SPIRIT_KINDS,
  spiritKind,
} from "./spirit-vocab.js";
import { seeded } from "./dark-strikes.js";

const MENDERS = {
  "ritualist.recuperation": { stance: "aura", mark: "the ladder" },
  "ritualist.life": { stance: "urn", mark: "the hourglass", lid: true },
  "ritualist.preservation": { stance: "shot", mark: "the drop" },
  "ritualist.rejuvenation": { stance: "aura", mark: "the pulse" },
  "ritualist.recovery": { stance: "aura", mark: "the taper" },
} as const;

const BOARD_A = {
  "ritualist.pain": { stance: "shot", mark: "one shard" },
  "ritualist.anguish": { stance: "shot", mark: "two shards" },
  "ritualist.shadowsong": { stance: "shot", mark: "the shut eye" },
  "ritualist.dissonance": { stance: "shot", mark: "the broken chord" },
  "ritualist.disenchantment": { stance: "shot", mark: "the torn ring" },
  "ritualist.wanderlust": { stance: "shot", mark: "the pin" },
  "ritualist.shelter": { stance: "aura", mark: "the roof" },
  "ritualist.union": { stance: "aura", mark: "the two links" },
  "ritualist.displacement": { stance: "aura", mark: "the shifted bars" },
  "ritualist.earthbind": { stance: "aura", mark: "the anchor" },
  "ritualist.soothing": { stance: "aura", mark: "the lull" },
  "ritualist.restoration": { stance: "urn", mark: "the urn" },
} as const;

/** The bodies the line is held over (#5570): a player, a binding spirit flat and standing, a rat, the tallest. */
const TALLS = {
  player: 14 * (28 / 12),
  "spirit disc": 12.5,
  "spirit figure": 30,
  "short creature": 7,
  tallest: TALLEST_BODY,
} as const;

function spirit(at: Partial<SpiritFrame> = {}): SpiritFrame {
  return {
    at: { x: 300, y: 300 },
    facing: 0,
    tall: 30,
    bob: 0,
    skillId: "ritualist.life",
    pile: 0,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

const isStroke = (mark: Mark): boolean =>
  mark.name === "strokePoints" || mark.name === "lineBetween" || mark.name === "strokeCircle";

/** The highest any of `seen` reaches, world y: a stroke's half width counted. */
function topOf(seen: readonly Mark[]): number {
  return Math.min(
    ...seen.flatMap((mark) => mark.points.map((p) => p.y - (isStroke(mark) ? mark.width / 2 : 0))),
  );
}

function inside(box: Box, seen: readonly Mark[]): boolean {
  return seen.every((mark) =>
    mark.points.every((p: Point) => {
      const w = isStroke(mark) ? mark.width / 2 : 0;
      return (
        p.x - w >= box.left && p.x + w <= box.right && p.y - w >= box.top && p.y + w <= box.bottom
      );
    }),
  );
}

function union(...boxes: Box[]): Box {
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    top: Math.min(...boxes.map((box) => box.top)),
    right: Math.max(...boxes.map((box) => box.right)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

const visible = (seen: readonly Mark[]): Mark[] => seen.filter((mark) => mark.alpha > 0.001);

function pulse(frame: ImpactFrame): { ground: Mark[]; air: Mark[] } {
  return {
    ground: visible(marks((p) => MEND_PULSE.paintGround(p, frame))),
    air: visible(marks((p) => MEND_PULSE.paintAir(p, frame))),
  };
}

const healed = (at: Partial<Parameters<typeof hit>[0]> = {}) =>
  hit({ healed: 1, damage: 0, ...at });

describe("the menders' kinds (#5570)", () => {
  it("maps each of the five to its stance and mark, and leaves board A's twelve as they were", () => {
    for (const [id, kind] of Object.entries(MENDERS)) {
      expect(spiritKind(id), id).toEqual(kind);
    }
    for (const [id, kind] of Object.entries(BOARD_A)) {
      expect(SPIRIT_KINDS[id], id).toEqual(kind);
    }
    // The whole table, board F's channelers with it, is spirit-channel.test.ts's (#5635).
    expect(Object.keys(SPIRIT_KINDS)).toEqual(
      expect.arrayContaining([...Object.keys(BOARD_A), ...Object.keys(MENDERS)]),
    );
  });

  it("stands Life's urn shut under its iron lid, no green at the mouth; Restoration's open", () => {
    const ground = (skillId: string): Mark[] =>
      marks((p) => paintSpiritGround(p, spirit({ skillId })));
    const life = ground("ritualist.life");
    const restoration = ground("ritualist.restoration");
    // The lid: its lit ring and knob over the urn's own lip.
    const lit = (seen: readonly Mark[]): number =>
      seen.filter((mark) => mark.colour === IRON_LIT).length;
    expect(lit(life)).toBe(lit(restoration) + 2);
    // The lid's disc, the last iron fill before a lit ring: drawn after the mouth, it covers its green.
    const lid = life.reduce(
      (last, mark, index) =>
        mark.colour === IRON &&
        mark.name === "fillPoints" &&
        life[index + 1]?.colour === IRON_LIT &&
        life[index + 1]?.name === "strokePoints"
          ? index
          : last,
      -1,
    );
    expect(lid).toBeGreaterThan(0);
    const mouth = life.filter((mark) => mark.colour === SPIRIT_GREEN);
    expect(mouth.length).toBeGreaterThan(0);
    expect(mouth.every((green) => life.indexOf(green) < lid)).toBe(true);
    const disc = life[lid];
    expect(disc).toBeDefined();
    const xs = disc?.points.map((p) => p.x) ?? [];
    const ys = disc?.points.map((p) => p.y) ?? [];
    for (const green of mouth) {
      for (const p of green.points) {
        expect(p.x).toBeGreaterThanOrEqual(Math.min(...xs) - 0.01);
        expect(p.x).toBeLessThanOrEqual(Math.max(...xs) + 0.01);
        expect(p.y).toBeGreaterThanOrEqual(Math.min(...ys) - 0.01);
        expect(p.y).toBeLessThanOrEqual(Math.max(...ys) + 0.01);
      }
    }
  });

  it("gives the five board A's bind, and only Preservation and Rejuvenation the pulse", () => {
    for (const id of Object.keys(MENDERS)) {
      const art = RITUALIST_SIGNATURES[id];
      expect(art?.cast, id).toBe(RITUALIST_SIGNATURES["ritualist.shelter"]?.cast);
      const threads = id === "ritualist.preservation" || id === "ritualist.rejuvenation";
      expect(art?.impact, id).toBe(threads ? MEND_PULSE : undefined);
    }
  });
});

describe("the pulse (#5570)", () => {
  const ally = { x: 300, y: 300 };
  const feet = { x: 230, y: 290 };
  const frame = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, {
      at: ally,
      caster: { x: feet.x, y: feet.y - 9 },
      casterFeet: feet,
      hits: [healed({ at: ally })],
      ...at,
    });

  it("runs the thread from the spirit's feet and climbs the mend on a healed hit", () => {
    expect(MEND_PULSE.life(frame(0))).toBe(MEND_SECONDS);
    const { ground, air } = pulse(frame(0.5));
    const under = ground.find((mark) => mark.colour === ASH_DARK && mark.name === "lineBetween");
    const start = under?.points[0];
    const d = Math.hypot(ally.x - feet.x, ally.y - feet.y);
    expect(start?.x).toBeCloseTo(feet.x + ((ally.x - feet.x) / d) * THREAD_OUT);
    expect(start?.y).toBeCloseTo(feet.y + ((ally.y - feet.y) / d) * THREAD_OUT);
    // Arrived: the head is the core, short of the ally's feet.
    const head = ground.find((mark) => mark.colour === SPIRIT_CORE);
    expect(head).toBeDefined();
    const [left] = head?.points ?? [];
    expect(Math.hypot((left?.x ?? 0) + 2.4 - ally.x, (left?.y ?? 0) - ally.y)).toBeCloseTo(
      THREAD_SHORT,
    );
    expect(air.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
    expect(air.some((mark) => mark.colour === SPIRIT_GREEN)).toBe(true);
  });

  it("draws nothing and lives 0 with no healed hit", () => {
    const hurt = frame(0.3, { hits: [hit({ damage: 1 })] });
    expect(MEND_PULSE.life(hurt)).toBe(0);
    expect(pulse(hurt)).toEqual({ ground: [], air: [] });
    const full = frame(0.3, { hits: [] });
    expect(MEND_PULSE.life(full)).toBe(0);
    expect(pulse(full)).toEqual({ ground: [], air: [] });
  });

  it("climbs the mend alone at the ally when its spirit is not drawn", () => {
    const gone = frame(0.3, { caster: undefined, casterFeet: undefined });
    const { ground, air } = pulse(gone);
    expect(ground).toEqual([]);
    expect(air.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
  });

  it("threads each healed ally of the message, and only those", () => {
    const two = frame(0.5, {
      hits: [
        healed({ at: ally }),
        healed({ at: { x: 340, y: 330 } }),
        hit({ at: { x: 260, y: 340 } }),
      ],
    });
    const unders = pulse(two).ground.filter(
      (mark) => mark.colour === ASH_DARK && mark.name === "lineBetween",
    );
    expect(unders).toHaveLength(2);
  });

  it("draws the same pulse for any heal: no amount drives it", () => {
    const small = frame(0.4, { hits: [healed({ at: ally, healedFor: 8.6 })] });
    const big = frame(0.4, { hits: [healed({ at: ally, healedFor: 94 })] });
    expect(pulse(small)).toEqual(pulse(big));
  });

  it("holds the thread's spirit end and stance in casterBounds, and all of it in the two boxes", () => {
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const from = { x: ally.x + Math.cos(angle) * 70, y: ally.y + Math.sin(angle) * 70 };
      const hand = { x: from.x, y: from.y - 0.75 * 12.5 };
      const box = pulseCasterBounds(hand);
      const near = marks((p) => {
        paintStance(p, "shot", from, { x: Math.cos(angle), y: Math.sin(angle) });
        paintStance(p, "aura", from, { x: 1, y: 0 });
      });
      expect(inside(box, near)).toBe(true);
      for (const age of [0.05, 0.2, 0.35, 0.5]) {
        const at = frame(age, { caster: hand, casterFeet: from });
        const { ground, air } = pulse(at);
        const start = ground.filter((mark) =>
          mark.points.every((p) => Math.hypot(p.x - from.x, p.y - from.y) < 20),
        );
        expect(start.length).toBeGreaterThan(0);
        expect(inside(box, start)).toBe(true);
        const all = union(MEND_PULSE.bounds(ally.x, ally.y, 14), box);
        expect(inside(all, [...ground, ...air])).toBe(true);
      }
    }
  });

  it("holds still under reduced motion: the thread whole, the mend full, for the pulse", () => {
    const still = (age: number) => pulse(frame(age, { reducedMotion: true }));
    expect(still(0.05)).toEqual(still(0.5));
    const { ground, air } = still(0.05);
    expect(ground.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
    const top = Math.min(
      ...air
        .filter((mark) => mark.colour === SPIRIT_CORE && mark.name === "fillCircle")
        .map((mark) => mark.points[1]?.y ?? 0),
    );
    expect(top).toBeLessThan(ally.y - 28 * MEND_CHEST + 6);
    expect(pulse(frame(MEND_SECONDS, { reducedMotion: true }))).toEqual({ ground: [], air: [] });
  });
});

describe("the mend and the thread under the line (#5570)", () => {
  it.each(Object.entries(TALLS))(
    "keeps the mend on a %s under its line, topping out at the chest",
    (_, tall) => {
      const at = { x: 300, y: 300 };
      for (const t of [0.1, 0.3, 0.6, 0.9, 1]) {
        const seen = marks((p) => mend(p, at, tall, t, seeded(3)));
        expect(topOf(seen)).toBeGreaterThanOrEqual(lineOf(at, tall) - 0.01);
        // The climb's head: at most 0.6 of tall over the feet.
        const core = seen.filter(
          (mark) => mark.colour === SPIRIT_CORE && mark.name === "fillCircle",
        );
        for (const disc of core) {
          const centre = ((disc.points[2]?.y ?? 0) + (disc.points[3]?.y ?? 0)) / 2;
          expect(centre).toBeGreaterThanOrEqual(at.y - tall * MEND_CHEST - 0.01);
        }
      }
    },
  );

  it.each(Object.entries(TALLS))(
    "lays the thread to a %s on the ground and holds its mend under the line",
    (_, tall) => {
      const from = { x: 200, y: 300 };
      const to = { x: 300, y: 300 };
      for (const t of [0.2, 0.6, 1]) {
        const ground = marks((p) => mendRun(p, from, to, t, seeded(4)));
        // Every point of the run is within a flake of the ground line it runs along.
        expect(topOf(ground)).toBeGreaterThan(300 - 6);
        const both = marks((p) => mendThread(p, p, from, to, tall, t, seeded(4)));
        expect(topOf(both)).toBeGreaterThanOrEqual(lineOf(to, tall) - 0.01);
      }
    },
  );

  it("starts the thread where `fromOut` says and leaves the mend off with `climb: false` (#5618)", () => {
    const from = { x: 200, y: 300 };
    const to = { x: 300, y: 300 };
    const thread = (options?: { fromOut?: number; climb?: boolean }) =>
      marks((p) => mendThread(p, p, from, to, 28, 0.9, seeded(4), 1, options));
    expect(thread()).toEqual(thread({ fromOut: THREAD_OUT, climb: true }));
    const start = (all: ReturnType<typeof thread>) =>
      all.find((mark) => mark.name === "lineBetween" && mark.colour === ASH_DARK)?.points[0]?.x;
    expect(start(thread({ fromOut: 15.4 }))).toBeCloseTo(215.4);
    const green = (all: ReturnType<typeof thread>) =>
      all.some((mark) => mark.colour === SPIRIT_GREEN);
    expect(green(thread())).toBe(true);
    expect(green(thread({ climb: false }))).toBe(false);
  });

  it.each(Object.entries(TALLS))(
    "keeps Life's lid on a %s's urn under its line, shut or lifting",
    (_, tall) => {
      const b = { x: 300, y: 300 };
      for (const lift of [0, 0.3, 0.7, 1]) {
        const seen = marks((p) => lidUrn(p, b, lift, { x: 1, y: 0 }, tall));
        expect(topOf(seen)).toBeGreaterThanOrEqual(lineOf(b, tall) - 0.01);
      }
    },
  );
});

describe("Life's rain (#5570)", () => {
  const message = (
    skillId: string,
    events: CombatMessage["events"],
    caster = "rit",
  ): CombatMessage => ({
    casterSessionId: caster,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const heal = (targetId: string): CombatMessage["events"][number] => ({
    kind: "heal",
    targetId,
    amount: 116,
  });

  it("reads the owner and the healed off Life's end, nothing off Restoration's or another skill's", () => {
    expect(lifeBurstOf(message("ritualist.life", [heal("a"), heal("b")]))).toEqual({
      ownerId: "rit",
      healed: ["a", "b"],
    });
    expect(lifeBurstOf(message("ritualist.life", []))).toBeUndefined();
    expect(lifeBurstOf(message("ritualist.restoration", [heal("a")]))).toBeUndefined();
    expect(lifeBurstOf(message("monk.heal-other", [heal("a")]))).toBeUndefined();
  });

  it("finds the just-left Life by owner and skill, ignoring another owner's, a Restoration, two at once", () => {
    const body = (id: string, ownerId: string, creatureSkillId: string) => ({
      id,
      ownerId,
      creatureSkillId,
    });
    const life = body("l1", "rit", "ritualist.life");
    const theirs = body("l2", "other", "ritualist.life");
    const restoration = body("r1", "rit", "ritualist.restoration");
    const drawn = body("l3", "rit", "ritualist.life");
    expect(lidUrnOf("rit", [[theirs, restoration, life], [drawn]], new Set())?.id).toBe("l1");
    // The just-left group first: a drawn one is only the answer when none left.
    expect(lidUrnOf("rit", [[theirs, restoration], [drawn]], new Set())?.id).toBe("l3");
    // Two in the first group with any: none, the rain at the healed alone.
    expect(
      lidUrnOf("rit", [[life, body("l4", "rit", "ritualist.life")], [drawn]], new Set()),
    ).toBeUndefined();
    // The same body twice (gone, and on its wind) is one candidate.
    expect(lidUrnOf("rit", [[life, life]], new Set())?.id).toBe("l1");
    // One already opened is not opened again.
    expect(lidUrnOf("rit", [[life], [drawn]], new Set(["l1"]))?.id).toBe("l3");
    expect(lidUrnOf("rit", [[], []], new Set())).toBeUndefined();
  });

  const urnAt: RainUrn = { at: { x: 300, y: 300 }, tall: 30 };
  const rain = (
    source: RainUrn | undefined,
    healedBodies: readonly RainBody[],
    t: number,
    reducedMotion = false,
  ): { ground: Mark[]; air: Mark[] } => {
    const ground: Mark[] = [];
    const air: Mark[] = [];
    const g = marks((gp) => {
      air.push(...marks((ap) => paintLifeRain(gp, ap, source, healedBodies, t, reducedMotion, 7)));
    });
    ground.push(...g);
    return { ground: visible(ground), air: visible(air) };
  };

  it.each(Object.entries(TALLS))(
    "never paints over a %s's line, nor the arc higher over the ground than the shortest body",
    (_, tall) => {
      for (const source of [{ ...urnAt, tall }, urnAt, undefined]) {
        const bodies: RainBody[] = [
          { at: { x: 400, y: 304 }, tall },
          { at: { x: 190, y: 296 }, tall: TALLS.player },
        ];
        const low = rainLow(source, bodies);
        const over = [...(source === undefined ? [] : [source]), ...bodies];
        for (const t of [0.1, 0.3, 0.45, 0.6, 0.8, 0.95]) {
          const { ground, air } = rain(source, bodies, t);
          const seen = [...ground, ...air];
          for (const mark of seen) {
            const w = isStroke(mark) ? mark.width / 2 : 0;
            for (const p of mark.points) {
              // Over a body: under its own line.
              for (const body of over) {
                if (Math.abs(p.x - body.at.x) <= 14) {
                  expect(p.y - w).toBeGreaterThanOrEqual(lineOf(body.at, body.tall) - 0.01);
                }
              }
              // Between, clear of each body's own mend: no higher over the ground line beneath than the
              // shortest body's headroom.
              if (source !== undefined) {
                for (const body of bodies) {
                  const s = (p.x - source.at.x) / (body.at.x - source.at.x);
                  const clear = over.every((other) => Math.abs(p.x - other.at.x) > 26);
                  if (s > 0 && s < 1 && clear) {
                    const groundY = source.at.y + (body.at.y - source.at.y) * s;
                    expect(groundY - (p.y - w)).toBeLessThanOrEqual(low + HEADROOM + 0.01);
                  }
                }
              }
            }
          }
        }
      }
    },
  );

  it("lowers the study's arc and column under the shortest body", () => {
    expect(columnHigh(30, 40)).toBeCloseTo(26);
    expect(columnHigh(30, 7)).toBeLessThanOrEqual(rainHeadroom(7));
    expect(rainLow(urnAt, [{ at: { x: 0, y: 0 }, tall: 7 }])).toBe(7);
  });

  it("lifts the lid, raises the column and climbs the mend on each healed body", () => {
    const bodies: RainBody[] = [
      { at: { x: 380, y: 300 }, tall: 33 },
      { at: { x: 220, y: 310 }, tall: 33 },
    ];
    const early = rain(urnAt, bodies, 0.2);
    expect(early.air.some((mark) => mark.colour === ASH && mark.name === "lineBetween")).toBe(true);
    const late = rain(urnAt, bodies, 0.9);
    const climbs = late.air.filter((mark) => mark.colour === SPIRIT_GREEN);
    // Two risers on each of the two.
    expect(climbs).toHaveLength(4);
    // No urn: no lid and no column, the mend still climbs at each.
    const alone = rain(undefined, bodies, 0.9);
    expect(alone.ground).toEqual([]);
    expect(alone.air.some((mark) => mark.colour === ASH && mark.name === "lineBetween")).toBe(
      false,
    );
    expect(alone.air.filter((mark) => mark.colour === SPIRIT_GREEN)).toHaveLength(4);
  });

  it("culls each healed body's rain on its own box", () => {
    const bodies: RainBody[] = [
      { at: { x: 380, y: 300 }, tall: 33 },
      { at: { x: 2380, y: 300 }, tall: 33 },
    ];
    const view: Box = { left: 0, top: 0, right: 800, bottom: 600 };
    const shown = (box: Box): boolean =>
      box.left < view.right &&
      box.right > view.left &&
      box.top < view.bottom &&
      box.bottom > view.top;
    const air = visible(
      marks((ap) => paintLifeRain(nowhere(), ap, undefined, bodies, 0.9, false, 7, shown)),
    );
    expect(air.filter((mark) => mark.colour === SPIRIT_GREEN)).toHaveLength(2);
    expect(air.every((mark) => mark.points.every((p) => p.x < 800))).toBe(true);
  });

  it("holds everything it paints in the urn's box and each body's", () => {
    const bodies: RainBody[] = [
      { at: { x: 380, y: 260 }, tall: 33 },
      { at: { x: 220, y: 340 }, tall: 7 },
      { at: { x: 310, y: 380 }, tall: TALLEST_BODY },
    ];
    for (const source of [urnAt, undefined]) {
      const low = rainLow(source, bodies);
      const box = union(
        ...(source === undefined ? [] : [lifeUrnBounds(source)]),
        ...bodies.map((body) => lifeRainBounds(source, body, low)),
      );
      for (const t of [0, 0.1, 0.3, 0.5, 0.7, 0.9]) {
        for (const reducedMotion of [false, true]) {
          const { ground, air } = rain(source, bodies, t, reducedMotion);
          expect(inside(box, [...ground, ...air])).toBe(true);
        }
      }
    }
  });

  it("stills under reduced motion: the lid off, no column, no rain, the mend full for one frame", () => {
    const bodies: RainBody[] = [{ at: { x: 380, y: 300 }, tall: 33 }];
    const first = rain(urnAt, bodies, 0, true);
    expect(first.air.some((mark) => mark.colour === SPIRIT_GREEN)).toBe(true);
    expect(first.air.some((mark) => mark.colour === ASH && mark.name === "lineBetween")).toBe(
      false,
    );
    const later = rain(urnAt, bodies, 0.3, true);
    expect(later.air).toEqual([]);
    expect(later).toEqual(rain(urnAt, bodies, 0.9, true));
    // The lid lies off: blown clear of the mouth, to the side.
    const shut = marks((p) => lidUrn(p, urnAt.at, 0, { x: 1, y: 0 }, urnAt.tall));
    expect(later.ground).not.toEqual(visible(shut));
    expect(RAIN_SECONDS).toBe(0.8);
  });

  it("rains the same for a 6 and a 116: the message's amounts are never read", () => {
    const small = lifeBurstOf(
      message("ritualist.life", [{ kind: "heal", targetId: "a", amount: 6 }]),
    );
    const big = lifeBurstOf(
      message("ritualist.life", [{ kind: "heal", targetId: "a", amount: 116 }]),
    );
    expect(small).toEqual(big);
  });
});

describe("the lit mark and the quiet payment (#5570)", () => {
  const looks: Readonly<Record<string, CreatureLook>> = {
    keeper: "binding-spirit",
    rat: "rat",
  };
  const lookOf = (id: string): CreatureLook | undefined => looks[id];
  const pulseOf = (caster: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId: caster,
    cause: "skill",
    skillId: "ritualist.preservation",
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });

  it("names the spirit of a Preservation pulse with a heal, nothing without one or from a player", () => {
    expect(
      spiritMendsOf(pulseOf("keeper", [{ kind: "heal", targetId: "me", amount: 94 }]), lookOf),
    ).toBe("keeper");
    expect(spiritMendsOf(pulseOf("keeper", []), lookOf)).toBeUndefined();
    expect(
      spiritMendsOf(pulseOf("me", [{ kind: "heal", targetId: "them", amount: 94 }]), lookOf),
    ).toBeUndefined();
    expect(
      spiritMendsOf(pulseOf("rat", [{ kind: "heal", targetId: "them", amount: 94 }]), lookOf),
    ).toBeUndefined();
  });

  it("sheds one flake a Rejuvenation payment, whatever the amount, and board A's for any other", () => {
    expect(paymentCrumble("rejuvenation", 9, 0)).toEqual({ flakes: 1, pile: 1 });
    expect(paymentCrumble("rejuvenation", 60, 4)).toEqual({ flakes: 1, pile: 5 });
    expect(paymentCrumble("rejuvenation", 9, PILE_CAP)).toEqual({ flakes: 1, pile: PILE_CAP });
    expect(paymentCrumble("shelter", 51, 0)).toEqual({ flakes: 7, pile: 7 });
    expect(paymentCrumble("shelter", 51, 0).flakes).toBe(flakesFor(51));
    expect(paymentCrumble(undefined, 54, 25)).toEqual({ flakes: 7, pile: PILE_CAP });
  });
});

/** A painter whose marks are thrown away. */
function nowhere(): SignaturePainter {
  let painter: SignaturePainter | undefined;
  marks((p) => {
    painter = p;
  });
  if (painter === undefined) {
    throw new Error("marks never painted");
  }
  return painter;
}
