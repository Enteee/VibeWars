/**
 * Garments more than one figure wears (#5050, #4922's component library):
 * the short worn cape the Warrior and the Ranger hang from their backs,
 * the belt round their waists, and how every figure's cape moves in the
 * stacker's cape states. Each takes the figure's measurements and its
 * material table, so a part is drawn in the wearer's own proportions and
 * registers its materials with the wearer.
 */
import { ringArc, type WorldPoint } from "../../camera.js";
import type { CapeState } from "../../sprite-stack.js";
import { path } from "../../vector/path.js";
import type { GeometryShape } from "../definition.js";
import { discPath } from "../geometry.js";
import type { PoseTransform } from "../transform.js";
import type { Rig, RigViewId } from "./rig.js";
import {
  CLOSE,
  cloth,
  fold,
  join,
  nearAngle,
  onFront,
  ridge,
  sliver,
  type MaterialTable,
} from "./shapes.js";

/** Where a worn cape hangs from and to, in body radii. */
export interface CapeCut {
  readonly shoulderY: number;
  readonly waist: number;
  readonly waistY: number;
  /** Half its width where it leaves the shoulders. */
  readonly top: number;
  /** How far its edges stand out from the axis on their way down, front view. */
  readonly flare: number;
  /** Its hem: radius, height and scallop. */
  readonly hem: { readonly r: number; readonly z: number; readonly sag: number };
}

/**
 * The short cape (#5035): behind the body in the front view, over it in
 * the rear. It hangs straight from the shoulders to its hem, narrowing a
 * little at the waist from behind, where its folds and lining show.
 */
export function wornCape(
  { shape }: MaterialTable,
  { shoulderY, waist, waistY, top, flare, hem }: CapeCut,
  back: boolean,
): GeometryShape[] {
  const { r, z, sag } = hem;
  const left = back
    ? path()
        .move(-top, shoulderY - 0.02)
        .cubic(-(flare - 0.02), 1.46, -(waist + 0.16), 1.2, -(waist + 0.16), waistY)
        .cubic(-(waist + 0.16), 0.84, -r + 0.02, 0.6, -r, z)
        .done()
    : path()
        .move(-top, shoulderY - 0.02)
        .cubic(-flare, 1.3, -flare, 0.8, -r, z)
        .done();
  const right = back
    ? path()
        .cubic(r - 0.02, 0.6, waist + 0.16, 0.84, waist + 0.16, waistY)
        .cubic(waist + 0.16, 1.2, flare - 0.02, 1.46, top, shoulderY - 0.02)
        .done()
    : path()
        .cubic(flare, 0.8, flare, 1.3, top, shoulderY - 0.02)
        .done();
  const cloak = join(
    left,
    ringArc(0, z, r, Math.PI, 0, sag, 2),
    right,
    path()
      .cubic(0.3, shoulderY + 0.1, -0.3, shoulderY + 0.1, -top, shoulderY - 0.02)
      .done(),
    CLOSE,
  );
  const shapes: GeometryShape[] = [shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder")];
  if (back) {
    const hemAt = (x: number): number => onFront(x, z + 0.06, r).y;
    shapes.push(
      shape(
        "cape-fold-l",
        sliver(-0.3, shoulderY - 0.1, -0.42, hemAt(-0.42), 0.08, -0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-fold-r",
        sliver(0.26, shoulderY - 0.1, 0.38, hemAt(0.38), 0.08, 0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-ridge",
        sliver(-0.06, shoulderY - 0.14, 0, hemAt(0), 0.08, -0.02),
        ridge(0.14),
        1,
        "flat",
      ),
      shape(
        "cape-lining",
        join(
          path().move(-r, z).done(),
          ringArc(0, z, r, Math.PI, 0, sag, 2),
          path()
            .line(r - 0.02, z + 0.08)
            .done(),
          ringArc(0, z + 0.08, r - 0.02, 0, Math.PI, sag, 2),
          CLOSE,
        ),
        cloth("cloth"),
        2,
        "flat",
      ),
    );
  }
  return shapes;
}

/**
 * The side view's worn cape, facing screen right: hanging at the back,
 * only its near half's hem shows. `reach` is how far behind the axis its
 * hem swings out.
 */
export function sideWornCape(
  { shape }: MaterialTable,
  shoulderY: number,
  reach: number,
): GeometryShape[] {
  const k = reach / 0.84;
  const capeBack = nearAngle(-0.36 * k, reach);
  const cloak = join(
    path()
      .move(-0.3, shoulderY + 0.04)
      .cubic(-0.58 * k, 1.5, -0.8 * k, 1.0, -reach, 0.4)
      .done(),
    ringArc(0, 0.4, reach, Math.PI, capeBack),
    path()
      .cubic(-0.3 * k, 0.76, -0.2, 1.2, -0.1, shoulderY - 0.1)
      .done(),
    CLOSE,
  );
  return [
    shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder"),
    shape(
      "cape-fold",
      sliver(-0.3, shoulderY - 0.1, -0.64 * k, 0.5, 0.08, -0.04),
      fold(0.22),
      1,
      "flat",
    ),
  ];
}

/** A leather belt round a waist of radius `waist` at `waistY`, a gold buckle at the front. */
export function belt({ shape }: MaterialTable, waist: number, waistY: number): GeometryShape[] {
  const band = join(
    path()
      .move(-waist - 0.03, waistY + 0.07)
      .done(),
    ringArc(0, waistY + 0.07, waist + 0.03, Math.PI, 0),
    path()
      .line(waist + 0.02, waistY - 0.07)
      .done(),
    ringArc(0, waistY - 0.07, waist + 0.02, 0, Math.PI),
    CLOSE,
  );
  const buckle = onFront(0, waistY, waist + 0.04);
  return [
    shape("band", band, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape(
      "buckle",
      discPath(buckle.x, buckle.y, 0.07),
      { material: "gold", tone: "accent" },
      1,
      "dome",
    ),
  ];
}

/** Where a cape's hem moves to in each of the stacker's cape states (#4312), in the body's frame. */
const CAPE_SWAYS: Readonly<Record<CapeState, WorldPoint>> = {
  hang: { x: 0, y: 0, z: 0 },
  lift: { x: 0, y: -0.2, z: 0.1 },
  trail: { x: 0, y: -0.4, z: 0.2 },
  "swing-left": { x: 0.3, y: -0.2, z: 0.1 },
  "swing-right": { x: -0.3, y: -0.2, z: 0.1 },
};

/** The furthest a cape state swings the hem across the body. */
export const CAPE_SWAY_REACH = Math.max(...Object.values(CAPE_SWAYS).map((s) => Math.abs(s.x)));

/** Where a cape's hem hangs on screen, near enough in every view. */
const CAPE_HEM_Y = 0.35;

/** The cape states (#4312) as transforms of the component `cape`, over the pose. */
export function capeStates(
  rig: Pick<Rig, "perView" | "hemMoved">,
): Readonly<Record<CapeState, Readonly<Record<string, PoseTransform>>>> {
  const swung = (state: CapeState): Readonly<Record<string, PoseTransform>> => ({
    cape: rig.perView((view: RigViewId) => rig.hemMoved(view, CAPE_SWAYS[state], CAPE_HEM_Y)),
  });
  return {
    hang: swung("hang"),
    lift: swung("lift"),
    trail: swung("trail"),
    "swing-left": swung("swing-left"),
    "swing-right": swung("swing-right"),
  };
}
