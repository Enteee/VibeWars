import { AREA_ADJACENT, AREA_NEARBY, getSkill, type StatusId } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { ACTOR_RADIUS, FORM_SCALE } from "./arena-snapshot.js";
import { FORM_ASH, type FormId } from "./body-painter.js";
import { SIGN, SIGN_IN, SIGN_SEAT, signPoints } from "./holy-avatars.js";
import { SMUDGE } from "./holy-bond.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import {
  FLARE_SECONDS,
  GROW_SECONDS,
  OUT_SECONDS,
  PAY_MOTES,
  RING_FADE,
  RING_SECONDS,
  SEAT,
  TELL_FROM,
} from "./holy-zeals.js";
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

const FIVE = Object.keys(FORM_ASH) as FormId[];
const MELANDRU = "avatar-of-melandru";
const DWAYNA = "avatar-of-dwayna";
const BALTHAZAR = "avatar-of-balthazar";
const GRENTH = "avatar-of-grenth";
const LYSSA = "avatar-of-lyssa";

/** Her body and its drawn radius in a form. */
const BODY: Point = { x: 200, y: 300 };
const GROWN = ACTOR_RADIUS * FORM_SCALE;
/** Where `strike`'s caster stands. */
const FEET: Point = { x: 200, y: 281 };

const worn = (id: FormId, clock = 12, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    const frame = onBody(clock, { statusId: id, radius: GROWN, startedAt: 10, endsAt: 84, ...at });
    bodyArt(`dervish.${id}`).paintUnder(painter, frame);
    bodyArt(`dervish.${id}`).paintOver(painter, frame);
  });
/** The end beat, on a body its own size again. */
const ended = (id: FormId, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) =>
    bodyArt(`dervish.${id}`).end?.paint(painter, onBody(84, { statusId: id, ...at }), t),
  );

function impactOf(id: FormId): ImpactArt {
  const art = signatureOf(`dervish.${id}`)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}
const ground = (id: FormId, frame: ImpactFrame): Mark[] =>
  marks((painter) => impactOf(id).paintGround(painter, frame));
const air = (id: FormId, frame: ImpactFrame): Mark[] =>
  marks((painter) => impactOf(id).paintAir(painter, frame));

const inColour = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
const gold = (painted: readonly Mark[]): Mark[] => inColour(painted, HOLY_GOLD);
const xs = (painted: readonly Mark[]): number[] =>
  painted.flatMap((mark) => inkOf(mark).map((p) => p.x));
const ys = (painted: readonly Mark[]): number[] =>
  painted.flatMap((mark) => inkOf(mark).map((p) => p.y));
/** How far aside of her feet `painted` reaches. */
const reachOf = (painted: readonly Mark[]): number =>
  Math.max(...painted.flatMap(({ points }) => points.map((p) => Math.abs(p.x - FEET.x))));
/** The flare's white among `painted`, at the signs: a bloom's and a ray's are on her. */
const flare = (painted: readonly Mark[]): Mark[] =>
  inColour(painted, HOLY_CORE).filter((mark) =>
    xs([mark]).every((x) => Math.abs(x - FEET.x) > GROWN),
  );

/** `hit` on her own body, and nothing else done to it. */
const own = (at: Parameters<typeof hit>[0] = {}) => hit({ at: FEET, damage: 0, ...at });
/** What each god answers with. */
const ANSWERS: Readonly<Record<FormId, Partial<ImpactFrame>>> = {
  [MELANDRU]: { hits: [own({ removed: 1, removedIds: ["bleeding"] })] },
  [DWAYNA]: { hits: [own({ healed: 1, healedFor: 41 })] },
  [BALTHAZAR]: { hits: [hit({ damage: 0, applied: ["burning"] })] },
  [GRENTH]: { hits: [hit({ damage: 0, applied: ["disease"] })] },
  [LYSSA]: { hits: [hit({ damage: 0, energyLost: 1 })], energy: true },
};
const answer = (id: FormId, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, { ...ANSWERS[id], ...at });

describe("the five gods worn (F1) (#6032)", () => {
  it("are the Dervish's five elite forms", () => {
    expect(FIVE).toHaveLength(5);
    for (const id of FIVE) {
      expect(getSkill(`dervish.${id}`)?.elite, id).toBe(true);
      expect(statusOf(`dervish.${id}`), id).toBe(id);
    }
  });

  it("wear one glyph each, no two alike", () => {
    const shapes = FIVE.map((id) => JSON.stringify(gold(worn(id)).map(({ points }) => points)));
    expect(new Set(shapes).size).toBe(5);
  });

  it("wear it right and left on the centre line, 6 u, from 3 to 9 u past the grown rim", () => {
    expect(signPoints(BODY, GROWN).map(({ at }) => at)).toEqual([
      { x: BODY.x + GROWN + 6, y: BODY.y },
      { x: BODY.x - GROWN - 6, y: BODY.y },
    ]);
    for (const id of FIVE) {
      const painted = gold(worn(id));
      const out = xs(painted).map((x) => Math.abs(x - BODY.x) - GROWN);
      expect(Math.min(...out), id).toBeGreaterThanOrEqual(SIGN_IN);
      expect(Math.max(...out), id).toBeLessThanOrEqual(SIGN_IN + SIGN);
      expect(xs(painted).some((x) => x > BODY.x) && xs(painted).some((x) => x < BODY.x), id).toBe(
        true,
      );
      const high = Math.max(...ys(painted)) - Math.min(...ys(painted));
      expect(high, id).toBeGreaterThan(0.8 * SIGN);
      expect(high, id).toBeLessThanOrEqual(SIGN + 0.5);
    }
  });

  it("seat each sign in the dark at 0.55, under its gold", () => {
    for (const id of FIVE) {
      const painted = worn(id);
      const right = painted.slice(0, painted.length / 2);
      const under = right.slice(
        0,
        right.findIndex(({ colour }) => colour !== SEAT),
      );
      const clear = under.reduce((left, { alpha }) => left * (1 - alpha), 1);
      expect(1 - clear, id).toBeCloseTo(SIGN_SEAT);
      expect(gold(right).length, id).toBeGreaterThan(0);
    }
  });

  it("turn with nothing: not her facing", () => {
    for (const id of FIVE) {
      expect(worn(id, 12, { facing: { x: -1, y: 0 } }), id).toEqual(worn(id));
    }
  });

  it("light from 0.6 of a 0.3 s arrival, and are whole at once when still", () => {
    for (const id of FIVE) {
      expect(worn(id, 10 + GROW_SECONDS * (TELL_FROM - 0.01)), id).toEqual([]);
      const half = gold(worn(id, 10 + GROW_SECONDS * 0.8))[0]?.alpha ?? 0;
      expect(half, id).toBeCloseTo((gold(worn(id))[0]?.alpha ?? 0) / 2);
      expect(worn(id, 10, { reducedMotion: true }), id).toEqual(worn(id));
      expect(worn(id, 12, { startedAt: null }), id).toEqual(worn(id));
      expect(worn(id, 84), id).toEqual([]);
    }
  });
});

describe("the change and the return (F1) (#6032)", () => {
  /** `id` cast: her own mark is its only hit. */
  const cast = (id: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, { casterApplied: [id], hits: [own({ marked: true })], ...at });

  it("lands a 3.5 u ray on her own feet, with no ring and no flare", () => {
    for (const id of FIVE) {
      const painted = air(id, cast(id, 0.1));
      expect(painted.length, id).toBeGreaterThan(0);
      // 3.5 u of shaft, its warm edge and its widening to the top.
      expect(reachOf(painted), id).toBeLessThan(3.5);
      expect(Math.max(...ys(painted)), id).toBeCloseTo(FEET.y, -1);
      for (const age of [0, 0.1, 0.3]) {
        expect(ground(id, cast(id, age)), id).toEqual([]);
      }
    }
  });

  it("is its own form's only", () => {
    for (const id of FIVE) {
      expect(air(id, cast("dust-cloak", 0.1)), id).toEqual([]);
    }
  });

  it("goes out upward over 0.6 s, a quarter radius, from where the signs were worn", () => {
    for (const id of FIVE) {
      expect(bodyArt(`dervish.${id}`).end?.seconds, id).toBe(OUT_SECONDS);
      expect(ended(id, 0), id).toEqual(worn(id));
      const half = ended(id, 0.5);
      const drop = Math.max(...ys(gold(worn(id)))) - Math.max(...ys(gold(half)));
      expect(drop, id).toBeCloseTo(ACTOR_RADIUS / 8);
      expect(gold(half)[0]?.alpha, id).toBeCloseTo((gold(worn(id))[0]?.alpha ?? 0) / 2);
      expect(ended(id, 1), id).toEqual([]);
      expect(ended(id, 0.5, { releasedBy: "dervish.lyssas-assault" }), id).toEqual(half);
      const still = ended(id, 0.5, { reducedMotion: true });
      expect(ys(still), id).toEqual(ys(worn(id)));
      expect(gold(still)[0]?.alpha, id).toBe(gold(half)[0]?.alpha);
    }
  });
});

describe("the gods' answers (F1) (#6032)", () => {
  type Event = CombatMessage["events"][number];
  const takes = (id: FormId, events: readonly Event[]): boolean => {
    const sent = strikeSent(`dervish.${id}`, events);
    return sent !== undefined && impactOf(id).takes?.(sent) === true;
  };
  const gave = (targetId: string, statusId: StatusId): Event => ({
    kind: "status-applied",
    targetId,
    statusId,
    durationSeconds: 3,
  });
  const took = (targetId: string, statusId: StatusId): Event => ({
    kind: "status-removed",
    targetId,
    statusId,
  });
  const healed: Event = { kind: "heal", targetId: "me", amount: 41 };
  const drained: Event = { kind: "energy-loss", targetId: "foe", amount: 5 };
  const paid: Event = { kind: "energy-gain", targetId: "me", amount: 5 };
  const struck: Event = {
    kind: "damage",
    targetId: "foe",
    amount: 5,
    critical: false,
  } as Event;

  it("are taken with the change, and nothing else is: not a swing, an empty message nor another god's", () => {
    const given: Record<FormId, Event[]> = {
      [MELANDRU]: [took("me", "bleeding")],
      [DWAYNA]: [healed],
      [BALTHAZAR]: [gave("foe", "burning")],
      [GRENTH]: [gave("foe", "disease")],
      [LYSSA]: [drained, paid],
    };
    for (const id of FIVE) {
      expect(takes(id, [gave("me", id)]), id).toBe(true);
      expect(takes(id, []), id).toBe(false);
      expect(takes(id, [struck]), id).toBe(false);
      for (const other of FIVE) {
        expect(takes(id, given[other]), `${id} of ${other}`).toBe(id === other);
      }
    }
    expect(takes(DWAYNA, [took("me", "backfire")])).toBe(true);
    expect(takes(LYSSA, [paid])).toBe(true);
    expect(takes(LYSSA, [drained])).toBe(true);
    // Another body's cure or heal is none of hers, nor her Health stolen back.
    expect(takes(MELANDRU, [took("foe", "bleeding")])).toBe(false);
    expect(takes(DWAYNA, [{ ...healed, targetId: "ally" }])).toBe(false);
    expect(takes(GRENTH, [struck, healed])).toBe(false);
  });

  it("hear a cure, a strip and a drain, which strike nobody", () => {
    expect(FIVE.filter((id) => impactOf(id).removalHits === true)).toEqual([MELANDRU, DWAYNA]);
    expect(FIVE.filter((id) => impactOf(id).energyLossHits === true)).toEqual([LYSSA]);
  });

  it("flare both signs white for 0.4 s, and never without an answer", () => {
    for (const id of FIVE) {
      const lit = flare(air(id, answer(id, 0.1)));
      expect(xs(lit).some((x) => x > FEET.x) && xs(lit).some((x) => x < FEET.x), id).toBe(true);
      expect(flare(air(id, answer(id, FLARE_SECONDS - 0.02))).length, id).toBe(lit.length);
      expect(flare(air(id, answer(id, FLARE_SECONDS))), id).toEqual([]);
      expect(air(id, strike(0.1, { hits: [hit(), own({ marked: true })] })), id).toEqual([]);
      const still = { reducedMotion: true };
      expect(flare(air(id, answer(id, 0.14, still))), id).toEqual(
        flare(air(id, answer(id, 0, still))),
      );
    }
  });

  it("lift a smudge off her for each condition Melandru took", () => {
    const smudges = (removedIds: string[]): number =>
      inColour(
        air(MELANDRU, strike(0.05, { hits: [own({ removed: removedIds.length, removedIds })] })),
        SMUDGE,
      ).length;
    const one = smudges(["bleeding"]);
    expect(one).toBeGreaterThan(0);
    expect(smudges(["bleeding", "poison"])).toBe(2 * one);
    expect(smudges([])).toBe(0);
    expect(smudges(["dust-cloak"])).toBe(0);
  });

  it("bloom on her chest for Dwayna's heal, 6.3 u for 41, and lift the hex's pane for her strip", () => {
    const heart = (frame: ImpactFrame): number =>
      Math.max(
        0,
        ...inColour(air(DWAYNA, frame), HOLY_LIGHT)
          .filter(({ alpha, name }) => name === "fillCircle" && alpha > 0.5)
          .flatMap((mark) => mark.points.map((p) => Math.abs(p.x - FEET.x)))
          .filter((x) => x < GROWN),
      );
    expect(heart(answer(DWAYNA, 0, { reducedMotion: true }))).toBeCloseTo(6.28, 1);
    const strip = strike(0.1, {
      hits: [own({ removed: 1, removedHexes: 1, removedIds: ["backfire"] })],
    });
    expect(heart(strip)).toBe(0);
    const extra = air(DWAYNA, strip).length - flare(air(DWAYNA, strip)).length;
    const plain = air(BALTHAZAR, answer(BALTHAZAR, 0.1));
    expect(extra).toBeGreaterThan(plain.length - flare(plain).length);
  });

  it.each([
    [BALTHAZAR, AREA_NEARBY],
    [GRENTH, AREA_ADJACENT],
    [LYSSA, AREA_NEARBY],
  ] as const)("%s: runs a ring from the aura's edge to %s u in 0.3 s, with no ray", (id, reach) => {
    expect(reachOf(ground(id, answer(id, 0)))).toBeCloseTo(GROWN + 7);
    expect(reachOf(ground(id, answer(id, RING_SECONDS / 2)))).toBeCloseTo((GROWN + 7 + reach) / 2);
    expect(reachOf(ground(id, answer(id, RING_SECONDS)))).toBeCloseTo(reach);
    expect(ground(id, answer(id, RING_SECONDS + RING_FADE))).toEqual([]);
    const still = (age: number): Mark[] => ground(id, answer(id, age, { reducedMotion: true }));
    expect(reachOf(still(0))).toBeCloseTo(reach);
    expect(still(RING_SECONDS)).toEqual(still(0));
    expect(ground(id, strike(0.1, { hits: [hit()] }))).toEqual([]);
    // Nothing falls from the sky.
    expect(Math.min(...ys(air(id, answer(id, 0.1))))).toBeGreaterThan(FEET.y - 20);
  });

  it("run no ring for Melandru, Dwayna or a drain of nobody", () => {
    expect(ground(MELANDRU, answer(MELANDRU, 0.1))).toEqual([]);
    expect(ground(DWAYNA, answer(DWAYNA, 0.1))).toEqual([]);
    expect(ground(LYSSA, strike(0.1, { hits: [], energy: true }))).toEqual([]);
  });

  it("pay Lyssa's energy in three motes off each sign, however many foes gave it", () => {
    const motes = (at: Partial<ImpactFrame>): Mark[] =>
      inColour(air(LYSSA, answer(LYSSA, 0.05, at)), HOLY_MOTE);
    const three = [hit({ energyLost: 1 }), hit({ energyLost: 2 }), hit({ energyLost: 1 })];
    expect(motes({})).toHaveLength(2 * PAY_MOTES);
    expect(motes({ hits: three })).toHaveLength(2 * PAY_MOTES);
    expect(motes({ energy: false })).toEqual([]);
    const right = motes({}).filter((mark) => Math.min(...xs([mark])) > FEET.x);
    expect(right).toHaveLength(PAY_MOTES);
    const still = (age: number): Mark[] => air(LYSSA, answer(LYSSA, age, { reducedMotion: true }));
    expect(still(0.14)).toEqual(still(0));
  });
});
