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
import { CRUMBLE_SECONDS, eyesAt, FORM_SECONDS, SAND } from "./earth-prayers.js";
import { BUCKLER_IN, BUCKLER_OUT, CAP_OUT, LIP_OUT, SAND_TOOTH_TURNS } from "./earth-vows.js";
import { STILL_FLASH } from "./signature-kit.js";
import {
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
  it("are eight of the Dervish's, each on the body, two with a beat at their end", () => {
    for (const status of EIGHT) {
      const id = `dervish.${status}`;
      expect(getSkill(id)?.elite, status).toBe(status === KNUCKLE);
      expect(statusOf(id), status).toBe(status);
      expect(Object.keys(signatureOf(id) ?? {}).sort(), status).toEqual(
        GIFTS.some((gift) => gift === status) ? ["impact", "onBody"] : ["onBody"],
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
