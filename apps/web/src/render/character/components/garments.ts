/**
 * Garments more than one figure wears (#5050, #4922's component library):
 * the short worn cape the Warrior and the Ranger hang from their backs,
 * the belt round their waists, the long robe and wide sleeves of the
 * Dervish and the Monk (#5066), the Ranger's and the Necromancer's boot
 * (#5083), and how every figure's cape moves in the stacker's cape
 * states. Each takes the figure's measurements and its
 * material table, so a part is drawn in the wearer's own proportions and
 * registers its materials with the wearer.
 */
import { ringArc, ringPoint, type WorldPoint } from "../../camera.js";
import type { CapeState } from "../../sprite-stack.js";
import { ellipsePath, path, type PathCommand } from "../../vector/path.js";
import type { GeometryShape } from "../definition.js";
import { discPath, type ToneId } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import type { PoseTransform } from "../transform.js";
import type { Rig, RigViewId } from "./rig.js";
import {
  CLOSE,
  cloth,
  cuff,
  fold,
  join,
  nearAngle,
  onFront,
  ridge,
  sliver,
  type MaterialTable,
} from "./shapes.js";

/** How tall a worn cape's trim band is along its hem (#5121). */
const TRIM_BAND = 0.07;

/**
 * The guild emblem on a worn cape's back (#5121): how wide it is, of the
 * back's width where it starts, and how far under the shoulders that is.
 */
const EMBLEM_SPAN = 0.6;
const EMBLEM_DROP = 0.16;

/**
 * The shape on a cape's back the emblem is painted into (#5121), never
 * drawn itself: the bake finds it moved with the cape and lays the
 * emblem's square grid on it.
 */
export const EMBLEM_FIELD = "emblem-field";

/** The band of a hem ring at `z`, radius `r`, from `from` to `to` radians, `TRIM_BAND` up. */
function hemBand(z: number, r: number, from: number, to: number, sag = 0): PathCommand[] {
  const start = ringPoint(0, z, r, from);
  const turn = ringPoint(0, z + TRIM_BAND, r - 0.01, to);
  return join(
    path().move(start.x, start.y).done(),
    ringArc(0, z, r, from, to, sag, 2),
    path().line(turn.x, turn.y).done(),
    ringArc(0, z + TRIM_BAND, r - 0.01, to, from, sag, 2),
    CLOSE,
  );
}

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
 * little at the waist from behind, where its folds and lining show. Its cloth
 * is `tone`: a player's team colour, the Guild Lord's own red (#5192).
 */
export function wornCape(
  { shape }: MaterialTable,
  { shoulderY, waist, waistY, top, flare, hem }: CapeCut,
  back: boolean,
  tone: ToneId = "team",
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
  const shapes: GeometryShape[] = [shape("cloak", cloak, cloth(tone, 0.88), 0, "cylinder")];
  if (!back) {
    shapes.push(shape("cape-trim", hemBand(z, r, Math.PI, 0, sag), cloth("trim"), 2, "flat"));
  }
  if (back) {
    const emblem = EMBLEM_SPAN * 2 * Math.min(top, waist + 0.16);
    const emblemTop = shoulderY - EMBLEM_DROP;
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
      // Above the lining, which shows under the hem from behind.
      shape("cape-trim", hemBand(z + 0.08, r - 0.02, Math.PI, 0, sag), cloth("trim"), 2, "flat"),
      shape(
        EMBLEM_FIELD,
        path()
          .move(-emblem / 2, emblemTop)
          .line(emblem / 2, emblemTop)
          .line(emblem / 2, emblemTop - emblem)
          .line(-emblem / 2, emblemTop - emblem)
          .close()
          .done(),
        fold(0),
        3,
        "flat",
      ),
    );
  }
  return shapes;
}

/**
 * The side view's worn cape, facing screen right: hanging at the back,
 * only its near half's hem shows. `reach` is how far behind the axis its
 * hem swings out. Its cloth is `tone`, as `wornCape`'s.
 */
export function sideWornCape(
  { shape }: MaterialTable,
  shoulderY: number,
  reach: number,
  tone: ToneId = "team",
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
    shape("cloak", cloak, cloth(tone, 0.88), 0, "cylinder"),
    shape("cape-trim", hemBand(0.4, reach, Math.PI, capeBack), cloth("trim"), 2, "flat"),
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

/** A heavy boot under a leg on the axis `cx`, its heights in body radii (#5083). */
export interface BootCut {
  /** The top of the shaft, under the cuff. */
  readonly top: number;
  /** The shaft's radius. */
  readonly r: number;
  /** The turned cuff: its top and bottom, its rim just round the top. */
  readonly cuff: { readonly top: number; readonly bottom: number };
  readonly rim: { readonly top: number; readonly bottom: number; readonly alpha: number };
  /** The shade down the shaft's lit side, from `top` to `bottom`. */
  readonly shade: { readonly top: number; readonly bottom: number; readonly alpha: number };
  /** The toe's radius, towards the camera. */
  readonly toe: number;
}

/**
 * A leather boot with a turned cuff and its toe towards the camera, the
 * Ranger's and the Necromancer's (#5083). Its layers start at `layer`
 * and take five.
 */
export function boot(
  { shape }: MaterialTable,
  cx: number,
  { top, r, cuff: turn, rim, shade, toe }: BootCut,
  layer: number,
): GeometryShape[] {
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("boot", cuff(cx, top, 0.06, r), leather, layer, "cylinder"),
    shape("boot-cuff", cuff(cx, turn.top, turn.bottom, 0.16), leather, layer + 1, "cylinder"),
    shape(
      "boot-cuff-rim",
      cuff(cx, rim.top, rim.bottom, 0.162),
      ridge(rim.alpha),
      layer + 2,
      "flat",
    ),
    shape(
      "boot-shade",
      sliver(cx + 0.09, shade.top, cx + 0.08, shade.bottom, 0.04, 0.01),
      fold(shade.alpha),
      layer + 3,
      "flat",
    ),
    shape("toe", discPath(cx, 0.06, toe), leather, layer + 4, "dome"),
  ];
}

/**
 * A low soft shoe, near-black leather wrapped once at the instep in
 * `wrap`'s cloth, its rounded toe towards the camera, the Assassin's
 * and the Ritualist's (#5176). With `toggle`, a brass toggle at the
 * ankle. Its layers start at `layer` and take four.
 */
export function softShoe(
  { shape }: MaterialTable,
  cx: number,
  wrap: ToneId,
  layer: number,
  toggle: boolean,
): GeometryShape[] {
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("shoe", cuff(cx, 0.16, 0.0, 0.105), leather, layer, "cylinder"),
    shape("toe", discPath(cx, 0.02, 0.1), leather, layer + 1, "dome"),
    shape("shoe-wrap", cuff(cx, 0.12, 0.08, 0.108), cloth(wrap), layer + 2, "flat"),
    ...(toggle
      ? [
          shape(
            "toggle",
            ellipsePath(cx + 0.04, 0.15, 0.025, 0.02),
            { material: "metal", tone: "accent" },
            layer + 3,
            "dome",
          ),
        ]
      : []),
    shape(
      "shoe-shine",
      sliver(cx - 0.05, 0.06, cx - 0.02, -0.04, 0.02, 0),
      ridge(0.18),
      layer + 3,
      "flat",
    ),
  ];
}
/** A long robe's bell, from the waist to the hem, in body radii (#5066). */
export interface RobeCut {
  readonly waist: number;
  readonly waistY: number;
  /** The hem's half-width. */
  readonly hem: number;
  /** The height of the hem's ring: its side points, where the bell meets it. */
  readonly hemZ: number;
  /** How far each of the hem's four scallops hangs between its points. */
  readonly sag: number;
  /** The hem band's height above the hem. */
  readonly band: number;
}

/**
 * The bell from the waist to the hem: the hem is the near half of a ring
 * seen from above, lowest at the front, in four scallops; the top is the
 * waist's far half, hidden under the torso. The same in every view: the
 * camera does not turn with the figure.
 */
export function robeBell({ hem, hemZ, sag, waist, waistY }: RobeCut): PathCommand[] {
  return join(
    path()
      .move(-waist, waistY)
      .cubic(-waist - 0.08, 0.66, -hem, 0.38, -hem, hemZ)
      .done(),
    ringArc(0, hemZ, hem, Math.PI, 0, sag, 4),
    path()
      .cubic(hem, 0.38, waist + 0.08, 0.66, waist, waistY)
      .done(),
    ringArc(0, waistY, waist, 0, -Math.PI),
    CLOSE,
  );
}

/** The band above the hem: between the hem's ring and a raised copy. */
export function robeBand({ hem, hemZ, sag, band }: RobeCut): PathCommand[] {
  return join(
    path().move(-hem, hemZ).done(),
    ringArc(0, hemZ, hem, Math.PI, 0, sag, 4),
    path()
      .line(hem - 0.02, hemZ + band)
      .done(),
    ringArc(0, hemZ + band, hem - 0.02, 0, Math.PI, sag, 4),
    CLOSE,
  );
}

/** The lit contour: a thin crescent down the upper-left edge of the bell. */
export function robeRim({ hem, hemZ, waist, waistY }: RobeCut): PathCommand[] {
  return path()
    .move(-waist, waistY)
    .cubic(-waist - 0.08, 0.66, -hem, 0.38, -hem, hemZ)
    .cubic(-hem + 0.04, 0.38, -waist - 0.03, 0.68, -waist + 0.05, waistY)
    .close()
    .done();
}

/** A skirt split up the front to the hip, in body radii (#5088, #5156). */
export interface SplitCut {
  readonly waist: number;
  readonly waistY: number;
  /** The hem's half-width. */
  readonly hem: number;
  /** The height of the hem's line at its sides. */
  readonly hemZ: number;
  /** How far the outer corners hang below the hem's line, flaring. */
  readonly drop: number;
  /** Where the split closes, at the hip. */
  readonly splitZ: number;
  /** The split's half-width at the hem: how far the two panels stand open. */
  readonly open: number;
  /** The inner corners' half-width at the hem, just outside the split. */
  readonly inner: number;
  /** How far above the hem's line the hem's sides and inner corners sit. */
  readonly hemLift: number;
  /** How far above the hem's line the split's edges start. */
  readonly edgeLift: number;
}

/** The split skirt's radius at height `z`: a cone from the waist to the hem. */
export function splitRadius({ hem, hemZ, waist, waistY }: SplitCut, z: number): number {
  return hem + ((waist - hem) * (z - hemZ)) / (waistY - hemZ);
}

/**
 * The split skirt's outline: up the figure's right side, over the back
 * of the waist, down the left side, then the hem back across the front:
 * out to the left corner, in to the split, up it and down again, out to
 * the right corner. The same in every view: the revolve turns it.
 */
export function splitSkirt(cut: SplitCut): PathCommand[] {
  const { waist, waistY, hem, hemZ, drop, splitZ, open, inner, hemLift, edgeLift } = cut;
  const top = waistY - 0.02;
  const corner = hemZ - drop;
  // The split's two edges, each from the hem's inner point up to the hip.
  const edge = (side: number): { op: "line"; x: number; y: number }[] =>
    [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const x = side * (open - open * t);
      const z = hemZ + edgeLift + (splitZ - hemZ - edgeLift) * t;
      const at = onFront(x, z, splitRadius(cut, z));
      return { op: "line" as const, x: at.x, y: at.y };
    });
  const leftCorner = onFront(hem - 0.02, corner, hem);
  const leftInner = onFront(inner, hemZ + hemLift, hem);
  const rightInner = onFront(-inner, hemZ + hemLift, hem);
  const rightCorner = onFront(-hem + 0.02, corner, hem);
  return join(
    path().move(-waist, top).done(),
    ringArc(0, top, waist, Math.PI, Math.PI * 2),
    path()
      .line(hem, hemZ + hemLift)
      .line(leftCorner.x, leftCorner.y)
      .line(leftInner.x, leftInner.y)
      .done(),
    edge(1),
    edge(-1).reverse(),
    path()
      .line(rightInner.x, rightInner.y)
      .line(rightCorner.x, rightCorner.y)
      .line(-hem, hemZ + hemLift)
      .done(),
    CLOSE,
  );
}

/** A wide-sleeved arm hangs round its own axis, through the hand. */
const SLEEVE_AXIS = -0.72;
export const SLEEVE: Revolve = { axisX: SLEEVE_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a wide sleeve to the elbow, a bare
 * forearm, a leather bracer at the wrist, the hand. Authored for the
 * screen-left side; a mirroring transform gives the other. It turns
 * round `SLEEVE`.
 */
export function wideSleeveArm({ shape }: MaterialTable): GeometryShape[] {
  // The sleeve's open end is a ring round the arm, its near half dipping.
  const sleeve = join(
    path().move(-0.56, 1.66).cubic(-0.72, 1.6, -0.86, 1.42, -0.92, 1.24).done(),
    ringArc(-0.76, 1.24, 0.16, Math.PI, 0),
    path().cubic(-0.6, 1.4, -0.52, 1.56, -0.46, 1.64).done(),
    CLOSE,
  );
  const forearm = path()
    .move(-0.84, 1.26)
    .cubic(-0.82, 1.16, -0.8, 1.06, -0.78, 0.98)
    .line(-0.66, 0.98)
    .cubic(-0.66, 1.06, -0.66, 1.16, -0.68, 1.24)
    .close()
    .done();
  const bracer = cuff(-0.74, 1.12, 1.02, 0.1);
  return [
    shape("sleeve", sleeve, cloth("cloth"), 0, "cylinder"),
    shape("sleeve-fold", sliver(-0.62, 1.6, -0.84, 1.3, 0.05, -0.03), fold(0.22), 1, "flat"),
    shape("forearm", forearm, { material: "skin", tone: "skin" }, 2, "cylinder"),
    shape("bracer", bracer, { material: "leather", tone: "leather" }, 3, "cylinder"),
    shape("hand", discPath(-0.72, 0.92, 0.1), { material: "skin", tone: "skin" }, 4, "dome"),
  ];
}

/**
 * The lining inside a `wideSleeveArm`'s open end: the far half of its
 * ring, a touch darker, as a cape's back face. Appended to the arm, it
 * lies over the sleeve and under the forearm, which passes in front.
 */
export function sleeveLining({ shape }: MaterialTable): GeometryShape[] {
  const lining = join(
    path().move(-0.6, 1.24).done(),
    ringArc(-0.76, 1.24, 0.16, 0, -Math.PI),
    path().line(-0.88, 1.24).done(),
    ringArc(-0.76, 1.24, 0.12, -Math.PI, 0),
    CLOSE,
  );
  return [shape("sleeve-lining", lining, cloth("team", 0.88), 1, "flat")];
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
