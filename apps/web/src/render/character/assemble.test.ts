import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { project, ring } from "../camera.js";
import { CAPE_STATES, STACK_POSES } from "../sprite-stack.js";
import { pathBounds, translatePath, type Point } from "../vector/path.js";
import { posedAnchors, turned, type AnchorId } from "./anchors.js";
import { assemble } from "./assemble.js";
import { groupsBounds } from "./geometry.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type GeometryShape,
} from "./definition.js";
import {
  DERVISH_MEASURE,
  DERVISH_POC,
  POC_POSES,
  POC_VIEWS,
  pocHeading,
  type PocViewId,
} from "./poc-dervish.js";
import * as pocFrames from "./poc-frames.js";
import { flatten } from "./revolve.js";

const square: GeometryShape = {
  id: "square",
  path: [
    { op: "move", x: -0.1, y: 0 },
    { op: "line", x: 0.1, y: 0 },
    { op: "line", x: 0.1, y: 0.2 },
    { op: "line", x: -0.1, y: 0.2 },
    { op: "close" },
  ],
  depth: 0,
  normal: "flat",
};

/** A part drawn round the screen point `x`, `y`. */
function part(
  id: string,
  layer: CharacterComponent["layer"],
  extra: Partial<CharacterComponent> = {},
  at = { x: 0, y: 0 },
): CharacterComponent {
  return {
    id,
    slot: "accessories",
    geometry: { front: [{ ...square, path: translatePath(square.path, at.x, at.y) }] },
    material: "cloth",
    depth: 0,
    layer,
    ...extra,
  };
}

function figure(
  components: readonly CharacterComponent[],
  extra: Partial<CharacterDefinition> = {},
): CharacterDefinition {
  return defineCharacter({
    id: "test",
    components,
    materials: [{ id: "cloth", material: "cloth", tone: "cloth" }],
    attachments: [
      { anchor: "waist", at: { x: 0, y: 0, z: 1 } },
      { anchor: "shoulder-l", at: { x: 0.5, y: 0, z: 1.6 }, parent: "waist" },
      { anchor: "shoulder-r", at: { x: -0.5, y: 0, z: 1.6 }, parent: "waist" },
      { anchor: "hand-r", at: { x: -0.7, y: 0.2, z: 0.9 }, parent: "shoulder-r" },
      { anchor: "weapon-grip", at: { x: -0.7, y: 0.2, z: 0.9 }, parent: "hand-r" },
    ],
    poses: [
      { id: "stand" },
      { id: "reach", anchors: { "hand-r": { x: 0.3, y: 0.4, z: 0.5 } } },
      { id: "shrug", anchors: { "shoulder-l": { x: 0, y: 0, z: 0.2 } } },
    ],
    directions: [
      { id: "front", heading: 0 },
      { id: "side", heading: 90 },
    ],
    palette: DERVISH_POC.palette,
    ...extra,
  });
}

const ids = (list: ReturnType<typeof assemble>): string[] => list.map((g) => g.id);

describe("assemble", () => {
  it("draws components in layer order, whatever order they are defined in", () => {
    const def = figure([
      part("sword", "weapon"),
      part("cape", "rear-cape"),
      part("hood", "front-head-covering"),
      part("tunic", "torso"),
    ]);
    expect(ids(assemble(def, "front", "stand"))).toEqual(["cape", "tunic", "hood", "sword"]);
  });

  it("follows a definition's own layer order", () => {
    const def = figure([part("sword", "weapon"), part("cape", "rear-cape")], {
      layerOrder: ["weapon", "rear-cape"],
    });
    expect(ids(assemble(def, "front", "stand"))).toEqual(["sword", "cape"]);
  });

  it("draws equal depths in one layer in definition order, and lower depths first", () => {
    const def = figure([
      part("b", "torso"),
      part("a", "torso"),
      part("first", "torso", { depth: -1 }),
    ]);
    expect(ids(assemble(def, "front", "stand"))).toEqual(["first", "b", "a"]);
  });

  it("moves a component to another layer in one direction", () => {
    const def = figure([
      part("cape", "rear-cape", {
        geometry: { front: [square], side: [square] },
        transform: { directional: { side: { layer: "foreground" } } },
      }),
      part("tunic", "torso", { geometry: { front: [square], side: [square] } }),
    ]);
    expect(ids(assemble(def, "front", "stand"))).toEqual(["cape", "tunic"]);
    expect(ids(assemble(def, "side", "stand"))).toEqual(["tunic", "cape"]);
  });

  it("carries a weapon with its hand: moving the hand anchor moves the weapon by its projection", () => {
    const def = figure([part("sword", "weapon", { anchor: "weapon-grip" })]);
    const box = (pose: string): ReturnType<typeof pathBounds> =>
      pathBounds(assemble(def, "front", pose)[0]?.shapes[0]?.path ?? []);
    const moved = project({ x: 0.3, y: 0.4, z: 0.5 });
    expect(box("reach").minX - box("stand").minX).toBeCloseTo(moved.x);
    expect(box("reach").minY - box("stand").minY).toBeCloseTo(moved.y);
  });

  it("turns anchors with the body: from the side the hand's forward reach is across the screen", () => {
    const def = figure([
      part("sword", "weapon", { anchor: "weapon-grip", geometry: { side: [square] } }),
    ]);
    const box = (pose: string): ReturnType<typeof pathBounds> =>
      pathBounds(assemble(def, "side", pose)[0]?.shapes[0]?.path ?? []);
    // Facing screen right, forward (+y) is screen x; the figure's left (+x) is away from the camera.
    const moved = project({ x: 0.4, y: -0.3, z: 0.5 });
    expect(box("reach").minX - box("stand").minX).toBeCloseTo(moved.x);
    expect(box("reach").minY - box("stand").minY).toBeCloseTo(moved.y);
  });

  it("mirrors a component across the body: its geometry flips and it hangs from the other side", () => {
    const def = figure([
      part("pauldron", "front-clothing", { anchor: "shoulder-r" }, { x: -0.5, y: 1.6 }),
      part(
        "pauldron-l",
        "front-clothing",
        { anchor: "shoulder-r", transform: { mirror: true } },
        { x: -0.5, y: 1.6 },
      ),
    ]);
    const [right, left] = assemble(def, "front", "shrug").map((g) =>
      pathBounds(g.shapes[0]?.path ?? []),
    );
    // Only the left shoulder shrugs, and only the mirrored piece follows it.
    expect(right?.minX).toBeCloseTo(-0.6);
    expect(right?.minY).toBeCloseTo(1.6);
    expect(left?.minX).toBeCloseTo(0.4);
    expect(left?.minY).toBeCloseTo(1.8);
  });

  it("rotates and scales about the anchor, then deforms", () => {
    const def = figure(
      [part("arm", "arms", { anchor: "shoulder-r" }, { x: -0.5, y: 1.6 }), part("hem", "legs")],
      {
        poses: [
          {
            id: "swing",
            transforms: {
              arm: { rotate: 180 },
              hem: { scale: { x: 2, y: 1 }, deform: { shear: 0.1, top: 0.2 } },
            },
          },
        ],
      },
    );
    const [hem, arm] = assemble(def, "front", "swing").map((g) => g.shapes[0]?.path ?? []);
    // Turned half round the shoulder: the square hangs below it.
    expect(pathBounds(arm ?? []).maxY).toBeCloseTo(1.6);
    expect(pathBounds(arm ?? []).minY).toBeCloseTo(1.4);
    // Twice as wide about the root, and the bottom swung by the whole shear.
    expect(hem?.[0]).toEqual({ op: "move", x: -0.1, y: 0 });
    expect(hem?.[2]).toEqual({ op: "line", x: 0.2, y: 0.2 });
  });

  it("is deterministic: the same definition, view and pose give the same list", () => {
    for (const view of POC_VIEWS) {
      for (const pose of POC_POSES) {
        expect(assemble(DERVISH_POC, view, pose)).toEqual(assemble(DERVISH_POC, view, pose));
      }
    }
  });

  it("swaps one component without touching any other: the Dervish in a turban", () => {
    const hood = DERVISH_POC.components.find((c) => c.id === "hood");
    expect(hood).toBeDefined();
    const wrap = (z: number, r: number): GeometryShape => ({
      id: `wrap-${String(z)}`,
      path: ring(0, z, r),
      depth: z,
      normal: "cylinder",
    });
    const turban: CharacterComponent = {
      id: "turban",
      slot: "hood",
      geometry: Object.fromEntries(
        POC_VIEWS.map((view) => [view, [wrap(1.8, 0.42), wrap(1.95, 0.38), wrap(2.1, 0.3)]]),
      ),
      material: hood?.material ?? "",
      anchor: "neck",
      depth: 0,
      layer: "front-head-covering",
    };
    const variant = defineCharacter({
      ...DERVISH_POC,
      id: "dervish-turban",
      components: DERVISH_POC.components.map((c) => (c.id === "hood" ? turban : c)),
    });
    for (const view of POC_VIEWS) {
      for (const pose of POC_POSES) {
        const before = assemble(DERVISH_POC, view, pose);
        const after = assemble(variant, view, pose);
        expect(after.filter((g) => g.id !== "turban")).toEqual(
          before.filter((g) => g.id !== "hood"),
        );
        expect(ids(after)).toContain("turban");
      }
    }
  });
});

describe("defineCharacter", () => {
  it("throws on a round component that authors more than its front", () => {
    const revolve = { axisX: 0, top: "closed", bottom: "closed", depth: 1 } as const;
    expect(() =>
      figure([part("head", "head", { revolve, geometry: { front: [square], side: [square] } })]),
    ).toThrow(/component "head" revolves, so authors only its front; it also has "side"/);
    expect(() => figure([part("head", "head", { revolve })])).not.toThrow();
  });

  it("throws on a round component with no depth", () => {
    const revolve = { axisX: 0, top: "closed", bottom: "closed", depth: 0 } as const;
    expect(() => figure([part("head", "head", { revolve })])).toThrow(
      /component "head" revolves with depth 0, not above 0/,
    );
  });

  it("throws on a component that names an anchor the body does not define", () => {
    expect(() => figure([part("boot", "legs", { anchor: "foot-l" })])).toThrow(
      /component "boot" names unknown anchor "foot-l"/,
    );
  });

  it("throws on a mirrored component whose other side is not defined", () => {
    expect(() =>
      figure([part("glove", "hands", { anchor: "hand-r", transform: { mirror: true } })]),
    ).toThrow(/unknown anchor "hand-l"/);
  });

  it("throws on a component mirrored in a direction that is not front or rear", () => {
    const side = { front: [square], side: [square] };
    expect(() =>
      figure([
        part("glove", "hands", {
          anchor: "shoulder-r",
          geometry: side,
          transform: { mirror: true },
        }),
      ]),
    ).toThrow(/component "glove" mirrors in "side" \(heading 90\)/);
    expect(() =>
      figure([
        part("glove", "hands", {
          anchor: "shoulder-r",
          geometry: side,
          transform: { directional: { side: { mirror: true } } },
        }),
      ]),
    ).toThrow(/mirrors in "side"/);
    expect(() =>
      figure([part("glove", "hands", { anchor: "shoulder-r", transform: { mirror: true } })], {
        directions: [
          { id: "front", heading: 0 },
          { id: "rear", heading: 180 },
        ],
      }),
    ).not.toThrow();
  });

  it("throws on a deformation whose top is not above 0", () => {
    expect(() =>
      figure([part("hem", "legs", { transform: { deform: { shear: 0.1, top: 0 } } })]),
    ).toThrow(/component "hem" deforms with top 0;/);
    expect(() =>
      figure([part("hem", "legs")], {
        poses: [{ id: "swing", transforms: { hem: { deform: { shear: 0.1, top: -1 } } } }],
      }),
    ).toThrow(/pose "swing" on "hem" deforms with top -1;/);
  });

  it("throws on a material it does not define, on the component or on one shape", () => {
    expect(() => figure([part("sash", "torso", { material: "silk" })])).toThrow(
      /component "sash" names unknown material "silk"/,
    );
    expect(() =>
      figure([part("sash", "torso", { geometry: { front: [{ ...square, material: "silk" }] } })]),
    ).toThrow(/unknown material "silk"/);
  });

  it("throws on an anchor whose parent comes after it", () => {
    expect(() =>
      figure([], {
        attachments: [
          { anchor: "hand-r", at: { x: 0, y: 0, z: 1 }, parent: "waist" },
          { anchor: "waist", at: { x: 0, y: 0, z: 1 } },
        ],
      }),
    ).toThrow(/"hand-r" hangs from "waist"/);
  });

  it("throws on a pose that moves a component it does not have", () => {
    expect(() =>
      figure([], { poses: [{ id: "wave", transforms: { flag: { rotate: 5 } } }] }),
    ).toThrow(/pose "wave" transforms unknown component "flag"/);
  });

  it("throws on a cape state that adjusts a direction it does not have", () => {
    const hang = { directional: { up: { rotate: 5 } } };
    expect(() =>
      figure([], {
        capes: { hang, lift: {}, trail: {}, "swing-left": {}, "swing-right": {} },
      }),
    ).toThrow(/cape state "hang" adjusts unknown direction "up"/);
  });
});

describe("the Dervish's poses (#4999)", () => {
  /** Where an anchor of the PoC Dervish is on screen in a view and pose. */
  const anchorOnScreen = (view: PocViewId, pose: string, anchor: AnchorId): Point => {
    const posing = DERVISH_POC.poses.find((p) => p.id === pose);
    const at = posedAnchors(DERVISH_POC.attachments, posing?.anchors ?? {}).get(anchor);
    if (at === undefined) throw new Error(`no ${anchor} in ${pose}`);
    return project(turned(at, pocHeading(view)));
  };
  /** The middle of one drawn shape's bounds. */
  const middle = (view: PocViewId, pose: string, component: string, id: string): Point => {
    const shape = assemble(DERVISH_POC, view, pose)
      .find((g) => g.id === component)
      ?.shapes.find((s) => s.id === id);
    if (shape === undefined) throw new Error(`no ${component}/${id} in ${view} ${pose}`);
    const b = pathBounds(shape.path);
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  };
  const between = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
  /** Half a pixel at the bake's 21 px a radius. */
  const HALF_PX = 0.5 / 21;

  it("names every stacker pose, the knockdown and the attack: no second pose vocabulary", () => {
    const ids = DERVISH_POC.poses.map((p) => p.id);
    for (const pose of [...STACK_POSES, "lying", "attack"]) {
      expect(ids, pose).toContain(pose);
      expect(() => assemble(DERVISH_POC, "h090", pose)).not.toThrow();
    }
    expect("pocPose" in pocFrames).toBe(false);
  });

  it("draws the cast arms as the walking arms, turned: no swapped drawing", () => {
    for (const component of DERVISH_POC.components.filter((c) => c.slot === "arms")) {
      expect(component.visibility?.poses, component.id).toBeUndefined();
    }
  });

  it("keeps the scythe's grip in the drawn hand, in every pose and direction", () => {
    for (const view of POC_VIEWS) {
      const hand = middle(view, "stand", "arm-r", "hand");
      const grip = anchorOnScreen(view, "stand", "weapon-grip");
      for (const pose of POC_POSES) {
        const handMoved = middle(view, pose, "arm-r", "hand");
        const gripMoved = anchorOnScreen(view, pose, "weapon-grip");
        const offBy = between(
          { x: handMoved.x - hand.x, y: handMoved.y - hand.y },
          { x: gripMoved.x - grip.x, y: gripMoved.y - grip.y },
        );
        expect(offBy, `${view} ${pose}`).toBeLessThan(HALF_PX);
        // The grip anchor is the hand anchor's: the hand carries it.
        expect(gripMoved, `${view} ${pose}`).toEqual(anchorOnScreen(view, pose, "hand-r"));
      }
    }
  });

  it("swings the hands further than the head across the walk", () => {
    const walk = ["contact-a", "pass-a", "contact-b", "pass-b"] as const;
    for (const view of POC_VIEWS) {
      const travel = (anchor: AnchorId): number =>
        Math.max(
          ...walk.map((pose, i) =>
            between(
              anchorOnScreen(view, pose, anchor),
              anchorOnScreen(view, walk[(i + 1) % walk.length] ?? pose, anchor),
            ),
          ),
        );
      const head = travel("head-centre");
      expect(head, view).toBeLessThan(travel("hand-r"));
      expect(head, view).toBeLessThan(travel("hand-l"));
    }
  });

  it("breathes by at most a pixel, and passes nearly upright but not as it stands", () => {
    /** The furthest any drawn point is from where it stands, at 21 px a radius. */
    const fromStand = (view: PocViewId, pose: string): number => {
      const stand = assemble(DERVISH_POC, view, "stand");
      const posed = assemble(DERVISH_POC, view, pose);
      let furthest = 0;
      stand.forEach((group, g) => {
        expect(posed[g]?.id).toBe(group.id);
        group.shapes.forEach((shape, s) => {
          const there = flatten(posed[g]?.shapes[s]?.path ?? []).flat();
          flatten(shape.path)
            .flat()
            .forEach((p, i) => {
              furthest = Math.max(furthest, between(p, there[i] ?? p));
            });
        });
      });
      return furthest * 21;
    };
    for (const view of POC_VIEWS) {
      for (const breath of ["breath-a", "breath-b"]) {
        const by = fromStand(view, breath);
        expect(by, `${view} ${breath}`).toBeGreaterThan(0);
        expect(by, `${view} ${breath}`).toBeLessThanOrEqual(1);
      }
      for (const [pass, contact] of [
        ["pass-a", "contact-a"],
        ["pass-b", "contact-b"],
      ] as const) {
        expect(fromStand(view, pass), `${view} ${pass}`).toBeGreaterThan(0);
        expect(fromStand(view, pass), `${view} ${pass}`).toBeLessThan(fromStand(view, contact));
      }
    }
  });

  it("lays the knockdown down: lower than it is long, from the side", () => {
    const b = groupsBounds(assemble(DERVISH_POC, "h090", "lying"));
    expect(b.maxY - b.minY).toBeLessThan((b.maxX - b.minX) * 0.75);
    expect(b.maxY).toBeLessThan(DERVISH_MEASURE.peakY * 0.7);
  });

  it("gives every cape state its own outline of the one cape, in every direction", () => {
    for (const view of POC_VIEWS) {
      const outlines = CAPE_STATES.map((state) =>
        JSON.stringify(assemble(DERVISH_POC, view, "stand", state).find((g) => g.id === "cape")),
      );
      expect(new Set(outlines).size, view).toBe(CAPE_STATES.length);
      expect(assemble(DERVISH_POC, view, "stand", "hang")).toEqual(
        assemble(DERVISH_POC, view, "stand"),
      );
      // Only the cape: every other component is the pose's.
      const others = (state: (typeof CAPE_STATES)[number]): string =>
        JSON.stringify(
          assemble(DERVISH_POC, view, "contact-a", state).filter((g) => g.id !== "cape"),
        );
      expect(others("trail"), view).toBe(others("hang"));
    }
  });

  it("is deterministic in every cape state", () => {
    for (const state of CAPE_STATES) {
      expect(assemble(DERVISH_POC, "h135", "cast", state)).toEqual(
        assemble(DERVISH_POC, "h135", "cast", state),
      );
    }
  });
});

describe("the Dervish from behind (#5010)", () => {
  const { waistY, shoulderY } = DERVISH_MEASURE;
  const neckZ = DERVISH_POC.attachments.find((a) => a.anchor === "neck")?.at.z ?? NaN;

  /** One shape of one component, assembled in a view and pose. */
  const drawn = (view: string, pose: string, component: string, id: string): Point[][] => {
    const group = assemble(DERVISH_POC, view, pose).find((g) => g.id === component);
    const found = group?.shapes.find((s) => s.id === id);
    if (found === undefined) throw new Error(`no ${component}/${id} in ${view} ${pose}`);
    return flatten(found.path);
  };

  /** Where polygons cross the horizontal line at `y`: their leftmost and rightmost x. */
  const across = (polygons: readonly Point[][], y: number): { min: number; max: number } => {
    let min = Infinity;
    let max = -Infinity;
    for (const poly of polygons) {
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length] ?? a;
        if ((a.y - y) * (b.y - y) > 0 || a.y === b.y) return;
        const x = a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
        min = Math.min(min, x);
        max = Math.max(max, x);
      });
    }
    return { min, max };
  };
  const halfWidth = (polygons: readonly Point[][], y: number): number => {
    const { min, max } = across(polygons, y);
    return (max - min) / 2;
  };

  it("hangs the hood's tail from behind and in profile only", () => {
    for (const view of POC_VIEWS) {
      const ids = assemble(DERVISH_POC, view, "stand").map((g) => g.id);
      const heading = DERVISH_POC.directions.find((d) => d.id === view)?.heading ?? 0;
      expect(ids.includes("hood-tail"), view).toBe(heading >= 90);
    }
  });

  it("ends the tail below the hood and above the waist", () => {
    const lowest = Math.min(
      ...drawn("h180", "stand", "hood-tail", "tail")
        .flat()
        .map((p) => p.y),
    );
    expect(lowest).toBeLessThan(neckZ);
    expect(lowest).toBeGreaterThan(waistY);
  });

  it("pinches the rear cape at the waist, narrower than at the shoulders and the hem", () => {
    const cloak = drawn("h180", "stand", "cape", "cloak");
    const waist = halfWidth(cloak, waistY);
    expect(waist).toBeLessThan(halfWidth(cloak, shoulderY - 0.1));
    expect(waist).toBeLessThan(halfWidth(cloak, 0.35));
  });

  it("keeps the rear cape's hem inside the robe's bell, however the walk sways it", () => {
    for (const pose of ["stand", "contact-a", "pass-a", "contact-b", "pass-b"]) {
      // The hem band: higher up, the cape is wider than the bell by design, round the waist.
      for (const y of [0.32, 0.4, 0.5]) {
        const cape = across(drawn("h180", pose, "cape", "cloak"), y);
        const robe = across(drawn("h180", pose, "robe", "bell"), y);
        expect(cape.min, `${pose} at ${String(y)}`).toBeGreaterThanOrEqual(robe.min);
        expect(cape.max, `${pose} at ${String(y)}`).toBeLessThanOrEqual(robe.max);
      }
    }
  });

  it("leaves the front cape hanging straight, the same in every front view", () => {
    const front = DERVISH_POC.components.find((c) => c.id === "cape")?.geometry;
    expect(front?.h022).toEqual(front?.h000);
    expect(front?.h045).toEqual(front?.h000);
    const cloak = flatten(front?.h000?.find((s) => s.id === "cloak")?.path ?? []);
    expect(halfWidth(cloak, waistY)).toBeGreaterThan(halfWidth(cloak, shoulderY - 0.1));
  });
});

describe("the one camera", () => {
  it("is the only place a character module gets its squash, height or view angle", () => {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    // A declaration of its own, not a use of the camera's.
    const own = /(squash|SQUASH|HEIGHT_SCALE|VIEW_ANGLE|ELEVATION)\w*\s*=(?!=)/;
    expect(own.test("const VIEW_SQUASH = 0.82;")).toBe(true);
    const offenders = readdirSync(dir)
      .filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"))
      .flatMap((f) =>
        readFileSync(path.join(dir, f), "utf8")
          .split("\n")
          .filter((line) => own.test(line))
          .map((line) => `${f}: ${line.trim()}`),
      );
    expect(offenders).toEqual([]);
  });
});
