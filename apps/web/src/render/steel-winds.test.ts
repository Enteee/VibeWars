import { describe, expect, it } from "vitest";
import { HEXAGON_SCALE } from "./creature-shape.js";
import {
  signatureOf,
  type CastFrame,
  type Point,
  type SpiritBodyArt,
  type SpiritBodyFrame,
} from "./skill-signatures.js";
import { marks, type Mark } from "./signatures/test-support.js";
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
import { CHAFF, DUST, GRASS, LEAF, PATCH_R } from "./steel-winds.js";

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
