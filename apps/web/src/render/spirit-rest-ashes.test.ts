import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import type {
  CastFrame,
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
} from "./skill-signatures.js";
import {
  type AshKind,
  ASH_KINDS,
  ashSeat,
  ashTag,
  ashTagAt,
  CROWN,
  CROWNS,
  lid,
} from "./spirit-ash-vocab.js";
import { GATHER_SECONDS, SPIRIT_GATHER } from "./spirit-channel.js";
import { SHARD_W } from "./spirit-channel-vocab.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { ASH_PAYOUT, ASH_PAYOUT_SECONDS, OFFERING, PRICE_SECONDS } from "./spirit-rest-ashes.js";
import { ASH, IRON, SPIRIT_CORE, SPIRIT_GREEN } from "./spirit-vocab.js";
import { urnLidAt } from "./spirit-weapon-vocab.js";
import { SETTLE_SECONDS } from "./spirit-weapons.js";
import { CASTER_TALL } from "./steel-vocab.js";

const ITEMS = [
  ["ritualist.grasping-was-kuurong", "grasping-was-kuurong", "kuurong"],
  ["ritualist.cruel-was-daoshen", "cruel-was-daoshen", "daoshen"],
  ["ritualist.destructive-was-glaive", "destructive-was-glaive", "glaive"],
] as const;
const D_TEN: readonly AshKind[] = ASH_KINDS.filter(
  (kind) => !ITEMS.some(([, , item]) => item === kind),
);

/** Eight facings round the compass, up-right among them. */
const FACINGS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});
/** A player, a short creature and the tallest body. */
const BODIES = [
  { tall: 28, radius: 14 },
  { tall: 7, radius: 6 },
  { tall: TALLEST_BODY, radius: 26 },
];
/** Where the foes stand and the holder's feet were pinned. */
const FOE: Point = { x: 300, y: 300 };
const HOLDER: Point = { x: 200, y: 281 };

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

const isStroke = (mark: Mark): boolean =>
  mark.name === "strokePoints" || mark.name === "lineBetween" || mark.name === "strokeCircle";

/** The highest any of `seen` reaches, world y: a stroke's half width counted. */
function topOf(seen: readonly Mark[]): number {
  return Math.min(
    ...seen.flatMap((mark) => mark.points.map((p) => p.y - (isStroke(mark) ? mark.width / 2 : 0))),
  );
}

/** The highest point any mark reaches, world y: 7D1's measure for the urn it draws. */
const highest = (seen: readonly Mark[]): number =>
  seen.reduce((top, mark) => Math.min(top, ...mark.points.map((p) => p.y)), Infinity);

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

function ground(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((p) => art.paintGround(p, frame));
}

function air(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((p) => art.paintAir(p, frame));
}

function painted(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return [...ground(art, frame), ...air(art, frame)];
}

/** The shards in `seen`: 7F1's ash splinter, one stroke of its width each. */
const shards = (seen: readonly Mark[]): Mark[] =>
  seen.filter((m) => m.name === "lineBetween" && m.colour === ASH && m.width === SHARD_W);

/** The pins in `seen`: board A's stake, one iron ring on top each. */
const pins = (seen: readonly Mark[]): Mark[] =>
  seen.filter((m) => m.name === "strokeCircle" && m.colour === IRON && m.width === 1.1);

/** A drop's payout message, the foes at `hits`, the holder's feet pinned at `HOLDER`. */
const drop = (age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, {
    at: hits[0]?.at ?? FOE,
    radius: ACTOR_RADIUS,
    caster: { x: HOLDER.x, y: HOLDER.y - 21 },
    casterFeet: HOLDER,
    hits,
    shoutedFrom: { at: HOLDER, facing: { x: 1, y: 0 }, radius: ACTOR_RADIUS },
    ...at,
  });

/** A foe the drop reached, `damage` and `knocked` as given, at `at`. */
const foe = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: FOE, damage: 1, knocked: false, ...at });

/** Offering's land on a caster `tall` high at its feet `feet`, facing `facing`. */
const offering = (
  age: number,
  at: Partial<ImpactFrame> = {},
  tall = CASTER_TALL,
  feet: Point = HOLDER,
  facing: Point = { x: 1, y: 0 },
): ImpactFrame =>
  strike(age, {
    at: feet,
    caster: { x: feet.x, y: feet.y - tall * 0.75 },
    casterFeet: feet,
    hits: [],
    shoutedFrom: { at: feet, facing, radius: ACTOR_RADIUS },
    ...at,
  });

describe("Channeling, the ashes and the offering (#5661)", () => {
  describe("the payout", () => {
    it("paints a shard at each hit with damage and a pin at each hit knocked", () => {
      const hits = [
        foe({ at: { x: 300, y: 300 }, knocked: true }),
        foe({ at: { x: 340, y: 320 }, knocked: true }),
        foe({ at: { x: 260, y: 330 } }),
      ];
      const seen = painted(ASH_PAYOUT, drop(0.2, hits));
      expect(shards(seen)).toHaveLength(3);
      expect(pins(seen)).toHaveLength(2);
      // The pins are on the ground, the shards in the air.
      expect(shards(ground(ASH_PAYOUT, drop(0.2, hits)))).toEqual([]);
      expect(pins(air(ASH_PAYOUT, drop(0.2, hits)))).toEqual([]);
    });

    it("paints the pin alone for knocked without damage, the shard alone for damage unknocked", () => {
      const knockedOnly = painted(ASH_PAYOUT, drop(0.2, [foe({ damage: 0, knocked: true })]));
      expect(shards(knockedOnly)).toEqual([]);
      expect(pins(knockedOnly)).toHaveLength(1);
      expect(air(ASH_PAYOUT, drop(0.2, [foe({ damage: 0, knocked: true })]))).toEqual([]);
      const hurtOnly = painted(ASH_PAYOUT, drop(0.2, [foe()]));
      expect(shards(hurtOnly)).toHaveLength(1);
      expect(pins(hurtOnly)).toEqual([]);
      expect(ground(ASH_PAYOUT, drop(0.2, [foe()]))).toEqual([]);
      expect(ASH_PAYOUT.life(drop(0, [foe({ damage: 0, knocked: true })]))).toBe(
        ASH_PAYOUT_SECONDS,
      );
    });

    it("paints nothing for the cast's marked hit and nothing with no hits", () => {
      const cast = [
        hit({ at: HOLDER, damage: 0, marked: true, applied: ["grasping-was-kuurong"] }),
      ];
      expect(painted(ASH_PAYOUT, drop(0.1, cast))).toEqual([]);
      expect(ASH_PAYOUT.life(drop(0, cast))).toBe(0);
      // Even a marked hit hurt or knocked is the cast's mark, not a foe the drop reached.
      const markedHurt = [foe({ marked: true, knocked: true })];
      expect(painted(ASH_PAYOUT, drop(0.1, markedHurt))).toEqual([]);
      expect(painted(ASH_PAYOUT, drop(0.1, []))).toEqual([]);
      expect(ASH_PAYOUT.life(drop(0, []))).toBe(0);
      expect(ASH_PAYOUT.life(drop(0, [foe({ damage: 0 })]))).toBe(0);
    });

    it("paints the same shard and pin for any amount", () => {
      const once = painted(ASH_PAYOUT, drop(0.2, [foe({ damage: 1, knocked: true })]));
      const thrice = painted(ASH_PAYOUT, drop(0.2, [foe({ damage: 3, knocked: true })]));
      expect(thrice).toEqual(once);
    });

    it("stands the shards upright and still drives the pins with no caster and no holder seen", () => {
      const hits = [foe({ knocked: true }), foe({ at: { x: 360, y: 300 } })];
      const seen = painted(
        ASH_PAYOUT,
        drop(0.2, hits, { caster: undefined, casterFeet: undefined, shoutedFrom: undefined }),
      );
      expect(shards(seen)).toHaveLength(2);
      expect(pins(seen)).toHaveLength(1);
      for (const shard of shards(seen)) {
        expect(shard.points[0]?.x).toBeCloseTo(shard.points[1]?.x ?? Number.NaN, 9);
      }
    });

    it("points each shard away from the holder's pinned feet, whatever the caster is now", () => {
      const left = foe({ at: { x: 100, y: 281 } });
      const right = foe({ at: { x: 300, y: 281 } });
      const seen = shards(painted(ASH_PAYOUT, drop(0.2, [left, right])));
      // A shard runs from its tail, out on the holder's side, to its tip in the near rim.
      const [l, r] = seen;
      expect((l?.points[1]?.x ?? 0) - (l?.points[0]?.x ?? 0)).toBeLessThan(0);
      expect((r?.points[1]?.x ?? 0) - (r?.points[0]?.x ?? 0)).toBeGreaterThan(0);
      // The holder walked on: the pinned feet keep the shards still.
      const walked = shards(
        painted(ASH_PAYOUT, drop(0.2, [left, right], { casterFeet: { x: 260, y: 200 } })),
      );
      expect(walked).toEqual(seen);
    });

    it("draws nothing at the holder, between, or round the radius", () => {
      const hits = [
        foe({ at: { x: 300, y: 300 }, knocked: true }),
        foe({ at: { x: 120, y: 260 } }),
      ];
      for (const age of [0, 0.2, 0.5]) {
        const points = painted(ASH_PAYOUT, drop(age, hits)).flatMap((mark) => mark.points);
        for (const p of points) {
          const nearest = Math.min(
            ...hits.map((h) => Math.hypot(p.x - h.at.x, p.y - h.at.y - 0.3 * h.tall)),
          );
          expect(Math.hypot(p.x - HOLDER.x, p.y - HOLDER.y)).toBeGreaterThan(ACTOR_RADIUS);
          expect(nearest).toBeLessThan(ACTOR_RADIUS + 50);
        }
      }
    });

    it("drives the pin in over its first quarter, and is gone once played", () => {
      const knocked = [foe({ damage: 0, knocked: true })];
      const ring = (age: number) => pins(painted(ASH_PAYOUT, drop(age, knocked)))[0]?.points[2]?.y;
      expect(ring(0)).toBeGreaterThan(ring(ASH_PAYOUT_SECONDS * 0.25) ?? Infinity);
      expect(ring(ASH_PAYOUT_SECONDS * 0.3)).toBeCloseTo(ring(ASH_PAYOUT_SECONDS * 0.5) ?? 0, 9);
      expect(painted(ASH_PAYOUT, drop(ASH_PAYOUT_SECONDS + 0.01, [foe(), ...knocked]))).toEqual([]);
    });

    it("stands every shard and pin whole from the first frame under reduced motion", () => {
      const hits = [foe({ knocked: true }), foe({ at: { x: 360, y: 300 } })];
      const still = (age: number) => painted(ASH_PAYOUT, drop(age, hits, { reducedMotion: true }));
      expect(still(0)).toEqual(still(0.4));
      expect(pins(still(0))[0]?.points[2]?.y).toBeCloseTo(
        pins(painted(ASH_PAYOUT, drop(0.5, hits)))[0]?.points[2]?.y ?? 0,
        9,
      );
      expect(shards(still(0))).toHaveLength(2);
      expect(still(ASH_PAYOUT_SECONDS + 0.01)).toEqual([]);
    });

    it("never spends the core or the green", () => {
      const seen = painted(ASH_PAYOUT, drop(0.2, [foe({ knocked: true })]));
      expect(seen.some((m) => m.colour === SPIRIT_CORE || m.colour === SPIRIT_GREEN)).toBe(false);
    });
  });

  describe("the offering", () => {
    it("paints the gather only with energy, the price only with casterPaid", () => {
      const none = offering(0.3);
      expect(painted(OFFERING, none)).toEqual([]);
      expect(OFFERING.life(none)).toBe(0);
      const gathered = offering(0.3, { energy: true });
      expect(ground(OFFERING, gathered)).toEqual([]);
      expect(air(OFFERING, gathered)).toEqual(air(SPIRIT_GATHER, gathered));
      expect(air(OFFERING, gathered).length).toBeGreaterThan(0);
      expect(OFFERING.life(gathered)).toBe(GATHER_SECONDS);
      const paid = offering(0.3, { casterPaid: 82 });
      expect(ground(OFFERING, paid).length).toBeGreaterThan(0);
      expect(air(OFFERING, paid).length).toBeGreaterThan(0);
      expect(air(SPIRIT_GATHER, paid)).toEqual([]);
      expect(OFFERING.life(paid)).toBe(PRICE_SECONDS);
      // Both: each its own, the gather's marks and the price's together.
      const both = offering(0.3, { energy: true, casterPaid: 82 });
      expect(ground(OFFERING, both)).toEqual(ground(OFFERING, paid));
      expect(air(OFFERING, both)).toEqual([...air(SPIRIT_GATHER, both), ...air(OFFERING, paid)]);
    });

    it("paints the same price for casterPaid 1 and 500", () => {
      expect(painted(OFFERING, offering(0.4, { casterPaid: 1 }))).toEqual(
        painted(OFFERING, offering(0.4, { casterPaid: 500 })),
      );
    });

    it("paints nothing with the caster gone, and has no life then", () => {
      const gone = offering(0.3, {
        energy: true,
        casterPaid: 82,
        caster: undefined,
        casterFeet: undefined,
      });
      expect(painted(OFFERING, gone)).toEqual([]);
      expect(OFFERING.life(gone)).toBe(0);
    });

    it("stands at its end state under reduced motion: the gather closed, the price scattered", () => {
      const still = (age: number) =>
        painted(OFFERING, offering(age, { energy: true, casterPaid: 82, reducedMotion: true }));
      expect(still(0)).toEqual(still(0.5));
      expect(
        air(OFFERING, offering(0, { energy: true, reducedMotion: true })).every(
          (m) => m.colour === SPIRIT_CORE,
        ),
      ).toBe(true);
      expect(still(PRICE_SECONDS + 0.01)).toEqual([]);
    });

    it("spends the core only on the gather's point at the hand", () => {
      const paid = painted(OFFERING, offering(0.3, { casterPaid: 82 }));
      expect(paid.some((m) => m.colour === SPIRIT_CORE || m.colour === SPIRIT_GREEN)).toBe(false);
    });
  });

  describe("the lids and the tags", () => {
    it("paints each new item its own lid and its own tag", () => {
      const lids = ASH_KINDS.map((kind) =>
        JSON.stringify(marks((p) => lid(p, kind, { x: 0, y: 0 }))),
      );
      const tags = ASH_KINDS.map((kind) =>
        JSON.stringify(marks((p) => ashTag(p, kind, { x: 0, y: 0 }))),
      );
      expect(new Set(lids).size).toBe(ASH_KINDS.length);
      expect(new Set(tags).size).toBe(ASH_KINDS.length);
      for (const [, , kind] of ITEMS) {
        expect(marks((p) => lid(p, kind, { x: 0, y: 0 })).length).toBeGreaterThan(0);
        expect(marks((p) => ashTag(p, kind, { x: 0, y: 0 })).length).toBeGreaterThan(2);
      }
    });

    it("stands each crown under the knot's, so the seat never moves", () => {
      expect(CROWN).toBeCloseTo(4.25, 9);
      expect(CROWN).toBe(CROWNS.xiko);
      expect(CROWNS.kuurong).toBeCloseTo(3.35, 9);
      expect(CROWNS.daoshen).toBeCloseTo(2.4, 9);
      // The blade stands 4 units; its lit front edge's half stroke reaches the knot's line.
      expect(CROWNS.glaive).toBeGreaterThanOrEqual(4);
      for (const [, , kind] of ITEMS) {
        expect(CROWNS[kind]).toBeLessThanOrEqual(CROWN);
      }
    });

    it("leaves board D's ten painting exactly as they did", () => {
      let hash = 0;
      const out: string[] = [];
      for (const kind of D_TEN) {
        const seen = marks((p) => {
          lid(p, kind, { x: 100, y: 200 });
          ashTag(p, kind, { x: 120, y: 210 });
        });
        const text = JSON.stringify(
          seen.map((m) => [
            m.name,
            m.colour,
            +m.width.toFixed(4),
            +m.alpha.toFixed(4),
            m.points.map((q) => [+q.x.toFixed(3), +q.y.toFixed(3)]),
          ]),
        );
        for (let index = 0; index < text.length; index += 1) {
          hash = (Math.imul(hash, 31) + text.charCodeAt(index)) >>> 0;
        }
        out.push(`${kind} ${String(seen.length)}`);
      }
      // Measured on main before board H's three were added.
      expect(out.join(" ")).toBe(
        "kaolai 8 tsungrai 8 xinrae 14 mingson 9 tanasen 9 khanhei 8 liming 13 xiko 11 naomei 8 sogolon 8",
      );
      expect(hash).toBe(263541607);
    });

    it("never spends the core or the green on an unlit lid or tag", () => {
      for (const [, , kind] of ITEMS) {
        const seen = marks((p) => {
          lid(p, kind, { x: 0, y: 0 });
          ashTag(p, kind, { x: 10, y: 0 });
        });
        expect(seen.some((m) => m.colour === SPIRIT_CORE || m.colour === SPIRIT_GREEN)).toBe(false);
      }
    });
  });

  describe("the three items on 7D1's urn", () => {
    it.each(ITEMS)("%s holds its own lid on 7D1's urn, in the same seat", (id, status) => {
      const held = marks((p) => {
        signature(id).onBody.paintOver(p, holder(status));
      });
      const plain = marks((p) => {
        signature("ritualist.protective-was-kaolai").onBody.paintOver(
          p,
          holder("protective-was-kaolai"),
        );
      });
      expect(held).not.toEqual(plain);
      // The urn's body is the same: only the lid and tag differ.
      expect(held[0]).toEqual(plain[0]);
    });

    it.each(ITEMS)("%s plays the same unlit tip for every end", (id, status) => {
      const { onBody: art } = signature(id);
      const ended = (frame: OnBodyFrame) => marks((p) => art.end?.paint(p, frame, 0.6));
      const plain = ended(holder(status));
      expect(plain.length).toBeGreaterThan(0);
      expect(ended(holder(status, { spentBy: id }))).toEqual(plain);
      expect(plain.some((m) => m.colour === SPIRIT_CORE && m.name !== "fillPoints")).toBe(false);
    });
  });

  describe("on any body, at any facing", () => {
    /** Every frame an item paints on a body: forming, held, each end beat, moving and still. */
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        const at = { ...frame, reducedMotion };
        for (const age of [0, SETTLE_SECONDS * 0.5, 0.35, 5, 5.7]) {
          out.push(
            ...marks((p) => {
              art.paintUnder(p, { ...at, clock: 10 + age });
              art.paintOver(p, { ...at, clock: 10 + age });
            }),
          );
        }
        for (const t of [0, 0.2, 0.5, 0.8, 1]) {
          out.push(...marks((p) => art.end?.paint(p, at, t)));
        }
      }
      return out;
    }

    /** Every payout frame on foes `tall` high at `FOE`, the holder pinned off `facing`. */
    function everyPayout(tall: number, facing: Point | undefined): Mark[] {
      const hits = [foe({ tall, knocked: true }), foe({ tall, damage: 0, knocked: true })];
      const shoutedFrom =
        facing === undefined
          ? undefined
          : {
              at: { x: FOE.x - facing.x * 80, y: FOE.y - facing.y * 80 },
              facing,
              radius: ACTOR_RADIUS,
            };
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.05, 0.15, 0.3, 0.6, 0.79]) {
          out.push(...painted(ASH_PAYOUT, drop(age, hits, { shoutedFrom, reducedMotion })));
        }
      }
      return out;
    }

    /** Every Offering frame on a caster `tall` high, facing `facing`. */
    function everyOffering(tall: number, facing: Point): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.1, 0.3, 0.5, 0.8, 1.1]) {
          out.push(
            ...painted(
              OFFERING,
              offering(age, { energy: true, casterPaid: 82, reducedMotion }, tall, FOE, facing),
            ),
          );
        }
      }
      return out;
    }

    it.each(ITEMS)("%s: nothing the urn paints reaches r+8 over any body", (id, status) => {
      const { onBody: art } = signature(id);
      for (const body of BODIES) {
        const line = 300 - body.tall - 8;
        for (const facing of FACINGS) {
          const frame = holder(status, { ...body, facing });
          expect(
            highest(everything(art, frame)),
            `${String(body.tall)} facing ${JSON.stringify(facing)}`,
          ).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it.each(ITEMS)("%s: the cast stays under its caster's line at any facing", (id) => {
      const line = 300 - CASTER_TALL - 8;
      for (const facing of FACINGS) {
        for (const progress of [0, 0.3, 0.6, 1]) {
          const all = marks((p) => {
            const art = signature(id).cast;
            const frame = casting({
              facing,
              beat: { phase: "casting", skillId: id, progress, seconds: 1 },
            });
            art.paintGround(p, frame);
            art.paintAir(p, frame);
          });
          expect(all.length).toBeGreaterThan(0);
          expect(highest(all)).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it("seats each new lid and tag, as drawn and stroke widths counted, under r+8 at every facing", () => {
      for (const body of BODIES) {
        const line = 300 - body.tall - 8;
        for (const facing of FACINGS) {
          const holding = { at: { x: 200, y: 300 }, ...body, facing };
          const b = ashSeat(holding);
          for (const [, , kind] of ITEMS) {
            const drawn = marks((painter) => {
              lid(painter, kind, urnLidAt(b, 0, facing));
              ashTag(painter, kind, ashTagAt(holding, b));
            });
            expect(topOf(drawn)).toBeGreaterThanOrEqual(line - 1e-9);
          }
        }
      }
    });

    it("holds the shard and the pin under r+8 over any foe, thrown from any side", () => {
      for (const body of BODIES) {
        const line = FOE.y - body.tall - 8;
        for (const facing of [...FACINGS, undefined]) {
          const seen = everyPayout(body.tall, facing);
          expect(shards(seen).length).toBeGreaterThan(0);
          expect(topOf(seen), String(body.tall)).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it("holds the gather and the price under r+8 over any caster, at any facing", () => {
      for (const body of BODIES) {
        // The frame reads a caster no shorter than its hand's 8 px floor (`casterOf`).
        const tall = Math.max(body.tall, 8 / 0.75);
        const line = FOE.y - tall - 8;
        for (const facing of FACINGS) {
          expect(topOf(everyOffering(body.tall, facing))).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it("keeps the payout in its hitBounds and bounds, and declares no casterBounds", () => {
      expect("casterBounds" in ASH_PAYOUT).toBe(false);
      for (const body of BODIES) {
        for (const facing of [...FACINGS, undefined]) {
          const seen = everyPayout(body.tall, facing);
          expect(inside(ASH_PAYOUT.hitBounds?.(FOE) ?? ASH_PAYOUT.bounds(0, 0, 0), seen)).toBe(
            true,
          );
          expect(inside(ASH_PAYOUT.bounds(FOE.x, FOE.y, ACTOR_RADIUS), seen)).toBe(true);
        }
      }
    });

    it("keeps the gather and the price in casterBounds and bounds", () => {
      for (const body of BODIES) {
        for (const facing of FACINGS) {
          const seen = everyOffering(body.tall, facing);
          const hand = { x: FOE.x, y: FOE.y - body.tall * 0.75 };
          expect(inside(OFFERING.casterBounds?.(hand) ?? OFFERING.bounds(0, 0, 0), seen)).toBe(
            true,
          );
          expect(inside(OFFERING.bounds(FOE.x, FOE.y, ACTOR_RADIUS), seen)).toBe(true);
        }
      }
    });
  });
});

/** A player body of 28 px at 200, 300 holding `statusId`, applied at 10 s, now 20 s. */
function holder(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, { statusId, tall: 28, radius: 14, worn: [statusId], endsAt: 61, ...at });
}

function casting(at: Partial<CastFrame> = {}): CastFrame {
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
