import { describe, expect, it } from "vitest";
import { ARCANE_MOTE, ARCANE_PINK } from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
} from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";

/** The ten charms and glyphs worn, by skill and status. */
const WORN = [
  ["mesmer.mantra-of-recovery", "mantra-of-recovery"],
  ["mesmer.symbolic-posture", "symbolic-posture"],
  ["mesmer.symbolic-celerity", "symbolic-celerity"],
  ["mesmer.persistence-of-memory", "persistence-of-memory"],
  ["mesmer.keystone-signet", "keystone-signet"],
  ["mesmer.stolen-speed", "stolen-speed"],
  ["mesmer.arcane-languor", "arcane-languor"],
  ["mesmer.echo", "echo"],
  ["mesmer.arcane-echo", "arcane-echo"],
  ["mesmer.symbols-of-inspiration", "symbols-of-inspiration"],
] as const;

/** The eight charms: the worn statuses that are no hex. */
const CHARMS = WORN.filter(
  ([, statusId]) => statusId !== "stolen-speed" && statusId !== "arcane-languor",
);

const THIRTEEN = [
  ...WORN.map(([id]) => id),
  "mesmer.psychic-instability",
  "mesmer.power-return",
  "mesmer.arcane-mimicry",
] as const;

const IMPACTS = ["mesmer.keystone-signet", "mesmer.psychic-instability", "mesmer.power-return"];
const NO_CAST = ["mesmer.mantra-of-recovery", "mesmer.symbolic-posture"];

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

/** `statusId`'s look worn at `clock` on the test body, alone. */
function wearing(statusId: string, clock: number, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(clock, { statusId, worn: [statusId], ...at });
}

/** Whether a charm's pink flash is drawn: a pink circle. */
function lit(drawn: readonly Mark[]): boolean {
  return drawn.some((mark) => mark.name === "fillCircle" && mark.colour === ARCANE_PINK);
}

describe("the tempo table (#5476)", () => {
  it.each(THIRTEEN)("%s has the hooks of its row and no other", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast !== undefined, "cast").toBe(!NO_CAST.includes(id));
    expect(signature?.onBody !== undefined, "onBody").toBe(
      WORN.some(([skillId]) => skillId === id),
    );
    expect(signature?.impact !== undefined, "impact").toBe(IMPACTS.includes(id));
  });

  it("maps every worn status to its skill", () => {
    for (const [id, statusId] of WORN) {
      expect(onBodyOf(statusId)?.skillId, statusId).toBe(id);
    }
  });
});

describe("the charms (#5476)", () => {
  it("hangs something of its own for each of the eight, the crown gold", () => {
    const looks = CHARMS.map(([id, statusId]) => worn(id, wearing(statusId, 12)));
    expect(new Set(looks.map((look) => JSON.stringify(look))).size).toBe(CHARMS.length);
    const gold = CHARMS.filter((_, index) =>
      looks[index]?.some((mark) => mark.colour === ELITE_GOLD),
    ).map(([id]) => id);
    expect(gold).toContain("mesmer.symbols-of-inspiration");
  });

  it("lays lone charms side by side without reshuffling, within 1.6 r of the middle", () => {
    const ids = ["echo", "keystone-signet", "symbolic-celerity"];
    const centres = ids.map((statusId) => {
      const drawn = worn(`mesmer.${statusId}`, onBody(12, { statusId, worn: ids }));
      const xs = drawn.flatMap((mark) => mark.points.map((point) => point.x));
      for (const x of xs) {
        expect(Math.abs(x - 200), statusId).toBeLessThanOrEqual(1.6 * 14);
      }
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    });
    expect(new Set(centres.map((x) => Math.round(x))).size).toBe(ids.length);
    // Worn in another order, each hangs where it did.
    const again = ids.map((statusId) => {
      const drawn = worn(`mesmer.${statusId}`, onBody(12, { statusId, worn: [...ids].reverse() }));
      const xs = drawn.flatMap((mark) => mark.points.map((point) => point.x));
      return (Math.min(...xs) + Math.max(...xs)) / 2;
    });
    expect(again).toEqual(centres);
  });

  it("lights Posture and Echo spent by any use, Arcane Echo only by a spell", () => {
    const spentBy = (skillId: string) => ({ spentBy: skillId });
    const attack = "warrior.hamstring";
    const spell = "mesmer.empathy";
    expect(
      lit(ended("mesmer.symbolic-posture", wearing("symbolic-posture", 12, spentBy(attack)), 0.1)),
    ).toBe(true);
    expect(lit(ended("mesmer.echo", wearing("echo", 12, spentBy(attack)), 0.1))).toBe(true);
    expect(lit(ended("mesmer.arcane-echo", wearing("arcane-echo", 12, spentBy(attack)), 0.1))).toBe(
      false,
    );
    expect(lit(ended("mesmer.arcane-echo", wearing("arcane-echo", 12, spentBy(spell)), 0.1))).toBe(
      true,
    );
  });

  it("never lights a charm that ran out, nor one spent under reduced motion", () => {
    for (const [id, statusId] of CHARMS) {
      expect(lit(ended(id, wearing(statusId, 16), 0.1)), statusId).toBe(false);
      expect(
        lit(
          ended(id, wearing(statusId, 12, { spentBy: "mesmer.empathy", reducedMotion: true }), 0.1),
        ),
        statusId,
      ).toBe(false);
    }
    // A charm no use spends stays dark even when one ended it.
    expect(
      lit(
        ended(
          "mesmer.mantra-of-recovery",
          wearing("mantra-of-recovery", 12, { spentBy: "mesmer.empathy" }),
          0.1,
        ),
      ),
    ).toBe(false);
  });

  it("scatters Keystone's pips when cut short, not when it runs out", () => {
    const pips = (frame: OnBodyFrame): number =>
      ended("mesmer.keystone-signet", frame, 0.5).filter(
        (mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE,
      ).length;
    const early = wearing("keystone-signet", 12);
    const out = wearing("keystone-signet", 16);
    expect(JSON.stringify(ended("mesmer.keystone-signet", early, 0.5))).not.toBe(
      JSON.stringify(ended("mesmer.keystone-signet", out, 0.5)),
    );
    expect(pips(early)).toBeGreaterThanOrEqual(3);
  });
});

describe("the impacts (#5476)", () => {
  it("shocks only a targeted hit that was knocked down", () => {
    const knocked = strike(0.2, { hits: [hit({ targeted: true, knocked: true })] });
    const cut = strike(0.2, { hits: [hit({ targeted: true, interrupted: true })] });
    expect(air("mesmer.psychic-instability", knocked).length).toBeGreaterThan(0);
    expect(air("mesmer.psychic-instability", cut)).toEqual([]);
    expect(air("mesmer.psychic-instability", strike(0.2, { hits: [] }))).toEqual([]);
    // A cast that cut nothing flashes at the hand, briefly.
    expect(air("mesmer.psychic-instability", strike(0.05)).length).toBeGreaterThan(0);
    expect(air("mesmer.psychic-instability", strike(0.2))).toEqual([]);
  });

  it("bursts gold on every hit Keystone damaged, never on its cast message", () => {
    const burst = air("mesmer.keystone-signet", strike(0.2, { hits: [hit({ damage: 10 })] }));
    expect(burst.some((mark) => mark.colour === ELITE_GOLD)).toBe(true);
    expect(
      air("mesmer.keystone-signet", strike(0.2, { hits: [hit({ damage: 0, marked: true })] })),
    ).toEqual([]);
  });

  it("flies Power Return's refund only from a cut foe that gained Energy", () => {
    const motes = (energyGained: boolean): number =>
      air(
        "mesmer.power-return",
        strike(0.38, { hits: [hit({ targeted: true, interrupted: true, energyGained })] }),
      ).filter((mark) => mark.colour === ARCANE_MOTE).length;
    expect(motes(true)).toBeGreaterThan(motes(false));
  });
});
