import { describe, expect, it } from "vitest";
import { VIEW_SQUASH } from "./camera.js";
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
import {
  HOOF,
  PATCH_R,
  PRESS,
  RUNNER,
  SLATE_LIT,
  STONE,
  STONE_LIT,
  TURF,
  TURF_LIT,
  VINE,
} from "./steel-seasons.js";
import { ELITE_GOLD } from "./steel-vocab.js";

const FERTILE = "ranger.fertile-season";
const SYMBIOSIS = "ranger.symbiosis";
const ENERGIZING = "ranger.energizing-wind";
const PRIMAL = "ranger.primal-echoes";
const SEASONS = [FERTILE, SYMBIOSIS, ENERGIZING, PRIMAL] as const;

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

/** The middle of the patch's own ink, its shadow aside. */
function centreOf(id: string, frame = stag()): Point {
  return middleOf(points(ink(patchOf(id, frame))));
}

describe("the seasons' hooks (#5631)", () => {
  it.each(SEASONS)(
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

  it("gives each its own earth, the colour its killed end throws: turf, vine, stone, slate", () => {
    expect(SEASONS.map((id) => bodyOf(id).earth)).toEqual([TURF_LIT, VINE, STONE_LIT, SLATE_LIT]);
  });
});

describe("the patches (#5631)", () => {
  it.each(SEASONS)("%s's patch lies at the feet when open, and draws nothing when shut", (id) => {
    const painted = patchOf(id);
    expect(painted.length).toBeGreaterThan(0);
    expect(centreOf(id).x).toBeCloseTo(FEET.x, -1);
    expect(centreOf(id).y).toBeCloseTo(FEET.y, -1);
    expect(patchOf(id, stag(), 0)).toEqual([]);
  });

  it.each(SEASONS)(
    "%s's patch stays inside its PATCH_R, squashed, and J's PATCH_REACH, its shadow aside",
    (id) => {
      const reach = PATCH_R[id.replace("ranger.", "") as keyof typeof PATCH_R] * PATCH_SCALE;
      for (const p of points(ink(patchOf(id)))) {
        // The knot's loops and the horseshoe's stones are drawn about their centres, a stroke or a stone's width past it.
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(
          reach + 1.5 * PATCH_SCALE,
        );
        expect(Math.hypot(p.x - FEET.x, p.y - FEET.y)).toBeLessThanOrEqual(PATCH_REACH + 1e-9);
      }
    },
  );

  it.each(SEASONS)(
    "%s's patch shows past the stag's team plate in every quarter, its shadow aside",
    (id) => {
      const out = [-Infinity, -Infinity, -Infinity, -Infinity];
      for (const p of outlines(ink(patchOf(id)))) {
        const quarter = (p.x < FEET.x ? 0 : 1) + (p.y < FEET.y ? 0 : 2);
        out[quarter] = Math.max(out[quarter] ?? -Infinity, pastPlate(p));
      }
      // The leaf lies north-east as the study lays it: its narrow north-west flank shows 1 px past.
      const least = id === FERTILE ? 1 : 2;
      for (const [quarter, past] of out.entries()) {
        expect(past, `quarter ${String(quarter)}`).toBeGreaterThanOrEqual(least);
      }
    },
  );

  it.each(SEASONS)("%s's patch and token are the same for any stag facing", (id) => {
    const patch = patchOf(id, stag(0));
    const token = tokenOf(id, stag(0));
    for (const facing of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      expect(patchOf(id, stag(facing))).toEqual(patch);
      const turned = stag(facing);
      // The token moves with the halo, and only moves.
      const moved = points(tokenOf(id, turned));
      const dx = turned.halo.x - stag(0).halo.x;
      const dy = turned.halo.y - stag(0).halo.y;
      points(token).forEach((p, index) => {
        expect(moved[index]?.x).toBeCloseTo(p.x + dx, 6);
        expect(moved[index]?.y).toBeCloseTo(p.y + dy, 6);
      });
    }
  });

  it("lays the leaf north-east, its far point up and to the east of the feet, whatever the facing", () => {
    for (const facing of [0, Math.PI]) {
      const leaf = ink(patchOf(FERTILE, stag(facing))).find((mark) => mark.colour === TURF);
      const tip = (leaf?.points ?? []).reduce((a, b) => (b.x > a.x ? b : a), FEET);
      expect(tip.x).toBeGreaterThan(FEET.x + 10);
      expect(tip.y).toBeLessThan(FEET.y - 5);
    }
  });

  it("presses a cloven hoofprint in the leaf: two dark kidneys either side of the midrib", () => {
    const hooves = patchOf(FERTILE).filter((mark) => mark.colour === HOOF);
    expect(hooves).toHaveLength(2);
    const [west, east] = hooves.map((mark) => middleOf(mark.points).x);
    expect(west).toBeLessThan(FEET.x);
    expect(east).toBeGreaterThan(FEET.x);
  });

  it("links a green loop on the west through a tan one on the east", () => {
    const painted = patchOf(SYMBIOSIS);
    const green = painted.filter((mark) => mark.colour === VINE);
    const tan = painted.filter((mark) => mark.colour === RUNNER);
    expect(green.length).toBeGreaterThan(0);
    expect(tan).toHaveLength(1);
    const [loop] = green;
    expect(middleOf(loop?.points ?? []).x).toBeLessThan(FEET.x);
    expect(middleOf(tan[0]?.points ?? []).x).toBeGreaterThan(FEET.x);
    // The two loops overlap: the west loop's east edge lies past the east loop's west edge.
    const westEdge = Math.max(...(loop?.points ?? []).map((p) => p.x));
    const eastEdge = Math.min(...(tan[0]?.points ?? []).map((p) => p.x));
    expect(westEdge).toBeGreaterThan(eastEdge);
    // Linked: a green mark painted after the tan runner passes over it at the upper crossing,
    // x = 0 in the knot's own frame (turned -0.25 rad), north of the feet.
    const tanAt = painted.findIndex((mark) => mark.colour === RUNNER);
    const over = painted.slice(tanAt + 1).filter((mark) => mark.colour === VINE);
    expect(over).toHaveLength(1);
    const arc = over[0]?.points ?? [];
    const crossing = arc[Math.floor(arc.length / 2)] ?? FEET;
    const dx = crossing.x - FEET.x;
    const dy = (crossing.y - FEET.y) / VIEW_SQUASH;
    expect(Math.abs(dx * Math.cos(-0.25) + dy * Math.sin(-0.25))).toBeLessThan(1);
    expect(crossing.y).toBeLessThan(FEET.y);
  });

  it("opens the horseshoe east for any stag facing: seven stones, none due east of the feet", () => {
    for (const facing of [0, Math.PI, Math.PI / 2]) {
      const stones = patchOf(ENERGIZING, stag(facing)).filter((mark) => mark.colour === STONE);
      expect(stones).toHaveLength(7);
      const centres = stones.map((mark) => middleOf(mark.points));
      // The U's bottom stone lies due west; the gap is on the east.
      const west = centres.reduce((a, b) => (b.x < a.x ? b : a));
      expect(west.y).toBeCloseTo(FEET.y, 6);
      for (const c of centres) {
        const a = Math.atan2((c.y - FEET.y) / VIEW_SQUASH, c.x - FEET.x);
        expect(Math.abs(a)).toBeGreaterThan(Math.PI / 4);
      }
    }
  });

  it("presses one dark ring in the seal-stone, at the feet", () => {
    const press = patchOf(PRIMAL).filter((mark) => mark.colour === PRESS);
    expect(press.length).toBeGreaterThan(0);
    for (const mark of press) {
      expect(middleOf(mark.points).x).toBeCloseTo(FEET.x, 6);
      expect(middleOf(mark.points).y).toBeCloseTo(FEET.y, 6);
    }
  });

  it.each([FERTILE, PRIMAL])(
    "%s's cast shadow is its own outline moved south-east, not an oval",
    (id) => {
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
    },
  );

  it.each([SYMBIOSIS, ENERGIZING])("%s casts a south-east shadow of each loop or stone", (id) => {
    const shadows = patchOf(id).filter((mark) => mark.colour === 0x000000);
    expect(shadows.length).toBe(id === SYMBIOSIS ? 2 : 7);
  });

  it.each(SEASONS)("%s wears no gold: none of the four is elite", (id) => {
    const all = [...patchOf(id), ...tokenOf(id)];
    for (const mark of all) {
      expect(mark.colour).not.toBe(STAG_GOLD);
      expect(mark.colour).not.toBe(ELITE_GOLD);
    }
  });
});

describe("the tokens (#5631)", () => {
  it.each(SEASONS)("%s's token sits on J's ink disc at the halo, 7 u across", (id) => {
    const frame = stag(0.6);
    const token = tokenOf(id, frame);
    expect(token[0]?.colour).toBe(INK);
    expect(token.length).toBeGreaterThan(1);
    for (const p of points(token)) {
      expect(Math.hypot(p.x - frame.halo.x, p.y - frame.halo.y)).toBeLessThanOrEqual(INK_R + 1e-9);
    }
  });
});

describe("the bar line, per body (#5631)", () => {
  it.each(SEASONS)(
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
describe("the planting and reduced motion (#5631)", () => {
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

  it.each(SEASONS)("%s's planting sinks its own token in J's gold ring", (id) => {
    const painted = planted(id, 0.5, false);
    expect(painted.some((mark) => mark.colour === STAG_GOLD)).toBe(true);
    const token = tokenOf(id).slice(1);
    expect(painted.some((mark) => token.some((t) => t.colour === mark.colour))).toBe(true);
  });

  it.each(SEASONS)(
    "%s holds still under reduced motion: the planting at mid-cast, the patch unchanged",
    (id) => {
      expect(planted(id, 0.1, true)).toEqual(planted(id, STILL_K, false));
      expect(planted(id, 0.9, true)).toEqual(planted(id, STILL_K, false));
      expect(patchOf(id, stag(0, 0, true))).toEqual(patchOf(id));
      expect(tokenOf(id, stag(0, 0, true))).toEqual(tokenOf(id));
    },
  );
});
