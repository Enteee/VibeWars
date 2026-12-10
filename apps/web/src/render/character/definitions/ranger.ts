/**
 * The Ranger as authored vector geometry (#5050, tracker #4922, epic
 * #4910): the third profession drawn by the new pipeline in a match,
 * after the Dervish (#4919) and the Warrior (#5035), every part a
 * designed outline over a material fill the renderer lights from the
 * upper left.
 *
 * Shape language (docs/art/character-2/poc/design.md): tall, slim,
 * hooded, something on the back. A woodsman, not a soldier: a soft
 * hood over a short mantle in the team's colour, a fitted jerkin with a
 * short skirt over close trousers and tall boots, a belt with pouches,
 * long leather bracers, and a quiver across the back whose arrows break
 * the outline over the right shoulder. Narrower at the shoulders than
 * the Warrior's block, straighter than the Dervish's bell. Leather and
 * cloth, no plate. The signature loadout bakes in: a recurve bow
 * upright in the left hand, the string hand free; the attack pair is a
 * draw and a loose, not a swing. No cape of its own; a worn cape hangs
 * from its back under the quiver.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913):
 * components on the body's anchors, each authored as the camera sees it
 * at the drawn headings at rest, and poses that move anchors and
 * transform components. The rig that poses it is the Dervish's,
 * `../components/rig.ts`.
 */
import { project, ringArc, type WorldPoint } from "../../camera.js";
import type { CapeState } from "../../sprite-stack.js";
import {
  ellipsePath,
  path,
  translatePath,
  type PathCommand,
  type Point,
} from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import {
  across,
  rig,
  RIG_POSES,
  RIG_VIEWS,
  rigHeading,
  type JointMotion,
  type RigPoseId,
  type RigViewId,
  type Swing,
} from "../components/rig.js";
import {
  CLOSE,
  cloth,
  cuff,
  flat,
  fold,
  join,
  materialTable,
  moved,
  nearAngle,
  onFront,
  rear,
  ridge,
  sliver,
} from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPoseDefinition,
  type GeometryShape,
} from "../definition.js";
import { type ToneId, discPath } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import type { PoseTransform, Transform } from "../transform.js";

/**
 * The Ranger's own colours. `cloth` is the legacy Ranger's olive
 * (`profession-outfits.ts`), the hood and trousers; `accent` is a leaf
 * green for the skirt's hem and the arrows' fletching, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side.
 */
export const RANGER_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#4f5a44",
  lining: "#262a22",
  accent: "#6a9a48",
  skin: "#b89a84",
  steel: "#c4ccd6",
  wood: "#6b4a2a",
  leather: "#4a3626",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const RANGER_MEASURE = {
  waist: 0.36,
  waistY: 1.0,
  /** The jerkin's half-width at the shoulders: a lean V, narrower than the Warrior's 0.74. */
  shoulder: 0.5,
  shoulderY: 1.7,
  /** The mantle's reach from the axis: the widest the body gets, well inside the Warrior's 0.92 and the Dervish's 0.86. */
  mantle: 0.6,
  /** The jerkin's skirt: short, so the legs show under it. */
  hem: 0.44,
  hemY: 0.74,
  /** Each foot's distance from the axis: the feet stand close. */
  stance: 0.24,
  /** Top of the hood. */
  topY: 2.42,
  /** The bow's upper tip and lower tip, stand pose. */
  bowTop: 1.9,
  bowBottom: 0.32,
} as const;

// ------------------------------------------------------------------ helpers

const { material, shape, materials } = materialTable();

/** The jerkin's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = RANGER_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** The skirt's radius at height `z`: a short cone from the waist to the hem. */
function skirtRadius(z: number): number {
  const { hem, hemY, waist, waistY } = RANGER_MEASURE;
  return hem + ((waist - hem) * (z - hemY)) / (waistY - hemY);
}

/** A fold or ridge on the jerkin, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function chestSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, chestRadius(z0));
  const b = onFront(x1, z1, chestRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/**
 * A rectangle lying on the front of a round body of radius `r`, `x0`..`x1`
 * across, `z0`..`z1` up: its top and bottom edges bend with the surface.
 */
function onBody(x0: number, x1: number, z0: number, z1: number, r: number): PathCommand[] {
  const steps = 6;
  const p = path();
  for (let i = 0; i <= steps; i += 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z1, r);
    if (i === 0) p.move(at.x, at.y);
    else p.line(at.x, at.y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z0, r);
    p.line(at.x, at.y);
  }
  return p.close().done();
}

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -RANGER_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: a close trouser leg from the hip to below the knee, a soft tall
 * boot with a turned cuff and its toe towards the camera. Authored for
 * the figure's right leg, screen left; a mirroring transform gives the
 * left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  const trouser = join(
    path()
      .move(cx - 0.18, 0.98)
      .done(),
    ringArc(cx, 0.98, 0.18, Math.PI, Math.PI * 2),
    path()
      .cubic(cx + 0.17, 0.8, cx + 0.14, 0.66, cx + 0.13, 0.56)
      .done(),
    ringArc(cx, 0.56, 0.13, 0, Math.PI),
    path()
      .cubic(cx - 0.14, 0.66, cx - 0.17, 0.8, cx - 0.18, 0.98)
      .done(),
    CLOSE,
  );
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("trouser", trouser, cloth("cloth"), 0, "cylinder"),
    shape(
      "trouser-fold",
      sliver(cx + 0.1, 0.92, cx + 0.07, 0.66, 0.05, 0.02),
      fold(0.2),
      1,
      "flat",
    ),
    shape("boot", cuff(cx, 0.6, 0.06, 0.15), leather, 2, "cylinder"),
    shape("boot-cuff", cuff(cx, 0.66, 0.56, 0.16), leather, 3, "cylinder"),
    shape("boot-cuff-rim", cuff(cx, 0.67, 0.65, 0.162), ridge(0.2), 4, "flat"),
    shape("boot-shade", sliver(cx + 0.09, 0.5, cx + 0.08, 0.14, 0.04, 0.01), fold(0.2), 5, "flat"),
    shape("toe", discPath(cx, 0.06, 0.17), leather, 6, "dome"),
  ];
}

// -------------------------------------------------------------------- skirt

/**
 * The jerkin's skirt: a short flare of leather-backed cloth from the belt
 * to above the knee, the team's colour, split at the front, with an
 * accent hem band. The same in every view, turned by the revolve.
 */
function skirt(): GeometryShape[] {
  const { hem, hemY, waist, waistY } = RANGER_MEASURE;
  const flare = join(
    path().move(-waist, waistY).done(),
    ringArc(0, waistY, waist, Math.PI, Math.PI * 2),
    path().line(hem, hemY).done(),
    ringArc(0, hemY, hem, 0, Math.PI),
    CLOSE,
  );
  const split = (z: number): { readonly x: number; readonly y: number } =>
    onFront(0, z, skirtRadius(z));
  return [
    shape("flare", flare, cloth("team"), 0, "cylinder"),
    shape(
      "hem-band",
      cuff(0, hemY + 0.05, hemY - 0.01, hem - 0.004),
      cloth("accent"),
      1,
      "cylinder",
    ),
    shape(
      "split",
      sliver(split(0.97).x, split(0.97).y, split(0.76).x, split(0.76).y, 0.05, 0),
      fold(0.3),
      2,
      "flat",
    ),
    shape("skirt-fold", sliver(0.26, 0.96, 0.32, 0.78, 0.05, 0.02), fold(0.2), 2, "flat"),
  ];
}

// ------------------------------------------------------------------- jerkin

/**
 * The jerkin: a fitted leather-backed cloth bodice from the belt to the
 * shoulders, flaring gently to a lean V, laced down the front. Its
 * shoulders are under the mantle, which the hood draws.
 */
function jerkin(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = RANGER_MEASURE;
  const top = shoulderY - 0.04;
  const bodice = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.4, 1.2, -shoulder, 1.44, -shoulder, top)
      .done(),
    ringArc(0, top, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder, 1.44, 0.4, 1.2, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const lace = (z: number, dx: number): PathCommand[] =>
    chestSliver(-dx, z + 0.02, dx, z - 0.02, 0.025, 0);
  return [
    shape("bodice", bodice, cloth("team"), 0, "cylinder"),
    shape("lacing", chestSliver(0, 1.58, 0, 1.1, 0.06, 0), fold(0.32), 1, "flat"),
    shape("lace-a", lace(1.5, 0.08), ridge(0.18), 2, "flat"),
    shape("lace-b", lace(1.36, 0.08), ridge(0.18), 2, "flat"),
    shape("lace-c", lace(1.22, 0.08), ridge(0.18), 2, "flat"),
    shape("side-shade", chestSliver(0.36, 1.56, 0.28, 1.1, 0.07, 0.03), fold(0.2), 1, "flat"),
    shape(
      "collar",
      cuff(0, shoulderY + 0.06, shoulderY - 0.04, 0.22),
      cloth("cloth"),
      3,
      "cylinder",
    ),
  ];
}

/** The belt: a leather band round the waist with a small steel buckle and a pouch on each hip. */
function belt(): GeometryShape[] {
  const { waist, waistY } = RANGER_MEASURE;
  const band = join(
    path()
      .move(-waist - 0.03, waistY + 0.06)
      .done(),
    ringArc(0, waistY + 0.06, waist + 0.03, Math.PI, 0),
    path()
      .line(waist + 0.02, waistY - 0.06)
      .done(),
    ringArc(0, waistY - 0.06, waist + 0.02, 0, Math.PI),
    CLOSE,
  );
  const buckle = onFront(0, waistY, waist + 0.04);
  const leather = { material: "leather", tone: "leather" } as const;
  const pouchR = skirtRadius(0.88) + 0.03;
  const pouch = (x0: number, x1: number): GeometryShape[] => {
    const id = x0 < 0 ? "r" : "l";
    const flapZ = 0.93;
    return [
      shape(`pouch-${id}`, onBody(x0, x1, 0.8, 0.95, pouchR), leather, 1, "dome"),
      shape(
        `pouch-${id}-flap`,
        onBody(x0, x1, flapZ - 0.012, flapZ + 0.012, pouchR + 0.004),
        fold(0.3),
        2,
        "flat",
      ),
    ];
  };
  return [
    shape("band", band, leather, 0, "cylinder"),
    shape(
      "buckle",
      discPath(buckle.x, buckle.y, 0.045),
      { material: "metal", tone: "steel" },
      1,
      "dome",
    ),
    ...pouch(-0.3, -0.14),
    ...pouch(0.14, 0.3),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand. */
const ARM_AXIS = -0.64;
/** The hands' height at rest: the bow's grip. */
const HAND_Z = 1.02;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a sleeve in the team's colour to below
 * the elbow, a long leather bracer over the forearm, a bare hand.
 * Authored for the figure's right arm, screen left; a mirroring
 * transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("sleeve", cuff(cx, 1.68, 1.3, 0.13), cloth("team"), 0, "cylinder"),
    shape(
      "sleeve-fold",
      sliver(cx + 0.06, 1.62, cx + 0.07, 1.36, 0.04, 0.01),
      fold(0.2),
      1,
      "flat",
    ),
    shape("bracer", cuff(cx, 1.31, 1.0, 0.115), leather, 2, "cylinder"),
    shape("bracer-strap-a", cuff(cx, 1.25, 1.22, 0.118), fold(0.3), 3, "flat"),
    shape("bracer-strap-b", cuff(cx, 1.1, 1.07, 0.118), fold(0.3), 3, "flat"),
    shape("hand", discPath(cx, 0.94, 0.1), { material: "skin", tone: "skin" }, 4, "dome"),
  ];
}

// --------------------------------------------------------------------- hood

/** The hood turns about the head: a little deeper than it is wide. */
const HOOD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.88 };
/** The hood's base, where it sits in the mantle. */
const HOOD_BASE = { z: 1.74, r: 0.44 } as const;
/** The mantle round the shoulders, over the jerkin's top and the arms. */
const MANTLE = { r: RANGER_MEASURE.mantle, top: 0.02, edge: -0.05, point: 0.08 } as const;
/**
 * How far the face drops below where an eye-level view drew it: it is
 * at the front of the hood, `0.3` towards the camera.
 */
const FACE_DROP = -project({ x: 0, y: 0.3, z: 0 }).y;

/**
 * The mantle: its top is the shoulders' far half, lit, seen from above;
 * its edge is the near half, drawn to a point at the front by two
 * scallops that rise instead of hang.
 */
function mantlePath(): PathCommand[] {
  const { shoulderY } = RANGER_MEASURE;
  const { r, top, edge, point } = MANTLE;
  return join(
    path()
      .move(-r, shoulderY + edge)
      .line(-r, shoulderY + top)
      .done(),
    ringArc(0, shoulderY + top, r, Math.PI, Math.PI * 2),
    path()
      .line(r, shoulderY + edge)
      .done(),
    ringArc(0, shoulderY + edge, r, 0, Math.PI, -point, 2),
    CLOSE,
  );
}

/** The mantle's near edge, at screen `x`. */
function mantleEdge(x: number): number {
  const { shoulderY } = RANGER_MEASURE;
  return onFront(x, shoulderY + MANTLE.edge, MANTLE.r).y;
}

/**
 * The hood: a soft cloth cowl, rounded, a little pointed behind, down
 * over the cheeks; a shadowed opening with the face low in it; the
 * mantle of the same cloth draping to the shoulders below it. Front
 * only: the revolve turns it.
 */
function hood(): GeometryShape[] {
  const { shoulderY, topY } = RANGER_MEASURE;
  const { z, r } = HOOD_BASE;
  const dome = join(
    path().move(-r, z).done(),
    ringArc(0, z, r, Math.PI, 0),
    path()
      .cubic(r + 0.02, 2.02, 0.4, topY - 0.04, 0.12, topY)
      .cubic(-0.22, topY + 0.02, -r - 0.02, 2.18, -r, z)
      .done(),
    CLOSE,
  );
  const crown = path()
    .move(-0.44, 2.1)
    .cubic(-0.32, 2.36, -0.06, topY, 0.12, topY)
    .cubic(-0.06, topY - 0.08, -0.28, 2.24, -0.38, 2.04)
    .close()
    .done();
  const opening = path()
    .move(-0.26, 1.8)
    .cubic(-0.3, 2.02, -0.18, 2.2, 0.0, 2.21)
    .cubic(0.18, 2.2, 0.3, 2.02, 0.26, 1.8)
    .cubic(0.1, 1.74, -0.1, 1.74, -0.26, 1.8)
    .close()
    .done();
  const front = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, -FACE_DROP);
  return [
    shape("mantle", mantlePath(), cloth("cloth"), 0, "cylinder"),
    shape(
      "mantle-fold-r",
      sliver(-0.3, shoulderY + 0.08, -0.12, mantleEdge(-0.12) + 0.05, 0.05, -0.02),
      fold(0.22),
      1,
      "flat",
    ),
    shape(
      "mantle-fold-l",
      sliver(0.28, shoulderY + 0.06, 0.14, mantleEdge(0.14) + 0.05, 0.04, 0.02),
      fold(0.18),
      1,
      "flat",
    ),
    shape("dome", dome, cloth("cloth"), 2, "dome"),
    shape("crown", crown, ridge(0.2), 3, "flat"),
    shape("hood-fold", sliver(0.32, 2.2, 0.46, 1.88, 0.05, 0.03), fold(0.22), 3, "flat"),
    shape("opening", front(opening), flat("lining"), 4, "flat"),
    shape(
      "face",
      front(ellipsePath(0, 1.94, 0.17, 0.15)),
      { material: "skin", tone: "skin" },
      5,
      "dome",
    ),
    shape(
      "brow",
      front(
        path()
          .move(-0.23, 1.98)
          .cubic(-0.18, 2.16, 0.18, 2.16, 0.23, 1.98)
          .cubic(0.1, 2.02, -0.1, 2.02, -0.23, 1.98)
          .close()
          .done(),
      ),
      fold(0.5),
      6,
      "flat",
    ),
    shape(
      "opening-rim",
      front(
        path()
          .move(-0.26, 1.8)
          .cubic(-0.3, 2.02, -0.18, 2.2, 0.0, 2.21)
          .cubic(-0.12, 2.16, -0.22, 2.02, -0.2, 1.82)
          .close()
          .done(),
      ),
      ridge(0.35),
      7,
      "flat",
    ),
  ];
}

// ------------------------------------------------------------------- quiver

/**
 * The body's anchors, `x` towards the figure's left. The bow hand is
 * its left, screen right when it faces the camera; the string hand is
 * its right. The hands sit 0.16 forward, as the Dervish's.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: RANGER_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: RANGER_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "hip-r", at: { x: -RANGER_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "foot-l", at: { x: RANGER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -RANGER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.76 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: 2.0 }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.3, z: 1.6 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.5, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.5, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: -ARM_AXIS, y: 0, z: 1.26 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: ARM_AXIS, y: 0, z: 1.26 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: -ARM_AXIS, y: 0.16, z: HAND_Z }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: ARM_AXIS, y: 0.16, z: HAND_Z }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -ARM_AXIS, y: 0.16, z: HAND_Z }, parent: "hand-l" },
  { anchor: "offhand-grip", at: { x: ARM_AXIS, y: 0.16, z: HAND_Z }, parent: "hand-r" },
];

const LYING_LIFT = 0.35;

const {
  rest,
  nearest,
  turning,
  onScreen,
  follow,
  perView,
  lyingBody,
  offsets,
  hemMoved,
  posedBody,
} = rig("Ranger", ATTACHMENTS, LYING_LIFT);

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly RigViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/** The arrows' fletching and their shafts, a bundle standing out of the quiver's mouth. */
function arrows(x: number, z: number, lean: number, height: number): GeometryShape[] {
  const top = z + height;
  const tx = x + lean;
  const shafts = path()
    .move(x - 0.09, z)
    .line(x + 0.09, z)
    .line(tx + 0.06, top - 0.14)
    .line(tx - 0.06, top - 0.14)
    .close()
    .done();
  const fletching = path()
    .move(tx - 0.11, top - 0.18)
    .line(tx + 0.11, top - 0.18)
    .line(tx + 0.06, top)
    .line(tx - 0.06, top)
    .close()
    .done();
  return [
    shape("shafts", shafts, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape("fletching", fletching, cloth("accent"), 1, "cylinder"),
    shape("fletching-split", sliver(tx, top - 0.02, tx, top - 0.17, 0.02, 0), fold(0.3), 2, "flat"),
  ];
}

/** The quiver's leather tube from (`x0`, `z0`) at its foot to (`x1`, `z1`) at its mouth, `w` wide. */
function tube(x0: number, z0: number, x1: number, z1: number, w: number): GeometryShape[] {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const nx = (-dz / len) * (w / 2);
  const nz = (dx / len) * (w / 2);
  const body = path()
    .move(x0 + nx, z0 + nz)
    .line(x1 + nx, z1 + nz)
    .cubic(
      x1 + nx * 0.6,
      z1 + nz * 0.6 + 0.04,
      x1 - nx * 0.6,
      z1 - nz * 0.6 + 0.04,
      x1 - nx,
      z1 - nz,
    )
    .line(x0 - nx, z0 - nz)
    .cubic(
      x0 - nx * 0.6,
      z0 - nz * 0.6 - 0.03,
      x0 + nx * 0.6,
      z0 + nz * 0.6 - 0.03,
      x0 + nx,
      z0 + nz,
    )
    .close()
    .done();
  const leather = { material: "leather", tone: "leather" } as const;
  const mouthX = x1 - dx * 0.08;
  const mouthZ = z1 - dz * 0.08;
  return [
    shape("tube", body, leather, 0, "cylinder"),
    shape(
      "tube-shade",
      sliver(x0 + nx * 0.5, z0 + nz * 0.5 + 0.06, x1 + nx * 0.5, z1 + nz * 0.5 - 0.06, 0.04, 0),
      fold(0.22),
      1,
      "flat",
    ),
    shape(
      "mouth-band",
      sliver(mouthX - nx, mouthZ - nz, mouthX + nx, mouthZ + nz, 0.035, 0),
      ridge(0.22),
      2,
      "flat",
    ),
  ];
}

/**
 * The quiver seen from the front: only the arrows show, standing out of
 * the mouth over the right shoulder (screen left), the mouth's rim just
 * over the mantle. The tube is behind the body.
 */
function quiverFront(): GeometryShape[] {
  return [
    ...arrows(-0.54, 1.74, -0.1, 0.62),
    shape(
      "mouth",
      ellipsePath(-0.54, 1.78, 0.11, 0.05),
      { material: "leather", tone: "leather" },
      3,
      "dome",
    ),
  ];
}

/**
 * The quiver from the side, the figure facing screen right: the tube
 * slants down the back, half behind the body, its arrows rising behind
 * the hood.
 */
function quiverSide(): GeometryShape[] {
  return [...tube(-0.2, 0.98, -0.4, 1.82, 0.18), ...arrows(-0.4, 1.78, -0.08, 0.6)];
}

/**
 * The quiver from behind: the tube across the back from the right
 * shoulder (screen right, seen from behind) to the left hip, over the
 * mantle and a worn cape, its arrows over the right shoulder.
 */
function quiverBack(): GeometryShape[] {
  return [
    ...tube(-0.18, 0.96, 0.46, 1.8, 0.2),
    ...arrows(0.46, 1.76, 0.1, 0.62).map((s) => ({ ...s, depth: s.depth + 3 })),
  ];
}

// ---------------------------------------------------------------------- bow

/** The bow's grip: how far its tips and belly lie from the hand, and the belly's height. */
const BOW = { tip: -0.12, belly: 0.05, bellyZ: 1.06 } as const;

/**
 * The recurve bow, upright in the left hand (screen right in the front
 * view): a slim stave bowed out past the hand, its tips curling back to
 * the string on the body's side, a leather wrap at the grip. Authored
 * about the hand at (`cx`, `HAND_Z`), the weapon grip.
 */
function bow(cx: number): GeometryShape[] {
  const { bowTop: top, bowBottom: bottom } = RANGER_MEASURE;
  const tipX = cx + BOW.tip;
  const bellyX = cx + BOW.belly;
  const { bellyZ } = BOW;
  const wTip = 0.02;
  const wBelly = 0.04;
  const stave = path()
    .move(tipX + wTip, bottom)
    .cubic(bellyX + 0.12, bottom + 0.1, bellyX + wBelly, 0.8, bellyX + wBelly, bellyZ)
    .cubic(bellyX + wBelly, 1.34, bellyX + 0.12, top - 0.1, tipX + wTip, top)
    .line(tipX - wTip, top)
    .cubic(bellyX + 0.04, top - 0.1, bellyX - wBelly, 1.34, bellyX - wBelly, bellyZ)
    .cubic(bellyX - wBelly, 0.8, bellyX + 0.04, bottom + 0.1, tipX - wTip, bottom)
    .close()
    .done();
  const string = path()
    .move(tipX - 0.01, bottom + 0.02)
    .line(tipX + 0.01, bottom + 0.02)
    .line(tipX + 0.01, top - 0.02)
    .line(tipX - 0.01, top - 0.02)
    .close()
    .done();
  return [
    shape("string", string, flat("ink", 0.55), 0, "flat"),
    shape("stave", stave, { material: "wood", tone: "wood" }, 1, "cylinder"),
    shape(
      "stave-light",
      sliver(bellyX - 0.01, bellyZ + 0.5, bellyX - 0.01, bellyZ - 0.44, 0.02, 0),
      ridge(0.25),
      2,
      "flat",
    ),
    shape(
      "wrap",
      cuff(bellyX, HAND_Z + 0.12, HAND_Z - 0.12, 0.05),
      { material: "leather", tone: "leather" },
      3,
      "cylinder",
    ),
    shape(
      "nock-top",
      discPath(tipX, top - 0.01, 0.025),
      { material: "bone", tone: "bone" },
      4,
      "dome",
    ),
    shape(
      "nock-bottom",
      discPath(tipX, bottom + 0.01, 0.025),
      { material: "bone", tone: "bone" },
      4,
      "dome",
    ),
  ];
}

/**
 * The bow in the far hand of the side view, the figure facing screen
 * right: held a little ahead of the body, its belly forward, so the
 * stave clears the chest and the string hangs along it.
 */
function sideBow(): GeometryShape[] {
  const hand = onScreen(rest("hand-l"), "h090");
  return moved(bow(hand.x + 0.2), 0, hand.y - HAND_Z);
}

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the bow with it. */
interface Motion extends JointMotion {
  /**
   * The bow's tilt on the hand, degrees: positive leans the upper tip
   * across the body in the front and rear views and forward in the
   * side's, negative out and back.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
}

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = { bob: 0, breath: 0, lean: 0, armR: HANG, armL: HANG, step: 0, tilt: 0 };

/**
 * The standing poses. A contact reaches: the free string arm swings
 * against the leading foot, the bow arm less, carrying the bow. A pass
 * stands nearly upright, the waist risen. A cast raises the bow arm
 * ahead and the free hand up and open. The attack pair (#4920) is a
 * draw and a loose: `attack-a` brings the bow arm straight out ahead
 * and the string hand back to the cheek, the body set back a little;
 * `attack-b` keeps the bow out and flings the string hand forward and
 * open, the body following the shot.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.017 },
  "breath-b": { ...STILL, breath: 0.035 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 16, out: 0 },
    armL: { forward: -8, out: 0 },
    step: 0.26,
    tilt: 3,
  },
  "pass-a": {
    ...STILL,
    bob: 0.05,
    armR: { forward: 4, out: 0 },
    armL: { forward: -2, out: 0 },
    step: 0.06,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -16, out: 0 },
    armL: { forward: 8, out: 0 },
    step: -0.26,
    tilt: -3,
  },
  "pass-b": {
    ...STILL,
    bob: 0.05,
    armR: { forward: -4, out: 0 },
    armL: { forward: 2, out: 0 },
    step: -0.06,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: -4,
    armR: { forward: -8, out: 30, bend: 80 },
    armL: { forward: 46, out: 8 },
    tilt: -10,
    sideTilt: -6,
  },
  "attack-a": {
    ...STILL,
    bob: 0.01,
    lean: -3,
    armR: { forward: 62, out: 10, bend: 112 },
    armL: { forward: 68, out: 4 },
    step: 0.14,
    tilt: 0,
    sideTilt: 16,
  },
  "attack-b": {
    ...STILL,
    bob: -0.02,
    lean: 6,
    armR: { forward: 26, out: 26, bend: 16 },
    armL: { forward: 66, out: 4 },
    step: -0.1,
    tilt: 6,
    sideTilt: 16,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * The arrow nocked in the draw: in the string hand, pointing at the
 * bow hand, in each view as the posed hands lie on screen. Authored
 * about the string hand at rest; the pose carries it to the cheek.
 * Where the shot points nearly at the camera, only the fletching shows.
 */
function nockedArrow(view: RigViewId): GeometryShape[] {
  const posed = posedBody(MOTIONS["attack-a"]);
  const tail = onScreen(rest("hand-r"), view);
  const from = onScreen(posed.get("hand-r") ?? rest("hand-r"), view);
  const to = onScreen(posed.get("hand-l") ?? rest("hand-l"), view);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const span = Math.hypot(dx, dy);
  const accent = cloth("accent");
  if (span < 0.3) {
    return [shape("fletching", discPath(tail.x, tail.y, 0.05), accent, 0, "dome")];
  }
  const ux = dx / span;
  const uy = dy / span;
  const len = span + 0.22;
  const w = 0.035;
  const quad = (a: number, b: number, width: number): PathCommand[] =>
    path()
      .move(tail.x + ux * a - uy * width, tail.y + uy * a + ux * width)
      .line(tail.x + ux * b - uy * width, tail.y + uy * b + ux * width)
      .line(tail.x + ux * b + uy * width, tail.y + uy * b - ux * width)
      .line(tail.x + ux * a + uy * width, tail.y + uy * a - ux * width)
      .close()
      .done();
  const headAt = (d: number, side: number): Point => ({
    x: tail.x + ux * d - uy * side,
    y: tail.y + uy * d + ux * side,
  });
  const head = path()
    .move(headAt(len, 0).x, headAt(len, 0).y)
    .line(headAt(len - 0.12, 0.045).x, headAt(len - 0.12, 0.045).y)
    .line(headAt(len - 0.12, -0.045).x, headAt(len - 0.12, -0.045).y)
    .close()
    .done();
  return [
    shape("shaft", quad(0, len - 0.1, w / 2), { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape("fletching", quad(0.02, 0.16, 0.05), accent, 1, "cylinder"),
    shape("head", head, { material: "metal", tone: "steel" }, 2, "cylinder"),
  ];
}

/**
 * The bow, in the near views of the side, is in the far hand: it hangs
 * behind the body there, the arm over it.
 */
const BOW_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(SIDE_VIEWS.map((view) => [view, { layer: "rear-equipment" as const }]));

/** Where the cape's hem moves to in each of the stacker's cape states (#4312), in the body's frame. */
const CAPE_SWAYS: Readonly<Record<CapeState, WorldPoint>> = {
  hang: { x: 0, y: 0, z: 0 },
  lift: { x: 0, y: -0.2, z: 0.1 },
  trail: { x: 0, y: -0.4, z: 0.2 },
  "swing-left": { x: 0.3, y: -0.2, z: 0.1 },
  "swing-right": { x: -0.3, y: -0.2, z: 0.1 },
};

/** Where the cape's hem hangs on screen, near enough in every view. */
const CAPE_HEM_Y = 0.35;

// --------------------------------------------------------------------- cape

/** The worn cape's hem: just outside the skirt's hem, above the knees. */
const CAPE_HEM = { r: 0.6, z: 0.4, sag: 0.05 } as const;

/**
 * The short cape: behind the body in the front view, over it in the
 * rear. It hangs from under the mantle to its hem, narrowing a little at
 * the waist from behind, where its folds and lining show.
 */
function cape(back: boolean): GeometryShape[] {
  const { shoulderY, waist, waistY } = RANGER_MEASURE;
  const { r, z, sag } = CAPE_HEM;
  const top = 0.56;
  const left = back
    ? path()
        .move(-top, shoulderY - 0.02)
        .cubic(-0.62, 1.46, -(waist + 0.16), 1.2, -(waist + 0.16), waistY)
        .cubic(-(waist + 0.16), 0.84, -r + 0.02, 0.6, -r, z)
        .done()
    : path()
        .move(-top, shoulderY - 0.02)
        .cubic(-0.64, 1.3, -0.64, 0.8, -r, z)
        .done();
  const right = back
    ? path()
        .cubic(r - 0.02, 0.6, waist + 0.16, 0.84, waist + 0.16, waistY)
        .cubic(waist + 0.16, 1.2, 0.62, 1.46, top, shoulderY - 0.02)
        .done()
    : path()
        .cubic(0.64, 0.8, 0.64, 1.3, top, shoulderY - 0.02)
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
        sliver(-0.3, shoulderY - 0.1, -0.4, hemAt(-0.4), 0.08, -0.03),
        fold(0.22),
        1,
        "flat",
      ),
      shape(
        "cape-fold-r",
        sliver(0.26, shoulderY - 0.1, 0.36, hemAt(0.36), 0.08, 0.03),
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

/** The side view's cape, facing screen right: hanging at the back, only its near half's hem shows. */
function sideCape(): GeometryShape[] {
  const { shoulderY } = RANGER_MEASURE;
  const capeBack = nearAngle(-0.34, 0.78);
  const cloak = join(
    path()
      .move(-0.28, shoulderY + 0.04)
      .cubic(-0.54, 1.5, -0.74, 1.0, -0.78, 0.4)
      .done(),
    ringArc(0, 0.4, 0.78, Math.PI, capeBack),
    path()
      .cubic(-0.28, 0.76, -0.18, 1.2, -0.1, shoulderY - 0.1)
      .done(),
    CLOSE,
  );
  return [
    shape("cloak", cloak, cloth("team", 0.88), 0, "cylinder"),
    shape(
      "cape-fold",
      sliver(-0.28, shoulderY - 0.1, -0.6, 0.5, 0.08, -0.04),
      fold(0.22),
      1,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------- definition

/** The jerkin, skirt and belt are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.7;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(cape(false), sideCape(), rear(cape(true))),
    material: material(cloth("team", 0.88)),
    anchor: "back",
    depth: 0,
    layer: "rear-cape",
    // From behind, the cape hangs over the body.
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    // The quiver is the Ranger's, not the bow's: it stays on an unarmed
    // figure. Behind the body from the front and the side; from behind,
    // worn over everything on the back, the cape and the mantle included,
    // so the hood's layer after the hood.
    id: "quiver",
    slot: "back-equipment",
    geometry: nearest(quiverFront(), quiverSide(), quiverBack()),
    material: material({ material: "leather", tone: "leather" }),
    anchor: "back",
    depth: 1,
    layer: "rear-equipment",
    transform: {
      directional: Object.fromEntries(
        REAR_VIEWS.map((v) => [v, { layer: "front-head-covering" as const }]),
      ),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("cloth")),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
  },
  {
    // The same leg across the body's axis.
    id: "leg-l",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("cloth")),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "skirt",
    slot: "tunic",
    geometry: { h000: skirt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 1,
    // Over the legs' tops, under the jerkin.
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: jerkin() },
    revolve: TORSO_REVOLVE,
    material: material(cloth("team")),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "belt",
    slot: "belt",
    geometry: { h000: belt() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: TORSO_DEPTH },
    material: material({ material: "leather", tone: "leather" }),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(cloth("team")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
  },
  {
    // The same arm across the body's axis: on the left shoulder.
    id: "arm-l",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(cloth("team")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "hood",
    slot: "hood",
    geometry: { h000: hood() },
    revolve: HOOD,
    material: material(cloth("cloth")),
    anchor: "neck",
    depth: 0,
    layer: "front-head-covering",
    // In profile the near arm hangs over the mantle.
    transform: {
      directional: Object.fromEntries(SIDE_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "bow",
    slot: "main-weapon",
    weapon: "recurve-bow",
    geometry: turning(bow(-ARM_AXIS), sideBow()),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
    transform: { directional: BOW_TURN },
  },
  {
    // The arrow of the draw, from the quiver: it is the Ranger's, so an
    // unarmed figure still nocks it to whatever bow it holds.
    id: "arrow",
    slot: "accessories",
    geometry: Object.fromEntries(RIG_VIEWS.map((view) => [view, nockedArrow(view)])),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "hand-r",
    depth: 1,
    layer: "weapon",
    visibility: { poses: ["attack-a"] },
  },
];

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The jerkin, belt, cape
 * and quiver follow the waist to the neck, the skirt turns with them,
 * the hood the neck to the head, an arm its shoulder to its hand, a leg
 * its hip to its foot, the bow the hand that grips it.
 */
function pose(id: RigPoseId): CharacterPoseDefinition {
  const bodies = new Map(
    RIG_VIEWS.map((view) => [view, id === "lying" ? lyingBody(view) : posedBody(MOTIONS[id])]),
  );
  const drawn = (view: RigViewId): RigViewId => (id === "lying" ? LYING_DRAWN : view);
  const at = (view: RigViewId, anchor: AnchorId): WorldPoint =>
    bodies.get(view)?.get(anchor) ?? rest(anchor);
  const along = (view: RigViewId, from: AnchorId, to: AnchorId) =>
    follow(drawn(view), view, [rest(from), rest(to)], [at(view, from), at(view, to)]);
  const m = id === "lying" ? STILL : MOTIONS[id];
  const chest = (view: RigViewId): { scale: Point; rotate: number } => {
    const { scale, rotate } = along(view, "waist", "neck");
    const stretch = 1 + m.breath / (rest("neck").z - rest("waist").z);
    return { scale: { x: scale.x, y: scale.y * stretch }, rotate };
  };
  // Lying, the cape collapses along the body: no wider across it than the mantle.
  const capeReach = CAPE_HEM.r + Math.max(...Object.values(CAPE_SWAYS).map((s) => Math.abs(s.x)));
  const capeCollapse = id === "lying" ? RANGER_MEASURE.mantle / capeReach : 1;
  return {
    id,
    ...(id === "lying" ? { drawnAs: LYING_DRAWN } : {}),
    ...(id === "lying"
      ? {
          directionalAnchors: Object.fromEntries(
            [...bodies].map(([view, body]) => [view, offsets(body)]),
          ),
        }
      : { anchors: offsets(posedBody(MOTIONS[id])) }),
    transforms: {
      "leg-r": perView((view) => along(view, "hip-r", "foot-r")),
      "leg-l": perView((view) => along(view, "hip-l", "foot-l")),
      // It hangs from the belt: it turns with the body's lean, and lies down with it.
      skirt: perView((view) => ({ rotate: along(view, "waist", "neck").rotate })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      quiver: perView((view) => along(view, "waist", "neck")),
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return { scale: { x: scale.x * capeCollapse, y: scale.y }, rotate };
      }),
      hood: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      // The hand holds the bow upright as the arm moves. Lying, it lies
      // alongside the body on its far side, wherever the hand fell.
      bow: perView((view) => {
        if (id !== "lying") {
          return { rotate: across(rigHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt) };
        }
        const axis = onScreen(at(view, "waist"), view).y;
        const off = onScreen(at(view, "hand-l"), view).y - axis;
        return {
          rotate: along(view, "waist", "neck").rotate + 180,
          translate: { x: 0, y: Math.abs(off) - off },
        };
      }),
    },
  };
}

/** The cape states (#4312) as transforms of the cape, over the pose. */
const swung = (state: CapeState): Readonly<Record<string, PoseTransform>> => ({
  cape: perView((view) => hemMoved(view, CAPE_SWAYS[state], CAPE_HEM_Y)),
});
const CAPE_STATE_TRANSFORMS: Readonly<Record<CapeState, Readonly<Record<string, PoseTransform>>>> =
  {
    hang: swung("hang"),
    lift: swung("lift"),
    trail: swung("trail"),
    "swing-left": swung("swing-left"),
    "swing-right": swung("swing-right"),
  };

/** The Ranger as a character definition: `assemble` draws it in a view and pose. */
export const RANGER: CharacterDefinition = defineCharacter({
  id: "ranger",
  // The Dervish's frame (68×88, feet at 34/68): the bow's tips and the
  // quiver's arrows stay inside it, see `4920-attack-poses.mjs
  // --character ranger` for the margins.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: CAPE_STATE_TRANSFORMS,
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: RANGER_TONES,
});
