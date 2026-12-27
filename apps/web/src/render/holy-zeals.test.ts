import { AREA_ADJACENT, AREA_NEARBY, getSkill } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import {
  FLARE_HALO,
  FLARE_MOST,
  FLARE_SECONDS,
  GROW_SECONDS,
  OUT_RISE,
  OUT_SECONDS,
  PAY_MOTES,
  PIECE_APART,
  RING_FADE,
  RING_SECONDS,
  SEAT,
  SEAT_ALPHA,
  SEAT_FEATHER,
  SLOT_IN,
  slotAt,
  TELL_FROM,
  TELLS,
  WASH_ALPHA,
  WASH_IN,
  type ZealId,
} from "./holy-zeals.js";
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
import { ELITE_GOLD } from "./steel-vocab.js";

const NINE = Object.keys(TELLS) as ZealId[];
const HEART = "heart-of-holy-flame";
const RAGE = "balthazars-rage";
const ZEALOUS = "zealous-renewal";
const CORRUPTION = "mystic-corruption";
const PIOUS = "pious-renewal";
const EREMITE = "eremites-zeal";
const MEDITATION = "meditation";
const ARCANE = "arcane-zeal";
const VIGOR = "mystic-vigor";
/** The four that burst as they are cast, and how far. */
const FLASHES = [
  [HEART, AREA_NEARBY],
  [RAGE, AREA_NEARBY],
  [ZEALOUS, AREA_NEARBY],
  [CORRUPTION, AREA_ADJACENT],
] as const;

const BODY: Point = { x: 200, y: 300 };
/** Where `strike`'s caster stands. */
const FEET: Point = { x: 200, y: 281 };
const R = ACTOR_RADIUS;

const outOf = (p: Point, from = BODY): number => Math.hypot(p.x - from.x, p.y - from.y);
/** Mark `index` of `painted`, which must be there. */
function nth(painted: readonly Mark[], index: number): Mark {
  const mark = painted.at(index);
  if (mark === undefined) {
    throw new Error(`no mark ${String(index)}`);
  }
  return mark;
}
/** A circle's middle, from its four extremes, or a shape's. */
const middleOf = ({ points }: Mark): Point => ({
  x: (Math.min(...points.map((p) => p.x)) + Math.max(...points.map((p) => p.x))) / 2,
  y: (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2,
});

const worn = (id: ZealId, clock = 12, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    const frame = onBody(clock, {
      statusId: id,
      worn: [id],
      wornStartedAt: new Map([[id, 10]]),
      ...at,
    });
    bodyArt(`dervish.${id}`).paintUnder(painter, frame);
    bodyArt(`dervish.${id}`).paintOver(painter, frame);
  });
/** One body wearing each of `starts`, applied then, painted as the scene does: in id order. */
const wornAll = (
  starts: Partial<Record<ZealId, number | null>>,
  clock = 12,
  at: Partial<OnBodyFrame> = {},
): Mark[] => {
  const wornStartedAt = new Map(Object.entries(starts));
  const ids = [...wornStartedAt.keys()].sort() as ZealId[];
  return ids.flatMap((id) => worn(id, clock, { worn: ids, wornStartedAt, ...at }));
};
/** The strength of `painted`'s wash at the rim, every wash in it laid over the last. */
const rimOf = (painted: readonly Mark[]): number => {
  const rings = wash(painted);
  const reach = Math.max(...rings.map((ring) => outOf(nth([ring], 0).points[0] ?? BODY)));
  return (
    1 -
    rings
      .filter((ring) => Math.abs(outOf(ring.points[0] ?? BODY) - reach) < 1e-6)
      .reduce((clear, { alpha }) => clear * (1 - alpha), 1)
  );
};
const ended = (id: ZealId, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) =>
    bodyArt(`dervish.${id}`).end?.paint(painter, onBody(12, { statusId: id, ...at }), t),
  );
/** The wash's rings among `painted`, outermost first. */
const wash = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ name, colour }) => name === "strokeCircle" && colour === HOLY_LIGHT);
const seats = (painted: readonly Mark[]): Mark[] => painted.filter(({ colour }) => colour === SEAT);
/** The tell's gold among `painted`, its halo and its seat aside. */
const gold = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour }) => colour === HOLY_GOLD || colour === ELITE_GOLD);

function impactOf(id: ZealId): ImpactArt {
  const art = signatureOf(`dervish.${id}`)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}
const ground = (id: ZealId, frame: ImpactFrame): Mark[] =>
  marks((painter) => impactOf(id).paintGround(painter, frame));
const air = (id: ZealId, frame: ImpactFrame): Mark[] =>
  marks((painter) => impactOf(id).paintAir(painter, frame));
/** `id` cast with nobody near: her own mark is its only hit. */
const cast = (id: ZealId, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, {
    at: FEET,
    casterApplied: [id],
    hits: [hit({ at: FEET, damage: 0, marked: true })],
    ...at,
  });
/** How far aside of her feet `painted` reaches. */
const reachOf = (painted: readonly Mark[]): number =>
  Math.max(...painted.flatMap(({ points }) => points.map((p) => Math.abs(p.x - FEET.x))));

describe("the zeals worn (E1) (#6019)", () => {
  it("are nine of the Dervish's, two of them elite and those alone in elite gold", () => {
    expect(NINE).toHaveLength(9);
    for (const id of NINE) {
      const elite = getSkill(`dervish.${id}`)?.elite;
      expect(statusOf(`dervish.${id}`), id).toBe(id);
      expect(TELLS[id].tone, id).toBe(elite === true ? ELITE_GOLD : HOLY_GOLD);
      expect(new Set(gold(worn(id)).map(({ colour }) => colour)), id).toEqual(
        new Set([TELLS[id].tone]),
      );
    }
    expect(NINE.filter((id) => TELLS[id].tone === ELITE_GOLD)).toEqual([PIOUS, "arcane-zeal"]);
  });

  it("tells each by its own pieces", () => {
    expect(
      Object.fromEntries(NINE.map((id) => [id, [TELLS[id].slot, ...TELLS[id].pieces]])),
    ).toEqual({
      [RAGE]: [0, "tongue", "tongue"],
      [HEART]: [1, "tongue"],
      [ZEALOUS]: [2, "tongue", "bead"],
      [CORRUPTION]: [3, "hollow"],
      [PIOUS]: [4, "bead", "bar"],
      "mystic-vigor": [5, "bar"],
      "eremites-zeal": [6, "bead", "bead"],
      "arcane-zeal": [7, "bead"],
      meditation: [8, "hollow", "bead"],
    });
    const looks = NINE.map((id) => `${String(TELLS[id].tone)} ${TELLS[id].pieces.join(" ")}`);
    expect(new Set(looks).size).toBe(9);
  });

  it("lays the slots 2.2 u inside the rim, 22.5 degrees apart from the right over the bottom", () => {
    const body = { at: BODY, radius: R };
    for (const id of NINE) {
      const at = slotAt(body, id);
      expect(outOf(at), id).toBeCloseTo(R - SLOT_IN);
      const turn = (Math.atan2(at.y - BODY.y, at.x - BODY.x) * 180) / Math.PI;
      expect(turn, id).toBeCloseTo(TELLS[id].slot * 22.5);
    }
    const [first, second] = gold(worn("eremites-zeal")).map(middleOf);
    expect(outOf(first ?? BODY, second)).toBeCloseTo(PIECE_APART);
  });

  /** Where `id`'s gold ends along the rim, u from its slot, either way. */
  const along = (id: ZealId): { from: number; to: number } => {
    const turn = (TELLS[id].slot * Math.PI) / 8;
    const middle = slotAt({ at: BODY, radius: R }, id);
    const aside = (p: Point): number =>
      (p.y - middle.y) * Math.cos(turn) - (p.x - middle.x) * Math.sin(turn);
    const ends = gold(worn(id)).flatMap((mark) => {
      if (!mark.name.endsWith("Circle")) {
        return inkOf(mark).map(aside);
      }
      const [left, right] = mark.points;
      const across = ((right?.x ?? 0) - (left?.x ?? 0)) / 2;
      const r = across + (mark.name === "strokeCircle" ? mark.width / 2 : 0);
      return [aside(middleOf(mark)) - r, aside(middleOf(mark)) + r];
    });
    return { from: Math.min(...ends), to: Math.max(...ends) };
  };

  it("keeps each piece within 2.6 u and a clear unit between neighbouring tells", () => {
    for (const id of NINE.filter((one) => TELLS[one].pieces.length === 1)) {
      expect(along(id).to - along(id).from, id).toBeLessThanOrEqual(2.601);
    }
    const apart = 2 * (R - SLOT_IN) * Math.sin(Math.PI / 16);
    for (const [index, id] of NINE.entries()) {
      const next = NINE[index + 1];
      if (next !== undefined) {
        expect(apart - along(id).to + along(next).from, `${id} ${next}`).toBeGreaterThan(1);
      }
    }
  });

  it("lays no light past the rim, and only a seat's feather", () => {
    for (const id of NINE) {
      for (const mark of worn(id)) {
        const out =
          mark.name === "strokeCircle"
            ? Math.max(...mark.points.map((p) => outOf(p))) + mark.width / 2
            : Math.max(...inkOf(mark).map((p) => outOf(p)));
        expect(out, id).toBeLessThanOrEqual(R + (mark.colour === SEAT ? SEAT_FEATHER : 0.001));
      }
    }
  });

  it("seats every piece in the dark, under the tell's gold and never on it", () => {
    for (const id of NINE) {
      const painted = worn(id);
      const under = seats(painted);
      expect(painted.lastIndexOf(nth(under, -1)), id).toBeLessThan(
        painted.indexOf(nth(gold(painted), 0)),
      );
      const spot = (mark: Mark): string => {
        const { x, y } = middleOf(mark);
        return `${x.toFixed(3)} ${y.toFixed(3)}`;
      };
      const middles = new Set(under.map(spot));
      expect(middles.size, id).toBe(TELLS[id].pieces.length);
      const [one] = middles;
      const clear = under
        .filter((mark) => spot(mark) === one)
        .reduce((left, { alpha }) => left * (1 - alpha), 1);
      expect(1 - clear, id).toBeCloseTo(SEAT_ALPHA);
    }
  });

  it("washes the rim from 3.5 u in to 0.36 at the rim, one alike for each", () => {
    for (const id of NINE) {
      const rings = wash(worn(id));
      const alphas = rings.map(({ alpha }) => alpha);
      expect(alphas[0], id).toBeCloseTo(WASH_ALPHA);
      expect(alphas, id).toEqual([...alphas].sort((a, b) => b - a));
      expect(alphas.at(-1), id).toBeLessThan(0.05);
      const reach = rings.map((ring) => ({
        out: outOf(ring.points[0] ?? BODY) + ring.width / 2,
        in: outOf(ring.points[0] ?? BODY) - ring.width / 2,
      }));
      expect(reach[0]?.out, id).toBeCloseTo(R);
      expect(reach.at(-1)?.in, id).toBeCloseTo(R - WASH_IN);
    }
  });

  it("grows in from the rim, the tell lighting late, and is whole at once when still", () => {
    const depth = (painted: readonly Mark[]): number =>
      wash(painted).reduce((sum, { width }) => sum + width, 0);
    const half = worn(HEART, 10 + GROW_SECONDS / 2);
    expect(depth(half)).toBeCloseTo(WASH_IN / 2);
    expect(wash(half)[0]?.alpha).toBeCloseTo(1 - (1 - WASH_ALPHA) ** 0.5);
    expect(gold(half)).toEqual([]);
    const lit = gold(worn(HEART, 10 + GROW_SECONDS * (TELL_FROM + 0.2)));
    expect(lit[0]?.alpha).toBeLessThan(gold(worn(HEART))[0]?.alpha ?? 0);
    expect(worn(HEART, 10, { reducedMotion: true })).toEqual(worn(HEART));
  });

  it("turns with nothing: not her facing, her step nor a renewal", () => {
    for (const id of NINE) {
      expect(worn(id, 12, { facing: { x: -1, y: 0 }, renewedAt: 11.9 }), id).toEqual(worn(id));
    }
  });
});

describe("the zeals' one wash (#6091)", () => {
  // In paint order: Arcane Zeal's is first and lays the wash for all.
  const THREE = { "arcane-zeal": 5, [HEART]: 5, "mystic-vigor": 5 } as const;

  it("is laid once, by the first zeal painted, under every tell", () => {
    const painted = wornAll(THREE);
    expect(wash(painted)).toHaveLength(wash(worn(HEART)).length);
    const last = painted.lastIndexOf(nth(wash(painted), -1));
    expect(last).toBeLessThan(painted.findIndex(({ colour }) => colour === SEAT));
    expect(wash(worn(HEART, 12, { worn: ["arcane-zeal", HEART] }))).toEqual([]);
    expect(wash(worn(HEART, 12, { worn: ["dust-cloak", HEART, "mystic-vigor"] }))).not.toEqual([]);
  });

  it("is as bright as the washes laid over each other: 0.36, 0.59, 0.74", () => {
    expect(rimOf(wornAll({ [HEART]: 5 }))).toBeCloseTo(0.36, 2);
    expect(rimOf(wornAll({ "arcane-zeal": 5, [HEART]: 5 }))).toBeCloseTo(0.59, 2);
    expect(rimOf(wornAll(THREE))).toBeCloseTo(0.74, 2);
    const one = wash(wornAll({ [HEART]: 5 }));
    wash(wornAll(THREE)).forEach(({ alpha }, index) => {
      expect(alpha).toBeCloseTo(1 - (1 - nth(one, index).alpha) ** 3);
    });
  });

  it("grows with a second zeal's share, whichever of the two paints it", () => {
    const half = 12 - GROW_SECONDS / 2;
    const expected = 1 - (1 - WASH_ALPHA) ** 1.5;
    expect(rimOf(wornAll({ "arcane-zeal": 5, [HEART]: half }))).toBeCloseTo(expected);
    expect(rimOf(wornAll({ "arcane-zeal": half, [HEART]: 5 }))).toBeCloseTo(expected);
    expect(
      rimOf(wornAll({ "arcane-zeal": 5, [HEART]: 12 }, 12, { reducedMotion: true })),
    ).toBeCloseTo(1 - (1 - WASH_ALPHA) ** 2);
  });

  it("counts one with no start, or renewed while on, as whole", () => {
    expect(rimOf(wornAll({ "arcane-zeal": null, [HEART]: 5 }))).toBeCloseTo(0.59, 2);
    expect(gold(wornAll({ [HEART]: null }))).toEqual(gold(wornAll({ [HEART]: 5 })));
  });

  it("does not step when the one that paints it ends", () => {
    const before = rimOf(wornAll({ "arcane-zeal": 5, [HEART]: 5 }));
    const after = rimOf(wornAll({ [HEART]: 5 }));
    const during = (t: number): number =>
      rimOf([...wornAll({ [HEART]: 5 }), ...ended("arcane-zeal", t)]);
    expect(during(0)).toBeCloseTo(before);
    expect(during(0.5)).toBeCloseTo(1 - (1 - WASH_ALPHA) ** 1.5);
    expect(during(1)).toBeCloseTo(after);
  });

  it("stays for the others while the one that paints it is past its end", () => {
    const left = wornAll({ "arcane-zeal": 5, [HEART]: 5 }, 12, { endsAt: 11 });
    expect(rimOf(left)).toBeCloseTo(WASH_ALPHA);
  });
});

describe("the zeals' light going out (E1) (#6019)", () => {
  it("fades the wash as the tell rises a quarter radius and fades", () => {
    for (const id of NINE) {
      expect(bodyArt(`dervish.${id}`).end?.seconds, id).toBe(OUT_SECONDS);
      const [first, half] = [ended(id, 0), ended(id, 0.5)];
      expect(wash(first)[0]?.alpha, id).toBeCloseTo(WASH_ALPHA);
      expect(wash(half)[0]?.alpha, id).toBeCloseTo(1 - (1 - WASH_ALPHA) ** 0.5);
      expect(gold(half)[0]?.alpha, id).toBeCloseTo((gold(first)[0]?.alpha ?? 0) / 2);
      const rise = middleOf(nth(gold(first), 0)).y - middleOf(nth(gold(half), 0)).y;
      expect(rise, id).toBeCloseTo((OUT_RISE * R) / 2);
      expect(ended(id, 1), id).toEqual([]);
    }
  });

  it("dims in place when still", () => {
    for (const id of NINE) {
      const spots = (t: number) => ended(id, t, { reducedMotion: true }).map(middleOf);
      expect(spots(0.6), id).toEqual(spots(0));
    }
  });

  it("paints nothing under a release, whose own ring stands alone", () => {
    for (const id of NINE) {
      expect(ended(id, 0.2, { releasedBy: "dervish.wearying-strike" }), id).toEqual([]);
    }
  });
});

describe("the zeals' burst (E1) (#6019)", () => {
  it("lands the ray on her own feet and runs the ring to the reach, a foe there or not", () => {
    for (const [id, reach] of FLASHES) {
      expect(reachOf(ground(id, cast(id, RING_SECONDS))), id).toBeCloseTo(reach);
      expect(reachOf(ground(id, cast(id, RING_SECONDS / 2))), id).toBeCloseTo(reach / 2);
      expect(ground(id, cast(id, RING_SECONDS + RING_FADE + 0.01)), id).toEqual([]);
      const ray = air(id, cast(id, 0.15));
      expect(ray.length, id).toBeGreaterThan(0);
      expect(reachOf(ray), id).toBeLessThan(4);
    }
  });

  it("rests at its reach under reduced motion, the ray a still flash", () => {
    for (const [id, reach] of FLASHES) {
      const still = (age: number) => cast(id, age, { reducedMotion: true });
      expect(reachOf(ground(id, still(0))), id).toBeCloseTo(reach);
      expect(ground(id, still(RING_SECONDS)), id).toEqual(ground(id, still(0)));
      expect(air(id, still(0)).length, id).toBeGreaterThan(0);
      expect(air(id, still(STILL_FLASH)), id).toEqual([]);
    }
  });

  it("is never the other five's", () => {
    for (const id of [PIOUS, EREMITE, MEDITATION, ARCANE, VIGOR] as const) {
      expect(ground(id, cast(id, 0.1)), id).toEqual([]);
      expect(air(id, cast(id, 0.1)), id).toEqual([]);
    }
  });
});

describe("what the zeals give (E1) (#6019)", () => {
  type Event = CombatMessage["events"][number];
  const set = (statusId: string, targetId = "me"): Event =>
    ({ kind: "status-applied", targetId, statusId }) as Event;
  const lost = (statusId: string, targetId = "me"): Event =>
    ({ kind: "status-removed", targetId, statusId }) as Event;
  const heal: Event = { kind: "heal", targetId: "me", amount: 24 };
  const energy: Event = { kind: "energy-gain", targetId: "me", amount: 5 };
  const takes = (id: ZealId, ...events: Event[]): boolean =>
    strikeSent(`dervish.${id}`, events) !== undefined;

  it("takes its cast and its own gift, and leaves the rest to the generic marks", () => {
    for (const [id] of FLASHES) {
      expect(takes(id, set(id)), id).toBe(true);
      expect(takes(id, set("dust-cloak")), id).toBe(false);
      expect(takes(id, { ...heal, targetId: "foe" }), id).toBe(false);
    }
    expect(takes(HEART, set("burning", "foe"))).toBe(true);
    expect(takes(RAGE, set("burning", "foe"))).toBe(false);
    expect(takes(CORRUPTION, lost("disease", "ally"))).toBe(true);
    expect(takes(CORRUPTION, lost("poison", "ally"))).toBe(false);
    expect(takes(ZEALOUS, energy)).toBe(true);
    expect(takes(PIOUS, energy)).toBe(true);
    expect(takes(PIOUS, heal)).toBe(true);
    expect(takes(PIOUS, set(PIOUS))).toBe(false);
  });

  it("asks to play where nobody was struck only where it draws that", () => {
    for (const id of [HEART, RAGE, ZEALOUS, CORRUPTION, PIOUS] as const) {
      expect(impactOf(id).energyOnly === true, id).toBe(id === PIOUS || id === ZEALOUS);
      expect(impactOf(id).removalHits === true, id).toBe(id === CORRUPTION);
    }
  });

  it("runs Heart's ring out once more from her rim at its end, with no ray", () => {
    const burned = (age: number) => strike(age, { hits: [hit({ applied: ["burning"] })] });
    expect(reachOf(ground(HEART, burned(0)))).toBeCloseTo(R);
    expect(reachOf(ground(HEART, burned(RING_SECONDS)))).toBeCloseTo(AREA_NEARBY);
    expect(air(HEART, burned(0.1))).toEqual([]);
  });

  it("lifts Disease off each body it left, and nothing off another", () => {
    const cured = { damage: 0, removed: 1, removedIds: ["disease"] };
    const one = air(CORRUPTION, strike(0.1, { hits: [hit(cured)] }));
    expect(one.length).toBeGreaterThan(0);
    const three = [hit(cured), hit({ ...cured, at: { x: 340, y: 300 } }), hit({ damage: 0 })];
    expect(air(CORRUPTION, strike(0.1, { hits: three }))).toHaveLength(2 * one.length);
    expect(ground(CORRUPTION, strike(0.1, { hits: three }))).toEqual([]);
  });

  /** The motes over her tell, each a gold dot. */
  const motes = (id: ZealId, frame: ImpactFrame): Mark[] =>
    air(id, frame).filter(({ colour }) => colour === HOLY_MOTE);

  it("pays energy in three motes off the tell, whatever the amount", () => {
    for (const id of [PIOUS, ZEALOUS] as const) {
      const paid = motes(id, strike(0.05, { energy: true, hits: [] }));
      expect(paid, id).toHaveLength(PAY_MOTES);
      const slot = slotAt({ at: FEET, radius: R }, id);
      for (const mote of paid) {
        expect(outOf(middleOf(mote), slot), id).toBeLessThan(8);
      }
    }
  });

  it("blooms on her chest for the Health Pious Renewal gave, 5.3 u for 24", () => {
    const frame = strike(0.3, { hits: [hit({ at: FEET, damage: 0, healed: 1, healedFor: 24 })] });
    const lit = air(PIOUS, frame).filter(({ colour }) => colour === HOLY_LIGHT);
    expect(lit.map(({ width }) => Number(width.toFixed(1)))).toContain(5.3);
    expect(motes(PIOUS, frame)).toEqual([]);
    const still = air(PIOUS, { ...frame, age: 0.05, reducedMotion: true });
    expect(still.map(({ width }) => Number(width.toFixed(1)))).toContain(5.3);
  });
});

describe("the engines and the payoffs (E2) (#6020)", () => {
  type Event = CombatMessage["events"][number];
  const energy: Event = { kind: "energy-gain", targetId: "me", amount: 3 };
  const heal: Event = { kind: "heal", targetId: "me", amount: 13 };
  const set = (statusId: string): Event =>
    ({ kind: "status-applied", targetId: "me", statusId }) as Event;
  const takes = (id: ZealId, ...events: Event[]): boolean =>
    strikeSent(`dervish.${id}`, events) !== undefined;
  const paid = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, { at: FEET, energy: true, hits: [], ...at });
  const healed = (age: number, healedFor: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    strike(age, { hits: [hit({ at: FEET, damage: 0, healed: 1, healedFor })], ...at });
  /** What each engine answers with. */
  const answer = (id: ZealId, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
    id === VIGOR ? healed(age, 13, at) : paid(age, at);
  const ENGINES = [MEDITATION, ARCANE, VIGOR] as const;
  const motes = (painted: readonly Mark[]): Mark[] =>
    painted.filter(({ colour }) => colour === HOLY_MOTE);
  const slotOf = (id: ZealId): Point => slotAt({ at: FEET, radius: R }, id);
  /** The marks of `painted` round `id`'s slot, its motes aside: the flare. */
  const flare = (id: ZealId, painted: readonly Mark[]): Mark[] =>
    painted.filter(
      (mark) => mark.colour !== HOLY_MOTE && outOf(middleOf(mark), slotOf(id)) < PIECE_APART,
    );

  it("take what they paid, and not their plain cast", () => {
    for (const id of [EREMITE, MEDITATION, ARCANE] as const) {
      expect(takes(id, energy), id).toBe(true);
      expect(takes(id, set(id)), id).toBe(false);
      expect(takes(id, set("dust-cloak")), id).toBe(false);
      expect(impactOf(id).energyOnly, id).toBe(true);
    }
    expect(takes(EREMITE, set(EREMITE), energy)).toBe(true);
    expect(takes(VIGOR, heal)).toBe(true);
    expect(takes(VIGOR, set(VIGOR))).toBe(false);
    expect(takes(VIGOR, energy)).toBe(false);
    expect(impactOf(VIGOR).energyOnly).toBeUndefined();
  });

  /** The swollen halos of `painted`: the gold laid between the seats and the pieces. */
  const halos = (id: ZealId, painted: readonly Mark[]): Mark[] =>
    painted.filter(({ colour }) => colour !== SEAT).slice(0, TELLS[id].pieces.length);

  it("flare the tell in its own slot, white at the core, its own gold round it", () => {
    for (const id of ENGINES) {
      const lit = flare(id, air(id, answer(id, 0.05)));
      const { pieces, tone } = TELLS[id];
      const swollen = halos(id, lit);
      expect(
        swollen.map(({ colour }) => colour),
        id,
      ).toEqual(pieces.map(() => HOLY_GOLD));
      expect(
        lit.filter(({ colour }) => colour === HOLY_CORE),
        id,
      ).toHaveLength(pieces.length);
      expect(
        lit.filter((mark) => mark.colour === tone && !swollen.includes(mark)),
        id,
      ).toHaveLength(pieces.length);
      expect(
        lit.filter(({ colour }) => colour === HOLY_LIGHT),
        id,
      ).toEqual([]);
    }
  });

  it("swell the halo to 2.5 pieces, held inside the rim", () => {
    const [halo] = halos(ARCANE, flare(ARCANE, air(ARCANE, paid(0.05))));
    expect(halo?.width).toBeCloseTo(Math.min(FLARE_MOST, 0.9 * FLARE_HALO));
    const bar = nth(halos(VIGOR, flare(VIGOR, air(VIGOR, healed(0.05, 13)))), 0);
    expect(bar.colour).toBe(HOLY_GOLD);
    // Out from her feet across the bar, and along the rim beside it: a bar still, no cross.
    const slot = slotOf(VIGOR);
    const out = {
      x: (slot.x - FEET.x) / outOf(slot, FEET),
      y: (slot.y - FEET.y) / outOf(slot, FEET),
    };
    const span = (axis: Point): number => {
      const along = bar.points.map((p) => p.x * axis.x + p.y * axis.y);
      return Math.max(...along) - Math.min(...along);
    };
    expect(span(out)).toBeCloseTo(FLARE_HALO);
    expect(span({ x: -out.y, y: out.x })).toBeCloseTo(1.6 + FLARE_HALO);
    for (const id of ENGINES) {
      const lit = flare(id, air(id, answer(id, 0.05))).filter(({ colour }) => colour !== SEAT);
      for (const mark of lit) {
        for (const point of mark.points) {
          expect(outOf(point, FEET), id).toBeLessThanOrEqual(R + 1e-6);
        }
      }
    }
  });

  it("lay every seat, then every halo, under every piece, so Meditation's bead never veils its hollow", () => {
    for (const id of ENGINES) {
      const painted = flare(id, air(id, answer(id, 0.05)));
      const under = seats(painted);
      const swollen = halos(id, painted);
      const over = painted.length - under.length - swollen.length;
      expect(over, id).toBe(2 * TELLS[id].pieces.length);
      expect(painted.slice(0, under.length), id).toEqual(under);
      expect(painted.slice(under.length, -over), id).toEqual(swollen);
    }
  });

  it("seat the flare in the dark out to its halo, feathered no further than a worn seat", () => {
    for (const id of ENGINES) {
      const painted = flare(id, air(id, answer(id, 0.05)));
      const under = seats(painted);
      for (const halo of halos(id, painted)) {
        const at = middleOf(halo);
        const own = under.filter((mark) => outOf(middleOf(mark), at) < 0.001);
        const full = Math.min(...own.map(({ width }) => width));
        const reach = Math.max(...inkOf(halo).map((p) => outOf(p, at)));
        expect(full, id).toBeGreaterThanOrEqual(reach - 1e-6);
        expect(1 - own.reduce((left, { alpha }) => left * (1 - alpha), 1), id).toBeCloseTo(
          SEAT_ALPHA,
        );
      }
      for (const mark of under) {
        const out = Math.max(...inkOf(mark).map((p) => outOf(p, FEET)));
        expect(out, id).toBeLessThanOrEqual(R + SEAT_FEATHER + 1e-6);
      }
    }
  });

  it("flare for 0.4 s", () => {
    for (const id of ENGINES) {
      expect(flare(id, air(id, answer(id, FLARE_SECONDS - 0.01))), id).not.toEqual([]);
      expect(flare(id, air(id, answer(id, FLARE_SECONDS))), id).toEqual([]);
    }
  });

  it("pay energy in three motes off their own slot, Eremite's at its cast too, with no flare", () => {
    for (const id of [EREMITE, MEDITATION, ARCANE, ZEALOUS] as const) {
      const risen = motes(air(id, paid(0.05)));
      expect(risen, id).toHaveLength(PAY_MOTES);
      for (const mote of risen) {
        expect(outOf(middleOf(mote), slotOf(id)), id).toBeLessThan(8);
      }
      expect(air(id, paid(OUT_SECONDS)), id).toEqual([]);
    }
    for (const id of [EREMITE, ZEALOUS] as const) {
      expect(flare(id, air(id, paid(0.05))), id).toEqual([]);
    }
    expect(motes(air(EREMITE, cast(EREMITE, 0.05, { energy: true })))).toHaveLength(PAY_MOTES);
  });

  it("pay Zealous Renewal's +1 with nobody in its message", () => {
    expect(takes(ZEALOUS, energy)).toBe(true);
    expect(impactOf(ZEALOUS).energyOnly).toBe(true);
    expect(ground(ZEALOUS, paid(0.05))).toEqual([]);
  });

  it("bloom on her chest by the Health Mystic Vigor gave, 4.7 u for 13 and 5.4 u for 25", () => {
    const chest = (healedFor: number, at: Partial<ImpactFrame> = {}): Mark[] =>
      air(VIGOR, healed(0.3, healedFor, at)).filter((mark) => middleOf(mark).y < FEET.y);
    const widths = (painted: readonly Mark[]): number[] =>
      painted.map(({ width }) => Number(width.toFixed(1)));
    expect(widths(chest(13))).toContain(4.7);
    expect(widths(chest(25))).toContain(5.4);
    expect(motes(air(VIGOR, healed(0.3, 25)))).toEqual([]);
    // A cleave's second message blooms in the same place, as one.
    const spots = [...chest(13), ...chest(13, { seed: 9 })].map((mark) => middleOf(mark).y);
    expect(Math.max(...spots) - Math.min(...spots)).toBeCloseTo(0);
  });

  it("hold still under reduced motion: the core white, the motes at the tell, the bloom whole", () => {
    const still = { reducedMotion: true };
    for (const id of ENGINES) {
      const early = air(id, answer(id, 0.01, still));
      expect(early, id).toEqual(air(id, answer(id, STILL_FLASH - 0.01, still)));
      expect(
        flare(id, early).some(({ colour }) => colour === HOLY_CORE),
        id,
      ).toBe(true);
    }
    const bloomed = air(VIGOR, healed(0.01, 25, still));
    expect(bloomed.map(({ width }) => Number(width.toFixed(1)))).toContain(5.4);
  });
});
