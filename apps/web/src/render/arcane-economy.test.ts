import { describe, expect, it } from "vitest";
import { ARCANE_MOTE, ARCANE_PINK, ARCANE_PLUM } from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  nearCaster,
  onBody,
  strike,
  type Mark,
} from "./signatures/test-support.js";

const SIGNETS = [
  "mesmer.signet-of-humility",
  "mesmer.hex-eater-signet",
  "mesmer.ether-signet",
  "mesmer.signet-of-recall",
] as const;

/** The five purses, by skill and status, in the order their statuses sort. */
const PURSES = [
  ["mesmer.auspicious-incantation", "auspicious-incantation"],
  ["mesmer.channeling", "channeling"],
  ["mesmer.lyssas-aura", "lyssas-aura"],
  ["mesmer.mantra-of-recall", "mantra-of-recall"],
  ["mesmer.signet-of-recall", "signet-of-recall"],
] as const;

const HEXES = [
  ["mesmer.ether-lord", "ether-lord"],
  ["mesmer.ether-phantom", "ether-phantom"],
  ["mesmer.spirit-of-failure", "spirit-of-failure"],
  ["mesmer.spirit-shackles", "spirit-shackles"],
] as const;

const TWELVE = [
  ...SIGNETS,
  "mesmer.channeling",
  "mesmer.lyssas-aura",
  "mesmer.auspicious-incantation",
  "mesmer.mantra-of-recall",
  ...HEXES.map(([id]) => id),
] as const;

const ENERGY_ONLY = [
  "mesmer.signet-of-recall",
  "mesmer.channeling",
  "mesmer.auspicious-incantation",
  "mesmer.mantra-of-recall",
  "mesmer.spirit-of-failure",
];
const LOSS_HITS = ["mesmer.ether-phantom", "mesmer.spirit-shackles"];
const EMPTY_TARGET = ["mesmer.signet-of-humility", "mesmer.hex-eater-signet"];
const ON_BODY = [...PURSES.map(([id]) => id), ...HEXES.map(([id]) => id)];
/** The impacts that draw only at their caster's hand, head or chest. */
const AT_CASTER = TWELVE.filter((id) => id !== "mesmer.lyssas-aura" && !LOSS_HITS.includes(id));

/** The caster's top in `strike`'s frame: its feet at 281, its hand three quarters up at 260. */
const CASTER_TOP = 281 - (281 - 260) / 0.75;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function air(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => {
    end.paint(painter, frame, t);
  });
}

/** Energy motes drawn (a flying mote's or a tiny one's lilac square). */
function motes(drawn: readonly Mark[]): number {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE).length;
}

/** A crack's shards: lilac triangles. */
function shards(drawn: readonly Mark[]): number {
  return drawn.filter((mark) => mark.name === "fillTriangle").length;
}

/** `statusId`'s look worn at `clock` on the test body, wearing `wornIds`. */
function wearing(statusId: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { statusId, worn: [statusId], ...at });
}

/** A strike that only gave its caster Energy: a status's own message. */
function paid(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { hits: [], energy: true, ...at });
}

/** A cast message: the marked foe or Mesmer, no Energy, nothing lost. */
function castMessage(at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(0.3, {
    hits: [hit({ damage: 0, marked: true })],
    energy: false,
    ...at,
  });
}

describe("the economy's table (#5466)", () => {
  it.each(TWELVE)("%s has the hooks of its row and no other", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast !== undefined, "cast").toBe(
      (SIGNETS as readonly string[]).includes(id) || id === "mesmer.ether-lord",
    );
    expect(signature?.onBody !== undefined, "onBody").toBe(
      (ON_BODY as readonly string[]).includes(id),
    );
    expect(signature?.impact !== undefined, "impact").toBe(id !== "mesmer.lyssas-aura");
    expect(signature?.impact?.energyOnly === true, "energyOnly").toBe(ENERGY_ONLY.includes(id));
    expect(signature?.impact?.energyLossHits === true, "energyLossHits").toBe(
      LOSS_HITS.includes(id),
    );
    expect(signature?.impact?.emptyTarget === true, "emptyTarget").toBe(EMPTY_TARGET.includes(id));
    expect(signature?.impact?.removalHits === true, "removalHits").toBe(
      id === "mesmer.hex-eater-signet",
    );
  });

  it("maps every purse and hex status to its skill, and both halves of Ether Lord to it", () => {
    for (const [id, statusId] of [...PURSES, ...HEXES]) {
      expect(onBodyOf(statusId)?.skillId).toBe(id);
    }
    expect(onBodyOf("ether-lord-regeneration")?.skillId).toBe("mesmer.ether-lord");
  });
});

describe("the purses (#5466)", () => {
  it("puts something of its own behind each purse's glass, two of them gold edged", () => {
    const looks = PURSES.map(([id, statusId]) => worn(id, wearing(statusId, 12)));
    expect(new Set(looks.map((look) => JSON.stringify(look))).size).toBe(PURSES.length);
    const gold = PURSES.filter((_, index) =>
      looks[index]?.some((mark) => mark.colour === ELITE_GOLD),
    ).map(([id]) => id);
    expect(gold).toEqual(["mesmer.lyssas-aura", "mesmer.mantra-of-recall"]);
    // Mantra of Recall's twenty-two and Signet of Recall's nineteen (with its trickle-free leak's one mote).
    expect(motes(worn("mesmer.mantra-of-recall", wearing("mantra-of-recall", 12)))).toBe(22);
    expect(motes(worn("mesmer.signet-of-recall", wearing("signet-of-recall", 12.5)))).toBe(20);
  });

  it("lays two to five purses side by side in worn order, inside r", () => {
    for (let count = 2; count <= PURSES.length; count += 1) {
      const row = PURSES.slice(0, count);
      const ids = row.map(([, statusId]) => statusId);
      const centres = row.map(([id, statusId]) => {
        const drawn = worn(id, onBody(12, { statusId, worn: ids }));
        const glass = drawn.find(
          (mark) => mark.colour === ARCANE_PLUM && mark.name === "fillPoints",
        );
        for (const point of drawn.flatMap((mark) => mark.points)) {
          if (Math.abs(point.y - 293) < 6) {
            expect(Math.abs(point.x - 200), `${String(count)} ${statusId}`).toBeLessThanOrEqual(14);
          }
        }
        const xs = glass?.points.map((point) => point.x) ?? [];
        return (Math.min(...xs) + Math.max(...xs)) / 2;
      });
      expect([...centres].sort((a, b) => a - b)).toEqual(centres);
      expect(new Set(centres).size).toBe(count);
    }
  });

  it("cracks the Recalls at any end, Auspicious only spent, and fades Channeling and Lyssa's", () => {
    const cracks: Record<string, readonly [boolean, boolean]> = {
      "mesmer.mantra-of-recall": [true, true],
      "mesmer.signet-of-recall": [true, true],
      "mesmer.auspicious-incantation": [true, false],
      "mesmer.channeling": [false, false],
      "mesmer.lyssas-aura": [false, false],
    };
    for (const [id, statusId] of PURSES) {
      const early = ended(id, wearing(statusId, 12), 0.5);
      const onTime = ended(id, wearing(statusId, 15.95), 0.5);
      expect([shards(early) > 0, shards(onTime) > 0], id).toEqual(cracks[id]);
      expect(onTime.length).toBeGreaterThan(0);
      // The crack flashes pink once; the fade never does.
      expect(
        ended(id, wearing(statusId, 12), 0.05).some((mark) => mark.colour === ARCANE_PINK),
      ).toBe(cracks[id]?.[0]);
    }
  });

  it("flashes Lyssa's purse for 250 ms after a renew, and no other purse", () => {
    for (const [id, statusId] of PURSES) {
      const plain = JSON.stringify(worn(id, wearing(statusId, 13)));
      const renewed = JSON.stringify(worn(id, wearing(statusId, 13, { renewedAt: 12.9 })));
      expect(renewed !== plain, id).toBe(id === "mesmer.lyssas-aura");
      expect(JSON.stringify(worn(id, wearing(statusId, 13, { renewedAt: 12.7 })))).toBe(plain);
    }
  });

  it.each(PURSES)(
    "%s grows from a sliver, stands still under reduced motion, and keeps under r+8",
    (id, statusId) => {
      const still = (clock: number): Mark[] =>
        worn(id, wearing(statusId, clock, { reducedMotion: true }));
      expect(still(10.05)).toEqual(still(14));
      expect(worn(id, wearing(statusId, 16))).toEqual([]);
      expect(worn(id, wearing(statusId, 10.02)).length).toBeLessThanOrEqual(
        worn(id, wearing(statusId, 12)).length,
      );
      expect(JSON.stringify(worn(id, wearing(statusId, 10.02)))).not.toBe(
        JSON.stringify(worn(id, wearing(statusId, 12))),
      );
      for (const tall of [14, 42]) {
        const drawn = [
          ...[10.1, 11, 12.3, 15].flatMap((clock) => worn(id, wearing(statusId, clock, { tall }))),
          ...[0.1, 0.5, 0.9].flatMap((t) => ended(id, wearing(statusId, 12, { tall }), t)),
        ];
        for (const point of drawn.flatMap((mark) => mark.points)) {
          expect(point.y, `${id} ${String(tall)}`).toBeGreaterThanOrEqual(300 - tall - 8);
        }
      }
    },
  );
});

describe("the ether hexes worn (#5466)", () => {
  it("draws a glyph of its own in each pane", () => {
    const looks = HEXES.map(([id, statusId]) => JSON.stringify(worn(id, wearing(statusId, 12))));
    expect(new Set(looks).size).toBe(HEXES.length);
  });

  it("tells Ether Lord's halves apart: the crown pane on the foe, the bare trickle on the Mesmer", () => {
    const id = "mesmer.ether-lord";
    const foe = worn(id, wearing("ether-lord", 12.5));
    const mesmer = worn(id, wearing("ether-lord-regeneration", 12.5));
    expect(motes(mesmer)).toBe(1);
    expect(mesmer.every((mark) => mark.name !== "strokePoints")).toBe(true);
    expect(foe.length).toBeGreaterThan(mesmer.length);
    // Its ends: the foe's pane dissolves, the Mesmer's last mote goes in.
    expect(motes(ended(id, wearing("ether-lord-regeneration", 12), 0.5))).toBe(1);
    expect(ended(id, wearing("ether-lord", 12), 0.5)).not.toEqual(
      ended(id, wearing("ether-lord-regeneration", 12), 0.5),
    );
  });

  it("leaks a mote off the foe under Ether Lord and Phantom, standing faded under reduced motion", () => {
    for (const [id, statusId] of HEXES) {
      const leaks = id === "mesmer.ether-lord" || id === "mesmer.ether-phantom";
      expect(motes(worn(id, wearing(statusId, 12.5))), id).toBe(leaks ? 1 : 0);
      const still = (clock: number): Mark[] =>
        worn(id, wearing(statusId, clock, { reducedMotion: true }));
      expect(motes(still(12.5)), id).toBe(leaks ? 1 : 0);
      expect(still(10.05)).toEqual(still(14));
    }
  });

  it.each(HEXES)("%s keeps under r+8, worn and ending", (id, statusId) => {
    for (const tall of [14, 42]) {
      const drawn = [
        ...[10.1, 11.3, 12.9].flatMap((clock) => worn(id, wearing(statusId, clock, { tall }))),
        ...[0.1, 0.5, 0.9].flatMap((t) => ended(id, wearing(statusId, 12, { tall }), t)),
      ];
      for (const point of drawn.flatMap((mark) => mark.points)) {
        expect(point.y, `${id} ${String(tall)}`).toBeGreaterThanOrEqual(300 - tall - 8);
      }
    }
  });
});

describe("the economy's pays (#5466)", () => {
  it("pays out only with energy, a fixed count each", () => {
    const counts: Record<string, number> = {
      "mesmer.mantra-of-recall": 22,
      "mesmer.signet-of-recall": 19,
      "mesmer.auspicious-incantation": 9,
      "mesmer.channeling": 3,
      "mesmer.spirit-of-failure": 3,
    };
    for (const [id, count] of Object.entries(counts)) {
      expect(air(id, paid(0.2, { energy: false })), id).toEqual([]);
      expect(motes(air(id, paid(0.25))), id).toBe(count);
    }
  });

  it("gathers Ether Signet's eighteen with energy, and only fades the seal without", () => {
    const id = "mesmer.ether-signet";
    expect(motes(air(id, paid(0.12)))).toBe(18);
    const empty = air(id, paid(0.2, { energy: false }));
    expect(motes(empty)).toBe(0);
    expect(empty.length).toBeGreaterThan(0);
    expect(air(id, paid(0.45, { energy: false })).length).toBe(empty.length);
    expect(air(id, paid(0.55, { energy: false }))).toEqual([]);
  });

  it.each([
    "mesmer.signet-of-recall",
    "mesmer.channeling",
    "mesmer.auspicious-incantation",
    "mesmer.mantra-of-recall",
    "mesmer.ether-lord",
    "mesmer.ether-phantom",
    "mesmer.spirit-of-failure",
    "mesmer.spirit-shackles",
  ])("%s draws nothing for its cast message", (id) => {
    expect(air(id, castMessage())).toEqual([]);
    expect(air(id, castMessage({ reducedMotion: true }))).toEqual([]);
  });

  it("threads Humility to the foe's hand slot whether or not it took an elite", () => {
    const id = "mesmer.signet-of-humility";
    const drawn = air(id, strike(0.05, { hits: [hit({ damage: 0, targeted: true })] }));
    expect(drawn.length).toBeGreaterThan(0);
    expect(motes(drawn)).toBe(0);
    expect(air(id, strike(0.05, { hits: [] }))).toEqual([]);
  });

  it("lifts three motes per hex off each ally Hex Eater touched, only with energy", () => {
    const id = "mesmer.hex-eater-signet";
    const touched = hit({ damage: 0, targeted: true, removed: 1, removedHexes: 1 });
    const beside = hit({ at: { x: 330, y: 300 }, damage: 0, removed: 2, removedHexes: 2 });
    expect(motes(air(id, strike(0.25, { hits: [touched, beside], energy: true })))).toBe(9);
    expect(motes(air(id, strike(0.25, { hits: [touched, beside], energy: false })))).toBe(0);
    // Nothing to lift: the thread arrives and nothing pays.
    const bare = air(
      id,
      strike(0.05, { hits: [hit({ damage: 0, targeted: true })], energy: false }),
    );
    expect(bare.length).toBeGreaterThan(0);
    expect(motes(bare)).toBe(0);
  });

  it("sheds Ether Lord's eight off the Mesmer only when the cast took its Energy", () => {
    const id = "mesmer.ether-lord";
    const lord = (casterLost: boolean): ImpactFrame =>
      strike(0.1, { hits: [hit({ damage: 0, marked: true })], casterLost });
    expect(motes(air(id, lord(true)))).toBe(8);
    expect(air(id, lord(false))).toEqual([]);
  });

  it("drops a foe's Energy for Phantom and Shackles only on a hit that lost some", () => {
    for (const [id, count] of [
      ["mesmer.ether-phantom", 4],
      ["mesmer.spirit-shackles", 5],
    ] as const) {
      expect(motes(air(id, strike(0.1, { hits: [hit({ damage: 0, energyLost: 1 })] }))), id).toBe(
        count,
      );
      expect(air(id, strike(0.1, { hits: [hit({ damage: 0, energyLost: 0 })] }))).toEqual([]);
    }
  });

  it.each(AT_CASTER)(
    "%s keeps to its caster's bounds, under r+8, still under reduced motion",
    (id) => {
      const art = impactOf(id);
      expect(art.casterBounds !== undefined).toBe(true);
      const at = { x: 200, y: 281 };
      for (const age of [0.05, 0.2, 0.32, 0.42, 0.55]) {
        for (const reducedMotion of [false, true]) {
          const frames = [
            paid(age, { reducedMotion }),
            paid(age, { reducedMotion, energy: false }),
            strike(age, {
              reducedMotion,
              energy: true,
              casterLost: true,
              hits: [
                hit({ at, tall: 28, damage: 0, targeted: true, marked: true, removedHexes: 1 }),
              ],
            }),
          ];
          for (const frame of frames) {
            expect(nearCaster(art, frame, 60).outside).toEqual([]);
            for (const point of air(id, frame).flatMap((mark) => mark.points)) {
              if (Math.abs(point.x - 200) <= 14) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(CASTER_TOP - 8);
              }
            }
          }
        }
      }
      for (const frame of [paid, (age: number) => paid(age, { energy: false })]) {
        expect(air(id, { ...frame(0.12), reducedMotion: true })).toEqual(
          air(id, { ...frame(0.02), reducedMotion: true }),
        );
      }
    },
  );
});
