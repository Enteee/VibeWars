import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { project, ring, type WorldPoint } from "../camera.js";
import { CAPE_STATES, STACK_POSES } from "../sprite-stack.js";
import { pathBounds, translatePath, type Point } from "../vector/path.js";
import { posedAnchors, turned, type AnchorId } from "./anchors.js";
import { assemble } from "./assemble.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPoseDefinition,
  type GeometryShape,
} from "./definition.js";
import { RIG_POSES, RIG_VIEWS } from "./components/rig.js";
import { DERVISH_MEASURE, DERVISH } from "./definitions/dervish.js";
import { flatten } from "./revolve.js";
import { inDirection, placePath } from "./transform.js";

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
    bounds: { width: 62, height: 88, feetX: 31, feetY: 68 },
    alpha: 1,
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
    palette: DERVISH.palette,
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
    for (const view of RIG_VIEWS) {
      for (const pose of RIG_POSES) {
        expect(assemble(DERVISH, view, pose)).toEqual(assemble(DERVISH, view, pose));
      }
    }
  });

  it("swaps one component without touching any other: the Dervish in a turban", () => {
    const hood = DERVISH.components.find((c) => c.id === "hood");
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
        RIG_VIEWS.map((view) => [view, [wrap(1.8, 0.42), wrap(1.95, 0.38), wrap(2.1, 0.3)]]),
      ),
      material: hood?.material ?? "",
      anchor: "neck",
      depth: 0,
      layer: "front-head-covering",
    };
    // The turban wears the hood's pose: the head moves as it did.
    const variant = defineCharacter({
      ...DERVISH,
      id: "dervish-turban",
      components: DERVISH.components.map((c) => (c.id === "hood" ? turban : c)),
      poses: DERVISH.poses.map((p) => ({
        ...p,
        transforms: Object.fromEntries(
          Object.entries(p.transforms ?? {}).map(([id, t]) => [id === "hood" ? "turban" : id, t]),
        ),
      })),
    });
    for (const view of RIG_VIEWS) {
      for (const pose of RIG_POSES) {
        const before = assemble(DERVISH, view, pose);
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

  it("throws on a second component in the main-weapon or off-hand slot (#5035)", () => {
    const sword = { slot: "main-weapon", weapon: "sword" } as const;
    const shield = { slot: "off-hand", offhand: "shield" } as const;
    expect(() =>
      figure([part("sword", "weapon", sword), part("shield", "weapon", shield)]),
    ).not.toThrow();
    expect(() => figure([part("a", "weapon", shield), part("b", "weapon", shield)])).toThrow(
      /2 components are in the off-hand slot; at most one may be/,
    );
    expect(() => figure([part("a", "weapon", sword), part("b", "weapon", sword)])).toThrow(
      /2 components are in the main-weapon slot; at most one may be/,
    );
  });

  it("throws on an off-hand named outside the off-hand slot, or missing in it (#5035)", () => {
    expect(() => figure([part("shield", "weapon", { offhand: "shield" })])).toThrow(
      /component "shield" names an off-hand outside the off-hand slot/,
    );
    expect(() => figure([part("shield", "weapon", { slot: "off-hand" })])).toThrow(
      /component "shield" is in the off-hand slot and must name an off-hand, or pair the main weapon/,
    );
  });

  it("takes the main weapon's pair in the off-hand slot, and nothing else there (#5171)", () => {
    const dagger = { slot: "main-weapon", weapon: "daggers" } as const;
    const pair = { slot: "off-hand", weapon: "daggers" } as const;
    expect(() => figure([part("a", "weapon", dagger), part("b", "weapon", pair)])).not.toThrow();
    expect(() =>
      figure([
        part("a", "weapon", { slot: "main-weapon", weapon: "sword" }),
        part("b", "weapon", pair),
      ]),
    ).toThrow(/component "b" pairs daggers in the off-hand slot, but the main weapon is not that/);
    expect(() => figure([part("b", "weapon", pair)])).toThrow(
      /component "b" pairs daggers in the off-hand slot, but the main weapon is not that/,
    );
    expect(() =>
      figure([part("a", "weapon", dagger), part("b", "weapon", { ...pair, offhand: "shield" })]),
    ).toThrow(/component "b" is in the off-hand slot and must name an off-hand, or pair/);
    expect(() => figure([part("a", "weapon", { weapon: "daggers" })])).toThrow(
      /component "a" names a weapon outside the main-weapon and off-hand slots/,
    );
    expect(() => figure([part("a", "weapon", { slot: "main-weapon" })])).toThrow(
      /component "a" is in the main-weapon slot and names no weapon/,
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
    expect(() => figure([], { poses: [{ id: "down", directionalAnchors: { up: {} } }] })).toThrow(
      /pose "down" moves anchors in unknown direction "up"/,
    );
    expect(() => figure([], { poses: [{ id: "down", drawnAs: "up" }] })).toThrow(
      /pose "down" is drawn as unknown direction "up"/,
    );
    expect(() => figure([], { capeStates: { trail: { flag: { rotate: 5 } } } })).toThrow(
      /cape state "trail" transforms unknown component "flag"/,
    );
  });
});

describe("the Dervish's poses (#4999)", () => {
  const pose = (id: string): CharacterPoseDefinition => {
    const found = DERVISH.poses.find((p) => p.id === id);
    if (found === undefined) throw new Error(`no pose "${id}"`);
    return found;
  };
  const heading = (view: string): number =>
    DERVISH.directions.find((d) => d.id === view)?.heading ?? NaN;
  /** Every anchor of the body in a pose and direction, in the body's frame. */
  const body = (id: string, view: string): ReadonlyMap<AnchorId, WorldPoint> =>
    posedAnchors(
      DERVISH.attachments,
      pose(id).directionalAnchors?.[view] ?? pose(id).anchors ?? {},
    );
  const anchor = (id: string, at: AnchorId, view: string): WorldPoint => {
    const found = body(id, view).get(at);
    if (found === undefined) throw new Error(`no anchor "${at}"`);
    return found;
  };
  const onScreen = (p: WorldPoint, view: string): Point => project(turned(p, heading(view)));

  it("has every stacker pose by name, lying and the attack pair: the stacker pose is the pose", () => {
    expect(DERVISH.poses.map((p) => p.id)).toEqual([
      ...STACK_POSES,
      "lying",
      "attack-a",
      "attack-b",
    ]);
    expect(RIG_POSES).toEqual([...STACK_POSES, "lying", "attack-a", "attack-b"]);
  });

  it("moves parts, not drawings: only the cast's light shows in one pose alone", () => {
    const swapped = DERVISH.components.filter((c) => c.visibility?.poses !== undefined);
    expect(swapped.map((c) => c.id)).toEqual(["cast-light"]);
  });

  it("holds the scythe's grip at the hand in every pose and direction", () => {
    for (const id of RIG_POSES) {
      for (const view of RIG_VIEWS) {
        const grip = onScreen(anchor(id, "weapon-grip", view), view);
        const hand = onScreen(anchor(id, "hand-r", view), view);
        expect(grip.x, `${id} ${view}`).toBeCloseTo(hand.x, 9);
        expect(grip.y, `${id} ${view}`).toBeCloseTo(hand.y, 9);
      }
    }
  });

  it("ends each sleeve where the pose put its hand, in every pose and direction", () => {
    for (const [arm, shoulder, hand] of [
      ["arm-r", "shoulder-r", "hand-r"],
      ["arm-l", "shoulder-l", "hand-l"],
    ] as const) {
      for (const id of RIG_POSES) {
        for (const view of RIG_VIEWS) {
          // At rest, as the pose draws it.
          const drawn = pose(id).drawnAs ?? view;
          const pivot = onScreen(anchor("stand", shoulder, view), drawn);
          const from = onScreen(anchor("stand", hand, view), drawn);
          const moved = onScreen(anchor(id, shoulder, view), view);
          const posing = inDirection(pose(id).transforms?.[arm], view);
          const [end] = placePath([{ op: "move", ...from }], posing, pivot);
          if (end?.op !== "move") throw new Error("a moved point is a move");
          const want = onScreen(anchor(id, hand, view), view);
          const where = `${arm} ${id} ${view}`;
          expect(end.x + moved.x - pivot.x, where).toBeCloseTo(want.x, 9);
          expect(end.y + moved.y - pivot.y, where).toBeCloseTo(want.y, 9);
        }
      }
    }
  });

  it("keeps the head steadier than either hand through the walk", () => {
    const cycle = ["contact-a", "pass-a", "contact-b", "pass-b", "contact-a"];
    const travel = (at: AnchorId): number =>
      cycle.slice(1).reduce((sum, id, i) => {
        const a = anchor(cycle[i] ?? "", at, "h000");
        const b = anchor(id, at, "h000");
        return sum + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      }, 0);
    const head = travel("head-centre");
    expect(head).toBeGreaterThan(0);
    expect(head).toBeLessThan(travel("hand-r"));
    expect(head).toBeLessThan(travel("hand-l"));
  });

  it("passes nearly upright, but not as it stands; breathes within a pixel at game size", () => {
    const outline = (view: string, id: string): string =>
      JSON.stringify(assemble(DERVISH, view, id));
    // The stacker's figures are 14 px a radius in a match (`STACK_BAKE_RADIUS`).
    const pixel = 1 / 14;
    for (const view of RIG_VIEWS) {
      for (const id of ["pass-a", "pass-b", "breath-a", "breath-b"]) {
        expect(outline(view, id), `${id} ${view}`).not.toEqual(outline(view, "stand"));
      }
      const still = assemble(DERVISH, view, "stand");
      for (const id of ["breath-a", "breath-b"]) {
        assemble(DERVISH, view, id).forEach((group, g) => {
          const was = still[g];
          expect(group.id).toBe(was?.id);
          group.shapes.forEach((shape, i) => {
            const a = pathBounds(shape.path);
            const b = pathBounds(was?.shapes[i]?.path ?? []);
            const where = `${id} ${view} ${group.id}/${shape.id}`;
            for (const k of ["minX", "maxX", "minY", "maxY"] as const) {
              expect(Math.abs(a[k] - b[k]), where).toBeLessThanOrEqual(pixel);
            }
          });
        });
      }
    }
  });

  it("swings the cape a different way in every cape state, and only the cape", () => {
    for (const view of RIG_VIEWS) {
      const hang = assemble(DERVISH, view, "contact-a");
      expect(assemble(DERVISH, view, "contact-a", "hang")).toEqual(hang);
      const capes = CAPE_STATES.map((state) => {
        const groups = assemble(DERVISH, view, "contact-a", state);
        expect(
          groups.filter((g) => g.id !== "cape"),
          `${state} ${view}`,
        ).toEqual(hang.filter((g) => g.id !== "cape"));
        return JSON.stringify(groups.find((g) => g.id === "cape"));
      });
      expect(new Set(capes).size, view).toBe(CAPE_STATES.length);
    }
  });

  it("is deterministic in every cape state", () => {
    for (const view of RIG_VIEWS) {
      for (const state of CAPE_STATES) {
        expect(assemble(DERVISH, view, "cast", state)).toEqual(
          assemble(DERVISH, view, "cast", state),
        );
      }
    }
  });
});

describe("the Dervish from behind (#5010)", () => {
  const { waistY, shoulderY } = DERVISH_MEASURE;
  const neckZ = DERVISH.attachments.find((a) => a.anchor === "neck")?.at.z ?? NaN;

  /** One shape of one component, assembled in a view and pose. */
  const drawn = (view: string, pose: string, component: string, id: string): Point[][] => {
    const group = assemble(DERVISH, view, pose).find((g) => g.id === component);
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
    for (const view of RIG_VIEWS) {
      const ids = assemble(DERVISH, view, "stand").map((g) => g.id);
      const heading = DERVISH.directions.find((d) => d.id === view)?.heading ?? 0;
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
    const front = DERVISH.components.find((c) => c.id === "cape")?.geometry;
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
