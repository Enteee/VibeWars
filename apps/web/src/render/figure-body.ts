import type { Build, FigureBody, Height } from "@vibewars/game-protocol";

/**
 * A figure's height and build (#4176), as the body study
 * (`docs/art/figure-body-study.md`) settled them: height scales the
 * figure up, never its width; build widens the body and leans its upper
 * body forward along the heading.
 */

/** How much higher than average each height stacks its slices. */
export const HEIGHT_SCALE: Record<Height, number> = { short: 0.92, average: 1, tall: 1.08 };

/**
 * Each build's width factor per region, and its `lean`: how far forward,
 * in body radii, the shoulders stand. The average build is the figure
 * the outfits are drawn as, so a build leans by how much more than it.
 */
export const BUILD_SHAPES: Record<
  Build,
  {
    readonly shoulder: number;
    readonly chest: number;
    readonly waist: number;
    readonly limb: number;
    readonly lean: number;
  }
> = {
  lean: { shoulder: 0.84, chest: 0.8, waist: 0.76, limb: 0.82, lean: 0 },
  average: { shoulder: 1, chest: 1, waist: 1, limb: 1, lean: 0.04 },
  heavy: { shoulder: 1.24, chest: 1.22, waist: 1.24, limb: 1.2, lean: 0.12 },
};

/** The body a figure has when nobody picked one: a creature's, say. */
export const AVERAGE_BODY: FigureBody = { height: "average", build: "average" };
