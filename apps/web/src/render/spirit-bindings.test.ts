import { describe, expect, it } from "vitest";
import type { CreatureLook } from "@vibewars/game-core";

import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import type { CastFrame, Point, SignaturePainter } from "./skill-signatures.js";
import { marks, type Mark } from "./signatures/test-support.js";
import {
  arrivalLook,
  BIND_LINKS,
  bindBounds,
  bindEnd,
  bindLinks,
  flakesFor,
  paintArrivalAsh,
  paintCrumble,
  paintSnapped,
  paintSpiritGround,
  paintSpiritMark,
  paintWindAsh,
  PILE_CAP,
  pileAfter,
  SPIRIT_BIND,
  spiritBounds,
  spiritChanges,
  windLook,
  type SpiritBody,
  type SpiritFrame,
} from "./spirit-bindings.js";
import { ASH, IRON, SPIRIT_CORE, SPIRIT_KINDS, spiritKind } from "./spirit-vocab.js";

const HOLDERS = [
  "ritualist.shelter",
  "ritualist.union",
  "ritualist.displacement",
  "ritualist.earthbind",
  "ritualist.soothing",
] as const;

function body(id: string, at: Partial<SpiritBody> = {}): SpiritBody {
  return {
    id,
    position: { x: 100, y: 100 },
    layer: 0,
    radius: 12.5,
    facing: 0,
    creatureLook: "binding-spirit",
    creatureSkillId: "ritualist.shelter",
    ownerId: "rit",
    dead: false,
    ...at,
  };
}

function cast(beat: CastFrame["beat"], at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 112, y: 83 },
    feet: { x: 100, y: 100 },
    beat,
    corpses: [],
    clock: 3,
    reducedMotion: false,
    seed: 5,
    ...at,
  };
}

const casting = (progress: number, seconds = 3): CastFrame["beat"] => ({
  phase: "casting",
  skillId: "ritualist.shelter",
  progress,
  seconds,
});

function spirit(at: Partial<SpiritFrame> = {}): SpiritFrame {
  return {
    at: { x: 300, y: 300 },
    facing: 0,
    tall: 30,
    bob: 1.5,
    skillId: "ritualist.shelter",
    pile: 0,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

/** The chain's links in what was painted: one iron stroke each, an oval or a bar. */
function links(seen: readonly Mark[]): number {
  return seen.filter(
    (mark) =>
      mark.colour === IRON &&
      (mark.name === "strokePoints" || mark.name === "lineBetween") &&
      (mark.width === 1.7 || mark.width === 2.4),
  ).length;
}

function inside(box: Box, seen: readonly Mark[]): boolean {
  return seen.every((mark) =>
    mark.points.every(
      (p: Point) =>
        p.x >= box.left - mark.width / 2 &&
        p.x <= box.right + mark.width / 2 &&
        p.y >= box.top - mark.width / 2 &&
        p.y <= box.bottom + mark.width / 2,
    ),
  );
}

function both(paint: (painter: SignaturePainter) => void): Mark[] {
  return marks(paint);
}

describe("the spirit bindings (#5511)", () => {
  it("sheds 3 flakes up to 15, 5 up to 30, 7 above, onto a pile capped at 28", () => {
    expect(flakesFor(15)).toBe(3);
    expect(flakesFor(30)).toBe(5);
    expect(flakesFor(51)).toBe(7);
    expect(flakesFor(60)).toBe(7);
    expect(pileAfter(0, 51)).toBe(7);
    expect(pileAfter(25, 60)).toBe(PILE_CAP);
  });

  it("gives the five holders the bind and nothing else", () => {
    expect(Object.keys(RITUALIST_SIGNATURES).sort()).toEqual([...HOLDERS].sort());
    for (const id of HOLDERS) {
      expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {})).toEqual(["cast"]);
    }
  });

  it("maps each of the twelve to its stance and mark, an unknown id to none", () => {
    expect(Object.keys(SPIRIT_KINDS)).toHaveLength(12);
    expect(new Set(Object.values(SPIRIT_KINDS).map(({ mark }) => mark)).size).toBe(12);
    expect(spiritKind("ritualist.pain")).toEqual({ stance: "shot", mark: "one shard" });
    expect(spiritKind("ritualist.shelter")).toEqual({ stance: "aura", mark: "the roof" });
    expect(spiritKind("ritualist.restoration")).toEqual({ stance: "urn", mark: "the urn" });
    expect(spiritKind("ritualist.vital-weapon")).toBeUndefined();
    expect(spiritKind(undefined)).toBeUndefined();
    // A spirit of no known kind stands bare: no stance, no mark.
    const bare = spirit({ skillId: undefined });
    expect(both((p) => paintSpiritGround(p, bare))).toEqual([]);
    expect(both((p) => paintSpiritMark(p, bare, true))).toEqual([]);
  });

  it("stands a shooter on one stake, a holder inside three, Restoration on the urn", () => {
    const stakes = (skillId: string): number =>
      both((p) => paintSpiritGround(p, spirit({ skillId }))).filter(
        (mark) => mark.name === "strokeCircle" && mark.colour === IRON,
      ).length;
    expect(stakes("ritualist.pain")).toBe(1);
    expect(stakes("ritualist.union")).toBe(3);
    expect(stakes("ritualist.restoration")).toBe(0);
  });

  it("lights the mark to the core only when asked", () => {
    const lit = both((p) => paintSpiritMark(p, spirit(), true));
    const dim = both((p) => paintSpiritMark(p, spirit(), false));
    expect(lit.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
    expect(dim.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
  });

  it("finds arrivals and departures, ignores other bodies, and none arrive on the first snapshot", () => {
    const first = spiritChanges(
      undefined,
      [body("a"), body("rat", { creatureLook: "rat" })],
      () => 0,
    );
    expect(first.arrived).toEqual([]);
    expect(first.left).toEqual([]);
    expect([...first.seen.keys()]).toEqual(["a"]);
    const next = spiritChanges(
      first.seen,
      [
        body("b", { creatureSkillId: "ritualist.union" }),
        body("rat", { creatureLook: "rat" as CreatureLook }),
      ],
      () => 0,
    );
    expect(next.arrived.map(({ id }) => id)).toEqual(["b"]);
    expect(next.left.map(({ id }) => id)).toEqual(["a"]);
    expect(next.left[0]?.creatureSkillId).toBe("ritualist.shelter");
    expect(next.left[0]?.ownerId).toBe("rit");
    // A dead spirit has left.
    const dead = spiritChanges(next.seen, [body("b", { dead: true })], () => 0);
    expect(dead.left.map(({ id }) => id)).toEqual(["b"]);
  });

  it("lays ceil(progress * 6) links over the cast, a slow cast slower", () => {
    for (const progress of [0, 0.1, 0.34, 0.5, 0.99, 1]) {
      const frame = cast(casting(progress));
      const expected = Math.max(1, Math.ceil(progress * BIND_LINKS));
      expect(bindLinks(frame)).toBe(expected);
      expect(links(both((p) => SPIRIT_BIND.paintAir(p, frame)))).toBe(expected);
    }
    // One second into a 5 s cast has laid fewer links than one second into a 1.5 s one.
    expect(bindLinks(cast(casting(1 / 5, 5)))).toBeLessThan(bindLinks(cast(casting(1 / 1.5, 1.5))));
  });

  it("snaps the chain taut onto a stake on release, drops it loose when stopped", () => {
    const released = cast({ phase: "released", skillId: "ritualist.shelter", since: 0.05 });
    const air = both((p) => SPIRIT_BIND.paintAir(p, released));
    expect(links(air)).toBe(BIND_LINKS);
    expect(air.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
    const ground = both((p) => SPIRIT_BIND.paintGround(p, released));
    expect(ground.some((mark) => mark.name === "fillPoints" && mark.colour === IRON)).toBe(true);
    // The taut chain's links lie on the line from the hand to where it lands.
    const end = bindEnd(released);
    const hand = released.hand;
    const off = (q: Point): number =>
      Math.abs((end.x - hand.x) * (q.y - hand.y) - (end.y - hand.y) * (q.x - hand.x)) /
      Math.hypot(end.x - hand.x, end.y - hand.y);
    const bars = air.filter((mark) => mark.name === "lineBetween" && mark.colour === IRON);
    expect(bars.every((bar) => bar.points.every((q) => off(q) < 0.01))).toBe(true);
    const stopped = cast({
      phase: "stopped",
      skillId: "ritualist.shelter",
      since: 0.05,
      progress: 0.5,
    });
    expect(links(both((p) => SPIRIT_BIND.paintAir(p, stopped)))).toBe(0);
    expect(links(both((p) => SPIRIT_BIND.paintGround(p, stopped)))).toBe(3);
    // Nothing arrives: no stake, no flash.
    const loose = both((p) => {
      SPIRIT_BIND.paintGround(p, stopped);
      SPIRIT_BIND.paintAir(p, stopped);
    });
    expect(loose.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
    expect(loose.some((mark) => mark.name === "fillPoints" && mark.colour === IRON)).toBe(false);
  });

  it("keeps the bind inside its box whichever way the hand is", () => {
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      const hand = { x: 100 + Math.cos(angle) * 14, y: 100 + Math.sin(angle) * 14 };
      const box = bindBounds(hand, { x: 100, y: 100 });
      expect(box.right - box.left).toBeGreaterThan(40);
      for (const beat of [
        casting(0.6),
        { phase: "released", skillId: "x", since: 0.1 } as const,
        { phase: "stopped", skillId: "x", since: 0.1, progress: 1 } as const,
      ]) {
        const frame = cast(beat, { hand });
        const seen = both((p) => {
          SPIRIT_BIND.paintGround(p, frame);
          SPIRIT_BIND.paintAir(p, frame);
        });
        expect(inside(box, seen)).toBe(true);
      }
      // It reaches the 50 u ahead.
      const end = bindEnd({ hand, feet: { x: 100, y: 100 } });
      expect(Math.hypot(end.x - 100, end.y - 100)).toBeCloseTo(50);
    }
  });

  it("keeps every spirit look inside its box: the stances, a full pile, the arrival's ring, the wind, the crumble, the links", () => {
    for (const skillId of Object.keys(SPIRIT_KINDS)) {
      for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 2.4]) {
        const frame = spirit({ skillId, facing, pile: PILE_CAP });
        const box = spiritBounds(frame.at.x, frame.at.y, frame.tall, frame.bob);
        const seen = both((p) => {
          paintSpiritGround(p, frame);
          paintSpiritMark(p, frame, true, 1, arrivalLook(0, false).lift);
          for (const t of [0, 0.2, 0.5, 0.9]) {
            paintArrivalAsh(p, frame, t);
            paintWindAsh(p, frame, t);
            paintCrumble(p, frame, 7, t, 3);
            paintSnapped(p, frame.at, t, 3);
          }
        });
        expect(seen.length).toBeGreaterThan(0);
        expect(inside(box, seen)).toBe(true);
      }
    }
    // The arrival's ash starts 26 u out.
    const ring = both((p) => paintArrivalAsh(p, spirit(), 0)).filter((mark) => mark.colour === ASH);
    const far = Math.max(...ring.flatMap((mark) => mark.points.map((q) => Math.abs(q.x - 300))));
    expect(far).toBeGreaterThan(20);
  });

  it("sheds the crumble's flakes off the standing figure's torso, not its feet", () => {
    const frame = spirit({ tall: 60 });
    const ys = (t: number): number[] =>
      both((p) => paintCrumble(p, frame, 7, t, 3)).flatMap((mark) => mark.points.map((q) => q.y));
    // A flake is a few px across: its points stay within 5 px of the 0.3..0.6 torso band.
    const start = ys(0);
    expect(start.length).toBeGreaterThan(0);
    expect(Math.max(...start)).toBeLessThan(frame.at.y - frame.tall * 0.3 + 5);
    expect(Math.min(...start)).toBeGreaterThan(frame.at.y - frame.tall * 0.6 - 5);
    // Well clear of the feet a creature's disc radius would have put them at.
    expect(Math.max(...start)).toBeLessThan(frame.at.y - 10);
  });

  it("condenses the figure down onto its stance, the chains taut over the last third", () => {
    expect(arrivalLook(0, false).lift).toBeGreaterThan(0);
    expect(arrivalLook(0, false).figureAlpha).toBe(0);
    expect(arrivalLook(0.5, false).taut).toBe(0);
    expect(arrivalLook(0.99, false).taut).toBeGreaterThan(0.9);
    expect(arrivalLook(0.99, false).lit).toBe(true);
  });

  it("thins the figure on the wind, then fades the stakes and the pile", () => {
    const blown = 0.6 / 1;
    expect(windLook(0, false).figureAlpha).toBe(1);
    expect(windLook(blown, false).figureAlpha).toBe(0);
    expect(windLook(blown, false).stanceAlpha).toBeGreaterThan(0);
    expect(windLook(0.999, false).stanceAlpha).toBeLessThan(0.01);
  });

  it("holds still under reduced motion", () => {
    // The arrival: standing, taut, the mark lit on its first frame alone; no gathering ash.
    expect(arrivalLook(0, true)).toEqual({
      lift: 0,
      figureAlpha: 1,
      taut: 1,
      stanceAlpha: 1,
      markAlpha: 1,
      lit: true,
    });
    expect(arrivalLook(0.3, true).lit).toBe(false);
    const still = spirit({ reducedMotion: true });
    expect(both((p) => paintArrivalAsh(p, still, 0.3))).toEqual([]);
    // The wind: the figure at half alpha, then gone, the stakes and pile left; no drift.
    expect(windLook(0.3, true)).toEqual({ figureAlpha: 0.5, taut: 1, stanceAlpha: 1 });
    expect(windLook(0.7, true).figureAlpha).toBe(0);
    expect(both((p) => paintWindAsh(p, still, 0.3))).toEqual([]);
    // The bind: drawn at its links, no rising ash.
    const frame = cast(casting(0.5), { reducedMotion: true });
    const air = both((p) => SPIRIT_BIND.paintAir(p, frame));
    expect(links(air)).toBe(3);
    expect(air.some((mark) => mark.colour === ASH)).toBe(false);
  });
});
