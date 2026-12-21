import { describe, expect, it } from "vitest";
import { DROP_COLOUR } from "./body-conditions.js";
import { VIEW_SQUASH } from "./camera.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type Point,
  type SpiritBodyArt,
  type SpiritBodyFrame,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { HEXAGON_SCALE } from "./creature-shape.js";
import { creatureLayers } from "./sprite-stack.js";
import { STAG_GOLD, stagHalo, stagSpiritSlices } from "./stack-spirits.js";
import { OVER_HEAD } from "./steel-arrows.js";
import { EMBER } from "./steel-venoms.js";
import {
  ARRIVAL_SECONDS,
  ARRIVAL_TO,
  arrivalOpen,
  CANE,
  DAY,
  CLOD_REACH,
  INK,
  INK_R,
  NIGHT,
  KILLED_END_SECONDS,
  paintArrivalMotes,
  paintArrivalRing,
  paintKilledEnd,
  paintPlainEnd,
  PATCH_REACH,
  PLAIN_END_SECONDS,
  plantSpot,
  RIME,
  SAND,
  SINK_SECONDS,
  sinkAt,
  SNAP_SECONDS,
  SNOW,
  SNOW_SHADE,
  SPROUT,
  STILL_K,
  THORN,
  THORNS_SECONDS,
} from "./steel-rituals.js";
import { CASTER_TALL, ENERGY } from "./steel-vocab.js";

const FROZEN = "ranger.frozen-soil";
const MUDDY = "ranger.muddy-terrain";
const QUICKSAND = "ranger.quicksand";
const BRAMBLES = "ranger.brambles";
const TRANQUILITY = "ranger.tranquility";
const FIVE = [FROZEN, MUDDY, QUICKSAND, BRAMBLES, TRANQUILITY] as const;
const CONFLAGRATION = "ranger.conflagration";
const GREATER = "ranger.greater-conflagration";
const WINTER = "ranger.winter";
const RENEWAL = "ranger.natures-renewal";
const EQUINOX = "ranger.equinox";
const SEASONS = [CONFLAGRATION, GREATER, WINTER, RENEWAL, EQUINOX] as const;
const TEN = [...FIVE, ...SEASONS] as const;

/** The nature spirit's drawn radius and how tall its stag stands, px. */
const STAG_R = 12.5;
const STAG_TALL = 27;
const FEET = { x: 400, y: 300 };

function bodyOf(id: string): SpiritBodyArt {
  const art = signatureOf(id)?.spiritBody;
  if (art === undefined) {
    throw new Error(`${id} has no spirit body`);
  }
  return art;
}

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function stag(facing = 0, bob = 0, reducedMotion = false): SpiritBodyFrame {
  return {
    at: FEET,
    halo: stagHalo(FEET, facing, STAG_R, bob),
    tall: STAG_TALL,
    bob,
    reducedMotion,
    seed: 4,
  };
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

/** How far `p` lies past the stag's team plate, a pointy-top hexagon of circumradius r * HEXAGON_SCALE at the feet; negative inside. */
function pastPlate(p: Point): number {
  const dx = Math.abs(p.x - FEET.x);
  const dy = Math.abs(p.y - FEET.y);
  const apothem = (STAG_R * HEXAGON_SCALE * Math.sqrt(3)) / 2;
  return Math.max(dx, dx / 2 + (dy * Math.sqrt(3)) / 2) - apothem;
}

/** How far a patch's ink, its black shadow aside, reaches past the plate in each quarter: north-west, north-east, south-west, south-east. */
function pastPlateByQuarter(painted: readonly Mark[]): number[] {
  const out = [-Infinity, -Infinity, -Infinity, -Infinity];
  for (const p of points(painted.filter((mark) => mark.colour !== 0x000000))) {
    const quarter = (p.x < FEET.x ? 0 : 1) + (p.y < FEET.y ? 0 : 2);
    out[quarter] = Math.max(out[quarter] ?? -Infinity, pastPlate(p));
  }
  return out;
}

function topmost(painted: readonly Mark[]): number {
  return Math.min(...points(painted).map((p) => p.y));
}

function middleOf(all: readonly Point[]): Point {
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

function landed(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function planted(id: string, beat: CastFrame["beat"], reducedMotion = false): Mark[] {
  const art = signatureOf(id)?.cast;
  if (art === undefined) {
    throw new Error(`${id} has no cast`);
  }
  const frame: CastFrame = {
    hand: { x: 212, y: 268 },
    feet: { x: 200, y: 281 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 0,
    reducedMotion,
    seed: 1,
  };
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

const casting = (id: string, progress: number): CastFrame["beat"] => ({
  phase: "casting",
  skillId: id,
  progress,
  seconds: 2,
});

/** The gold ring's outline marks: the planting's and the arrival's. */
function goldRings(painted: readonly Mark[]): Mark[] {
  return painted.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === STAG_GOLD && mark.alpha > 0,
  );
}

function widthOf(mark: Mark | undefined): number {
  const xs = mark?.points.map((p) => p.x) ?? [];
  return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
}

describe("the ground rituals' hooks (#5607)", () => {
  it.each(TEN)("%s plants and stands, and has no area, shot, body look or bounds hook", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.spiritBody).toBeDefined();
    expect(signature?.groundAura).toBeUndefined();
    expect(signature?.groundPulse).toBeUndefined();
    expect(signature?.projectile).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact !== undefined && "casterBounds" in signature.impact).toBe(false);
    expect(signature?.impact !== undefined && "hitBounds" in signature.impact).toBe(false);
  });

  it("gives only Quicksand and Brambles an impact, Quicksand's on Energy-loss hits: the seasons pay nothing", () => {
    expect(signatureOf(QUICKSAND)?.impact?.energyLossHits).toBe(true);
    expect(signatureOf(BRAMBLES)?.impact).toBeDefined();
    expect(signatureOf(BRAMBLES)?.impact?.energyLossHits).toBeUndefined();
    for (const id of [FROZEN, MUDDY, TRANQUILITY, ...SEASONS]) {
      expect(signatureOf(id)?.impact).toBeUndefined();
    }
  });

  it("gives each ritual its own earth and a patch of its own", () => {
    const earths = TEN.map((id) => bodyOf(id).earth);
    expect(new Set(earths).size).toBe(10);
    const looks = TEN.map((id) =>
      JSON.stringify(marks((painter) => bodyOf(id).paintPatch(painter, stag(), 1))),
    );
    expect(new Set(looks).size).toBe(10);
  });
});

describe("the cast message (#5607)", () => {
  it.each([QUICKSAND, BRAMBLES])("%s's impact paints nothing for a frame with no hits", (id) => {
    for (const age of [0, 0.1, 0.25]) {
      expect(landed(id, strike(age, { hits: [] }))).toEqual([]);
      expect(landed(id, strike(age, { hits: [], reducedMotion: true }))).toEqual([]);
    }
  });
});

describe("the payoffs (#5607)", () => {
  it("raises Brambles' thorns and drops on a hit that bled, nothing on one that did not", () => {
    const bled = landed(BRAMBLES, strike(0.2, { hits: [hit({ applied: ["bleeding"] })] }));
    expect(bled.some((mark) => mark.colour === CANE)).toBe(true);
    expect(bled.some((mark) => mark.colour === DROP_COLOUR)).toBe(true);
    const plain = landed(BRAMBLES, strike(0.2, { hits: [hit({ applied: ["crippled"] })] }));
    expect(plain).toEqual([]);
    // Over at its 500 ms.
    expect(
      landed(BRAMBLES, strike(THORNS_SECONDS, { hits: [hit({ applied: ["bleeding"] })] })),
    ).toEqual([]);
  });

  it("raises the canes round the far (north) rim only, never on the body's south", () => {
    const at = { x: 300, y: 300 };
    const canes = landed(
      BRAMBLES,
      strike(0.2, { hits: [hit({ at, applied: ["bleeding"] })] }),
    ).filter((mark) => mark.colour === CANE);
    expect(canes.length).toBe(5);
    for (const cane of canes) {
      const foot = cane.points[0];
      expect(foot?.y).toBeLessThanOrEqual(at.y);
      expect(Math.hypot((foot?.x ?? 0) - at.x, (foot?.y ?? 0) - at.y)).toBeLessThanOrEqual(14 + 8);
    }
  });

  it.each([1, 2])(
    "sinks Quicksand's whorl and mote for energyLost %i, the same either way",
    (n) => {
      const one = landed(QUICKSAND, strike(0.1, { hits: [hit({ energyLost: 1 })] }));
      const sunk = landed(QUICKSAND, strike(0.1, { hits: [hit({ energyLost: n })] }));
      expect(sunk).toEqual(one);
      expect(sunk.some((mark) => mark.colour === SAND)).toBe(true);
      expect(sunk.some((mark) => mark.colour === ENERGY)).toBe(true);
    },
  );

  it("sinks nothing for a hit that lost no Energy, and is over at 300 ms", () => {
    expect(landed(QUICKSAND, strike(0.1, { hits: [hit({ energyLost: 0 })] }))).toEqual([]);
    expect(landed(QUICKSAND, strike(SINK_SECONDS, { hits: [hit({ energyLost: 1 })] }))).toEqual([]);
  });

  it("sinks at the bearer's feet, a whorl 8 u across", () => {
    const at = { x: 300, y: 300 };
    const sand = landed(QUICKSAND, strike(0.29, { hits: [hit({ at, energyLost: 1 })] })).filter(
      (mark) => mark.colour === SAND,
    );
    const centre = middleOf(points(sand));
    expect(centre.x).toBeCloseTo(sinkAt(at).x, 5);
    expect(centre.y).toBeCloseTo(sinkAt(at).y, 5);
    expect(Math.max(...sand.map(widthOf))).toBeLessThanOrEqual(8 + 1e-9);
  });

  it("plays one held frame each under reduced motion", () => {
    const thorns = (age: number): Mark[] =>
      landed(
        BRAMBLES,
        strike(age, { hits: [hit({ applied: ["bleeding"] })], reducedMotion: true }),
      );
    expect(thorns(0)).toEqual(thorns(0.1));
    expect(thorns(0).some((mark) => mark.colour === CANE)).toBe(true);
    const sink = (age: number): Mark[] =>
      landed(QUICKSAND, strike(age, { hits: [hit({ energyLost: 1 })], reducedMotion: true }));
    expect(sink(0)).toEqual(sink(0.1));
    expect(sink(0).some((mark) => mark.colour === ENERGY)).toBe(true);
  });
});

describe("the token (#5607)", () => {
  it("puts stagHalo at the centre of the stacked figure's halo slices", () => {
    const halo = stagSpiritSlices().filter((slice) => slice.light === 1.25);
    expect(halo.length).toBeGreaterThan(4);
    for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7]) {
      const placed = creatureLayers(halo, facing, STAG_R).flatMap((layer) => layer.points);
      const centre = middleOf(placed);
      const at = stagHalo({ x: 0, y: 0 }, facing, STAG_R, 0);
      expect(Math.abs(centre.x - at.x)).toBeLessThan(0.5);
      expect(Math.abs(centre.y - at.y)).toBeLessThan(0.5);
    }
  });

  it.each(TEN)(
    "%s draws its token on its ink disc at the halo, at four facings and any bob",
    (id) => {
      for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        for (const bob of [-2, 0, 2]) {
          const frame = stag(facing, bob);
          const token = marks((painter) => bodyOf(id).paintToken(painter, frame));
          const disc = token.find((mark) => mark.colour === INK && mark.name === "fillCircle");
          expect(disc?.width).toBe(INK_R);
          const centre = middleOf(disc?.points ?? []);
          expect(centre.x).toBeCloseTo(frame.halo.x, 9);
          expect(centre.y).toBeCloseTo(frame.halo.y, 9);
          // Flat to the camera: the same token wherever the stag faces, moved to its halo.
          for (const p of points(token)) {
            expect(Math.hypot(p.x - frame.halo.x, p.y - frame.halo.y)).toBeLessThanOrEqual(
              INK_R + 1e-9,
            );
          }
        }
      }
    },
  );

  it.each(TEN)("%s's token stays under the stag's bar line at any bob", (id) => {
    for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (const bob of [-2, 2]) {
        const frame = stag(facing, bob);
        const token = marks((painter) => bodyOf(id).paintToken(painter, frame));
        expect(topmost(token)).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
      }
    }
  });

  it.each(TEN)("%s's patch and token are still: the same every frame", (id) => {
    const art = bodyOf(id);
    const once = marks((painter) => {
      art.paintPatch(painter, stag(), 1);
      art.paintToken(painter, stag());
    });
    const again = marks((painter) => {
      art.paintPatch(painter, stag(), 1);
      art.paintToken(painter, stag());
    });
    expect(again).toEqual(once);
    expect(marks((painter) => art.paintPatch(painter, stag(), 0))).toEqual([]);
  });

  it.each(TEN)("%s's patch lies at the feet, under the bar line, past the team plate", (id) => {
    const patch = marks((painter) => bodyOf(id).paintPatch(painter, stag(), 1));
    expect(topmost(patch)).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
    // It shows past the stag's team plate in every quarter round the feet, its shadow aside.
    for (const [quarter, past] of pastPlateByQuarter(patch).entries()) {
      expect(past, `quarter ${String(quarter)}`).toBeGreaterThanOrEqual(2);
    }
    const reach = Math.max(...points(patch).map((p) => Math.hypot(p.x - FEET.x, p.y - FEET.y)));
    expect(reach).toBeLessThanOrEqual(PATCH_REACH + 1e-9);
  });

  it.each(TEN)("%s's bounds hold its scaled patch, token, arrival and both ends", (id) => {
    const art = bodyOf(id);
    for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (const bob of [-2, 2]) {
        const frame = stag(facing, bob);
        const box = art.bounds(frame);
        const all = marks((painter) => {
          art.paintPatch(painter, frame, 1);
          art.paintToken(painter, frame);
          for (const t of [0, 0.3, 0.6, 0.99]) {
            paintArrivalRing(painter, frame, t);
            paintArrivalMotes(painter, frame, t);
            paintPlainEnd(painter, art, frame, t);
            paintKilledEnd(painter, art, frame, t);
          }
        });
        for (const p of points(all)) {
          expect(p.x).toBeGreaterThanOrEqual(box.left);
          expect(p.x).toBeLessThanOrEqual(box.right);
          expect(p.y).toBeGreaterThanOrEqual(box.top);
          expect(p.y).toBeLessThanOrEqual(box.bottom);
        }
      }
    }
  });
});

describe("the planting (#5607)", () => {
  const spot = plantSpot({ x: 200, y: 281 }, { x: 1, y: 0 });

  it.each(TEN)("%s opens its gold ring at the feet, r 2 to 9 u with the bar", (id) => {
    let last = 0;
    for (const progress of [0, 0.25, 0.5, 1]) {
      const [ring] = goldRings(planted(id, casting(id, progress)));
      const width = widthOf(ring);
      expect(width).toBeCloseTo(2 * (2 + 7 * progress), 1);
      expect(middleOf(ring?.points ?? []).x).toBeCloseTo(spot.x, 1);
      expect(width).toBeGreaterThanOrEqual(last);
      last = width;
    }
  });

  it("sinks the token from the hand into the ring as the bar fills", () => {
    const tokenAt = (progress: number): Point => {
      const disc = planted(BRAMBLES, casting(BRAMBLES, progress)).find(
        (mark) => mark.colour === INK && mark.name === "fillCircle",
      );
      return middleOf(disc?.points ?? []);
    };
    expect(tokenAt(0).x).toBeCloseTo(212, 9);
    expect(tokenAt(0).y).toBeCloseTo(268, 9);
    expect(tokenAt(1).x).toBeCloseTo(spot.x, 9);
    expect(tokenAt(1).y).toBeCloseTo(spot.y, 9);
  });

  it("draws nothing once stopped, and snaps the ring shut in 0.15 s on release", () => {
    expect(
      planted(FROZEN, { phase: "stopped", skillId: FROZEN, since: 0.01, progress: 0.4 }),
    ).toEqual([]);
    const released = (since: number): Mark[] =>
      planted(FROZEN, { phase: "released", skillId: FROZEN, since });
    const early = goldRings(released(0.02))[0];
    const late = goldRings(released(0.12))[0];
    expect(widthOf(late)).toBeLessThan(widthOf(early));
    expect(released(SNAP_SECONDS)).toEqual([]);
    // No token rides the release: it went into the ground.
    expect(released(0.05).some((mark) => mark.colour === INK)).toBe(false);
  });

  it.each(TEN)("%s's planting holds under the caster's bar line", (id) => {
    for (const progress of [0, 0.5, 1]) {
      const painted = planted(id, casting(id, progress));
      expect(topmost(painted)).toBeGreaterThanOrEqual(281 - CASTER_TALL - OVER_HEAD);
    }
  });

  it("is a still at mid-cast under reduced motion: the ring at r 5.5, the token halfway", () => {
    const still = (progress: number): Mark[] =>
      planted(QUICKSAND, casting(QUICKSAND, progress), true);
    expect(still(0.1)).toEqual(still(0.9));
    const [ring] = goldRings(still(0.1));
    expect(widthOf(ring)).toBeCloseTo(11, 1);
    const disc = still(0.1).find((mark) => mark.colour === INK && mark.name === "fillCircle");
    expect(middleOf(disc?.points ?? []).x).toBeCloseTo((212 + spot.x) / 2, 9);
  });
});

describe("the arrival and the ends (#5607)", () => {
  const art = bodyOf(MUDDY);
  const arrival = (t: number, frame = stag()): { ground: Mark[]; air: Mark[] } => ({
    ground: marks((painter) => {
      art.paintPatch(painter, frame, arrivalOpen(t, frame.reducedMotion));
      paintArrivalRing(painter, frame, t);
    }),
    air: marks((painter) => {
      paintArrivalMotes(painter, frame, t);
    }),
  });

  it("opens the patch inside a gold ring widening to 22 u-scaled and fading, motes rising", () => {
    expect(ARRIVAL_SECONDS).toBe(0.4);
    const early = arrival(0.1);
    const late = arrival(0.9);
    const ringOf = (painted: Mark[]): Mark | undefined => goldRings(painted)[0];
    expect(widthOf(ringOf(late.ground))).toBeGreaterThan(widthOf(ringOf(early.ground)));
    expect(ringOf(late.ground)?.alpha ?? 1).toBeLessThan(ringOf(early.ground)?.alpha ?? 0);
    expect(widthOf(ringOf(arrival(0.99).ground))).toBeGreaterThan(2 * ARRIVAL_TO - 1);
    expect(topmost(late.air)).toBeLessThan(topmost(early.air));
    expect(topmost(late.air)).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
    expect(arrivalOpen(0, false)).toBe(0);
    expect(arrivalOpen(1, false)).toBe(1);
  });

  it("lies its ring as flat as the camera's ground (#5692)", () => {
    const [ring] = goldRings(arrival(0.5).ground);
    const ys = ring?.points.map((p) => p.y) ?? [];
    const height = Math.max(...ys) - Math.min(...ys);
    expect(height / widthOf(ring)).toBeCloseTo(VIEW_SQUASH, 6);
  });

  it("is one still under reduced motion: the patch full, the ring at mid width", () => {
    const frame = stag(0, 0, true);
    expect(arrival(0.1, frame)).toEqual(arrival(0.8, frame));
    expect(arrivalOpen(0.1, true)).toBe(1);
  });

  it("closes the patch to its centre over the plain end, a still at half under reduced motion", () => {
    expect(PLAIN_END_SECONDS).toBe(0.4);
    const end = (t: number, frame = stag()): Mark[] =>
      marks((painter) => paintPlainEnd(painter, art, frame, t));
    const span = (painted: Mark[]): number => {
      const xs = points(painted).map((p) => p.x);
      return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
    };
    expect(span(end(0.7))).toBeLessThan(span(end(0.2)));
    expect(end(1)).toEqual([]);
    const still = stag(0, 0, true);
    expect(end(0.1, still)).toEqual(end(0.9, still));
    expect(span(end(0.1, still))).toBeCloseTo(span(end(1 - STILL_K)), 6);
  });

  it("cracks along three seams and throws six clods flat in the patch's earth", () => {
    expect(KILLED_END_SECONDS).toBe(0.5);
    const killed = (t: number, frame = stag()): Mark[] =>
      marks((painter) => paintKilledEnd(painter, art, frame, t));
    const seams = killed(0.5).filter((mark) => mark.colour === INK && mark.name === "strokePoints");
    expect(seams.length).toBeGreaterThanOrEqual(3);
    const clods = killed(0.5).filter((mark) => mark.colour === art.earth);
    expect(clods.length).toBe(6);
    // Flat: no clod rises above the floor's ellipse round the feet.
    for (const p of points(killed(0.99))) {
      const dx = (p.x - FEET.x) / CLOD_REACH;
      const dy = (p.y - FEET.y) / (CLOD_REACH * VIEW_SQUASH);
      expect(Math.hypot(dx, dy)).toBeLessThanOrEqual(1.1);
    }
    // Under reduced motion, one still: the clods lying at their far spots.
    const still = stag(0, 0, true);
    expect(killed(0.1, still)).toEqual(killed(0.9, still));
    expect(
      killed(0.1, still).filter((mark) => mark.colour === art.earth && mark.alpha > 0),
    ).toHaveLength(6);
  });
});

describe("the bar line, per body (#5607)", () => {
  it.each([
    { tall: 5.8, label: "lying" },
    { tall: 10, label: "small" },
    { tall: 28, label: "standing" },
    { tall: 48, label: "tall" },
  ])("holds the thorns and the sink under a $label body's line", ({ tall }) => {
    const at = { x: 300, y: 300 };
    for (const age of [0, 0.1, 0.2, 0.29, 0.4]) {
      const thorns = landed(
        BRAMBLES,
        strike(age, { hits: [hit({ at, tall, applied: ["bleeding"] })] }),
      );
      if (thorns.length > 0) {
        expect(topmost(thorns)).toBeGreaterThanOrEqual(at.y - tall - OVER_HEAD);
      }
      const sink = landed(QUICKSAND, strike(age, { hits: [hit({ at, tall, energyLost: 1 })] }));
      if (sink.length > 0) {
        expect(topmost(sink)).toBeGreaterThanOrEqual(at.y - tall - OVER_HEAD);
      }
    }
    // The thorns keep a pale edge on the darkest floor.
    expect(
      landed(BRAMBLES, strike(0.2, { hits: [hit({ at, tall, applied: ["bleeding"] })] })).some(
        (mark) => mark.colour === THORN,
      ),
    ).toBe(true);
  });
});

describe("the elements and seasons (#5609)", () => {
  const patchOf = (id: string, frame = stag()): Mark[] =>
    marks((painter) => bodyOf(id).paintPatch(painter, frame, 1));
  const tokenOf = (id: string, frame = stag()): Mark[] =>
    marks((painter) => bodyOf(id).paintToken(painter, frame));
  const gold = (painted: readonly Mark[]): Mark[] =>
    painted.filter((mark) => mark.colour === STAG_GOLD && mark.alpha > 0);

  it("rims the two elites, Greater Conflagration and Equinox, in the stag's gold, the other three not", () => {
    for (const id of [GREATER, EQUINOX]) {
      expect(gold(patchOf(id)).length).toBeGreaterThan(0);
      expect(gold(tokenOf(id)).length).toBeGreaterThan(0);
    }
    for (const id of [CONFLAGRATION, WINTER, RENEWAL]) {
      expect(gold(patchOf(id))).toEqual([]);
      expect(gold(tokenOf(id))).toEqual([]);
    }
  });

  it.each([
    [QUICKSAND, SAND, [1]],
    [FROZEN, RIME, [1, 0.93]],
  ] as const)("lies %s's patch as flat as the camera's ground (#5692)", (id, colour, reaches) => {
    const [outline] = patchOf(id).filter((mark) => mark.colour === colour && mark.alpha > 0);
    const unsquashed = (outline?.points ?? []).map((p) =>
      Math.hypot(p.x - FEET.x, (p.y - FEET.y) / VIEW_SQUASH),
    );
    expect(unsquashed.length).toBeGreaterThan(0);
    const far = Math.max(...unsquashed);
    for (const reach of unsquashed) {
      expect(reaches.some((r) => Math.abs(reach - far * r) < 1e-6)).toBe(true);
    }
  });

  it("tells the greater embers from the embers by size and a white-hot core, not count alone", () => {
    const span = (painted: readonly Mark[]): number => {
      const xs = points(painted).map((p) => p.x);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(span(patchOf(GREATER))).toBeGreaterThan(span(patchOf(CONFLAGRATION)) * 1.15);
    const white = (painted: readonly Mark[]): number =>
      painted.filter((mark) => mark.name === "fillCircle" && mark.colour === 0xffffff).length;
    expect(white(patchOf(GREATER))).toBe(5);
    expect(white(patchOf(CONFLAGRATION))).toBe(0);
    expect(white(tokenOf(GREATER))).toBe(1);
    expect(white(tokenOf(CONFLAGRATION))).toBe(0);
  });

  it.each([
    [CONFLAGRATION, EMBER, EMBER],
    [GREATER, EMBER, EMBER],
    [WINTER, SNOW_SHADE, SNOW_SHADE],
    [RENEWAL, SPROUT, SPROUT],
    [EQUINOX, DAY, NIGHT],
  ])("lays %s's own mark out past the team plate, west and east", (id, west, east) => {
    const past = (colour: number, side: number): number =>
      Math.max(
        ...points(patchOf(id).filter((mark) => mark.colour === colour))
          .filter((p) => Math.sign(p.x - FEET.x) === side)
          .map(pastPlate),
      );
    expect(past(west, -1)).toBeGreaterThanOrEqual(1);
    expect(past(east, 1)).toBeGreaterThanOrEqual(1);
  });

  it("lays the frost soft white, never the rime's crust, and splits the balance day west, night east", () => {
    expect(patchOf(WINTER).some((mark) => mark.colour === SNOW)).toBe(true);
    expect(patchOf(WINTER).some((mark) => mark.colour === RIME)).toBe(false);
    const centreOf = (colour: number): Point =>
      middleOf(points(patchOf(EQUINOX).filter((mark) => mark.colour === colour)));
    expect(centreOf(DAY).x).toBeLessThan(FEET.x);
    expect(centreOf(NIGHT).x).toBeGreaterThan(FEET.x);
  });

  it("stands the sprouts' seedlings above the feet and still under the stag's bar line, at any bob", () => {
    for (const bob of [-2, 0, 2]) {
      const sprouts = patchOf(RENEWAL, stag(0, bob));
      const stems = sprouts.filter((mark) => mark.colour === SPROUT);
      expect(topmost(stems)).toBeLessThan(FEET.y - 8);
      expect(topmost(sprouts)).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
    }
  });

  it.each(SEASONS)("%s draws nothing for its cast message, which has no hits", (id) => {
    expect(signatureOf(id)?.impact).toBeUndefined();
  });
});
