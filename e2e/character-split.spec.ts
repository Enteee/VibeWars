import { expect, test } from "@playwright/test";

/**
 * The character atlas bakes a figure's body and its cape as two layers
 * (#4918): laid together in the scene's order they draw the figure in one
 * piece, shading, outline and the parts over the cape included. Checked
 * on real pixels, at every baked heading.
 */

interface SplitResult {
  readonly bucket: number;
  readonly figure: number;
  readonly differing: number;
}

test("the body and cape layers laid together are the figure in one piece", async ({ page }) => {
  await page.goto("./?character-split");
  const results = await page.waitForFunction(
    () => Reflect.get(window, "__characterSplit") as readonly SplitResult[] | undefined,
  );
  const split = (await results.jsonValue()) ?? [];
  expect(split.length).toBeGreaterThan(0);
  for (const { bucket, figure, differing } of split) {
    expect.soft(figure, `bucket ${String(bucket)} draws a figure`).toBeGreaterThan(100);
    expect.soft(differing / figure, `bucket ${String(bucket)}`).toBeLessThanOrEqual(0.01);
  }
});
