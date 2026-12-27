import { getSkill, type StatusId } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { STANCE_BAND_OFFSET } from "./body-rings.js";
import { CRUMBLE_SECONDS, eyesAt, FLIGHT_SECONDS, FORM_SECONDS, SAND } from "./earth-prayers.js";
import {
  ARC_REACH,
  ARC_SECONDS,
  BUCKLER_IN,
  BUCKLER_OUT,
  CAP_OUT,
  CATCH_FLIGHT,
  CATCH_SECONDS,
  GIFT_SECONDS,
  LIP_OUT,
  SAND_TOOTH_TURNS,
  SHARD_FLIGHT,
  SHARD_SECONDS,
} from "./earth-vows.js";
import { DUST } from "./earth-strikes.js";
import { playsAtCaster } from "./combat-feedback.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
  blowOn,
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { FADE_SECONDS, TEETH_TURN } from "./steel-stances.js";
import { SPAN } from "./steel-scythes.js";

const CAP = "mystic-regeneration";
const SOLE = "fleeting-stability";
const LIP = "vital-boon";
const BROW = "conviction";
const KNUCKLE = "vow-of-strength";
const SLIVERS = "sand-shards";
const BUCKLER = "shield-of-force";
const TOOTH = "pious-concentration";
const SEVEN = [CAP, SOLE, LIP, BROW, KNUCKLE, SLIVERS, BUCKLER] as const;
const EIGHT = [...SEVEN, TOOTH] as const;
/** Those with an end only its beat draws. */
const GIFTS = [LIP, BROW] as const;
/** Those with a strike of their own: the gifts, and the three that answer (D2). */
const STRIKING = [...GIFTS, KNUCKLE, SLIVERS, BUCKLER] as const;

const FEET: Point = { x: 200, y: 300 };
const R = ACTOR_RADIUS;
/** A standing body's height, u: the head's marks sit clear of the feet's. */
const TALL = 34;
/** Half a worn mark's edge line and its jagged outline, px: what a place is held to. */
const SLACK = 1;

const outOf = (p: Point): number => Math.hypot(p.x - FEET.x, p.y - FEET.y);
/** Mark `index` of `painted`, which must be there. */
function nth(painted: readonly Mark[], index: number): Mark {
  const mark = painted[index];
  if (mark === undefined) {
    throw new Error(`no mark ${String(index)}`);
  }
  return mark;
}
const middleOf = ({ points }: Mark): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
/** The sand faces among `painted`: one a lump, a sliver or a plate. */
const faces = (painted: readonly Mark[]): Mark[] =>
  painted.filter(
    ({ name, colour }) => name !== "fillCircle" && name.startsWith("fill") && colour === SAND.face,
  );

const worn = (status: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
  onBody(12, { statusId: status, worn: [status], tall: TALL, ...at });
const drawn = (frame: OnBodyFrame): Mark[] =>
  marks((painter) => {
    const art = bodyArt(`dervish.${frame.statusId}`);
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
const ended = (frame: OnBodyFrame, t: number): Mark[] =>
  marks((painter) => bodyArt(`dervish.${frame.statusId}`).end?.paint(painter, frame, t));
const inks = (painted: readonly Mark[]): Point[] => painted.flatMap(inkOf);

describe("the vows worn (D1) (#6017)", () => {
  it("are eight of the Dervish's, each on the body, two with a beat at their end and three that answer", () => {
    for (const status of EIGHT) {
      const id = `dervish.${status}`;
      expect(getSkill(id)?.elite, status).toBe(status === KNUCKLE);
      expect(statusOf(id), status).toBe(status);
      expect(Object.keys(signatureOf(id) ?? {}).sort(), status).toEqual(
        STRIKING.some((one) => one === status) ? ["impact", "onBody"] : ["onBody"],
      );
    }
  });

  it("puts the cap round the crown at 0.85 r, its middle lobe the highest", () => {
    const lobes = faces(drawn(worn(CAP))).map(middleOf);
    expect(lobes).toHaveLength(3);
    const crown = { x: FEET.x, y: FEET.y - TALL + CAP_OUT * R };
    for (const lobe of lobes) {
      const off = Math.hypot(lobe.x - crown.x, lobe.y - crown.y);
      expect(Math.abs(off - CAP_OUT * R)).toBeLessThan(SLACK);
      expect(lobe.y).toBeLessThan(crown.y);
    }
    expect(Math.min(...lobes.map(({ y }) => y))).toBe(lobes[1]?.y);
  });

  it("puts the brow on the face, under the cap's lobes and apart from them", () => {
    const lumps = faces(drawn(worn(BROW)));
    expect(lumps).toHaveLength(1);
    const brow = nth(lumps, 0);
    const top = Math.min(...brow.points.map(({ y }) => y));
    const eyes = eyesAt(FEET, TALL);
    expect(Math.abs(middleOf(brow).y - eyes.y)).toBeLessThan(2);
    const middleLobe = faces(drawn(worn(CAP)))[1];
    expect(top).toBeGreaterThan(Math.max(...(middleLobe?.points ?? []).map(({ y }) => y)));
  });

  it("lays the lip along the hem's inner edge at 0.66 r", () => {
    const line = drawn(worn(LIP)).filter(
      ({ name, colour, width }) =>
        name !== "fillPoints" && name !== "fillCircle" && colour === SAND.edge && width > 2,
    );
    expect(line.length).toBeGreaterThan(0);
    for (const p of line.flatMap(({ points }) => points)) {
      expect(outOf(p)).toBeCloseTo(LIP_OUT * R, 5);
      expect(p.y).toBeGreaterThan(FEET.y);
    }
  });

  it("puts the knuckle off the east rim from r+1 to r+3.5, and the buckler west from r+1.5 to r+5", () => {
    const knuckle = faces(drawn(worn(KNUCKLE)));
    expect(knuckle).toHaveLength(2);
    for (const p of knuckle.flatMap(({ points }) => points)) {
      expect(p.x).toBeGreaterThan(FEET.x);
      expect(outOf(p)).toBeGreaterThan(R + 1 - SLACK);
      expect(outOf(p)).toBeLessThan(R + 3.5 + SLACK);
    }
    const [plate] = faces(drawn(worn(BUCKLER)));
    for (const p of plate?.points ?? []) {
      expect(p.x).toBeLessThan(FEET.x);
      expect(outOf(p)).toBeGreaterThan(R + BUCKLER_IN - 0.01);
      expect(outOf(p)).toBeLessThan(R + BUCKLER_OUT + 0.01);
    }
  });

  it("lays the sole flat under the feet from r+1.4 to r+3.4, trailing grains only on the move", () => {
    const [slab] = faces(drawn(worn(SOLE)));
    const ys = (slab?.points ?? []).map(({ y }) => y - FEET.y - R);
    expect(Math.min(...ys)).toBeCloseTo(1.4, 5);
    expect(Math.max(...ys)).toBeCloseTo(3.4, 5);
    const east = worn(SOLE, { moving: { x: 1, y: 0 } });
    const still = drawn(worn(SOLE)).length;
    expect(drawn(east).length).toBeGreaterThan(still);
    expect(drawn({ ...east, reducedMotion: true })).toHaveLength(still);
    const grains = drawn(east).filter(({ name }) => name === "fillCircle");
    expect(grains.length).toBeGreaterThan(0);
    expect(grains.every((grain) => middleOf(grain).x < FEET.x)).toBe(true);
  });

  it("stands four slivers in from the hem's joints, 0.72 to 0.46 r", () => {
    const slivers = faces(drawn(worn(SLIVERS)));
    expect(slivers).toHaveLength(4);
    for (const { points } of slivers) {
      const outs = points.map(outOf);
      expect(Math.min(...outs)).toBeGreaterThan(0.46 * R - SLACK);
      expect(Math.max(...outs)).toBeLessThan(0.72 * R + SLACK);
      expect(Math.max(...outs) - Math.min(...outs)).toBeGreaterThan(0.2 * R);
    }
  });

  it("never turns a mark, and draws none past r+6 beside or below her", () => {
    for (const status of SEVEN) {
      const first = drawn(worn(status));
      for (let eighth = 0; eighth < 8; eighth += 1) {
        const angle = (eighth * Math.PI) / 4;
        const facing = { x: Math.cos(angle), y: Math.sin(angle) };
        expect(drawn(worn(status, { facing })), status).toEqual(first);
      }
      for (const p of inks(first)) {
        expect(Math.abs(p.x - FEET.x), status).toBeLessThan(R + 6);
        expect(p.y - FEET.y, status).toBeLessThan(R + 6);
        expect(FEET.y - p.y, status).toBeLessThan(TALL + 6);
      }
    }
  });

  it("forms over 400 ms, and is whole at once when renewed or under reduced motion", () => {
    for (const status of EIGHT) {
      const whole = JSON.stringify(drawn(worn(status, { clock: 10 + FORM_SECONDS })));
      const early = { clock: 10 + FORM_SECONDS / 4 };
      expect(JSON.stringify(drawn(worn(status, early))), status).not.toBe(whole);
      expect(JSON.stringify(drawn(worn(status, { ...early, renewedAt: 10 }))), status).toBe(whole);
      expect(JSON.stringify(drawn(worn(status, { ...early, reducedMotion: true }))), status).toBe(
        whole,
      );
    }
  });
});

describe("the sand tooth (D1) (#6017)", () => {
  it("sits on the stance band, 0.3 rad or more off every steel tooth", () => {
    for (let eighth = 0; eighth < 8; eighth += 1) {
      const angle = (eighth * Math.PI) / 4;
      const facing = { x: Math.cos(angle), y: Math.sin(angle) };
      const lumps = faces(drawn(worn(TOOTH, { facing })));
      expect(lumps).toHaveLength(1);
      expect(Math.abs(outOf(middleOf(nth(lumps, 0))) - R - STANCE_BAND_OFFSET)).toBeLessThan(0.5);
    }
    for (const turn of SAND_TOOTH_TURNS) {
      for (const steel of [-0.45, 0, 0.45]) {
        expect(Math.abs(turn - TEETH_TURN - steel)).toBeGreaterThan(0.29);
      }
    }
  });

  it("fades as every stance's mark, gone at once under reduced motion", () => {
    expect(bodyArt(`dervish.${TOOTH}`).end?.seconds).toBe(FADE_SECONDS);
    const alphaAt = (t: number) => faces(ended(worn(TOOTH), t))[0]?.alpha ?? 0;
    expect(alphaAt(0.25)).toBeCloseTo(0.75, 5);
    expect(alphaAt(0.75)).toBeCloseTo(0.25, 5);
    expect(ended(worn(TOOTH, { reducedMotion: true }), 0.25)).toEqual([]);
  });
});

describe("the vows' ends (D1) (#6017)", () => {
  it("comes apart in three at the mark's place over 600 ms, one still under reduced motion", () => {
    for (const status of SEVEN) {
      expect(bodyArt(`dervish.${status}`).end?.seconds, status).toBe(CRUMBLE_SECONDS);
      const frame = worn(status);
      expect(faces(ended(frame, 0.1)), status).toHaveLength(3);
      const places = inks(drawn(frame));
      for (const piece of faces(ended(frame, 0)).map(middleOf)) {
        const near = places.map((p) => Math.hypot(p.x - piece.x, p.y - piece.y));
        expect(Math.min(...near), status).toBeLessThan(3);
      }
      const still = { ...frame, reducedMotion: true };
      expect(ended(still, 0.1), status).toEqual(ended(still, 0.9));
      expect(ended(frame, 0.1), status).not.toEqual(ended(frame, 0.9));
    }
  });

  it("draws nothing under a release: its own ring stands alone", () => {
    for (const status of SEVEN) {
      const frame = worn(status, { releasedBy: "dervish.signet-of-pious-light" });
      expect(ended(frame, 0.3), status).toEqual([]);
    }
  });

  it("breaks the sole in two under a stopped knockdown: the halves part, lean and sink", () => {
    const stopped = worn(SOLE, { stoppedKnockdown: true });
    const halves = faces(ended(stopped, 0.8));
    expect(halves).toHaveLength(2);
    const [west, east] = halves.map(middleOf);
    const [westBefore, eastBefore] = faces(ended(stopped, 0)).map(middleOf);
    expect(west?.x).toBeLessThan(westBefore?.x ?? 0);
    expect(east?.x).toBeGreaterThan(eastBefore?.x ?? 0);
    const lowest = (t: number) =>
      Math.max(...faces(ended(stopped, t)).flatMap(({ points }) => points.map(({ y }) => y)));
    expect(lowest(0.8)).toBeGreaterThan(lowest(0) + 1);
    // The other marks do not know it.
    expect(faces(ended(worn(CAP, { stoppedKnockdown: true }), 0.3))).toHaveLength(3);
  });

  it("drops the four slivers whole when a hit spent them", () => {
    const by: Partial<OnBodyFrame>[] = [
      { endedBySwing: true },
      { spentBy: "dervish.wearying-strike" },
    ];
    for (const spent of by) {
      const slivers = (t: number) => faces(ended(worn(SLIVERS, spent), t));
      expect(slivers(0.5)).toHaveLength(4);
      const fall = (t: number) => Math.max(...slivers(t).map((sliver) => middleOf(sliver).y));
      expect(fall(1)).toBeGreaterThan(fall(0) + 3);
    }
    expect(faces(ended(worn(SLIVERS, { spentBy: LIP }), 0.3))).toHaveLength(3);
  });

  it("leaves the lip's end to its heal and the brow's to its cure, where there is one", () => {
    expect(ended(worn(LIP, { health: 0.5 }), 0.3)).toEqual([]);
    expect(faces(ended(worn(LIP, { health: 0.9 }), 0.3))).toHaveLength(3);
    expect(ended(worn(BROW, { worn: ["blind", BROW] }), 0.3)).toEqual([]);
    expect(faces(ended(worn(BROW, { worn: ["dust-cloak", BROW] }), 0.3))).toHaveLength(3);
  });
});

describe("the ends that give (D1) (#6017)", () => {
  function impactOf(status: string): ImpactArt {
    const art = signatureOf(`dervish.${status}`)?.impact;
    if (art === undefined) {
      throw new Error(`${status} has no impact`);
    }
    return art;
  }
  const gave = {
    [LIP]: hit({ at: FEET, tall: TALL, damage: 0, healed: 175 }),
    [BROW]: hit({ at: FEET, tall: TALL, damage: 0, removedIds: ["blind"] }),
  };
  const given = (status: (typeof GIFTS)[number], age: number, at: Partial<ImpactFrame> = {}) =>
    marks((painter) => {
      const art = impactOf(status);
      const frame = strike(age, { hits: [gave[status]], ...at });
      art.paintGround(painter, frame);
      art.paintAir(painter, frame);
    });

  it("plays on the message that healed or cured her, never on the cast or an end that gave nothing", () => {
    const heal = { kind: "heal", targetId: "me", amount: 175 } as const;
    const removed = (statusId: StatusId) =>
      ({ kind: "status-removed", targetId: "me", statusId }) as const;
    const set = (statusId: StatusId) =>
      ({ kind: "status-applied", targetId: "me", statusId, durationSeconds: 20 }) as const;
    expect(strikeSent(`dervish.${LIP}`, [heal])).toBeDefined();
    expect(strikeSent(`dervish.${LIP}`, [set(LIP)])).toBeUndefined();
    expect(strikeSent(`dervish.${LIP}`, [set(LIP), heal])).toBeUndefined();
    expect(strikeSent(`dervish.${BROW}`, [removed("blind")])).toBeDefined();
    expect(strikeSent(`dervish.${BROW}`, [set(BROW)])).toBeUndefined();
    expect(strikeSent(`dervish.${BROW}`, [removed("dust-cloak")])).toBeUndefined();
  });

  it("sinks the lip outward into the hem as it fades", () => {
    const lumps = (age: number) => faces(given(LIP, age));
    expect(lumps(0)).toHaveLength(3);
    const out = (age: number) => outOf(middleOf(nth(lumps(age), 1)));
    expect(out(0.45)).toBeGreaterThan(out(0) + 1.5);
    expect(lumps(0.45)[0]?.alpha).toBeLessThan(lumps(0)[0]?.alpha ?? 0);
    expect(given(LIP, CRUMBLE_SECONDS + 0.01)).toEqual([]);
  });

  it("drops the brow straight down the face as it fades", () => {
    const brow = (age: number) => nth(faces(given(BROW, age)), 0);
    expect(middleOf(brow(0.45)).y).toBeGreaterThan(middleOf(brow(0)).y + 3);
    expect(Math.abs(middleOf(brow(0.45)).x - FEET.x)).toBeLessThan(1);
    expect(brow(0.45).alpha).toBeLessThan(brow(0).alpha);
    expect(given(BROW, CRUMBLE_SECONDS + 0.01)).toEqual([]);
  });

  it("holds one still under reduced motion", () => {
    for (const status of GIFTS) {
      const still = { reducedMotion: true };
      expect(given(status, 0.01, still).length, status).toBeGreaterThan(0);
      expect(given(status, 0.01, still), status).toEqual(given(status, STILL_FLASH - 0.01, still));
    }
  });
});

// Earth Prayers, the vows that answer (D2).

const LIGHT = "signet-of-pious-light";
const ANSWERS = [KNUCKLE, SLIVERS, BUCKLER, LIGHT] as const;
const STILL = { reducedMotion: true } as const;

function answerOf(id: (typeof ANSWERS)[number]): ImpactArt {
  const art = signatureOf(`dervish.${id}`)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}
const PAID = { casterRemoved: ["dust-cloak"] } as const;
/** `id`'s strike `age` s in, its caster at `FEET` facing east. */
const answer = (id: (typeof ANSWERS)[number], age: number, at: Partial<ImpactFrame> = {}) =>
  strike(age, {
    casterFeet: FEET,
    caster: { x: FEET.x, y: FEET.y - 0.75 * TALL },
    shoutedFrom: { at: FEET, facing: { x: 1, y: 0 }, radius: R },
    hits: [],
    ...(id === LIGHT ? PAID : {}),
    ...at,
  });
const answered = (
  id: (typeof ANSWERS)[number],
  age: number,
  at: Partial<ImpactFrame> = {},
  layer: "ground" | "air" | "both" = "both",
) =>
  marks((painter) => {
    const art = answerOf(id);
    const frame = answer(id, age, at);
    if (layer !== "air") {
      art.paintGround(painter, frame);
    }
    if (layer !== "ground") {
      art.paintAir(painter, frame);
    }
  });
const EAST = hit({ at: { x: FEET.x + 34, y: FEET.y } });
const NORTH = hit({ at: { x: FEET.x, y: FEET.y - 36 } });
const WEST = hit({ at: { x: FEET.x - 38, y: FEET.y } });
const nearest = (painted: readonly Mark[], to: Point): number =>
  Math.min(...inks(painted).map((p) => Math.hypot(p.x - to.x, p.y - to.y)));

describe("Vow of Strength's arc (D2) (#6018)", () => {
  /** The arc's own line, the dark one. */
  const line = (age: number, at: Partial<ImpactFrame> = {}): Mark =>
    nth(
      answered(KNUCKLE, age, at).filter(
        ({ name, width }) => name === "strokePoints" && width === 1.5,
      ),
      0,
    );
  const reach = (age: number, at: Partial<ImpactFrame> = {}) =>
    Math.max(...line(age, at).points.map(outOf));

  it("plays on every swing, struck or missed, and not on the cast", () => {
    const set = { kind: "status-applied", targetId: "me", statusId: KNUCKLE, durationSeconds: 20 };
    expect(strikeSent(`dervish.${KNUCKLE}`, [set as never])).toBeUndefined();
    expect(answered(KNUCKLE, 0.1)).toEqual(answered(KNUCKLE, 0.1, { hits: [EAST, NORTH] }));
  });

  it("runs from her feet out to what it splashes, on the ground, gone in 300 ms", () => {
    expect(reach(0)).toBeLessThan(R + 2);
    expect(reach(0.15)).toBeGreaterThan(reach(0) + 8);
    expect(reach(ARC_SECONDS - 0.001)).toBeCloseTo(ARC_REACH, 0);
    expect(answered(KNUCKLE, 0.1, {}, "air")).toEqual([]);
    expect(answered(KNUCKLE, ARC_SECONDS)).toEqual([]);
  });

  it("is open: it spans the reap on her facing, and leaves her back clear", () => {
    const { points } = line(0.2);
    const angles = points.map((p) => Math.atan2(p.y - FEET.y, p.x - FEET.x));
    const span = Math.max(...angles) - Math.min(...angles);
    expect(span).toBeGreaterThanOrEqual(SPAN - 0.01);
    expect(span).toBeLessThan(Math.PI);
    const west = { at: FEET, facing: { x: -1, y: 0 }, radius: R };
    expect(Math.max(...points.map(({ x }) => x))).toBeGreaterThan(FEET.x + 20);
    expect(Math.min(...line(0.2, { shoutedFrom: west }).points.map(({ x }) => x))).toBeLessThan(
      FEET.x - 20,
    );
  });

  it("holds one still at full reach under reduced motion", () => {
    expect(reach(0, STILL)).toBeCloseTo(ARC_REACH, 0);
    expect(answered(KNUCKLE, 0, STILL)).toEqual(answered(KNUCKLE, STILL_FLASH - 0.01, STILL));
    expect(answered(KNUCKLE, STILL_FLASH, STILL)).toEqual([]);
  });
});

describe("Sand Shards' shards (D2) (#6018)", () => {
  const source = EAST.at;
  const shards = (age: number, at: Partial<ImpactFrame> = {}) =>
    faces(answered(SLIVERS, age, { hits: [NORTH, WEST], ...at }));

  it("plays on the hit's message, not on the cast, and asks for the swing's struck foe", () => {
    const set = { kind: "status-applied", targetId: "me", statusId: SLIVERS, durationSeconds: 30 };
    expect(strikeSent(`dervish.${SLIVERS}`, [set as never])).toBeUndefined();
    expect(strikeSent(`dervish.${SLIVERS}`, [blowOn("a"), blowOn("b")])?.hits).toHaveLength(2);
    expect(answerOf(SLIVERS).fromSwing).toBe(true);
  });

  it("flies one to each hit from the struck foe, and from her feet when none is told", () => {
    expect(shards(0.01, { source })).toHaveLength(2);
    expect(shards(0.01, { source, hits: [] })).toHaveLength(0);
    for (const shard of shards(0.01, { source })) {
      const { x, y } = middleOf(shard);
      expect(Math.hypot(x - source.x, y - source.y)).toBeLessThan(R + 6);
    }
    for (const shard of shards(0.01)) {
      expect(outOf(middleOf(shard))).toBeLessThan(R + 6);
    }
  });

  it("sticks each across its foe's near rim for 300 ms", () => {
    const [north, west] = shards(SHARD_FLIGHT + 0.01, { source });
    for (const [shard, foe] of [
      [north, NORTH],
      [west, WEST],
    ] as const) {
      const out = (shard?.points ?? []).map((p) => Math.hypot(p.x - foe.at.x, p.y - foe.at.y));
      expect(Math.min(...out)).toBeLessThan(R - 2);
      expect(Math.max(...out)).toBeGreaterThan(R);
    }
    expect(west === undefined ? 0 : middleOf(west).x).toBeGreaterThan(WEST.at.x + 8);
    expect(answered(SLIVERS, SHARD_FLIGHT + SHARD_SECONDS, { hits: [NORTH], source })).toEqual([]);
  });

  it("is stuck at once under reduced motion", () => {
    expect(shards(0, { source, ...STILL })).toEqual(shards(SHARD_FLIGHT, { source }));
  });
});

describe("Shield of Force's catch (D2) (#6018)", () => {
  const DOWN = hit({ ...EAST, damage: 0, knocked: true });
  const cracked = (at: Partial<ImpactFrame>, age = CATCH_FLIGHT + 0.1) =>
    answered(BUCKLER, age, at, "ground");

  it("plays only on the message that ended it, at her for a shot, and not on the cast", () => {
    const id = `dervish.${BUCKLER}`;
    const set = { kind: "status-applied", targetId: "me", statusId: BUCKLER, durationSeconds: 20 };
    const spent = { kind: "status-expired", targetId: "me", statusId: BUCKLER } as const;
    expect(strikeSent(id, [set as never])).toBeUndefined();
    const shot = strikeSent(id, [spent]);
    expect(shot).toMatchObject({ hits: [], casterExpired: [BUCKLER] });
    expect(shot !== undefined && playsAtCaster(shot, answerOf(BUCKLER))).toBe(true);
  });

  it("throws a piece to each attacker, from her west rim", () => {
    const pieces = (age: number) => faces(answered(BUCKLER, age, { hits: [DOWN, NORTH] }, "air"));
    expect(pieces(0.001)).toHaveLength(2);
    for (const piece of pieces(0.001)) {
      expect(middleOf(piece).x).toBeLessThan(FEET.x - R);
    }
    const [east, north] = pieces(CATCH_FLIGHT - 0.001);
    expect(nearest(east === undefined ? [] : [east], DOWN.at)).toBeLessThan(R + 2);
    expect(nearest(north === undefined ? [] : [north], NORTH.at)).toBeLessThan(R + 2);
    expect(pieces(CATCH_FLIGHT)).toEqual([]);
  });

  it("cracks the ground and rings dust under each it knocked down, once the piece lands", () => {
    expect(cracked({ hits: [DOWN] }, CATCH_FLIGHT - 0.01)).toEqual([]);
    expect(cracked({ hits: [NORTH] })).toEqual([]);
    const both = cracked({ hits: [DOWN, hit({ ...NORTH, knocked: true })] });
    const rings = both.filter(({ width, colour }) => width === 2.2 && colour === DUST);
    expect(rings).toHaveLength(2);
    expect(middleOf(nth(rings, 0)).x).toBeCloseTo(DOWN.at.x, 0);
    expect(both.length).toBeGreaterThan(cracked({ hits: [DOWN] }).length);
    expect(cracked({ hits: [DOWN] }, CATCH_FLIGHT + CATCH_SECONDS)).toEqual([]);
  });

  it("drops its three pieces at her side when a shot was blocked with no foe near", () => {
    const dropped = faces(answered(BUCKLER, 0.1));
    expect(dropped).toHaveLength(3);
    for (const piece of dropped) {
      expect(middleOf(piece).x).toBeLessThan(FEET.x - R + 2);
    }
    expect(answered(BUCKLER, CRUMBLE_SECONDS)).toEqual([]);
  });

  it("leaves the worn buckler no end of its own: only one that ran out crumbles", () => {
    expect(ended(worn(BUCKLER, { spentBy: `dervish.${BUCKLER}` }), 0.3)).toEqual([]);
    expect(faces(ended(worn(BUCKLER, { spentBy: null }), 0.3))).toHaveLength(3);
  });

  it("holds the piece landed, the crack and the ring whole, under reduced motion", () => {
    const landed = answered(BUCKLER, 0, { hits: [DOWN], ...STILL }, "air");
    expect(nearest(landed, DOWN.at)).toBeLessThan(R + 2);
    const still = cracked({ hits: [DOWN], ...STILL }, 0);
    expect(still.length).toBeGreaterThan(0);
    expect(cracked({ hits: [DOWN], ...STILL }, 0.5)).toEqual(still);
  });
});

describe("Signet of Pious Light's gift (D2) (#6018)", () => {
  const ALLY = hit({ at: { x: FEET.x + 90, y: FEET.y }, damage: 0, healed: 66 });
  const pieces = (age: number, at: Partial<ImpactFrame> = {}) =>
    faces(answered(LIGHT, age, { hits: [ALLY], ...at }));

  it("plays only when it spent an enchantment", () => {
    const heal = { kind: "heal", targetId: "ally", amount: 66 } as const;
    const spent = { kind: "status-removed", targetId: "me", statusId: "dust-cloak" } as const;
    expect(strikeSent(`dervish.${LIGHT}`, [heal])).toBeUndefined();
    expect(strikeSent(`dervish.${LIGHT}`, [spent, heal])).toBeDefined();
  });

  it("flies one piece to the ally over the release's ring, and sinks it into its near rim", () => {
    const x = (age: number) => middleOf(nth(pieces(age), 0)).x;
    expect(pieces(0.05)).toHaveLength(1);
    expect(x(0.1)).toBeGreaterThan(x(0.02) + 20);
    const settled = x(FLIGHT_SECONDS + 0.01);
    expect(settled).toBeCloseTo(ALLY.at.x - 0.95 * R, 0);
    expect(x(FLIGHT_SECONDS + 0.35)).toBeGreaterThan(settled + 2);
    expect(nth(pieces(FLIGHT_SECONDS + 0.35), 0).alpha).toBeLessThan(0.5);
    // The ring is at her feet, with the ally or without a piece at all.
    expect(answered(LIGHT, 0.1, {}).length).toBeGreaterThan(0);
    expect(pieces(0.1, { hits: [] })).toHaveLength(0);
    expect(answered(LIGHT, FLIGHT_SECONDS + GIFT_SECONDS, { hits: [ALLY] })).toEqual([]);
  });

  it("gives an ally at full health the piece too: no heal, yet the spend was made", () => {
    const full = { ...ALLY, healed: 0, targeted: true };
    expect(pieces(0.1, { hits: [full] })).toEqual(pieces(0.1));
  });

  it("lays her own on the front of her hem, with no flight", () => {
    const own = { ...ALLY, at: FEET };
    const { x, y } = middleOf(nth(pieces(0.01, { hits: [own] }), 0));
    expect(x).toBeCloseTo(FEET.x, 0);
    expect(y).toBeCloseTo(FEET.y + 0.95 * R, 0);
    expect(pieces(0.1, { hits: [own] })).toEqual(pieces(0.01, { hits: [own] }));
  });

  it("has landed at once under reduced motion", () => {
    expect(middleOf(nth(pieces(0, STILL), 0)).x).toBeCloseTo(ALLY.at.x - 0.95 * R, 0);
    expect(pieces(0, STILL)).toEqual(pieces(STILL_FLASH - 0.01, STILL));
    expect(pieces(STILL_FLASH, STILL)).toEqual([]);
  });
});

describe("what the answers cover (D2) (#6018)", () => {
  it.each(ANSWERS)("%s: its boxes hold every point it paints", (id) => {
    const art = answerOf(id);
    const far = hit({ at: { x: FEET.x + 160, y: FEET.y - 90 }, healed: 1, knocked: true });
    for (const hits of [[], [far, NORTH, WEST]]) {
      const frame = answer(id, 0, { hits, source: EAST.at });
      const boxes = [
        ...hits.map(({ at }) => art.hitBounds?.(at)),
        art.casterBounds?.(frame.caster ?? FEET),
        ...(hits.length > 0 ? [art.sourceBounds?.(EAST.at)] : []),
      ].filter((box) => box !== undefined);
      const box = {
        left: Math.min(...boxes.map(({ left }) => left)),
        right: Math.max(...boxes.map(({ right }) => right)),
        top: Math.min(...boxes.map(({ top }) => top)),
        bottom: Math.max(...boxes.map(({ bottom }) => bottom)),
      };
      for (const age of [0.01, 0.05, 0.14, 0.2, 0.29, 0.5]) {
        for (const p of inks(answered(id, age, { hits, source: EAST.at }))) {
          expect(p.x).toBeGreaterThanOrEqual(box.left);
          expect(p.x).toBeLessThanOrEqual(box.right);
          expect(p.y).toBeGreaterThanOrEqual(box.top);
          expect(p.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });
});
