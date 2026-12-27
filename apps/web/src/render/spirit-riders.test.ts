import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { CastBeat } from "./attack-clock.js";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import {
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import {
  type CastArt,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
} from "./skill-signatures.js";
import { bearerSide, type Rider } from "./spirit-channel-vocab.js";
import { STEAL_SECONDS } from "./spirit-guards.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { CUT_SECONDS, cutHand, SPLINTER_SECONDS, WRIST_WRAP } from "./spirit-riders.js";
import { ASH, ASH_DARK, IRON, SPIRIT_CORE } from "./spirit-vocab.js";
import { cuffAt, offHandOf } from "./spirit-weapon-vocab.js";
import { SHED_SECONDS, WEAPON_LAY } from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

const SIX = [
  ["ritualist.weapon-of-aggression", "weapon-of-aggression", "aggression"],
  ["ritualist.splinter-weapon", "splinter-weapon", "splinter"],
  ["ritualist.warmongers-weapon", "warmongers-weapon", "warmongers"],
  ["ritualist.wailing-weapon", "wailing-weapon", "wailing"],
  ["ritualist.nightmare-weapon", "nightmare-weapon", "nightmare"],
  ["ritualist.weapon-of-fury", "weapon-of-fury", "fury"],
] as const satisfies readonly (readonly [string, string, Rider])[];
const AGGRESSION = "ritualist.weapon-of-aggression";
const SPLINTER = "ritualist.splinter-weapon";
const WARMONGERS = "ritualist.warmongers-weapon";
const WAILING = "ritualist.wailing-weapon";
const NIGHTMARE = "ritualist.nightmare-weapon";
const FURY = "ritualist.weapon-of-fury";

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

/** A player body of 28 px at 200, 300, its status 10 s old, its blade held forward at chest height. */
function bearer(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, {
    statusId,
    tall: 28,
    radius: 14,
    worn: [statusId],
    tip: { x: 232, y: chestAt({ x: 200, y: 300 }, 28).y },
    ...at,
  });
}

function cast(beat: CastBeat, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 232, y: 284 },
    feet: { x: 200, y: 300 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 5,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

const casting = (progress: number): CastBeat => ({
  phase: "casting",
  skillId: AGGRESSION,
  progress,
  seconds: 0.25,
});
const released = (since: number): CastBeat => ({ phase: "released", skillId: AGGRESSION, since });
const stopped = (since: number): CastBeat => ({
  phase: "stopped",
  skillId: AGGRESSION,
  since,
  progress: 0.5,
});

const visible = (all: readonly Mark[]): Mark[] => all.filter((mark) => mark.alpha > 0.001);

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => art.end?.paint(painter, frame, t));
}

function laid(art: CastArt, frame: CastFrame): Mark[] {
  return visible(
    marks((painter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    }),
  );
}

function struck(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return visible(
    marks((painter) => {
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    }),
  );
}

/** The cuff's links: its iron ovals at their full weight. */
const links = (all: Mark[]): Mark[] =>
  all.filter((m) => m.name === "strokePoints" && m.colour === IRON && m.width === 1.7);
/** The plain band: its one ash stroke, 2 px wide. */
const bands = (all: Mark[]): Mark[] =>
  all.filter((m) => m.name === "lineBetween" && m.colour === ASH && m.width === 2);
/** A shard standing: its dark under-stroke, 2.7 wide. */
const shards = (all: readonly Mark[]): number =>
  all.filter(
    (m) => m.name === "lineBetween" && m.colour === ASH_DARK && Math.abs(m.width - 2.7) < 1e-9,
  ).length;
/** A shard in flight: board A's dart's core head. */
const darts = (all: readonly Mark[]): Mark[] =>
  all.filter((m) => m.name === "fillCircle" && m.colour === SPIRIT_CORE && m.width === 1.8);

const centre = (mark: Mark): Point => ({
  x: mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length,
  y: mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length,
});

/** How low the first cuff link sits, px; NaN with none, so a test on it fails. */
const linkY = (all: Mark[]): number => {
  const [first] = links(all);
  return first === undefined ? Number.NaN : centre(first).y;
};

const lit = (all: Mark[]): boolean => all.some((mark) => mark.colour === SPIRIT_CORE);

/** The highest point any mark reaches, world y. */
const highest = (all: Mark[]): number =>
  all.reduce((top, mark) => Math.min(top, ...mark.points.map((p) => p.y)), Infinity);

/** The points of `all` that no box of `boxes` holds. */
function loose(boxes: readonly (Box | undefined)[], all: Mark[]): Point[] {
  return all.flatMap((mark) =>
    mark.points.filter(
      (p) =>
        !boxes.some(
          (box) =>
            box !== undefined &&
            p.x >= box.left &&
            p.x <= box.right &&
            p.y >= box.top &&
            p.y <= box.bottom,
        ),
    ),
  );
}

/** Eight directions round the compass. */
const COMPASS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});

/** A foe a rider struck, and the bearer it healed. */
const foe = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 260, y: 300 }, damage: 1, ...at });
const healedBearer = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 200, y: 300 }, damage: 0, healed: 1, ...at });
const interrupted = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x: 260, y: 300 }, damage: 0, interrupted: true, ...at });

describe("Channeling board F, the weapon spells (#5636)", () => {
  it.each(SIX)("%s has a cast, a rider on the blade and a strike", (id, status) => {
    const { cast: laying, onBody: art, impact } = signature(id);
    expect(laying).toBeDefined();
    expect(art.wantsTip).toBe(true);
    expect(art.end?.seconds).toBe(SHED_SECONDS);
    expect(impact).toBeDefined();
    expect(statusOf(id)).toBe(status);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  it("wraps Aggression's own wrist and lays the other five, by the catalog's target", () => {
    expect(getSkill(AGGRESSION)?.target).toBe("self");
    expect(signature(AGGRESSION).cast).toBe(WRIST_WRAP);
    for (const [id] of SIX) {
      const self = getSkill(id)?.target === "self";
      expect(signature(id).cast, id).toBe(self ? WRIST_WRAP : WEAPON_LAY);
    }
  });

  describe("the worn look", () => {
    it("paints each of the six its own tag on the same band", () => {
      const all = SIX.map(([id, status]) => worn(signature(id).onBody, bearer(status)));
      expect(new Set(all.map((seen) => JSON.stringify(seen))).size).toBe(6);
      const [first] = all;
      for (const seen of all) {
        expect(bands(seen)).toHaveLength(1);
        expect(bands(seen)).toEqual(bands(first ?? []));
      }
    });

    it.each(SIX)("%s: two links in the cuff", (id, status) => {
      expect(links(worn(signature(id).onBody, bearer(status)))).toHaveLength(2);
    });

    it.each(SIX)("%s: unlit at rest", (id, status) => {
      expect(lit(worn(signature(id).onBody, bearer(status)))).toBe(false);
    });

    it.each(SIX)("%s: with no blade, no band and the cuff at the rim's front", (id, status) => {
      const frame = bearer(status, { tip: undefined, facing: { x: -1, y: 0 } });
      const all = worn(signature(id).onBody, frame);
      expect(bands(all)).toHaveLength(0);
      const rim = { x: frame.at.x - frame.radius, y: chestAt(frame.at, frame.tall).y };
      const [a, b] = links(all).map(centre);
      const mid =
        a === undefined || b === undefined
          ? { x: NaN, y: NaN }
          : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      expect(Math.hypot(mid.x - rim.x, mid.y - rim.y)).toBeLessThan(1);
    });
  });

  describe("the end", () => {
    it.each(SIX)("%s: the same plain shed for every end", (id, status) => {
      const art = signature(id).onBody;
      const plain = bearer(status);
      for (const end of [
        { spentBy: id, endedBySwing: true },
        { spentBy: id, endedBySwing: false },
        { spentBy: "ritualist.brutal-weapon", endedBySwing: false },
        { spentBy: null, endedBySwing: true },
      ]) {
        for (const t of [0, 0.5, 0.9]) {
          expect(ended(art, { ...plain, ...end }, t)).toEqual(ended(art, plain, t));
        }
      }
      expect(lit(ended(art, plain, 0.1))).toBe(false);
      expect(linkY(ended(art, plain, 0.9))).toBeGreaterThan(linkY(ended(art, plain, 0)) + 3);
    });

    it("is drawn open under reduced motion, one still", () => {
      const art = signature(SPLINTER).onBody;
      const frame = bearer("splinter-weapon", { reducedMotion: true });
      expect(ended(art, frame, 0.1)).toEqual(ended(art, frame, 0.9));
      expect(ended(art, frame, 0.1)).toEqual(ended(art, bearer("splinter-weapon"), 1));
    });
  });

  describe("the settle", () => {
    it.each(SIX)("%s: plays for its first 0.4 s, lit only in the last 0.15 s", (id, status) => {
      const art = signature(id).onBody;
      const age = (seconds: number) => worn(art, bearer(status, { clock: 10 + seconds }));
      expect(age(0.1)).not.toEqual(age(0.9));
      expect(lit(age(0.1))).toBe(false);
      expect(lit(age(0.3))).toBe(true);
      expect(lit(age(0.9))).toBe(false);
    });

    it("is a still under reduced motion: the worn look, the tag lit for the beat", () => {
      const art = signature(NIGHTMARE).onBody;
      const frame = (clock: number) => bearer("nightmare-weapon", { clock, reducedMotion: true });
      expect(worn(art, frame(10.05))).toEqual(worn(art, frame(10.2)));
      expect(lit(worn(art, frame(10.3)))).toBe(true);
      expect(worn(art, frame(25))).toEqual(worn(art, bearer("nightmare-weapon")));
    });
  });

  describe("Aggression's wrist wrap", () => {
    it("coils three links round the wrist, under the line, flashing only once let go", () => {
      const coiling = laid(WRIST_WRAP, cast(casting(0.5)));
      const iron = coiling.filter((m) => m.name === "strokePoints" && m.colour === IRON);
      expect(iron).toHaveLength(3);
      expect(lit(coiling)).toBe(false);
      expect(lit(laid(WRIST_WRAP, cast(released(0.05))))).toBe(true);
      expect(lit(laid(WRIST_WRAP, cast(stopped(0.05))))).toBe(false);
      // The coil sits at the wrist, a blade back from the tip, not out along the facing.
      for (const link of iron) {
        expect(Math.abs(centre(link).x - 215)).toBeLessThan(8);
      }
    });

    it("is drawn coiled under reduced motion", () => {
      const still = (progress: number) =>
        laid(WRIST_WRAP, cast(casting(progress), { reducedMotion: true }));
      expect(still(0.1)).toEqual(still(0.9));
    });
  });

  describe("Splinter's shards", () => {
    const art = () => signature(SPLINTER).impact;
    const two = [foe({ at: { x: 260, y: 300 } }), foe({ at: { x: 320, y: 300 } })];

    it("flies a shard from the bearer's side to each splashed foe, then stands it there", () => {
      const frame = strike(0, { hits: two });
      expect(art().life(frame)).toBe(SPLINTER_SECONDS);
      const flying = darts(struck(art(), frame));
      expect(flying).toHaveLength(2);
      const feet = frame.casterFeet ?? { x: NaN, y: NaN };
      const tall = (feet.y - (frame.caster?.y ?? NaN)) / 0.75;
      for (const [index, dart] of flying.entries()) {
        const from = bearerSide(feet, tall, ACTOR_RADIUS, two[index]?.at ?? feet);
        const at = centre(dart);
        expect(Math.hypot(at.x - from.x, at.y - from.y)).toBeLessThan(1e-6);
      }
      const standing = struck(art(), strike(0.5, { hits: two }));
      expect(shards(standing)).toBe(2);
      expect(darts(standing)).toHaveLength(0);
    });

    it("draws nothing for the cast's own marked hit", () => {
      const mark = hit({ marked: true, damage: 0, applied: ["splinter-weapon"] });
      expect(art().life(strike(0.3, { hits: [mark] }))).toBe(0);
      expect(struck(art(), strike(0.3, { hits: [mark] }))).toEqual([]);
      expect(shards(struck(art(), strike(0.5, { hits: [mark, foe()] })))).toBe(1);
    });

    it("stands each shard alone with no flight when the bearer is not drawn", () => {
      const away = strike(0, { hits: two, caster: undefined, casterFeet: undefined });
      expect(shards(struck(art(), away))).toBe(2);
      expect(darts(struck(art(), away))).toHaveLength(0);
    });

    it("declares casterBounds and hitBounds", () => {
      expect(typeof art().casterBounds).toBe("function");
      expect(typeof art().hitBounds).toBe("function");
    });
  });

  describe("the cuts", () => {
    const one = (all: Mark[]): Point => {
      const [link] = links(all);
      return link === undefined ? { x: NaN, y: NaN } : centre(link);
    };

    it("shuts Warmonger's link on the off hand and Wailing's on the weapon hand", () => {
      const target = interrupted();
      const top = 300 - 28 - 8;
      const frame = strike(0.05, { hits: [target] });
      expect(signature(WARMONGERS).impact.life(frame)).toBe(CUT_SECONDS);
      const off = cuffAt(offHandOf(target.at, target.tall, ACTOR_RADIUS, target.facing), top);
      const weapon = cuffAt(step(chestAt(target.at, target.tall), target.facing), top);
      const castCut = struck(signature(WARMONGERS).impact, frame);
      const swingCut = struck(signature(WAILING).impact, frame);
      expect(links(castCut)).toHaveLength(1);
      expect(links(swingCut)).toHaveLength(1);
      expect(Math.hypot(one(castCut).x - off.x, one(castCut).y - off.y)).toBeLessThan(1e-6);
      expect(Math.hypot(one(swingCut).x - weapon.x, one(swingCut).y - weapon.y)).toBeLessThan(1e-6);
      expect(cutHand(target, true)).toEqual(offHandOf(target.at, 28, ACTOR_RADIUS, target.facing));
      expect(lit(castCut)).toBe(true);
    });

    it.each([WARMONGERS, WAILING])("%s: nothing for a hit without interrupted", (id) => {
      const frame = strike(0.05, { hits: [hit({ damage: 1 })] });
      expect(signature(id).impact.life(frame)).toBe(0);
      expect(struck(signature(id).impact, frame)).toEqual([]);
    });

    it.each([WARMONGERS, WAILING])("%s: nothing for a frame with no hits", (id) => {
      const frame = strike(0.05, { hits: [] });
      expect(signature(id).impact.life(frame)).toBe(0);
      expect(struck(signature(id).impact, frame)).toEqual([]);
    });
  });

  describe("Nightmare's steal", () => {
    const art = () => signature(NIGHTMARE).impact;

    it("runs and climbs for the foe it stole from and the bearer it healed, nothing with only the foe", () => {
      const both = strike(0.45, { hits: [foe(), healedBearer()] });
      expect(art().life(both)).toBe(STEAL_SECONDS);
      const all = struck(art(), both);
      expect(all.some((m) => m.name === "lineBetween" && m.colour === ASH_DARK)).toBe(true);
      expect(lit(all)).toBe(true);
      expect(lit(struck(art(), strike(0.1, { hits: [foe(), healedBearer()] })))).toBe(true);
      const alone = strike(0.45, { hits: [foe()] });
      expect(art().life(alone)).toBe(0);
      expect(struck(art(), alone)).toEqual([]);
    });

    it("declines a message it does not draw (#5935)", () => {
      const stolen = { kind: "life-stolen", targetId: "them", amount: 42 } as const;
      const healed = { kind: "heal", targetId: "me", amount: 42 } as const;
      const given = {
        kind: "status-applied",
        targetId: "ally",
        statusId: "nightmare-weapon",
        durationSeconds: 12,
      } as const;
      // The bearer at full Health gets no heal event; the cast steals nothing.
      expect(strikeSent(NIGHTMARE, [stolen])).toBeUndefined();
      expect(strikeSent(NIGHTMARE, [given])).toBeUndefined();
      expect(strikeSent(NIGHTMARE, [stolen, healed])?.hits).toHaveLength(2);
    });
  });

  it.each([FURY, AGGRESSION])("%s: life 0 for every frame", (id) => {
    const { impact } = signature(id);
    for (const hits of [
      [hit({ marked: true, damage: 0, applied: [statusOf(id)] })],
      [foe()],
      [healedBearer()],
      [interrupted()],
      [],
    ]) {
      expect(impact.life(strike(0.1, { hits }))).toBe(0);
      expect(impact.life(strike(0.1, { hits, energy: true }))).toBe(0);
    }
  });

  describe("on any body", () => {
    const BODIES = [
      { tall: 28, radius: 14 },
      { tall: 7, radius: 6 },
      { tall: TALLEST_BODY, radius: 26 },
    ];

    /** Every frame a rider paints on its body: settling, worn, each end beat; moving and still. */
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        const at = { ...frame, reducedMotion };
        for (const age of [0, 0.1, 0.25, 0.3, 0.39, 5]) {
          out.push(...worn(art, { ...at, clock: 10 + age }));
        }
        for (const t of [0, 0.2, 0.5, 0.8, 1]) {
          out.push(...ended(art, at, t));
        }
      }
      return visible(out);
    }

    /** Every frame a rider's strike paints, on foes facing `facing`: shards, cuts, the steal; moving and still. */
    function everyStrike(art: ImpactArt, tall: number, facing: Point): Mark[] {
      const hits = [
        foe({ tall, facing }),
        interrupted({ at: { x: 320, y: 300 }, tall, facing }),
        healedBearer({ tall, facing }),
      ];
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.05, 0.15, 0.25, 0.35, 0.45, 0.59, 0.7]) {
          out.push(...struck(art, strike(age, { hits, reducedMotion, at: { x: 260, y: 300 } })));
        }
      }
      return out;
    }

    it.each(SIX)(
      "%s: nothing reaches r+8 over any body at any facing, the tip straight above its head",
      (id, status) => {
        const { onBody: art, impact } = signature(id);
        for (const body of BODIES) {
          const line = 300 - body.tall - 8;
          for (const facing of COMPASS) {
            for (const over of [2, 10, 30]) {
              const frame = bearer(status, {
                ...body,
                facing,
                tip: { x: 200, y: 300 - body.tall - over },
              });
              expect(highest(everything(art, frame))).toBeGreaterThanOrEqual(line - 1e-9);
            }
            expect(highest(everyStrike(impact, body.tall, facing))).toBeGreaterThanOrEqual(
              line - 1e-9,
            );
          }
        }
      },
    );

    it("keeps Aggression's coil under the caster's line at every facing, the tip straight above its head", () => {
      const line = 300 - 28 - 8;
      for (const facing of COMPASS) {
        for (const over of [2, 10, 30]) {
          for (const reducedMotion of [false, true]) {
            for (const beat of [casting(0.2), casting(0.9), released(0.05), stopped(0.1)]) {
              const frame = cast(beat, {
                facing,
                reducedMotion,
                hand: { x: 200, y: 300 - 28 - over },
              });
              expect(highest(laid(WRIST_WRAP, frame))).toBeGreaterThanOrEqual(line - 1e-9);
            }
          }
        }
      }
    });

    it.each(SIX)("%s: everything stays in its bounds, wherever the blade is", (id, status) => {
      const { onBody: art, impact } = signature(id);
      for (const body of BODIES) {
        for (const tip of [
          { x: 200 + body.tall, y: 300 - body.tall * 0.5 },
          { x: 200 - body.tall, y: 300 },
          { x: 200, y: 300 - body.tall - 10 },
          undefined,
        ]) {
          const frame = bearer(status, { ...body, tip });
          const box = art.bounds(200, 300, body.tall, body.radius);
          expect(loose([box], everything(art, frame))).toEqual([]);
        }
        for (const facing of COMPASS) {
          const all = everyStrike(impact, body.tall, facing);
          const frame = strike(0, {});
          const boxes = [
            impact.bounds(260, 300, 14),
            ...[260, 320, 200].map((x) => impact.hitBounds?.({ x, y: 300 })),
            frame.caster === undefined ? undefined : impact.casterBounds?.(frame.caster),
          ];
          expect(loose(boxes, all)).toEqual([]);
        }
      }
    });

    it("declares casterBounds only for Splinter and Nightmare", () => {
      for (const [id] of SIX) {
        expect(signature(id).impact.casterBounds !== undefined, id).toBe(
          id === SPLINTER || id === NIGHTMARE,
        );
      }
    });
  });

  describe("reduced motion", () => {
    it("stands Splinter's shards, no flight, for the strike's life", () => {
      const art = signature(SPLINTER).impact;
      const at = (age: number) =>
        struck(
          art,
          strike(age, { hits: [foe(), foe({ at: { x: 300, y: 320 } })], reducedMotion: true }),
        );
      expect(at(0.01)).toEqual(at(0.7));
      expect(shards(at(0.01))).toBe(2);
      expect(darts(at(0.01))).toHaveLength(0);
    });

    it.each([WARMONGERS, WAILING])("%s: the link shut and the flash held, one still", (id) => {
      const art = signature(id).impact;
      const at = (age: number) =>
        struck(art, strike(age, { hits: [interrupted()], reducedMotion: true }));
      expect(at(0.01)).toEqual(at(0.35));
      expect(lit(at(0.35))).toBe(true);
    });

    it("lays Nightmare's run whole with the mend at full height", () => {
      const art = signature(NIGHTMARE).impact;
      const at = (age: number) =>
        struck(art, strike(age, { hits: [foe(), healedBearer()], reducedMotion: true }));
      expect(at(0.05)).toEqual(at(0.25));
      expect(at(0.35)).toEqual(at(0.55));
    });
  });
});

function step(p: Point, d: Point): Point {
  return { x: p.x + d.x * ACTOR_RADIUS, y: p.y + d.y * ACTOR_RADIUS };
}
