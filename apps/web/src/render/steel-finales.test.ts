import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import { signatureOf, type ImpactFrame, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { PULSE_SECONDS } from "./steel-chants.js";
import { ARC_OUT, echoAngle, ECHOES } from "./steel-echoes.js";
import { ZEAL_GLINT_AT } from "./steel-finales.js";
import { GATHERED } from "./steel-leadership.js";
import { BEAD, BREAK_SECONDS, RALLY, SWELL, SWELL_SECONDS } from "./steel-shouts.js";
import { PARAGON_GOLD } from "./steel-spears.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { ELITE_GOLD, ENERGY, IRON, overBand, SPARK, STEEL } from "./steel-vocab.js";

const RESTORATION = "paragon.finale-of-restoration";
const MENDING = "paragon.mending-refrain";
const PURIFYING = "paragon.purifying-finale";
const ENERGIZING = "paragon.energizing-finale";
const GIFTS = [RESTORATION, PURIFYING, ENERGIZING] as const;
const FOUR = [...GIFTS, MENDING] as const;
/** Command's refrain, whose held arc and call the echoes share. */
const REFRAIN = "paragon.bladeturn-refrain";
/** G's chants, whose answers the finales give. */
const TWINS: Readonly<Record<string, string>> = {
  [RESTORATION]: "paragon.aria-of-restoration",
  [PURIFYING]: "paragon.lyric-of-purification",
};

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
const WORN = 12;
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

const statusIn = (skill: string): string => skill.slice(skill.indexOf(".") + 1);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
/** The bead's gold disc, wherever it is. */
const beads = (painted: readonly Mark[]): Mark[] =>
  coloured(painted, PARAGON_GOLD).filter((mark) => mark.name === "fillCircle");
const middle = (mark: Mark | undefined): Point => {
  const xs = mark?.points.map((p) => p.x) ?? [];
  const ys = mark?.points.map((p) => p.y) ?? [];
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
};
const fromFeet = (p: Point): number => Math.hypot(p.x - FEET.x, p.y - FEET.y);

function drawn(skill: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] {
  const frame = strike(age, { casterApplied: [], hits: [], ...at });
  return marks((painter) => {
    signatureOf(skill)?.impact?.paintGround(painter, frame);
    signatureOf(skill)?.impact?.paintAir(painter, frame);
  });
}

function frameOf(skill: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const own = statusIn(skill);
  return onBody(WORN, { statusId: own, worn: [own], ...at });
}

const worn = (skill: string, frame: OnBodyFrame): Mark[] =>
  marks((painter) => {
    bodyArt(skill).paintOver(painter, frame);
  });

const ending = (skill: string, frame: OnBodyFrame, seconds: number): Mark[] =>
  marks((painter) => bodyArt(skill).end?.paint(painter, frame, seconds / FADE_SECONDS));

describe("the Motivation echoes (1H1) (#5983)", () => {
  it("are a cast and an onBody, and only the three gifts an impact", () => {
    for (const skill of FOUR) {
      const hooks = skill === MENDING ? ["cast", "onBody"] : ["cast", "impact", "onBody"];
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual(hooks);
      expect(signatureOf(skill)?.cast, skill).toBeDefined();
    }
  });

  it("join the one owner rule in sorted place: the first worn of E's and H's ids", () => {
    const ids = [...ECHOES.keys()];
    expect(ids).toEqual([...ids].sort());
    for (const skill of FOUR) {
      const own = statusIn(skill);
      expect(ECHOES.get(own), skill).toBe("bead");
      for (const other of ids.filter((id) => id !== own)) {
        const frame = frameOf(skill, { worn: [own, other].sort() });
        const owns = own < other;
        expect(worn(skill, frame).length > 0, `${skill} with ${other}`).toBe(owns);
        expect(ending(skill, frame, 0.1).length > 0, `${skill} with ${other}`).toBe(owns);
      }
    }
  });
});

describe("the beaded arc (1H1) (#5983)", () => {
  it("is closed, for Mending Refrain too, with one bead in its middle", () => {
    for (const skill of FOUR) {
      for (const facing of EIGHT) {
        const painted = worn(skill, frameOf(skill, { facing }));
        const strokes = painted.filter((mark) => mark.name !== "fillCircle");
        expect(coloured(strokes, IRON), skill).toHaveLength(1);
        expect(coloured(strokes, STEEL), skill).toHaveLength(1);
        expect(beads(painted), skill).toHaveLength(1);
        const at = middle(beads(painted)[0]);
        const a = echoAngle(facing);
        expect(at.x, skill).toBeCloseTo(FEET.x + Math.cos(a) * (R + ARC_OUT), 6);
        expect(at.y, skill).toBeCloseTo(FEET.y + Math.sin(a) * (R + ARC_OUT), 6);
      }
    }
  });

  it("swells for Mending Refrain alone, and is still under reduced motion", () => {
    const widthOf = (skill: string, clock: number, reducedMotion = false): number =>
      beads(worn(skill, frameOf(skill, { clock, reducedMotion })))[0]?.width ?? NaN;
    for (const skill of FOUR) {
      const widest = widthOf(skill, SWELL_SECONDS / 2) / widthOf(skill, 0);
      expect(widest, skill).toBeCloseTo(skill === MENDING ? SWELL : 1, 6);
      expect(widthOf(skill, SWELL_SECONDS / 2, true), skill).toBeCloseTo(widthOf(skill, 0), 6);
    }
    expect(widthOf(MENDING, 0)).toBeCloseTo(BEAD, 6);
  });

  it("clears the bar line at eight facings, the bead at its widest, inside its bounds", () => {
    for (const skill of FOUR) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const frame = frameOf(skill, { facing, tall: FIGURE, clock: SWELL_SECONDS / 2 });
        for (const p of worn(skill, frame).flatMap((mark) => mark.points)) {
          expect(overBand(p, { at: FEET, tall: FIGURE }), skill).toBe(false);
          expect(p.x > box.left && p.x < box.right && p.y > box.top && p.y < box.bottom).toBe(true);
        }
      }
    }
  });

  it("pulses on a renewal, a finale's recast as a refrain's, the whole line under reduced motion", () => {
    for (const skill of FOUR) {
      const sparks = (at: Partial<OnBodyFrame>): Mark[] =>
        coloured(worn(skill, frameOf(skill, at)), SPARK).filter(
          (mark) => mark.name !== "fillCircle",
        );
      expect(sparks({}), skill).toEqual([]);
      expect(sparks({ renewedAt: WORN - 0.1 }), skill).toHaveLength(1);
      expect(sparks({ renewedAt: WORN - 0.1, reducedMotion: true }), skill).toHaveLength(1);
      expect(sparks({ renewedAt: WORN - PULSE_SECONDS - 0.01 }), skill).toEqual([]);
    }
  });
});

describe("the echo's end (1H1) (#5983)", () => {
  it("runs the bead in to the chest on Finale of Restoration's own last fire", () => {
    const frame = frameOf(RESTORATION, { spentBy: RESTORATION });
    const outs = [0, 0.1, 0.2].map((age) =>
      fromFeet(middle(beads(ending(RESTORATION, frame, age))[0])),
    );
    expect(outs[0]).toBeCloseTo(R + ARC_OUT, 6);
    expect(outs[1] ?? NaN).toBeLessThan((outs[0] ?? NaN) - 4);
    expect(outs[2] ?? NaN).toBeLessThan((outs[1] ?? NaN) - 4);
    expect(ending(RESTORATION, frame, BREAK_SECONDS + 0.01)).toEqual([]);
  });

  it("is the fade with the bead in place on any other end, and gone at once under reduced motion", () => {
    for (const skill of FOUR) {
      for (const spentBy of [null, "monk.orison-of-healing"]) {
        const painted = ending(skill, frameOf(skill, { spentBy }), 0.1);
        expect(fromFeet(middle(beads(painted)[0])), skill).toBeCloseTo(R + ARC_OUT, 6);
      }
      for (const spentBy of [null, skill]) {
        expect(ending(skill, frameOf(skill, { spentBy, reducedMotion: true }), 0.1)).toEqual([]);
      }
    }
  });

  it("takes no bead from an arc another echo owns", () => {
    const frame = frameOf(RESTORATION, {
      spentBy: RESTORATION,
      worn: ["blazing-finale", "finale-of-restoration"],
    });
    expect(ending(RESTORATION, frame, 0.1)).toEqual([]);
  });
});

describe("the finales' call and answers (1H1) (#5983)", () => {
  const PAID: Readonly<Record<(typeof GIFTS)[number], ImpactFrame["hits"]>> = {
    [RESTORATION]: [hit({ healed: 1 })],
    [PURIFYING]: [hit({ removed: 1 })],
    [ENERGIZING]: [hit({ energyGained: true })],
  };

  it("calls the ally it is cast on, and answers nothing yet, whatever else the cast paid", () => {
    for (const skill of GIFTS) {
      const hits = PAID[skill].map((each) => ({ ...each, targeted: true }));
      const called = drawn(skill, 0.15, { hits, energy: true });
      expect(called.length, skill).toBeGreaterThan(0);
      expect(called, skill).toEqual(drawn(REFRAIN, 0.15, { hits }));
      const own = { casterApplied: [statusIn(skill)] };
      expect(drawn(skill, 0.15, own).length, skill).toBeGreaterThan(0);
    }
  });

  it("fires the chants' own breath and wipe at the bearer, and no bark, still under reduced motion", () => {
    for (const skill of [RESTORATION, PURIFYING] as const) {
      for (const reducedMotion of [false, true]) {
        const at = { hits: PAID[skill], reducedMotion };
        const painted = drawn(skill, 0.1, at);
        expect(painted.length, skill).toBeGreaterThan(0);
        expect(painted, skill).toEqual(drawn(TWINS[skill] ?? "", 0.1, at));
      }
      expect(drawn(skill, 0.1, { hits: [hit()] }), skill).toEqual([]);
    }
  });

  it("fires the glint at the ally who got the Energy, inside its bounds, or at the singer's own hand", () => {
    const painted = drawn(ENERGIZING, 0.15, { hits: PAID[ENERGIZING] });
    expect(coloured(painted, ENERGY)).toHaveLength(painted.length);
    expect(painted.length).toBeGreaterThan(0);
    const impact = signatureOf(ENERGIZING)?.impact;
    const box = impact?.hitBounds?.(hit().at);
    for (const p of painted.flatMap((mark) => mark.points)) {
      expect(box !== undefined && p.x >= box.left && p.x <= box.right).toBe(true);
      expect(box !== undefined && p.y >= box.top && p.y <= box.bottom).toBe(true);
    }
    const own = drawn(ENERGIZING, 0.15, { energy: true });
    expect(own).toEqual(drawn("paragon.aria-of-zeal", 0.15, { energy: true }));
    expect(own.length).toBeGreaterThan(0);
    expect(drawn(ENERGIZING, 0.15, { hits: [hit()] })).toEqual([]);
  });

  it("takes the cast and the fire, and declines a bare expiry", () => {
    const fires: Readonly<Record<(typeof GIFTS)[number], CombatMessage["events"][number]>> = {
      [RESTORATION]: { kind: "heal", targetId: "ally", amount: 63 },
      [PURIFYING]: { kind: "status-removed", targetId: "ally", statusId: "bleeding" },
      [ENERGIZING]: { kind: "energy-gain", targetId: "ally", amount: 2 },
    };
    for (const statusId of [
      "finale-of-restoration",
      "purifying-finale",
      "energizing-finale",
    ] as const) {
      const skill = `paragon.${statusId}` as const;
      const gift = {
        kind: "status-applied",
        targetId: "ally",
        statusId,
        durationSeconds: 30,
      } as const;
      const used = {
        kind: "skill-used",
        casterId: "me",
        skillId: skill,
        targetId: "ally",
      } as const;
      const over = { kind: "status-expired", targetId: "ally", statusId } as const;
      expect(strikeSent(skill, [used, gift])?.hits.map((each) => each.targeted)).toEqual([true]);
      expect(strikeSent(skill, [fires[skill]])?.hits, skill).toHaveLength(1);
      expect(strikeSent(skill, [fires[skill], over])?.hits, skill).toHaveLength(1);
      expect(strikeSent(skill, [over]), skill).toBeUndefined();
    }
    const own = { kind: "energy-gain", targetId: "me", amount: 2 } as const;
    expect(strikeSent(ENERGIZING, [own])).toMatchObject({ hits: [], energy: true });
    expect(signatureOf(ENERGIZING)?.impact?.energyOnly).toBe(true);
  });
});

const SYNERGY = "paragon.signet-of-synergy";
const POWER = "paragon.the-power-is-yours";
const FLESH = "paragon.its-just-a-flesh-wound";
const ZEAL = "paragon.leaders-zeal";
const SPEECH = "paragon.inspirational-speech";
/** Command's call, and Leader's Comfort, whose gathering Leader's Zeal takes. */
const HASTE = "paragon.make-haste";
const COMFORT = "paragon.leaders-comfort";
const ARIA = "paragon.aria-of-restoration";
/** test-support's caster: its hand and its feet. */
const HAND = { x: 200, y: 260 };
const HERS = { x: 200, y: 281 };

const usedOn = (skillId: string, targetId: string): CombatMessage["events"][number] => ({
  kind: "skill-used",
  casterId: "me",
  skillId,
  targetId,
});
const healOn = (targetId: string): CombatMessage["events"][number] => ({
  kind: "heal",
  targetId,
  amount: 88,
});

describe("the Motivation signet, shouts and skills (1H2) (#5984)", () => {
  it("hook the cast, the land and the body as their rows say", () => {
    const hooks: Readonly<Record<string, string[]>> = {
      [SYNERGY]: ["cast", "impact"],
      [POWER]: ["impact", "onBody"],
      [FLESH]: ["impact", "onBody"],
      [ZEAL]: ["impact"],
      [SPEECH]: ["impact"],
    };
    for (const [skill, keys] of Object.entries(hooks)) {
      expect(Object.keys(signatureOf(skill) ?? {}).sort(), skill).toEqual(keys);
    }
  });
});

describe("Signet of Synergy's breath per hit (1H2) (#5984)", () => {
  const ally = hit({ healed: 1, targeted: true });
  const her = hit({ healed: 1, at: HERS, facing: { x: 0, y: 1 } });

  it("breathes on each healed body in one beat, at its own place and facing", () => {
    for (const reducedMotion of [false, true]) {
      const one = drawn(SYNERGY, 0.1, { hits: [ally], reducedMotion });
      expect(one.length).toBeGreaterThan(0);
      expect(one).toEqual(drawn(ARIA, 0.1, { hits: [ally], reducedMotion }));
      const hersAlone = drawn(SYNERGY, 0.1, { hits: [her], reducedMotion });
      expect(drawn(SYNERGY, 0.1, { hits: [ally, her], reducedMotion })).toEqual([
        ...one,
        ...hersAlone,
      ]);
      expect(drawn(SYNERGY, 0.1, { hits: [ally, { ...her, healed: 0 }], reducedMotion })).toEqual(
        one,
      );
    }
  });

  it("takes one heal or two, and declines a use that healed nobody", () => {
    const used = usedOn(SYNERGY, "ally");
    expect(strikeSent(SYNERGY, [used, healOn("ally"), healOn("me")])?.hits).toHaveLength(2);
    expect(strikeSent(SYNERGY, [used, healOn("ally")])?.hits).toHaveLength(1);
    expect(strikeSent(SYNERGY, [used])).toBeUndefined();
  });

  it("stays inside the box of each body it breathes on", () => {
    for (const each of [ally, her]) {
      const box = signatureOf(SYNERGY)?.impact?.hitBounds?.(each.at);
      for (const age of [0, 0.15, 0.3]) {
        for (const p of drawn(SYNERGY, age, { hits: [each] }).flatMap((mark) => mark.points)) {
          expect(box !== undefined && p.x >= box.left && p.x <= box.right).toBe(true);
          expect(box !== undefined && p.y >= box.top && p.y <= box.bottom).toBe(true);
        }
      }
    }
  });
});

describe("the elite order and the calls (1H2) (#5984)", () => {
  const ally = hit({ targeted: true });
  const hairlines = (skill: string): number =>
    coloured(drawn(skill, 0.15, { hits: [ally] }), ELITE_GOLD).length;

  it("lay the hairline on the bark of the two elites, and on nothing else", () => {
    expect(hairlines(POWER)).toBe(1);
    expect(hairlines(FLESH)).toBe(1);
    expect(hairlines(SPEECH)).toBe(0);
    const at = { hits: [ally] };
    expect(drawn(POWER, 0.15, at)).toEqual(drawn("paragon.incoming", 0.15, at));
    const plain = drawn(FLESH, 0.15, at).filter((mark) => mark.colour !== ELITE_GOLD);
    expect(plain).toEqual(drawn(HASTE, 0.15, at));
  });

  it("turn Inspirational Speech's call to the ally on its use alone, with nothing in the air", () => {
    expect(drawn(SPEECH, 0.15, { hits: [ally] })).toEqual(drawn(HASTE, 0.15, { hits: [ally] }));
    const sent = strikeSent(SPEECH, [usedOn(SPEECH, "ally")]);
    expect(sent?.hits.map(({ targeted }) => targeted)).toEqual([true]);
    const air = marks((painter) =>
      signatureOf(SPEECH)?.impact?.paintAir(painter, strike(0.1, { hits: [ally] })),
    );
    expect(air).toEqual([]);
  });

  it("wipe once in the call's own message, however many conditions went, and never on a clean ally", () => {
    for (const reducedMotion of [false, true]) {
      const wiped = (removed: number): Mark[] =>
        drawn(FLESH, 0.1, { hits: [{ ...ally, removed }], reducedMotion });
      const wipe = drawn(PURIFYING, 0.1, { hits: [hit({ removed: 1 })], reducedMotion });
      expect(wipe.length).toBeGreaterThan(0);
      expect(wiped(1)).toEqual([...wiped(0), ...wipe]);
      expect(wiped(3)).toEqual(wiped(1));
      expect(wiped(0).length).toBeGreaterThan(0);
    }
  });

  it("take a clean ally's bare use, and a hurt one's removals on that one body", () => {
    const used = usedOn(FLESH, "ally");
    const off = (statusId: "bleeding" | "poison") =>
      ({ kind: "status-removed", targetId: "ally", statusId }) as const;
    expect(strikeSent(FLESH, [used])?.hits).toMatchObject([{ targeted: true, removed: 0 }]);
    expect(strikeSent(FLESH, [used, off("bleeding"), off("poison")])?.hits).toMatchObject([
      { targeted: true, removed: 2 },
    ]);
  });
});

describe("the elite shouts' plates (1H2) (#5984)", () => {
  const SHOUTS = [POWER, FLESH] as const;

  it("are the swelling cup on one spine, and the move plate, each with the hairline", () => {
    expect(RALLY.get(statusIn(POWER))).toBe("cup");
    expect(RALLY.get(statusIn(FLESH))).toBe("charge");
    const spines = (skill: string): number =>
      coloured(worn(skill, frameOf(skill)), PARAGON_GOLD).filter(
        (mark) => mark.name !== "fillCircle",
      ).length;
    expect(spines(POWER)).toBe(1);
    expect(spines("paragon.song-of-power")).toBe(2);
    for (const skill of SHOUTS) {
      expect(coloured(worn(skill, frameOf(skill)), ELITE_GOLD), skill).toHaveLength(1);
    }
    const width = (clock: number, reducedMotion = false): number =>
      beads(worn(POWER, frameOf(POWER, { clock, reducedMotion })))[0]?.width ?? NaN;
    expect(width(0)).toBeCloseTo(BEAD, 6);
    expect(width(SWELL_SECONDS / 2)).toBeCloseTo(BEAD * SWELL, 6);
    expect(width(SWELL_SECONDS / 2, true)).toBeCloseTo(BEAD, 6);
  });

  it("light the move plate's edge while the ally moves, and the cup's never", () => {
    const lit = (skill: string, at: Partial<OnBodyFrame>): number =>
      coloured(worn(skill, frameOf(skill, at)), SPARK).filter((mark) => mark.name !== "fillCircle")
        .length;
    const moving = { moving: { x: 1, y: 0 } };
    expect(lit(FLESH, { moving: undefined })).toBe(0);
    expect(lit(FLESH, moving)).toBe(1);
    expect(lit(POWER, moving)).toBe(0);
  });

  it("show one a body: the first worn id sorted, over the chants' too", () => {
    for (const skill of SHOUTS) {
      const own = statusIn(skill);
      for (const other of [...RALLY.keys()].filter((id) => id !== own)) {
        const frame = frameOf(skill, { worn: [own, other].sort() });
        expect(worn(skill, frame).length > 0, `${skill} with ${other}`).toBe(own < other);
      }
    }
  });

  it("clear the bar line at eight facings, the bead at its widest, inside their bounds", () => {
    for (const skill of SHOUTS) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, FIGURE, R);
      for (const facing of EIGHT) {
        const frame = frameOf(skill, { facing, clock: SWELL_SECONDS / 2, moving: facing });
        const points = worn(skill, frame).flatMap((mark) => mark.points);
        expect(points.length, skill).toBeGreaterThan(0);
        for (const p of points) {
          expect(overBand(p, { at: FEET, tall: R }), skill).toBe(false);
          expect(p.x >= box.left && p.x <= box.right, skill).toBe(true);
          expect(p.y >= box.top && p.y <= box.bottom, skill).toBe(true);
        }
      }
    }
  });
});

describe("Leader's Zeal (1H2) (#5984)", () => {
  it("gathers Leader's Comfort's six strokes round her, then the glint at her hand", () => {
    const comfort = drawn(COMFORT, 0.1, { hits: [hit({ healed: 1, at: HERS })] });
    const early = drawn(ZEAL, 0.1, { energy: true });
    expect(early).toEqual(comfort);
    expect(coloured(early, PARAGON_GOLD)).toHaveLength(GATHERED);
    expect(coloured(early, ENERGY)).toEqual([]);
    const late = drawn(ZEAL, ZEAL_GLINT_AT + 0.02, { energy: true });
    expect(coloured(late, ENERGY).length).toBeGreaterThan(0);
    expect(coloured(late, PARAGON_GOLD)).toHaveLength(GATHERED);
    expect(coloured(drawn(ZEAL, 0.35, { energy: true }), PARAGON_GOLD)).toEqual([]);
  });

  it("holds both still under reduced motion", () => {
    const still = (age: number): Mark[] => drawn(ZEAL, age, { energy: true, reducedMotion: true });
    expect(coloured(still(0), PARAGON_GOLD)).toHaveLength(GATHERED);
    expect(coloured(still(0), ENERGY).length).toBeGreaterThan(0);
    expect(still(0.1)).toEqual(still(0));
    // Past the glint's flash the strokes hold, and the strike's life ends them.
    expect(coloured(still(0.2), PARAGON_GOLD)).toHaveLength(GATHERED);
    expect(still(0.41)).toEqual(still(0.2));
  });

  it("takes the Energy, and declines a bare use: nobody near, or a full bar", () => {
    const used = usedOn(ZEAL, "me");
    const gain = { kind: "energy-gain", targetId: "me", amount: 7.2 } as const;
    expect(strikeSent(ZEAL, [used, gain])).toMatchObject({
      hits: [],
      energy: true,
      onCaster: true,
    });
    expect(strikeSent(ZEAL, [used])).toBeUndefined();
    expect(drawn(ZEAL, 0.1)).toEqual([]);
  });

  it("keeps the gathering and the glint inside the box round her hand", () => {
    const box = signatureOf(ZEAL)?.impact?.casterBounds?.(HAND);
    for (const reducedMotion of [false, true]) {
      for (const age of [0, 0.1, 0.2, 0.3, 0.4]) {
        const painted = drawn(ZEAL, age, { energy: true, reducedMotion });
        for (const p of painted.flatMap((mark) => mark.points)) {
          expect(box !== undefined && p.x >= box.left && p.x <= box.right).toBe(true);
          expect(box !== undefined && p.y >= box.top && p.y <= box.bottom).toBe(true);
        }
      }
    }
  });
});
