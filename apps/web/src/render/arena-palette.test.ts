import {
  ASCENT_ACTS,
  type AscentAct,
  type Biome,
  BIOMES,
  DECK_LOOKS,
  TRANSITION_LOOKS,
} from "@vibewars/game-maps/schema";
import { describe, expect, it } from "vitest";

import {
  ACT_TONES,
  ARENA_BACKGROUND,
  arenaPalette,
  BIOME,
  BIOME_TONES,
  BREAKABLE_WALL_LOOK,
  breakableLook,
  GOTHIC_GRADE,
  grade,
  materialsOf,
  PIT_FLOOR_SHADE,
  pitFloor,
  pitLip,
  pitRampPalette,
  pitWall,
  shade,
  tunnelMouth,
  TUNNEL_MOUTH_STEPS,
  ungradedMaterials,
  WALL_STROKE,
} from "./arena-palette.js";
import { relativeLuminance } from "./luminance.test-support.js";
import { HAND, SIGNALS, wheelDistance } from "./signal-hues.test-support.js";

/** Every colour of a biome's materials, under an Ascent act's if it has one. */
function coloursOf(biome: Biome, ascentAct: AscentAct | null = null): number[] {
  const { palette, deck, transition } = materialsOf({ biome, ascentAct });
  return [palette, ...Object.values(deck), ...Object.values(transition)].flatMap((colours) =>
    Object.values(colours).filter((colour): colour is number => typeof colour === "number"),
  );
}

/** The chiselled stone's breakable wall, in the gothic grade but for its glow. */
const GRADED_STONE = {
  ...BREAKABLE_WALL_LOOK,
  ...Object.fromEntries(
    (
      [
        "top",
        "face",
        "lit",
        "mortar",
        "edge",
        "crack",
        "rubble",
        "rubbleFace",
        "dust",
        "shadow",
      ] as const
    ).map((slot) => [slot, grade(BREAKABLE_WALL_LOOK[slot])]),
  ),
};

describe("arenaPalette", () => {
  it("gives a map, of one layer or many, its biome's palette, not a flat fill (#4824)", () => {
    for (const biome of BIOMES) {
      expect(arenaPalette({ biome, ascentAct: null })).toEqual(
        materialsOf({ biome, ascentAct: null }).palette,
      );
    }
  });

  it("gives the hall direction D, in the gothic grade", () => {
    expect(arenaPalette({ biome: "hall", ascentAct: null })).toMatchObject({
      floor: grade(0x26303f),
      deckTop: grade(0xa0b2c7),
      wallFace: grade(shade(0x4b5a70, 0.4)),
    });
  });
});

describe("BIOME", () => {
  it("draws the hall as it was drawn before biomes, in the gothic grade", () => {
    expect(BIOME.hall.palette).toEqual({
      floor: grade(0x26303f),
      wallTop: grade(0x4b5a70),
      wallFace: grade(shade(0x4b5a70, 0.4)),
      wallLit: grade(0xa9bbd0),
      wallStroke: WALL_STROKE,
      support: grade(shade(0x62748c, 0.3)),
      deckTop: grade(0xa0b2c7),
      plank: grade(shade(0xa0b2c7, 0.15)),
      slab: grade(shade(0x8fa4bd, 0.4)),
      rampTop: grade(0xa9bbd0),
      rampPanel: grade(shade(0xa9bbd0, 0.15)),
      rampChevron: grade(0x4b5a70),
    });
    expect(BIOME.hall.deck.tower).toEqual({
      top: grade(0x9aa6b4),
      detail: grade(shade(0x9aa6b4, 0.22)),
      side: grade(0x5c6a7c),
      edgeTop: grade(0xb8c5d4),
      edgeFace: grade(shade(0x5c6a7c, 0.25)),
      support: grade(shade(0x5c6a7c, 0.35)),
    });
    expect(BIOME.hall.deck.plinth.edgeTop).toBe(grade(0xe8c27a));
    expect(BIOME.hall.transition.stairs).toEqual({
      top: grade(0xa2aebd),
      step: grade(0xccd6e2),
      riser: grade(0x56637a),
      side: grade(shade(0x8fa4bd, 0.4)),
    });
    expect(BIOME.hall.transition.lift).toEqual({
      top: grade(0xa07a48),
      step: grade(0xd4a843),
      riser: grade(0x7a8aa4),
      side: grade(0x4a3320),
    });
  });

  it("draws the heights in the hall's materials, under their own ground marks", () => {
    const { dressing: heightsDressing, ...heights } = BIOME.heights;
    const { dressing: hallDressing, ...hall } = BIOME.hall;
    expect(heights).toEqual(hall);
    expect(heightsDressing.outline).toEqual(hallDressing.outline);
  });

  it("gives every biome every deck and transition look", () => {
    for (const biome of BIOMES) {
      expect(Object.keys(BIOME[biome].deck).sort()).toEqual([...DECK_LOOKS].sort());
      expect(Object.keys(BIOME[biome].transition).sort()).toEqual([...TRANSITION_LOOKS].sort());
    }
  });

  it("draws the desert warm, and keeps brass and iron", () => {
    const { palette, deck, transition } = BIOME.desert;
    const warm = (colour: number): boolean => colour >> 16 > (colour & 0xff);
    expect(warm(palette.floor ?? 0)).toBe(true);
    expect(warm(palette.wallTop)).toBe(true);
    expect(warm(deck.tower.top)).toBe(true);
    expect(deck.plinth.edgeTop).toBe(BIOME.hall.deck.plinth.edgeTop);
    expect(transition.lift.riser).toBe(BIOME.hall.transition.lift.riser);
  });

  it("shows sun-baked hardpan, not near-black, where the desert's sand thins (#4684)", () => {
    // The floor tone shows through every gap in the sand cover: at 0x3b3226 those
    // gaps read as black blotches all over Elonian Plateau, Sandstone Steps and Canyon.
    expect(relativeLuminance(BIOME_TONES.desert.ground)).toBeGreaterThan(0.05);
  });

  it("sinks a pit in the biome's own tones, the hall's as they were (#3329)", () => {
    expect(pitFloor(BIOME.hall.palette)).toBe(shade(grade(0x26303f), PIT_FLOOR_SHADE));
    expect(pitWall(BIOME.hall.palette)).toBe(shade(grade(0x4b5a70), 0.6));
    const warm = (colour: number): boolean => colour >> 16 > (colour & 0xff);
    expect(warm(pitFloor(BIOME.desert.palette))).toBe(true);
    expect(warm(pitWall(BIOME.desert.palette))).toBe(true);
  });

  it("lights a pit's floor enough to read, still darker than the ground at its lip (#4037)", () => {
    const luma = (colour: number): number =>
      0.2126 * (colour >> 16) + 0.7152 * ((colour >> 8) & 0xff) + 0.0722 * (colour & 0xff);
    for (const biome of BIOMES) {
      const { palette } = BIOME[biome];
      const floor = palette.floor ?? ARENA_BACKGROUND;
      expect(pitFloor(palette)).toBe(shade(floor, PIT_FLOOR_SHADE));
      expect(luma(pitFloor(palette))).toBeGreaterThanOrEqual(0.6 * luma(floor));
      expect(luma(pitFloor(palette))).toBeLessThanOrEqual(0.85 * luma(floor));
    }
  });

  it("darkens a stair down into a pit from the rim to the floor, nothing lit in it (#5137)", () => {
    const luma = (colour: number): number =>
      0.2126 * (colour >> 16) + 0.7152 * ((colour >> 8) & 0xff) + 0.0722 * (colour & 0xff);
    for (const biome of BIOMES) {
      const { palette } = BIOME[biome];
      const pit = pitRampPalette(palette);
      // Its head tread: its stone a shade darker, and no lighter than the ground at the rim.
      expect(luma(pit.rampTop)).toBeLessThanOrEqual(luma(shade(palette.rampTop, PIT_FLOOR_SHADE)));
      expect(luma(pit.rampTop)).toBeLessThanOrEqual(luma(palette.floor ?? ARENA_BACKGROUND) + 1);
      // Its foot tread is the pit's floor.
      expect(pit.rampChevron).toBe(pitFloor(palette));
      expect(pit.slab).toBe(pitWall(palette));
      for (const key of ["rampTop", "rampPanel", "slab"] as const) {
        expect(luma(pit[key])).toBeLessThan(luma(palette[key]));
      }
      expect(luma(pit.rampChevron)).toBeLessThan(luma(pit.rampTop));
    }
  });

  it("lifts a pit's lit lip from the ground in the ground's own hue, not a grey frame (#5137)", () => {
    const luma = (colour: number): number =>
      0.2126 * (colour >> 16) + 0.7152 * ((colour >> 8) & 0xff) + 0.0722 * (colour & 0xff);
    for (const biome of BIOMES) {
      const { palette } = BIOME[biome];
      const ground = palette.floor ?? ARENA_BACKGROUND;
      const lip = pitLip(palette);
      expect(luma(lip)).toBeGreaterThan(luma(ground));
      // Its bluest channel stays its bluest, its reddest its reddest.
      const channels = (colour: number): number[] => [
        colour >> 16,
        (colour >> 8) & 0xff,
        colour & 0xff,
      ];
      const order = (colour: number): number[] =>
        [0, 1, 2].sort((a, b) => (channels(colour)[a] ?? 0) - (channels(colour)[b] ?? 0));
      expect(order(lip)[2]).toBe(order(ground)[2]);
    }
  });

  it("darkens a tunnel's mouth step by step into the rock, past its old flat fill (#4814)", () => {
    const luma = (colour: number): number =>
      0.2126 * (colour >> 16) + 0.7152 * ((colour >> 8) & 0xff) + 0.0722 * (colour & 0xff);
    for (const biome of BIOMES) {
      const { palette } = BIOME[biome];
      const floor = palette.floor ?? ARENA_BACKGROUND;
      const steps = TUNNEL_MOUTH_STEPS.map((share) => luma(shade(floor, share)));
      expect(steps).toHaveLength(5);
      steps.slice(1).forEach((step, at) => {
        expect(step).toBeLessThan(steps[at] ?? 0);
      });
      expect(steps.at(-1)).toBeLessThan(luma(tunnelMouth(palette)));
    }
  });

  it("draws the wilds green, and keeps the hall's dressed stone", () => {
    const { palette, deck } = BIOME.wilds;
    const green = (colour: number): boolean => ((colour >> 8) & 0xff) > colour >> 16;
    expect(green(palette.floor ?? 0)).toBe(true);
    expect(deck.tower.top).toBe(BIOME.hall.deck.tower.top);
  });

  it("draws the snow in low-chroma greys, so the friend blue holds on it", () => {
    const { palette, deck } = BIOME.snow;
    const chroma = (colour: number): number => {
      const channels = [colour >> 16, (colour >> 8) & 0xff, colour & 0xff];
      return Math.max(...channels) - Math.min(...channels);
    };
    for (const colour of [palette.floor ?? 0, palette.wallTop, deck.ledge.top, deck.drift.top]) {
      expect(chroma(colour), `#${colour.toString(16)}`).toBeLessThan(0x20);
    }
    expect(deck.plinth.edgeTop).toBe(BIOME.hall.deck.plinth.edgeTop);
  });

  it("draws the marsh as the wilds' ground a little cooler, low in chroma (#3434)", () => {
    const { palette } = BIOME.marsh;
    const blue = (colour: number): number => colour & 0xff;
    expect(blue(palette.floor ?? 0)).toBeGreaterThan(blue(BIOME.wilds.palette.floor ?? 0));
    const chroma = (colour: number): number => {
      const channels = [colour >> 16, (colour >> 8) & 0xff, colour & 0xff];
      return Math.max(...channels) - Math.min(...channels);
    };
    for (const colour of [palette.floor ?? 0, palette.wallTop, palette.wallFace]) {
      expect(chroma(colour), `#${colour.toString(16)}`).toBeLessThan(0x20);
    }
  });

  it("draws the jungle as a dark wet floor and mossy stone, low in chroma (#3436)", () => {
    const { palette } = BIOME.jungle;
    const chroma = (colour: number): number => {
      const channels = [colour >> 16, (colour >> 8) & 0xff, colour & 0xff];
      return Math.max(...channels) - Math.min(...channels);
    };
    for (const colour of [palette.floor ?? 0, palette.wallTop, palette.wallFace]) {
      expect(chroma(colour), `#${colour.toString(16)}`).toBeLessThan(0x20);
    }
    expect(palette.floor).not.toBe(BIOME.marsh.palette.floor);
  });

  it("draws the cavern as cold slate, low in chroma, its violet only in light (#3444)", () => {
    const { palette } = BIOME.cavern;
    const chroma = (colour: number): number => {
      const channels = [colour >> 16, (colour >> 8) & 0xff, colour & 0xff];
      return Math.max(...channels) - Math.min(...channels);
    };
    for (const colour of [palette.floor ?? 0, palette.wallTop, palette.wallFace]) {
      expect(chroma(colour), `#${colour.toString(16)}`).toBeLessThan(0x20);
    }
    expect(palette.floor).toBe(grade(0x232a33));
    expect(palette.wallTop).toBe(grade(0x4a5260));
  });

  it.each(["desert", "wilds", "snow", "marsh", "jungle", "coast", "cavern"] as const)(
    "keeps every %s tone a hand's width from every signal",
    (biome) => {
      const hall = new Set(coloursOf("hall"));
      for (const tone of coloursOf(biome).filter((colour) => !hall.has(colour))) {
        for (const signal of SIGNALS) {
          expect(
            wheelDistance(tone, signal),
            `#${tone.toString(16)} near #${signal.toString(16)}`,
          ).toBeGreaterThan(HAND);
        }
      }
    },
  );
});

describe("materialsOf (#3618)", () => {
  it("leaves a map off the Ascent in its biome's materials", () => {
    for (const biome of BIOMES) {
      expect(materialsOf({ biome, ascentAct: null })).toBe(BIOME[biome]);
    }
  });

  it("lays each act's ground and rock over every biome", () => {
    for (const biome of BIOMES) {
      for (const act of ASCENT_ACTS) {
        const { palette } = materialsOf({ biome, ascentAct: act });
        expect(palette.floor, `${biome} ${act}`).toBe(grade(ACT_TONES[act].ground));
        expect(palette.wallTop, `${biome} ${act}`).toBe(grade(ACT_TONES[act].rock));
      }
    }
    expect(BIOME.hall.palette.floor).not.toBe(ACT_TONES.heavenly.ground);
  });

  it("lays no tile grid on any ground, in any biome or act (#4384)", () => {
    for (const biome of BIOMES) {
      for (const act of [null, ...ASCENT_ACTS]) {
        const { palette } = materialsOf({ biome, ascentAct: act });
        expect(Object.keys(palette), `${biome} ${act ?? "off the Ascent"}`).not.toContain("grid");
      }
    }
    expect(Object.keys(arenaPalette({ biome: "hall", ascentAct: null }))).not.toContain("grid");
  });

  it.each(BIOMES.flatMap((biome) => ASCENT_ACTS.map((act) => [biome, act] as const)))(
    "keeps every %s tone under the %s act a hand's width from every signal",
    (biome, act) => {
      const hall = new Set(coloursOf("hall"));
      for (const tone of coloursOf(biome, act).filter((colour) => !hall.has(colour))) {
        for (const signal of SIGNALS) {
          expect(
            wheelDistance(tone, signal),
            `#${tone.toString(16)} near #${signal.toString(16)}`,
          ).toBeGreaterThan(HAND);
        }
      }
    },
  );
});

describe("shade", () => {
  it("moves each channel toward black", () => {
    expect(shade(0x804020, 0.5)).toBe(0x402010);
  });
});

describe("breakableLook (#3370)", () => {
  it("makes each listed biome's breakable wall its own material, not the stone", () => {
    const looks = (
      ["volcanic", "desert", "snow", "wilds", "marsh", "jungle", "coast", "cavern"] as const
    ).map((biome) => breakableLook({ biome, ascentAct: null }));
    for (const look of looks) {
      expect(look).not.toEqual(BREAKABLE_WALL_LOOK);
    }
    expect(new Set(looks.map(({ face }) => face)).size).toBe(looks.length);
    expect(looks.map(({ courses }) => courses)).toEqual([
      "blocks",
      "bricks",
      "ice",
      "fieldstone",
      "fieldstone",
      "fieldstone",
      "fieldstone",
      "blocks",
    ]);
  });

  it("glows only in the volcanic, and keeps the stone in the hall and heights", () => {
    expect(breakableLook({ biome: "volcanic", ascentAct: null }).glow).toBeDefined();
    for (const biome of ["desert", "snow", "wilds", "hall"] as const) {
      expect(breakableLook({ biome, ascentAct: null }).glow).toBeUndefined();
    }
    expect(breakableLook({ biome: "hall", ascentAct: null })).toEqual(GRADED_STONE);
    expect(breakableLook({ biome: "heights", ascentAct: null })).toEqual(GRADED_STONE);
  });

  it("is a patch of the act's rock on an Ascent map (#3618)", () => {
    for (const biome of ["hall", "marsh"] as const) {
      const look = breakableLook({ biome, ascentAct: "heavenly" });
      expect(look, biome).toEqual(materialsOf({ biome, ascentAct: "heavenly" }).breakable);
      expect(look.face, biome).not.toBe(breakableLook({ biome, ascentAct: null }).face);
    }
    const hall = breakableLook({ biome: "hall", ascentAct: "heavenly" });
    // The hall's stone, tinted from its rock to the act's pale one.
    const sum = (colour: number): number =>
      ((colour >> 16) & 0xff) + ((colour >> 8) & 0xff) + (colour & 0xff);
    expect(sum(hall.face)).toBeGreaterThan(sum(BREAKABLE_WALL_LOOK.face));
    expect(hall.courses).toBe(BREAKABLE_WALL_LOOK.courses);
  });

  it("is its biome's material on a map of one layer too (#4824)", () => {
    for (const biome of BIOMES) {
      expect(breakableLook({ biome, ascentAct: null })).toEqual(
        materialsOf({ biome, ascentAct: null }).breakable,
      );
    }
  });
});

describe("grade (#4056)", () => {
  /** HSL lightness, 0 to 1. */
  const lightness = (colour: number): number => {
    const channels = [colour >> 16, (colour >> 8) & 0xff, colour & 0xff];
    return (Math.max(...channels) + Math.min(...channels)) / 2 / 255;
  };

  it("is pure, keeps black black, and never turns a lighter grey darker", () => {
    expect(grade(0x4b5a70)).toBe(grade(0x4b5a70));
    expect(grade(0x000000)).toBe(0x000000);
    let last = -1;
    for (let level = 0; level <= 0xff; level += 1) {
      const graded = lightness(grade(level * 0x010101));
      expect(graded, `grey ${String(level)}`).toBeGreaterThanOrEqual(last);
      last = graded;
    }
  });

  it("pulls two tones no closer together, so the hall.s lit wall stands off its floor as before", () => {
    for (const [dark, light] of [
      [0x26303f, 0xa9bbd0],
      [0x26303f, 0x4b5a70],
      [0x202020, 0xe0e0e0],
    ] as const) {
      expect(lightness(grade(light)) - lightness(grade(dark))).toBeGreaterThanOrEqual(
        lightness(light) - lightness(dark),
      );
    }
  });

  it("keeps a light sand tone.s chroma and hue, and still greys a dark tone by saturation", () => {
    /** Chroma, 0 to 1, and hue in degrees. */
    const chromaHue = (colour: number): { chroma: number; hue: number } => {
      const [r, g, b] = [(colour >> 16) / 255, ((colour >> 8) & 0xff) / 255, (colour & 0xff) / 255];
      const high = Math.max(r, g, b);
      const chroma = high - Math.min(r, g, b);
      const sector =
        high === r
          ? ((g - b) / chroma + 6) % 6
          : high === g
            ? (b - r) / chroma + 2
            : (r - g) / chroma + 4;
      return { chroma, hue: sector * 60 };
    };
    const sand = chromaHue(0xd8c08e);
    const gradedSand = chromaHue(grade(0xd8c08e));
    expect(gradedSand.chroma).toBeGreaterThanOrEqual(0.85 * sand.chroma);
    expect(Math.abs(gradedSand.hue - sand.hue)).toBeLessThanOrEqual(3);
    const dark = chromaHue(0x4a3a28);
    expect(chromaHue(grade(0x4a3a28)).chroma).toBeCloseTo(GOTHIC_GRADE.saturation * dark.chroma, 2);
  });

  it("lands the hall's floor and wall top within six points of the gothic mock", () => {
    expect(Math.abs(lightness(BIOME.hall.palette.floor ?? 0) - lightness(0x3a3834))).toBeLessThan(
      0.06,
    );
    expect(Math.abs(lightness(BIOME.hall.palette.wallTop) - lightness(0x5e5a54))).toBeLessThan(
      0.06,
    );
  });

  it("puts every material of every biome through the grade once, but fire and the crack glow", () => {
    /** `value` with every colour in it graded. */
    const graded = (value: unknown): unknown =>
      typeof value === "number"
        ? grade(value)
        : Array.isArray(value)
          ? value.map(graded)
          : typeof value === "object" && value !== null
            ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, graded(inner)]))
            : value;
    for (const biome of BIOMES) {
      const after = BIOME[biome];
      const { decor, palette, breakable, ...before } = ungradedMaterials(biome);
      expect(after, biome).toMatchObject({
        ...(graded(before) as object),
        palette: { ...(graded(palette) as object), wallStroke: WALL_STROKE },
        breakable: {
          ...(graded(breakable) as object),
          courses: breakable.courses,
          glow: breakable.glow,
        },
        decor: {
          ...(graded(decor) as object),
          ember: decor.ember,
          spark: decor.spark,
          flame: decor.flame,
        },
      });
    }
  });
});
