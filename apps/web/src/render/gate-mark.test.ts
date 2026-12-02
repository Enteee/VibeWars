import { describe, expect, it } from "vitest";

import {
  arenaPalette,
  GATE_DOOR_LOOK,
  GATE_PORTCULLIS_LOOK,
  SHRINE_DOOR_LOOK,
} from "./arena-palette.js";
import { BODY_EDGE, teamColour, type RenderableShape } from "./arena-snapshot.js";
import type { Team } from "./flag-objects.js";
import {
  doorPalette,
  drawbridgeLanding,
  GATE_ART,
  gateCentre,
  gatePalette,
  observeGate,
  openLeaves,
  paintGateTeamMark,
  paintPlate,
  type GateArt,
  type GateFrame,
  type GatePainter,
  type PlatePainter,
} from "./gate-mark.js";

/** A line drawn, in its layer's coordinates: `lift` is how far up it was translated. */
interface Segment {
  readonly from: { readonly x: number; readonly y: number };
  readonly to: { readonly x: number; readonly y: number };
  readonly lift: number;
  readonly colour: number;
}

interface Drawn {
  readonly fills: {
    readonly shape: RenderableShape;
    readonly colour: number;
    readonly alpha: number;
  }[];
  readonly columns: { readonly height: number; readonly colour: number }[];
  readonly strokes: RenderableShape[];
  readonly lines: number;
  readonly segments: readonly Segment[];
}

function draw(art: GateArt, wall: RenderableShape, frame: GateFrame): Drawn {
  let fill = { colour: 0, alpha: 0 };
  let stroke = 0;
  let lift = 0;
  const saved: number[] = [];
  const fills: Drawn["fills"] = [];
  const columns: Drawn["columns"] = [];
  const strokes: RenderableShape[] = [];
  const segments: Segment[] = [];
  const painter: GatePainter = {
    save: () => saved.push(lift),
    restore: () => {
      lift = saved.pop() ?? 0;
    },
    translateCanvas: (_, y) => {
      lift -= y;
    },
    fillStyle: (colour, alpha) => {
      fill = { colour, alpha };
    },
    lineStyle: (_, colour) => {
      stroke = colour;
    },
    fillShape: (shape) => fills.push({ shape, ...fill }),
    strokeShape: (shape) => strokes.push(shape),
    fillColumn: (_, height, colour) => columns.push({ height, colour }),
    lineBetween: (x1, y1, x2, y2) => {
      segments.push({ from: { x: x1, y: y1 }, to: { x: x2, y: y2 }, lift, colour: stroke });
    },
  };
  art(painter, wall, frame);
  return { fills, columns, strokes, lines: segments.length, segments };
}

const DOOR: RenderableShape = { kind: "rect", x: 244, y: 680, width: 16, height: 80 };
const FRAME: GateFrame = {
  height: 28,
  line: 1,
  palette: doorPalette(arenaPalette({ layerCount: 3, biome: "hall", ascentAct: null })),
  fold: 1,
};

describe("gate doors (#3061, #3053)", () => {
  it("draws a shut door as an oak box over its wall, framed, with a brass knob", () => {
    const shut = draw(GATE_ART.shut.door, DOOR, FRAME);
    expect(shut.fills[0]).toEqual({ shape: DOOR, colour: GATE_DOOR_LOOK.body, alpha: 1 });
    expect(shut.fills[1]?.colour).toBe(GATE_DOOR_LOOK.knob);
    expect(shut.columns).toEqual([{ height: 28, colour: GATE_DOOR_LOOK.face }]);
    expect(shut.strokes).toEqual([DOOR]);
    // Its seam, its bands on top and round the face, and its lit south edge.
    expect(shut.lines).toBeGreaterThan(3);
  });

  it("draws a shut door flat, without a front face, on a one-layer map", () => {
    const flat = draw(GATE_ART.shut.door, DOOR, { ...FRAME, height: 0 });
    expect(flat.columns).toEqual([]);
    expect(flat.fills[0]?.shape).toEqual(DOOR);
  });

  it("swings an open door's leaves aside: a dark sill where it closes, a leaf beyond each end", () => {
    const open = draw(GATE_ART.open.door, DOOR, FRAME);
    expect(open.fills[0]).toEqual({ shape: DOOR, colour: GATE_DOOR_LOOK.sill, alpha: 0.55 });
    expect(open.strokes).not.toContainEqual(DOOR);
    const leaves = openLeaves(DOOR);
    expect(leaves).toHaveLength(2);
    expect(open.columns).toHaveLength(2);
    for (const leaf of leaves) {
      if (leaf.kind !== "rect") {
        throw new Error("a rect door's leaves are rects");
      }
      // Off the gap, so the way through is clear.
      expect(leaf.y + leaf.height <= DOOR.y || leaf.y >= DOOR.y + 80).toBe(true);
    }
    // Shut, it fills its gap; open, nothing of it stands in the gap.
    expect(open.fills.filter((fill) => fill.colour === GATE_DOOR_LOOK.body)).toHaveLength(2);
  });

  it("extrudes a polygon door, with no knob, and opens it to its sill alone", () => {
    const wedge: RenderableShape = {
      kind: "polygon",
      points: [
        { x: 0, y: 0 },
        { x: 40, y: 0 },
        { x: 20, y: 30 },
      ],
    };
    const shut = draw(GATE_ART.shut.door, wedge, FRAME);
    expect(shut.columns).toHaveLength(1);
    expect(shut.fills).toEqual([{ shape: wedge, colour: GATE_DOOR_LOOK.body, alpha: 1 }]);
    expect(openLeaves(wedge)).toEqual([]);
    expect(draw(GATE_ART.open.door, wedge, FRAME).fills).toEqual([
      { shape: wedge, colour: GATE_DOOR_LOOK.sill, alpha: 0.55 },
    ]);
  });
});

describe("portcullis and secret passage (#3068)", () => {
  const STONE: GateFrame = {
    height: 28,
    line: 1,
    palette: arenaPalette({ layerCount: 3, biome: "hall", ascentAct: null }),
    fold: 1,
  };

  it("draws a shut portcullis as the dark of its arch behind an iron grid", () => {
    const shut = draw(GATE_ART.shut.portcullis, DOOR, STONE);
    expect(shut.columns).toEqual([{ height: 28, colour: GATE_PORTCULLIS_LOOK.dark }]);
    expect(shut.fills.filter((fill) => fill.shape.kind === "rect")).toEqual([
      { shape: DOOR, colour: GATE_PORTCULLIS_LOOK.dark, alpha: 1 },
    ]);
    // Framed round its footprint, and its grid's top.
    expect(shut.strokes).toEqual([DOOR, DOOR]);
    expect(shut.lines).toBeGreaterThan(10);
  });

  it("raises an open portcullis' grid over a dark opening, nothing of it in the gap", () => {
    const open = draw(GATE_ART.open.portcullis, DOOR, STONE);
    expect(open.fills).toEqual([{ shape: DOOR, colour: GATE_PORTCULLIS_LOOK.dark, alpha: 1 }]);
    expect(open.columns).toEqual([]);
    // The gap's lit frame, and its grid hung above: the door's north end,
    // as deep as the lift.
    expect(open.strokes).toEqual([DOOR, { ...DOOR, height: 28 * 1.6 }]);
  });

  it("has no shut art for a secret passage, which is drawn as its wall, and opens it dark", () => {
    expect(Object.keys(GATE_ART.shut)).not.toContain("secret");
    const open = draw(GATE_ART.open.secret, DOOR, STONE);
    expect(open.fills).toEqual([{ shape: DOOR, colour: GATE_PORTCULLIS_LOOK.dark, alpha: 1 }]);
    expect(open.columns).toEqual([]);
  });
});

describe("a drawbridge (#4527)", () => {
  const STONE: GateFrame = {
    height: 28,
    line: 1,
    palette: arenaPalette({ layerCount: 3, biome: "volcanic", ascentAct: null }),
    fold: 1,
  };
  // The canyon's: a 48 u wall across a north-south trail, its ditch 32 u each side.
  const GAP: RenderableShape = { kind: "rect", x: 3180, y: 1960, width: 48, height: 360 };
  const DITCH: RenderableShape = { kind: "rect", x: 3148, y: 1960, width: 112, height: 360 };

  it("draws a raised one as its leaf upright over a dark ditch wider than the gap", () => {
    const shut = draw(GATE_ART.shut.drawbridge, GAP, STONE);
    expect(shut.fills[0]).toEqual({ shape: DITCH, colour: GATE_DOOR_LOOK.sill, alpha: 1 });
    expect(shut.columns).toEqual([{ height: 28, colour: STONE.palette.wallFace }]);
    // The leaf's top, a wall's height up, its gap and no wider.
    expect(shut.fills[1]).toEqual({ shape: GAP, colour: STONE.palette.wallTop, alpha: 1 });
    expect(shut.strokes).toEqual([GAP]);
    // Its chains rise above it.
    expect(shut.segments.filter(({ lift }) => lift === 0).length).toBeGreaterThan(0);
  });

  it("lays a lowered one across the whole ditch, flat, with nothing left standing", () => {
    const open = draw(GATE_ART.open.drawbridge, GAP, STONE);
    expect(open.columns).toEqual([]);
    expect(open.fills).toEqual([
      { shape: DITCH, colour: GATE_DOOR_LOOK.sill, alpha: 1 },
      { shape: DITCH, colour: STONE.palette.wallTop, alpha: 1 },
    ]);
    expect(open.strokes).toEqual([DITCH]);
  });

  it("folds one coming down: as high as it has left to fall, as far across as it has come", () => {
    const half = draw(GATE_ART.open.drawbridge, GAP, { ...STONE, fold: 0.5 });
    expect(half.columns).toEqual([{ height: 14, colour: STONE.palette.wallFace }]);
    expect(half.fills[1]).toEqual({
      shape: { kind: "rect", x: 3180, y: 1960, width: 64, height: 360 },
      colour: STONE.palette.wallTop,
      alpha: 1,
    });
  });
});

describe("the holy chamber's back door (#4554)", () => {
  const STONE: GateFrame = {
    height: 28,
    line: 1,
    palette: gatePalette(
      "shrine-door",
      arenaPalette({ layerCount: 3, biome: "volcanic", ascentAct: null }),
    ),
    fold: 1,
  };
  // The canyon's: 80 u across the chamber's back wall.
  const DOOR: RenderableShape = { kind: "rect", x: 2400, y: 2592, width: 80, height: 24 };

  it("is pale stone, not the oak of a door or a drawbridge", () => {
    expect(STONE.palette.wallTop).toBe(SHRINE_DOOR_LOOK.body);
    expect(STONE.palette.wallTop).not.toBe(GATE_DOOR_LOOK.body);
  });

  it("stands shut at wall height, its gold cross and ring on its front", () => {
    const shut = draw(GATE_ART.shut["shrine-door"], DOOR, STONE);
    expect(shut.columns).toEqual([{ height: 28, colour: STONE.palette.wallFace }]);
    expect(shut.fills).toEqual([{ shape: DOOR, colour: SHRINE_DOOR_LOOK.body, alpha: 1 }]);
    // The cross on the front face, and the ring round its middle.
    expect(
      shut.segments.filter(({ colour, lift }) => colour === SHRINE_DOOR_LOOK.gold && lift === 0),
    ).toHaveLength(2);
    expect(shut.strokes.some(({ kind }) => kind === "polygon")).toBe(true);
  });

  it("sinks: half down while opening, and once open only its dark doorway", () => {
    const half = draw(GATE_ART.open["shrine-door"], DOOR, { ...STONE, fold: 0.5 });
    expect(half.columns).toEqual([{ height: 14, colour: STONE.palette.wallFace }]);
    const open = draw(GATE_ART.open["shrine-door"], DOOR, STONE);
    expect(open.columns).toEqual([]);
    expect(open.fills).toEqual([{ shape: DOOR, colour: SHRINE_DOOR_LOOK.dark, alpha: 1 }]);
  });
});

describe("a portcullis reads up or down from its footprint, also under a cover (#3644)", () => {
  const STONE: GateFrame = {
    height: 28,
    line: 1,
    palette: arenaPalette({ layerCount: 3, biome: "hall", ascentAct: null }),
    fold: 1,
  };
  // A 14 u strip across an east-west tunnel, one longer than the open grid's
  // lift, and a wide gate across a north-south way.
  const STRIP = { kind: "rect", x: 300, y: 500, width: 14, height: 60 } as const;
  const LONG = { kind: "rect", x: 300, y: 500, width: 14, height: 110 } as const;
  const WIDE = { kind: "rect", x: 200, y: 400, width: 120, height: 14 } as const;
  type Wall = typeof STRIP | typeof LONG | typeof WIDE;
  const shapes: readonly { name: string; wall: Wall; depth: number }[] = [
    { name: "a 14 u strip", wall: STRIP, depth: STRIP.width },
    { name: "a 110 u strip", wall: LONG, depth: LONG.width },
    { name: "a wide gate", wall: WIDE, depth: WIDE.height },
  ];

  /** Its iron, drawn on its layer (not lifted) and within its footprint. */
  function ironInFootprint(drawn: Drawn, wall: Wall): readonly Segment[] {
    const inside = ({ x, y }: { x: number; y: number }): boolean =>
      x >= wall.x && x <= wall.x + wall.width && y >= wall.y && y <= wall.y + wall.height;
    return drawn.segments.filter(
      (segment) =>
        segment.colour === GATE_PORTCULLIS_LOOK.iron &&
        segment.lift === 0 &&
        inside(segment.from) &&
        inside(segment.to),
    );
  }

  /** How far across its footprint a segment reaches. */
  const reach = (segment: Segment): number =>
    Math.hypot(segment.to.x - segment.from.x, segment.to.y - segment.from.y);

  for (const { name, wall, depth } of shapes) {
    for (const height of [28, 0]) {
      it(`shut, ${name} fills its footprint with bars across it, at height ${String(height)}`, () => {
        const shut = draw(GATE_ART.shut.portcullis, wall, { ...STONE, height });
        const across = ironInFootprint(shut, wall).filter((bar) => reach(bar) === depth);
        // One at every bar, `BAR_EVERY` (6 u) apart along it.
        const along = wall.height >= wall.width ? "y" : "x";
        const length = Math.max(wall.width, wall.height);
        const count = Math.floor(length / 6);
        const at = new Set(across.map((bar) => bar.from[along]));
        for (let bar = 1; bar < count; bar += 1) {
          expect(at).toContain(wall[along] + (length * bar) / count);
        }
        // Its spiked tips, on its camera-facing edge.
        const spikes = shut.fills.filter((fill) => fill.shape.kind === "polygon");
        expect(spikes.length).toBeGreaterThan(0);
        for (const { shape } of spikes) {
          if (shape.kind !== "polygon") {
            throw new Error("a spike is a polygon");
          }
          expect(Math.max(...shape.points.map((point) => point.y))).toBe(wall.y + wall.height);
        }
      });

      it(`open, ${name} has no bars in its footprint beyond a stub, at height ${String(height)}`, () => {
        const open = draw(GATE_ART.open.portcullis, wall, { ...STONE, height });
        const iron = ironInFootprint(open, wall);
        expect(iron.length).toBeGreaterThan(0);
        for (const bar of iron) {
          expect(reach(bar)).toBeLessThanOrEqual(depth / 4);
        }
        // Nothing lifted lands back on its footprint, on a flat map either:
        // where it shows, every hung line lies on or north of the lintel.
        const lifted = open.segments.filter((segment) => segment.lift > 0);
        expect(lifted.length > 0).toBe(height > 0);
        for (const segment of lifted) {
          for (const end of [segment.from, segment.to]) {
            expect(end.y - segment.lift).toBeLessThanOrEqual(wall.y);
          }
        }
      });
    }
  }
});

interface DrawnPlate {
  fills: number[];
  strokes: number[];
  faces: number;
  /** The colours of the shapes it fills, and of their outlines. */
  shapes: number[];
  outlines: number[];
}

describe("a gate's pressure plate (#3053)", () => {
  function plate(held: boolean, team?: Team): DrawnPlate {
    const fills: number[] = [];
    const strokes: number[] = [];
    const shapes: number[] = [];
    const outlines: number[] = [];
    let fill = 0;
    let stroke = 0;
    let faces = 0;
    const painter: PlatePainter = {
      fillStyle: (colour) => {
        fills.push(colour);
        fill = colour;
        if (colour === GATE_DOOR_LOOK.plateFace) {
          faces += 1;
        }
      },
      lineStyle: (_, colour) => {
        stroke = colour;
      },
      fillEllipse: () => undefined,
      strokeEllipse: () => strokes.push(stroke),
      fillPoints: () => shapes.push(fill),
      strokePoints: () => outlines.push(stroke),
    };
    paintPlate(painter, { x: 0, y: 0 }, held, 1, team);
    return { fills, strokes, faces, shapes, outlines };
  }

  it("stands proud with a front face, and sinks flush, ringed brass, while held", () => {
    expect(plate(false).faces).toBe(1);
    expect(plate(true).faces).toBe(0);
    expect(plate(false).strokes).not.toContain(GATE_DOOR_LOOK.knob);
    expect(plate(true).strokes).toContain(GATE_DOOR_LOOK.knob);
  });

  it("wears its team's shape and colour, held or not, and a free plate neither (#4393)", () => {
    for (const held of [false, true]) {
      for (const team of ["ally", "enemy", "third"] as const) {
        const drawn = plate(held, team);
        expect(drawn.shapes).toEqual([teamColour(team)]);
        expect(drawn.outlines).toEqual([BODY_EDGE]);
        expect(drawn.strokes).toContain(teamColour(team));
        expect(drawn.strokes).not.toContain(GATE_DOOR_LOOK.knob);
      }
      expect(plate(held).shapes).toEqual([]);
    }
    expect(plate(true).strokes).toContain(GATE_DOOR_LOOK.knob);
  });
});

describe("a team plate's gate (#4393)", () => {
  it("marks its door's centre with the team's shape", () => {
    const at = gateCentre({ kind: "rect", x: 100, y: 40, width: 8, height: 60 });
    expect(at).toEqual({ x: 104, y: 70 });
    const shapes: { colour: number; points: { x: number; y: number }[] }[] = [];
    let fill = 0;
    paintGateTeamMark(
      {
        fillStyle: (colour) => {
          fill = colour;
        },
        lineStyle: () => undefined,
        fillPoints: (points) => shapes.push({ colour: fill, points }),
        strokePoints: () => undefined,
      },
      at,
      "enemy",
      1,
    );
    expect(shapes.map(({ colour }) => colour)).toEqual([teamColour("enemy")]);
    // The foe's triangle: three corners, round the door's middle.
    expect(shapes[0]?.points).toHaveLength(3);
    for (const point of shapes[0]?.points ?? []) {
      expect(Math.hypot(point.x - at.x, point.y - at.y)).toBeLessThan(8);
    }
  });
});

describe("observeGate (#4582)", () => {
  const FOLD = 0.8;

  it("lands a drawbridge once, the fold after it opened", () => {
    let seen = observeGate(undefined, false, 0, FOLD);
    expect(seen).toEqual({ open: false, openedAt: undefined, landed: false });
    seen = observeGate(seen, true, 1, FOLD);
    expect(seen).toEqual({ open: true, openedAt: 1, landed: false });
    expect(observeGate(seen, true, 1.5, FOLD).landed).toBe(false);
    const landed = observeGate(seen, true, 1.8, FOLD);
    expect(landed).toEqual({ open: true, openedAt: 1, landed: true });
    expect(observeGate(landed, true, 3, FOLD)).toBe(landed);
  });

  it("finds a gate already open at load down, with nothing to land", () => {
    const seen = observeGate(undefined, true, 5, FOLD);
    expect(seen).toEqual({ open: true, openedAt: undefined, landed: true });
    expect(observeGate(seen, true, 9, FOLD)).toBe(seen);
  });

  it("lands again after it is raised and lowered", () => {
    const down = observeGate(observeGate(undefined, true, 0, FOLD), false, 2, FOLD);
    expect(down).toEqual({ open: false, openedAt: undefined, landed: false });
    const again = observeGate(observeGate(down, true, 3, FOLD), true, 4, FOLD);
    expect(again).toEqual({ open: true, openedAt: 3, landed: true });
  });
});

describe("drawbridgeLanding (#4582)", () => {
  it("lands a bridge over a north-south gap on its east edge, across the ditch", () => {
    const landing = drawbridgeLanding({ kind: "rect", x: 100, y: 200, width: 40, height: 120 });
    expect(landing?.deck).toEqual({ kind: "rect", x: 68, y: 200, width: 104, height: 120 });
    expect(landing?.edge).toEqual([
      { x: 172, y: 200 },
      { x: 172, y: 320 },
    ]);
  });

  it("lands a bridge over an east-west gap on its south edge", () => {
    const landing = drawbridgeLanding({ kind: "rect", x: 100, y: 200, width: 120, height: 40 });
    expect(landing?.edge).toEqual([
      { x: 100, y: 272 },
      { x: 220, y: 272 },
    ]);
  });

  it("has no landing for a gate that is not a rect", () => {
    const wall: RenderableShape = {
      kind: "polygon",
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 10 },
      ],
    };
    expect(drawbridgeLanding(wall)).toBeUndefined();
  });
});
