import { describe, expect, it } from "vitest";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, nearCaster, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  onBodyOf,
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { SPIRIT_GATHER } from "./spirit-channel.js";
import { MEND_SECONDS, TALLEST_BODY } from "./spirit-menders.js";
import { BINDING_RITUAL } from "./spirit-bindings.js";
import {
  ARMED_LEN,
  BEAD_ANGLES,
  beadAt,
  CLEANSE_LIFT,
  countedCleanse,
  domeOf,
  GIFTS,
  type Family,
  giftShell,
  halfEnd,
  runOn,
  SPLIT_GAP,
  TAG_CAP,
  type GiftTag,
} from "./spirit-gift-vocab.js";
import {
  armed,
  BOON_PAYOFF,
  GIFT_PAYOFF,
  giftBounds,
  GROWTH_SHARDS,
  GIFT_WORN,
  HAND_GATHER,
  REMEDY_CLEANSE,
  seatedFamily,
  shellForming,
  shellPainter,
  tagRow,
} from "./spirit-gifts.js";
import { ASH, ASH_DARK, ASH_PALE, IRON, IRON_LIT, SPIRIT_CORE } from "./spirit-vocab.js";
import { barLine, shouldersAt } from "./spirit-weapon-vocab.js";
import { SETTLE_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

const FIVE = [
  ["ritualist.spirit-channeling", "spirit-channeling", ["cast", "impact", "onBody"]],
  ["ritualist.sight-beyond-sight", "sight-beyond-sight", ["cast", "onBody"]],
  ["ritualist.ghostly-haste", "ghostly-haste", ["cast", "onBody"]],
  ["ritualist.spirits-strength", "spirits-strength", ["cast", "onBody"]],
  ["ritualist.renewing-memories", "renewing-memories", ["cast", "onBody"]],
] as const;

/** A weapon spell and an item: what arms Strength and Memories. */
const WEAPON_SPELL = "spirit-light-weapon";
const ITEM = "protective-was-kaolai";

/** A player body of 28 px at 200, 300, its status 10 s old, settled, its blade held forward and down. */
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

function worn(frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    GIFT_WORN.paintUnder(painter, frame);
    GIFT_WORN.paintOver(painter, frame);
  });
}

/** Every status of `frame.worn` painting its part of the worn look. */
function body(frame: OnBodyFrame): Mark[] {
  return frame.worn.flatMap((statusId) => worn({ ...frame, statusId }));
}

function ended(frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => GIFT_WORN.end?.paint(painter, frame, t));
}

function cast(at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 210, y: 280 },
    feet: { x: 200, y: 300 },
    facing: { x: 1, y: 0 },
    beat: { phase: "casting", skillId: "x", progress: 0.5, seconds: 1 },
    corpses: [],
    clock: 20,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function forming(family: Family, frame: CastFrame): Mark[] {
  const art = shellForming(family);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

const points = (all: readonly Mark[]): Point[] => all.flatMap((mark) => mark.points);
/** The band's ash-dark strokes: one per arc of a shell. */
const bands = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.name === "strokePoints" && mark.colour === ASH_DARK && mark.width >= 3);
/** The half shell's link: board B's ring, iron, 1.7 px. */
const links = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.name === "strokePoints" && mark.colour === IRON && mark.width === 1.7);
/** The beads: ash-dark discs the band's width. */
const beads = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) =>
      mark.name === "fillCircle" && mark.colour === ASH_DARK && Math.abs(mark.width - 2.1) < 1e-6,
  );
/** The tags: ash discs 3.6 u at the row's scale. */
const tags = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) =>
      mark.name === "fillCircle" && mark.colour === ASH && Math.abs(mark.width - 2.88) < 1e-6,
  );
const lit = (all: readonly Mark[]): boolean => all.some((mark) => mark.colour === SPIRIT_CORE);

/** Records `family`'s shell on a player body's dome at 200, 300. */
function shellOf(family: Family, side = 1, isArmed = false): Mark[] {
  const at = { x: 200, y: 300 };
  const top = barLine(at, 28);
  const d = domeOf(shouldersAt(at, 28), 14, top);
  return marks((painter: SignaturePainter) => {
    giftShell(painter, family, d, top, { side, armed: isArmed });
  });
}

/** A player, a short creature, a spirit's disc and the tallest body. */
const BODIES = [
  { tall: 28, radius: 14 },
  { tall: 14, radius: 10 },
  { tall: 16, radius: 16 },
  { tall: 56, radius: 22 },
];

const FACINGS: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

/** What the bodies wear: one of each family seated, two of a family, armed by each rule, with Armor of Unfeeling. */
const WORN: readonly (readonly string[])[] = [
  ["spirit-channeling"],
  ["ghostly-haste", "sight-beyond-sight", "spirit-channeling"],
  ["spirits-strength"],
  ["renewing-memories", "spirits-strength", WEAPON_SPELL],
  [ITEM, "renewing-memories"],
  ["sight-beyond-sight", "spirits-strength"],
  ["armor-of-unfeeling", "spirit-channeling"],
];

/** Every frame the worn look paints on a body: settling, worn, each end beat, still or not. */
function everything(frame: OnBodyFrame): Mark[] {
  const out: Mark[] = [];
  for (const reducedMotion of [false, true]) {
    for (const statusId of frame.worn) {
      const at = { ...frame, statusId, reducedMotion };
      for (const age of [0, 0.1, 0.25, 0.35, 5]) {
        out.push(...worn({ ...at, clock: 10 + age }));
      }
      for (const t of [0, 0.2, 0.5, 0.8, 1]) {
        out.push(...ended(at, t));
      }
    }
  }
  return out;
}

describe("Spawning Power board I, the shell and the quiet ones (#5671)", () => {
  it.each(FIVE)(
    "%s has exactly its hooks, and its status wears the gift look",
    (id, status, hooks) => {
      expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([...hooks]);
      expect(onBodyOf(status)).toEqual({ skillId: id, art: GIFT_WORN });
    },
  );

  it("gives Spirit Channeling 7F1's gather, which plays only when the cast gave Energy", () => {
    expect(RITUALIST_SIGNATURES["ritualist.spirit-channeling"]?.impact).toBe(SPIRIT_GATHER);
    const caster = { casterFeet: { x: 200, y: 300 }, caster: { x: 200, y: 279 } };
    expect(SPIRIT_GATHER.life(strike(0, { ...caster, energy: true }))).toBeGreaterThan(0);
    expect(SPIRIT_GATHER.life(strike(0, { ...caster, energy: false }))).toBe(0);
  });

  it("counts a gift as having a look exactly when onBodyOf finds the gift look on it", () => {
    for (const tag of Object.keys(GIFTS) as GiftTag[]) {
      const { statusId, family } = GIFTS[tag];
      const drawn = onBodyOf(statusId)?.art === GIFT_WORN;
      expect(seatedFamily([statusId]), statusId).toBe(drawn ? family : undefined);
    }
  });

  describe("the three shells", () => {
    it("breaks the split shell at the crown: two caps", () => {
      const split = bands(shellOf("creation"));
      expect(split).toHaveLength(2);
      const crown = { x: 200, y: 300 - 28 * 0.7 - 1 };
      // No band point within the gap's half angle of straight up.
      for (const p of points(split)) {
        const off = Math.abs(Math.atan2(p.x - crown.x, crown.y - p.y));
        expect(off).toBeGreaterThan(((SPLIT_GAP / 2) * Math.PI) / 180 - 0.25);
      }
    });

    it("lays the half shell on the weapon side only, ending in one link", () => {
      for (const side of [1, -1]) {
        const half = shellOf("rider", side);
        expect(bands(half)).toHaveLength(1);
        expect(links(half)).toHaveLength(1);
        for (const p of points(bands(half))) {
          expect(side * (p.x - 200)).toBeGreaterThanOrEqual(-1e-6);
        }
      }
    });

    it("breaks the beaded shell into four beads", () => {
      const beaded = shellOf("plain");
      expect(bands(beaded)).toHaveLength(0);
      expect(beads(beaded)).toHaveLength(4);
    });

    it("reads the tells apart at 1 px per unit: each at least 4 px on the player dome", () => {
      const at = { x: 200, y: 300 };
      const top = barLine(at, 28);
      const d = domeOf(shouldersAt(at, 28), 14, top);
      const bead = 3.2 / 2 + 0.5;
      // The split's gap, less the band's two caps.
      const [left, right] = bands(shellOf("creation"));
      const inner = (mark: Mark | undefined): Point =>
        mark?.points.reduce((best, p) => (p.y < best.y ? p : best)) ?? { x: 0, y: 0 };
      const gap = Math.hypot(inner(left).x - inner(right).x, inner(left).y - inner(right).y);
      expect(gap - 3.2).toBeGreaterThanOrEqual(4);
      // The half's bare off shoulder: its far end from the nearest point of the band.
      const bare = halfEnd(d, -1);
      const nearest = Math.min(
        ...points(bands(shellOf("rider", 1))).map((p) => Math.hypot(p.x - bare.x, p.y - bare.y)),
      );
      expect(nearest - 3.2 / 2).toBeGreaterThanOrEqual(4);
      // Every pair of beads, edge to edge.
      for (const a of BEAD_ANGLES) {
        for (const b of BEAD_ANGLES) {
          if (a < b) {
            const p = beadAt(d, a);
            const q = beadAt(d, b);
            expect(Math.hypot(p.x - q.x, p.y - q.y) - 2 * bead).toBeGreaterThanOrEqual(4);
          }
        }
      }
    });
  });

  describe("GIFT_WORN", () => {
    it("paints one shell per body, the higher family's, from the first such id in worn", () => {
      const two = bearer("x", { worn: ["sight-beyond-sight", "spirits-strength"] });
      expect(seatedFamily(two.worn)).toBe("rider");
      expect(bands(worn({ ...two, statusId: "sight-beyond-sight" }))).toHaveLength(0);
      expect(bands(worn({ ...two, statusId: "spirits-strength" }))).toHaveLength(1);
      expect(beads(body(two))).toHaveLength(0);
      const riders = bearer("x", { worn: ["renewing-memories", "spirits-strength"] });
      expect(shellPainter(riders.worn)).toBe("renewing-memories");
      expect(bands(worn({ ...riders, statusId: "spirits-strength" }))).toHaveLength(0);
      expect(bands(body(riders))).toHaveLength(1);
    });

    it("leaves the seat to Armor of Unfeeling: no shell and no row", () => {
      const frame = bearer("spirit-channeling", {
        worn: ["armor-of-unfeeling", "spirit-channeling"],
      });
      expect(worn(frame)).toEqual([]);
    });

    it("rows the seated family's tags in GIFTS order, each status only its own, at most three", () => {
      const plain = bearer("x", {
        worn: ["ghostly-haste", "sight-beyond-sight", "spirit-channeling"],
      });
      expect(tagRow(plain.worn)).toEqual(["channeling", "sight", "haste"]);
      expect(tagRow(plain.worn).length).toBeLessThanOrEqual(TAG_CAP);
      for (const statusId of plain.worn) {
        expect(tags(worn({ ...plain, statusId })), statusId).toHaveLength(1);
      }
      const xs = ["spirit-channeling", "sight-beyond-sight", "ghostly-haste"].map(
        (statusId) => tags(worn({ ...plain, statusId }))[0]?.points[0]?.x ?? 0,
      );
      expect(xs[0]).toBeLessThan(xs[1] ?? 0);
      expect(xs[1]).toBeLessThan(xs[2] ?? 0);
      // A family not on the seat rows nothing.
      const under = bearer("sight-beyond-sight", {
        worn: ["sight-beyond-sight", "spirits-strength"],
      });
      expect(tags(worn(under))).toHaveLength(0);
    });

    it("arms by the sim's rules: Strength under a weapon spell, Memories beside an item", () => {
      expect(armed({ worn: ["spirits-strength", WEAPON_SPELL] })).toBe(true);
      expect(armed({ worn: [ITEM, "renewing-memories"] })).toBe(true);
      expect(armed({ worn: ["spirits-strength"] })).toBe(false);
      expect(armed({ worn: ["renewing-memories", WEAPON_SPELL] })).toBe(false);
      expect(armed({ worn: [ITEM, "spirits-strength"] })).toBe(false);
      const plain = worn(bearer("spirits-strength"));
      const on = worn(bearer("spirits-strength", { worn: ["spirits-strength", WEAPON_SPELL] }));
      expect(plain.some((mark) => mark.colour === IRON_LIT && mark.width === 0.8)).toBe(false);
      expect(on.some((mark) => mark.colour === IRON_LIT && mark.width === 0.8)).toBe(true);
      expect(Math.max(...bands(on).map((mark) => mark.width))).toBeCloseTo(3.2 + 1.4);
      // The run-on, ending in a pale disc.
      expect(on.some((mark) => mark.name === "fillCircle" && mark.colour === ASH_PALE)).toBe(true);
    });

    it("runs the armed band on ARMED_LEN past its link, down the weapon side", () => {
      const at = { x: 200, y: 300 };
      const d = domeOf(shouldersAt(at, 28), 14, barLine(at, 28));
      for (const side of [1, -1]) {
        const tail = runOn(d, side);
        let length = 0;
        for (let index = 1; index < tail.length; index += 1) {
          const a = tail[index - 1] ?? at;
          const b = tail[index] ?? at;
          length += Math.hypot(b.x - a.x, b.y - a.y);
        }
        expect(length).toBeCloseTo(ARMED_LEN, 5);
        const end = tail[tail.length - 1] ?? at;
        expect(end.y).toBeGreaterThan(halfEnd(d, side).y);
        expect(side * (end.x - 200)).toBeGreaterThan(0);
      }
    });

    it("leans the half shell to the hand, following the blade", () => {
      const right = worn(bearer("spirits-strength", { tip: { x: 222, y: 290 } }));
      const left = worn(bearer("spirits-strength", { tip: { x: 178, y: 290 } }));
      const xs = (all: Mark[]) => points(bands(all)).map((p) => p.x - 200);
      expect(Math.min(...xs(right))).toBeGreaterThanOrEqual(-1e-6);
      expect(Math.max(...xs(left))).toBeLessThanOrEqual(1e-6);
    });

    it("lights the tag only in the settle's lit part, and the same for any rank", () => {
      const at = (age: number) => bearer("ghostly-haste", { clock: 10 + age });
      expect(lit(worn(at(0)))).toBe(false);
      expect(lit(worn(at(SETTLE_SECONDS * 0.8)))).toBe(true);
      expect(lit(worn(at(SETTLE_SECONDS + 0.01)))).toBe(false);
      expect(lit(worn(at(5)))).toBe(false);
      // Under reduced motion the lit frame is kept, and no flake arrives.
      const still = worn({ ...at(SETTLE_SECONDS * 0.8), reducedMotion: true });
      expect(lit(still)).toBe(true);
      expect(still.filter((mark) => mark.name === "fillPoints")).toHaveLength(0);
    });

    it("crumbles only for the last of the seated family, else drops the tag", () => {
      const last = ended(bearer("spirits-strength"), 0.5);
      expect(bands(last).length).toBeGreaterThan(0);
      expect(last.filter((mark) => mark.name === "fillPoints").length).toBeGreaterThan(0);
      const riders = ["renewing-memories", "spirits-strength"];
      for (const statusId of riders) {
        const one = ended(bearer(statusId, { worn: riders }), 0.5);
        expect(bands(one), statusId).toHaveLength(0);
        expect(tags(one), statusId).toHaveLength(1);
      }
      // The tag falls, never rises.
      const y = (t: number) =>
        tags(ended(bearer("spirits-strength", { worn: riders }), t))[0]?.points[0]?.y ?? 0;
      expect(y(0.8)).toBeGreaterThan(y(0.1));
      // Gone the frame it ends under reduced motion.
      expect(ended(bearer("spirits-strength", { reducedMotion: true }), 0.5)).toEqual([]);
    });

    it("keeps every point under r+8 of the body it is on, and inside its bounds, at every facing", () => {
      for (const { tall, radius } of BODIES) {
        for (const facing of FACINGS) {
          for (const statuses of WORN) {
            const frame = bearer("x", {
              tall,
              radius,
              facing,
              worn: statuses,
              tip: { x: 200 + facing.x * 22, y: 300 - tall * 0.5 + facing.y * 10 },
            });
            const all = points(everything(frame));
            const box = giftBounds(200, 300, tall, radius);
            const where = `tall ${String(tall)}, facing ${JSON.stringify(facing)}, ${statuses.join(" ")}`;
            expect(
              all.filter((p) => p.y < 300 - tall - 8),
              where,
            ).toEqual([]);
            expect(
              all.filter(
                (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
              ),
              where,
            ).toEqual([]);
          }
        }
      }
    });
  });

  describe("shellForming", () => {
    it("rises in flakes, and past 0.6 condenses the shell", () => {
      const early = forming(
        "plain",
        cast({ beat: { phase: "casting", skillId: "x", progress: 0.3, seconds: 1 } }),
      );
      expect(early.filter((mark) => mark.name === "fillPoints").length).toBeGreaterThan(0);
      expect(beads(early)).toHaveLength(0);
      const late = forming(
        "plain",
        cast({ beat: { phase: "casting", skillId: "x", progress: 0.9, seconds: 1 } }),
      );
      expect(beads(late)).toHaveLength(4);
      expect(
        bands(
          forming(
            "rider",
            cast({ beat: { phase: "casting", skillId: "x", progress: 0.9, seconds: 1 } }),
          ),
        ),
      ).toHaveLength(1);
    });

    it("draws nothing still or released, and blows off when stopped", () => {
      expect(forming("plain", cast({ reducedMotion: true }))).toEqual([]);
      expect(
        forming("plain", cast({ beat: { phase: "released", skillId: "x", since: 0.05 } })),
      ).toEqual([]);
      const stopped = forming(
        "plain",
        cast({ beat: { phase: "stopped", skillId: "x", since: 0.1, progress: 0.5 } }),
      );
      expect(stopped.filter((mark) => mark.name === "fillPoints").length).toBeGreaterThan(0);
      expect(beads(stopped)).toHaveLength(0);
    });

    it("keeps every flake and the shell under the caster's line", () => {
      const line = 300 - CASTER_TALL - 8;
      for (const family of ["creation", "rider", "plain"] as const) {
        for (const progress of [0, 0.2, 0.5, 0.7, 0.9, 1]) {
          const all = forming(
            family,
            cast({ beat: { phase: "casting", skillId: "x", progress, seconds: 1 } }),
          );
          expect(
            points(all).filter((p) => p.y < line),
            `${family} ${String(progress)}`,
          ).toEqual([]);
        }
        for (const since of [0, 0.2, 0.45]) {
          const all = forming(
            family,
            cast({ beat: { phase: "stopped", skillId: "x", since, progress: 0.5 } }),
          );
          expect(points(all).filter((p) => p.y < line)).toEqual([]);
        }
      }
    });
  });
});

const THREE = [
  ["ritualist.boon-of-creation", "boon-of-creation", BOON_PAYOFF],
  ["ritualist.explosive-growth", "explosive-growth", GROWTH_SHARDS],
  ["ritualist.spirits-gift", "spirits-gift", GIFT_PAYOFF],
] as const;

/** Her own body at 200, 300, a player 28 px tall, with her hand where the scene puts it. */
const HER = { casterFeet: { x: 200, y: 300 }, caster: { x: 200, y: 279 } };

function paid(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The climb's core thread: board C's mend, 2.2 px of core. */
const climbs = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_CORE && mark.width === 2.2,
  );
/** The gather's ring of ash closing on the hand, or its point: anything off her feet over the hand's height. */
const gathers = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.points.some((p) => Math.hypot(p.x - 200, p.y - 279) <= 30));
/** Board F's shard: the ash splinter, its body stroke. */
const shards = (all: readonly Mark[]): Mark[] =>
  all.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width >= 1.5);
/** The counted cleanse's flakes: radius 2 flakes drawn as closed ash-pale rings. */
const flakesOf = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH_PALE && mark.width === 0.6,
  );

describe("Spawning Power board I, the creation triggers and the spirit (#5672)", () => {
  it.each(THREE)("%s is the gift look with its own payoff", (id, status, art) => {
    expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([
      "cast",
      "impact",
      "onBody",
    ]);
    expect(signatureOf(id)?.impact).toBe(art);
    expect(onBodyOf(status)).toEqual({ skillId: id, art: GIFT_WORN });
    expect(seatedFamily([status])).toBe("creation");
  });

  it("binds Empowerment as board A does", () => {
    expect(RITUALIST_SIGNATURES["ritualist.empowerment"]).toBe(BINDING_RITUAL);
  });

  it.each(THREE)("%s paints nothing for her cast message", (_id, _status, art) => {
    const cast = strike(0, {
      ...HER,
      hits: [hit({ at: HER.casterFeet, damage: 0, marked: true })],
    });
    expect(art.life(cast)).toBe(0);
    expect(paid(art, cast)).toEqual([]);
  });

  describe("BOON_PAYOFF", () => {
    const healed = hit({ at: HER.casterFeet, damage: 0, healed: 1, healedFor: 41 });

    it("climbs at her healed hit, and gathers on her hand only with energy", () => {
      const both = paid(BOON_PAYOFF, strike(0.3, { ...HER, hits: [healed], energy: true }));
      const climb = paid(BOON_PAYOFF, strike(0.3, { ...HER, hits: [healed], energy: false }));
      expect(climbs(both)).toHaveLength(1);
      expect(climbs(climb)).toHaveLength(1);
      expect(both.length).toBeGreaterThan(climb.length);
    });

    it("gathers alone for energy with no hits, played at her by energyOnly", () => {
      expect(BOON_PAYOFF.energyOnly).toBe(true);
      const alone = strike(0.3, { ...HER, hits: [], energy: true });
      expect(BOON_PAYOFF.life(alone)).toBeGreaterThan(0);
      const all = paid(BOON_PAYOFF, alone);
      expect(climbs(all)).toEqual([]);
      expect(gathers(all).length).toBeGreaterThan(0);
    });

    it("climbs the same for any amount healed", () => {
      const at = (healedFor: number): Mark[] =>
        paid(BOON_PAYOFF, strike(0.3, { ...HER, hits: [{ ...healed, healedFor }] }));
      expect(at(500)).toEqual(at(1));
    });

    it("declares casterBounds that hold the gather at its hand", () => {
      const frame = strike(0.3, { ...HER, hits: [], energy: true });
      const { near, outside } = nearCaster(BOON_PAYOFF, frame, 40);
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  describe("GROWTH_SHARDS", () => {
    const foes = [hit({ at: { x: 300, y: 300 } }), hit({ at: { x: 420, y: 330 }, damage: 3 })];

    it("stands one upright shard in each foe hurt, whatever her place", () => {
      for (const casterFeet of [
        { x: 100, y: 300 },
        { x: 500, y: 200 },
        { x: 300, y: 450 },
      ]) {
        const all = shards(
          paid(GROWTH_SHARDS, strike(0.2, { casterFeet, caster: casterFeet, hits: foes })),
        );
        expect(all).toHaveLength(2);
        for (const shard of all) {
          const [a, b] = shard.points;
          expect(Math.abs((a?.x ?? 0) - (b?.x ?? 1))).toBeLessThan(1e-6);
        }
      }
    });

    it("stands the same shard for one damage event or three", () => {
      const one = paid(GROWTH_SHARDS, strike(0.2, { hits: [hit({ damage: 1 })] }));
      const three = paid(GROWTH_SHARDS, strike(0.2, { hits: [hit({ damage: 3 })] }));
      expect(three).toEqual(one);
    });
  });

  describe("GIFT_PAYOFF", () => {
    it("climbs each healed hit and drops removed flakes on each cleansed one", () => {
      const all = paid(
        GIFT_PAYOFF,
        strike(0.3, {
          hits: [
            hit({ at: { x: 300, y: 300 }, damage: 0, healed: 1, removed: 1 }),
            hit({ at: { x: 400, y: 300 }, damage: 0, healed: 1 }),
          ],
        }),
      );
      expect(climbs(all)).toHaveLength(2);
      expect(flakesOf(all)).toHaveLength(1);
    });

    it("drops the flakes alone on an ally at full Health, its hit made by removalHits", () => {
      expect(GIFT_PAYOFF.removalHits).toBe(true);
      const frame = strike(0.3, { hits: [hit({ damage: 0, healed: 0, removed: 1 })] });
      expect(GIFT_PAYOFF.life(frame)).toBe(MEND_SECONDS);
      const all = paid(GIFT_PAYOFF, frame);
      expect(climbs(all)).toEqual([]);
      expect(flakesOf(all)).toHaveLength(1);
    });
  });

  describe("countedCleanse", () => {
    it.each([1, 2, 3])("drifts %i flakes, each lifting at most CLEANSE_LIFT", (n) => {
      const at = { x: 300, y: 300 };
      const start = marks((painter) => countedCleanse(painter, at, 28, n, 0, () => 0.5));
      const end = marks((painter) => countedCleanse(painter, at, 28, n, 1, () => 0.5));
      expect(flakesOf(start)).toHaveLength(n);
      expect(flakesOf(end)).toHaveLength(n);
      flakesOf(start).forEach((trail, index) => {
        const from = trail.points[1]?.y ?? 0;
        const to = flakesOf(end)[index]?.points[1]?.y ?? 0;
        expect(from - to).toBeLessThanOrEqual(CLEANSE_LIFT + 1e-6);
        expect(from - to).toBeGreaterThanOrEqual(0);
      });
    });
  });

  /** A player, a short creature, a spirit's disc and the tallest body, px tall. */
  const PAYOFF_BODIES = [28, 14, 16, TALLEST_BODY];

  /** Every hit kind each payoff draws, on a body `tall` high at 300, 300 facing `facing`. */
  function payoffs(tall: number, facing: Point): Mark[] {
    const body = { at: { x: 300, y: 300 }, tall, facing };
    const her = { casterFeet: body.at, caster: { x: 300, y: 300 - tall * 0.75 } };
    const out: Mark[] = [];
    for (const reducedMotion of [false, true]) {
      for (const age of [0, 0.1, 0.3, 0.5, 0.7]) {
        const at = { ...her, reducedMotion, shoutedFrom: { at: body.at, facing, radius: 14 } };
        out.push(
          ...paid(
            BOON_PAYOFF,
            strike(age, { ...at, hits: [hit({ ...body, healed: 1 })], energy: true }),
          ),
          ...paid(GROWTH_SHARDS, strike(age, { ...at, hits: [hit({ ...body, damage: 1 })] })),
          ...paid(
            GIFT_PAYOFF,
            strike(age, { ...at, hits: [hit({ ...body, damage: 0, healed: 1, removed: 3 })] }),
          ),
        );
      }
    }
    return out;
  }

  it("keeps every point under r+8 of the body, and inside hitBounds and bounds, at every facing", () => {
    for (const tall of PAYOFF_BODIES) {
      for (const facing of FACINGS) {
        const all = points(payoffs(tall, facing));
        const where = `tall ${String(tall)}, facing ${JSON.stringify(facing)}`;
        expect(all.length).toBeGreaterThan(0);
        expect(
          all.filter((p) => p.y < 300 - tall - 8),
          where,
        ).toEqual([]);
        for (const [, , art] of THREE) {
          for (const box of [art.bounds(300, 300, 14), art.hitBounds?.({ x: 300, y: 300 })]) {
            const own = points(
              paid(
                art,
                strike(0.3, {
                  caster: undefined,
                  casterFeet: undefined,
                  hits: [hit({ at: { x: 300, y: 300 }, tall, facing, healed: 1, removed: 2 })],
                }),
              ),
            );
            expect(box).toBeDefined();
            if (box !== undefined) {
              expect(
                own.filter(
                  (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
                ),
                where,
              ).toEqual([]);
            }
          }
        }
      }
    }
  });

  it("declares casterBounds only on Boon's payoff", () => {
    expect(THREE.filter(([, , art]) => "casterBounds" in art).map(([id]) => id)).toEqual([
      "ritualist.boon-of-creation",
    ]);
  });

  it("holds each payoff whole under reduced motion: settled climb, ended flakes, standing shards", () => {
    const still = (art: ImpactArt, frame: ImpactFrame): Mark[] =>
      paid(art, { ...frame, reducedMotion: true });
    const healed = strike(0, { ...HER, hits: [hit({ at: HER.casterFeet, damage: 0, healed: 1 })] });
    expect(still(BOON_PAYOFF, healed)).toEqual(still(BOON_PAYOFF, { ...healed, age: 0.4 }));
    expect(climbs(still(BOON_PAYOFF, healed))).toHaveLength(1);
    const cleansed = strike(0, { hits: [hit({ damage: 0, removed: 2 })] });
    expect(still(GIFT_PAYOFF, cleansed)).toEqual(still(GIFT_PAYOFF, { ...cleansed, age: 0.4 }));
    expect(flakesOf(still(GIFT_PAYOFF, cleansed))).toHaveLength(2);
    const struck = strike(0, { hits: [hit()] });
    expect(shards(still(GROWTH_SHARDS, struck))).toHaveLength(1);
  });
});

describe("Spawning Power board I, the weapon-spell hands (#5673)", () => {
  it.each([
    ["ritualist.wielders-zeal", "wielders-zeal", HAND_GATHER],
    ["ritualist.wielders-remedy", "wielders-remedy", REMEDY_CLEANSE],
  ] as const)("%s is the gift look, half shell, with its own payoff", (id, status, art) => {
    expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([
      "cast",
      "impact",
      "onBody",
    ]);
    expect(signatureOf(id)?.impact).toBe(art);
    expect(onBodyOf(status)).toEqual({ skillId: id, art: GIFT_WORN });
    expect(seatedFamily([status])).toBe("rider");
  });

  describe("HAND_GATHER", () => {
    it("is 7F1's gather, played at the caster by energyOnly", () => {
      expect(HAND_GATHER.energyOnly).toBe(true);
      expect("casterBounds" in HAND_GATHER).toBe(true);
      const frame = strike(0.3, { ...HER, hits: [], energy: true });
      expect(paid(HAND_GATHER, frame)).toEqual(paid(SPIRIT_GATHER, frame));
      expect(gathers(paid(HAND_GATHER, frame)).length).toBeGreaterThan(0);
    });

    it("paints nothing without energy, for the cast's marked hit, or with no caster", () => {
      const cast = strike(0.3, {
        ...HER,
        hits: [hit({ at: HER.casterFeet, damage: 0, marked: true })],
      });
      expect(HAND_GATHER.life(cast)).toBe(0);
      expect(paid(HAND_GATHER, cast)).toEqual([]);
      const gone = strike(0.3, { caster: undefined, casterFeet: undefined, energy: true });
      expect(HAND_GATHER.life(gone)).toBe(0);
      expect(paid(HAND_GATHER, gone)).toEqual([]);
    });

    it("closes on whichever body sent the message: the bearer's hand for Renewal", () => {
      const bearer = { casterFeet: { x: 420, y: 330 }, caster: { x: 420, y: 309 } };
      const all = points(paid(HAND_GATHER, strike(0.3, { ...bearer, hits: [], energy: true })));
      expect(all.length).toBeGreaterThan(0);
      expect(all.every((p) => Math.hypot(p.x - 420, p.y - 315) <= 40)).toBe(true);
      const { near, outside } = nearCaster(
        HAND_GATHER,
        strike(0.3, { ...bearer, hits: [], energy: true }),
        40,
      );
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
    });
  });

  describe("REMEDY_CLEANSE", () => {
    it("drops one flake per condition removed on each ally, its hit made by removalHits", () => {
      expect(REMEDY_CLEANSE.removalHits).toBe(true);
      const all = paid(
        REMEDY_CLEANSE,
        strike(0.3, {
          hits: [
            hit({ at: { x: 300, y: 300 }, damage: 0, removed: 2 }),
            hit({ at: { x: 400, y: 300 }, damage: 0, removed: 1 }),
            hit({ at: { x: 500, y: 300 }, damage: 0, removed: 0 }),
          ],
        }),
      );
      expect(flakesOf(all)).toHaveLength(3);
      expect(climbs(all)).toEqual([]);
    });

    it("paints nothing for her cast message's marked hit", () => {
      const cast = strike(0.3, {
        ...HER,
        hits: [hit({ at: HER.casterFeet, damage: 0, marked: true })],
      });
      expect(REMEDY_CLEANSE.life(cast)).toBe(0);
      expect(paid(REMEDY_CLEANSE, cast)).toEqual([]);
    });

    it("holds its flakes at their end under reduced motion", () => {
      const cleansed = strike(0, { reducedMotion: true, hits: [hit({ damage: 0, removed: 2 })] });
      expect(paid(REMEDY_CLEANSE, cleansed)).toEqual(
        paid(REMEDY_CLEANSE, { ...cleansed, age: 0.4 }),
      );
      expect(flakesOf(paid(REMEDY_CLEANSE, cleansed))).toHaveLength(2);
    });
  });

  it("keeps both payoffs under r+8 and inside their bounds, on every body at every facing", () => {
    for (const tall of PAYOFF_BODIES_7I3) {
      for (const facing of FACINGS) {
        const where = `tall ${String(tall)}, facing ${JSON.stringify(facing)}`;
        const body = { at: { x: 300, y: 300 }, tall, facing };
        const her = { casterFeet: body.at, caster: { x: 300, y: 300 - tall * 0.75 } };
        const gather: Point[] = [];
        const flakes: Point[] = [];
        for (const reducedMotion of [false, true]) {
          for (const age of [0, 0.1, 0.3, 0.5, 0.7]) {
            const at = { ...her, reducedMotion, shoutedFrom: { at: body.at, facing, radius: 14 } };
            gather.push(
              ...points(paid(HAND_GATHER, strike(age, { ...at, hits: [], energy: true }))),
            );
            flakes.push(
              ...points(
                paid(
                  REMEDY_CLEANSE,
                  strike(age, { ...at, hits: [hit({ ...body, damage: 0, removed: 2 })] }),
                ),
              ),
            );
          }
        }
        expect(gather.length).toBeGreaterThan(0);
        expect(flakes.length).toBeGreaterThan(0);
        expect(
          [...gather, ...flakes].filter((p) => p.y < 300 - tall - 8),
          where,
        ).toEqual([]);
        const box = REMEDY_CLEANSE.hitBounds?.({ x: 300, y: 300 });
        expect(box).toBeDefined();
        if (box !== undefined) {
          expect(
            flakes.filter(
              (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
            ),
            where,
          ).toEqual([]);
        }
      }
    }
  });
});

/** A player, a short creature and the tallest body, px tall. */
const PAYOFF_BODIES_7I3 = [28, 14, TALLEST_BODY];
