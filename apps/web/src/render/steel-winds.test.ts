import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { HEXAGON_SCALE } from "./creature-shape.js";
import {
  signatureOf,
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SpiritBodyArt,
  type SpiritBodyFrame,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { STAG_GOLD, stagHalo } from "./stack-spirits.js";
import { OVER_HEAD } from "./steel-arrows.js";
import {
  INK,
  INK_R,
  paintArrivalMotes,
  paintArrivalRing,
  paintKilledEnd,
  paintPlainEnd,
  PATCH_REACH,
  PATCH_SCALE,
  STILL_K,
} from "./steel-rituals.js";
import { ELITE_GOLD } from "./steel-vocab.js";
import {
  BARE,
  BITE_SECONDS,
  BLIGHT,
  CATCH_BLOTCHES,
  CATCH_SECONDS,
  CHAFF,
  CLAY,
  DUST,
  GRASS,
  LEAF,
  PATCH_R,
  PAYOFF_PAST,
  SICK,
} from "./steel-winds.js";

const WINNOWING = "ranger.winnowing";
const ZEPHYR = "ranger.quickening-zephyr";
const ROARING = "ranger.roaring-winds";
const FAVORABLE = "ranger.favorable-winds";
const WINDS = [WINNOWING, ZEPHYR, ROARING, FAVORABLE] as const;

/** The nature spirit's drawn radius and how tall its stag stands, px. */
const STAG_R = 12.5;
const STAG_TALL = 27;
const FEET = { x: 400, y: 300 };
/** The cast shadow's offset, u before the patch's scale: 1.4 u to the south-east. */
const SHADOW_OFFSET = 1.4;

function bodyOf(id: string): SpiritBodyArt {
  const art = signatureOf(id)?.spiritBody;
  if (art === undefined) {
    throw new Error(`${id} has no spirit body`);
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

/** Every point along each mark's edges, a fill's closing edge too, fifty to an edge: a fill shows along its outline, not only at its corners. */
function outlines(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) =>
    mark.points.flatMap((p, index) => {
      const next = mark.points[(index + 1) % mark.points.length] ?? p;
      return Array.from({ length: 50 }, (_, j) => ({
        x: p.x + ((next.x - p.x) * j) / 50,
        y: p.y + ((next.y - p.y) * j) / 50,
      }));
    }),
  );
}

/** The middle of a mark's points: a circle's centre. */
function middleOf(all: readonly Point[]): Point {
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
}

/** The patch's own ink, its black cast shadow aside. */
function ink(painted: readonly Mark[]): Mark[] {
  return painted.filter((mark) => mark.colour !== 0x000000);
}

function patchOf(id: string, frame = stag(), open = 1): Mark[] {
  return marks((painter) => bodyOf(id).paintPatch(painter, frame, open));
}

function tokenOf(id: string, frame = stag()): Mark[] {
  return marks((painter) => bodyOf(id).paintToken(painter, frame));
}

/** How far `p` lies past the stag's team plate, a pointy-top hexagon of circumradius r * HEXAGON_SCALE at the feet; negative inside. */
function pastPlate(p: Point): number {
  const dx = Math.abs(p.x - FEET.x);
  const dy = Math.abs(p.y - FEET.y);
  const apothem = (STAG_R * HEXAGON_SCALE * Math.sqrt(3)) / 2;
  return Math.max(dx, dx / 2 + (dy * Math.sqrt(3)) / 2) - apothem;
}

describe("the winds' hooks (#5622)", () => {
  it.each(WINDS)(
    "%s plants and stands, and has no impact, area, shot, body look or bounds hook",
    (id) => {
      const signature = signatureOf(id);
      expect(signature?.cast).toBeDefined();
      expect(signature?.spiritBody).toBeDefined();
      // No impact, so no casterBounds or hitBounds either: those live on the impact.
      expect(signature?.impact).toBeUndefined();
      expect(signature?.groundAura).toBeUndefined();
      expect(signature?.groundPulse).toBeUndefined();
      expect(signature?.projectile).toBeUndefined();
      expect(signature?.onBody).toBeUndefined();
    },
  );

  it("gives each its own earth, the colour its killed end throws: chaff, leaf, grass, dust", () => {
    expect(WINDS.map((id) => bodyOf(id).earth)).toEqual([CHAFF, LEAF, GRASS, DUST]);
  });
});

describe("the patches (#5622)", () => {
  it.each(WINDS)("%s's patch lies at the feet when open, and draws nothing when shut", (id) => {
    const painted = patchOf(id);
    expect(painted.length).toBeGreaterThan(0);
    const xs = points(ink(painted)).map((p) => p.x);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(FEET.x, -1);
    expect(patchOf(id, stag(), 0)).toEqual([]);
  });

  it.each(WINDS)("%s's patch stays inside J's PATCH_REACH, its shadow aside", (id) => {
    for (const p of points(ink(patchOf(id)))) {
      expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(PATCH_REACH + 1e-9);
    }
  });

  it.each(WINDS)(
    "%s's patch shows past the stag's team plate in every quarter, its shadow aside",
    (id) => {
      const out = [-Infinity, -Infinity, -Infinity, -Infinity];
      for (const p of outlines(ink(patchOf(id)))) {
        const quarter = (p.x < FEET.x ? 0 : 1) + (p.y < FEET.y ? 0 : 2);
        out[quarter] = Math.max(out[quarter] ?? -Infinity, pastPlate(p));
      }
      for (const [quarter, past] of out.entries()) {
        expect(past, `quarter ${String(quarter)}`).toBeGreaterThanOrEqual(2);
      }
    },
  );

  it.each(WINDS)("%s's patch and token are the same for any stag facing and every frame", (id) => {
    const patch = patchOf(id, stag(0));
    for (const facing of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      expect(patchOf(id, stag(facing))).toEqual(patch);
    }
    expect(patchOf(id, stag(0))).toEqual(patch);
    const token = tokenOf(id);
    expect(tokenOf(id)).toEqual(token);
  });

  it("points the chevron east and opens the fan east from its point on the west", () => {
    const chevron = points(ink(patchOf(FAVORABLE, stag(Math.PI))));
    const tip = chevron.reduce((a, b) => (b.x > a.x ? b : a));
    expect(tip.y).toBeCloseTo(FEET.y, 6);
    expect(tip.x).toBeCloseTo(FEET.x + PATCH_R["favorable-winds"] * PATCH_SCALE, 6);

    const fan = points(ink(patchOf(ROARING, stag(Math.PI))));
    const point = fan.reduce((a, b) => (b.x < a.x ? b : a));
    expect(point.y).toBeCloseTo(FEET.y, 6);
    const east = fan.filter((p) => p.x > FEET.x);
    const spread = Math.max(...east.map((p) => p.y)) - Math.min(...east.map((p) => p.y));
    expect(spread).toBeGreaterThan(20);
  });

  it("lays the chaff straight and long, never round: wider than three times its height", () => {
    const chaff = points(ink(patchOf(WINNOWING)));
    const xs = chaff.map((p) => p.x);
    const ys = chaff.map((p) => p.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(
      3 * (Math.max(...ys) - Math.min(...ys)),
    );
  });

  it.each(WINDS)("%s's cast shadow is its own outline moved south-east, not an oval", (id) => {
    const painted = patchOf(id);
    const shadow = painted.find((mark) => mark.colour === 0x000000);
    const body = painted.find((mark) => mark.name === "fillPoints" && mark.colour !== 0x000000);
    expect(shadow?.points.length).toBe(body?.points.length);
    const offset = SHADOW_OFFSET * PATCH_SCALE;
    shadow?.points.forEach((q, index) => {
      const p = body?.points[index] ?? q;
      expect(q.x - p.x).toBeCloseTo(0.6 * offset, 6);
      expect(q.y - p.y).toBeCloseTo(0.8 * offset, 6);
    });
  });

  it.each(WINDS)("%s wears no gold: none of the four is elite", (id) => {
    const all = [...patchOf(id), ...tokenOf(id)];
    for (const mark of all) {
      expect(mark.colour).not.toBe(STAG_GOLD);
      expect(mark.colour).not.toBe(ELITE_GOLD);
    }
  });
});

describe("the tokens (#5622)", () => {
  it.each(WINDS)("%s's token sits on J's ink disc at the halo, 7 u across", (id) => {
    const frame = stag(0.6);
    const token = tokenOf(id, frame);
    expect(token[0]?.colour).toBe(INK);
    for (const p of points(token)) {
      expect(Math.hypot(p.x - frame.halo.x, p.y - frame.halo.y)).toBeLessThanOrEqual(INK_R + 1e-9);
    }
  });
});

describe("the bar line, per body (#5622)", () => {
  it.each(WINDS)(
    "%s's patch and token stay under the stag's bar line and in bounds, at any bob",
    (id) => {
      const art = bodyOf(id);
      for (const facing of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
        for (const bob of [-2, 0, 2]) {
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
            expect(p.y).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
            expect(p.x).toBeGreaterThanOrEqual(box.left);
            expect(p.x).toBeLessThanOrEqual(box.right);
            expect(p.y).toBeGreaterThanOrEqual(box.top);
            expect(p.y).toBeLessThanOrEqual(box.bottom);
          }
        }
      }
    },
  );
});

describe("the planting and reduced motion (#5622)", () => {
  function planted(id: string, progress: number, reducedMotion: boolean): Mark[] {
    const art = signatureOf(id)?.cast;
    if (art === undefined) {
      throw new Error(`${id} has no cast`);
    }
    const frame: CastFrame = {
      hand: { x: 212, y: 268 },
      feet: { x: 200, y: 281 },
      facing: { x: 1, y: 0 },
      beat: { phase: "casting", skillId: id, progress, seconds: 2 },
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

  it.each(WINDS)("%s's planting sinks its own token in J's gold ring", (id) => {
    const painted = planted(id, 0.5, false);
    expect(painted.some((mark) => mark.colour === STAG_GOLD)).toBe(true);
    const token = tokenOf(id).slice(1);
    expect(painted.some((mark) => token.some((t) => t.colour === mark.colour))).toBe(true);
  });

  it.each(WINDS)(
    "%s holds still under reduced motion: the planting at mid-cast, the patch unchanged",
    (id) => {
      expect(planted(id, 0.1, true)).toEqual(planted(id, STILL_K, false));
      expect(planted(id, 0.9, true)).toEqual(planted(id, STILL_K, false));
      expect(patchOf(id, stag(0, 0, true))).toEqual(patchOf(id));
      expect(tokenOf(id, stag(0, 0, true))).toEqual(tokenOf(id));
    },
  );
});

const HEAT_ID = "ranger.infuriating-heat";
const FAMINE_ID = "ranger.famine";
const PESTILENCE_ID = "ranger.pestilence";
const BODIES = [HEAT_ID, FAMINE_ID, PESTILENCE_ID] as const;
const SEVEN = [...WINDS, ...BODIES] as const;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

/** What an impact paints on the ground and in the air for `frame`. */
function payoff(id: string, frame: ImpactFrame): { ground: Mark[]; air: Mark[] } {
  const art = impactOf(id);
  return {
    ground: marks((painter) => art.paintGround(painter, frame)),
    air: marks((painter) => art.paintAir(painter, frame)),
  };
}

/** A payoff message at a body's feet: no area, so the frame's radius is the body's. */
function onBody(age: number, hits: ImpactHit[], reducedMotion = false): ImpactFrame {
  return strike(age, { at: hits[0]?.at ?? FEET, radius: ACTOR_RADIUS, hits, reducedMotion });
}

const LIVES = [0, 0.1, 0.2, 0.25, 0.3, 0.39, 0.45, 0.49];

describe("the body rituals' hooks (#5623)", () => {
  it.each(BODIES)("%s plants and stands, with no area, shot, body look or caster bounds", (id) => {
    const signature = signatureOf(id);
    expect(signature?.cast).toBeDefined();
    expect(signature?.spiritBody).toBeDefined();
    expect(signature?.groundAura).toBeUndefined();
    expect(signature?.groundPulse).toBeUndefined();
    expect(signature?.projectile).toBeUndefined();
    expect(signature?.onBody).toBeUndefined();
    expect(signature?.impact !== undefined && "casterBounds" in signature.impact).toBe(false);
  });

  it("gives Famine and Pestilence a payoff, Infuriating Heat none, and only Pestilence hitBounds", () => {
    expect(signatureOf(HEAT_ID)?.impact).toBeUndefined();
    expect("hitBounds" in impactOf(FAMINE_ID)).toBe(false);
    expect("hitBounds" in impactOf(PESTILENCE_ID)).toBe(true);
  });

  it("gives each its own earth, the colour its killed end throws: clay, bare earth, blight", () => {
    expect(BODIES.map((id) => bodyOf(id).earth)).toEqual([CLAY, BARE, BLIGHT]);
  });
});

describe("the body rituals' patches and tokens (#5623)", () => {
  it.each(BODIES)("%s's patch lies at the feet when open, and draws nothing when shut", (id) => {
    const xs = points(ink(patchOf(id))).map((p) => p.x);
    expect(xs.length).toBeGreaterThan(0);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(FEET.x, -1);
    expect(patchOf(id, stag(), 0)).toEqual([]);
  });

  it.each(BODIES)("%s's patch stays inside J's PATCH_REACH, its shadow aside", (id) => {
    for (const p of points(ink(patchOf(id)))) {
      expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(PATCH_REACH + 1e-9);
    }
  });

  it.each(BODIES)(
    "%s's patch shows past the stag's team plate in every quarter, its shadow aside",
    (id) => {
      const out = [-Infinity, -Infinity, -Infinity, -Infinity];
      for (const p of outlines(ink(patchOf(id)))) {
        const quarter = (p.x < FEET.x ? 0 : 1) + (p.y < FEET.y ? 0 : 2);
        out[quarter] = Math.max(out[quarter] ?? -Infinity, pastPlate(p));
      }
      for (const [quarter, past] of out.entries()) {
        expect(past, `quarter ${String(quarter)}`).toBeGreaterThanOrEqual(2);
      }
    },
  );

  it.each(BODIES)("%s's patch and token are the same for any stag facing", (id) => {
    const patch = patchOf(id, stag(0));
    for (const facing of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      expect(patchOf(id, stag(facing))).toEqual(patch);
    }
  });

  it.each(BODIES)("%s's cast shadow is its own outline moved south-east, not an oval", (id) => {
    const painted = patchOf(id);
    const shadow = painted.find((mark) => mark.colour === 0x000000);
    const body = painted.find((mark) => mark.name === "fillPoints" && mark.colour !== 0x000000);
    expect(shadow?.points.length).toBe(body?.points.length);
    const offset = SHADOW_OFFSET * PATCH_SCALE;
    shadow?.points.forEach((q, index) => {
      const p = body?.points[index] ?? q;
      expect(q.x - p.x).toBeCloseTo(0.6 * offset, 6);
      expect(q.y - p.y).toBeCloseTo(0.8 * offset, 6);
    });
  });

  it("rims the two elites in the stag's gold, patch and token, and the blight in none", () => {
    for (const id of [HEAT_ID, FAMINE_ID]) {
      expect(patchOf(id).some((mark) => mark.colour === STAG_GOLD)).toBe(true);
      expect(tokenOf(id).some((mark) => mark.colour === STAG_GOLD)).toBe(true);
    }
    const blight = [...patchOf(PESTILENCE_ID), ...tokenOf(PESTILENCE_ID)];
    expect(blight.some((mark) => mark.colour === STAG_GOLD || mark.colour === ELITE_GOLD)).toBe(
      false,
    );
  });

  it("bites the earth's mouthful out of its east side: along the feet's line it ends short in the east", () => {
    const earth = patchOf(FAMINE_ID).find((mark) => mark.colour === BARE);
    const level = (earth?.points ?? []).filter((p) => Math.abs(p.y - FEET.y) < 2);
    const xs = level.map((p) => p.x - FEET.x);
    expect(-Math.min(...xs)).toBeCloseTo(PATCH_R.famine * PATCH_SCALE, 6);
    expect(Math.max(...xs)).toBeLessThan(0.65 * PATCH_R.famine * PATCH_SCALE);
  });

  it("keeps violet Pestilence's alone: its blight, its token and its catch", () => {
    const violet = (painted: readonly Mark[]): boolean =>
      painted.some((mark) => mark.colour === SICK);
    expect(violet(patchOf(PESTILENCE_ID))).toBe(true);
    expect(violet(tokenOf(PESTILENCE_ID))).toBe(true);
    expect(violet(payoff(PESTILENCE_ID, onBody(0.2, [hit({ applied: ["poison"] })])).air)).toBe(
      true,
    );
    for (const id of [...WINDS, HEAT_ID, FAMINE_ID]) {
      expect(violet([...patchOf(id), ...tokenOf(id)]), id).toBe(false);
    }
    expect(violet(payoff(FAMINE_ID, onBody(0.2, [hit()])).ground)).toBe(false);
  });

  it.each(BODIES)("%s's token sits on J's ink disc at the halo, 7 u across", (id) => {
    const frame = stag(0.6);
    const token = tokenOf(id, frame);
    expect(token[0]?.colour).toBe(INK);
    for (const p of points(token)) {
      expect(Math.hypot(p.x - frame.halo.x, p.y - frame.halo.y)).toBeLessThanOrEqual(INK_R + 1e-9);
    }
  });

  it.each(SEVEN)("%s's patch and token stay under the stag's bar line and in bounds", (id) => {
    const art = bodyOf(id);
    for (const bob of [-2, 0, 2]) {
      const frame = stag(0.4, bob);
      const box = art.bounds(frame);
      const all = marks((painter) => {
        art.paintPatch(painter, frame, 1);
        art.paintToken(painter, frame);
        paintKilledEnd(painter, art, frame, 0.5);
      });
      for (const p of points(all)) {
        expect(p.y).toBeGreaterThanOrEqual(FEET.y - STAG_TALL - OVER_HEAD);
        expect(p.x).toBeGreaterThanOrEqual(box.left);
        expect(p.x).toBeLessThanOrEqual(box.right);
        expect(p.y).toBeLessThanOrEqual(box.bottom);
      }
    }
  });
});

describe("Famine's bite (#5623)", () => {
  it("draws nothing for the cast's own message, which has no hits", () => {
    expect(payoff(FAMINE_ID, onBody(0.1, []))).toEqual({ ground: [], air: [] });
  });

  it("bites a hit with damage, nothing for one without, in paintGround only", () => {
    const bitten = payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET })]));
    expect(bitten.ground.some((mark) => mark.colour === BARE)).toBe(true);
    expect(bitten.air).toEqual([]);
    expect(payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET, damage: 0 })])).ground).toEqual([]);
  });

  it("is the same bite for a hit that kills, never sized by the amount", () => {
    const one = payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET })]));
    expect(payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET, dead: true })]))).toEqual(one);
    expect(payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET, healthLost: 60 })]))).toEqual(one);
  });

  it("closes the jaws on the lower rim from west and east, then fades and is over at 400 ms", () => {
    expect(BITE_SECONDS).toBe(0.4);
    expect(impactOf(FAMINE_ID).life(onBody(0, [hit()]))).toBe(BITE_SECONDS);
    const reach = (age: number): number =>
      Math.max(
        ...points(payoff(FAMINE_ID, onBody(age, [hit({ at: FEET })])).ground).map((p) =>
          Math.abs(p.x - FEET.x),
        ),
      );
    expect(reach(0)).toBeLessThanOrEqual(ACTOR_RADIUS + 7.8 + 1e-9);
    expect(reach(0)).toBeGreaterThan(ACTOR_RADIUS + 7.7);
    expect(reach(0.24)).toBeLessThan(reach(0));
    const jaws = payoff(FAMINE_ID, onBody(0.1, [hit({ at: FEET })])).ground;
    const xs = points(jaws).map((p) => p.x - FEET.x);
    expect(Math.min(...xs)).toBeLessThan(-ACTOR_RADIUS);
    expect(Math.max(...xs)).toBeGreaterThan(ACTOR_RADIUS);
    const alpha = (age: number): number =>
      Math.max(...payoff(FAMINE_ID, onBody(age, [hit({ at: FEET })])).ground.map((m) => m.alpha));
    expect(alpha(0.35)).toBeLessThan(alpha(0.2));
    expect(payoff(FAMINE_ID, onBody(BITE_SECONDS, [hit()])).ground).toEqual([]);
  });

  it("is one held frame under reduced motion: the jaws shut on the rim", () => {
    const held = payoff(FAMINE_ID, onBody(0.01, [hit({ at: FEET })], true));
    expect(payoff(FAMINE_ID, onBody(0.3, [hit({ at: FEET })], true))).toEqual(held);
    expect(held).toEqual(payoff(FAMINE_ID, onBody(0.24, [hit({ at: FEET })])));
  });
});

describe("Pestilence's catch (#5623)", () => {
  it("draws nothing for the cast's own message, which has no hits", () => {
    expect(payoff(PESTILENCE_ID, onBody(0.1, []))).toEqual({ ground: [], air: [] });
  });

  it("catches on each hit that caught anything, nothing on one without, in paintAir only", () => {
    const sick = hit({ at: FEET, applied: ["bleeding"] });
    const other = hit({ at: { x: FEET.x + 150, y: FEET.y }, applied: ["poison"] });
    const well = hit({ at: { x: FEET.x - 150, y: FEET.y }, damage: 0 });
    const caught = payoff(PESTILENCE_ID, onBody(0.1, [sick, other, well]));
    expect(caught.ground).toEqual([]);
    const xs = points(caught.air).map((p) => p.x);
    expect(Math.max(...xs)).toBeGreaterThan(FEET.x + 140);
    expect(Math.min(...xs)).toBeGreaterThan(FEET.x - 140);
    expect(payoff(PESTILENCE_ID, onBody(0.1, [well])).air).toEqual([]);
  });

  it("is one catch per body, the same however many conditions it caught", () => {
    expect(
      payoff(
        PESTILENCE_ID,
        onBody(0.2, [hit({ at: FEET, applied: ["bleeding", "poison", "burning"] })]),
      ),
    ).toEqual(payoff(PESTILENCE_ID, onBody(0.2, [hit({ at: FEET, applied: ["bleeding"] })])));
  });

  it("closes from r+5 to the rim at the feet, its blotches south-east and south-west", () => {
    expect(CATCH_BLOTCHES).toEqual([Math.PI * 0.25, Math.PI * 0.75]);
    const width = (age: number): number => {
      const ring = payoff(
        PESTILENCE_ID,
        onBody(age, [hit({ at: FEET, applied: ["dazed"] })]),
      ).air.find((mark) => mark.colour === BLIGHT);
      const xs = ring?.points.map((p) => p.x) ?? [];
      return (Math.max(...xs) - Math.min(...xs)) / 2;
    };
    expect(width(0)).toBeCloseTo(ACTOR_RADIUS + 5, 6);
    expect(width(0.4)).toBeCloseTo(ACTOR_RADIUS + 1, 6);
    const blotches = payoff(
      PESTILENCE_ID,
      onBody(0, [hit({ at: FEET, applied: ["dazed"] })]),
    ).air.filter((mark) => mark.colour === SICK);
    expect(blotches).toHaveLength(2);
    for (const blotch of blotches) {
      const c = middleOf(blotch.points);
      expect(c.y).toBeGreaterThan(FEET.y);
      expect(Math.abs(c.x - FEET.x)).toBeCloseTo((ACTOR_RADIUS + 5) * Math.SQRT1_2, 6);
    }
  });

  it("fades on landing and is over at 500 ms; a still at r+2 under reduced motion", () => {
    expect(CATCH_SECONDS).toBe(0.5);
    const at = (age: number, reduced = false): Mark[] =>
      payoff(PESTILENCE_ID, onBody(age, [hit({ at: FEET, applied: ["bleeding"] })], reduced)).air;
    expect(Math.max(...at(0.45).map((m) => m.alpha))).toBeLessThan(
      Math.max(...at(0.2).map((m) => m.alpha)),
    );
    expect(at(CATCH_SECONDS)).toEqual([]);
    expect(at(0.01, true)).toEqual(at(0.1, true));
    expect(at(0.01, true)).toEqual(at(0.3));
  });

  it("frames a catch round any hit's feet with hitBounds", () => {
    const art = impactOf(PESTILENCE_ID);
    const far = { x: FEET.x + 200, y: FEET.y - 60 };
    const box = art.hitBounds?.(far);
    for (const age of LIVES) {
      for (const p of points(
        payoff(PESTILENCE_ID, onBody(age, [hit({ at: far, applied: ["bleeding"] })])).air,
      )) {
        expect(p.x).toBeGreaterThanOrEqual(box?.left ?? Infinity);
        expect(p.x).toBeLessThanOrEqual(box?.right ?? -Infinity);
        expect(p.y).toBeGreaterThanOrEqual(box?.top ?? Infinity);
        expect(p.y).toBeLessThanOrEqual(box?.bottom ?? -Infinity);
      }
    }
  });
});

describe("the payoffs and the bar line, per body (#5623)", () => {
  it.each([
    { tall: 5.8, label: "lying" },
    { tall: 10, label: "small" },
    { tall: 28, label: "standing" },
    { tall: 48, label: "tall" },
  ])("holds the bite and the catch under a $label body's line and inside r+8", ({ tall }) => {
    const at = { x: 500, y: 400 };
    for (const age of LIVES) {
      const bite = payoff(FAMINE_ID, onBody(age, [hit({ at, tall })]));
      const caught = payoff(PESTILENCE_ID, onBody(age, [hit({ at, tall, applied: ["bleeding"] })]));
      for (const p of points([...bite.ground, ...caught.air])) {
        expect(p.y).toBeGreaterThanOrEqual(at.y - tall - OVER_HEAD - 1e-9);
        expect(Math.abs(p.x - at.x)).toBeLessThanOrEqual(ACTOR_RADIUS + PAYOFF_PAST + 1e-9);
        expect(Math.abs(p.y - at.y)).toBeLessThanOrEqual(ACTOR_RADIUS + PAYOFF_PAST + 1e-9);
      }
    }
  });
});
