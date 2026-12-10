/**
 * The Ranger as authored vector geometry (#5050, tracker #4922, epic
 * #4910): the third profession drawn by the new pipeline in a match,
 * after the Dervish (#4919) and the Warrior (#5035).
 *
 * Shape language (#4910 §8): a woodsman, not a soldier. Tall, slim and
 * hooded, with something on the back: a rounded hood over a short
 * shoulder mantle, a fitted leather jerkin in the team's colour with a
 * belt and pouches, cloth sleeves under leather bracers, close trousers
 * and soft tall boots, and a quiver whose arrows break the outline over
 * the right shoulder. Narrower at the shoulders than the Warrior and
 * straighter than the Dervish's bell. The signature loadout bakes in: a
 * recurve bow in the left hand, which draws and looses in the attack
 * pair. The quiver is the Ranger's, not the bow's: an unarmed Ranger
 * keeps it. A worn cape hangs from the back as the Warrior's does, the
 * quiver over it.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913),
 * posed through the shared rig, `../components/rig.ts`.
 */
import { project, ringArc, type WorldPoint } from "../../camera.js";
import {
  ellipsePath,
  path,
  translatePath,
  type PathCommand,
  type Point,
} from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
import {
  belt,
  CAPE_SWAY_REACH,
  capeStates,
  sideWornCape,
  wornCape,
  type CapeCut,
} from "../components/garments.js";
import {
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
  onFront,
  onPlate,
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
import type { Transform } from "../transform.js";

/**
 * The Ranger's own colours. `cloth` is the legacy Ranger's forest green
 * (`profession-outfits.ts`), the hood, mantle and sleeves; `accent` is
 * the brass of the buckle and the bow's wraps, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side.
 */
export const RANGER_TONES: Readonly<Record<Exclude<ToneId, "team">, string>> = {
  cloth: "#4c5a3a",
  lining: "#242a1c",
  accent: "#b8904a",
  skin: "#c09a7c",
  steel: "#b8c0c8",
  wood: "#a8743e",
  leather: "#4e3524",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const RANGER_MEASURE = {
  waist: 0.36,
  waistY: 1.0,
  /** The jerkin's half-width at the shoulders: slimmer than the Warrior's 0.74. */
  shoulder: 0.52,
  shoulderY: 1.68,
  /** The jerkin's skirt, to mid-thigh. */
  hem: 0.44,
  hemY: 0.66,
  /** Each foot's distance from the axis. */
  stance: 0.2,
  /** Top of the hood. */
  topY: 2.32,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The jerkin's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = RANGER_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** A strip `w` wide from `a` to `b`: a strap, a shaft, a tube. */
function strip(a: Point, b: Point, w: number): PathCommand[] {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const nx = (-(b.y - a.y) / len) * (w / 2);
  const ny = ((b.x - a.x) / len) * (w / 2);
  return path()
    .move(a.x + nx, a.y + ny)
    .line(b.x + nx, b.y + ny)
    .line(b.x - nx, b.y - ny)
    .line(a.x - nx, a.y - ny)
    .close()
    .done();
}

/**
 * A ribbon along the cubic `p0`..`p3`, `w0` wide at its start and `w1`
 * at its end: a bow's limb, tapering to the tip.
 */
function ribbon(p0: Point, p1: Point, p2: Point, p3: Point, w0: number, w1: number): PathCommand[] {
  const steps = 8;
  const at = (t: number): Point => {
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  };
  const left: Point[] = [];
  const right: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = at(Math.max(0, t - 0.01));
    const b = at(Math.min(1, t + 0.01));
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const half = (w0 + (w1 - w0) * t) / 2;
    const c = at(t);
    left.push({ x: c.x - ((b.y - a.y) / len) * half, y: c.y + ((b.x - a.x) / len) * half });
    right.push({ x: c.x + ((b.y - a.y) / len) * half, y: c.y - ((b.x - a.x) / len) * half });
  }
  const p = path();
  left.forEach((q, i) => (i === 0 ? p.move(q.x, q.y) : p.line(q.x, q.y)));
  for (const q of right.reverse()) p.line(q.x, q.y);
  return p.close().done();
}

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -RANGER_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: a close cloth trouser from the hip, a soft tall boot to below
 * the knee with its top turned down, its toe towards the camera.
 * Authored for the figure's right leg, screen left; a mirroring
 * transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  const trouser = join(
    path()
      .move(cx - 0.15, 0.98)
      .done(),
    ringArc(cx, 0.98, 0.15, Math.PI, Math.PI * 2),
    path()
      .cubic(cx + 0.15, 0.8, cx + 0.12, 0.62, cx + 0.11, 0.5)
      .done(),
    ringArc(cx, 0.5, 0.11, 0, Math.PI),
    path()
      .cubic(cx - 0.12, 0.62, cx - 0.15, 0.8, cx - 0.15, 0.98)
      .done(),
    CLOSE,
  );
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("trouser", trouser, cloth("cloth", 0.72), 0, "cylinder"),
    shape(
      "trouser-shade",
      sliver(cx + 0.09, 0.92, cx + 0.07, 0.6, 0.05, 0.02),
      fold(0.2),
      1,
      "flat",
    ),
    shape("boot", cuff(cx, 0.6, 0.06, 0.125), leather, 2, "cylinder"),
    shape(
      "boot-crease",
      sliver(cx - 0.05, 0.42, cx - 0.04, 0.16, 0.04, 0.01),
      fold(0.25),
      3,
      "flat",
    ),
    shape(
      "boot-top",
      cuff(cx, 0.64, 0.54, 0.14),
      { material: "leather", tone: "leather", shade: 1.25 },
      4,
      "cylinder",
    ),
    shape("toe", discPath(cx, 0.06, 0.15), leather, 5, "dome"),
  ];
}

// ------------------------------------------------------------------- jerkin

/**
 * The jerkin's skirt: leather in the team's colour from the belt to
 * mid-thigh, split at the front, a darker band at its hem.
 */
function skirt(): GeometryShape[] {
  const { hem, hemY, waist, waistY } = RANGER_MEASURE;
  const s = join(
    path().move(-waist, waistY).done(),
    ringArc(0, waistY, waist, Math.PI, Math.PI * 2),
    path().line(hem, hemY).done(),
    ringArc(0, hemY, hem, 0, Math.PI),
    CLOSE,
  );
  const front = onFront(0, hemY, hem);
  return [
    shape("skirt", s, { material: "leather", tone: "team" }, 0, "cylinder"),
    shape("slit", sliver(0, waistY - 0.12, front.x, front.y + 0.01, 0.06, 0), fold(0.5), 1, "flat"),
    shape("skirt-fold", sliver(0.26, 0.94, 0.32, 0.74, 0.06, 0.02), fold(0.2), 1, "flat"),
    shape(
      "hem-band",
      cuff(0, hemY + 0.05, hemY - 0.005, hem - 0.004),
      { material: "leather", tone: "leather" },
      2,
      "cylinder",
    ),
  ];
}

/**
 * The jerkin's body: fitted leather from the belt to the shoulders, a
 * laced front, a green collar at the neck, and the quiver's strap across
 * the chest from the right shoulder to the left hip.
 */
function jerkin(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = RANGER_MEASURE;
  const top = shoulderY - 0.04;
  const body = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.42, 1.2, -shoulder, 1.38, -shoulder, top)
      .done(),
    ringArc(0, top, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder, 1.38, 0.42, 1.2, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const on = (x: number, z: number): Point => onFront(x, z, chestRadius(z) + 0.01);
  const lace = (z: number): PathCommand[] => {
    const a = on(-0.06, z);
    const b = on(0.06, z - 0.04);
    return strip(a, b, 0.025);
  };
  const strapTop = on(-0.34, 1.62);
  const strapBottom = on(0.3, 1.08);
  return [
    shape("leather", body, { material: "leather", tone: "team" }, 0, "cylinder"),
    shape("side-shade", sliver(0.38, 1.54, 0.3, 1.06, 0.07, 0.03), fold(0.2), 1, "flat"),
    shape(
      "placket",
      sliver(on(0, 1.62).x, on(0, 1.62).y, on(0, 1.06).x, on(0, 1.06).y, 0.06, 0),
      fold(0.4),
      1,
      "flat",
    ),
    shape("lace-1", lace(1.5), ridge(0.4), 2, "flat"),
    shape("lace-2", lace(1.36), ridge(0.4), 2, "flat"),
    shape("lace-3", lace(1.22), ridge(0.4), 2, "flat"),
    shape(
      "strap",
      strip(strapTop, strapBottom, 0.09),
      { material: "leather", tone: "leather" },
      3,
      "cylinder",
    ),
    shape(
      "collar",
      cuff(0, shoulderY + 0.1, shoulderY - 0.04, 0.24),
      cloth("cloth"),
      4,
      "cylinder",
    ),
  ];
}

/** The belt, a pouch on each hip. */
function beltAndPouches(): GeometryShape[] {
  const { waist, waistY } = RANGER_MEASURE;
  const r = waist + 0.06;
  const pouch = (id: string, x0: number, x1: number): GeometryShape[] => [
    shape(
      id,
      onPlate(x0, x1, waistY - 0.2, waistY + 0.02, r),
      { material: "leather", tone: "leather", shade: 1.15 },
      2,
      "cylinder",
    ),
    shape(
      `${id}-flap`,
      onPlate(x0 - 0.01, x1 + 0.01, waistY - 0.06, waistY + 0.03, r + 0.01),
      { material: "leather", tone: "leather", shade: 0.85 },
      3,
      "cylinder",
    ),
  ];
  return [
    ...belt(TABLE, waist, waistY),
    ...pouch("pouch-l", 0.16, 0.32),
    ...pouch("pouch-r", -0.34, -0.2),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand. */
const ARM_AXIS = -0.6;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a green sleeve, a laced leather bracer on
 * the forearm and a bare hand. Authored for the figure's right arm,
 * screen left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const cx = ARM_AXIS;
  const leather = { material: "leather", tone: "leather" } as const;
  return [
    shape("sleeve", cuff(cx, 1.66, 1.18, 0.12), cloth("cloth"), 0, "cylinder"),
    shape("shoulder", discPath(cx + 0.03, 1.62, 0.14), cloth("cloth"), 1, "dome"),
    shape("bracer", cuff(cx, 1.22, 0.96, 0.115), leather, 2, "cylinder"),
    shape("bracer-lace", sliver(cx - 0.04, 1.19, cx - 0.04, 1.0, 0.03, 0), ridge(0.3), 3, "flat"),
    shape("hand", discPath(cx, 0.9, 0.09), { material: "skin", tone: "skin" }, 4, "dome"),
  ];
}

// --------------------------------------------------------------------- hood

/** The hood's base, where it sits in the mantle. */
const HOOD_BASE = { z: 1.72, r: 0.4 } as const;

/** The mantle round the shoulders: its top just above them, its hem scalloped below. */
const MANTLE = { r: 0.58, top: 0.04, hem: -0.22, sag: 0.06 } as const;

/** How far the face drops below where an eye-level view drew it: it is `0.3` towards the camera. */
const FACE_DROP = -project({ x: 0, y: 0.3, z: 0 }).y;

/**
 * The hood and its mantle: a short green capelet over the shoulders with
 * a scalloped hem, and a rounded hood, its crown leaning a little back
 * to a soft point, a shadowed opening with the face low in it. Front
 * only: the other headings are turned from it.
 */
function hood(): GeometryShape[] {
  const { shoulderY, topY } = RANGER_MEASURE;
  const { z, r } = HOOD_BASE;
  const mantle = join(
    path()
      .move(-MANTLE.r, shoulderY + MANTLE.hem)
      .line(-MANTLE.r, shoulderY + MANTLE.top)
      .done(),
    ringArc(0, shoulderY + MANTLE.top, MANTLE.r, Math.PI, Math.PI * 2),
    path()
      .line(MANTLE.r, shoulderY + MANTLE.hem)
      .done(),
    ringArc(0, shoulderY + MANTLE.hem, MANTLE.r, 0, Math.PI, MANTLE.sag, 3),
    CLOSE,
  );
  const dome = join(
    path().move(-r, z).done(),
    ringArc(0, z, r, Math.PI, 0),
    path()
      .cubic(0.44, 1.88, 0.46, 2.1, 0.38, 2.22)
      .cubic(0.3, 2.32, 0.12, topY, -0.04, topY)
      .cubic(-0.2, topY, -0.4, 2.28, -0.44, 2.12)
      .cubic(-0.48, 1.96, -0.44, 1.82, -r, z)
      .done(),
    CLOSE,
  );
  const crown = path()
    .move(-0.42, 2.12)
    .cubic(-0.38, 2.26, -0.2, topY - 0.01, -0.04, topY - 0.01)
    .cubic(-0.2, 2.24, -0.32, 2.14, -0.36, 2.0)
    .close()
    .done();
  const opening = path()
    .move(-0.25, 1.78)
    .cubic(-0.3, 2.0, -0.16, 2.16, 0.0, 2.17)
    .cubic(0.16, 2.16, 0.3, 2.0, 0.25, 1.78)
    .cubic(0.08, 1.73, -0.08, 1.73, -0.25, 1.78)
    .close()
    .done();
  const front = (p: readonly PathCommand[]): PathCommand[] => translatePath(p, 0, -FACE_DROP);
  const hemAt = (x: number): number => onFront(x, shoulderY + MANTLE.hem, MANTLE.r).y;
  return [
    shape("mantle", mantle, cloth("cloth"), 0, "cylinder"),
    shape(
      "mantle-fold-r",
      sliver(-0.24, shoulderY + 0.02, -0.32, hemAt(-0.32) + 0.02, 0.06, -0.02),
      fold(0.22),
      1,
      "flat",
    ),
    shape(
      "mantle-fold-l",
      sliver(0.22, shoulderY + 0.02, 0.3, hemAt(0.3) + 0.02, 0.06, 0.02),
      fold(0.22),
      1,
      "flat",
    ),
    shape("dome", dome, cloth("cloth"), 2, "dome"),
    shape("crown", crown, ridge(0.22), 3, "flat"),
    shape("back-fold", sliver(-0.04, topY - 0.04, 0.32, 1.86, 0.06, 0.06), fold(0.2), 3, "flat"),
    shape("opening", front(opening), flat("lining"), 4, "flat"),
    shape(
      "face",
      front(ellipsePath(0, 1.9, 0.17, 0.15)),
      { material: "skin", tone: "skin" },
      5,
      "dome",
    ),
    // The brow's shadow: the eyes are dark under the hood.
    shape(
      "brow",
      front(
        path()
          .move(-0.22, 1.94)
          .cubic(-0.16, 2.12, 0.16, 2.12, 0.22, 1.94)
          .cubic(0.08, 1.98, -0.08, 1.98, -0.22, 1.94)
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
          .move(-0.25, 1.78)
          .cubic(-0.3, 2.0, -0.16, 2.16, 0.0, 2.17)
          .cubic(-0.12, 2.12, -0.22, 2.0, -0.2, 1.8)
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
 * Arrows standing out of a quiver's mouth at `mouth`, each leaning by
 * its `lean` as it rises `rise`: a wooden shaft and a pale fletching.
 */
function arrows(mouth: Point, leans: readonly number[], rise: number): GeometryShape[] {
  return leans.flatMap((lean, i) => {
    const base = { x: mouth.x + (i - (leans.length - 1) / 2) * 0.05, y: mouth.y };
    const tip = { x: base.x + lean, y: base.y + rise - Math.abs(i - 1) * 0.04 };
    const k = 0.62;
    const nock = { x: base.x + lean * k, y: base.y + (tip.y - base.y) * k };
    return [
      shape(
        `shaft-${String(i)}`,
        strip(base, tip, 0.03),
        { material: "wood", tone: "wood" },
        4 + i,
        "cylinder",
      ),
      shape(
        `fletch-${String(i)}`,
        sliver(tip.x, tip.y + 0.02, nock.x, nock.y, 0.08, 0),
        { material: "cloth", tone: "bone" },
        4 + i,
        "flat",
      ),
    ];
  });
}

/** A quiver's leather tube from `bottom` to `mouth`, a brass band under its rim. */
function tube(bottom: Point, mouth: Point): GeometryShape[] {
  const dx = mouth.x - bottom.x;
  const dy = mouth.y - bottom.y;
  const len = Math.hypot(dx, dy);
  const below = (d: number): Point => ({
    x: mouth.x - (dx / len) * d,
    y: mouth.y - (dy / len) * d,
  });
  return [
    shape(
      "tube",
      strip(bottom, mouth, 0.2),
      { material: "leather", tone: "leather" },
      0,
      "cylinder",
    ),
    shape("tube-shade", strip(below(0.06), bottom, 0.06), fold(0.2), 1, "flat"),
    shape(
      "band",
      strip(below(0.08), below(0.13), 0.21),
      { material: "gold", tone: "accent" },
      2,
      "cylinder",
    ),
    shape(
      "cap",
      discPath(bottom.x, bottom.y, 0.1),
      { material: "leather", tone: "leather", shade: 0.8 },
      1,
      "dome",
    ),
    shape("mouth", ellipsePath(mouth.x, mouth.y, 0.11, 0.05), flat("lining"), 3, "flat"),
  ];
}

/** From the front: only the arrows show, standing up behind the right shoulder (screen left). */
function quiverFront(): GeometryShape[] {
  return [
    ...tube({ x: -0.1, y: 1.3 }, { x: -0.34, y: 1.96 }),
    ...arrows({ x: -0.34, y: 1.96 }, [-0.1, -0.06, -0.14], 0.4),
  ];
}

/** From the right side, facing screen right: slung down the back, its arrows over the shoulder. */
function quiverSide(): GeometryShape[] {
  const mouth = { x: -0.46, y: 1.98 };
  return [...tube({ x: -0.36, y: 1.02 }, mouth), ...arrows(mouth, [-0.1, -0.06, -0.14], 0.38)];
}

/** From behind: across the back from the left hip to the right shoulder (screen right), over the cape. */
function quiverBack(): GeometryShape[] {
  const mouth = { x: 0.32, y: 1.98 };
  return [...tube({ x: -0.16, y: 1.0 }, mouth), ...arrows(mouth, [0.1, 0.06, 0.14], 0.38)];
}

// ---------------------------------------------------------------------- bow

/** The bow's size, times its shapes' own: large enough to read at game zoom. */
const BOW_SCALE = 1.2;

/**
 * The recurve bow held at `grip`, its limbs bowed out to screen right and
 * its string to the left, the tips curling away from the string: a
 * wooden riser wrapped in leather with brass, two tapering limbs, and a
 * pale string from tip to tip.
 */
function bow(grip: Point): GeometryShape[] {
  const at = (x: number, y: number): Point => ({
    x: grip.x + x * BOW_SCALE,
    y: grip.y + y * BOW_SCALE,
  });
  const limb = (s: 1 | -1): PathCommand[] =>
    ribbon(at(0, 0.14 * s), at(0.12, 0.46 * s), at(0.06, 0.8 * s), at(-0.06, 0.92 * s), 0.12, 0.06);
  const tip = (s: 1 | -1): PathCommand[] =>
    ribbon(
      at(-0.06, 0.92 * s),
      at(-0.08, 0.96 * s),
      at(-0.06, 1.0 * s),
      at(-0.01, 1.02 * s),
      0.06,
      0.04,
    );
  const wood = { material: "wood", tone: "wood" } as const;
  return [
    shape(
      "string",
      strip(at(-0.065, 0.94), at(-0.065, -0.94), 0.026),
      flat("bone", 0.9),
      0,
      "flat",
    ),
    shape("limb-up", limb(1), wood, 1, "cylinder"),
    shape("limb-down", limb(-1), wood, 1, "cylinder"),
    shape("tip-up", tip(1), { material: "bone", tone: "bone" }, 2, "cylinder"),
    shape("tip-down", tip(-1), { material: "bone", tone: "bone" }, 2, "cylinder"),
    shape("riser", strip(at(0, -0.18), at(0, 0.18), 0.08), wood, 3, "cylinder"),
    shape(
      "wrap",
      strip(at(0, -0.07), at(0, 0.07), 0.095),
      { material: "leather", tone: "leather" },
      4,
      "cylinder",
    ),
    shape(
      "brass",
      strip(at(0, 0.07), at(0, 0.1), 0.1),
      { material: "gold", tone: "accent" },
      5,
      "cylinder",
    ),
  ];
}

// --------------------------------------------------------------- definition

/**
 * The body's anchors, `x` towards the figure's left. The bow is in the
 * left hand, screen right when it faces the camera; the right draws the
 * string. Any other item a body holds draws at the grips, the main one
 * in the right hand as for every figure. The hands sit 0.16 forward.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: RANGER_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: RANGER_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "hip-r", at: { x: -RANGER_MEASURE.stance, y: 0, z: 0.98 } },
  { anchor: "foot-l", at: { x: RANGER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -RANGER_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.74 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: 1.96 }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.3, z: 1.6 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.5, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.5, y: 0, z: 1.66 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: 0.6, y: 0, z: 1.22 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: -0.6, y: 0, z: 1.22 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: 0.6, y: 0.16, z: 1.04 }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: -0.6, y: 0.16, z: 1.04 }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: -0.6, y: 0.16, z: 1.04 }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: 0.6, y: 0.16, z: 1.04 }, parent: "hand-l" },
];

const LYING_LIFT = 0.32;

const RANGER_RIG = rig("Ranger", ATTACHMENTS, LYING_LIFT);
const { rest, nearest, onScreen, follow, perView, lyingBody, offsets, posedBody } = RANGER_RIG;

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly RigViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/** The jerkin and belt are this deep for their width: turned, the body narrows. */
const TORSO_DEPTH = 0.74;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

/** The worn cape: from the shoulders to just outside the jerkin's hem. */
const CAPE_CUT: CapeCut = {
  shoulderY: RANGER_MEASURE.shoulderY,
  waist: RANGER_MEASURE.waist,
  waistY: RANGER_MEASURE.waistY,
  top: 0.5,
  flare: 0.58,
  hem: { r: 0.54, z: 0.42, sag: 0.05 },
};

/**
 * The bow faces the way the figure does: turned, it foreshortens to the
 * cosine of the heading; from the side it is its own drawing. In the
 * far hand, from the side and behind, it is behind the body.
 */
const BOW_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(
    RIG_VIEWS.map((view) => {
      const facing = Math.abs(Math.cos((rigHeading(view) * Math.PI) / 180));
      const behind = SIDE_VIEWS.includes(view) || REAR_VIEWS.includes(view);
      return [
        view,
        {
          ...(SIDE_VIEWS.includes(view) ? {} : { scale: { x: Math.max(facing, 0.5), y: 1 } }),
          ...(behind ? { layer: "rear-equipment" as const } : {}),
        },
      ];
    }),
  );

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.72),
      rear(wornCape(TABLE, CAPE_CUT, true)),
    ),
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
    // Over the cape in every view, so its arrows always clear it (Q307).
    id: "quiver",
    slot: "back-equipment",
    geometry: nearest(quiverFront(), quiverSide(), quiverBack()),
    material: material({ material: "leather", tone: "leather" }),
    anchor: "back",
    depth: 0,
    layer: "rear-clothing",
    transform: {
      directional: Object.fromEntries(REAR_VIEWS.map((v) => [v, { layer: "front-clothing" }])),
    },
  },
  {
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("cloth", 0.72)),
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
    material: material(cloth("cloth", 0.72)),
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
    material: material({ material: "leather", tone: "team" }),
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
    material: material({ material: "leather", tone: "team" }),
    anchor: "waist",
    depth: 0,
    layer: "torso",
  },
  {
    id: "belt",
    slot: "belt",
    geometry: { h000: beltAndPouches() },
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
    material: material(cloth("cloth")),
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
    material: material(cloth("cloth")),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "hood",
    slot: "hood",
    geometry: { h000: hood() },
    revolve: { axisX: 0, top: "closed", bottom: "open", depth: 0.88 },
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
    geometry: nearest(
      bow(onScreen(rest("hand-l"), "h000")),
      bow(onScreen(rest("hand-l"), "h090")),
      rear(bow(onScreen(rest("hand-l"), "h000"))),
    ),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "hand-l",
    depth: 0,
    layer: "weapon",
    transform: { directional: BOW_TURN },
  },
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame. */
type Motion = JointMotion;

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = { bob: 0, breath: 0, lean: 0, armR: HANG, armL: HANG, step: 0 };

/**
 * The standing poses. A contact reaches: the arms swing against the
 * leading foot, light and loose. A pass stands nearly upright, the
 * waist risen. A cast raises the right hand, the bow held forward. The
 * attack (#4920) is a shot, not a swing: `attack-a` draws, the bow arm
 * straight out ahead at the shoulder and the string hand pulled back to
 * the cheek; `attack-b` looses, the string hand flying forward and open
 * as the bow arm holds.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.017 },
  "breath-b": { ...STILL, breath: 0.035 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 18, out: 0 },
    armL: { forward: -14, out: 0 },
    step: 0.28,
  },
  "pass-a": {
    ...STILL,
    bob: 0.05,
    armR: { forward: 4, out: 0 },
    armL: { forward: -3, out: 0 },
    step: 0.06,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -18, out: 0 },
    armL: { forward: 14, out: 0 },
    step: -0.28,
  },
  "pass-b": {
    ...STILL,
    bob: 0.05,
    armR: { forward: -4, out: 0 },
    armL: { forward: 3, out: 0 },
    step: -0.06,
  },
  cast: {
    ...STILL,
    lean: -3,
    armR: { forward: -6, out: 30, bend: 80 },
    armL: { forward: 30, out: 4 },
  },
  "attack-a": {
    ...STILL,
    lean: -2,
    armL: { forward: 84, out: 6 },
    armR: { forward: 76, out: -30, bend: 110 },
    step: 0.12,
  },
  "attack-b": {
    ...STILL,
    bob: -0.01,
    lean: 3,
    armL: { forward: 84, out: 6 },
    armR: { forward: 60, out: 24, bend: 20 },
    step: 0.12,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The jerkin, belt, cape
 * and quiver follow the waist to the neck, the skirt turns with them,
 * the hood the neck to the head, an arm its shoulder to its hand, a leg
 * its hip to its foot, and the bow the hand that holds it.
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
  // Lying, the cape collapses along the body: no wider across it than the shoulders.
  const capeReach = CAPE_CUT.hem.r + CAPE_SWAY_REACH;
  const capeCollapse = id === "lying" ? RANGER_MEASURE.shoulder / capeReach : 1;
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
      skirt: perView((view) => ({ rotate: along(view, "waist", "neck").rotate })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return { scale: { x: scale.x * capeCollapse, y: scale.y }, rotate };
      }),
      // Strapped flat to the back: lying, it lies under the body, not standing up.
      quiver: perView((view) => {
        const { rotate } = along(view, "waist", "neck");
        return id === "lying" ? { rotate, scale: { x: 1, y: 0.6 } } : { rotate };
      }),
      hood: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      // The bow stays upright in the hand. Lying, it lies alongside the
      // body on its far side, wherever the hand fell.
      ...(id === "lying"
        ? {
            bow: perView((view) => {
              const axis = onScreen(at(view, "waist"), view).y;
              const off = onScreen(at(view, "hand-l"), view).y - axis;
              return {
                rotate: along(view, "waist", "neck").rotate + 180,
                translate: { x: 0, y: Math.abs(off) - off },
              };
            }),
          }
        : {}),
    },
  };
}

/** The Ranger as a character definition: `assemble` draws it in a view and pose. */
export const RANGER: CharacterDefinition = defineCharacter({
  id: "ranger",
  // The Dervish's and the Warrior's width; 12 px taller, for the bow's top tip
  // held up at the shoulder in the draw.
  bounds: { width: 68, height: 100, feetX: 34, feetY: 80 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(RANGER_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: RANGER_TONES,
});
