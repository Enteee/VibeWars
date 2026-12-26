import { describe, expect, it } from "vitest";
import { signatureOf, type ImpactFrame, type OnBodyFrame, type Point } from "./skill-signatures.js";
import {
  blowOn,
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { GUARD_BEAT_SECONDS } from "./guard-beats.js";
import { BURST_SECONDS, SMEAR_SECONDS } from "./shadow-arts.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS, SPEND_SECONDS } from "./steel-stances.js";
import { STEP_SECONDS } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { ELITE_GOLD, SPARK, STEEL_EDGE, WOUND } from "./steel-vocab.js";
import {
  FORM_COST,
  FORM_END_SECONDS,
  REFUGE_SEWN,
  SHADE_SECONDS,
  SHADOW_WAYS,
  shadeIndex,
  shadePlace,
  SMOKE_BLINDS,
} from "./steel-ways.js";

const HASTE = "assassin.shadow-of-haste";
const SMOKE = "assassin.smoke-powder-defense";
const ESCAPE = "assassin.dark-escape";
const FIVE = ["assassin.dash", ESCAPE, HASTE, "assassin.unseen-fury", SMOKE];
/** The two that an act of hers can spend, and the other three. */
const SPENDABLE = [ESCAPE, SMOKE];
const FADING = FIVE.filter((id) => !SPENDABLE.includes(id));

/** test-support's body: feet at 200, 300, radius 14, facing east. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** Walking north. */
const WALKING: Partial<OnBodyFrame> = { moving: { x: 0, y: -1 } };
const STILL = { reducedMotion: true };
/** Dark Escape's end, by her swing, and Smoke Powder Defense's, by its own trigger. */
const spentAs = (id: string): Partial<OnBodyFrame> =>
  id === SMOKE ? { spentBy: SMOKE } : { endedBySwing: true };

const under = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(id).paintUnder(painter, onBody(12, at));
  });
const over = (id: string, clock: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(id).paintOver(painter, onBody(clock, at));
  });
/** The end beat of `id`, `age` s in. */
const ending = (id: string, age: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    bodyArt(id).end?.paint(painter, onBody(12, at), age / FADE_SECONDS);
  });

/** Her shadow's lines: the charcoal strokes on the floor. */
const lines = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ name, colour }) => name === "strokePoints" && colour === SHADOW);
/** The steel on the plates' cuts: straight, at the flanks, on nothing worn. */
const cuts = (painted: readonly Mark[]): Mark[] =>
  painted.filter(
    ({ name, colour, width, points }) =>
      name === "strokePoints" && colour === STEEL_EDGE && width === 1.1 && points.length === 2,
  );
/** The burst's grains, and the smear's bands. */
const filled = (painted: readonly Mark[], corners: number): Mark[] =>
  painted.filter(({ name, points }) => name === "fillPoints" && points.length === corners);
const farthest = (painted: readonly Mark[]): number =>
  Math.max(...painted.flatMap(({ points }) => points).map((p) => off(p, FEET)));
const off = (p: Point, from: Point): number => Math.hypot(p.x - from.x, p.y - from.y);

describe("the five stances of her shadow (J1)", () => {
  it("are each onBody for its own status with an end, two with an impact", () => {
    for (const id of FIVE) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.impact !== undefined, id).toBe(id === HASTE || id === SMOKE);
      expect(statusOf(id)).toBe(id.slice("assassin.".length));
    }
  });

  it("send one pale ring off the band as they are taken, none under reduced motion", () => {
    const rings = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
      over(id, 10.05, at).filter(({ name }) => name === "strokeCircle");
    for (const id of FIVE) {
      expect(rings(id), id).toHaveLength(1);
      expect(rings(id, STILL), id).toEqual([]);
      // The mark itself is whole at once.
      expect(over(id, 10.05, STILL), id).toEqual(over(id, 12, STILL));
    }
  });

  it.each([
    ["assassin.dash", 4, 27],
    [ESCAPE, 2, 18],
    [HASTE, 2, 14],
    ["assassin.unseen-fury", 0, 0],
    [SMOKE, 0, 0],
  ])("%s trails %i lines, %i u long, behind the way she runs, and none standing", (id, n, long) => {
    const trailed = lines(under(id, WALKING)).filter(({ width }) => width === 2);
    expect(trailed).toHaveLength(n);
    for (const { points } of trailed) {
      const [from, to] = points;
      // South of her, running north, whichever way she faces.
      expect(from?.x).toBeCloseTo(to?.x ?? 0);
      expect(from?.y).toBeGreaterThan(FEET.y);
      // Each is 3 u shorter for every place aside.
      const aside = Math.abs((from?.x ?? 0) - FEET.x) / 6.4;
      expect((to?.y ?? 0) - (from?.y ?? 0)).toBeCloseTo(long - 3 * aside);
    }
    expect(lines(under(id, { ...WALKING, ...STILL }))).toEqual(lines(under(id, WALKING)));
    expect(lines(under(id)).filter(({ width }) => width === 2)).toEqual([]);
  });

  it("hang the tie behind Shadow of Haste alone, nearer while she stands", () => {
    const halves = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
      under(id, at).filter(({ name, colour }) => name === "fillPoints" && colour === SHADOW);
    for (const id of FIVE) {
      expect(halves(id), id).toHaveLength(id === HASTE ? 2 : 0);
    }
    expect(farthest(halves(HASTE))).toBeLessThan(farthest(halves(HASTE, WALKING)));
  });

  it("set each mark's shadow behind it, painted first", () => {
    for (const id of ["assassin.dash", ESCAPE, HASTE, "assassin.unseen-fury"]) {
      const painted = over(id, 12, WALKING);
      const steel = painted.findLastIndex(({ colour }) => colour !== SHADOW && colour !== MOTION);
      const shadow = painted.findIndex(({ colour }) => colour === SHADOW);
      expect(shadow, id).toBeGreaterThanOrEqual(0);
      expect(shadow, id).toBeLessThan(steel);
    }
  });

  it("lay the powder's eight grains on Smoke Powder Defense's plates, none on Dark Escape's", () => {
    const grains = (id: string): Mark[] =>
      over(id, 12).filter(({ name, colour }) => name === "fillCircle" && colour === MOTION);
    expect(grains(SMOKE)).toHaveLength(8);
    expect(grains(ESCAPE)).toEqual([]);
  });

  it("stay in the box they are culled by, their ends too", () => {
    for (const id of FIVE) {
      for (const at of [{}, WALKING]) {
        const { left, top, right, bottom } = bodyArt(id).bounds(FEET.x, FEET.y, 14, R);
        const painted = [
          ...under(id, at),
          ...over(id, 12, at),
          ...[0, 0.1, 0.2, 0.29].flatMap((age) => [
            ...ending(id, age, at),
            ...ending(id, age, { ...at, ...spentAs(id) }),
          ]),
        ];
        for (const { x, y } of painted.flatMap(({ points }) => points)) {
          expect(x, id).toBeGreaterThanOrEqual(left);
          expect(x, id).toBeLessThanOrEqual(right);
          expect(y, id).toBeGreaterThanOrEqual(top);
          expect(y, id).toBeLessThanOrEqual(bottom);
        }
      }
    }
  });
});

describe("the end of a mark of her shadow (J1)", () => {
  it.each(SPENDABLE)("%s is cut in two when her own act spends it, else it fades", (id) => {
    expect(cuts(ending(id, 0.05, spentAs(id)))).toHaveLength(2);
    expect(cuts(ending(id, 0.05))).toEqual([]);
    expect(ending(id, 0.29)).not.toEqual([]);
    expect(ending(id, FADE_SECONDS)).toEqual([]);
  });

  it("slips the halves apart, gone by 250 ms", () => {
    const spent = spentAs(ESCAPE);
    expect(farthest(ending(ESCAPE, 0.2, spent))).toBeGreaterThan(
      farthest(ending(ESCAPE, 0, spent)),
    );
    expect(ending(ESCAPE, 0.24, spent)).not.toEqual([]);
    expect(ending(ESCAPE, SPEND_SECONDS, spent)).toEqual([]);
    expect(cuts(ending(SMOKE, SPEND_SECONDS, spentAs(SMOKE)))).toEqual([]);
  });

  it.each(FADING)("%s fades whatever spent it", (id) => {
    const faded = ending(id, 0.1);
    expect(faded).not.toEqual([]);
    expect(ending(id, 0.1, { spentBy: "assassin.dash", endedBySwing: true })).toEqual(faded);
    expect(ending(id, FADE_SECONDS)).toEqual([]);
  });

  it("bursts the powder round her feet as Smoke Powder Defense parts, and at no other end", () => {
    const grains = (id: string, age: number, at: Partial<OnBodyFrame>): Mark[] =>
      filled(ending(id, age, at), 4);
    // Past the parting only the burst is left.
    const burst = grains(SMOKE, 0.26, spentAs(SMOKE));
    expect(burst).toHaveLength(30);
    expect(ending(SMOKE, BURST_SECONDS, spentAs(SMOKE))).toEqual([]);
    expect(ending(ESCAPE, 0.26, spentAs(ESCAPE))).toEqual([]);
    expect(farthest(ending(SMOKE, 0.1, {}))).toBeLessThan(R + 10);
  });

  it("is one still of 150 ms parted under reduced motion, and no fade", () => {
    for (const id of SPENDABLE) {
      const still = { ...spentAs(id), ...STILL };
      expect(cuts(ending(id, 0.1, still)), id).toHaveLength(2);
      expect(ending(id, 0.1, still), id).toEqual(ending(id, 0, still));
      expect(ending(id, 0.16, still), id).toEqual([]);
    }
    for (const id of FIVE) {
      expect(ending(id, 0.1, STILL), id).toEqual([]);
    }
  });
});

describe("Shadow of Haste's step back (J1)", () => {
  const art = signatureOf(HASTE)?.impact;
  const FROM = { x: 80, y: 281 };
  const TO = { x: 200, y: 281 };
  const stepped = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    marks((painter) => {
      const frame = strike(age, { hits: [], step: { from: FROM, to: TO }, ...at });
      art?.paintGround(painter, frame);
      art?.paintAir(painter, frame);
    });

  it("takes the message that stepped her back, and no other of the skill's", () => {
    const back = strikeSent(HASTE, [{ kind: "shadow-stepped-back", targetId: "me" }]);
    expect(back !== undefined && art?.takes?.(back)).toBe(true);
    expect(art?.steppedOnly).toBe(true);
    expect(art?.emptyTarget).toBeUndefined();
    const other = strikeSent(HASTE, [blowOn("them")]);
    expect(other !== undefined && art?.takes?.(other)).toBe(false);
  });

  it("draws the cut where she left and the shells where she stands, and nothing else", () => {
    const painted = stepped(0.05);
    expect(painted).not.toEqual([]);
    for (const p of painted.flatMap(({ points }) => points)) {
      expect(Math.min(off(p, FROM), off(p, TO))).toBeLessThan(R + 10);
    }
    expect(stepped(0.05, { step: undefined })).toEqual([]);
    expect(stepped(STEP_SECONDS)).toEqual([]);
  });
});

describe("Smoke Powder Defense's strike (J1)", () => {
  const BLINDED = [
    hit({ at: { x: 300, y: 300 }, applied: ["blind"] }),
    hit({ at: { x: 340, y: 300 }, applied: ["blind"] }),
  ];
  const HERS = hit({ at: FEET, applied: ["smoke-powder-defense"] });
  const thrown = (age: number, at: Partial<ImpactFrame>): Mark[] =>
    marks((painter) => {
      SMOKE_BLINDS.paintGround(painter, strike(age, at));
      SMOKE_BLINDS.paintAir(painter, strike(age, at));
    });

  it("smears the eyes of each body it blinded, gone by 500 ms", () => {
    expect(signatureOf(SMOKE)?.impact).toBe(SMOKE_BLINDS);
    expect("takes" in SMOKE_BLINDS).toBe(false);
    expect(filled(thrown(0.1, { hits: [HERS, ...BLINDED] }), 11)).toHaveLength(2);
    expect(thrown(0.45, { hits: BLINDED })).not.toEqual([]);
    expect(thrown(SMEAR_SECONDS, { hits: BLINDED })).toEqual([]);
    expect(thrown(0.16, { hits: BLINDED, ...STILL })).toEqual([]);
  });

  it("draws nothing on her own hit as she takes it", () => {
    expect(thrown(0.1, { hits: [HERS] })).toEqual([]);
  });
});

const REFUGE = "assassin.shadow-refuge";
const SHROUD = "assassin.shroud-of-distress";
const LOTUS = "assassin.way-of-the-lotus";
const PERFECTION = "assassin.way-of-perfection";
const SIX = SHADOW_WAYS.map((status) => `assassin.${status}`);
/** The three an act of hers spends; the other three only fade. */
const PARTED = ["assassin.feigned-neutrality", "assassin.way-of-the-fox", LOTUS];
/** `id` worn alone, its own act having spent it if `spent`. */
const worn = (id: string, spent = false): Partial<OnBodyFrame> => ({
  statusId: statusOf(id),
  worn: [statusOf(id)],
  ...(spent ? { spentBy: id } : {}),
});
/** The steel of a sign: everything but the lens' charcoal and its rim. */
const steelOf = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour }) => colour === STEEL_EDGE || colour === SPARK);

describe("the six shades (J2)", () => {
  it("are each onBody for their own status with an end, two with an impact", () => {
    for (const id of SIX) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.impact !== undefined, id).toBe(id === REFUGE || id === LOTUS);
      expect(over(id, 12, worn(id)), id).not.toEqual([]);
    }
    expect(signatureOf(REFUGE)?.impact).toBe(REFUGE_SEWN);
    expect(signatureOf(LOTUS)?.impact?.energyOnly).toBe(true);
  });

  it("keep their order whatever the order worn, three at most", () => {
    const all = [...SHADOW_WAYS].reverse();
    expect(SHADOW_WAYS.map((id) => shadeIndex(all, id))).toEqual([0, 1, 2, -1, -1, -1]);
    const two = ["way-of-perfection", "dash", "way-of-the-lotus"];
    expect(shadeIndex(two, "way-of-the-lotus")).toBe(0);
    expect(shadeIndex(two, "way-of-perfection")).toBe(1);
    expect(shadeIndex(two, "dash")).toBe(-1);
    expect(shadeIndex(two, "way-of-the-fox")).toBe(-1);
  });

  it("give their last place to the siphoned haste", () => {
    const all = [...SHADOW_WAYS, "siphon-speed-haste"];
    expect(SHADOW_WAYS.map((id) => shadeIndex(all, id))).toEqual([0, 1, -1, -1, -1, -1]);
  });

  it("draw nothing past the last place", () => {
    expect(over(PERFECTION, 12, { ...worn(PERFECTION), worn: SHADOW_WAYS })).toEqual([]);
  });

  it("lie 4.6 u off her rim, 1.15, 1.65 and 2.15 rad left of the bottom", () => {
    [1.15, 1.65, 2.15].forEach((left, index) => {
      const { middle } = shadePlace(FEET, R, index);
      expect(middle.x).toBeCloseTo(FEET.x - Math.sin(left) * (R + 4.6));
      expect(middle.y).toBeCloseTo(FEET.y + Math.cos(left) * (R + 4.6));
    });
  });

  it("draw out along their length before the sign shows, whole at once under reduced motion", () => {
    const at = (age: number, more: Partial<OnBodyFrame> = {}): Mark[] =>
      over(REFUGE, 10 + age, { ...worn(REFUGE), ...more });
    expect(at(SHADE_SECONDS / 2)).not.toEqual([]);
    expect(steelOf(at(SHADE_SECONDS / 2))).toEqual([]);
    expect(steelOf(at(SHADE_SECONDS + 0.01))).toHaveLength(2);
    expect(at(0, STILL)).toEqual(at(1));
  });

  it("stay in the box they are culled by, their ends too", () => {
    for (const id of SIX) {
      const { left, top, right, bottom } = bodyArt(id).bounds(FEET.x, FEET.y, 14, R);
      for (const before of [[], SHADOW_WAYS.slice(0, 1), SHADOW_WAYS.slice(0, 2)]) {
        const at = { ...worn(id), worn: [...before, statusOf(id)] };
        const painted = [
          ...over(id, 12, at),
          ...[0, 0.1, 0.2].flatMap((age) => ending(id, age, { ...at, spentBy: id })),
        ];
        for (const { x, y } of painted.flatMap(({ points }) => points)) {
          expect(x, id).toBeGreaterThanOrEqual(left);
          expect(x, id).toBeLessThanOrEqual(right);
          expect(y, id).toBeGreaterThanOrEqual(top);
          expect(y, id).toBeLessThanOrEqual(bottom);
        }
      }
    }
  });
});

describe("Shroud of Distress's edge (J2)", () => {
  const edge = (at: Partial<OnBodyFrame>): Mark[] =>
    steelOf(over(SHROUD, 12, { ...worn(SHROUD), ...at }));
  const beat = (kind: "blocked" | "missed", at: number): Partial<OnBodyFrame> => ({
    guardBeat: { kind, at },
  });

  it("lights under half Health, and no other shade minds her Health", () => {
    expect(edge({ health: 0.5 })).toEqual([]);
    expect(edge({ health: 0.49 }).map(({ colour }) => colour)).toEqual([STEEL_EDGE]);
    for (const id of SIX.filter((other) => other !== SHROUD)) {
      expect(over(id, 12, { ...worn(id), health: 0.1 }), id).toEqual(over(id, 12, worn(id)));
    }
  });

  it("flares on a block, and on nothing else", () => {
    const low = { health: 0.4 };
    const flare = edge({ ...low, ...beat("blocked", 11.95) });
    expect(flare.some(({ colour }) => colour === SPARK)).toBe(true);
    expect(edge({ ...low, ...beat("missed", 11.95) })).toEqual(edge(low));
    expect(edge({ ...low, ...beat("blocked", 12 - GUARD_BEAT_SECONDS) })).toEqual(edge(low));
  });

  it("glows in the lens' own shape as it flares, not as a flat box", () => {
    const glow = edge({ health: 0.4, ...beat("blocked", 11.95) }).filter(({ alpha }) => alpha < 1);
    expect(glow).not.toEqual([]);
    for (const { points } of glow) {
      expect(points.length).toBeGreaterThan(8);
    }
  });
});

describe("the end of a shade (J2)", () => {
  it.each(PARTED)("%s is cut across when her own act spends it, else it fades", (id) => {
    const spent = ending(id, 0.05, worn(id, true));
    const faded = ending(id, 0.05, worn(id));
    expect(faded).not.toEqual([]);
    expect(spent.length).toBeGreaterThan(faded.length);
    expect(ending(id, SPEND_SECONDS, worn(id, true))).toEqual([]);
  });

  it.each(SIX.filter((id) => !PARTED.includes(id)))("%s fades whatever spent it", (id) => {
    const faded = ending(id, 0.1, worn(id));
    expect(faded).not.toEqual([]);
    expect(ending(id, 0.1, { ...worn(id, true), endedBySwing: true })).toEqual(faded);
    expect(ending(id, FADE_SECONDS, worn(id))).toEqual([]);
  });

  it("is one still of 150 ms parted under reduced motion, and no fade", () => {
    for (const id of SIX) {
      const still = ending(id, 0.1, { ...worn(id, true), ...STILL });
      expect(still.length > 0, id).toBe(PARTED.includes(id));
      expect(ending(id, 0.16, { ...worn(id, true), ...STILL }), id).toEqual([]);
      expect(ending(id, 0.1, { ...worn(id), ...STILL }), id).toEqual([]);
    }
  });
});

describe("what Shadow Refuge and Way of the Lotus pay (J2)", () => {
  const paid = (id: string, age: number, at: Partial<ImpactFrame>): Mark[] =>
    marks((painter) => {
      signatureOf(id)?.impact?.paintAir(painter, strike(age, at));
    });
  const healed = { hits: [hit({ at: FEET, damage: 0, healedFor: 88 })] };
  const cast = { hits: [hit({ at: FEET, damage: 0, applied: ["shadow-refuge"] })] };

  it("sews her shadow where Refuge healed her, and not as she casts it", () => {
    expect(paid(REFUGE, 0.2, healed)).not.toEqual([]);
    expect(paid(REFUGE, 0.41, healed)).toEqual([]);
    expect(paid(REFUGE, 0.2, cast)).toEqual([]);
  });

  it("holds the stitches still for 400 ms under reduced motion", () => {
    const still = { ...healed, ...STILL };
    expect(paid(REFUGE, 0.39, still)).toEqual(paid(REFUGE, 0, still));
    expect(paid(REFUGE, 0.39, still)).not.toEqual([]);
    expect(paid(REFUGE, 0.41, still)).toEqual([]);
  });

  it("glints for Lotus only when the Energy came", () => {
    expect(paid(LOTUS, 0.15, { hits: [], energy: true })).not.toEqual([]);
    expect(paid(LOTUS, 0.15, { hits: [] })).toEqual([]);
  });
});

const FORM = "assassin.shadow-form";
/** How far off the rim each of `points` is. */
const rimOff = (points: readonly Point[]): number[] => points.map((p) => off(p, FEET) - R);
const starFill = (painted: readonly Mark[]): Mark | undefined =>
  painted.find(({ name, colour }) => name === "fillPoints" && colour === SHADOW);
/** The lit edges: the spark lines from a valley over a tip to the next. */
const litEdges = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour, points }) => colour === SPARK && points.length === 3);
/** The steel along the shells' inner sides. */
const shellsOf = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour, width }) => colour === STEEL_EDGE && width === 0.8);

describe("Shadow Form's star (J3)", () => {
  it("lies on the ground, with an end and an impact, and nothing over her", () => {
    expect(signatureOf(FORM)?.impact).toBeDefined();
    expect(bodyArt(FORM).end).toBeDefined();
    expect(over(FORM, 12, { firedAt: 11.95 })).toEqual([]);
  });

  it("has eight tips at r+12, valleys at r+4.5 and the gold hairline inside", () => {
    const painted = under(FORM);
    const outs = rimOff(starFill(painted)?.points ?? []);
    expect(outs).toHaveLength(16);
    outs.forEach((out, index) => {
      expect(out).toBeCloseTo(index % 2 === 0 ? 12 : 4.5);
    });
    const gold = painted.filter(({ colour }) => colour === ELITE_GOLD);
    expect(gold).toHaveLength(1);
    rimOff(gold[0]?.points ?? []).forEach((out, index) => {
      expect(out).toBeLessThan(outs[index] ?? 0);
    });
  });

  it("draws out in 200 ms, and is whole at once under reduced motion", () => {
    const tip = (age: number, at: Partial<OnBodyFrame> = {}): number =>
      Math.max(...rimOff(starFill(under(FORM, { startedAt: 12 - age, ...at }))?.points ?? []));
    expect(tip(0.1)).toBeCloseTo(6);
    expect(tip(0.2)).toBeCloseTo(12);
    expect(tip(0, STILL)).toBeCloseTo(12);
  });
});

describe("what Shadow Form turns away (J3)", () => {
  const refused = (age: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    under(FORM, { firedAt: 12 - age, ...at });
  const beat = (kind: "missed" | "blocked" | "held", age: number): Partial<OnBodyFrame> => ({
    guardBeat: { kind, at: 12 - age },
  });

  it("lights all eight edges for a refused spell, 300 ms, with the shells", () => {
    expect(litEdges(refused(0.1))).toHaveLength(8);
    expect(shellsOf(refused(0.1))).toHaveLength(2);
    expect(refused(0.35)).toEqual(under(FORM));
  });

  it("shuts the shells from either side of the way she faces", () => {
    for (const facing of [
      { x: 1, y: 0 },
      { x: 0, y: -1 },
    ]) {
      const sides = shellsOf(refused(0.2, { facing })).map(({ points }) => {
        const middle = points[Math.floor(points.length / 2)] ?? FEET;
        return (middle.y - FEET.y) * facing.x - (middle.x - FEET.x) * facing.y;
      });
      expect(Math.max(...sides)).toBeGreaterThan(R);
      expect(Math.min(...sides)).toBeLessThan(-R);
    }
  });

  it("lights every other edge for a miss, 250 ms, without them", () => {
    const missed = under(FORM, beat("missed", 0.1));
    expect(litEdges(missed)).toHaveLength(4);
    expect(shellsOf(missed)).toEqual([]);
    expect(under(FORM, beat("missed", 0.3))).toEqual(under(FORM));
  });

  it.each(["blocked", "held"] as const)("lights nothing for a beat that is %s", (kind) => {
    expect(under(FORM, beat(kind, 0.1))).toEqual(under(FORM));
  });

  it("is one still of 150 ms under reduced motion", () => {
    expect(refused(0.1, STILL)).toEqual(refused(0, STILL));
    expect(litEdges(refused(0.1, STILL))).toHaveLength(8);
    expect(refused(0.16, STILL)).toEqual(under(FORM, STILL));
    expect(litEdges(under(FORM, { ...beat("missed", 0.1), ...STILL }))).toHaveLength(4);
    expect(under(FORM, { ...beat("missed", 0.16), ...STILL })).toEqual(under(FORM, STILL));
  });
});

describe("Shadow Form's end (J3)", () => {
  const ended = (age: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
    marks((painter) => {
      bodyArt(FORM).end?.paint(painter, onBody(12, at), age / FORM_END_SECONDS);
    });
  const seamOf = (painted: readonly Mark[]): Mark[] =>
    painted.filter(({ points }) => points.length === 2);

  it("draws the star in clear of her disc, under a cut across her, over 400 ms", () => {
    expect(bodyArt(FORM).end?.seconds).toBe(0.4);
    for (const age of [0, 0.1, 0.19]) {
      const star = ended(age).filter(({ points }) => points.length > 2);
      expect(star).not.toEqual([]);
      expect(Math.min(...star.flatMap(({ points }) => rimOff(points)))).toBeGreaterThan(-0.01);
    }
    const late = ended(0.3);
    expect(late).toEqual(seamOf(late));
    expect(late.map(({ colour }) => colour)).toEqual([MOTION, SHADOW, STEEL_EDGE]);
    expect(ended(0.4)).toEqual([]);
  });

  it("is the same whatever ended it", () => {
    expect(ended(0.1, { spentBy: FORM })).toEqual(ended(0.1));
  });

  it("is only the cut under reduced motion, one still of 150 ms", () => {
    expect(ended(0.1, STILL)).toEqual(seamOf(ended(0, STILL)));
    expect(ended(0.1, STILL)).toHaveLength(3);
    expect(ended(0.16, STILL)).toEqual([]);
  });
});

describe("what Shadow Form's end costs her (J3)", () => {
  const cost = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    marks((painter) => {
      const hits = [hit({ at: FEET, damage: 0, healthLost: 1 })];
      FORM_COST.paintAir(painter, strike(age, { hits, ...at }));
    });
  const reds = (painted: readonly Mark[]): Mark[] =>
    painted.filter(({ colour }) => colour === WOUND);

  it("is the cut in red, 400 ms, over the end's own", () => {
    expect(reds(cost(0.1))).toHaveLength(1);
    expect(reds(cost(0.39))).toHaveLength(1);
    expect(cost(0.41)).toEqual([]);
    expect(cost(0.1, { hits: [hit({ at: FEET })] })).toEqual([]);
  });

  it("is one still of 150 ms under reduced motion", () => {
    expect(cost(0.1, STILL)).toEqual(cost(0, STILL));
    expect(cost(0.16, STILL)).toEqual([]);
  });

  it("takes the end's message, and leaves the cast and a refused spell to the generic marks", () => {
    const lost = { kind: "health-loss", targetId: "me", amount: 400 } as const;
    expect(strikeSent(FORM, [lost])?.hits.map(({ id }) => id)).toEqual(["me"]);
    expect(
      strikeSent(FORM, [{ kind: "skill-used", casterId: "me", skillId: FORM, targetId: "me" }]),
    ).toBeUndefined();
    expect(
      strikeSent(FORM, [{ kind: "spell-failed", targetId: "foe", skillId: "x" }]),
    ).toBeUndefined();
  });
});
