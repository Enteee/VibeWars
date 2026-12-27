import { describe, expect, it } from "vitest";

import "../net/loaded-maps.test-support.js";

import { hideBodies, showBodies } from "./body-hooks.js";
import { SELF_ID, frontWorld, tutorialPlayerBuild } from "./tutorial-world.js";

describe("showBodies (#6080)", () => {
  const { simulation, arrival } = frontWorld(
    "bodies",
    "arena-canyon",
    4,
    tutorialPlayerBuild(),
    tutorialPlayerBuild(),
    [],
  );
  const shown = (): { dataset: DOMStringMap } => {
    const frame = { dataset: {} as DOMStringMap };
    showBodies(frame, simulation);
    return frame;
  };

  it("writes the tutor and the player at the front, each as x,y,layer", () => {
    const { dataset } = shown();
    expect(dataset.tutor).toMatch(/^-?\d+,-?\d+,-?\d+$/);
    expect(dataset.self).toBe(
      [Math.round(arrival.x), Math.round(arrival.y), simulation.get(SELF_ID)?.layer].join(","),
    );
  });

  it("drops a body that is gone, and both between two worlds", () => {
    const gone = shown();
    showBodies(gone, { get: () => undefined });
    expect(gone.dataset).toEqual({});
    const swapped = shown();
    hideBodies(swapped);
    expect(swapped.dataset).toEqual({});
  });
});
