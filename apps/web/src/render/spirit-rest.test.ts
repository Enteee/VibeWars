import { describe, expect, it } from "vitest";

import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
} from "./skill-signatures.js";
import { GATHER_SECONDS } from "./spirit-channel.js";
import { type ChannelBody, gatherPoint } from "./spirit-channel-vocab.js";
import { BITE_STILL_SECONDS } from "./spirit-hexes.js";
import { MEND_SECONDS, TALLEST_BODY } from "./spirit-menders.js";
import {
  CARETAKER_STRIKE,
  CLAMOR_SPREAD,
  DRAG_BITE,
  DRAG_BITE_SECONDS,
  LAMENTATION,
  PAINFUL_BOND,
  RENEWING_SURGE,
  SURGE_TAP,
  TAP_RUN_SECONDS,
} from "./spirit-rest.js";
import {
  dragPts,
  SEAT_TALL,
  spread,
  SPREAD_CEIL,
  SPREAD_W,
  spreadEnd,
  tapPts,
  YOKE_HALF,
  YOKE_Y,
} from "./spirit-rest-vocab.js";
import { HAND_STRIKE, STRIKE_SECONDS } from "./spirit-strikes.js";
import { ASH, ASH_DARK, IRON, SPIRIT_CORE } from "./spirit-vocab.js";
import { barLine, hemOf } from "./spirit-weapon-vocab.js";
import { SETTLE_SECONDS, SHED_SECONDS } from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

/** Eight and sixteen directions round the compass. */
const round = (count: number): Point[] =>
  Array.from({ length: count }, (_, index) => {
    const a = (index / count) * 2 * Math.PI;
    return { x: Math.cos(a), y: Math.sin(a) };
  });
const COMPASS = round(8);
const SIXTEEN = round(16);

/** The bodies the line is held over: a player, a binding spirit, a short creature, the tallest. */
const PLAYER: ChannelBody = { at: { x: 300, y: 300 }, tall: 14 * (28 / 12), radius: 14 };
const BODIES: Readonly<Record<string, ChannelBody>> = {
  player: PLAYER,
  "binding spirit": { at: { x: 300, y: 300 }, tall: 30, radius: 12.5 },
  "short creature": { at: { x: 300, y: 300 }, tall: 7, radius: 6 },
  tallest: { at: { x: 300, y: 300 }, tall: TALLEST_BODY, radius: 26 },
};

const HEXES: readonly [string, OnBodyArt][] = [
  ["Painful Bond", art(PAINFUL_BOND.onBody)],
  ["Lamentation", art(LAMENTATION.onBody)],
  ["Renewing Surge", art(RENEWING_SURGE.onBody)],
];

function art(onBodyArt: OnBodyArt | undefined): OnBodyArt {
  if (onBodyArt === undefined) {
    throw new Error("a hex has an onBody art");
  }
  return onBodyArt;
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

/** A fill pressed flat on a line: two or more of its points held exactly on it. */
function flattened(seen: readonly Mark[], line: number): Mark[] {
  return seen.filter(
    (mark) =>
      (mark.name === "fillPoints" || mark.name === "strokePoints") &&
      mark.points.filter((p) => Math.abs(p.y - line) < 1e-9).length >= 2,
  );
}

function painted(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((p) => {
    art.paintGround(p, frame);
    art.paintAir(p, frame);
  });
}

/** A body's frame for its hex worn at `clock`, the status on at 10 s. */
const worn = (body: ChannelBody, facing: Point, clock: number, at: Partial<OnBodyFrame> = {}) =>
  onBody(clock, {
    at: body.at,
    tall: body.tall,
    radius: body.radius,
    facing,
    endsAt: 28,
    ...at,
  });

function bodyMarks(look: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((p) => {
    look.paintUnder(p, frame);
    look.paintOver(p, frame);
  });
}

function endMarks(look: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((p) => look.end?.paint(p, frame, t));
}

/** Everything a hex paints over its seats' life: settling, worn, ending. */
function lifeMarks(look: OnBodyArt, body: ChannelBody, facing: Point): Mark[] {
  return [
    ...[0, 0.3, 0.7, 0.95].flatMap((k) =>
      bodyMarks(look, worn(body, facing, 10 + k * SETTLE_SECONDS)),
    ),
    ...bodyMarks(look, worn(body, facing, 14)),
    ...[0, 0.4, 0.9].flatMap((t) => endMarks(look, worn(body, facing, 14), t)),
  ];
}

/** A hit by `body`, facing `facing`. */
const hitOn = (body: ChannelBody, at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: body.at, tall: body.tall, ...at });

const biting = (at: Partial<ImpactHit> = {}) => hit({ marked: true, damage: 1, ...at });
const pulse = (at: Partial<ImpactHit> = {}) => hit({ marked: false, damage: 1, ...at });
const foe = (at: Partial<ImpactHit> = {}) => hit({ targeted: true, damage: 1, ...at });

/** The streaks of a spread: its dark under-stroke out of a foe's chest, a spread's width. */
const streaks = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" &&
      mark.colour === ASH_DARK &&
      mark.width <= SPREAD_W + 0.8 + 1e-9 &&
      mark.width >= (SPREAD_W + 0.8) * 0.4 - 1e-9 &&
      Math.abs(mark.width - 2.7) > 1e-9 &&
      (mark.points[0]?.x ?? 0) >= 250,
  );
/** A shard standing: its dark under-stroke, 2.7 wide. */
const shards = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" && mark.colour === ASH_DARK && Math.abs(mark.width - 2.7) < 1e-9,
  );
/** The release's streak: its dark under-stroke, 3 wide at most, from the caster's hand. */
const releases = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" &&
      mark.colour === ASH_DARK &&
      mark.width > 2.7 &&
      (mark.points[0]?.x ?? 0) < 250,
  ).length;
/** The gather's streaks drawn in toward the hand. */
const gatherStreaks = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 0.7)
    .length;
/** The drag bite's core along the laid chain. */
const biteCores = (seen: readonly Mark[]): Mark[] =>
  seen.filter((mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_CORE);
/** The climb's core thread, 7C1's mend. */
const climbs = (seen: readonly Mark[]): Mark[] =>
  seen.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_CORE && mark.width === 2.2,
  );

describe("the drag bite (#5660)", () => {
  it("paints on a hit marked with damage 1: the chain lit along the drag", () => {
    const frame = strike(0.1, { hits: [biting()] });
    expect(DRAG_BITE.life(frame)).toBe(DRAG_BITE_SECONDS);
    const seen = painted(DRAG_BITE, frame);
    const { h, head } = dragPts(hit(), { x: -1, y: -0 });
    const core = biteCores(seen);
    expect(core).toHaveLength(1);
    expect(core[0]?.points[0]?.x).toBeCloseTo(h.x, 6);
    expect(core[0]?.points[1]?.y).toBeCloseTo(head.y, 6);
    // Behind the bearer: it faces +x, the drag lies toward -x and down-screen.
    expect(head.x).toBeLessThan(300);
    expect(head.y).toBeGreaterThan(hemOf(hit().at).y);
  });

  it("paints nothing on a marked hit with damage 0, an unmarked one with damage 1, or a dead one", () => {
    for (const struck of [
      biting({ damage: 0 }),
      hit({ marked: false, damage: 1 }),
      biting({ dead: true }),
    ]) {
      const frame = strike(0.1, { hits: [struck] });
      expect(DRAG_BITE.life(frame)).toBe(0);
      expect(painted(DRAG_BITE, frame)).toEqual([]);
    }
    expect(painted(DRAG_BITE, strike(DRAG_BITE_SECONDS, { hits: [biting()] }))).toEqual([]);
  });

  it("has life 0 without a bite", () => {
    expect(DRAG_BITE.life(strike(0, { hits: [] }))).toBe(0);
    expect(DRAG_BITE.life(strike(0, { hits: [biting({ damage: 0 })], energy: true }))).toBe(0);
  });

  it("bites only the hits that bite, the same for damage 1 and damage 3", () => {
    const two = strike(0.2, {
      hits: [biting(), biting({ at: { x: 400, y: 300 }, marked: false }), biting({ damage: 3 })],
    });
    expect(biteCores(painted(DRAG_BITE, two))).toHaveLength(2);
    const one = painted(DRAG_BITE, strike(0.2, { hits: [biting()] }));
    const three = painted(DRAG_BITE, strike(0.2, { hits: [biting({ damage: 3 })] }));
    expect(three).toEqual(one);
  });
});

describe("the tap run and the end's gather (#5660)", () => {
  it("paints the run on a bitten hit and nothing on the cast's marked hit", () => {
    const run = strike(0.2, { hits: [pulse()] });
    expect(SURGE_TAP.life(run)).toBe(TAP_RUN_SECONDS);
    const seen = painted(SURGE_TAP, run);
    expect(seen.length).toBeGreaterThan(0);
    // The core point at the chest.
    const { ch } = tapPts(hit());
    expect(
      seen.some(
        (mark) =>
          mark.name === "fillCircle" &&
          mark.colour === SPIRIT_CORE &&
          Math.abs((mark.points[0]?.y ?? 0) - ch.y) < 1e-9,
      ),
    ).toBe(true);
    expect(gatherStreaks(seen)).toBe(0);
    const cast = strike(0.2, { hits: [hit({ marked: true, damage: 0 })] });
    expect(SURGE_TAP.life(cast)).toBe(0);
    expect(painted(SURGE_TAP, cast)).toEqual([]);
    expect(painted(SURGE_TAP, strike(TAP_RUN_SECONDS, { hits: [pulse()] }))).toEqual([]);
  });

  it("paints the gather at the hand only for energy with no hits, and declares energyOnly", () => {
    expect(SURGE_TAP.energyOnly).toBe(true);
    const end = strike(0.2, { hits: [], energy: true });
    expect(SURGE_TAP.life(end)).toBe(GATHER_SECONDS);
    expect(gatherStreaks(painted(SURGE_TAP, end))).toBeGreaterThan(0);
    // Energy with a pulse is the run alone: the end is its own message.
    const both = painted(SURGE_TAP, strike(0.2, { hits: [pulse()], energy: true }));
    expect(gatherStreaks(both)).toBe(0);
    // The caster gone: nothing.
    expect(
      painted(
        SURGE_TAP,
        strike(0.2, { hits: [], energy: true, caster: undefined, casterFeet: undefined }),
      ),
    ).toEqual([]);
  });

  it("has life 0 for a frame with neither", () => {
    expect(SURGE_TAP.life(strike(0, { hits: [] }))).toBe(0);
    expect(SURGE_TAP.life(strike(0, { hits: [hit({ marked: true })] }))).toBe(0);
    expect(SURGE_TAP.life(strike(0, { hits: [hit({ damage: 0 })], energy: false }))).toBe(0);
  });

  it("runs the same for damage 1 and damage 3", () => {
    for (const age of [0.05, 0.3, 0.5]) {
      expect(painted(SURGE_TAP, strike(age, { hits: [pulse({ damage: 3 })] }))).toEqual(
        painted(SURGE_TAP, strike(age, { hits: [pulse()] })),
      );
    }
  });
});

describe("Clamor's spread (#5660)", () => {
  const near = { x: 360, y: 290 };
  const far = { x: 280, y: 350 };
  const order = [
    [foe(), hit({ at: near, damage: 1 }), hit({ at: far, damage: 1 })],
    [hit({ at: far, damage: 1 }), foe(), hit({ at: near, damage: 1 })],
  ];

  it("paints the hand strike plus one streak and one shard per other hit, from the targeted one, in any order", () => {
    const ends = order.map((hits) => {
      const frame = strike(0.05, { hits });
      expect(CLAMOR_SPREAD.life(frame)).toBe(STRIKE_SECONDS);
      const seen = painted(CLAMOR_SPREAD, frame);
      const hand = painted(HAND_STRIKE, frame);
      expect(seen.slice(0, hand.length)).toEqual(hand);
      expect(releases(seen)).toBe(1);
      const out = streaks(seen.slice(hand.length));
      expect(out).toHaveLength(2);
      expect(shards(seen)).toHaveLength(3);
      // Out of the targeted foe's chest.
      const chest = chestAt({ x: 300, y: 300 }, 28);
      for (const streak of out) {
        expect(streak.points[0]?.x).toBeCloseTo(chest.x, 6);
        expect(streak.points[0]?.y).toBeCloseTo(chest.y, 6);
      }
      return out
        .map(
          (streak) =>
            `${String(streak.points[1]?.x.toFixed(6))},${String(streak.points[1]?.y.toFixed(6))}`,
        )
        .sort();
    });
    expect(ends[1]).toEqual(ends[0]);
  });

  it("with no targeted hit, paints the shards and no streak or release", () => {
    const frame = strike(0.1, {
      hits: [hit({ at: near, damage: 1 }), hit({ at: far, damage: 1 })],
    });
    const seen = painted(CLAMOR_SPREAD, frame);
    expect(shards(seen)).toHaveLength(2);
    expect(streaks(seen)).toEqual([]);
    expect(releases(seen)).toBe(0);
    // The caster gone too: the shards upright.
    const gone = painted(CLAMOR_SPREAD, { ...frame, caster: undefined, casterFeet: undefined });
    expect(shards(gone)).toHaveLength(2);
  });

  it("on a lone foe is the hand strike alone", () => {
    const frame = strike(0.1, { hits: [foe()] });
    expect(painted(CLAMOR_SPREAD, frame)).toEqual(painted(HAND_STRIKE, frame));
  });

  it("paints the same for damage 1 and damage 3", () => {
    for (const age of [0.05, 0.3, 0.55]) {
      const one = painted(CLAMOR_SPREAD, strike(age, { hits: order[0] ?? [] }));
      const three = painted(
        CLAMOR_SPREAD,
        strike(age, { hits: (order[0] ?? []).map((h) => ({ ...h, damage: 3 })) }),
      );
      expect(three).toEqual(one);
    }
  });
});

describe("Caretaker's climb (#5660)", () => {
  const me = { x: 200, y: 281 };

  it("paints the climb only at a non-targeted hit with healed 1 or more", () => {
    const frame = strike(0.4, {
      hits: [foe(), hit({ at: me, damage: 0, healed: 1 })],
      energy: true,
    });
    expect(CARETAKER_STRIKE.life(frame)).toBe(Math.max(STRIKE_SECONDS, MEND_SECONDS));
    const climb = climbs(painted(CARETAKER_STRIKE, frame));
    expect(climb).toHaveLength(1);
    expect(climb[0]?.points[0]?.x).toBeCloseTo(me.x, 6);
    // A heal on the foe it was cast on is no climb, nor a hit with nothing healed.
    for (const hits of [[foe({ healed: 1 })], [foe(), hit({ at: me, damage: 0 })]]) {
      expect(climbs(painted(CARETAKER_STRIKE, strike(0.4, { hits })))).toEqual([]);
    }
  });

  it("with no energy and no healed hit, paints exactly what the hand strike paints", () => {
    for (const age of [0, 0.1, 0.3, 0.55, 0.7]) {
      const frame = strike(age, { hits: [foe()] });
      expect(CARETAKER_STRIKE.life(frame)).toBe(HAND_STRIKE.life(frame));
      expect(painted(CARETAKER_STRIKE, frame)).toEqual(painted(HAND_STRIKE, frame));
    }
  });
});

describe("the three seats (#5660)", () => {
  it("settles, wears and ends each hex at its seat", () => {
    const body = PLAYER;
    const facing = { x: 1, y: 0 };
    const [, bond] = HEXES[0] ?? [];
    const [, lament] = HEXES[1] ?? [];
    const [, surge] = HEXES[2] ?? [];
    if (bond === undefined || lament === undefined || surge === undefined) {
      throw new Error("three hexes");
    }
    const frame = worn(body, facing, 14);
    // The yoke: the iron bar across the top, YOKE_Y over the centre, 2 * YOKE_HALF wide.
    const centre = body.at.y - body.tall * 0.55;
    const bar = marks((p) => bond.paintOver(p, frame)).filter(
      (mark) => mark.name === "lineBetween" && mark.colour === IRON && mark.width === 2.2,
    );
    expect(bar).toHaveLength(1);
    expect(bar[0]?.points[0]?.y).toBeCloseTo(centre - (YOKE_Y * body.tall) / SEAT_TALL, 6);
    expect((bar[0]?.points[1]?.x ?? 0) - (bar[0]?.points[0]?.x ?? 0)).toBeCloseTo(2 * YOKE_HALF, 6);
    // Its stakes on the ground, under the body.
    expect(marks((p) => bond.paintUnder(p, frame)).length).toBeGreaterThan(0);
    // The drag: all of it on the ground, behind.
    expect(marks((p) => lament.paintOver(p, frame))).toEqual([]);
    const laid = marks((p) => lament.paintUnder(p, frame));
    expect(laid.some((mark) => mark.colour === ASH_DARK && mark.width === 3.4)).toBe(true);
    // The tap: the disc at the chest over the body, the stake under it.
    const chest = chestAt(body.at, body.tall);
    expect(
      marks((p) => surge.paintOver(p, frame)).some(
        (mark) =>
          mark.name === "fillCircle" &&
          mark.colour === IRON &&
          Math.abs((mark.points[0]?.y ?? 0) - chest.y) < 1e-9,
      ),
    ).toBe(true);
    for (const [name, look] of HEXES) {
      // Settling fainter than worn; ending fading to nothing; 7B2's end.
      const alphaOf = (seen: Mark[]) => Math.max(...seen.map((mark) => mark.alpha));
      const settling = bodyMarks(look, worn(body, facing, 10.02));
      expect(settling.length, name).toBeGreaterThan(0);
      expect(look.end?.seconds, name).toBe(SHED_SECONDS);
      expect(alphaOf(endMarks(look, frame, 0.9)), name).toBeLessThan(
        alphaOf(bodyMarks(look, frame)),
      );
    }
  });

  it("lays the drag's far stake down-screen of the hem at sixteen facings", () => {
    for (const body of Object.values(BODIES)) {
      for (const facing of SIXTEEN) {
        const { stake } = dragPts(body, { x: -facing.x, y: -facing.y });
        expect(stake.y).toBeGreaterThan(hemOf(body.at).y);
      }
    }
  });
});

describe("the spread's end (#5660)", () => {
  it("holds the far end SPREAD_CEIL under the struck foe's line at sixteen angles", () => {
    for (const body of Object.values(BODIES)) {
      for (const d of SIXTEEN) {
        for (const reach of [12, 60]) {
          const other = { at: { x: 300 + d.x * reach, y: 300 + d.y * reach }, tall: body.tall };
          const e = spreadEnd(body, other);
          expect(e.y).toBeGreaterThanOrEqual(barLine(body.at, body.tall) + SPREAD_CEIL - 1e-9);
        }
      }
    }
  });
});

describe("r+8 on board H (#5660)", () => {
  for (const [name, body] of Object.entries(BODIES)) {
    const line = barLine(body.at, body.tall);

    it(`holds every seat and payoff under the ${name}'s line at eight facings`, () => {
      for (const facing of COMPASS) {
        const seen: Mark[] = [];
        for (const [, look] of HEXES) {
          seen.push(...lifeMarks(look, body, facing));
        }
        for (const age of [0, 0.1, 0.25, 0.45]) {
          seen.push(
            ...painted(DRAG_BITE, strike(age, { hits: [biting(hitOn(body, { facing }))] })),
          );
          seen.push(...painted(SURGE_TAP, strike(age, { hits: [pulse(hitOn(body, { facing }))] })));
        }
        expect(
          topOf(seen),
          `${name} facing ${facing.x.toFixed(2)},${facing.y.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(line - 1e-9);
        expect(flattened(seen, line), name).toEqual([]);
      }
    });

    it(`holds the spread, its shards and the climb under the ${name}'s line`, () => {
      const chestOf = (b: { at: Point; tall: number }) => chestAt(b.at, b.tall);
      for (const d of COMPASS) {
        const other: ChannelBody = { ...body, at: { x: 300 + d.x * 80, y: 300 + d.y * 80 } };
        const bodies = [body, other];
        for (const k of [0, 0.4, 1]) {
          const seen = marks((p) => spread(p, body, [other], k, seeded(3)));
          for (const mark of seen) {
            // Each mark is drawn over the body nearest it: the streak over the struck, the shard over the other.
            const xs = mark.points.map((p) => p.x);
            const ys = mark.points.map((p) => p.y);
            const c = {
              x: xs.reduce((a, b) => a + b, 0) / xs.length,
              y: ys.reduce((a, b) => a + b, 0) / ys.length,
            };
            const owner = bodies.reduce((best, b) =>
              Math.hypot(chestOf(b).x - c.x, chestOf(b).y - c.y) <
              Math.hypot(chestOf(best).x - c.x, chestOf(best).y - c.y)
                ? b
                : best,
            );
            expect(topOf([mark])).toBeGreaterThanOrEqual(barLine(owner.at, owner.tall) - 1e-9);
          }
        }
      }
      for (const age of [0, 0.2, 0.4, 0.59]) {
        const climbed = marks((p) =>
          CARETAKER_STRIKE.paintAir(
            p,
            strike(age, {
              hits: [hitOn(body, { damage: 0, healed: 1 })],
              caster: undefined,
              casterFeet: undefined,
            }),
          ),
        );
        expect(climbed.length).toBeGreaterThan(0);
        expect(topOf(climbed)).toBeGreaterThanOrEqual(line - 1e-9);
      }
    });
  }
});

describe("board H's bounds (#5660)", () => {
  it("holds each hex's settle, worn look and end in its bounds", () => {
    for (const [name, look] of HEXES) {
      for (const body of Object.values(BODIES)) {
        const box = look.bounds(body.at.x, body.at.y, body.tall, body.radius);
        for (const facing of COMPASS) {
          expect(inside(box, lifeMarks(look, body, facing)), name).toBe(true);
        }
      }
    }
  });

  it("holds the bite in DRAG_BITE's hitBounds", () => {
    for (const body of Object.values(BODIES)) {
      for (const facing of COMPASS) {
        const box = DRAG_BITE.hitBounds?.(body.at);
        for (const age of [0, 0.2, 0.45]) {
          const frame = strike(age, { hits: [biting(hitOn(body, { facing }))] });
          expect(box !== undefined && inside(box, painted(DRAG_BITE, frame))).toBe(true);
        }
      }
    }
  });

  it("holds the gather in SURGE_TAP's casterBounds", () => {
    for (const age of [0, 0.3, 0.5]) {
      const frame = strike(age, { hits: [], energy: true });
      const box = SURGE_TAP.casterBounds?.(frame.caster ?? { x: 0, y: 0 });
      expect(box !== undefined && inside(box, painted(SURGE_TAP, frame))).toBe(true);
    }
  });

  it("holds each streak end and shard in CLAMOR_SPREAD's hitBounds", () => {
    for (const body of Object.values(BODIES)) {
      for (const d of COMPASS) {
        const other: ChannelBody = { ...body, at: { x: 300 + d.x * 80, y: 300 + d.y * 80 } };
        const boxes = [body, other].flatMap((b) => CLAMOR_SPREAD.hitBounds?.(b.at) ?? []);
        const seen = marks((p) => spread(p, body, [other], 0.2, seeded(3)));
        for (const mark of seen) {
          expect(boxes.some((box) => inside(box, [mark]))).toBe(true);
        }
      }
    }
  });

  it("holds the climb in CARETAKER_STRIKE's hitBounds", () => {
    for (const body of Object.values(BODIES)) {
      const box = CARETAKER_STRIKE.hitBounds?.(body.at);
      for (const age of [0, 0.3, 0.55]) {
        const climbed = marks((p) =>
          CARETAKER_STRIKE.paintAir(
            p,
            strike(age, {
              hits: [hitOn(body, { damage: 0, healed: 1 })],
              caster: undefined,
              casterFeet: undefined,
            }),
          ),
        );
        expect(box !== undefined && inside(box, climbed)).toBe(true);
      }
    }
  });
});

describe("board H's reduced-motion stills (#5660)", () => {
  const body = PLAYER;
  const facing = { x: 0.6, y: 0.8 };

  it("seats each hex at once and removes it at once", () => {
    for (const [name, look] of HEXES) {
      const arriving = bodyMarks(look, worn(body, facing, 10.01, { reducedMotion: true }));
      expect(arriving, name).toEqual(
        bodyMarks(look, worn(body, facing, 14, { reducedMotion: true })),
      );
      expect(arriving, name).toEqual(bodyMarks(look, worn(body, facing, 14)));
      expect(endMarks(look, worn(body, facing, 14, { reducedMotion: true }), 0.2), name).toEqual(
        [],
      );
    }
  });

  it("holds the bite's lit chain and the run's ash at the stake for one beat, still", () => {
    const bite = (age: number) =>
      painted(DRAG_BITE, strike(age, { hits: [biting()], reducedMotion: true }));
    expect(bite(0)).toEqual(bite(BITE_STILL_SECONDS * 0.9));
    expect(biteCores(bite(0))).toHaveLength(1);
    expect(bite(BITE_STILL_SECONDS)).toEqual([]);
    const run = (age: number) =>
      painted(SURGE_TAP, strike(age, { hits: [pulse()], reducedMotion: true }));
    expect(run(0).length).toBeGreaterThan(0);
    expect(run(0)).toEqual(run(BITE_STILL_SECONDS * 0.9));
    expect(run(BITE_STILL_SECONDS)).toEqual([]);
  });

  it("closes the end's gather on the hand: 7F1's still", () => {
    const frame = strike(0.2, { hits: [], energy: true, reducedMotion: true });
    const feet = frame.casterFeet ?? { x: 0, y: 0 };
    const tall = (feet.y - (frame.caster?.y ?? 0)) / 0.75;
    expect(painted(SURGE_TAP, frame)).toEqual(
      marks((p: SignaturePainter) => gatherPoint(p, feet, tall, { x: 1, y: 0 }, 1)),
    );
  });

  it("stands Clamor's shards and thinned streaks, and Caretaker's climb at its top, for the strike's life", () => {
    const hits = [foe(), hit({ at: { x: 360, y: 290 }, damage: 1 })];
    const clamor = (age: number) =>
      painted(CLAMOR_SPREAD, strike(age, { hits, energy: true, reducedMotion: true }));
    expect(clamor(0.05)).toEqual(clamor(0.4));
    expect(streaks(clamor(0.05))).toHaveLength(1);
    expect(streaks(clamor(0.05))[0]?.width).toBeCloseTo((SPREAD_W + 0.8) * 0.4, 6);
    const care = (age: number) =>
      painted(
        CARETAKER_STRIKE,
        strike(age, {
          hits: [foe(), hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 })],
          energy: true,
          reducedMotion: true,
        }),
      );
    expect(care(0.05)).toEqual(care(0.4));
    expect(climbs(care(0.05))).toHaveLength(1);
  });
});
