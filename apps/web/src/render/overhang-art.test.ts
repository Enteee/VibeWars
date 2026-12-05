import { describe, expect, it } from "vitest";

import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import { BIOME } from "./arena-palette.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  OVERHANG_FADED_ALPHA,
  OVERHANG_FADE_SECONDS,
  bodyUnder,
  overhangAlpha,
  paintOverhang,
  paintStoneRim,
  type OverhangBody,
  type OverhangPainter,
  type OverhangCover,
} from "./overhang-art.js";
import { recordingGraphics } from "./recording-graphics.js";

/** An awning of layer 1 over 100..200 × 100..200, on a map whose ground is 0. */
const AWNING: OverhangCover = {
  layer: 1,
  outline: [
    { x: 100, y: 100 },
    { x: 200, y: 100 },
    { x: 200, y: 200 },
    { x: 100, y: 200 },
  ],
  top: ELEVATION_STEP,
};
const FRAME = 1 / 60;
const onGround = (): number => 0;

function body(x: number, y: number, layer = 0, radius = 0): OverhangBody {
  return { id: "body", position: { x, y }, layer, radius };
}

describe("bodyUnder (#3293)", () => {
  it("finds a body standing under it, anyone's", () => {
    expect(bodyUnder(AWNING, [body(150, 150)], onGround)).toBe(true);
  });

  it("finds a body drawn where its roof is drawn, just north of it", () => {
    // Its roof draws a layer's height up: 44..144 on screen.
    expect(bodyUnder(AWNING, [body(150, 70)], onGround)).toBe(true);
  });

  it("finds none beside it, or on its own layer", () => {
    expect(bodyUnder(AWNING, [body(260, 150)], onGround)).toBe(false);
    expect(bodyUnder(AWNING, [body(150, 150, 1)], onGround)).toBe(false);
    expect(bodyUnder(AWNING, [], onGround)).toBe(false);
  });

  it("reads where a lifted body stands, not where it draws", () => {
    // Drawn 56 up on layer 1 of a map whose ground is 0, standing under a layer 2 roof.
    const high = { ...AWNING, layer: 2, top: 2 * ELEVATION_STEP };
    const lifted = {
      id: "lifted",
      position: { x: 150, y: 150 - ELEVATION_STEP },
      layer: 1,
      radius: 0,
    };
    expect(bodyUnder(high, [lifted], () => ELEVATION_STEP)).toBe(true);
  });

  it("finds a body whose ring runs under its drawn roof, though its centre is north of it (#4772)", () => {
    // The roof draws from 100 - ELEVATION_STEP; the centre stands 10 north of that.
    const north = 100 - ELEVATION_STEP - 10;
    expect(bodyUnder(AWNING, [body(150, north, 0, ACTOR_RADIUS)], onGround)).toBe(true);
    expect(
      bodyUnder(AWNING, [body(150, north - ACTOR_RADIUS - 1, 0, ACTOR_RADIUS)], onGround),
    ).toBe(false);
    expect(bodyUnder(AWNING, [body(150, north)], onGround)).toBe(false);
  });
});

describe("overhangAlpha (#3293)", () => {
  /** The alpha after `seconds` of frames from `alpha`, covering or not. */
  const run = (alpha: number, covering: boolean, seconds: number, reduced = false): number => {
    let at = alpha;
    for (let t = 0; t < seconds - 1e-9; t += FRAME) {
      at = overhangAlpha(at, covering, FRAME, reduced);
    }
    return at;
  };

  it("fades while a body is under it, to the faded alpha and no lower", () => {
    expect(run(1, true, FRAME)).toBeLessThan(1);
    expect(run(1, true, OVERHANG_FADE_SECONDS)).toBeCloseTo(OVERHANG_FADED_ALPHA);
    expect(run(1, true, 1)).toBe(OVERHANG_FADED_ALPHA);
  });

  it("comes back over 0.2 s once its footprint is empty", () => {
    const halfway = run(OVERHANG_FADED_ALPHA, false, OVERHANG_FADE_SECONDS / 2);
    expect(halfway).toBeGreaterThan(OVERHANG_FADED_ALPHA);
    expect(halfway).toBeLessThan(1);
    expect(run(OVERHANG_FADED_ALPHA, false, OVERHANG_FADE_SECONDS)).toBeCloseTo(1);
  });

  it("fades at once under reduced motion", () => {
    expect(overhangAlpha(1, true, FRAME, true)).toBe(OVERHANG_FADED_ALPHA);
    expect(overhangAlpha(OVERHANG_FADED_ALPHA, false, FRAME, true)).toBe(1);
  });
});

describe("paintOverhang (#3293)", () => {
  for (const look of ["awning", "lean-to", "canopy"] as const) {
    it(`paints a ${look}: its eave, its roof and what tells it apart`, () => {
      const g = recordingGraphics();
      paintOverhang(
        {
          fillStyle: (colour, alpha) => g.fillStyle(colour, alpha),
          lineStyle: () => undefined,
          fillShape: (shape) => {
            if (shape.kind === "rect") {
              g.fillRect(shape.x, shape.y, shape.width, shape.height);
            } else {
              g.fillPoints(shape.points);
            }
          },
          fillCircle: (x, y, radius) => g.fillCircle(x, y, radius),
          lineBetween: () => undefined,
        },
        look,
        { kind: "rect", x: 100, y: 100, width: 100, height: 80 },
        BIOME.desert.overhang[look],
        1,
      );
      // The eave and the roof, opaque; a canopy's leaves fill too.
      expect(g.fills.length).toBeGreaterThanOrEqual(look === "canopy" ? 3 : 2);
      expect(g.fills.every(({ alpha }) => alpha === 1)).toBe(true);
    });
  }
});

describe("a fallen stone beam (#4717)", () => {
  const BEAM = { kind: "rect", x: 100, y: 100, width: 240, height: 70 } as const;
  const colours = BIOME.hall.overhang.stone;

  /** What a painter is asked to draw: each fill's colour, alpha and lowest edge, each line's colour and ends. */
  function recording(): {
    painter: OverhangPainter;
    fills: { colour: number; alpha: number; bottom: number }[];
    lines: { colour: number; from: { x: number; y: number }; to: { x: number; y: number } }[];
  } {
    const fills: { colour: number; alpha: number; bottom: number }[] = [];
    const lines: {
      colour: number;
      from: { x: number; y: number };
      to: { x: number; y: number };
    }[] = [];
    let fill = { colour: 0, alpha: 0 };
    let stroke = 0;
    return {
      fills,
      lines,
      painter: {
        fillStyle: (colour, alpha) => {
          fill = { colour, alpha };
        },
        lineStyle: (_width, colour) => {
          stroke = colour;
        },
        fillShape: (shape) => {
          const bottom =
            shape.kind === "rect"
              ? shape.y + shape.height
              : Math.max(...shape.points.map(({ y }) => y));
          fills.push({ ...fill, bottom });
        },
        fillCircle: () => undefined,
        lineBetween: (ax, ay, bx, by) => {
          lines.push({ colour: stroke, from: { x: ax, y: ay }, to: { x: bx, y: by } });
        },
      },
    };
  }

  it("shows its thickness: a darker underside under its south face, then its roof", () => {
    const { painter, fills } = recording();
    paintOverhang(painter, "stone", BEAM, colours, 1);
    const roof = fills.at(-1);
    const face = fills.at(-2);
    const underside = fills.slice(0, -2);
    expect(roof).toEqual({ colour: colours.roof, alpha: 1, bottom: 170 });
    expect(face?.colour).toBe(colours.eave);
    expect(face?.bottom).toBeGreaterThan(170);
    // The underside hangs below the face, darkened over the face's own stone.
    expect(Math.min(...underside.map(({ bottom }) => bottom))).toBeGreaterThan(face?.bottom ?? 0);
    expect(underside.map(({ colour, alpha }) => [colour, alpha])).toEqual([
      [colours.eave, 1],
      [0x000000, expect.any(Number)],
    ]);
  });

  it("lights its rim on the edges facing north and west only", () => {
    const { painter, lines } = recording();
    paintStoneRim(painter, BEAM, colours, 1);
    const lit = lines.filter(({ colour }) => colour === colours.detail);
    const edges = lit.map(({ from, to }) =>
      from.y === to.y ? (from.y === 100 ? "north" : "south") : from.x === 100 ? "west" : "east",
    );
    expect(edges.sort()).toEqual(["north", "west"]);
    // Its outline, all four sides, in its face's shade.
    expect(lines.filter(({ colour }) => colour === colours.eave)).toHaveLength(4);
  });
});
