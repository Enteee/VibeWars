import { afterEach, describe, expect, it, vi } from "vitest";

import { stackLookKey, type BodyStackLook, type PaintedRow } from "../stack-atlas.js";
import {
  characterBaker,
  isLookMessage,
  poolSize,
  type LookBake,
  type LookMessage,
  type LookWorker,
} from "./bake-pool.js";

// The worker draws in a thread of its own: it must not need Phaser to.
vi.mock("phaser", () => {
  throw new Error("the character bake imports Phaser");
});

const MONK: BodyStackLook = {
  kind: "body",
  body: 0x59c2ff,
  cape: undefined,
  emblemFrame: undefined,
  primary: "monk",
  secondary: "warrior",
  physique: { height: "average", build: "average" },
  armed: true,
};
const RANGER: BodyStackLook = { ...MONK, primary: "ranger" };
const DERVISH: BodyStackLook = { ...MONK, primary: "dervish" };

/** An image a worker posts, standing in: whether it was closed. */
function fakeBitmap(): ImageBitmap & { readonly closed: boolean } {
  let closed = false;
  return {
    width: 68,
    height: 88,
    get closed() {
      return closed;
    },
    close: () => {
      closed = true;
    },
  };
}

function painted(key: string, image: ImageBitmap): PaintedRow<ImageBitmap> {
  return {
    key,
    short: false,
    width: 68,
    height: 88,
    feetX: 34,
    feetY: 68,
    radius: 14,
    perLine: 1,
    names: [`${key}:0:stand`],
    image,
  };
}

/** A worker that answers when told to. */
class FakeWorker implements LookWorker {
  public onmessage: ((event: MessageEvent<LookBake>) => void) | null = null;
  public onerror: ((event: ErrorEvent) => void) | null = null;
  public readonly posted: LookMessage[] = [];

  public postMessage(data: LookMessage): void {
    this.posted.push(data);
  }

  /** Post the last look asked for, drawn on `image`. */
  public answer(image: ImageBitmap = fakeBitmap(), key = this.posted.at(-1)?.key ?? ""): void {
    const data: LookBake = { kind: "look", key, rows: [painted(key, image)], ms: 1 };
    this.onmessage?.(new MessageEvent("message", { data }));
  }

  /** Throw in the worker, as a bake that fails does. */
  public fail(message: string): void {
    const event = Object.assign(new Event("error"), {
      message,
      filename: "bake-worker.ts",
      lineno: 1,
      colno: 1,
      error: new Error(message),
    });
    this.onerror?.(event);
  }
}

function pool(cores = 8): {
  readonly baker: ReturnType<typeof characterBaker>;
  readonly workers: FakeWorker[];
} {
  const workers: FakeWorker[] = [];
  const baker = characterBaker({
    createWorker: () => {
      const worker = new FakeWorker();
      workers.push(worker);
      return worker;
    },
    cores,
  });
  return { baker, workers };
}

describe("character bake pool (#5071)", () => {
  it("keeps one core for the main thread, at least one worker and at most four", () => {
    expect([1, 2, 3, 4, 5, 6, 16].map(poolSize)).toEqual([1, 1, 2, 3, 4, 4, 4]);
  });

  it("makes workers as looks come, up to its size, and queues the rest in order", async () => {
    const { baker, workers } = pool(3);
    const monk = baker.bake("monk", MONK);
    const ranger = baker.bake("ranger", RANGER);
    const dervish = baker.bake("dervish", DERVISH);
    expect(workers).toHaveLength(2);
    expect(workers.map((worker) => worker.posted.map((message) => message.key))).toEqual([
      ["monk"],
      ["ranger"],
    ]);
    workers[0]?.answer();
    await expect(monk).resolves.toMatchObject({ key: "monk" });
    // The freed worker takes the queued look; no third is made.
    expect(workers).toHaveLength(2);
    expect(workers[0]?.posted.at(-1)?.key).toBe("dervish");
    workers[0]?.answer();
    workers[1]?.answer();
    await expect(dervish).resolves.toMatchObject({ key: "dervish" });
    await expect(ranger).resolves.toMatchObject({ key: "ranger" });
  });

  it("shares one bake between two asks for the same look", async () => {
    const { baker, workers } = pool();
    const first = baker.bake("monk", MONK);
    const second = baker.bake("monk", MONK);
    expect(second).toBe(first);
    expect(workers.flatMap((worker) => worker.posted)).toHaveLength(1);
    workers[0]?.answer();
    await first;
    // Still held: asked again, it is not baked again.
    expect(baker.bake("monk", MONK)).toBe(first);
    expect(workers.flatMap((worker) => worker.posted)).toHaveLength(1);
  });

  it("closes a look's images once the last hold on it is let go, and bakes it anew after", async () => {
    const { baker, workers } = pool(2);
    const image = fakeBitmap();
    const bake = baker.bake("monk", MONK);
    void baker.bake("monk", MONK);
    workers[0]?.answer(image);
    await bake;
    baker.release("monk");
    await Promise.resolve();
    expect(image.closed).toBe(false);
    baker.release("monk");
    await Promise.resolve();
    expect(image.closed).toBe(true);
    void baker.bake("monk", MONK);
    expect(workers[0]?.posted).toHaveLength(2);
  });

  it("drops a look let go while it bakes: its images are closed when they come", async () => {
    const { baker, workers } = pool(2);
    const image = fakeBitmap();
    const bake = baker.bake("monk", MONK);
    baker.release("monk");
    workers[0]?.answer(image);
    await bake;
    await Promise.resolve();
    expect(image.closed).toBe(true);
  });

  it("rejects a look its worker fails to draw, keeps nothing of it, and bakes on", async () => {
    const { baker, workers } = pool(2);
    const monk = baker.bake("monk", MONK);
    const ranger = baker.bake("ranger", RANGER);
    workers[0]?.fail("no definition");
    await expect(monk).rejects.toThrow(/character bake of monk failed: no definition/);
    // The same worker takes the next look.
    expect(workers[0]?.posted.at(-1)?.key).toBe("ranger");
    workers[0]?.answer();
    await expect(ranger).resolves.toMatchObject({ key: "ranger" });
    // A failed look is not held: asked again, it bakes again.
    void baker.bake("monk", MONK);
    expect(workers[0]?.posted.at(-1)?.key).toBe("monk");
  });

  it("rejects a look answered with another's rows", async () => {
    const { baker, workers } = pool(2);
    const monk = baker.bake("monk", MONK);
    workers[0]?.answer(fakeBitmap(), "ranger");
    await expect(monk).rejects.toThrow(/ranger posted for monk/);
  });
});

describe("isLookMessage (#5071)", () => {
  const message: LookMessage = { kind: "look", key: "monk", look: MONK };

  it("takes a look message", () => {
    expect(isLookMessage(message)).toBe(true);
    expect(isLookMessage({ ...message, look: { ...MONK, secondary: undefined } })).toBe(true);
    // No primary, the training dummy: the Warrior draws it, unarmed (#5183).
    const dummy = { ...MONK, primary: undefined, secondary: undefined, armed: false };
    expect(isLookMessage({ ...message, look: dummy })).toBe(true);
    const cape = { main: 1, trim: 2, emblem: "0", palette: [3] };
    expect(isLookMessage({ ...message, look: { ...MONK, cape } })).toBe(true);
    const emblemFrame = { colour: "trim", studs: true };
    expect(isLookMessage({ ...message, look: { ...MONK, cape, emblemFrame } })).toBe(true);
  });

  it("takes a creature look a character definition draws, and no other (#5191)", () => {
    const guard = { kind: "creature", look: "guard" };
    expect(isLookMessage({ ...message, key: "creature:guard", look: guard })).toBe(true);
    for (const look of [
      { kind: "creature", look: "ghostly-hero" },
      { kind: "creature", look: "dragon" },
      { kind: "creature" },
      { kind: "body", look: "guard" },
      { ...guard, kind: undefined },
    ]) {
      expect(isLookMessage({ ...message, look }), JSON.stringify(look)).toBe(false);
    }
  });

  it("refuses anything else", () => {
    for (const wrong of [
      undefined,
      null,
      "look",
      { ...message, kind: "floor" },
      { ...message, key: 3 },
      { ...message, look: undefined },
      { ...message, look: { ...MONK, kind: "creature" } },
      { ...message, look: { ...MONK, primary: "bard" } },
      { ...message, look: { ...MONK, cape: { main: 1 } } },
      { ...message, look: { ...MONK, emblemFrame: { colour: "gold", studs: true } } },
      { ...message, look: { ...MONK, secondary: "bard" } },
      { ...message, look: { ...MONK, body: "blue" } },
      { ...message, look: { ...MONK, cape: "red" } },
      { ...message, look: { ...MONK, armed: "yes" } },
      { ...message, look: { ...MONK, physique: { height: "huge", build: "average" } } },
      { ...message, look: { ...MONK, physique: undefined } },
    ]) {
      expect(isLookMessage(wrong)).toBe(false);
    }
  });
});

describe("bake worker (#5071)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** A 2d context that draws nothing: every method a no-op, every gradient one too. */
  const context = (): object =>
    new Proxy(
      {},
      {
        get: (target: Record<string | symbol, unknown>, name) =>
          name in target ? target[name] : () => ({ addColorStop: () => undefined }),
        set: (target: Record<string | symbol, unknown>, name, value: unknown) => {
          target[name] = value;
          return true;
        },
      },
    );

  it("draws a look's rows, each on a canvas its size, and posts their images: neither Phaser nor the DOM", async () => {
    const posted: { data: unknown; transfer: unknown }[] = [];
    const canvases: { width: number; height: number }[] = [];
    vi.stubGlobal("onmessage", null);
    vi.stubGlobal("postMessage", (data: unknown, options: { transfer: unknown }) => {
      posted.push({ data, transfer: options.transfer });
    });
    vi.stubGlobal(
      "OffscreenCanvas",
      class {
        public constructor(width: number, height: number) {
          canvases.push({ width, height });
        }
        public getContext(): object {
          return context();
        }
        public transferToImageBitmap(): ImageBitmap {
          return fakeBitmap();
        }
      },
    );
    await import("./bake-worker.js");
    const handle: unknown = Reflect.get(globalThis, "onmessage");
    if (typeof handle !== "function") {
      throw new Error("the worker set no onmessage");
    }
    // A worn cape (#5089): a capeless Monk bakes no cape row.
    const caped: BodyStackLook = {
      ...MONK,
      cape: { main: 0x203040, trim: 0xc0a060, emblem: "", palette: [] },
    };
    const key = stackLookKey(caped);
    const message: LookMessage = { kind: "look", key, look: caped };
    handle(new MessageEvent("message", { data: message }));
    expect(posted).toHaveLength(1);
    const [{ data, transfer } = { data: undefined, transfer: undefined }] = posted;
    expect(data).toMatchObject({ kind: "look", key });
    const rows = (data as LookBake).rows;
    // Its standing, lying and cape rows, each its own image, all sent.
    expect(rows.map((row) => row.key)).toEqual([key, `${key}:lying`, `${key}:cape`]);
    expect(transfer).toEqual(rows.map((row) => row.image));
    expect(canvases).toHaveLength(rows.length);
    expect(() => handle(new MessageEvent("message", { data: { kind: "floor" } }))).toThrow(
      /not a look message/,
    );
  });
});
