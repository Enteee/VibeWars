import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  type ImpactArt,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
} from "./skill-signatures.js";
import {
  BITE_SECONDS,
  collarBounds,
  GROUND_LAY,
  paintCollarSpring,
  signetConsumedOf,
  urnHand,
} from "./spirit-hexes.js";
import { ASH_PALE, IRON_LIT, SPIRIT_CORE } from "./spirit-vocab.js";
import { CROWNS } from "./spirit-ash-vocab.js";
import {
  barLine,
  heldUrn,
  offHandOf,
  URN_UNIT,
  urnAt,
  VORIZUN_CROWN,
} from "./spirit-weapon-vocab.js";
import { SETTLE_SECONDS } from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

const FIVE = [
  ["ritualist.binding-chains", "binding-chains", ["cast", "impact", "onBody"]],
  ["ritualist.dulled-weapon", "dulled-weapon", ["cast", "onBody"]],
  ["ritualist.armor-of-unfeeling", "armor-of-unfeeling", ["cast", "onBody"]],
  ["ritualist.mighty-was-vorizun", "mighty-was-vorizun", ["cast", "onBody"]],
  ["ritualist.signet-of-ghostly-might", "signet-of-ghostly-might", ["cast", "onBody"]],
] as const;

function bodyArt(id: string): OnBodyArt {
  const art = RITUALIST_SIGNATURES[id]?.onBody;
  if (art === undefined) {
    throw new Error(`${id} has no onBody`);
  }
  return art;
}

function biteArt(): ImpactArt {
  const art = RITUALIST_SIGNATURES["ritualist.binding-chains"]?.impact;
  if (art === undefined) {
    throw new Error("Binding Chains has no impact");
  }
  return art;
}

/** A player body of 28 px at 200, 300, its status 10 s old, its blade held forward and down. */
function bearer(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, {
    statusId,
    tall: 28,
    radius: 14,
    worn: [statusId],
    startedAt: 10,
    tip: { x: 222, y: 290 },
    ...at,
  });
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => art.end?.paint(painter, frame, t));
}

const lit = (all: Mark[]): boolean => all.some((mark) => mark.colour === SPIRIT_CORE);

const points = (all: Mark[]): Point[] => all.flatMap((mark) => mark.points);

function inside(box: Box, all: Mark[]): boolean {
  return points(all).every(
    (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
  );
}

/** Every frame a look paints: settling, worn, each end beat; braced and not, moving and still. */
function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  const out: Mark[] = [];
  for (const reducedMotion of [false, true]) {
    for (const castType of [null, "binding-ritual"] as const) {
      const at = { ...frame, reducedMotion, castType };
      for (const age of [0, 0.1, 0.25, 0.35, 5, 5.7, 6.3]) {
        out.push(...worn(art, { ...at, clock: 10 + age }));
      }
      for (const t of [0, 0.2, 0.5, 0.8, 1]) {
        out.push(...ended(art, at, t));
      }
    }
  }
  return out;
}

/** A player, a binding spirit's disc, a bone minion's and the tallest body. */
const BODIES = [
  { tall: 28, radius: 14 },
  { tall: 16, radius: 16 },
  { tall: 12, radius: 9 },
  { tall: 56, radius: 22 },
];

const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

describe("Communing, the hexes and the odd ones (#5556)", () => {
  it.each(FIVE)("%s has exactly its hooks, and its status wears its look", (id, status, hooks) => {
    expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([...hooks]);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  it("no look declares casterBounds", () => {
    expect("casterBounds" in biteArt()).toBe(false);
  });

  describe("Binding Chains", () => {
    const art = biteArt();

    it("bites for a hit with damage that is not the cast's mark", () => {
      expect(art.life(strike(0.05, { hits: [hit({ damage: 1 })] }))).toBe(BITE_SECONDS);
      expect(art.life(strike(0.05, { hits: [hit({ damage: 0, marked: true })] }))).toBe(0);
      expect(art.life(strike(0.05, { hits: [hit({ damage: 1, marked: true })] }))).toBe(0);
    });

    it("lights the chains taut, and under reduced motion for one beat with no burst", () => {
      const bite = (age: number, reducedMotion: boolean): Mark[] =>
        marks((painter) => {
          const frame = strike(age, { hits: [hit({ damage: 1 })], reducedMotion });
          art.paintGround(painter, frame);
          art.paintAir(painter, frame);
        });
      expect(lit(bite(0.05, false))).toBe(true);
      expect(lit(bite(0, true))).toBe(true);
      expect(lit(bite(0.2, true))).toBe(false);
      expect(bite(0, true).some((m) => m.colour === ASH_PALE)).toBe(false);
    });

    it("drives its stakes in only inside the settle", () => {
      const look = bodyArt("ritualist.binding-chains");
      const at = (age: number): Mark[] => worn(look, bearer("binding-chains", { clock: 10 + age }));
      expect(at(0.1)).not.toEqual(at(0.3));
      expect(at(SETTLE_SECONDS)).toEqual(at(5));
      expect(lit(at(0.35))).toBe(true);
      expect(lit(at(5))).toBe(false);
    });

    it("lays its chain down to the ground ahead", () => {
      const all = marks((painter) =>
        GROUND_LAY.paintAir(painter, {
          hand: { x: 100, y: 80 },
          feet: { x: 100, y: 100 },
          facing: { x: 1, y: 0 },
          beat: { phase: "released", skillId: "ritualist.binding-chains", since: 0.05 },
          corpses: [],
          clock: 5,
          reducedMotion: false,
          seed: 1,
        }),
      );
      const far = points(all).reduce((best, p) => (p.x > best.x ? p : best));
      expect(far.y).toBeGreaterThan(95);
    });
  });

  describe("Armor of Unfeeling", () => {
    const art = bodyArt("ritualist.armor-of-unfeeling");
    const rim = (castType: OnBodyFrame["castType"]): boolean =>
      worn(art, bearer("armor-of-unfeeling", { castType })).some((m) => m.colour === IRON_LIT);

    it("braces only while a binding ritual is cast", () => {
      expect(rim("binding-ritual")).toBe(true);
      expect(rim("spell")).toBe(false);
      expect(rim(null)).toBe(false);
    });

    it("never spends the core on the braced state", () => {
      expect(lit(worn(art, bearer("armor-of-unfeeling", { castType: "binding-ritual" })))).toBe(
        false,
      );
    });
  });

  describe("Dulled Weapon", () => {
    const art = bodyArt("ritualist.dulled-weapon");

    it("chains up to the hand with a blade, to the rim's front without one", () => {
      const held = worn(art, bearer("dulled-weapon"));
      const bare = worn(art, bearer("dulled-weapon", { tip: undefined }));
      expect(held).not.toEqual(bare);
      const front = { x: 200 + 14, y: chestAt({ x: 200, y: 300 }, 28).y };
      expect(points(bare).some((p) => Math.hypot(p.x - front.x, p.y - front.y) < 4)).toBe(true);
    });

    it("drops its flakes with the clock, and holds them under reduced motion", () => {
      const at = (clock: number, reducedMotion: boolean): Mark[] =>
        worn(art, bearer("dulled-weapon", { clock, reducedMotion }));
      expect(at(20, false)).not.toEqual(at(20.5, false));
      expect(at(20, true)).toEqual(at(20.5, true));
    });
  });

  describe("Mighty Was Vorizun", () => {
    it.each(FACINGS)("holds the urn on the shield side facing %o", (facing) => {
      const frame = bearer("mighty-was-vorizun", { facing });
      const hand = urnHand(frame);
      const chest = chestAt(frame.at, frame.tall);
      const across = facing.x * (hand.y - chest.y) - facing.y * (hand.x - chest.x);
      expect(across).toBeLessThan(0);
    });

    it("keeps Vorizun's knob under the line at eight facings, the seat clamped (#5603)", () => {
      for (const body of BODIES) {
        const top = barLine({ x: 200, y: 300 }, body.tall);
        for (let index = 0; index < 8; index += 1) {
          const a = (index / 8) * 2 * Math.PI;
          const facing = { x: Math.cos(a), y: Math.sin(a) };
          const hand = offHandOf({ x: 200, y: 300 }, body.tall, body.radius, facing);
          const knob = marks((painter) =>
            heldUrn(painter, hand, facing, () => 0.5, { top, tagged: false, thread: 0 }),
          ).filter((m) => m.name === "fillCircle" && Math.abs(m.width - URN_UNIT * 0.9) < 1e-9);
          expect(knob).toHaveLength(1);
          const knobTop = Math.min(...knob.flatMap((m) => m.points.map((q) => q.y)));
          expect(knobTop).toBeGreaterThanOrEqual(top + 0.5 - 1e-9);
        }
      }
    });

    it("seats the urn the same for every crown wherever the hand is low, each crown under the line (#5603)", () => {
      const top = 100;
      const low = { x: 0, y: 200 };
      const crowns = [VORIZUN_CROWN, ...Object.values(CROWNS)];
      expect(new Set(crowns.map((crown) => JSON.stringify(urnAt(low, 0, top, crown)))).size).toBe(
        1,
      );
      const high = { x: 0, y: top };
      for (const crown of crowns) {
        expect(urnAt(high, 0, top, crown).y - URN_UNIT * (4.6 + crown)).toBeCloseTo(top + 0.5);
      }
      expect(urnAt(high, 0, top)).toEqual(urnAt(high, 0, top, VORIZUN_CROWN));
    });

    it("tips off the hand on the drop, and only fades in it under reduced motion", () => {
      const art = bodyArt("ritualist.mighty-was-vorizun");
      const lowest = (all: Mark[]): number => Math.max(...points(all).map((p) => p.y));
      const frame = bearer("mighty-was-vorizun");
      expect(lowest(ended(art, frame, 0.9))).toBeGreaterThan(lowest(ended(art, frame, 0)) + 10);
      const still = { ...frame, reducedMotion: true };
      expect(ended(art, still, 0.1)).toEqual(ended(art, still, 0.9));
    });
  });

  describe("the Signet's consumed end", () => {
    const message = (events: CombatMessage["events"]): CombatMessage => ({
      casterSessionId: "spirit",
      cause: "degeneration",
      skillId: "",
      weaponId: "",
      attributeId: "",
      doubleStrike: false,
      events,
    });
    const expired = {
      kind: "status-expired",
      targetId: "spirit",
      statusId: "signet-of-ghostly-might",
    } as const;
    const destroyed = { kind: "creature-destroyed", targetId: "spirit" } as const;

    it("is the creature with both events, nothing for one alone or the pair on two ids", () => {
      expect(signetConsumedOf(message([expired, destroyed]))).toEqual(["spirit"]);
      expect(signetConsumedOf(message([expired]))).toEqual([]);
      expect(signetConsumedOf(message([destroyed]))).toEqual([]);
      expect(
        signetConsumedOf(message([expired, { kind: "creature-destroyed", targetId: "other" }])),
      ).toEqual([]);
    });

    it("ends as nothing when run out, leaving the consume to the spring; stripped early, opens", () => {
      const art = bodyArt("ritualist.signet-of-ghostly-might");
      const runOut = bearer("signet-of-ghostly-might", { endsAt: 20 });
      const stripped = bearer("signet-of-ghostly-might", { endsAt: 25 });
      expect(ended(art, runOut, 0.4)).toEqual([]);
      expect(ended(art, stripped, 0.4).length).toBeGreaterThan(0);
      expect(lit(ended(art, stripped, 0.4))).toBe(false);
    });

    it("springs open unlit, held open under reduced motion", () => {
      const body = { at: { x: 200, y: 300 }, tall: 16, radius: 16, facing: { x: 1, y: 0 } };
      const spring = (t: number, reducedMotion: boolean): Mark[] =>
        marks((painter) => paintCollarSpring(painter, body, t, reducedMotion));
      expect(lit(spring(0.2, false))).toBe(false);
      expect(spring(0.2, true)).toEqual(spring(0.8, true));
    });
  });

  describe("on any body", () => {
    it.each(FIVE)("%s: nothing reaches r+8 over the body, in any frame", (id, status) => {
      const art = bodyArt(id);
      for (const body of BODIES) {
        for (const facing of FACINGS) {
          for (const tip of [{ x: 200, y: 300 - body.tall - 30 }, { x: 230, y: 290 }, undefined]) {
            const all = points(everything(art, bearer(status, { ...body, facing, tip })));
            const highest = Math.min(...all.map((p) => p.y));
            expect(highest).toBeGreaterThanOrEqual(300 - body.tall - 8 - 1e-9);
          }
        }
      }
    });

    it.each(FIVE)("%s: everything stays in its bounds", (id, status) => {
      const art = bodyArt(id);
      for (const body of BODIES) {
        for (const facing of FACINGS) {
          for (const tip of [
            { x: 200 + body.tall, y: 300 - body.tall * 0.5 },
            { x: 200 - body.tall, y: 300 },
            { x: 200, y: 300 - body.tall - 10 },
            undefined,
          ]) {
            const frame = bearer(status, { ...body, facing, tip });
            expect(
              inside(art.bounds(200, 300, body.tall, body.radius), everything(art, frame)),
            ).toBe(true);
          }
        }
      }
    });

    it("keeps the bite and the consumed collar under the line and in their bounds", () => {
      for (const body of BODIES) {
        const victim = hit({ at: { x: 200, y: 300 }, tall: body.tall, damage: 1 });
        const line = 300 - body.tall - 8;
        const art = biteArt();
        for (const age of [0, 0.1, 0.2, 0.29]) {
          const all = marks((painter) => {
            const frame = strike(age, { hits: [victim], at: victim.at, radius: body.radius });
            art.paintGround(painter, frame);
            art.paintAir(painter, frame);
          });
          expect(points(all).every((p) => p.y >= line - 1e-9)).toBe(true);
          expect(inside(art.bounds(200, 300, body.radius), all)).toBe(true);
        }
        for (const t of [0, 0.5, 1]) {
          const all = marks((painter) =>
            paintCollarSpring(
              painter,
              { ...body, at: { x: 200, y: 300 }, facing: { x: 0, y: 1 } },
              t,
              false,
            ),
          );
          expect(points(all).every((p) => p.y >= line - 1e-9)).toBe(true);
          expect(inside(collarBounds(200, 300, body.tall, body.radius), all)).toBe(true);
        }
      }
    });
  });
});
