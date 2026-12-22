import { describe, expect, it } from "vitest";
import type { CombatMessage } from "@vibewars/game-session";

import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import type { ImpactFrame, Point, SignaturePainter } from "./skill-signatures.js";
import {
  chestOf,
  paintSpiritGround,
  paintSpiritMark,
  PILE_CAP,
  type SpiritFrame,
} from "./spirit-bindings.js";
import {
  AGONY_PINCH,
  destructionBurstOf,
  GATHER_SECONDS,
  paintBlownLid,
  paintDestructionBurst,
  paintSpiritTurn,
  PINCH_SECONDS,
  shardsBounds,
  SPIRIT_GATHER,
  spiritTurnsOf,
  turnBounds,
} from "./spirit-channel.js";
import {
  type ChannelBody,
  drink,
  flight,
  gather,
  gatherPoint,
  knockedAt,
  lidBlown,
  pinch,
  shardIn,
  turn,
} from "./spirit-channel-vocab.js";
import { lineOf, mendThread } from "./spirit-mend-vocab.js";
import { lidUrnOf, paymentCrumble, TALLEST_BODY } from "./spirit-menders.js";
import {
  ASH,
  ASH_DARK,
  IRON,
  IRON_LIT,
  MARK_RADIUS,
  paintMark,
  SPIRIT_CORE,
  SPIRIT_KINDS,
  type SpiritMark,
  spiritKind,
} from "./spirit-vocab.js";

const CHANNELERS = {
  "ritualist.gaze-of-fury": { stance: "shot", mark: "the crossed shards" },
  "ritualist.bloodsong": { stance: "shot", mark: "the cup" },
  "ritualist.destruction": { stance: "urn", mark: "the star", lid: true },
  "ritualist.agony": { stance: "aura", mark: "the pinch" },
} as const;

const EARLIER = {
  "ritualist.pain": { stance: "shot", mark: "one shard" },
  "ritualist.anguish": { stance: "shot", mark: "two shards" },
  "ritualist.shadowsong": { stance: "shot", mark: "the shut eye" },
  "ritualist.dissonance": { stance: "shot", mark: "the broken chord" },
  "ritualist.disenchantment": { stance: "shot", mark: "the torn ring" },
  "ritualist.wanderlust": { stance: "shot", mark: "the pin" },
  "ritualist.shelter": { stance: "aura", mark: "the roof" },
  "ritualist.union": { stance: "aura", mark: "the two links" },
  "ritualist.displacement": { stance: "aura", mark: "the shifted bars" },
  "ritualist.earthbind": { stance: "aura", mark: "the anchor" },
  "ritualist.soothing": { stance: "aura", mark: "the lull" },
  "ritualist.restoration": { stance: "urn", mark: "the urn" },
  "ritualist.recuperation": { stance: "aura", mark: "the ladder" },
  "ritualist.life": { stance: "urn", mark: "the hourglass", lid: true },
  "ritualist.preservation": { stance: "shot", mark: "the drop" },
  "ritualist.rejuvenation": { stance: "aura", mark: "the pulse" },
  "ritualist.recovery": { stance: "aura", mark: "the taper" },
} as const;

const MARKS: readonly SpiritMark[] = ["the crossed shards", "the cup", "the star", "the pinch"];

/** Eight directions round the compass. */
const COMPASS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});

/** The bodies the line is held over: a player, a binding spirit, a short creature, the tallest. */
const BODIES: Readonly<Record<string, ChannelBody>> = {
  player: { at: { x: 300, y: 300 }, tall: 14 * (28 / 12), radius: 14 },
  "binding spirit": { at: { x: 300, y: 300 }, tall: 30, radius: 12.5 },
  "short creature": { at: { x: 300, y: 300 }, tall: 7, radius: 6 },
  tallest: { at: { x: 300, y: 300 }, tall: TALLEST_BODY, radius: 26 },
};

function spirit(at: Partial<SpiritFrame> = {}): SpiritFrame {
  return {
    at: { x: 300, y: 300 },
    facing: 0,
    tall: 30,
    bob: 0,
    skillId: "ritualist.destruction",
    pile: 0,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

const isStroke = (mark: Mark): boolean =>
  mark.name === "strokePoints" || mark.name === "lineBetween" || mark.name === "strokeCircle";

const visible = (seen: readonly Mark[]): Mark[] => seen.filter((mark) => mark.alpha > 0.001);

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

function struck(art: typeof AGONY_PINCH, frame: ImpactFrame): Mark[] {
  return visible(
    marks((p) => {
      art.paintGround(p, frame);
      art.paintAir(p, frame);
    }),
  );
}

/** The pinch's ash shards: two per pinch. */
const pinchShards = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 1.6)
    .length;
/** The core points: the pinch's meeting, the gather's in the hand. */
const cores = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE).length;
/** Flakes: one ash fill each. */
const flakes = (seen: readonly Mark[]): number =>
  seen.filter((mark) => mark.name === "fillPoints" && mark.colour === ASH).length;
/** A shard standing: its dark under-stroke, 2.7 wide. */
const shards = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) =>
      mark.name === "lineBetween" && mark.colour === ASH_DARK && Math.abs(mark.width - 2.7) < 1e-9,
  ).length;
/** A shard in flight: board A's dart's core head. */
const darts = (seen: readonly Mark[]): number =>
  seen.filter(
    (mark) => mark.name === "fillCircle" && mark.colour === SPIRIT_CORE && mark.width === 1.8,
  ).length;

const pulsed = (at: Partial<Parameters<typeof hit>[0]> = {}) =>
  hit({ damage: 0, healthLost: 1, ...at });

const skill = (
  casterSessionId: string,
  skillId: string,
  events: CombatMessage["events"],
): CombatMessage => ({
  casterSessionId,
  cause: "skill",
  skillId,
  weaponId: "",
  attributeId: "",
  doubleStrike: false,
  events,
});
const damage = (targetId: string): CombatMessage["events"][number] => ({
  kind: "damage",
  targetId,
  amount: 40,
  unreduced: 40,
  critical: false,
});

describe("Channeling board F's kinds (#5635)", () => {
  it("maps each of the four to its stance and mark, and leaves the earlier seventeen as they were", () => {
    for (const [id, kind] of Object.entries(CHANNELERS)) {
      expect(spiritKind(id), id).toEqual(kind);
    }
    for (const [id, kind] of Object.entries(EARLIER)) {
      expect(SPIRIT_KINDS[id], id).toEqual(kind);
    }
    // The whole table, board I's Empowerment with it, is spirit-bindings.test.ts's (#5672).
    expect(Object.keys(SPIRIT_KINDS)).toEqual(
      expect.arrayContaining([...Object.keys(EARLIER), ...Object.keys(CHANNELERS)]),
    );
  });

  it("stands Destruction on the urn shut under its lid, as Life; Restoration's open", () => {
    const ground = (skillId: string): Mark[] =>
      marks((p) => paintSpiritGround(p, spirit({ skillId })));
    const lit = (seen: readonly Mark[]): number =>
      seen.filter((mark) => mark.colour === IRON_LIT).length;
    expect(lit(ground("ritualist.destruction"))).toBe(lit(ground("ritualist.restoration")) + 2);
    expect(ground("ritualist.destruction")).toEqual(ground("ritualist.life"));
  });

  it("draws each of the four marks apart, iron on ash, lit to the core only when asked", () => {
    const drawn = MARKS.map((mark) => marks((p) => paintMark(p, mark, { x: 0, y: 0 })));
    expect(new Set(drawn.map((seen) => JSON.stringify(seen))).size).toBe(4);
    for (const seen of drawn) {
      expect(seen.some((mark) => mark.colour === IRON)).toBe(true);
      expect(seen.some((mark) => mark.colour === SPIRIT_CORE)).toBe(false);
    }
    for (const mark of MARKS) {
      const lit = marks((p) => paintMark(p, mark, { x: 0, y: 0 }, true));
      expect(lit.some((one) => one.colour === SPIRIT_CORE)).toBe(true);
    }
  });
});

describe("Agony's pinch (#5635)", () => {
  it("pinches a hit that lost health, and nothing for one that only took damage", () => {
    const pinched = struck(AGONY_PINCH, strike(0.3, { hits: [pulsed()] }));
    expect(pinchShards(pinched)).toBe(2);
    expect(cores(pinched)).toBe(2);
    const hurt = strike(0.3, { hits: [hit({ damage: 1, healthLost: 0 })] });
    expect(AGONY_PINCH.life(hurt)).toBe(0);
    expect(struck(AGONY_PINCH, hurt)).toEqual([]);
  });

  it("lives 0 for the bind's own cast with no hit, and pinches with its spirit not drawn", () => {
    expect(AGONY_PINCH.life(strike(0, { hits: [] }))).toBe(0);
    expect(struck(AGONY_PINCH, strike(0.3, { hits: [] }))).toEqual([]);
    const away = strike(0.3, { hits: [pulsed()], caster: undefined, casterFeet: undefined });
    expect(AGONY_PINCH.life(away)).toBe(PINCH_SECONDS);
    expect(struck(AGONY_PINCH, away)).toEqual(
      struck(AGONY_PINCH, strike(0.3, { hits: [pulsed()] })),
    );
  });

  it("pinches each foe the same for any count: no amount drives it", () => {
    for (const age of [0.05, 0.2, 0.45]) {
      expect(struck(AGONY_PINCH, strike(age, { hits: [pulsed({ healthLost: 4 })] }))).toEqual(
        struck(AGONY_PINCH, strike(age, { hits: [pulsed()] })),
      );
    }
    const two = struck(
      AGONY_PINCH,
      strike(0.3, { hits: [pulsed(), pulsed({ at: { x: 400, y: 320 } })] }),
    );
    expect(pinchShards(two)).toBe(4);
  });

  it("closes the shards over the pinch and draws nothing past its life", () => {
    const gap = (seen: readonly Mark[]): number => {
      const tips = seen
        .filter((mark) => mark.name === "lineBetween" && mark.colour === ASH && mark.width === 1.6)
        .map((mark) => mark.points[1]?.x ?? 0);
      return Math.max(...tips) - Math.min(...tips);
    };
    const open = struck(AGONY_PINCH, strike(0.01, { hits: [pulsed()] }));
    const shut = struck(AGONY_PINCH, strike(0.3, { hits: [pulsed()] }));
    expect(gap(open)).toBeGreaterThan(gap(shut));
    expect(cores(open)).toBe(0);
    expect(struck(AGONY_PINCH, strike(PINCH_SECONDS, { hits: [pulsed()] }))).toEqual([]);
  });
});

describe("Signet of Spirits' gather (#5635)", () => {
  const cast = (age: number, at: Partial<ImpactFrame> = {}) =>
    strike(age, { hits: [], energy: true, ...at });

  it("draws the ring and the point only when the cast gave its caster Energy", () => {
    const ring = struck(SPIRIT_GATHER, cast(0.03));
    expect(flakes(ring)).toBe(10);
    expect(cores(ring)).toBe(0);
    expect(cores(struck(SPIRIT_GATHER, cast(GATHER_SECONDS * 0.9)))).toBe(2);
    const dry = cast(0.3, { energy: false });
    expect(SPIRIT_GATHER.life(dry)).toBe(0);
    expect(struck(SPIRIT_GATHER, dry)).toEqual([]);
  });

  it("draws nothing with its caster gone", () => {
    const gone = cast(0.3, { caster: undefined, casterFeet: undefined });
    expect(SPIRIT_GATHER.life(gone)).toBe(0);
    expect(struck(SPIRIT_GATHER, gone)).toEqual([]);
  });

  it("declares casterBounds holding the ring and the point, at every facing", () => {
    const box = SPIRIT_GATHER.casterBounds?.({ x: 200, y: 260 });
    expect(box).toBeDefined();
    for (const facing of COMPASS) {
      for (const age of [0.01, 0.2, 0.45, 0.55]) {
        const seen = struck(
          SPIRIT_GATHER,
          cast(age, { shoutedFrom: { at: { x: 200, y: 281 }, facing, radius: 14 } }),
        );
        expect(seen.length).toBeGreaterThan(0);
        expect(box !== undefined && inside(box, seen)).toBe(true);
        expect(inside(SPIRIT_GATHER.bounds(200, 281, 14), seen)).toBe(true);
      }
    }
  });
});

describe("Destruction's burst and Gaze of Fury's turn, read off their messages (#5635)", () => {
  it("reads the owner and the struck foes off Destruction's burst, nothing off Restoration's, Life's or another's", () => {
    expect(
      destructionBurstOf(skill("rit", "ritualist.destruction", [damage("a"), damage("b")])),
    ).toEqual({ ownerId: "rit", struck: ["a", "b"] });
    const raised: CombatMessage["events"][number] = {
      kind: "resurrected",
      targetId: "a",
      healthFraction: 0.5,
      energyFraction: 0.5,
    };
    expect(destructionBurstOf(skill("rit", "ritualist.restoration", [raised]))).toBeUndefined();
    expect(
      destructionBurstOf(
        skill("rit", "ritualist.life", [{ kind: "heal", targetId: "a", amount: 50 }]),
      ),
    ).toBeUndefined();
    expect(destructionBurstOf(skill("rit", "ritualist.pain", [damage("a")]))).toBeUndefined();
    expect(destructionBurstOf(skill("rit", "ritualist.destruction", []))).toBeUndefined();
  });

  it("finds a just-left Destruction by owner and skill with lidUrnOf, ignoring a Life and another owner's, none for two", () => {
    const body = (id: string, ownerId: string, creatureSkillId: string) => ({
      id,
      ownerId,
      creatureSkillId,
    });
    const urn = body("d1", "rit", "ritualist.destruction");
    const life = body("l1", "rit", "ritualist.life");
    const theirs = body("d2", "other", "ritualist.destruction");
    const drawn = body("d3", "rit", "ritualist.destruction");
    const find = (groups: readonly (readonly ReturnType<typeof body>[])[]) =>
      lidUrnOf("rit", groups, new Set(), "ritualist.destruction");
    expect(find([[life, theirs, urn], [drawn]])?.id).toBe("d1");
    expect(find([[life, theirs], [drawn]])?.id).toBe("d3");
    expect(find([[urn, body("d4", "rit", "ritualist.destruction")], [drawn]])).toBeUndefined();
    expect(find([[life, theirs]])).toBeUndefined();
    // Life's own call is unchanged.
    expect(lidUrnOf("rit", [[urn, life]], new Set())?.id).toBe("l1");
  });

  it("reads the spirits Gaze of Fury destroyed, nothing off another skill's destroy", () => {
    const destroyed = (targetId: string): CombatMessage["events"][number] => ({
      kind: "creature-destroyed",
      targetId,
    });
    expect(spiritTurnsOf(skill("rit", "ritualist.gaze-of-fury", [destroyed("pain")]))).toEqual([
      "pain",
    ]);
    expect(spiritTurnsOf(skill("rit", "ritualist.gaze-of-fury", []))).toEqual([]);
    expect(spiritTurnsOf(skill("nec", "necromancer.feast-for-the-dead", [destroyed("m")]))).toEqual(
      [],
    );
  });

  it("sheds one flake an Agony payment, whatever the amount, and board A's for a holder", () => {
    expect(paymentCrumble("agony", 9, 0)).toEqual({ flakes: 1, pile: 1 });
    expect(paymentCrumble("agony", 90, 4)).toEqual({ flakes: 1, pile: 5 });
    expect(paymentCrumble("agony", 9, PILE_CAP)).toEqual({ flakes: 1, pile: PILE_CAP });
    expect(paymentCrumble("shelter", 51, 0)).toEqual({ flakes: 7, pile: 7 });
  });
});

describe("Destruction's shards and blown lid (#5635)", () => {
  const urn = { at: { x: 300, y: 300 } };
  const foes: ChannelBody[] = [
    { at: { x: 420, y: 330 }, tall: 33, radius: 14 },
    { at: { x: 190, y: 260 }, tall: 33, radius: 14 },
    { at: { x: 310, y: 420 }, tall: 7, radius: 6 },
  ];
  const burst = (at: typeof urn | undefined, t: number, reducedMotion = false): Mark[] =>
    visible(marks((p) => paintDestructionBurst(p, p, at, foes, t, reducedMotion, 3)));

  it("flies a shard out of the urn's mouth to each foe, then stands it in each", () => {
    const flying = burst(urn, 0.15);
    expect(darts(flying)).toBe(3);
    expect(shards(flying)).toBe(0);
    const standing = burst(urn, 0.6);
    expect(darts(standing)).toBe(0);
    expect(shards(standing)).toBe(3);
  });

  it("stands each shard alone with no flight when the urn was not found uniquely", () => {
    for (const t of [0.02, 0.15, 0.6]) {
      const alone = burst(undefined, t);
      expect(darts(alone)).toBe(0);
      expect(shards(alone)).toBe(3);
    }
  });

  it("culls each foe's shard on its own box, and holds each inside it", () => {
    for (const at of [urn, undefined]) {
      for (const t of [0.05, 0.2, 0.5, 0.9]) {
        for (const body of foes) {
          const one = visible(marks((p) => paintDestructionBurst(p, p, at, [body], t, false, 3)));
          expect(one.length).toBeGreaterThan(0);
          expect(inside(shardsBounds(at, body), one)).toBe(true);
        }
      }
      const culled = visible(
        marks((p) => paintDestructionBurst(p, p, at, foes, 0.6, false, 3, (box) => box.left < 160)),
      );
      expect(shards(culled)).toBe(1);
    }
  });

  it("throws the lid off toward the facing on the wind, and lays it off under reduced motion", () => {
    /** The lid's disc: an iron fill followed by its lit ring. */
    const lidX = (seen: readonly Mark[]): number => {
      const index = seen.reduce(
        (last, mark, at) =>
          mark.colour === IRON &&
          mark.name === "fillPoints" &&
          seen[at + 1]?.colour === IRON_LIT &&
          seen[at + 1]?.name === "strokePoints"
            ? at
            : last,
        -1,
      );
      const xs = seen[index]?.points.map((p) => p.x) ?? [];
      return xs.reduce((sum, x) => sum + x, 0) / Math.max(1, xs.length);
    };
    const shut = marks((p) => paintSpiritGround(p, spirit()));
    const blown = marks((p) => paintBlownLid(p, spirit(), 0.4, 1));
    expect(lidX(shut)).toBeCloseTo(300, 0);
    expect(lidX(blown)).toBeGreaterThan(305);
    const left = marks((p) => paintBlownLid(p, spirit({ facing: Math.PI }), 0.4, 1));
    expect(lidX(left)).toBeLessThan(295);
    const still = (t: number) =>
      marks((p) => paintBlownLid(p, spirit({ reducedMotion: true }), t, 1));
    expect(still(0.05)).toEqual(still(0.7));
    expect(lidX(still(0.05))).toBeGreaterThan(305);
  });

  it("holds the blown lid inside the turn's box, at every facing and every beat", () => {
    for (const facing of [0, 1, 2, 3, 4, 5, 6]) {
      for (const t of [0, 0.1, 0.3, 0.6, 0.95]) {
        const frame = spirit({ facing, pile: PILE_CAP });
        const seen = visible(marks((p) => paintBlownLid(p, frame, t, 1)));
        expect(inside(turnBounds(300, 300, frame.tall), seen)).toBe(true);
      }
    }
  });
});

describe("Gaze of Fury's turn (#5635)", () => {
  const old = (skillId: string, at: Partial<SpiritFrame> = {}) => spirit({ skillId, ...at });
  const turned = (frame: SpiritFrame, t: number): Mark[] =>
    visible(marks((p) => paintSpiritTurn(nowhere(), p, frame, t)));

  it("knocks the old kind's own glyph off the chest", () => {
    for (const skillId of ["ritualist.pain", "ritualist.shelter", "ritualist.destruction"]) {
      const frame = old(skillId, { reducedMotion: false });
      const mark = spiritKind(skillId)?.mark;
      expect(mark).toBeDefined();
      if (mark === undefined) {
        continue;
      }
      // On the wind's first frame the mark is still on the chest, and it is that kind's glyph.
      const knocked = turned(frame, 0);
      const glyph = visible(marks((p) => paintMark(p, mark, chestOf(frame), false, 1)));
      expect(knocked.map(({ name, colour, width }) => [name, colour, width])).toEqual(
        glyph.map(({ name, colour, width }) => [name, colour, width]),
      );
      knocked.forEach((one, index) => {
        one.points.forEach((p, at) => {
          expect(p.x).toBeCloseTo(glyph[index]?.points[at]?.x ?? NaN, 6);
          expect(p.y).toBeCloseTo(glyph[index]?.points[at]?.y ?? NaN, 6);
        });
      });
    }
    expect(turned(old("ritualist.pain"), 0.3)).not.toEqual(turned(old("ritualist.anguish"), 0.3));
  });

  it("throws the mark back from the facing and lays it at the feet", () => {
    const frame = old("ritualist.pain");
    const disc = (seen: readonly Mark[]) =>
      seen.find((mark) => mark.name === "fillCircle" && mark.width === MARK_RADIUS);
    const lying = disc(turned(frame, 0.75));
    const p = knockedAt(chestOf(frame), frame.at, { x: 1, y: 0 }, 1);
    expect(p.x).toBeLessThan(frame.at.x);
    expect(p.y).toBeGreaterThan(frame.at.y);
    expect(lying?.points[0]?.x).toBeCloseTo(p.x - MARK_RADIUS, 3);
    // Reduced motion: the old mark lying at the feet from the first frame, held.
    const still = (t: number) => turned(old("ritualist.pain", { reducedMotion: true }), t);
    expect(still(0.05)).toEqual(still(0.6));
    expect(disc(still(0.05))?.points[0]?.x).toBeCloseTo(p.x - MARK_RADIUS, 3);
  });

  it("holds the turn inside its box at every facing, its stance and pile with it", () => {
    for (const facing of [0, 1, 2, 3, 4, 5, 6]) {
      for (const t of [0, 0.2, 0.5, 0.8, 0.99]) {
        const frame = old("ritualist.union", { facing, pile: PILE_CAP });
        const seen = visible(marks((p) => paintSpiritTurn(p, p, frame, t)));
        expect(inside(turnBounds(300, 300, frame.tall), seen)).toBe(true);
      }
    }
  });
});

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

describe("Channeling board F under the line (#5635)", () => {
  it.each(Object.entries(BODIES))(
    "keeps every look over a %s under its health bar line, at every facing",
    (_, body) => {
      const line = lineOf(body.at, body.tall);
      const over = (paint: (painter: SignaturePainter) => void, what: string) => {
        const seen = visible(marks(paint));
        if (seen.length > 0) {
          expect(topOf(seen), what).toBeGreaterThanOrEqual(line - 0.01);
        }
      };
      const chest = { x: body.at.x, y: body.at.y - body.tall * 0.55 };
      for (const d of COMPASS) {
        const from = { x: body.at.x - d.x * 100, y: body.at.y - d.y * 100 };
        const far = { x: body.at.x + d.x * 80, y: body.at.y + d.y * 80 };
        for (const k of [0, 0.15, 0.3, 0.5, 0.7, 0.9, 1]) {
          const rnd = seeded(Math.round(k * 10) + 1);
          over((p) => shardIn(p, body, from, rnd), "the shard");
          over((p) => flight(p, far, body, k), "the flight");
          over((p) => drink(p, body, from, k, rnd), "the drink");
          over((p) => mendThread(nowhere(), p, far, body.at, body.tall, k, rnd), "the climb");
          over((p) => pinch(p, body, k, rnd), "the pinch");
          over((p) => lidBlown(p, body.at, d, body.tall, k, rnd), "the lid");
          for (const mark of MARKS) {
            over((p) => turn(p, mark, body.at, chest, body.tall, d, k, 1), `the turn of ${mark}`);
          }
          over((p) => gather(p, body.at, body.tall, d, k, rnd), "the gather");
          over((p) => gatherPoint(p, body.at, body.tall, d, k), "the gather's point");
          over(
            (p) => paintDestructionBurst(p, p, { at: far }, [body], k, false, 3),
            "the burst's shard",
          );
        }
        for (const skillId of Object.keys(CHANNELERS)) {
          const frame = spirit({ skillId, tall: body.tall, facing: Math.atan2(d.y, d.x) });
          over((p) => paintSpiritMark(p, frame, true), `the mark of ${skillId}`);
        }
      }
    },
  );
});

describe("Channeling board F's bounds and stills (#5635)", () => {
  it("holds what each art paints in its bounds, and only the gather draws at its caster", () => {
    expect("casterBounds" in AGONY_PINCH).toBe(false);
    expect(typeof SPIRIT_GATHER.casterBounds).toBe("function");
    for (const facing of COMPASS) {
      for (const age of [0.01, 0.1, 0.3, 0.45]) {
        for (const tall of [7, 33, TALLEST_BODY]) {
          const at = { x: 300 + facing.x * 30, y: 300 + facing.y * 30 };
          const frame = strike(age, { hits: [pulsed({ at, tall, facing })] });
          const seen = struck(AGONY_PINCH, frame);
          expect(seen.length).toBeGreaterThan(0);
          expect(inside(AGONY_PINCH.hitBounds?.(at) ?? AGONY_PINCH.bounds(0, 0, 0), seen)).toBe(
            true,
          );
        }
      }
    }
    for (const id of [...Object.keys(CHANNELERS), "ritualist.signet-of-spirits"]) {
      expect(RITUALIST_SIGNATURES[id]?.impact?.casterBounds !== undefined, id).toBe(
        id === "ritualist.signet-of-spirits",
      );
    }
  });

  it("stands as one still under reduced motion: the pinch shut, the point in the hand", () => {
    const pinchStill = (age: number) =>
      struck(AGONY_PINCH, strike(age, { hits: [pulsed()], reducedMotion: true }));
    expect(pinchStill(0.01)).toEqual(pinchStill(0.45));
    expect(cores(pinchStill(0.01))).toBe(2);
    const gatherStill = (age: number) =>
      struck(SPIRIT_GATHER, strike(age, { hits: [], energy: true, reducedMotion: true }));
    expect(gatherStill(0.01)).toEqual(gatherStill(0.55));
    expect(cores(gatherStill(0.01))).toBe(2);
    expect(flakes(gatherStill(0.01))).toBe(0);
    const foe: ChannelBody = { at: { x: 400, y: 300 }, tall: 33, radius: 14 };
    const burstStill = (t: number) =>
      visible(
        marks((p) => paintDestructionBurst(p, p, { at: { x: 300, y: 300 } }, [foe], t, true, 3)),
      );
    expect(burstStill(0.01)).toEqual(burstStill(0.9));
    expect(shards(burstStill(0.01))).toBe(1);
    expect(darts(burstStill(0.01))).toBe(0);
  });
});
