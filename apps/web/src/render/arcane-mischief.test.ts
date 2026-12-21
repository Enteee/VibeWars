import { AREA_ADJACENT, AREA_IN_THE_AREA, getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { RING_BRASS } from "./arcane-statuses.js";
import {
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PANE,
  ARCANE_PLUM,
  ARCANE_VIOLET,
} from "./arcane-vocab.js";
import { cueColourOf } from "./body-conditions.js";
import { ELITE_GOLD } from "./elite-moments.js";
import {
  onBodyOf,
  signatureOf,
  strikeSeen,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
} from "./skill-signatures.js";
import { hit, marks, nearCaster, strike, type Mark } from "./signatures/test-support.js";

/** The slice's eight (#5486). */
const EIGHT = [
  "mesmer.epidemic",
  "mesmer.hypochondria",
  "mesmer.mirror-of-disenchantment",
  "mesmer.lyssas-balance",
  "mesmer.signet-of-disenchantment",
  "mesmer.expel-hexes",
  "mesmer.web-of-disruption",
  "mesmer.signet-of-midnight",
] as const;

type Id = (typeof EIGHT)[number];

const REMOVAL_HITS: readonly Id[] = [
  "mesmer.hypochondria",
  "mesmer.mirror-of-disenchantment",
  "mesmer.expel-hexes",
];

const NIGHT = 0x17131c;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function air(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintAir(painter, frame);
  });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
  });
}

/** A still frame: every bead sits at its receiving head. */
function still(at: Partial<ImpactFrame>): ImpactFrame {
  return strike(0.05, { reducedMotion: true, ...at });
}

/** The hand's threads: the siphon's plum under-stroke. */
const handThreads = (drawn: readonly Mark[]) =>
  drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.6,
  ).length;

/** The threads head to head: the thread of thought's plum under-line. */
const headThreads = (drawn: readonly Mark[]) =>
  drawn.filter(
    (mark) => mark.name === "lineBetween" && mark.colour === ARCANE_PLUM && mark.width === 1.6,
  ).length;

/** The beads of `statusId`: its cue colour's disc inside the rim. */
const beadsOf = (drawn: readonly Mark[], statusId: string) =>
  drawn.filter(
    (mark) =>
      mark.name === "fillCircle" && mark.colour === cueColourOf(statusId) && mark.width === 1.6,
  ).length;

/** Every bead, plum-only ones too: the rims. */
const rims = (drawn: readonly Mark[]) =>
  drawn.filter(
    (mark) => mark.name === "fillCircle" && mark.colour === ARCANE_PLUM && mark.width === 2.3,
  ).length;

/** A discharge's falling shards: brass specks. */
const drops = (drawn: readonly Mark[]) =>
  drawn.filter(
    (mark) => mark.name === "fillCircle" && mark.colour === RING_BRASS && mark.width === 1,
  ).length;

/** Panes drawn: each pane's plum edge. */
const panes = (drawn: readonly Mark[]) =>
  drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.3,
  ).length;

/** The width of the flat ring on the ground, px across. */
function ringAcross(drawn: readonly Mark[]): number | undefined {
  const ring = drawn.find((mark) => mark.name === "strokePoints" && mark.colour === ARCANE_VIOLET);
  if (ring === undefined) {
    return undefined;
  }
  const xs = ring.points.map((point) => point.x);
  return Math.max(...xs) - Math.min(...xs);
}

const target = (at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ damage: 0, targeted: true, ...at });
const foe = (x: number, at: Partial<ImpactHit> = {}): ImpactHit =>
  hit({ at: { x, y: 300 }, damage: 0, ...at });

describe("the mischief table (#5486)", () => {
  it.each(EIGHT)("%s: is a real skill with the hooks of its row", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id);
    expect(signature?.cast, "cast").toBeDefined();
    expect(signature?.impact, "impact").toBeDefined();
    expect(signature?.onBody !== undefined, "onBody").toBe(id === "mesmer.web-of-disruption");
    expect(signature?.groundPulse, "groundPulse").toBeUndefined();
    expect(signature?.projectile, "projectile").toBeUndefined();
    const art = impactOf(id);
    expect(art.emptyTarget === true, "emptyTarget").toBe(id !== "mesmer.signet-of-midnight");
    expect(art.removalHits === true, "removalHits").toBe(REMOVAL_HITS.includes(id));
    expect(art.hitBounds !== undefined, "hitBounds").toBe(id === "mesmer.mirror-of-disenchantment");
    expect(art.casterBounds !== undefined, "casterBounds").toBe(true);
  });

  it("maps the web to Web of Disruption and never Blind to Midnight", () => {
    expect(onBodyOf("web-of-disruption")?.skillId).toBe("mesmer.web-of-disruption");
    expect(onBodyOf("blind")).toBeUndefined();
  });
});

describe("the moves (#5486)", () => {
  it("spreads Epidemic's beads only to the foes given something, at most four, and its ring", () => {
    const frame = still({
      hits: [
        foe(340, { applied: ["burning", "bleeding", "poison", "dazed", "weakness", "blind"] }),
        foe(260, { applied: ["burning"] }),
        foe(300, { applied: [] }),
        target(),
      ],
    });
    const drawn = air("mesmer.epidemic", frame);
    expect(headThreads(drawn)).toBe(2);
    expect(handThreads(drawn)).toBe(1);
    expect(beadsOf(drawn, "burning")).toBe(2);
    expect(rims(drawn)).toBe(5);
    expect(ringAcross(ground("mesmer.epidemic", frame))).toBeCloseTo(2 * AREA_ADJACENT, 0);
  });

  it("draws Epidemic's thread alone on a lone target: no bead, no ring", () => {
    const frame = still({ hits: [target()] });
    const drawn = air("mesmer.epidemic", frame);
    expect(handThreads(drawn)).toBe(1);
    expect(headThreads(drawn)).toBe(0);
    expect(rims(drawn)).toBe(0);
    expect(ground("mesmer.epidemic", frame)).toEqual([]);
  });

  it("gathers each giver's own conditions to Hypochondria's target, with the area's ring", () => {
    const frame = still({
      hits: [
        target({ applied: ["burning", "bleeding", "poison"] }),
        foe(380, { removed: 2, removedIds: ["burning", "poison"] }),
        foe(220, { removed: 1, removedIds: ["bleeding"] }),
        foe(300, { removed: 0 }),
      ],
    });
    const drawn = air("mesmer.hypochondria", frame);
    expect(headThreads(drawn)).toBe(2);
    expect(beadsOf(drawn, "burning")).toBe(1);
    expect(beadsOf(drawn, "bleeding")).toBe(1);
    expect(beadsOf(drawn, "poison")).toBe(1);
    expect(ringAcross(ground("mesmer.hypochondria", frame))).toBeCloseTo(2 * AREA_IN_THE_AREA, 0);
  });

  it("draws Hypochondria's thread alone when nothing arrived", () => {
    const frame = still({
      hits: [target(), foe(380, { removed: 1, removedIds: ["burning"] })],
    });
    expect(headThreads(air("mesmer.hypochondria", frame))).toBe(0);
    expect(ground("mesmer.hypochondria", frame)).toEqual([]);
  });

  it("gives a status with no cue a plum-only bead", () => {
    const frame = still({ hits: [foe(340, { applied: ["web-of-disruption"] }), target()] });
    const drawn = air("mesmer.epidemic", frame);
    expect(rims(drawn)).toBe(1);
  });

  it("lets the beads ride and be gone before the strike ends", () => {
    const frame = (age: number) =>
      strike(age, { hits: [foe(340, { applied: ["burning"] }), target()] });
    const riding = [0.1, 0.2, 0.3, 0.4].map((age) => rims(air("mesmer.epidemic", frame(age))));
    expect(Math.max(...riding)).toBe(1);
    expect(rims(air("mesmer.epidemic", frame(0.55)))).toBe(0);
  });
});

describe("the strips (#5486)", () => {
  const stripped = (at: Partial<ImpactHit> = {}) =>
    hit({ damage: 0, removed: 1, removedEnchantments: 1, ...at });

  it("discharges every Mirror hit that lost an enchantment, the thread on the target only", () => {
    const frame = strike(0.05, {
      hits: [
        stripped({ targeted: true }),
        stripped({ at: { x: 600, y: 300 } }),
        stripped({ at: { x: 900, y: 300 } }),
      ],
    });
    expect(handThreads(air("mesmer.mirror-of-disenchantment", frame))).toBe(1);
    expect(drops(air("mesmer.mirror-of-disenchantment", { ...frame, reducedMotion: true }))).toBe(
      18,
    );
  });

  it("breaks nothing for Mirror when the target lost none", () => {
    const frame = still({ hits: [target()] });
    const drawn = air("mesmer.mirror-of-disenchantment", frame);
    expect(handThreads(drawn)).toBe(1);
    expect(drops(drawn)).toBe(0);
  });

  it("paints Mirror's far discharge when only that foe is on screen", () => {
    const art = impactOf("mesmer.mirror-of-disenchantment");
    const near = stripped({ at: { x: 0, y: 0 }, targeted: true });
    const frame = strike(0.2, {
      at: { x: 0, y: 0 },
      caster: { x: -50, y: -20 },
      casterFeet: { x: -50, y: 0 },
      hits: [near, stripped({ at: { x: 2000, y: 0 } })],
    });
    const view = { left: 1900, top: -100, right: 2100, bottom: 100 };
    expect(strikeSeen(art, frame, view)).toBe(true);
    expect(strikeSeen(art, { ...frame, hits: [near] }, view)).toBe(false);
  });

  it("draws Lyssa's beam on every cast, the discharge only when one came off", () => {
    const beams = (drawn: readonly Mark[]) =>
      drawn.filter(
        (mark) => mark.name === "lineBetween" && mark.colour === ARCANE_GLASS && mark.width === 0.6,
      ).length;
    const broke = still({ hits: [stripped({ targeted: true })] });
    const fizzled = still({ hits: [target({ enchantments: 1 })] });
    expect(beams(air("mesmer.lyssas-balance", broke))).toBe(1);
    expect(beams(air("mesmer.lyssas-balance", fizzled))).toBe(1);
    expect(drops(air("mesmer.lyssas-balance", broke))).toBe(6);
    expect(drops(air("mesmer.lyssas-balance", fizzled))).toBe(0);
  });

  it("spends the Signet's motes only when the Mesmer lost Energy, and breaks only on a strip", () => {
    const spent = (frame: ImpactFrame) =>
      air("mesmer.signet-of-disenchantment", frame).filter(
        (mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE,
      ).length;
    const at = (lost: boolean, removed: number) =>
      strike(0.15, {
        casterLost: lost,
        hits: [target({ removed, removedEnchantments: removed })],
      });
    expect(spent(at(true, 1))).toBeGreaterThan(0);
    expect(spent(at(true, 0))).toBeGreaterThan(0);
    expect(spent(at(false, 1))).toBe(0);
    expect(spent({ ...at(true, 1), caster: undefined, casterFeet: undefined })).toBe(0);
    expect(
      drops(
        air("mesmer.signet-of-disenchantment", { ...at(false, 1), age: 0.05, reducedMotion: true }),
      ),
    ).toBe(6);
    expect(
      drops(
        air("mesmer.signet-of-disenchantment", { ...at(true, 0), age: 0.05, reducedMotion: true }),
      ),
    ).toBe(0);
  });

  it("lifts up to two of Expel's panes, a thread only to a targeted ally", () => {
    const mend = (removedHexes: number, targeted: boolean, at = { x: 300, y: 300 }) =>
      air(
        "mesmer.expel-hexes",
        still({ hits: [hit({ at, damage: 0, removed: removedHexes, removedHexes, targeted })] }),
      );
    expect(panes(mend(1, true))).toBe(1);
    expect(panes(mend(2, true))).toBe(2);
    expect(panes(mend(3, true))).toBe(2);
    expect(panes(mend(0, true))).toBe(0);
    expect(handThreads(mend(2, true))).toBe(1);
    expect(handThreads(mend(0, true))).toBe(1);
    // On yourself: the caster is the hit, never targeted, and no thread.
    const self = mend(2, false, { x: 200, y: 281 });
    expect(panes(self)).toBe(2);
    expect(handThreads(self)).toBe(0);
  });
});

describe("the web and the night (#5486)", () => {
  const shards = (drawn: readonly Mark[]) =>
    drawn.filter((mark) => mark.colour === ARCANE_PANE).length;

  it("tells the web's cast from its end by marked", () => {
    const cast = (interrupted: boolean) =>
      air(
        "mesmer.web-of-disruption",
        strike(0.1, { hits: [target({ marked: true, interrupted })] }),
      );
    const end = air(
      "mesmer.web-of-disruption",
      strike(0.1, { hits: [hit({ damage: 0, interrupted: true })] }),
    );
    expect(handThreads(cast(true))).toBe(1);
    expect(handThreads(cast(false))).toBe(1);
    expect(cast(true).length).toBeGreaterThan(cast(false).length);
    expect(shards(cast(true))).toBe(0);
    expect(handThreads(end)).toBe(0);
    expect(shards(end)).toBeGreaterThan(0);
    // A foe idle at the end is no hit: nothing plays.
    expect(air("mesmer.web-of-disruption", strike(0.1, { hits: [hit({ damage: 0 })] }))).toEqual(
      [],
    );
  });

  it("wears the webbed pane on the bearer", () => {
    const art = signatureOf("mesmer.web-of-disruption")?.onBody;
    expect(art).toBeDefined();
  });

  it("darkens the foe only when Blind landed, the Mesmer only when it was blinded too", () => {
    const dark = (frame: ImpactFrame) =>
      air("mesmer.signet-of-midnight", frame).filter(
        (mark) => mark.name === "fillCircle" && mark.colour === NIGHT,
      ).length;
    const touched = (applied: string[], casterApplied: string[]) =>
      strike(0.1, { hits: [target({ applied })], casterApplied });
    expect(dark(touched(["blind"], ["blind"]))).toBe(2);
    expect(dark(touched(["blind"], []))).toBe(1);
    expect(dark(touched([], ["blind"]))).toBe(1);
    expect(dark(touched(["dazed"], []))).toBe(0);
  });

  it("turns the night seal from glass to night over the cast, gold rimmed", () => {
    const cast = signatureOf("mesmer.signet-of-midnight")?.cast;
    if (cast === undefined) {
      throw new Error("Midnight has no cast");
    }
    const at = (progress: number): CastFrame => ({
      hand: { x: 200, y: 260 },
      feet: { x: 200, y: 281 },
      beat: { phase: "casting", skillId: "mesmer.signet-of-midnight", progress, seconds: 2 },
      corpses: [],
      facing: { x: 1, y: 0 },
      clock: 0,
      reducedMotion: false,
      seed: 1,
    });
    const alphaOf = (progress: number, colour: number) =>
      marks((painter) => {
        cast.paintAir(painter, at(progress));
      }).find((mark) => mark.colour === colour)?.alpha ?? 0;
    expect(alphaOf(0.1, NIGHT)).toBeLessThan(alphaOf(0.9, NIGHT));
    expect(alphaOf(0.5, ELITE_GOLD)).toBeGreaterThan(0);
  });
});

describe("the family rules (#5486)", () => {
  /** A frame that sets every one of the eight off, on bodies `tall`. */
  function everything(age: number, tall: number, reducedMotion: boolean): ImpactFrame {
    return strike(age, {
      reducedMotion,
      casterLost: true,
      casterApplied: ["blind"],
      hits: [
        hit({
          tall,
          damage: 0,
          targeted: true,
          applied: ["blind", "burning", "bleeding"],
          removed: 3,
          removedIds: ["burning", "bleeding", "dazed"],
          removedEnchantments: 1,
          removedHexes: 2,
          marked: true,
          interrupted: true,
        }),
        hit({
          at: { x: 340, y: 300 },
          tall,
          damage: 0,
          applied: ["burning", "poison", "dazed", "blind"],
          removed: 2,
          removedIds: ["poison", "blind"],
          removedEnchantments: 1,
          removedHexes: 1,
          interrupted: true,
        }),
      ],
    });
  }

  it("keeps everything under r+8 over every body and the caster's", () => {
    const casterTop = 281 - (281 - 260) / 0.75;
    for (const id of EIGHT) {
      for (const tall of [14, 28]) {
        for (const age of [0.02, 0.05, 0.15, 0.25, 0.35, 0.45, 0.55]) {
          for (const reducedMotion of [false, true]) {
            const frame = everything(age, tall, reducedMotion);
            for (const point of air(id, frame).flatMap((mark) => mark.points)) {
              for (const body of frame.hits) {
                if (Math.abs(point.x - body.at.x) <= 12) {
                  expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(
                    body.at.y - tall - 8,
                  );
                }
              }
              if (Math.abs(point.x - 200) <= 12) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(casterTop - 8);
              }
            }
          }
        }
      }
    }
  });

  it("bounds what each draws, round the caster's hand too, and plays out", () => {
    for (const id of EIGHT) {
      for (const age of [0.02, 0.05, 0.25, 0.45]) {
        const frame = everything(age, 28, false);
        const { outside } = nearCaster(impactOf(id), frame, 40);
        expect(outside, id).toEqual([]);
        const box = impactOf(id).bounds(frame.at.x, frame.at.y, frame.radius);
        for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
          const inHand =
            Math.hypot(point.x - 200, point.y - 260) <= 40 || Math.abs(point.x - 200) <= 14;
          if (!inHand) {
            expect(point.x, id).toBeGreaterThanOrEqual(box.left);
            expect(point.x, id).toBeLessThanOrEqual(box.right);
            expect(point.y, id).toBeGreaterThanOrEqual(box.top);
            expect(point.y, id).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
      const life = impactOf(id).life(everything(0, 28, false));
      expect(life).toBeGreaterThan(0);
      expect(painted(id, everything(life + 0.01, 28, false))).toEqual([]);
    }
  });

  it("holds one frame under reduced motion", () => {
    for (const id of EIGHT) {
      const at = (age: number) => painted(id, everything(age, 28, true));
      expect(at(0.01), id).toEqual(at(0.1));
    }
  });
});
