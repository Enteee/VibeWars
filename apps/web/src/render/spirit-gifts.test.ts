import { describe, expect, it } from "vitest";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { BINDING_RITUAL } from "./spirit-bindings.js";
import { hit, marks, nearCaster, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  onBodyOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { SPIRIT_GATHER } from "./spirit-channel.js";
import { SHARD_W } from "./spirit-channel-vocab.js";
import {
  ARMED_LEN,
  BEAD_ANGLES,
  beadAt,
  CLEANSE_FLAKE,
  CLEANSE_LIFT,
  CLEANSE_SHOULDERS,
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

/** Everything `art` paints for `frame`. */
function paid(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The cast's own message: her `marked` hit, nothing healed, struck or removed, no Energy. */
const CAST = { hits: [hit({ marked: true, damage: 0 })], energy: false };
/** A body healed, a foe struck, a body cleansed of `removed` conditions. */
const healedHit = (at = { x: 300, y: 300 }) => hit({ at, damage: 0, healed: 1, healedFor: 41 });
const struckHit = (at = { x: 300, y: 300 }) => hit({ at, damage: 1 });
const cleansedHit = (removed: number, at = { x: 300, y: 300 }) => hit({ at, damage: 0, removed });
/** The cleanse's flakes: each flake's dark centre, 0.35 of its radius. */
const flakes = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) =>
      mark.name === "fillCircle" &&
      mark.colour === ASH_DARK &&
      Math.abs(mark.width - CLEANSE_FLAKE * 0.35) < 1e-6,
  );
/** A growth shard's ash stroke. */
const shards = (all: readonly Mark[]): Mark[] =>
  all.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === SHARD_W,
  );
const centre = (mark: Mark): Point => ({
  x: mark.points.reduce((sum, q) => sum + q.x, 0) / mark.points.length,
  y: mark.points.reduce((sum, q) => sum + q.y, 0) / mark.points.length,
});
const inBox = (box: { left: number; top: number; right: number; bottom: number }, q: Point) =>
  q.x >= box.left && q.x <= box.right && q.y >= box.top && q.y <= box.bottom;

describe("Spawning Power board I, the creation triggers and the spirit (#5672)", () => {
  it.each(THREE)("%s wears the split shell and pays by its own impact", (id, status, art) => {
    const row = RITUALIST_SIGNATURES[id];
    expect(Object.keys(row ?? {}).sort()).toEqual(["cast", "impact", "onBody"]);
    expect(row?.impact).toBe(art);
    expect(onBodyOf(status)).toEqual({ skillId: id, art: GIFT_WORN });
    expect(seatedFamily([status])).toBe("creation");
  });

  it("binds Empowerment as board A's ritual", () => {
    expect(RITUALIST_SIGNATURES["ritualist.empowerment"]).toBe(BINDING_RITUAL);
  });

  it.each(THREE)("%s draws nothing for the cast's marked hit", (_id, _status, art) => {
    const frame = strike(0.1, CAST);
    expect(art.life(frame)).toBe(0);
    expect(paid(art, frame)).toEqual([]);
  });

  describe("BOON_PAYOFF", () => {
    it("climbs her healed hit, and gathers at her hand only with Energy", () => {
      const climb = paid(BOON_PAYOFF, strike(0.2, { hits: [healedHit()] }));
      expect(climb.length).toBeGreaterThan(0);
      const box = BOON_PAYOFF.hitBounds?.({ x: 300, y: 300 });
      expect(box).toBeDefined();
      expect(points(climb).every((q) => box !== undefined && inBox(box, q))).toBe(true);
      const both = paid(BOON_PAYOFF, strike(0.2, { hits: [healedHit()], energy: true }));
      const gather = paid(SPIRIT_GATHER, strike(0.2, { hits: [healedHit()], energy: true }));
      expect(gather.length).toBeGreaterThan(0);
      expect(both).toEqual([...gather, ...climb]);
    });

    it("gathers alone for Energy with no hit, played at her", () => {
      expect(BOON_PAYOFF.energyOnly).toBe(true);
      const frame = strike(0.2, { hits: [], energy: true });
      expect(BOON_PAYOFF.life(frame)).toBeGreaterThan(0);
      expect(paid(BOON_PAYOFF, frame)).toEqual(paid(SPIRIT_GATHER, frame));
    });

    it("climbs the same for 1 and 500 healed", () => {
      const one = hit({ damage: 0, healed: 1, healedFor: 1 });
      const many = hit({ damage: 0, healed: 1, healedFor: 500 });
      expect(paid(BOON_PAYOFF, strike(0.3, { hits: [one] }))).toEqual(
        paid(BOON_PAYOFF, strike(0.3, { hits: [many] })),
      );
    });

    it("keeps the gather inside casterBounds, the only payoff to declare it", () => {
      const frame = strike(0.2, { hits: [], energy: true });
      const { near, outside } = nearCaster(BOON_PAYOFF, frame, 60);
      expect(near).toBeGreaterThan(0);
      expect(outside).toEqual([]);
      expect("casterBounds" in GROWTH_SHARDS).toBe(false);
      expect("casterBounds" in GIFT_PAYOFF).toBe(false);
    });
  });

  describe("GROWTH_SHARDS", () => {
    it("stands one upright shard in each foe hit, whatever the caster", () => {
      const foes = [struckHit({ x: 300, y: 300 }), struckHit({ x: 420, y: 330 })];
      for (const caster of [
        { caster: { x: 200, y: 260 }, casterFeet: { x: 200, y: 281 } },
        { caster: { x: 500, y: 460 }, casterFeet: { x: 500, y: 481 } },
        { caster: undefined, casterFeet: undefined },
      ]) {
        const seen = shards(paid(GROWTH_SHARDS, strike(0.3, { hits: foes, ...caster })));
        expect(seen).toHaveLength(2);
        for (const mark of seen) {
          expect(mark.points[0]?.x).toBeCloseTo(mark.points[1]?.x ?? Number.NaN, 6);
        }
        expect(seen.map((mark) => mark.points[0]?.x)).toEqual([300, 420]);
      }
    });

    it("is the same for 1 and 3 damage, and grey: no core", () => {
      expect(paid(GROWTH_SHARDS, strike(0.3, { hits: [struckHit()] }))).toEqual(
        paid(GROWTH_SHARDS, strike(0.3, { hits: [hit({ damage: 3 })] })),
      );
      expect(lit(paid(GROWTH_SHARDS, strike(0.3, { hits: [struckHit()] })))).toBe(false);
    });
  });

  describe("GIFT_PAYOFF", () => {
    it("climbs each healed hit and drops removed flakes per hit, declaring removalHits", () => {
      expect(GIFT_PAYOFF.removalHits).toBe(true);
      const frame = strike(0.3, {
        hits: [{ ...healedHit({ x: 300, y: 300 }), removed: 2 }, healedHit({ x: 400, y: 300 })],
      });
      const seen = paid(GIFT_PAYOFF, frame);
      expect(flakes(seen)).toHaveLength(2);
      expect(points(seen).some((q) => Math.abs(q.x - 400) < 20)).toBe(true);
    });

    it("drops the flake alone on a body only cleansed", () => {
      const seen = paid(GIFT_PAYOFF, strike(0.3, { hits: [cleansedHit(1)] }));
      expect(flakes(seen)).toHaveLength(1);
      const climbOnly = paid(GIFT_PAYOFF, strike(0.3, { hits: [healedHit()] }));
      expect(flakes(climbOnly)).toHaveLength(0);
    });
  });

  describe("countedCleanse", () => {
    it.each([1, 2, 3])("paints %i flakes, each rising at most the lift", (n) => {
      const at = { x: 300, y: 300 };
      const shoulders = at.y - 28 * CLEANSE_SHOULDERS;
      for (const t of [0, 0.5, 1]) {
        const seen = flakes(
          marks((painter) => {
            countedCleanse(painter, at, 28, n, t, () => 0.5);
          }),
        );
        expect(seen).toHaveLength(n);
        for (const mark of seen) {
          // The dark centre sits a quarter radius under and right of the flake's.
          const y = centre(mark).y - CLEANSE_FLAKE * 0.25;
          expect(y).toBeGreaterThanOrEqual(shoulders - CLEANSE_LIFT - 1e-9);
        }
      }
    });
  });

  it("keeps every payoff under r+8 of the body it is on, and inside its hitBounds, at every facing", () => {
    for (const { tall } of BODIES) {
      for (const facing of FACINGS) {
        const at = { x: 300, y: 300 };
        const one = hit({ at, tall, facing, damage: 1, healed: 1, removed: 3 });
        for (const [, , art] of THREE) {
          for (const reducedMotion of [false, true]) {
            for (const age of [0, 0.1, 0.3, 0.5, 0.7]) {
              const seen = points(paid(art, strike(age, { hits: [one], reducedMotion })));
              const box = art.hitBounds?.(at);
              expect(box).toBeDefined();
              for (const q of seen) {
                expect(q.y).toBeGreaterThanOrEqual(at.y - tall - 8);
                expect(box !== undefined && inBox(box, q)).toBe(true);
              }
            }
          }
        }
      }
    }
    // The gather at her hand, under her own line.
    for (const age of [0, 0.2, 0.4]) {
      const frame = strike(age, { hits: [], energy: true });
      for (const q of points(paid(BOON_PAYOFF, frame))) {
        expect(q.y).toBeGreaterThanOrEqual((frame.casterFeet?.y ?? 0) - CASTER_TALL - 8);
      }
    }
  });

  it("draws still under reduced motion: one look for its whole life, nothing after", () => {
    const one = hit({ damage: 1, healed: 1, removed: 2 });
    for (const [, , art] of THREE) {
      const at = (age: number) => paid(art, strike(age, { hits: [one], reducedMotion: true }));
      expect(at(0).length).toBeGreaterThan(0);
      expect(at(0.3)).toEqual(at(0));
      expect(at(art.life(strike(0, { hits: [one] })))).toEqual([]);
    }
  });
});
