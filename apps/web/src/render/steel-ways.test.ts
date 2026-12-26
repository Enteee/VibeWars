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
import { BURST_SECONDS, SMEAR_SECONDS } from "./shadow-arts.js";
import { SHADOW } from "./steel-daggers.js";
import { FADE_SECONDS, SPEND_SECONDS } from "./steel-stances.js";
import { STEP_SECONDS } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { STEEL_EDGE } from "./steel-vocab.js";
import { SMOKE_BLINDS } from "./steel-ways.js";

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
