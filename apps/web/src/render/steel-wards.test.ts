import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import type { GuardBeat } from "./guard-beats.js";
import { STILL_FLASH } from "./signature-kit.js";
import { onBodyOf, signatureOf, type OnBodyFrame, type Point } from "./skill-signatures.js";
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
import { PULSE_SECONDS } from "./steel-chants.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { MOTION } from "./steel-swords.js";
import { ELITE_GOLD, IRON_DARK, SPARK, STAIN, STEEL_EDGE, WOUND } from "./steel-vocab.js";
import {
  CRIT_WARDS,
  FIRED_SECONDS,
  HONE_AT,
  HONE_LONG,
  HONE_OUT,
  HONE_REACH,
  HONE_STEP,
  honeIndex,
  NICK_HALF,
  SEEP_BEAD,
  SEEP_FROM,
  SEEP_RIM,
  SEEP_SECONDS,
  STEEL_WARDS_SIGNATURES,
  TURNED_FROM,
  TWIN_OUT,
} from "./steel-wards.js";

const ASSASSIN = "assassin.way-of-the-assassin";
const MASTER = "assassin.way-of-the-master";
const LOCUST = "assassin.locusts-fury";
const DEFENSES = "assassin.critical-defenses";
const HASTE = "assassin.deadly-haste";
const FIVE = [ASSASSIN, MASTER, LOCUST, DEFENSES, HASTE] as const;
const APOSTASY = "assassin.dark-apostasy";
const REMEDY = "assassin.assassins-remedy";
const SHARPEN = "assassin.sharpen-daggers";
/** The three that fire a message of their own (E2). */
const THREE = [APOSTASY, REMEDY, SHARPEN] as const;
/** The hex (E3). */
const SEEPING = "assassin.seeping-wound";
/** The four whose stroke lies along the rim. */
const LAID = [ASSASSIN, MASTER, LOCUST, HASTE] as const;

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const CLOCK = 12;
const FACINGS: readonly Point[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

/** A frame of `id`'s ward, worn alone unless `at` says what else is. */
function wearing(id: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const statusId = statusOf(id);
  return onBody(CLOCK, { statusId, worn: [statusId], ...at });
}

function over(id: string, at: Partial<OnBodyFrame> = {}): Mark[] {
  return marks((painter) => {
    bodyArt(id).paintOver(painter, wearing(id, at));
  });
}

function ended(id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] {
  return marks((painter) => bodyArt(id).end?.paint(painter, wearing(id, at), t));
}

const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);

function middleOf(mark: Mark | undefined): Point {
  const [a, b] = mark?.points ?? [];
  if (a === undefined || b === undefined) {
    throw new Error("no stroke");
  }
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

const lengthOf = ({ points: [a, b] }: Mark): number =>
  a === undefined || b === undefined ? 0 : Math.hypot(a.x - b.x, a.y - b.y);
const fromFeet = (p: Point): number => Math.hypot(p.x - FEET.x, p.y - FEET.y);
/** A point's angle right of screen-down, rad. */
const rightOfDown = (p: Point): number => Math.PI / 2 - Math.atan2(p.y - FEET.y, p.x - FEET.x);

const beatAgo = (kind: GuardBeat["kind"], age: number): GuardBeat => ({ kind, at: CLOCK - age });

describe("the five worn wards' hooks (E1)", () => {
  it.each(FIVE)("%s: a worn look alone, on the status its skill puts on her", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["onBody"]);
    expect(CRIT_WARDS).toContain(statusOf(id));
    expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
  });

  it("registers these five, E2's three and E3's hex, and paints nothing under her", () => {
    expect(Object.keys(STEEL_WARDS_SIGNATURES).sort()).toEqual([...FIVE, ...THREE, SEEPING].sort());
    for (const id of FIVE) {
      const under = marks((painter) => {
        bodyArt(id).paintUnder(painter, wearing(id));
      });
      expect(under).toEqual([]);
    }
  });
});

describe("the hone's place (E1)", () => {
  it("is the ward's index among those worn, in CRIT_WARDS order whatever the worn order", () => {
    expect(honeIndex(["way-of-the-master"], "way-of-the-master")).toBe(0);
    const worn = ["deadly-haste", "critical-eye", "way-of-the-master", "way-of-the-assassin"];
    for (const order of [worn, [...worn].reverse()]) {
      expect(honeIndex(order, "way-of-the-assassin")).toBe(0);
      expect(honeIndex(order, "way-of-the-master")).toBe(1);
      expect(honeIndex(order, "deadly-haste")).toBe(2);
      expect(honeIndex(order, "critical-eye")).toBe(-1);
    }
  });

  it("puts the elites first, then the wards with a beat, then the silent ones", () => {
    expect(CRIT_WARDS).toEqual([
      "way-of-the-assassin",
      "locusts-fury",
      "dark-apostasy",
      "critical-defenses",
      "assassins-remedy",
      "sharpen-daggers",
      "way-of-the-master",
      "deadly-haste",
    ]);
  });

  it("draws three wards and not the fourth", () => {
    const worn = [HASTE, MASTER, DEFENSES, ASSASSIN].map(statusOf);
    for (const id of [ASSASSIN, DEFENSES, MASTER]) {
      expect(over(id, { worn })).not.toEqual([]);
    }
    expect(over(HASTE, { worn })).toEqual([]);
    expect(ended(HASTE, 0, { worn })).toEqual([]);
  });

  it("lies 0.45 rad right of screen-down off the rim, each further one 0.5 rad on", () => {
    expect(Math.PI / 2 - HONE_AT).toBeCloseTo(0.45);
    expect(HONE_STEP).toBe(0.5);
    expect(HONE_OUT).toBe(4.6);
    const ahead = ["way-of-the-assassin", "critical-defenses"];
    for (const index of [0, 1, 2]) {
      const worn = [...ahead.slice(0, index), "way-of-the-master"];
      const middle = middleOf(coloured(over(MASTER, { worn }), STEEL_EDGE)[0]);
      expect(rightOfDown(middle)).toBeCloseTo(0.45 + index * 0.5);
      expect(fromFeet(middle)).toBeCloseTo(R + HONE_OUT);
    }
  });

  it.each(FIVE)("%s: the same on every facing, standing or walking", (id) => {
    const still = over(id);
    for (const facing of FACINGS) {
      expect(over(id, { facing })).toEqual(still);
      expect(over(id, { facing, moving: facing })).toEqual(still);
    }
  });
});

describe("the kinds (E1)", () => {
  it.each([
    [ASSASSIN, 1, 1, 1],
    [MASTER, 1, 0, 0],
    [LOCUST, 2, 0, 1],
    [DEFENSES, 1, 0, 0],
    [HASTE, 0, 1, 0],
  ] as const)("%s: %i edges, %i motion strokes, %i hairlines", (id, edges, motion, hairlines) => {
    const painted = over(id);
    expect(coloured(painted, STEEL_EDGE)).toHaveLength(edges);
    expect(coloured(painted, MOTION)).toHaveLength(motion);
    expect(coloured(painted, ELITE_GOLD)).toHaveLength(hairlines);
    expect(getSkill(id)?.elite ?? false).toBe(hairlines === 1);
    expect(painted[0]?.colour).toBe(SHADOW);
  });

  it.each(LAID)("%s: every stroke lies along the rim", (id) => {
    for (const { points } of over(id)) {
      const [a, b] = points;
      expect(fromFeet(a ?? FEET)).toBeCloseTo(fromFeet(b ?? FEET));
    }
  });

  it("Locust's Fury's twin edges lie side by side", () => {
    const [near, far] = coloured(over(LOCUST), STEEL_EDGE).map((mark) => fromFeet(middleOf(mark)));
    expect(near).toBeCloseTo(R + HONE_OUT);
    expect(far).toBeCloseTo(R + HONE_OUT + TWIN_OUT);
  });

  it("Critical Defenses' edge is turned straight out across the rim", () => {
    const ends = coloured(over(DEFENSES), STEEL_EDGE)[0]?.points ?? [];
    expect(ends).toHaveLength(2);
    expect(ends.map(fromFeet)[0]).toBeCloseTo(R + TURNED_FROM);
    expect(ends.map(fromFeet)[1]).toBeCloseTo(R + TURNED_FROM + HONE_LONG);
    for (const end of ends) {
      expect(rightOfDown(end)).toBeCloseTo(0.45);
    }
  });

  it.each(FIVE)("%s: inside its bounds, 9 u off the rim, beats and all", (id) => {
    const box = bodyArt(id).bounds(FEET.x, FEET.y, 40, R);
    const out = R + 9;
    expect(HONE_REACH).toBe(9);
    expect(box).toEqual({
      left: FEET.x - out,
      top: FEET.y - out,
      right: FEET.x + out,
      bottom: FEET.y + out,
    });
    const beats = { guardBeat: beatAgo("blocked", 0.12), renewedAt: CLOCK - 0.15 };
    for (const worn of [[statusOf(id)], ["way-of-the-assassin", statusOf(id)]]) {
      for (const p of over(id, { ...beats, worn }).flatMap(inkOf)) {
        expect(p.x).toBeGreaterThanOrEqual(box.left);
        expect(p.x).toBeLessThanOrEqual(box.right);
        expect(p.y).toBeLessThanOrEqual(box.bottom);
      }
    }
  });
});

describe("Critical Defenses' beats (E1)", () => {
  const plain = over(DEFENSES);

  it("flares on a block for as long as the beat stands, 250 ms", () => {
    for (const age of [0, 0.1, 0.24]) {
      const lit = over(DEFENSES, { guardBeat: beatAgo("blocked", age) });
      expect(coloured(lit, SPARK)).toHaveLength(1);
      expect(lit[0]?.colour).toBe(STEEL_EDGE);
      expect(lit[0]?.alpha).toBeLessThan(0.5);
    }
    expect(over(DEFENSES, { guardBeat: beatAgo("blocked", 0.26) })).toEqual(plain);
  });

  it("does not flare on a miss, a held interrupt or a reversal", () => {
    for (const kind of ["missed", "held"] as const) {
      expect(over(DEFENSES, { guardBeat: beatAgo(kind, 0.1) })).toEqual(plain);
    }
    expect(over(DEFENSES, { turnBeat: { amount: 30, at: CLOCK - 0.1 } })).toEqual(plain);
  });

  it("runs a pulse out along the edge on a refresh, 300 ms", () => {
    expect(PULSE_SECONDS).toBe(0.3);
    const reached = [0.03, 0.15, 0.27].map((age) => {
      const lit = coloured(over(DEFENSES, { renewedAt: CLOCK - age }), SPARK);
      expect(lit).toHaveLength(2);
      for (const mark of lit) {
        expect(lengthOf(mark)).toBeLessThan(HONE_LONG);
      }
      return fromFeet(middleOf(lit[1]));
    });
    expect(reached).toEqual([...reached].sort((a, b) => a - b));
    expect(new Set(reached).size).toBe(3);
    expect(over(DEFENSES, { renewedAt: CLOCK - 0.31 })).toEqual(plain);
  });

  it("holds both as stills under reduced motion", () => {
    const still = (at: Partial<OnBodyFrame>) => over(DEFENSES, { reducedMotion: true, ...at });
    const flare = still({ guardBeat: beatAgo("blocked", 0) });
    const pulse = still({ renewedAt: CLOCK });
    for (const age of [0.1, 0.24]) {
      expect(still({ guardBeat: beatAgo("blocked", age) })).toEqual(flare);
      expect(still({ renewedAt: CLOCK - age })).toEqual(pulse);
    }
    for (const lit of [flare, pulse]) {
      const [edge, ...more] = coloured(lit, SPARK);
      expect(more).toEqual([]);
      expect(edge === undefined ? 0 : lengthOf(edge)).toBeCloseTo(HONE_LONG);
    }
  });

  it.each(LAID)("%s has neither", (id) => {
    const beats = { guardBeat: beatAgo("blocked", 0.1), renewedAt: CLOCK - 0.1 };
    expect(over(id, beats)).toEqual(over(id));
  });
});

describe("the end (E1)", () => {
  it.each(FIVE)("%s: the worn hone fading over 0.3 s, whatever ended it", (id) => {
    expect(bodyArt(id).end?.seconds).toBe(FADE_SECONDS);
    expect(FADE_SECONDS).toBe(0.3);
    const worn = over(id);
    expect(ended(id, 0)).toEqual(worn);
    const half = worn.map((mark) => ({ ...mark, alpha: mark.alpha / 2 }));
    expect(ended(id, 0.5)).toEqual(half);
    expect(ended(id, 0.5, { spentBy: "assassin.critical-strike" })).toEqual(half);
    expect(ended(id, 0.5, { endedBySwing: true })).toEqual(half);
    expect(ended(id, 0.5, { reducedMotion: true })).toEqual(half);
  });
});

describe("the three that fire (E2)", () => {
  it.each(THREE)("%s: a worn look alone, on the status its skill puts on her", (id) => {
    expect(Object.keys(signatureOf(id) ?? {})).toEqual(["onBody"]);
    expect(CRIT_WARDS).toContain(statusOf(id));
    expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
  });

  it("Dark Apostasy: a dark stroke on the charcoal, no edge, the elite's hairline", () => {
    expect(over(APOSTASY).map((mark) => mark.colour)).toEqual([SHADOW, IRON_DARK, ELITE_GOLD]);
    expect(getSkill(APOSTASY)?.elite).toBe(true);
  });

  it("Assassin's Remedy: the edge with a nick straight across its middle", () => {
    const [edge, nick, ...more] = coloured(over(REMEDY), STEEL_EDGE);
    expect(more).toEqual([]);
    expect(nick === undefined ? 0 : lengthOf(nick)).toBeCloseTo(2 * NICK_HALF);
    expect(middleOf(nick).x).toBeCloseTo(middleOf(edge).x);
    expect(middleOf(nick).y).toBeCloseTo(middleOf(edge).y);
    for (const end of nick?.points ?? []) {
      expect(rightOfDown(end)).toBeCloseTo(0.45);
    }
    expect(coloured(over(REMEDY), ELITE_GOLD)).toEqual([]);
  });

  it("Sharpen Daggers: the edge with a bead of wound red past its leading end", () => {
    const painted = over(SHARPEN);
    expect(coloured(painted, STEEL_EDGE)).toHaveLength(1);
    expect(coloured(painted, WOUND)).toHaveLength(1);
    expect(coloured(painted, STAIN)).toHaveLength(1);
    expect(coloured(painted, ELITE_GOLD)).toEqual([]);
  });

  it.each(THREE)("%s: flares 300 ms from its own message, then rests", (id) => {
    expect(FIRED_SECONDS).toBe(0.3);
    const plain = over(id);
    expect(coloured(plain, SPARK)).toEqual([]);
    for (const age of [0, 0.15, 0.29]) {
      const lit = over(id, { firedAt: CLOCK - age });
      expect(coloured(lit, SPARK).length).toBeGreaterThan(0);
      expect(lit[0]?.colour).toBe(STEEL_EDGE);
      expect(lit[0]?.alpha).toBeLessThan(0.5);
    }
    for (const firedAt of [null, CLOCK - 0.31, CLOCK + 1]) {
      expect(over(id, { firedAt })).toEqual(plain);
    }
  });

  it.each(THREE)("%s: the edge swells and settles as it flares", (id) => {
    const [start, half, late] = [0, 0.15, 0.299].map(
      (age) => coloured(over(id, { firedAt: CLOCK - age }), SPARK)[0]?.width ?? 0,
    );
    expect(half).toBeCloseTo((start ?? 0) + 0.4);
    expect(late).toBeCloseTo(start ?? 0, 1);
  });

  it.each(THREE)("%s: a still of the lit hone under reduced motion, 300 ms", (id) => {
    const still = (age: number) => over(id, { reducedMotion: true, firedAt: CLOCK - age });
    expect(coloured(still(0), SPARK).length).toBeGreaterThan(0);
    expect(still(0.15)).toEqual(still(0));
    expect(still(0.29)).toEqual(still(0));
    expect(still(0.31)).toEqual(over(id));
  });

  it("lights the hone that fired and never its neighbour's", () => {
    const worn = [APOSTASY, REMEDY, SHARPEN].map(statusOf);
    const lit = over(APOSTASY, { worn, firedAt: CLOCK - 0.1 });
    expect(coloured(lit, SPARK)).toHaveLength(1);
    expect(rightOfDown(middleOf(coloured(lit, SPARK)[0]))).toBeCloseTo(0.45);
    const nicked = over(REMEDY, { worn, firedAt: null });
    expect(coloured(nicked, SPARK)).toEqual([]);
    expect(rightOfDown(middleOf(coloured(nicked, STEEL_EDGE)[0]))).toBeCloseTo(0.95);
  });

  it.each(FIVE)("%s: has no flare of its own message", (id) => {
    expect(over(id, { firedAt: CLOCK - 0.1 })).toEqual(over(id));
  });

  it.each(THREE)("%s: has no other beat, and stays inside its bounds", (id) => {
    const beats = { guardBeat: beatAgo("blocked", 0.1), renewedAt: CLOCK - 0.1 };
    expect(over(id, beats)).toEqual(over(id));
    const box = bodyArt(id).bounds(FEET.x, FEET.y, 40, R);
    for (const worn of [[statusOf(id)], ["way-of-the-assassin", statusOf(id)]]) {
      for (const p of over(id, { worn, firedAt: CLOCK - 0.15 }).flatMap(inkOf)) {
        expect(p.x).toBeGreaterThanOrEqual(box.left);
        expect(p.x).toBeLessThanOrEqual(box.right);
        expect(p.y).toBeLessThanOrEqual(box.bottom);
      }
    }
  });

  it.each(THREE)("%s: ends in the plain fade, unlit though it fired that tick", (id) => {
    const worn = over(id);
    expect(ended(id, 0, { firedAt: CLOCK })).toEqual(worn);
    const half = worn.map((mark) => ({ ...mark, alpha: mark.alpha / 2 }));
    expect(ended(id, 0.5, { firedAt: CLOCK })).toEqual(half);
  });
});

describe("Seeping Wound (E3)", () => {
  const impact = signatureOf(SEEPING)?.impact;
  const HEXED = { hexed: true, worn: ["seeping-wound"] };
  const applied = {
    kind: "status-applied",
    targetId: "foe",
    statusId: "seeping-wound",
    durationSeconds: 6,
  } as const;
  const landing = (age: number, reducedMotion = false): Mark[] =>
    marks((painter) => {
      const hits = [hit({ at: FEET, damage: 0, applied: ["seeping-wound"] })];
      impact?.paintAir(painter, strike(age, { at: FEET, radius: R, hits, reducedMotion }));
    });
  const charcoal = (painted: readonly Mark[]): Mark => {
    const [mark, ...more] = coloured(painted, SHADOW);
    if (mark === undefined || more.length > 0) {
      throw new Error("not one seep");
    }
    return mark;
  };

  it("lands and is worn, on the status its skill puts on the foe", () => {
    expect(Object.keys(signatureOf(SEEPING) ?? {}).sort()).toEqual(["impact", "onBody"]);
    expect(statusOf(SEEPING)).toBe("seeping-wound");
    expect(onBodyOf("seeping-wound")?.skillId).toBe(SEEPING);
    expect(CRIT_WARDS).not.toContain("seeping-wound");
  });

  it("takes the cast that hexed the foe and leaves the pulse to the renderer", () => {
    expect(strikeSent(SEEPING, [applied])?.hits[0]?.applied).toEqual(["seeping-wound"]);
    expect(strikeSent(SEEPING, [blowOn("foe")])).toBeUndefined();
  });

  it("is drawn out along the lower right rim over 300 ms as it lands", () => {
    expect(SEEP_SECONDS).toBe(0.3);
    const whole = lengthOf(charcoal(landing(0.3)));
    expect(whole).toBeCloseTo(HONE_LONG + 0.6);
    expect(lengthOf(charcoal(landing(0)))).toBeCloseTo(whole * SEEP_FROM);
    expect(lengthOf(charcoal(landing(0.15)))).toBeCloseTo(whole / 2);
    for (const age of [0, 0.15, 0.3]) {
      expect(rightOfDown(middleOf(charcoal(landing(age))))).toBeCloseTo(0.45);
    }
    expect(coloured(landing(0.3), WOUND)).toEqual([]);
  });

  it("is laid whole at once under reduced motion, landing and worn", () => {
    expect(landing(0, true)).toEqual(landing(0.3));
    expect(over(SEEPING, { ...HEXED, startedAt: CLOCK, reducedMotion: true })).toEqual(
      over(SEEPING, HEXED),
    );
  });

  it("leaves the foe to the worn seep once it has landed, sooner under reduced motion", () => {
    expect(landing(SEEP_SECONDS + 0.01)).toEqual([]);
    expect(landing(STILL_FLASH, true)).toEqual([]);
  });

  it("draws only on the foe it hexed", () => {
    const none = marks((painter) => impact?.paintAir(painter, strike(0.1, { hits: [hit()] })));
    expect(none).toEqual([]);
  });

  it("grows with its landing as it goes on, never a whole one under it", () => {
    for (const age of [0, 0.15, 0.3]) {
      expect(over(SEEPING, { ...HEXED, startedAt: CLOCK - age })).toEqual(landing(age));
    }
    const early = { startedAt: CLOCK - 0.1, worn: ["bleeding", "seeping-wound"] };
    expect(coloured(over(SEEPING, early), WOUND)).toEqual([]);
  });

  it("lies in a grey rim that grows and fades with it, so a dark floor cannot hide it", () => {
    const rimmed = (painted: readonly Mark[], alpha: number): void => {
      const [rim, char] = painted;
      expect(rim?.colour).toBe(MOTION);
      expect(rim?.alpha).toBeCloseTo(alpha);
      expect(char?.colour).toBe(SHADOW);
      if (rim !== undefined && char !== undefined) {
        expect(rim.width - char.width).toBeCloseTo(2 * SEEP_RIM);
        expect(lengthOf(rim) - lengthOf(char)).toBeCloseTo(2 * SEEP_RIM);
        expect(middleOf(rim).x).toBeCloseTo(middleOf(char).x);
        expect(middleOf(rim).y).toBeCloseTo(middleOf(char).y);
      }
    };
    for (const age of [0, 0.15, 0.3]) {
      rimmed(landing(age), 0.9);
    }
    rimmed(over(SEEPING, HEXED), 0.9);
    rimmed(ended(SEEPING, 0.5, HEXED), 0.45);
  });

  it("stays whole under a recast's landing", () => {
    const recast = { ...HEXED, startedAt: CLOCK - 0.1, renewedAt: CLOCK - 0.1 };
    expect(over(SEEPING, recast)).toEqual(over(SEEPING, HEXED));
  });

  it("is worn as charcoal with the elite's hairline and no edge, the same on every facing", () => {
    const plain = over(SEEPING, HEXED);
    expect(plain.map((mark) => mark.colour)).toEqual([MOTION, SHADOW, IRON_DARK, ELITE_GOLD]);
    expect(getSkill(SEEPING)?.elite).toBe(true);
    const middle = middleOf(charcoal(plain));
    expect(fromFeet(middle)).toBeCloseTo(R + HONE_OUT + 0.3);
    expect(rightOfDown(middle)).toBeCloseTo(0.45);
    for (const facing of FACINGS) {
      expect(over(SEEPING, { ...HEXED, facing })).toEqual(plain);
    }
  });

  it("has one bead of wound red while the foe holds any condition, and none for another status", () => {
    const beads = (...more: string[]): Mark[] =>
      coloured(over(SEEPING, { hexed: true, worn: [...more, "seeping-wound"] }), WOUND);
    expect(beads()).toEqual([]);
    expect(beads("critical-eye")).toEqual([]);
    expect(beads("bleeding")).toHaveLength(1);
    expect(beads("bleeding", "poison")).toEqual(beads("bleeding"));
    const xs = beads("bleeding")[0]?.points.map((p) => p.x) ?? [];
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(2 * SEEP_BEAD);
  });

  it("keeps the first place whatever hones the foe wears", () => {
    const worn = ["dark-apostasy", "seeping-wound", "way-of-the-master"];
    expect(over(SEEPING, { hexed: true, worn })).toEqual(over(SEEPING, HEXED));
  });

  it("fades over 0.3 s with its bead, whatever ended it", () => {
    expect(bodyArt(SEEPING).end?.seconds).toBe(0.3);
    const at = { hexed: true, worn: ["bleeding", "seeping-wound"] };
    const worn = over(SEEPING, at);
    expect(ended(SEEPING, 0, at)).toEqual(worn);
    const half = worn.map((mark) => ({ ...mark, alpha: mark.alpha / 2 }));
    expect(ended(SEEPING, 0.5, at)).toEqual(half);
    expect(ended(SEEPING, 0.5, { ...at, reducedMotion: true })).toEqual(half);
  });

  it("stays inside its bounds, landing and worn", () => {
    const worn = ["bleeding", "seeping-wound"];
    const ink = [...landing(0.3), ...over(SEEPING, { worn })].flatMap(inkOf);
    const land = impact?.bounds(FEET.x, FEET.y, R);
    expect(land).toEqual(bodyArt(SEEPING).bounds(FEET.x, FEET.y, 40, R));
    for (const p of ink) {
      expect(p.x).toBeLessThanOrEqual(land?.right ?? 0);
      expect(p.y).toBeLessThanOrEqual(land?.bottom ?? 0);
    }
  });
});
