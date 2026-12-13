import { beforeAll, describe, expect, it, vi } from "vitest";

import { CREATURE_LOOKS } from "@vibewars/game-core";
import { BUILDS, HEIGHTS, packEmblem, type FigureBody } from "@vibewars/game-protocol";

import {
  ATLAS_MAX_SIDE,
  STACK_BAKE_RADIUS,
  STACK_BAKE_SCALE,
  STACK_BAKE_STEP_MS,
  STACK_FRAME_HEIGHT,
  STACK_FRAME_WIDTH,
  StackAtlas,
  lyingFrameSize,
  paintCharacterRows,
  stackFrameName,
  stackFrameSize,
  stackLookKey,
  type AtlasContext,
  type AtlasSurface,
  type BodyStackLook,
  type CreatureStackLook,
} from "./stack-atlas.js";
import { presetEmblem } from "./cape-shape.js";
import {
  characterBaker,
  type CharacterBaker,
  type LookBake,
  type LookMessage,
  type LookWorker,
} from "./character/bake-pool.js";
import { unarmedCharacter } from "./character/atlas.js";
import { ASSASSIN } from "./character/definitions/assassin.js";
import { DERVISH } from "./character/definitions/dervish.js";
import { ELEMENTALIST } from "./character/definitions/elementalist.js";
import { MESMER } from "./character/definitions/mesmer.js";
import { MONK } from "./character/definitions/monk.js";
import { NECROMANCER } from "./character/definitions/necromancer.js";
import { RANGER } from "./character/definitions/ranger.js";
import { PARAGON } from "./character/definitions/paragon.js";
import { RITUALIST } from "./character/definitions/ritualist.js";
import { WARRIOR } from "./character/definitions/warrior.js";
import {
  CHARACTER_DEFINITIONS,
  CREATURE_DEFINITIONS,
  type CharacterDefinitions,
} from "./character/registry.js";
import {
  ATTACK_POSES,
  CAPE_STATES,
  STACK_BAKED_HEADINGS,
  STACK_EMBLEM_HEADINGS,
  STACK_HEADINGS,
  STACK_OUTLINE_WIDTH,
  STACK_POSES,
  bucketFacing,
  creatureFacing,
  creatureLayers,
  creatureSlices,
  creatureStack,
  stackLayers,
  stackSlices,
  stackTones,
} from "./sprite-stack.js";
import { AVERAGE_BODY } from "./figure-body.js";
import { CREATURE_DRAWN_RADIUS } from "./creature-shape.js";
import { PROFESSION_OUTFITS, SECONDARY_ACCENTS, WARRIOR_OUTFIT } from "./profession-outfits.js";

const BARE = {
  primary: undefined,
  secondary: undefined,
  physique: AVERAGE_BODY,
  armed: false,
} as const;
const FRIEND: BodyStackLook = {
  kind: "body",
  body: 0x59c2ff,
  cape: undefined,
  emblemFrame: undefined,
  ...BARE,
};
const FOE: BodyStackLook = {
  kind: "body",
  body: 0xff7b72,
  cape: undefined,
  emblemFrame: undefined,
  ...BARE,
};
const CAPED: BodyStackLook = {
  kind: "body",
  body: 0x59c2ff,
  cape: { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] },
  emblemFrame: undefined,
  ...BARE,
};
const FRAMES = STACK_BAKED_HEADINGS.length * STACK_POSES.length;
/** A body look's lying frames (#4286), one per baked heading, and all its frames. */
const LYING = STACK_BAKED_HEADINGS.length;
const LOOK = FRAMES + LYING;
/** Whether a frame is a lying one (#4286). */
const lying = (name: string): boolean => name.endsWith(":lying");

/** A canvas that draws nothing: records its frames, uploads, rect uploads and whether it was dropped. */
let fakeSurfaces = 0;

class FakeSurface implements AtlasSurface {
  public readonly key = `fake-${String((fakeSurfaces += 1))}`;
  public readonly frames = new Map<string, number>();
  public readonly areas = new Map<string, number>();
  public readonly boxes = new Map<string, readonly [number, number, number, number]>();
  public refreshes = 0;
  public readonly rects: (readonly [number, number, number, number])[] = [];
  public destroyed = false;
  public fills = 0;
  public clears = 0;
  /** Frames copied from a bake worker's image (#5071). */
  public blits = 0;
  public readonly context: AtlasContext;
  public readonly width: number;
  public readonly height: number;

  public constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    const noop = (): void => undefined;
    this.context = {
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      lineJoin: "miter",
      beginPath: noop,
      moveTo: noop,
      lineTo: noop,
      closePath: noop,
      fill: () => {
        this.fills += 1;
      },
      stroke: noop,
      clearRect: () => {
        this.clears += 1;
      },
      globalAlpha: 1,
      save: noop,
      restore: noop,
      rect: noop,
      clip: noop,
      bezierCurveTo: noop,
      quadraticCurveTo: noop,
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      globalCompositeOperation: "source-over",
      translate: noop,
      scale: noop,
      drawImage: () => {
        this.blits += 1;
      },
      canvas: fakeBitmap(width, height),
    };
  }

  public addFrame(name: string, x: number, y: number, width: number, height: number): void {
    this.frames.set(name, y);
    this.boxes.set(name, [x, y, width, height]);
    this.areas.set(name, width * height);
  }

  public refresh(): void {
    this.refreshes += 1;
  }

  public refreshRect(x: number, y: number, width: number, height: number): void {
    this.rects.push([x, y, width, height]);
  }

  public destroy(): void {
    this.destroyed = true;
  }
}

/** An image a bake worker posts (#5071), standing in: its size, and whether it was closed. */
function fakeBitmap(width: number, height: number): ImageBitmap & { readonly closed: boolean } {
  let closed = false;
  return {
    width,
    height,
    get closed() {
      return closed;
    },
    close: () => {
      closed = true;
    },
  };
}

/**
 * A bake worker in the test's own thread (#5071): it draws a look's rows
 * on fake surfaces, as `bake-worker.ts` does on canvases, and posts them
 * a microtask later, as a worker would.
 */
class InlineWorker implements LookWorker {
  public onmessage: ((event: MessageEvent<LookBake>) => void) | null = null;
  public onerror: ((event: ErrorEvent) => void) | null = null;
  /** The surfaces it drew rows on, and the images it posted of them. */
  public readonly drawn: FakeSurface[] = [];
  public readonly images: (ImageBitmap & { readonly closed: boolean })[] = [];

  public postMessage(data: LookMessage): void {
    const rows = paintCharacterRows(
      data.look,
      CHARACTER_DEFINITIONS,
      CREATURE_DEFINITIONS,
      (width, height, draw) => {
        const surface = new FakeSurface(width, height);
        this.drawn.push(surface);
        draw(surface.context);
        const image = fakeBitmap(width, height);
        this.images.push(image);
        return image;
      },
    );
    const bake: LookBake = { kind: "look", key: data.key, rows, ms: 0 };
    queueMicrotask(() => {
      this.onmessage?.(new MessageEvent("message", { data: bake }));
    });
  }
}

/** The pool over one `InlineWorker`. */
function inlineBaker(): { readonly baker: CharacterBaker; readonly worker: InlineWorker } {
  const worker = new InlineWorker();
  return { baker: characterBaker({ createWorker: () => worker, cores: 2 }), worker };
}

function atlas(
  msPerFrame = 0,
  definitions: CharacterDefinitions = new Map(),
  baker: CharacterBaker = inlineBaker().baker,
): {
  readonly atlas: StackAtlas;
  readonly surfaces: FakeSurface[];
  readonly queued: (() => void)[];
} {
  const surfaces: FakeSurface[] = [];
  const queued: (() => void)[] = [];
  const made = new StackAtlas(
    (width, height) => {
      const surface = new FakeSurface(width, height);
      surfaces.push(surface);
      return surface;
    },
    (bake) => queued.push(bake),
    // A step clears each frame it draws: its clock reads that many frames' time.
    () => surfaces.reduce((sum, surface) => sum + surface.clears, 0) * msPerFrame,
    definitions,
    baker,
  );
  return { atlas: made, surfaces, queued };
}

describe("StackAtlas (ADR-0057, #4031)", () => {
  it("bakes a look shared by eight bodies once: 9 baked headings by 8 poses and 9 lying, one upload (#4060, #4286)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake(Array.from({ length: 8 }, () => FRIEND));
    expect(made.bakedFigures).toBe(LOOK);
    expect(surfaces).toHaveLength(1);
    expect(surfaces[0]?.frames.size).toBe(LOOK);
    expect(surfaces[0]?.refreshes).toBe(1);
    expect(surfaces[0]?.rects).toEqual([]);
    expect(surfaces[0]?.fills).toBeGreaterThan(0);
  });

  it("bakes each distinct look once, a row each; a cape and its colours make a look", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND, FOE, CAPED, FOE, FRIEND]);
    expect(made.bakedFigures).toBe(3 * LOOK + STACK_BAKED_HEADINGS.length * CAPE_STATES.length);
    expect(new Set([FRIEND, FOE, CAPED].map(stackLookKey)).size).toBe(3);
    const frames = [...(surfaces[0]?.frames.entries() ?? [])];
    const rows = new Set(frames.filter(([name]) => !lying(name)).map(([, y]) => y));
    // Three body rows and the caped look's cape row (#4312).
    expect(rows.size).toBe(4);
    // Their lying rows share one line, under the first row (#4286).
    const lines = [...new Set(frames.filter(([name]) => lying(name)).map(([, y]) => y))];
    expect(lines).toEqual([Math.min(...rows) + STACK_FRAME_HEIGHT]);
    expect(
      stackLookKey({ ...CAPED, cape: CAPED.cape && { ...CAPED.cape, trim: 0xa0a0a0 } }),
    ).not.toBe(stackLookKey(CAPED));
  });

  it("makes a look of a cape's emblem and its frame, one guild's shared (#4308)", () => {
    const guild = (name: "chevron" | "cross", colour = 0xe0d080): BodyStackLook => ({
      ...CAPED,
      cape: CAPED.cape && {
        ...CAPED.cape,
        emblem: packEmblem(presetEmblem(name)),
        palette: [colour],
      },
    });
    expect(stackLookKey(guild("chevron"))).toBe(stackLookKey(guild("chevron")));
    expect(stackLookKey(guild("chevron"))).not.toBe(stackLookKey(guild("cross")));
    expect(stackLookKey(guild("chevron"))).not.toBe(stackLookKey(guild("chevron", 0x80d0e0)));
    expect(stackLookKey(guild("chevron"))).not.toBe(stackLookKey(CAPED));
    const framed: BodyStackLook = {
      ...guild("chevron"),
      emblemFrame: { colour: "trim", studs: false },
    };
    expect(stackLookKey(framed)).not.toBe(stackLookKey(guild("chevron")));
    // No emblem, no frame to show: the look is the plain cape's.
    expect(stackLookKey({ ...CAPED, emblemFrame: framed.emblemFrame })).toBe(stackLookKey(CAPED));
  });

  it("bakes a caped look's cape row, 9 headings by 5 states, and an emblem's back headings right of the screen on the same line (#4312, #4308)", async () => {
    const heavy: BodyStackLook = {
      ...CAPED,
      cape: CAPED.cape && {
        ...CAPED.cape,
        emblem: packEmblem(presetEmblem("cross")),
        palette: [0xe0d080],
      },
      physique: { height: "tall", build: "heavy" },
    };
    const { atlas: made, surfaces } = atlas();
    await made.bake([CAPED, heavy]);
    const cape = STACK_BAKED_HEADINGS.length * CAPE_STATES.length;
    expect(cape).toBe(45);
    const extra = STACK_EMBLEM_HEADINGS.length * CAPE_STATES.length;
    expect(made.bakedFigures).toBe(2 * LOOK + 2 * cape + extra);
    const surface = surfaces[0];
    expect(surface?.width).toBeLessThanOrEqual(4096);
    const first = surface?.boxes.get(made.capeFrame(heavy, 4, "hang")?.name ?? "");
    for (const bucket of STACK_EMBLEM_HEADINGS) {
      const frame = made.capeFrame(heavy, bucket, "swing-left");
      expect(frame).toMatchObject({ flipped: false });
      expect(frame?.name).toMatch(/:swing-left$/);
      expect(surface?.boxes.get(frame?.name ?? "")?.[1]).toBe(first?.[1]);
    }
    // Mirrored, a swing goes the other way; the body has no emblem headings of its own.
    const mirrored = made.capeFrame(heavy, 2, "swing-left");
    expect(mirrored?.flipped).toBe(true);
    expect(mirrored?.name).toMatch(/:swing-right$/);
    expect(made.capeFrame(CAPED, 13, "hang")?.flipped).toBe(true);
    expect(made.frame(heavy, 13, "stand")?.flipped).toBe(true);
    // The cape hangs from over the feet, in a frame round the cape alone:
    // centred on the feet across, and shorter than the body's.
    const hang = made.capeFrame(CAPED, 8, "hang");
    const body = stackFrameSize(CAPED.physique);
    expect(hang?.feetX).toBe((hang?.width ?? 0) / 2);
    expect(hang?.height).toBeLessThan(body.height - 15);
    expect(hang?.feetY).toBeLessThan(body.feetY);
    expect(hang?.anchorY).toBeLessThan((hang?.feetY ?? 0) - 10);
    // A body wearing none has no cape row.
    const bare = atlas().atlas;
    await bare.bake([FRIEND]);
    expect(bare.capeFrame(FRIEND, 4, "hang")).toBeUndefined();
    expect(bare.bakedFigures).toBe(LOOK);
  });

  it("makes a look of each secondary, each its own frames (#4175)", async () => {
    // Every primary is drawn by its definition (#5178): the stacker's looks differ by secondary.
    const ranger: BodyStackLook = { ...FRIEND, secondary: "ranger" };
    const monk: BodyStackLook = { ...FRIEND, secondary: "monk" };
    const { atlas: made } = atlas();
    await made.bake([FRIEND, ranger, monk]);
    expect(made.bakedFigures).toBe(3 * LOOK);
    expect(new Set([FRIEND, ranger, monk].map(stackLookKey)).size).toBe(3);
    const names = [FRIEND, ranger, monk].map((look) => made.frame(look, 4, "stand")?.name);
    expect(new Set(names).size).toBe(3);
    expect(names).not.toContain(undefined);
  });

  it("makes a look of each height and build, the same physique shared (#4176)", async () => {
    const tall: BodyStackLook = { ...FRIEND, physique: { height: "tall", build: "average" } };
    const heavy: BodyStackLook = { ...FRIEND, physique: { height: "average", build: "heavy" } };
    const { atlas: made } = atlas();
    await made.bake([FRIEND, tall, heavy, { ...tall }, FRIEND]);
    expect(made.bakedFigures).toBe(3 * LOOK);
    expect(new Set([FRIEND, tall, heavy].map(stackLookKey)).size).toBe(3);
  });

  it("names the frame of a baked look by heading bucket and pose, mirrored where it bakes none", async () => {
    const { atlas: made } = atlas();
    await made.bake([FOE]);
    expect(made.frame(FOE, 4, "cast")).toMatchObject({
      name: stackFrameName(stackLookKey(FOE), 4, "cast"),
      flipped: false,
    });
    expect(made.frame(FOE, 1, "contact-a")).toMatchObject({
      name: stackFrameName(stackLookKey(FOE), 7, "contact-b"),
      flipped: true,
    });
  });

  it("bakes a body look's lying row, one frame per baked heading, the rest mirrored (#4286)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FOE]);
    const key = stackLookKey(FOE);
    const size = lyingFrameSize(FOE);
    for (const bucket of STACK_BAKED_HEADINGS) {
      const name = stackFrameName(key, bucket, "lying");
      expect(surfaces[0]?.boxes.get(name)?.slice(2)).toEqual([size.width, size.height]);
      expect(made.lyingFrame(FOE, bucket)).toEqual({
        texture: surfaces[0]?.key,
        name,
        flipped: false,
        ...size,
        radius: STACK_BAKE_RADIUS,
      });
    }
    // Mirrored exactly as the standing frames are.
    for (const bucket of [0, 1, 2, 3, 13, 14, 15]) {
      const standing = made.frame(FOE, bucket, "stand");
      expect(made.lyingFrame(FOE, bucket)).toMatchObject({
        name: stackFrameName(key, Number(standing?.name.split(":").at(-2)), "lying"),
        flipped: true,
      });
    }
  });

  it("frames a lying figure in a square round its middle, sized from its slices, not its standing frame (#4286)", async () => {
    const { atlas: made } = atlas();
    const tall: BodyStackLook = { ...FRIEND, physique: { height: "tall", build: "heavy" } };
    await made.bake([FRIEND, tall]);
    for (const look of [FRIEND, tall]) {
      const frame = made.lyingFrame(look, 4);
      const standing = stackFrameSize(look.physique);
      expect(frame?.feetX).toBe((frame?.width ?? 0) / 2);
      expect(frame?.feetY).toBe((frame?.height ?? 0) / 2);
      expect(Math.abs((frame?.width ?? 0) - (frame?.height ?? 0))).toBeLessThanOrEqual(4);
      // Wider than standing, as it lies along the ground, and lower.
      expect(frame?.width).toBeGreaterThan(standing.width);
      expect(frame?.height).toBeLessThan(standing.height);
    }
    expect(made.lyingFrame(tall, 4)?.width).toBeGreaterThan(made.lyingFrame(FRIEND, 4)?.width ?? 0);
  });

  it("bakes no lying row for a creature, which stays flat knocked down (#4286)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([{ kind: "creature", look: "ghostly-hero" }]);
    expect([...(surfaces[0]?.frames.keys() ?? [])].filter(lying)).toEqual([]);
  });

  it.each(HEIGHTS.flatMap((height) => BUILDS.map((build) => ({ height, build }))))(
    "fits a $height $build body, every outfit and accent, every pose at every baked heading, in its frame, outline and all (#4060, #4175, #4176)",
    (body) => {
      const r = STACK_BAKE_RADIUS * STACK_BAKE_SCALE;
      const pad = STACK_OUTLINE_WIDTH * STACK_BAKE_SCALE;
      const outfits = [WARRIOR_OUTFIT, ...Object.values(PROFESSION_OUTFITS)];
      // An accent's tone moves no point: one accent of each kind covers every shape.
      const accents = [
        undefined,
        ...new Map(
          Object.values(SECONDARY_ACCENTS).map((accent) => [accent.kind, accent]),
        ).values(),
      ];
      const frame = stackFrameSize(body);
      let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const outfit of outfits) {
        for (const accent of accents) {
          const tones = stackTones(FRIEND.body, undefined, outfit, accent);
          for (const pose of STACK_POSES) {
            const slices = stackSlices(pose, outfit, accent, body);
            for (const bucket of STACK_BAKED_HEADINGS) {
              const layers = stackLayers(slices, bucketFacing(bucket), r, tones, body.height);
              for (const p of layers.flatMap((layer) => layer.points)) {
                left = Math.min(left, p.x);
                right = Math.max(right, p.x);
                top = Math.min(top, p.y);
                bottom = Math.max(bottom, p.y);
              }
            }
          }
        }
      }
      expect(frame.feetX + left - pad).toBeGreaterThanOrEqual(0);
      expect(frame.feetX + right + pad).toBeLessThanOrEqual(frame.width);
      expect(frame.feetY + top - pad).toBeGreaterThanOrEqual(0);
      expect(frame.feetY + bottom + pad).toBeLessThanOrEqual(frame.height);
    },
  );

  /**
   * The surface sixteen looks of `physique` and every creature bake onto;
   * `caped`, each look in a guild cape of its own, emblem, frame and all
   * (#4312): an 8v8 of one guild against another.
   */
  const sixteen = (physique: FigureBody, caped = false): FakeSurface | undefined => {
    const { atlas: made, surfaces } = atlas();
    void made.bake([
      ...Array.from({ length: 16 }, (_, i) => ({
        kind: "body" as const,
        body: 0x100000 * i + 0x40,
        cape: caped
          ? {
              main: 0x100000 * i + 0x20,
              trim: 0xc0a060,
              emblem: packEmblem(presetEmblem("chevron")),
              palette: [0xe0d080],
            }
          : undefined,
        emblemFrame: caped ? { colour: "trim" as const, studs: false } : undefined,
        ...BARE,
        physique,
      })),
      ...CREATURE_LOOKS.map((look) => ({ kind: "creature" as const, look })),
    ]);
    return surfaces.at(-1);
  };

  it("holds sixteen looks and every creature in under 23.5 MB, a row no wider than 4096 px (#4060, #4286)", () => {
    const surface = sixteen(AVERAGE_BODY);
    expect(surface?.width).toBe(FRAMES * STACK_FRAME_WIDTH);
    expect(surface?.width).toBeLessThanOrEqual(4096);
    // 72 frames of 44 × 75 a look, 4 bytes a pixel: 15.2 MB for sixteen,
    // and the creature rows' 4 MB allowance on top: the architect raised
    // it from #4171's 2 MB once every look was a figure (#4172, #4173),
    // and again for #4428.
    // The lying rows, 9 frames of 62 × 62 a look, five to a line, put it
    // at 22.7 MB: raised from 20 MB for #4286. A ranger spirit's stag in
    // 16 headings puts it at 23.3 MB: raised to 23.5 MB for #4430.
    expect((surface?.width ?? 0) * (surface?.height ?? 0) * 4).toBeLessThan(23.5e6);
  });

  it("holds sixteen tall heavy looks and every creature in under 31 MB, within 4096 px a side (#4176, #4286)", () => {
    const surface = sixteen({ height: "tall", build: "heavy" });
    const frame = stackFrameSize({ height: "tall", build: "heavy" });
    expect(surface?.width).toBe(FRAMES * frame.width);
    expect(surface?.width).toBeLessThanOrEqual(4096);
    expect(surface?.height).toBeLessThanOrEqual(4096);
    // The operator OK'd 26 MB for this worst case (Q220).
    // 72 frames of 54 × 82 a look: 20.4 MB for sixteen, and the creature
    // band, 5.3 MB at this width, on top. The lying rows, 9 frames of
    // 66 × 66 a look, put it at 29.8 MB: raised to 30 MB for #4286. The
    // stag's 16 headings put it at 30.5 MB: raised to 31 MB for #4430.
    expect((surface?.width ?? 0) * (surface?.height ?? 0) * 4).toBeLessThan(31e6);
  });

  it.each([
    { physique: AVERAGE_BODY, budget: 35e6 },
    { physique: { height: "tall", build: "heavy" } as const, budget: 46.5e6 },
  ])(
    "holds sixteen guild-caped $physique.height $physique.build looks and every creature in under $budget bytes, within 4096 px a side (#4312)",
    ({ physique, budget }) => {
      const surface = sixteen(physique, true);
      expect(surface?.width).toBe(FRAMES * stackFrameSize(physique).width);
      expect(surface?.width).toBeLessThanOrEqual(4096);
      expect(surface?.height).toBeLessThanOrEqual(4096);
      // A cape row a look, its 60 frames on one line, each the box round
      // the cape alone: about 57 px tall, not a body's 75 (#4312). Average,
      // 34.8 MB; tall and heavy, 46.2 MB.
      expect((surface?.width ?? 0) * (surface?.height ?? 0) * 4).toBeLessThan(budget);
    },
  );

  it("sizes a body's frame by its physique: the average frame for an average, short or lean body (#4176)", () => {
    const average = stackFrameSize(AVERAGE_BODY);
    expect(average).toEqual({
      width: STACK_FRAME_WIDTH,
      height: STACK_FRAME_HEIGHT,
      feetX: STACK_FRAME_WIDTH / 2,
      feetY: 63,
    });
    expect(stackFrameSize({ height: "short", build: "lean" })).toEqual(average);
    expect(stackFrameSize({ height: "tall", build: "average" }).height).toBeGreaterThan(
      average.height,
    );
    expect(stackFrameSize({ height: "average", build: "heavy" }).width).toBeGreaterThan(
      average.width,
    );
  });

  it("moves onto a wider canvas when a heavy look joins average ones, every row baked again (#4176)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND]);
    const heavy: BodyStackLook = { ...FOE, physique: { height: "average", build: "heavy" } };
    await made.bake([FRIEND, heavy]);
    expect(surfaces.at(-1)?.width).toBe(FRAMES * stackFrameSize(heavy.physique).width);
    expect(surfaces.at(-1)?.frames.size).toBe(2 * LOOK);
    expect(made.frame(heavy, 4, "stand")).toMatchObject({ width: 54, feetX: 27 });
  });

  it("bakes a late look off the frame path, once, and shows nothing baked until then", async () => {
    const { atlas: made, queued } = atlas();
    await made.bake([FRIEND]);
    expect(made.frame(FOE, 0, "stand")).toBeUndefined();
    expect(made.frame(FOE, 0, "stand")).toBeUndefined();
    expect(queued).toHaveLength(1);
    expect(made.bakedFigures).toBe(LOOK);
    queued[0]?.();
    // A second row does not fit the first canvas: the new one copies it (#5088), drawing only the late look.
    expect(made.bakedFigures).toBe(2 * LOOK);
    queued[0]?.();
    expect(made.bakedFigures).toBe(2 * LOOK);
    expect(made.frame(FOE, 4, "stand")?.name).toBe(stackFrameName(stackLookKey(FOE), 4, "stand"));
  });

  it("grows onto a new canvas when a look no longer fits, copying the rows it held (#5088)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND]);
    await made.bake([FOE]);
    expect(surfaces).toHaveLength(2);
    expect(surfaces[0]?.destroyed).toBe(true);
    expect(surfaces[1]?.frames.size).toBe(2 * LOOK);
    // The first canvas is copied across in one blit: only the new look is drawn.
    expect(surfaces[1]?.blits).toBe(1);
    expect(made.bakedFigures).toBe(2 * LOOK);
    // A new canvas uploads whole (#4271).
    expect(surfaces[1]?.refreshes).toBe(1);
    expect(surfaces[1]?.rects).toEqual([]);
  });

  it("rebuilds every look after a lost context, and drops the canvas at match end", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND, FOE]);
    made.rebuild();
    expect(surfaces).toHaveLength(2);
    expect(surfaces[0]?.destroyed).toBe(true);
    expect(surfaces[1]?.frames.size).toBe(2 * LOOK);
    expect(surfaces[1]?.refreshes).toBe(1);
    expect(surfaces[1]?.rects).toEqual([]);
    expect(made.bakedFigures).toBe(4 * LOOK);
    made.destroy();
    expect(surfaces[1]?.destroyed).toBe(true);
    expect(made.frame(FRIEND, 0, "stand")).toBeUndefined();
  });
});

describe("StackAtlas creatures (#4171)", () => {
  const SPIRIT: CreatureStackLook = { kind: "creature", look: "nature-spirit" };
  const GHOST: CreatureStackLook = { kind: "creature", look: "ghostly-hero" };

  it("bakes a creature look once, whoever's team summons it: a spirit 16 frames, a ghost 8 × 3", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([SPIRIT, GHOST, SPIRIT, { kind: "creature", look: "nature-spirit" }]);
    expect(made.bakedFigures).toBe(STACK_HEADINGS + 24);
    expect(surfaces.at(-1)?.frames.size).toBe(STACK_HEADINGS + 24);
    expect(made.frame(SPIRIT, 9, "contact-a")).toMatchObject({
      name: stackFrameName(stackLookKey(SPIRIT), 9, "stand"),
      flipped: false,
    });
    expect(made.frame(GHOST, 4, "contact-b")?.name).toBe(
      stackFrameName(stackLookKey(GHOST), 2, "stride-b"),
    );
  });

  it("paints the guard's row in the bake workers, 8 headings × 3 poses under a sliced creature's names (#5191)", async () => {
    const { baker, worker } = inlineBaker();
    const post = vi.spyOn(worker, "postMessage");
    const { atlas: made, surfaces } = atlas(0, new Map(), baker);
    const GUARD: CreatureStackLook = { kind: "creature", look: "guard" };
    await made.bake([GUARD, SPIRIT, GHOST, { kind: "creature", look: "guard" }]);
    // One ask, for the guard: the spirit's and the ghost's rows still come from slices.
    expect(post.mock.calls.map(([message]) => message.look)).toEqual([GUARD]);
    expect(worker.drawn).toHaveLength(1);
    expect(worker.drawn[0]?.fills).toBeGreaterThan(0);
    const names = [...(surfaces.at(-1)?.frames.keys() ?? [])].filter((name) =>
      name.startsWith(stackLookKey(GUARD)),
    );
    const stack = creatureStack("guard");
    const expected = (stack?.poses ?? []).flatMap((pose) =>
      Array.from({ length: stack?.headings ?? 0 }, (_, bucket) =>
        stackFrameName(stackLookKey(GUARD), bucket, pose),
      ),
    );
    expect(expected).toHaveLength(24);
    expect(names.sort()).toEqual([...expected].sort());
    // Read as any creature's: its own headings and strides, never flipped, at its drawn radius.
    expect(made.frame(GUARD, 10, "contact-b")).toMatchObject({
      name: stackFrameName(stackLookKey(GUARD), 5, "stride-b"),
      flipped: false,
      radius: CREATURE_DRAWN_RADIUS.guard,
    });
    // A body's frame scaled to its radius: smaller than a body's.
    expect(made.frame(GUARD, 0, "stand")?.width).toBeLessThan(DERVISH.bounds.width);
  });

  it("paints the guild lord's row in the bake workers, taller than the guard (#5192)", async () => {
    const { baker, worker } = inlineBaker();
    const post = vi.spyOn(worker, "postMessage");
    const { atlas: made } = atlas(0, new Map(), baker);
    const LORD: CreatureStackLook = { kind: "creature", look: "guild-lord" };
    const GUARD: CreatureStackLook = { kind: "creature", look: "guard" };
    await made.bake([LORD, GUARD]);
    expect(post.mock.calls.map(([message]) => message.look)).toEqual([LORD, GUARD]);
    expect(worker.drawn).toHaveLength(2);
    expect(made.frame(LORD, 6, "contact-a")).toMatchObject({
      name: stackFrameName(stackLookKey(LORD), 3, "stride-a"),
      flipped: false,
      radius: CREATURE_DRAWN_RADIUS["guild-lord"],
    });
    // Drawn at its own radius, 1.25 of a body's: taller than the guard.
    expect(made.frame(LORD, 0, "stand")?.height).toBeGreaterThan(
      made.frame(GUARD, 0, "stand")?.height ?? Infinity,
    );
  });

  it("bakes a binding spirit's ghost in its 16 headings, each its own frame (#4428)", async () => {
    const { atlas: made } = atlas();
    const BOUND: CreatureStackLook = { kind: "creature", look: "binding-spirit" };
    await made.bake([BOUND, SPIRIT, BOUND]);
    expect(made.bakedFigures).toBe(2 * STACK_HEADINGS);
    const names = new Set(
      Array.from(
        { length: STACK_HEADINGS },
        (_, bucket) => made.frame(BOUND, bucket, "contact-a")?.name,
      ),
    );
    expect(names.size).toBe(STACK_HEADINGS);
    expect(made.frame(BOUND, 3, "cast")).toMatchObject({
      name: stackFrameName(stackLookKey(BOUND), 3, "stand"),
      flipped: false,
      radius: CREATURE_DRAWN_RADIUS["binding-spirit"],
    });
  });

  it("sizes a creature's frame by its drawn radius, every frame fitting, outline and all", async () => {
    const { atlas: made } = atlas();
    await made.bake([SPIRIT, GHOST]);
    const spirit = made.frame(SPIRIT, 0, "stand");
    const ghost = made.frame(GHOST, 0, "stand");
    expect(spirit?.radius).toBe(CREATURE_DRAWN_RADIUS["nature-spirit"]);
    expect(ghost?.radius).toBe(CREATURE_DRAWN_RADIUS["ghostly-hero"]);
    expect((spirit?.width ?? 0) * (spirit?.height ?? 0)).toBeLessThan(
      (ghost?.width ?? 0) * (ghost?.height ?? 0),
    );
    const pad = STACK_OUTLINE_WIDTH * STACK_BAKE_SCALE;
    for (const [look, frame] of [
      ["nature-spirit", spirit],
      ["ghostly-hero", ghost],
    ] as const) {
      const stack = creatureStack(look);
      for (const pose of stack?.poses ?? []) {
        for (let bucket = 0; bucket < (stack?.headings ?? 0); bucket += 1) {
          const layers = creatureLayers(
            creatureSlices(look, pose) ?? [],
            stack ? creatureFacing(stack, bucket) : 0,
            CREATURE_DRAWN_RADIUS[look] * STACK_BAKE_SCALE,
          );
          for (const { x, y } of layers.flatMap((layer) => layer.points)) {
            expect((frame?.feetX ?? 0) + x - pad).toBeGreaterThanOrEqual(0);
            expect((frame?.feetX ?? 0) + x + pad).toBeLessThanOrEqual(frame?.width ?? 0);
            expect((frame?.feetY ?? 0) + y - pad).toBeGreaterThanOrEqual(0);
            expect((frame?.feetY ?? 0) + y + pad).toBeLessThanOrEqual(frame?.height ?? 0);
          }
        }
      }
    }
  });

  // All 15 looks at once, the worst case: a match bakes only those on the
  // field. Raised from 2 MB by the architect for #4172 and #4173, and to
  // 4 MB for #4428, whose binding spirits turn in 16 headings, with room
  // for #4430's holy animal.
  it("keeps every creature look within the 4 MB creature allowance", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake(CREATURE_LOOKS.map((look) => ({ kind: "creature" as const, look })));
    const bytes = [...(surfaces.at(-1)?.areas.values() ?? [])].reduce((sum, a) => sum + a * 4, 0);
    expect(bytes).toBeGreaterThan(0);
    expect(bytes).toBeLessThan(4e6);
  });

  it("keeps a creature row on the shelves over the bodies' in the same canvas (#4172)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND, FOE, SPIRIT]);
    expect(surfaces).toHaveLength(1);
    const spirit = surfaces[0]?.boxes.get(stackFrameName(stackLookKey(SPIRIT), 0, "stand"));
    const body = surfaces[0]?.frames.get(made.frame(FRIEND, 0, "stand")?.name ?? "");
    expect((spirit?.[1] ?? Infinity) + (spirit?.[3] ?? 0)).toBeLessThanOrEqual(body ?? 0);
  });

  it("packs every creature on shelves, no two frames overlapping, none off the canvas (#4172)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([
      FRIEND,
      ...CREATURE_LOOKS.map((look) => ({ kind: "creature" as const, look })),
    ]);
    const surface = surfaces.at(-1);
    const boxes = [...(surface?.boxes.values() ?? [])];
    for (const [x, y, w, h] of boxes) {
      expect(x + w).toBeLessThanOrEqual(surface?.width ?? 0);
      expect(y + h).toBeLessThanOrEqual(surface?.height ?? 0);
    }
    const overlaps = boxes.filter(([x, y, w, h], i) =>
      boxes.some(([u, v, s, t], j) => j > i && x < u + s && u < x + w && y < v + t && v < y + h),
    );
    expect(overlaps).toEqual([]);
  });

  it("bakes a creature row summoned after the roster alone, never the bodies again", async () => {
    const { atlas: made, surfaces, queued } = atlas();
    await made.bake([FRIEND, FOE]);
    expect(made.frame(SPIRIT, 0, "stand")).toBeUndefined();
    queued[0]?.();
    expect(surfaces).toHaveLength(1);
    expect(made.bakedFigures).toBe(2 * LOOK + STACK_HEADINGS);
    expect(made.frame(SPIRIT, 0, "stand")).toBeDefined();
    // It uploads its own shelf and nothing else (#4271).
    expect(surfaces[0]?.refreshes).toBe(1);
    // Its 16 headings side by side, from its first.
    const [x, y, w, h] = surfaces[0]?.boxes.get(
      stackFrameName(stackLookKey(SPIRIT), 0, "stand"),
    ) ?? [0, 0, 0, 0];
    expect(surfaces[0]?.rects).toEqual([[x, y, STACK_HEADINGS * w, h]]);
    const body = surfaces[0]?.frames.get(made.frame(FRIEND, 0, "stand")?.name ?? "");
    expect(x + STACK_HEADINGS * w).toBeLessThanOrEqual(surfaces[0]?.width ?? 0);
    expect(y + h).toBeLessThanOrEqual(body ?? 0);
  });

  it("uploads a body row baked into room a grown canvas kept as its own rect (#4271)", async () => {
    const { atlas: made, surfaces } = atlas();
    await made.bake([FRIEND]);
    await made.bake([FOE]);
    await made.bake([CAPED]);
    expect(surfaces).toHaveLength(2);
    expect(surfaces[1]?.refreshes).toBe(1);
    const boxes = [...(surfaces[1]?.boxes.entries() ?? [])].filter(([name]) =>
      name.startsWith(stackLookKey(CAPED)),
    );
    const rect = (row: readonly (readonly [number, number, number, number])[]) => [
      Math.min(...row.map(([x]) => x)),
      Math.min(...row.map(([, y]) => y)),
      Math.max(...row.map(([x, , w]) => x + w)) - Math.min(...row.map(([x]) => x)),
      row[0]?.[3] ?? 0,
    ];
    const caped = (name: string): boolean => name.includes(":cape:");
    const standing = boxes.filter(([name]) => !lying(name) && !caped(name)).map(([, box]) => box);
    const down = boxes.filter(([name]) => lying(name)).map(([, box]) => box);
    const cape = boxes.filter(([name]) => caped(name)).map(([, box]) => box);
    // Its lying row, beside the others' up the canvas (#4286), and its cape
    // row (#4312) upload as rects of their own.
    expect(surfaces[1]?.rects).toEqual([rect(standing), rect(down), rect(cape)]);
    expect(rect(down)[0]).toBeGreaterThan(0);
  });

  it("bakes each look a match may bring on later, one task each, once (#4172, #4173)", async () => {
    const { atlas: made, queued } = atlas();
    await made.bake([FRIEND, SPIRIT]);
    const GOLEM: CreatureStackLook = { kind: "creature", look: "flesh-golem" };
    const PRIEST: CreatureStackLook = { kind: "creature", look: "priest" };
    made.bakeLater([SPIRIT, GHOST, GOLEM, GHOST, PRIEST]);
    made.bakeLater([GOLEM]);
    expect(made.frame(GOLEM, 0, "stand")).toBeUndefined();
    expect(queued).toHaveLength(3);
    const before = made.bakedFigures;
    queued[0]?.();
    expect(made.bakedFigures).toBe(before + 24);
    expect(made.frame(GHOST, 0, "stand")).toBeDefined();
    expect(made.frame(GOLEM, 0, "stand")).toBeUndefined();
    queued[1]?.();
    queued[2]?.();
    expect(made.frame(GOLEM, 0, "stand")).toBeDefined();
    expect(made.frame(PRIEST, 0, "stand")).toBeDefined();
    expect(queued).toHaveLength(3);
  });
});

describe("StackAtlas in steps (#4289)", () => {
  // Creature rows are laid out once a process (see "laying out"): these
  // tests start after, so they count frame tasks alone.
  beforeAll(() => {
    void atlas().atlas.bake([FRIEND]);
  });

  /** Run the queued tasks in order, each task's new figures and rect uploads. */
  function drain(
    made: StackAtlas,
    queued: (() => void)[],
    surface: () => FakeSurface | undefined,
  ): { figures: number; rects: number }[] {
    const tasks: { figures: number; rects: number }[] = [];
    while (queued.length > 0) {
      const figures = made.bakedFigures;
      const rects = surface()?.rects.length ?? 0;
      queued.shift()?.();
      tasks.push({
        figures: made.bakedFigures - figures,
        rects: (surface()?.rects.length ?? 0) - rects,
      });
    }
    return tasks;
  }

  it("draws a few frames a task, under the budget, one rect upload a row, and nothing up front", async () => {
    const { atlas: made, surfaces, queued } = atlas(1);
    const done = made.bakeInSteps([FRIEND, FOE, CAPED]);
    expect(made.bakedFigures).toBe(0);
    expect(surfaces).toHaveLength(1);
    const tasks = drain(made, queued, () => surfaces[0]);
    // A frame takes 1 ms, so a task draws until 4 ms have passed: 4 frames.
    const cape = STACK_BAKED_HEADINGS.length * CAPE_STATES.length;
    expect(tasks).toHaveLength(Math.ceil((3 * LOOK + cape) / STACK_BAKE_STEP_MS));
    expect(tasks.slice(0, -1).every((task) => task.figures === STACK_BAKE_STEP_MS)).toBe(true);
    // An upload regenerates the whole atlas's mipmaps: once a row, as it
    // lands, the row and nothing more, never once a task; a look's lying
    // row is a row of its own (#4286), and so is a cape's (#4312).
    expect(tasks.reduce((sum, task) => sum + task.rects, 0)).toBe(7);
    const down = lyingFrameSize(FRIEND);
    const hung = made.capeFrame(CAPED, 4, "hang");
    expect(surfaces[0]?.rects.map(([, , width, height]) => [width, height])).toEqual([
      ...Array.from({ length: 3 }, () => [
        [FRAMES * STACK_FRAME_WIDTH, STACK_FRAME_HEIGHT],
        [LYING * down.width, down.height],
      ]).flat(),
      [cape * (hung?.width ?? 0), hung?.height],
    ]);
    expect(made.bakedFigures).toBe(3 * LOOK + cape);
    expect(surfaces[0]?.frames.size).toBe(3 * LOOK + cape);
    expect(surfaces).toHaveLength(1);
    await expect(done).resolves.toBeUndefined();
  });

  it("draws one frame a task when a frame alone takes longer than the budget", () => {
    const { atlas: made, surfaces, queued } = atlas(STACK_BAKE_STEP_MS * 3);
    void made.bakeInSteps([FRIEND]);
    const tasks = drain(made, queued, () => surfaces[0]);
    expect(tasks).toHaveLength(LOOK);
    expect(tasks.every((task) => task.figures === 1)).toBe(true);
  });

  it("shows a row as a disc until its last frame is drawn, and bakes it no second time meanwhile", () => {
    const { atlas: made, surfaces, queued } = atlas(1);
    void made.bakeInSteps([FRIEND, FOE]);
    const row = FRAMES / STACK_BAKE_STEP_MS;
    for (let task = 0; task < row - 1; task += 1) {
      queued.shift()?.();
    }
    expect(made.frame(FRIEND, 0, "stand")).toBeUndefined();
    expect(surfaces[0]?.frames.size).toBe(0);
    // Asked for mid-steps, a look schedules no bake of its own.
    expect(queued).toHaveLength(1);
    queued.shift()?.();
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    expect(made.frame(FOE, 0, "stand")).toBeUndefined();
    expect(surfaces[0]?.frames.size).toBe(FRAMES);
    // Standing before its lying row is drawn (#4286): knocked down, it lies flat meanwhile.
    expect(made.lyingFrame(FRIEND, 4)).toBeUndefined();
    expect(queued).toHaveLength(1);
  });

  it("finishes a row mid-steps at once when match start bakes it, drawing no frame twice", async () => {
    const { atlas: made, surfaces, queued } = atlas(1);
    const done = made.bakeInSteps([FRIEND, FOE]);
    queued.shift()?.();
    await made.bake([FRIEND]);
    expect(made.bakedFigures).toBe(LOOK);
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    expect(made.lyingFrame(FRIEND, 0)).toBeDefined();
    expect(surfaces[0]?.rects.at(-2)).toEqual([
      0,
      expect.any(Number),
      FRAMES * STACK_FRAME_WIDTH,
      STACK_FRAME_HEIGHT,
    ]);
    drain(made, queued, () => surfaces[0]);
    expect(made.bakedFigures).toBe(2 * LOOK);
    expect(surfaces).toHaveLength(1);
    await expect(done).resolves.toBeUndefined();
  });

  it("redraws every row at once on a lost context mid-steps, and the steps end", async () => {
    const { atlas: made, surfaces, queued } = atlas(1);
    const done = made.bakeInSteps([FRIEND, FOE]);
    queued.shift()?.();
    made.rebuild();
    expect(made.bakedFigures).toBe(STACK_BAKE_STEP_MS + 2 * LOOK);
    expect(surfaces[1]?.frames.size).toBe(2 * LOOK);
    await expect(done).resolves.toBeUndefined();
    drain(made, queued, () => surfaces[1]);
    expect(made.bakedFigures).toBe(STACK_BAKE_STEP_MS + 2 * LOOK);
  });

  it("draws nothing more once dropped mid-steps, and lets its waiter go", async () => {
    const { atlas: made, surfaces, queued } = atlas(1);
    const done = made.bakeInSteps([FRIEND, FOE]);
    queued.shift()?.();
    made.destroy();
    await expect(done).resolves.toBeUndefined();
    drain(made, queued, () => surfaces[0]);
    expect(made.bakedFigures).toBe(STACK_BAKE_STEP_MS);
    expect(surfaces).toHaveLength(1);
    expect(surfaces[0]?.destroyed).toBe(true);
  });
});

describe("StackAtlas laying out the creature rows in steps (#4289)", () => {
  /** A fresh module, whose creature rows are not laid out yet, ticking 1 ms each time it is read. */
  async function fresh(): Promise<{
    readonly made: StackAtlas;
    readonly surfaces: FakeSurface[];
    readonly queued: (() => void)[];
  }> {
    vi.resetModules();
    const { StackAtlas: Fresh } = await import("./stack-atlas.js");
    const surfaces: FakeSurface[] = [];
    const queued: (() => void)[] = [];
    let ms = 0;
    const made = new Fresh(
      (width, height) => {
        const surface = new FakeSurface(width, height);
        surfaces.push(surface);
        return surface;
      },
      (bake) => queued.push(bake),
      () => (ms += 1),
    );
    return { made, surfaces, queued };
  }

  it("lays them out a few a task before any frame, the looks pending and baked no second time", async () => {
    const { made, surfaces, queued } = await fresh();
    const ghost: CreatureStackLook = { kind: "creature", look: "ghostly-hero" };
    const done = made.bakeInSteps([FRIEND, ghost]);
    expect(surfaces).toHaveLength(0);
    let laying = 0;
    while (surfaces.length === 0 && queued.length > 0) {
      queued.shift()?.();
      laying += 1;
      // Pending: a disc, and no bake of its own queued beside the steps.
      expect(made.frame(FRIEND, 0, "stand")).toBeUndefined();
      expect(made.frame(ghost, 0, "stand")).toBeUndefined();
      expect(queued.length).toBeLessThanOrEqual(1);
    }
    expect(laying).toBeGreaterThan(1);
    expect(laying).toBeLessThan(CREATURE_LOOKS.length);
    while (queued.length > 0) {
      queued.shift()?.();
    }
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    expect(made.frame(ghost, 0, "stand")).toBeDefined();
    await expect(done).resolves.toBeUndefined();
  });

  it("lets every waiter go once dropped mid-layout, and lays out nothing more", async () => {
    const { made, surfaces, queued } = await fresh();
    const first = made.bakeInSteps([FRIEND]);
    const second = made.bakeInSteps([FOE]);
    queued.shift()?.();
    made.destroy();
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
    while (queued.length > 0) {
      queued.shift()?.();
    }
    expect(surfaces).toHaveLength(0);
    expect(made.bakedFigures).toBe(0);
  });
});

describe("StackAtlas through a character definition (#4918)", () => {
  const DERVISH_LOOK: BodyStackLook = { ...FRIEND, primary: "dervish", armed: true };
  const RED_DERVISH: BodyStackLook = { ...FOE, primary: "dervish", armed: true };
  const live = (): ReturnType<typeof atlas> => atlas(0, CHARACTER_DEFINITIONS);

  it("bakes a registered profession's every frame under the stacker's names, its cape worn or not", async () => {
    const { atlas: made, surfaces } = live();
    await made.bake([DERVISH_LOOK]);
    const key = stackLookKey(DERVISH_LOOK);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, "lying")),
      // The Dervish's cape is costume: its cape row bakes without a cosmetic one.
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    expect(made.capeFrame(DERVISH_LOOK, 4, "hang")).toBeDefined();
  });

  it("frames every heading and pose as the stacker does, in the definition's frame", async () => {
    // The stacker draws no profession (#5178): a body without a primary shows how it frames one.
    const { atlas: legacy } = atlas();
    const { atlas: made } = live();
    await legacy.bake([FRIEND]);
    await made.bake([DERVISH_LOOK]);
    const named = (name: string | undefined, look: BodyStackLook): string | undefined =>
      name?.replace(stackLookKey(look), "<look>");
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      for (const pose of STACK_POSES) {
        const was = legacy.frame(FRIEND, bucket, pose);
        const now = made.frame(DERVISH_LOOK, bucket, pose);
        expect(named(now?.name, DERVISH_LOOK)).toBe(named(was?.name, FRIEND));
        expect(now?.flipped).toBe(was?.flipped);
        expect(now?.radius).toBe(was?.radius);
        expect(now).toMatchObject(DERVISH.bounds);
      }
      const lyingWas = legacy.lyingFrame(FRIEND, bucket);
      const lyingNow = made.lyingFrame(DERVISH_LOOK, bucket);
      expect(named(lyingNow?.name, DERVISH_LOOK)).toBe(named(lyingWas?.name, FRIEND));
      expect(lyingNow?.flipped).toBe(lyingWas?.flipped);
      // Its middle at the frame's centre, as the scene lays a lying frame.
      expect(lyingNow?.width).toBe(2 * (lyingNow?.feetX ?? 0));
      expect(lyingNow?.height).toBe(2 * (lyingNow?.feetY ?? 0));
      const capeNow = made.capeFrame(DERVISH_LOOK, bucket, "hang");
      expect(capeNow?.flipped).toBe(made.frame(DERVISH_LOOK, bucket, "stand")?.flipped);
      // It hangs from above the feet, inside its frame.
      expect(capeNow?.anchorY).toBeLessThan(capeNow?.feetY ?? 0);
      expect(capeNow?.anchorY).toBeGreaterThan(0);
    }
  });

  it("frames a swing's wind-up and strike (#4920), mirrored as a stand, its blade's tip in them", async () => {
    const { atlas: made } = live();
    await made.bake([DERVISH_LOOK]);
    const { width, feetX, feetY } = DERVISH.bounds;
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const stand = made.frame(DERVISH_LOOK, bucket, "stand");
      const windUp = made.attackFrame(DERVISH_LOOK, bucket, "attack-a");
      const strike = made.attackFrame(DERVISH_LOOK, bucket, "attack-b");
      expect(windUp?.name).toBe(stand?.name.replace(/stand$/, "attack-a"));
      expect(strike?.name).toBe(stand?.name.replace(/stand$/, "attack-b"));
      expect(windUp?.flipped).toBe(stand?.flipped);
      for (const tip of [stand?.tip, windUp?.tip, strike?.tip]) {
        expect(tip).toBeDefined();
        expect(Math.abs(tip?.x ?? Infinity)).toBeLessThanOrEqual(Math.max(feetX, width - feetX));
        expect(tip?.y).toBeLessThan(0);
        expect(tip?.y).toBeGreaterThanOrEqual(-feetY);
      }
      // The blade moves between the two.
      expect(windUp?.tip).not.toEqual(strike?.tip);
    }
  });

  it("bakes the Warrior's every frame and its worn cape's row, its sword's swing with them (#5035)", async () => {
    const warrior: BodyStackLook = { ...CAPED, primary: "warrior", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([warrior]);
    const key = stackLookKey(warrior);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(warrior, bucket, "stand")).toMatchObject(WARRIOR.bounds);
      expect(made.attackFrame(warrior, bucket, "attack-b")?.tip).toBeDefined();
    }
  });

  it("bakes an emblem-caped Warrior's back headings right of the screen unmirrored, so its emblem never reads reversed (#5121)", async () => {
    const plain: BodyStackLook = { ...CAPED, primary: "warrior", armed: true };
    const guild: BodyStackLook = {
      ...plain,
      cape: CAPED.cape && {
        ...CAPED.cape,
        emblem: packEmblem(presetEmblem("cross")),
        palette: [0xe0d080],
      },
    };
    const { atlas: made } = live();
    await made.bake([plain, guild]);
    for (const bucket of STACK_EMBLEM_HEADINGS) {
      const frame = made.capeFrame(guild, bucket, "swing-left");
      expect(frame).toMatchObject({ flipped: false });
      expect(frame?.name).toMatch(/:swing-left$/);
      // Without an emblem, the same heading stays its mirror.
      expect(made.capeFrame(plain, bucket, "swing-left")?.flipped).toBe(true);
    }
  });

  it("bakes a cape in the box round it, its emblem headings on a short line beside the lying row (#5088)", async () => {
    const guild: BodyStackLook = {
      ...CAPED,
      primary: "warrior",
      armed: true,
      cape: CAPED.cape && {
        ...CAPED.cape,
        emblem: packEmblem(presetEmblem("cross")),
        palette: [0xe0d080],
      },
    };
    const { atlas: made, surfaces } = live();
    await made.bake([guild]);
    const key = stackLookKey(guild);
    const boxes = surfaces[0]?.boxes;
    const box = (name: string): readonly number[] => boxes?.get(name) ?? [];
    const lying = box(stackFrameName(key, STACK_BAKED_HEADINGS[0] ?? 0, "lying"));
    const cape = box(stackFrameName(`${key}:cape`, STACK_BAKED_HEADINGS[0] ?? 0, "hang"));
    // Smaller than the body's 68 × 88 frame either way.
    expect(cape[2]).toBeLessThan(WARRIOR.bounds.width);
    expect(cape[3]).toBeLessThan(WARRIOR.bounds.height);
    const lyingLine = lying[1] ?? NaN;
    const lyingEnd = Math.max(
      ...STACK_BAKED_HEADINGS.map((b) => {
        const [x = 0, , w = 0] = box(stackFrameName(key, b, "lying"));
        return x + w;
      }),
    );
    for (const bucket of STACK_EMBLEM_HEADINGS) {
      for (const state of CAPE_STATES) {
        const [x = 0, y = 0] = box(stackFrameName(`${key}:cape`, bucket, state));
        // On the lying row's line, after it: the emblem headings take no line of their own.
        expect(y, `${String(bucket)} ${state}`).toBe(lyingLine);
        expect(x).toBeGreaterThanOrEqual(lyingEnd);
      }
      expect(made.capeFrame(guild, bucket, "hang")).toMatchObject({ flipped: false });
    }
    // The baked headings' cape frames are all on one line.
    const lines = new Set(
      CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((b) => box(stackFrameName(`${key}:cape`, b, state))[1]),
      ),
    );
    expect(lines.size).toBe(1);
  });

  it("bakes an unarmed Warrior with neither its sword nor its shield (#5035)", () => {
    const baked = unarmedCharacter(WARRIOR);
    expect(baked.components.some((c) => c.slot === "main-weapon")).toBe(false);
    expect(baked.components.some((c) => c.slot === "off-hand")).toBe(false);
    expect(WARRIOR.components.some((c) => c.slot === "off-hand")).toBe(true);
  });

  it("bakes the Ranger's every frame and its worn cape's row, its bow's shot with them (#5050)", async () => {
    const ranger: BodyStackLook = { ...CAPED, primary: "ranger", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([ranger]);
    const key = stackLookKey(ranger);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(ranger, bucket, "stand")).toMatchObject(RANGER.bounds);
    }
  });

  it("bakes an unarmed Ranger without its bow, its quiver still on its back (#5050)", () => {
    const baked = unarmedCharacter(RANGER);
    expect(baked.components.some((c) => c.slot === "main-weapon")).toBe(false);
    expect(baked.components.some((c) => c.id === "quiver")).toBe(true);
    expect(RANGER.components.some((c) => c.slot === "main-weapon")).toBe(true);
  });

  it("keeps no stacker outfit for the Ranger: its definition draws it (#5050)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("ranger");
  });

  it("bakes the Monk's every frame, its wand's cast with them, and a cape row only while it wears one (#5066, #5089)", async () => {
    const monk: BodyStackLook = { ...FRIEND, primary: "monk", armed: true };
    const caped: BodyStackLook = { ...CAPED, primary: "monk", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([monk, caped]);
    const figure = (key: string): string[] =>
      [...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      );
    const names = [
      ...figure(stackLookKey(monk)),
      ...figure(stackLookKey(caped)),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) =>
          stackFrameName(`${stackLookKey(caped)}:cape`, bucket, state),
        ),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    expect(made.capeFrame(monk, 4, "hang")).toBeUndefined();
    expect(made.capeFrame(caped, 4, "hang")).toBeDefined();
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(monk, bucket, "stand")).toMatchObject(MONK.bounds);
    }
  });

  it("keeps no stacker outfit for the Monk: its definition draws it (#5066)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("monk");
  });

  it("bakes the Necromancer's every frame and its worn cape's row, its wand's cast with them (#5083)", async () => {
    const necromancer: BodyStackLook = { ...CAPED, primary: "necromancer", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([necromancer]);
    const key = stackLookKey(necromancer);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(necromancer, bucket, "stand")).toMatchObject(NECROMANCER.bounds);
    }
  });

  it("keeps no stacker outfit for the Necromancer: its definition draws it (#5083)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("necromancer");
  });

  it("bakes the Mesmer's every frame and its worn cape's row, its wand's flourish with them (#5088)", async () => {
    const mesmer: BodyStackLook = { ...CAPED, primary: "mesmer", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([mesmer]);
    const key = stackLookKey(mesmer);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(mesmer, bucket, "stand")).toMatchObject(MESMER.bounds);
    }
  });

  it("keeps no stacker outfit for the Mesmer: its definition draws it (#5088)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("mesmer");
  });

  it("bakes the Elementalist's every frame and its worn cape's row, its wand and focus's channel with them (#5156)", async () => {
    const elementalist: BodyStackLook = { ...CAPED, primary: "elementalist", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([elementalist]);
    const key = stackLookKey(elementalist);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(elementalist, bucket, "stand")).toMatchObject(ELEMENTALIST.bounds);
    }
  });

  it("keeps no stacker outfit for the Elementalist: its definition draws it (#5156)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("elementalist");
  });

  it("bakes the Assassin's every frame and its worn cape's row, both its daggers with them (#5171)", async () => {
    const assassin: BodyStackLook = { ...CAPED, primary: "assassin", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([assassin]);
    const key = stackLookKey(assassin);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(assassin, bucket, "stand")).toMatchObject(ASSASSIN.bounds);
    }
  });

  it("keeps no stacker outfit for the Assassin: its definition draws it (#5171)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("assassin");
  });

  it("bakes the Ritualist's every frame and its worn cape's row, its wand and focus with them (#5176)", async () => {
    const ritualist: BodyStackLook = { ...CAPED, primary: "ritualist", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([ritualist]);
    const key = stackLookKey(ritualist);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(ritualist, bucket, "stand")).toMatchObject(RITUALIST.bounds);
    }
  });

  it("keeps no stacker outfit for the Ritualist: its definition draws it (#5176)", () => {
    expect(Object.keys(PROFESSION_OUTFITS)).not.toContain("ritualist");
  });

  it("bakes the Paragon's every frame and its worn cape's row, its spear and shield with them (#5178)", async () => {
    const paragon: BodyStackLook = { ...CAPED, primary: "paragon", armed: true };
    const { atlas: made, surfaces } = live();
    await made.bake([paragon]);
    const key = stackLookKey(paragon);
    const names = [
      ...[...STACK_POSES, ...ATTACK_POSES, "lying" as const].flatMap((pose) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(key, bucket, pose)),
      ),
      ...CAPE_STATES.flatMap((state) =>
        STACK_BAKED_HEADINGS.map((bucket) => stackFrameName(`${key}:cape`, bucket, state)),
      ),
    ];
    expect([...(surfaces[0]?.frames.keys() ?? [])].sort()).toEqual(names.sort());
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      expect(made.frame(paragon, bucket, "stand")).toMatchObject(PARAGON.bounds);
    }
  });

  it("keeps no stacker outfit for any profession: every one is drawn by its definition (#5178)", () => {
    expect(PROFESSION_OUTFITS).toEqual({});
  });

  it("frames no swing for a look whose weapon is drawn apart (#4920)", async () => {
    const { atlas: made } = live();
    const monk: BodyStackLook = { ...FRIEND, primary: "monk" };
    await made.bake([monk]);
    expect(made.attackFrame(monk, 4, "attack-b")).toBeUndefined();
    expect(made.frame(monk, 4, "stand")?.tip).toBeUndefined();
  });

  it("bakes a Dervish holding another weapon, or an off-hand, without its scythe (#4919)", async () => {
    // A sword, or a staff and a focus: the look is the same, unarmed.
    const unarmed: BodyStackLook = { ...DERVISH_LOOK, armed: false };
    const { atlas: made, surfaces } = live();
    await made.bake([unarmed]);
    const key = stackLookKey(unarmed);
    const names = [...(surfaces[0]?.frames.keys() ?? [])];
    expect(
      names.filter((name) => name.endsWith(":attack-a") || name.endsWith(":attack-b")),
    ).toEqual([]);
    for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
      const stand = made.frame(unarmed, bucket, "stand");
      expect(stand?.name.startsWith(key)).toBe(true);
      // No scythe in it: no blade's tip, and no swing of its own.
      expect(stand?.tip).toBeUndefined();
      expect(made.attackFrame(unarmed, bucket, "attack-b")).toBeUndefined();
    }
    expect(unarmedCharacter(DERVISH).components.some((c) => c.slot === "main-weapon")).toBe(false);
    expect(unarmedCharacter(DERVISH)).toBe(unarmedCharacter(DERVISH));
  });

  it("names a weapon-set swap's look apart (#4919): scythe to sword bakes another row", async () => {
    const { atlas: made } = live();
    const sword: BodyStackLook = { ...DERVISH_LOOK, armed: false };
    await made.bake([DERVISH_LOOK, sword]);
    expect(stackLookKey(sword)).not.toBe(stackLookKey(DERVISH_LOOK));
    expect(made.frame(sword, 4, "stand")?.name).not.toBe(
      made.frame(DERVISH_LOOK, 4, "stand")?.name,
    );
    expect(made.frame(DERVISH_LOOK, 4, "stand")?.tip).toBeDefined();
  });

  it("names a stacker look as before: `armed` is never set for it (#4919)", () => {
    expect(stackLookKey(FRIEND)).not.toContain("armed");
  });

  it("bakes each team colour its own look", async () => {
    const { atlas: made, surfaces } = live();
    await made.bake([DERVISH_LOOK, RED_DERVISH]);
    expect(stackLookKey(DERVISH_LOOK)).not.toBe(stackLookKey(RED_DERVISH));
    const rows = new Set(
      [...(surfaces.at(-1)?.frames.entries() ?? [])]
        .filter(([name]) => name.endsWith(":stand"))
        .map(([, y]) => y),
    );
    expect(rows.size).toBe(2);
  });

  it("bakes a body without a primary through the stacker's slices", async () => {
    const { atlas: made } = live();
    await made.bake([FRIEND]);
    expect(made.frame(FRIEND, 4, "stand")).toMatchObject({
      width: STACK_FRAME_WIDTH,
      height: STACK_FRAME_HEIGHT,
    });
    expect(made.capeFrame(FRIEND, 4, "hang")).toBeUndefined();
  });

  it("wraps a wider frame's row onto a second line, within the texture limit", async () => {
    const { atlas: made, surfaces } = live();
    await made.bake([DERVISH_LOOK]);
    const surface = surfaces[0];
    expect(surface?.width).toBeLessThanOrEqual(4096);
    for (const [x, , width] of surface?.boxes.values() ?? []) {
      expect(x + width).toBeLessThanOrEqual(surface?.width ?? 0);
    }
  });

  it("bakes a match's Dervish by its definition (#4919), each secondary's accent its own look", async () => {
    const made = new StackAtlas(
      (width, height) => new FakeSurface(width, height),
      (bake) => {
        bake();
      },
      () => 0,
      CHARACTER_DEFINITIONS,
      inlineBaker().baker,
    );
    const monk: BodyStackLook = { ...DERVISH_LOOK, secondary: "monk" };
    await made.bake([DERVISH_LOOK, monk]);
    expect(made.frame(DERVISH_LOOK, 4, "stand")?.width).toBe(DERVISH.bounds.width);
    expect(made.frame(monk, 4, "stand")?.name).not.toBe(made.frame(DERVISH_LOOK, 4, "stand")?.name);
  });
});

describe("StackAtlas with its character looks drawn in workers (#5071)", () => {
  const DERVISH_LOOK: BodyStackLook = { ...FRIEND, primary: "dervish", armed: true };
  const MONK_LOOK: BodyStackLook = { ...FOE, primary: "monk", armed: true };

  it("draws nothing of a character look on the main thread: it copies the worker's frames", async () => {
    const { baker, worker } = inlineBaker();
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS, baker);
    const baking = made.bake([DERVISH_LOOK, FRIEND]);
    // The slices' look goes on at once, not held for the worker's (#5088).
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    expect(made.frame(DERVISH_LOOK, 0, "stand")).toBeUndefined();
    expect(made.baking).toBe(true);
    await baking;
    expect(made.baking).toBe(false);
    // The worker's look grows the page: the first copied across in one blit, and one upload.
    expect(surfaces).toHaveLength(2);
    expect(surfaces[1]?.refreshes).toBe(1);
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    const surface = surfaces.at(-1);
    const workerFrames = [...(surface?.frames.keys() ?? [])].filter((name) =>
      name.startsWith(stackLookKey(DERVISH_LOOK)),
    );
    expect(workerFrames.length).toBeGreaterThan(0);
    expect(surface?.blits).toBe(workerFrames.length + 1);
    expect(worker.drawn.reduce((sum, drawn) => sum + drawn.fills, 0)).toBeGreaterThan(0);
    expect(made.frame(DERVISH_LOOK, 4, "stand")?.width).toBe(DERVISH.bounds.width);
    expect(made.attackFrame(DERVISH_LOOK, 4, "attack-a")?.tip).toBeDefined();
    expect(made.capeFrame(DERVISH_LOOK, 4, "hang")).toBeDefined();
  });

  it("copies a character look's frames again on a new surface, after a lost context too", async () => {
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS);
    await made.bake([DERVISH_LOOK]);
    const blits = surfaces.at(-1)?.blits ?? 0;
    made.rebuild();
    expect(surfaces.at(-1)?.blits).toBe(blits);
    expect(made.frame(DERVISH_LOOK, 4, "stand")).toBeDefined();
  });

  it("asks the worker once for a look asked for twice", async () => {
    const { baker, worker } = inlineBaker();
    const { atlas: made } = atlas(0, CHARACTER_DEFINITIONS, baker);
    const post = vi.spyOn(worker, "postMessage");
    const first = made.bake([MONK_LOOK]);
    const second = made.bake([MONK_LOOK]);
    expect(made.frame(MONK_LOOK, 0, "stand")).toBeUndefined();
    await Promise.all([first, second]);
    await made.bake([MONK_LOOK]);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("drops a look whose atlas is destroyed while a worker draws it, and closes its images", async () => {
    const { baker, worker } = inlineBaker();
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS, baker);
    const baking = made.bake([MONK_LOOK]);
    made.destroy();
    await baking;
    await Promise.resolve();
    expect(worker.images.length).toBeGreaterThan(0);
    expect(worker.images.every((image) => image.closed)).toBe(true);
    expect(surfaces.every((surface) => surface.blits === 0)).toBe(true);
  });

  it("closes a baked look's images with its atlas", async () => {
    const { baker, worker } = inlineBaker();
    const { atlas: made } = atlas(0, CHARACTER_DEFINITIONS, baker);
    await made.bake([MONK_LOOK]);
    expect(worker.images.some((image) => image.closed)).toBe(false);
    made.destroy();
    await Promise.resolve();
    expect(worker.images.every((image) => image.closed)).toBe(true);
  });

  it("rejects the bake of a look its worker fails, and does not ask for it again each frame", async () => {
    const failing: LookWorker = {
      onmessage: null,
      onerror: null,
      postMessage(): void {
        queueMicrotask(() => {
          const event = Object.assign(new Event("error"), {
            message: "boom",
            filename: "",
            lineno: 0,
            colno: 0,
            error: undefined,
          });
          failing.onerror?.(event);
        });
      },
    };
    const post = vi.spyOn(failing, "postMessage");
    const baker = characterBaker({ createWorker: () => failing, cores: 2 });
    const { atlas: made, queued } = atlas(0, CHARACTER_DEFINITIONS, baker);
    await expect(made.bake([MONK_LOOK])).rejects.toThrow(/boom/);
    expect(made.baking).toBe(false);
    expect(made.frame(MONK_LOOK, 0, "stand")).toBeUndefined();
    expect(queued).toHaveLength(0);
    expect(post).toHaveBeenCalledTimes(1);
  });

  it("resolves a bake in steps once its workers' looks are on too", async () => {
    const { atlas: made, queued } = atlas(0, CHARACTER_DEFINITIONS);
    const stepping = made.bakeInSteps([MONK_LOOK, FRIEND]);
    for (let task = 0; task < 10_000; task += 1) {
      // The worker's answer comes in a microtask: let it in first.
      await new Promise((resolve) => setTimeout(resolve, 0));
      const next = queued.shift();
      if (next === undefined) {
        break;
      }
      next();
    }
    await stepping;
    expect(made.frame(MONK_LOOK, 0, "stand")).toBeDefined();
    expect(made.frame(FRIEND, 0, "stand")).toBeDefined();
    expect(made.baking).toBe(false);
  });
});

describe("StackAtlas pages (#5142)", () => {
  /**
   * Look `i` of an 8v8 of one guild against another, each in a guild cape
   * of its own, armed, cycling through every profession a character
   * definition draws.
   */
  const professions = [...CHARACTER_DEFINITIONS.keys()];
  const guilded = (i: number): BodyStackLook => ({
    kind: "body",
    body: 0x100000 * i + 0x40,
    cape: {
      main: 0x100000 * i + 0x20,
      trim: 0xc0a060,
      emblem: packEmblem(presetEmblem("chevron")),
      palette: [0xe0d080],
    },
    emblemFrame: { colour: "trim", studs: false },
    ...BARE,
    primary: professions[i % professions.length],
    armed: true,
  });
  const SIXTEEN = Array.from({ length: 16 }, (_, i) => guilded(i));
  const CREATURES = CREATURE_LOOKS.map((look) => ({ kind: "creature" as const, look }));

  /** The surfaces still in use: the atlas's pages. */
  const pagesOf = (surfaces: readonly FakeSurface[]): FakeSurface[] =>
    surfaces.filter((surface) => !surface.destroyed);

  it("holds sixteen guild-caped definition looks and every creature on pages at most 4096 px a side", async () => {
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS);
    await made.bake([...SIXTEEN, ...CREATURES]);
    const pages = pagesOf(surfaces);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      expect(page.width).toBeLessThanOrEqual(ATLAS_MAX_SIDE);
      expect(page.height).toBeLessThanOrEqual(ATLAS_MAX_SIDE);
    }
    const bytes = pages.reduce((sum, page) => sum + page.width * page.height * 4, 0);
    // Every profession a definition draws, 68 × 88 frames and a cape row
    // a look: two pages, 3168 × 3972 and 3128 × 2472, 81.3 MB.
    expect(bytes).toBeLessThan(82e6);
  });

  it("draws every frame on the page its texture names", async () => {
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS);
    await made.bake([...SIXTEEN, ...CREATURES]);
    const pages = pagesOf(surfaces);
    for (const look of SIXTEEN) {
      const frames = [
        made.frame(look, 4, "stand"),
        made.attackFrame(look, 4, "attack-a"),
        made.lyingFrame(look, 4),
        made.capeFrame(look, 4, "hang"),
      ];
      for (const frame of frames) {
        expect(frame).toBeDefined();
        const page = pages.find((surface) => surface.key === frame?.texture);
        expect(page?.frames.has(frame?.name ?? "")).toBe(true);
      }
    }
  });

  it("puts a 17th look on the last page alone: the pages already filled upload nothing", async () => {
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS);
    await made.bake([...SIXTEEN, ...CREATURES]);
    const filled = pagesOf(surfaces).slice(0, -1);
    expect(filled.length).toBeGreaterThan(0);
    const before = filled.map((page) => ({ refreshes: page.refreshes, rects: page.rects.length }));
    await made.bake([guilded(16)]);
    expect(filled.map((page) => page.destroyed)).toEqual(filled.map(() => false));
    expect(filled.map((page) => ({ refreshes: page.refreshes, rects: page.rects.length }))).toEqual(
      before,
    );
    const frame = made.frame(guilded(16), 4, "stand");
    expect(filled.some((page) => page.key === frame?.texture)).toBe(false);
  });

  it("makes every page anew after a lost context", async () => {
    const { atlas: made, surfaces } = atlas(0, CHARACTER_DEFINITIONS);
    await made.bake([...SIXTEEN, ...CREATURES]);
    const before = pagesOf(surfaces);
    made.rebuild();
    expect(before.every((page) => page.destroyed)).toBe(true);
    const after = pagesOf(surfaces);
    expect(after).toHaveLength(before.length);
    for (const look of SIXTEEN) {
      const frame = made.frame(look, 4, "stand");
      expect(after.find((page) => page.key === frame?.texture)?.frames.has(frame?.name ?? "")).toBe(
        true,
      );
    }
  });
});
