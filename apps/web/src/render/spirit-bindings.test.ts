import { describe, expect, it } from "vitest";
import type { CreatureLook } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";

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
  burstBounds,
  flakesFor,
  landBounds,
  type LandBody,
  paintArrivalAsh,
  paintCrumble,
  paintRestorationBurst,
  paintSnapped,
  paintSpiritGround,
  paintSpiritLand,
  paintSpiritMark,
  paintWindAsh,
  PILE_CAP,
  pileAfter,
  restorationBurstOf,
  type ShotCreature,
  SPIRIT_BIND,
  SPIRIT_SHOOTERS,
  spiritBounds,
  spiritChanges,
  spiritShotOf,
  type SpiritShot,
  urnOf,
  windLook,
  type SpiritBody,
  type SpiritFrame,
} from "./spirit-bindings.js";
import { SHARD_W } from "./spirit-channel-vocab.js";
import {
  ASH,
  ASH_DARK,
  IRON,
  SPIRIT_CORE,
  SPIRIT_GREEN,
  SPIRIT_KINDS,
  spiritKind,
} from "./spirit-vocab.js";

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
    facing: { x: 1, y: 0 },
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

/** A painter whose marks are thrown away. */
function nowhere(): SignaturePainter {
  let painter: SignaturePainter | undefined;
  marks((p) => {
    painter = p;
  });
  if (painter === undefined) {
    throw new Error("marks never painted");
  }
  return painter;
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

  it("gives every binding spirit the bind but Fury's turn, and only the menders' pulse and Agony's pinch besides (#5570, #5635)", () => {
    // The weapon spells (#5555) are the table's other entries; none takes the bind. Gaze of Fury
    // lays board B's chain to the spirit it turns (#5635).
    const bound = Object.entries(RITUALIST_SIGNATURES).filter(
      ([, art]) => art?.cast === SPIRIT_BIND,
    );
    expect(bound.map(([id]) => id).sort()).toEqual(
      Object.keys(SPIRIT_KINDS)
        .filter((id) => id !== "ritualist.gaze-of-fury")
        .sort(),
    );
    for (const id of Object.keys(SPIRIT_KINDS)) {
      const impact =
        id === "ritualist.preservation" ||
        id === "ritualist.rejuvenation" ||
        id === "ritualist.agony";
      expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {})).toEqual(
        impact ? ["cast", "impact"] : ["cast"],
      );
    }
  });

  it("maps each of the twenty-two to its stance and mark, an unknown id to none", () => {
    expect(Object.keys(SPIRIT_KINDS)).toHaveLength(22);
    expect(new Set(Object.values(SPIRIT_KINDS).map(({ mark }) => mark)).size).toBe(22);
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

  it("stands Empowerment inside three stakes with the raised chevrons, the others as they were (#5672)", () => {
    expect(spiritKind("ritualist.empowerment")).toEqual({
      stance: "aura",
      mark: "the raised chevrons",
    });
    const empowerment = spirit({ skillId: "ritualist.empowerment" });
    const ground = both((p) => paintSpiritGround(p, empowerment));
    expect(ground).toEqual(both((p) => paintSpiritGround(p, spirit())));
    const mark = both((p) => paintSpiritMark(p, empowerment, false));
    // Two chevrons, each three points pointing up: the middle one the highest.
    const chevrons = mark.filter((m) => m.name === "strokePoints" && m.colour === IRON);
    expect(chevrons).toHaveLength(2);
    for (const { points } of chevrons) {
      expect(points).toHaveLength(3);
      expect(points[1]?.y ?? 0).toBeLessThan(Math.min(points[0]?.y ?? 0, points[2]?.y ?? 0));
    }
    expect(mark).not.toEqual(both((p) => paintSpiritMark(p, spirit(), false)));
    // Every mark under the spirit's bar line.
    for (const skillId of Object.keys(SPIRIT_KINDS)) {
      const frame = spirit({ skillId });
      for (const lit of [false, true]) {
        const seen = both((p) => paintSpiritMark(p, frame, lit));
        for (const q of seen.flatMap((m) => m.points)) {
          expect(q.y, skillId).toBeGreaterThanOrEqual(frame.at.y - frame.tall - 8);
        }
      }
    }
  });

  it("lights the mark to the core only when asked", () => {
    const lit = both((p) => paintSpiritMark(p, spirit(), true));
    const dim = both((p) => paintSpiritMark(p, spirit(), false));
    expect(lit.some((mark) => mark.colour === SPIRIT_CORE)).toBe(true);
    expect(dim.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
  });

  it("finds a nature spirit's arrival and departure with its look and skill (#5607)", () => {
    const stag = (id: string, at: Partial<SpiritBody> = {}): SpiritBody =>
      body(id, { creatureLook: "nature-spirit", creatureSkillId: "ranger.brambles", ...at });
    const first = spiritChanges(undefined, [stag("s"), body("a")], () => 0);
    expect(first.arrived).toEqual([]);
    expect(first.left).toEqual([]);
    expect(first.seen.get("s")?.creatureLook).toBe("nature-spirit");
    expect(first.seen.get("a")?.creatureLook).toBe("binding-spirit");
    const next = spiritChanges(
      first.seen,
      [body("a"), stag("t", { creatureSkillId: "ranger.quicksand" })],
      () => 0,
    );
    expect(next.arrived.map(({ id }) => id)).toEqual(["t"]);
    expect(
      next.left.map(({ id, creatureLook, creatureSkillId }) => [id, creatureLook, creatureSkillId]),
    ).toEqual([["s", "nature-spirit", "ranger.brambles"]]);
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

describe("the shooters' lands and Restoration's burst (#5512)", () => {
  const SHOOTERS = [...SPIRIT_SHOOTERS];
  const weapon = (casterSessionId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId,
    cause: "weapon",
    skillId: "",
    weaponId: "unarmed",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 17,
    unreduced: 17,
    critical: false,
  });
  /** A creature table: each id a binding spirit of that skill, `minion` a bone minion. */
  const creatureOf = (id: string): ShotCreature | undefined =>
    id === "minion"
      ? { look: "bone-minion", skillId: null }
      : id in SPIRIT_KINDS
        ? { look: "binding-spirit", skillId: id }
        : undefined;
  const shotBy = (kind: string, events: CombatMessage["events"]) =>
    spiritShotOf(weapon(kind, events), creatureOf);
  const restoration = (events: CombatMessage["events"], skillId = "ritualist.restoration") => ({
    casterSessionId: "owner",
    cause: "skill" as const,
    skillId,
    weaponId: "",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const foe: LandBody = { at: { x: 300, y: 300 }, tall: 40, radius: 14 };
  const shot = (kind: string, at: Partial<SpiritShot> = {}): SpiritShot => ({
    spiritId: kind,
    kind,
    targetId: "foe",
    damages: 1,
    blinded: false,
    interrupted: false,
    removed: false,
    knockedDown: false,
    drank: false,
    stoleBack: false,
    sacrifice: 0,
    ...at,
  });

  it("reads nothing off a player's or a minion's swing, or a holder's spirit", () => {
    expect(spiritShotOf(weapon("me", [damage("foe")]), creatureOf)).toBeUndefined();
    expect(spiritShotOf(weapon("minion", [damage("foe")]), creatureOf)).toBeUndefined();
    for (const holder of HOLDERS) {
      expect(shotBy(holder, [damage("foe")])).toBeUndefined();
    }
    expect(shotBy("ritualist.restoration", [damage("foe")])).toBeUndefined();
  });

  it("reads a land only off a shot that landed: a missed, blocked or obstructed one draws nothing", () => {
    for (const kind of SHOOTERS) {
      expect(shotBy(kind, [{ kind: "attack-missed", targetId: "foe" }])).toBeUndefined();
      expect(shotBy(kind, [{ kind: "attack-blocked", targetId: "foe" }])).toBeUndefined();
      expect(shotBy(kind, [{ kind: "attack-obstructed", targetId: "foe" }])).toBeUndefined();
    }
  });

  it("counts Pain's one damage and Anguish's double on the one target", () => {
    expect(shotBy("ritualist.pain", [damage("foe")])).toMatchObject({
      targetId: "foe",
      damages: 1,
    });
    expect(shotBy("ritualist.anguish", [damage("foe"), damage("foe")])).toMatchObject({
      targetId: "foe",
      damages: 2,
    });
    expect(shotBy("ritualist.anguish", [damage("foe"), damage("other")])?.damages).toBe(1);
  });

  it("reads each payoff only for its own kind, and only its own status", () => {
    const blind: CombatMessage["events"][number] = {
      kind: "status-applied",
      targetId: "foe",
      statusId: "blind",
      durationSeconds: 5,
    };
    const dazed: CombatMessage["events"][number] = { ...blind, statusId: "dazed" };
    const removed: CombatMessage["events"][number] = {
      kind: "status-removed",
      targetId: "foe",
      statusId: "blind",
    };
    const interrupted: CombatMessage["events"][number] = {
      kind: "interrupted",
      targetId: "foe",
      skillId: "monk.orison-of-healing",
    };
    const knocked: CombatMessage["events"][number] = {
      kind: "knocked-down",
      targetId: "foe",
      durationSeconds: 2,
    };
    expect(shotBy("ritualist.shadowsong", [damage("foe"), blind])?.blinded).toBe(true);
    expect(shotBy("ritualist.shadowsong", [damage("foe"), dazed])?.blinded).toBe(false);
    expect(shotBy("ritualist.dissonance", [damage("foe"), interrupted])?.interrupted).toBe(true);
    expect(shotBy("ritualist.disenchantment", [damage("foe"), removed])?.removed).toBe(true);
    expect(shotBy("ritualist.wanderlust", [knocked])).toMatchObject({
      targetId: "foe",
      damages: 0,
      knockedDown: true,
    });
    // Pain's message with a strip from something else draws no torn ring.
    const painted = shotBy("ritualist.pain", [damage("foe"), removed, blind, interrupted, knocked]);
    expect(painted).toMatchObject({
      blinded: false,
      interrupted: false,
      removed: false,
      knockedDown: false,
    });
  });

  it("reads Wanderlust's sacrifice on itself, not one on another body", () => {
    const knocked: CombatMessage["events"][number] = {
      kind: "knocked-down",
      targetId: "foe",
      durationSeconds: 2,
    };
    const paid = (targetId: string): CombatMessage["events"][number] => ({
      kind: "sacrifice",
      targetId,
      amount: 54,
    });
    expect(shotBy("ritualist.wanderlust", [knocked, paid("ritualist.wanderlust")])?.sacrifice).toBe(
      54,
    );
    expect(shotBy("ritualist.wanderlust", [knocked, paid("foe")])?.sacrifice).toBe(0);
  });

  it("reads Restoration's burst: the owner and the raised, nothing for another skill or nobody raised", () => {
    const up = (targetId: string): CombatMessage["events"][number] => ({
      kind: "resurrected",
      targetId,
      healthFraction: 0.41,
      energyFraction: 0.41,
    });
    expect(restorationBurstOf(restoration([up("a"), up("b")]))).toEqual({
      ownerId: "owner",
      raised: ["a", "b"],
    });
    expect(restorationBurstOf(restoration([up("a")], "monk.rebirth"))).toBeUndefined();
    expect(restorationBurstOf(restoration([]))).toBeUndefined();
  });

  it("finds a just-left Restoration by its owner and skill, never another owner's or another spirit", () => {
    const seen = (id: string, ownerId: string, creatureSkillId: string) => ({
      id,
      ownerId,
      creatureSkillId,
    });
    const bodies = [
      seen("pain", "owner", "ritualist.pain"),
      seen("theirs", "other", "ritualist.restoration"),
      seen("urn", "owner", "ritualist.restoration"),
    ];
    expect(urnOf("owner", bodies)?.id).toBe("urn");
    expect(urnOf("nobody", bodies)).toBeUndefined();
  });

  it("keeps every land inside its box, whichever way the shot flew, and paints nothing at the shooter", () => {
    const box = landBounds(foe);
    const all = shot("ritualist.anguish", {
      damages: 2,
      blinded: true,
      interrupted: true,
      removed: true,
      knockedDown: true,
    });
    for (const from of [
      { x: 100, y: 300 },
      { x: 500, y: 300 },
      { x: 300, y: 100 },
      { x: 300, y: 500 },
      undefined,
    ]) {
      for (const reducedMotion of [false, true]) {
        for (const t of [0, 0.1, 0.3, 0.6, 0.95]) {
          const painted = both((p) => paintSpiritLand(p, p, all, foe, from, t, reducedMotion, 5));
          expect(inside(box, painted)).toBe(true);
          if (from !== undefined) {
            const far = Math.min(
              ...painted.flatMap((mark) =>
                mark.points.map((q) => Math.hypot(q.x - from.x, q.y - from.y)),
              ),
            );
            expect(far).toBeGreaterThan(100);
          }
        }
      }
    }
  });

  it("draws the band at the eyes, the chord at the hands and the pin at the feet", () => {
    const band = both((p) =>
      paintSpiritLand(
        p,
        p,
        shot("ritualist.shadowsong", { damages: 0, blinded: true }),
        foe,
        undefined,
        0.5,
        true,
        1,
      ),
    );
    expect(
      band.some(
        (mark) =>
          mark.colour === ASH && mark.points.every((q) => Math.abs(q.y - (300 - 40 * 0.85)) < 1),
      ),
    ).toBe(true);
    const chord = both((p) =>
      paintSpiritLand(
        p,
        p,
        shot("ritualist.dissonance", { damages: 0, interrupted: true }),
        foe,
        undefined,
        0.5,
        true,
        1,
      ),
    );
    expect(links(chord)).toBe(6);
    const ys = chord
      .filter((mark) => mark.colour === IRON)
      .flatMap((mark) => mark.points.map((q) => q.y));
    expect(Math.min(...ys)).toBeGreaterThan(300 - 40 * 0.45 - 4);
    expect(Math.max(...ys)).toBeLessThan(300 - 40 * 0.45 + 4);
    const pinned = shot("ritualist.wanderlust", { damages: 0, knockedDown: true });
    const air = both((p) => paintSpiritLand(p, nowhere(), pinned, foe, undefined, 0.5, false, 1));
    const ground = both((p) =>
      paintSpiritLand(nowhere(), p, pinned, foe, undefined, 0.5, false, 1),
    );
    // The pin is the ground's alone, its stake in front of the feet.
    expect(air).toEqual([]);
    expect(
      ground.some((mark) => mark.colour === IRON && mark.points.some((q) => q.y > 300 + 14 * 0.6)),
    ).toBe(true);
  });

  it("holds the lands still under reduced motion, the torn ring half-way, the puff for one frame", () => {
    const ring = shot("ritualist.disenchantment", { damages: 1, removed: true });
    const at = (t: number) => both((p) => paintSpiritLand(p, p, ring, foe, undefined, t, true, 1));
    const core = (painted: Mark[]) => painted.filter((mark) => mark.colour === SPIRIT_CORE);
    expect(core(at(0.2))).toEqual(core(at(0.6)));
    expect(at(0).filter((mark) => mark.colour === ASH).length).toBeGreaterThan(0);
    expect(at(0.5).filter((mark) => mark.colour === ASH).length).toBe(0);
  });

  it("keeps the burst inside its box, from the urn to the farthest raised body, and with no urn known", () => {
    const urnAt = { x: 300, y: 300 };
    const raised: LandBody[] = [
      { at: { x: 420, y: 330 }, tall: 40, radius: 14 },
      { at: { x: 180, y: 250 }, tall: 40, radius: 14 },
    ];
    for (const known of [urnAt, undefined]) {
      const box = burstBounds(known, raised);
      for (const reducedMotion of [false, true]) {
        for (const t of [0.02, 0.3, 0.5, 0.7, 0.95]) {
          const painted = both((p) =>
            paintRestorationBurst(p, p, known, raised, t, reducedMotion, 4),
          );
          expect(painted.length).toBeGreaterThan(0);
          expect(inside(box, painted)).toBe(true);
        }
      }
    }
    // Reduced motion: the tipped urn and the ash settled, held; no running flakes between.
    const still = both((p) => paintRestorationBurst(p, p, urnAt, raised, 0.1, true, 4));
    expect(still).toEqual(both((p) => paintRestorationBurst(p, p, urnAt, raised, 0.7, true, 4)));
  });
});

describe("Channeling board F's shooters: Fury's land and Bloodsong's drink (#5635)", () => {
  const weapon = (casterSessionId: string, events: CombatMessage["events"]): CombatMessage => ({
    casterSessionId,
    cause: "weapon",
    skillId: "",
    weaponId: "unarmed",
    attributeId: "",
    doubleStrike: false,
    events,
  });
  const damage = (targetId: string): CombatMessage["events"][number] => ({
    kind: "damage",
    targetId,
    amount: 17,
    unreduced: 17,
    critical: false,
  });
  const stolen = (targetId: string): CombatMessage["events"][number] => ({
    kind: "life-stolen",
    targetId,
    amount: 21,
  });
  const healed = (targetId: string): CombatMessage["events"][number] => ({
    kind: "heal",
    targetId,
    amount: 21,
  });
  const creatureOf = (id: string): ShotCreature | undefined =>
    id in SPIRIT_KINDS ? { look: "binding-spirit", skillId: id } : undefined;
  const shotBy = (kind: string, events: CombatMessage["events"]) =>
    spiritShotOf(weapon(kind, events), creatureOf);
  const foe: LandBody = { at: { x: 300, y: 300 }, tall: 40, radius: 14 };
  const spirit: LandBody = { at: { x: 200, y: 300 }, tall: 30, radius: 12.5 };
  /** The shard's dark under-stroke: one per shard standing. */
  const shards = (painted: Mark[]): number =>
    painted.filter(
      (mark) =>
        mark.name === "lineBetween" && mark.colour === ASH_DARK && mark.width === SHARD_W + 0.8,
    ).length;
  /** The mend's green risers: two per climb. */
  const climbs = (painted: Mark[]): number =>
    painted.filter((mark) => mark.name === "lineBetween" && mark.colour === SPIRIT_GREEN).length /
    2;
  /** The steal back's run: its dark underline along the ground. */
  const runs = (painted: Mark[]): number =>
    painted.filter(
      (mark) => mark.name === "lineBetween" && mark.colour === ASH_DARK && mark.width === 1.6,
    ).length;

  it("reads Fury's shot as Pain's: one damage on the target and no payoff", () => {
    expect(SPIRIT_SHOOTERS.has("ritualist.gaze-of-fury")).toBe(true);
    expect(shotBy("ritualist.gaze-of-fury", [damage("foe")])).toEqual({
      spiritId: "ritualist.gaze-of-fury",
      kind: "ritualist.gaze-of-fury",
      targetId: "foe",
      damages: 1,
      blinded: false,
      interrupted: false,
      removed: false,
      knockedDown: false,
      drank: false,
      stoleBack: false,
      sacrifice: 0,
    });
  });

  it("reads Bloodsong's drink off its life-stolen, and the steal back only off a heal on itself", () => {
    const both = shotBy("ritualist.bloodsong", [stolen("foe"), healed("ritualist.bloodsong")]);
    expect(both).toMatchObject({ targetId: "foe", damages: 0, drank: true, stoleBack: true });
    expect(shotBy("ritualist.bloodsong", [stolen("foe")])).toMatchObject({
      targetId: "foe",
      drank: true,
      stoleBack: false,
    });
    // A heal on another body is not the spirit's steal back.
    expect(shotBy("ritualist.bloodsong", [stolen("foe"), healed("ally")])?.stoleBack).toBe(false);
    // A steal cut to nothing logs no life-stolen: no land.
    expect(shotBy("ritualist.bloodsong", [healed("ritualist.bloodsong")])).toBeUndefined();
    expect(shotBy("ritualist.bloodsong", [])).toBeUndefined();
  });

  it("still draws the drink for a Bloodsong message with both a damage and a life-stolen", () => {
    const read = shotBy("ritualist.bloodsong", [damage("other"), stolen("foe")]);
    expect(read).toMatchObject({ targetId: "foe", drank: true });
    if (read === undefined) {
      throw new Error("no shot");
    }
    const painted = both((p) =>
      paintSpiritLand(p, p, read, foe, spirit.at, 0.5, false, 3, spirit.tall),
    );
    expect(shards(painted)).toBe(1);
  });

  it("leaves the six earlier shooters as they were: no drink, no steal back, a life-stolen ignored", () => {
    for (const kind of [
      "ritualist.pain",
      "ritualist.anguish",
      "ritualist.shadowsong",
      "ritualist.dissonance",
      "ritualist.disenchantment",
      "ritualist.wanderlust",
    ]) {
      expect(SPIRIT_SHOOTERS.has(kind)).toBe(true);
      expect(shotBy(kind, [damage("foe"), stolen("foe"), healed(kind)])).toMatchObject({
        targetId: "foe",
        damages: 1,
        drank: false,
        stoleBack: false,
      });
      expect(shotBy(kind, [stolen("foe")])).toBeUndefined();
    }
    expect(SPIRIT_SHOOTERS.size).toBe(8);
  });

  it("stands the shard in the foe and runs the steal back to the spirit only on its heal", () => {
    const drank = (stoleBack: boolean): SpiritShot => ({
      spiritId: "song",
      kind: "ritualist.bloodsong",
      targetId: "foe",
      damages: 0,
      blinded: false,
      interrupted: false,
      removed: false,
      knockedDown: false,
      drank: true,
      stoleBack,
      sacrifice: 0,
    });
    const back = both((p) =>
      paintSpiritLand(p, p, drank(true), foe, spirit.at, 0.9, false, 3, spirit.tall),
    );
    expect(shards(back)).toBe(1);
    expect(runs(back)).toBe(1);
    expect(climbs(back)).toBe(1);
    const full = both((p) =>
      paintSpiritLand(p, p, drank(false), foe, spirit.at, 0.9, false, 3, spirit.tall),
    );
    expect(shards(full)).toBe(1);
    expect(runs(full)).toBe(0);
    expect(climbs(full)).toBe(0);
    // The shooter gone: the drink at the foe from straight on, no run back to nothing.
    const gone = both((p) => paintSpiritLand(p, p, drank(true), foe, undefined, 0.9, false, 3));
    expect(shards(gone)).toBe(1);
    expect(runs(gone)).toBe(0);
  });

  it("keeps the drink and the steal back inside the land's box with its shooter, and lays them whole under reduced motion", () => {
    const read: SpiritShot = {
      spiritId: "song",
      kind: "ritualist.bloodsong",
      targetId: "foe",
      damages: 0,
      blinded: false,
      interrupted: false,
      removed: false,
      knockedDown: false,
      drank: true,
      stoleBack: true,
      sacrifice: 0,
    };
    for (const at of [
      { x: 100, y: 300 },
      { x: 500, y: 300 },
      { x: 300, y: 100 },
      { x: 300, y: 500 },
    ]) {
      const shooter = { ...spirit, at };
      const box = landBounds(foe, shooter);
      for (const reducedMotion of [false, true]) {
        for (const t of [0, 0.3, 0.6, 0.95]) {
          const painted = both((p) =>
            paintSpiritLand(p, p, read, foe, at, t, reducedMotion, 5, shooter.tall),
          );
          expect(inside(box, painted)).toBe(true);
        }
      }
      const still = (t: number) =>
        both((p) => paintSpiritLand(p, p, read, foe, at, t, true, 5, shooter.tall));
      expect(runs(still(0.1))).toBe(1);
      expect(climbs(still(0.1))).toBe(1);
      expect(still(0.1)).toEqual(still(0.5));
    }
  });
});
