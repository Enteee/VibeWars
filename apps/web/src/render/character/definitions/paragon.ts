/**
 * The Paragon as a Character 2.0 definition (#5178): the second
 * spear-and-shield-arm figure after the Warrior, and the last of the
 * ten professions. Where the Warrior is broad and planted in heavy
 * plate, the Paragon is an Elonian war-leader: tall, chest-out and
 * open, lighter on its feet, and winged at the head. A crest rises
 * above the head, the tallest head on the roster: a cream plume on a
 * gold socket over a bronze circlet, with a gold wing sweeping up from
 * each temple. The raiment is a tunic in the team's colour from the
 * belt to the shoulders with a bronze breastplate rimmed in gold on its
 * chest and a gold gorget at the neck; below the belt a short tabard,
 * the team's colour again, to above the knee with a gold hem and a gold
 * stripe down its front. The upper arms are bare under small bronze
 * shoulder caps, the forearms in bronze armguards banded in gold; the
 * legs in cream leggings, the feet bare in sandals whose leather straps
 * cross the shin. The read is "crested, gold-trimmed, spear upright,
 * shield on the arm" (#4910 §8) before the badge is found.
 *
 * GW1's Paragon sets (Istani, Sunspear, Elonian, Elite Sunspear) are a
 * crest, raiment, armguards, leggings and sandals; this is that list in
 * the figure's own shapes, not any set's pieces. The crest is the
 * headgear and replaces legacy's helm.
 *
 * Warm sand-gold and bronze with cream cloth are its colours; the team's
 * colour is the tunic and the tabard, so it is the dominant read from
 * every side, and the metal and the skin are the only bright pixels. It
 * parts from the Dervish's wrapped, swirling desert cloth by being
 * plated and upright, and from the Warrior by being narrow, open-armed
 * and taller at the head than at the shield.
 *
 * The rig that poses it is the Dervish's, `../components/rig.ts`. The
 * shield is the Warrior's, authored here about this figure's hand until
 * the developer's half of #5178 moves it into `../components/held.ts`
 * for both; the spear is the Paragon's own, its only user.
 */
import { project, ringArc, type WorldPoint } from "../../camera.js";
import { ellipsePath, path, type PathCommand, type Point } from "../../vector/path.js";
import type { AnchorId, AttachmentDefinition } from "../anchors.js";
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
  CAPE_SWAY_REACH,
  capeStates,
  sideWornCape,
  wornCape,
  type CapeCut,
} from "../components/garments.js";
import {
  CLOSE,
  cloth,
  cuff,
  fold,
  join,
  materialTable,
  moved,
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
  type CharacterPalette,
} from "../definition.js";
import { discPath } from "../geometry.js";
import type { Revolve } from "../revolve.js";
import type { Transform } from "../transform.js";

/**
 * The Paragon's own colours. `cloth` is the bronze of the breastplate,
 * the shoulder caps, the armguards and the circlet, legacy's sand-gold
 * `0xb89a4a` pushed to metal; `lining` is the cream of the leggings and
 * the plume; `skin` is a warm Elonian brown, the upper arms and the
 * feet bare; `steel` is a pale warm metal, the spear's head and the
 * shield's rim and boss; `wood` is the spear's shaft; `leather` is the
 * sandal straps, the shield's strap and the spear's grip; `bone` is the
 * eyes and the teeth. `accent` is the gold of every trim, the plume's
 * socket and the wings, which a secondary profession's accent replaces
 * (#4919). `team` comes from the side: the tunic, the tabard and the
 * shield's face.
 */
export const PARAGON_TONES: CharacterPalette = {
  cloth: "#9c6a30",
  lining: "#f1e6cc",
  accent: "#f0c850",
  skin: "#c89a6e",
  steel: "#d9cfae",
  wood: "#5a3a22",
  leather: "#4a3222",
  bone: "#f4ecd8",
  magic: "#ffe9a0",
  ink: "#0a0806",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii. */
export const PARAGON_MEASURE = {
  waist: 0.36,
  waistY: 1.04,
  /** The tunic's half-width at the shoulders: narrower than the Warrior's block, wider than a caster. */
  shoulder: 0.56,
  shoulderY: 1.74,
  /** The shoulder caps' reach from the axis: the widest the body gets. */
  reach: 0.7,
  /** The tabard's hem: short, above the knee, so the leggings and the sandals show. */
  hem: 0.5,
  hemY: 0.6,
  /** Each foot's distance from the axis. */
  stance: 0.22,
  /** The head: round under the circlet. */
  headR: 0.25,
  headZ: 2.1,
  /** The plume's top: the tallest head on the roster. */
  crestTop: 2.72,
  /** The spear's tip, stand pose: the longest held item. */
  spearTip: 2.66,
} as const;

// ------------------------------------------------------------------ helpers

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The tunic's radius at height `z`: from the waist to the shoulders. */
function chestRadius(z: number): number {
  const { waist, waistY, shoulder, shoulderY } = PARAGON_MEASURE;
  return waist + ((shoulder - waist) * (z - waistY)) / (shoulderY - waistY);
}

/** The tabard's radius at height `z`: a short cone from the waist to the hem. */
function tabardRadius(z: number): number {
  const { hem, hemY, waist, waistY } = PARAGON_MEASURE;
  return hem + ((waist - hem) * (z - hemY)) / (waistY - hemY);
}

/** A fold or ridge on the tunic, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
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

/** A fold or stripe on the tabard, from (`x0`, `z0`) to (`x1`, `z1`), lying on its surface. */
function tabardSliver(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  width: number,
  bow: number,
): PathCommand[] {
  const a = onFront(x0, z0, tabardRadius(z0));
  const b = onFront(x1, z1, tabardRadius(z1));
  return sliver(a.x, a.y, b.x, b.y, width, bow);
}

/**
 * A rectangle lying on the front of a round body of radius `r`, `x0`..`x1`
 * across, `z0`..`z1` up: its top and bottom edges bend with the surface,
 * so a wide one dips at the front as the camera sees it. `taper` scales
 * the bottom edge in, for a plate narrower at the waist than the chest.
 */
function onPlate(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  r: number,
  taper = 1,
): PathCommand[] {
  const steps = 6;
  const p = path();
  for (let i = 0; i <= steps; i += 1) {
    const at = onFront(x0 + ((x1 - x0) * i) / steps, z1, r);
    if (i === 0) p.move(at.x, at.y);
    else p.line(at.x, at.y);
  }
  for (let i = steps; i >= 0; i -= 1) {
    const at = onFront((x0 + ((x1 - x0) * i) / steps) * taper, z0, r);
    p.line(at.x, at.y);
  }
  return p.close().done();
}

const SKIN = { material: "skin", tone: "skin" } as const;
const BRONZE = { material: "metal", tone: "cloth" } as const;
const GOLD = { material: "gold", tone: "accent" } as const;
const STEEL = { material: "metal", tone: "steel" } as const;
const LEATHER = { material: "leather", tone: "leather" } as const;

// --------------------------------------------------------------------- legs

/** A leg hangs round its own axis, closed at both ends. */
const LEG_AXIS = -PARAGON_MEASURE.stance;
const LEG: Revolve = { axisX: LEG_AXIS, top: "closed", bottom: "closed", depth: 1 };

/**
 * A leg: cream leggings from the hip to the ankle, and a sandal, a
 * leather sole under a bare foot with two leather straps crossing the
 * shin above it. Authored for the figure's right leg, screen left; a
 * mirroring transform gives the left.
 */
function leg(): GeometryShape[] {
  const cx = LEG_AXIS;
  return [
    shape("legging", cuff(cx, 1.02, 0.14, 0.11), cloth("lining"), 0, "cylinder"),
    shape(
      "legging-shade",
      sliver(cx + 0.05, 0.94, cx + 0.05, 0.3, 0.03, 0.01),
      fold(0.18),
      1,
      "flat",
    ),
    shape("knee-fold", sliver(cx - 0.06, 0.62, cx + 0.06, 0.62, 0.02, -0.01), fold(0.2), 1, "flat"),
    shape("strap-high", cuff(cx, 0.47, 0.42, 0.114), LEATHER, 2, "cylinder"),
    shape("strap-low", cuff(cx, 0.3, 0.25, 0.114), LEATHER, 2, "cylinder"),
    shape("strap-cross", sliver(cx - 0.09, 0.42, cx + 0.09, 0.3, 0.022, 0), LEATHER, 3, "flat"),
    shape("sole", cuff(cx, 0.1, 0.02, 0.17), LEATHER, 4, "cylinder"),
    shape("foot", discPath(cx, 0.09, 0.155), SKIN, 5, "dome"),
    shape("thong", sliver(cx - 0.11, 0.1, cx + 0.11, 0.1, 0.022, -0.02), LEATHER, 6, "flat"),
  ];
}

// ------------------------------------------------------------------- tabard

/**
 * The tabard: a short cone of cloth in the team's colour from the belt
 * to above the knee, a gold hem, a gold stripe down its front and a
 * fold at the hip. The same in every view, turned by the revolve.
 */
function tabard(): GeometryShape[] {
  const { hem, hemY, waist, waistY } = PARAGON_MEASURE;
  const skirt = join(
    path().move(-waist, waistY).done(),
    ringArc(0, waistY, waist, Math.PI, Math.PI * 2),
    path().line(hem, hemY).done(),
    ringArc(0, hemY, hem, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("cloth", skirt, cloth("team"), 0, "cylinder"),
    shape("stripe", tabardSliver(0, waistY - 0.02, 0, hemY + 0.04, 0.07, 0), GOLD, 1, "flat"),
    shape("hem-trim", cuff(0, hemY + 0.05, hemY - 0.01, hem - 0.004), GOLD, 2, "cylinder"),
    shape("hip-fold", tabardSliver(0.26, 0.98, 0.34, 0.68, 0.04, 0.02), fold(0.2), 3, "flat"),
    shape("hip-ridge", tabardSliver(-0.3, 0.96, -0.38, 0.7, 0.03, -0.02), ridge(0.14), 3, "flat"),
  ];
}

// -------------------------------------------------------------------- torso

/** The tunic, the belt and the cape over them are this deep for their width: turned, the block narrows. */
const TORSO_DEPTH = 0.72;
const TORSO_REVOLVE: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: TORSO_DEPTH };

/**
 * The torso: a tunic in the team's colour from the belt to the
 * shoulders, flaring evenly so the chest reads out and open, with a
 * bronze breastplate rimmed in gold over its centre, a gold ridge down
 * the plate, a gold gorget at the neck and a shade down one side. The
 * plate is narrower than the chest, so the team's colour shows past it
 * on both sides from the front and owns the back.
 */
function torso(): GeometryShape[] {
  const { waist, waistY, shoulder, shoulderY } = PARAGON_MEASURE;
  const top = shoulderY - 0.04;
  const tunic = join(
    path()
      .move(-waist, waistY - 0.02)
      .cubic(-0.5, 1.2, -shoulder, 1.4, -shoulder, top)
      .done(),
    ringArc(0, top, shoulder, Math.PI, Math.PI * 2),
    path()
      .cubic(shoulder, 1.4, 0.5, 1.2, waist, waistY - 0.02)
      .done(),
    ringArc(0, waistY - 0.02, waist, 0, Math.PI),
    CLOSE,
  );
  const plateR = chestRadius(1.5);
  return [
    shape("tunic", tunic, cloth("team"), 0, "cylinder"),
    shape("side-shade", chestSliver(0.42, 1.6, 0.3, 1.1, 0.07, 0.03), fold(0.2), 1, "flat"),
    shape("plate-rim", onPlate(-0.32, 0.32, 1.28, 1.68, plateR, 0.66), GOLD, 2, "flat"),
    shape("plate", onPlate(-0.29, 0.29, 1.31, 1.65, plateR, 0.66), BRONZE, 3, "flat"),
    shape("plate-ridge", chestSliver(0, 1.62, 0, 1.36, 0.05, 0), ridge(0.35), 4, "flat"),
    shape("plate-shade", chestSliver(0.2, 1.6, 0.18, 1.38, 0.05, 0.02), fold(0.18), 4, "flat"),
    shape("gorget", cuff(0, shoulderY + 0.1, shoulderY - 0.04, 0.26), GOLD, 5, "cylinder"),
  ];
}

/** The belt: a leather band at the waist with a gold buckle on its front. */
function belt(): GeometryShape[] {
  const { waist, waistY } = PARAGON_MEASURE;
  const buckle = onFront(0, waistY, waist + 0.01);
  return [
    shape("band", cuff(0, waistY + 0.06, waistY - 0.04, waist + 0.006), LEATHER, 0, "cylinder"),
    shape("buckle", discPath(buckle.x, buckle.y, 0.05), GOLD, 1, "dome"),
  ];
}

// --------------------------------------------------------------------- arms

/** An arm hangs round its own axis, through the hand; the shoulder cap rides on top. */
const ARM_AXIS = -0.62;
const ARM: Revolve = { axisX: ARM_AXIS, top: "closed", bottom: "open", depth: 1 };

/**
 * An arm at the figure's side: a small domed bronze shoulder cap rimmed
 * in gold, a bare upper arm, a bronze armguard banded in gold at the
 * elbow and a bare hand. Authored for the figure's right arm, screen
 * left; a mirroring transform gives the other.
 */
function arm(): GeometryShape[] {
  const { reach } = PARAGON_MEASURE;
  const cx = ARM_AXIS;
  // The cap sits inboard of the arm, over the shoulder: a rounded dome
  // whose outer edge is the widest the figure gets.
  const px = -(reach - 0.22);
  const cap = join(
    path()
      .move(px - 0.22, 1.62)
      .cubic(px - 0.22, 1.84, px - 0.12, 1.94, px, 1.94)
      .cubic(px + 0.12, 1.94, px + 0.22, 1.84, px + 0.22, 1.62)
      .done(),
    ringArc(px, 1.62, 0.22, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("upper-arm", cuff(cx, 1.7, 1.3, 0.1), SKIN, 0, "cylinder"),
    shape(
      "arm-shade",
      sliver(cx + 0.045, 1.62, cx + 0.05, 1.34, 0.025, 0.01),
      fold(0.14),
      1,
      "flat",
    ),
    shape("armguard", cuff(cx, 1.32, 0.98, 0.12), BRONZE, 2, "cylinder"),
    shape("armguard-band", cuff(cx, 1.33, 1.28, 0.124), GOLD, 3, "cylinder"),
    shape("armguard-cuff", cuff(cx, 1.02, 0.98, 0.124), GOLD, 3, "cylinder"),
    shape(
      "armguard-ridge",
      sliver(cx - 0.05, 1.26, cx - 0.05, 1.04, 0.03, 0),
      ridge(0.3),
      4,
      "flat",
    ),
    shape("cap-rim", cuff(px, 1.66, 1.6, 0.224), GOLD, 5, "cylinder"),
    shape("cap", cap, BRONZE, 6, "cylinder"),
    shape("cap-ridge", sliver(px - 0.14, 1.8, px - 0.02, 1.9, 0.04, -0.02), ridge(0.35), 7, "flat"),
    shape("hand", discPath(cx, 0.9, 0.09), SKIN, 8, "dome"),
  ];
}

// --------------------------------------------------------------------- head

/** The head turns about itself: a little deeper than it is wide. */
const HEAD: Revolve = { axisX: 0, top: "closed", bottom: "open", depth: 0.92 };

/**
 * The head: a bare brown face on a bare neck, the brow set, under a
 * bronze circlet round the crown with a gold stud at its front. Front
 * only: the revolve turns the head.
 */
function head(): GeometryShape[] {
  const { headR, headZ, shoulderY } = PARAGON_MEASURE;
  const face = onFront(0, headZ - 0.06, headR);
  const stud = onFront(0, headZ + 0.12, headR + 0.014);
  return [
    shape("neck", cuff(0, headZ - 0.1, shoulderY - 0.02, 0.1), SKIN, 0, "cylinder"),
    shape("ear-r", ellipsePath(-headR + 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("ear-l", ellipsePath(headR - 0.01, headZ - 0.05, 0.04, 0.07), SKIN, 1, "dome"),
    shape("skull", ellipsePath(0, headZ, headR, headR + 0.03), SKIN, 2, "dome"),
    shape(
      "jaw-shade",
      sliver(face.x - 0.1, face.y - 0.16, face.x + 0.1, face.y - 0.16, 0.03, -0.02),
      fold(0.2),
      3,
      "flat",
    ),
    shape("eye-r", ellipsePath(face.x - 0.09, face.y + 0.03, 0.03, 0.015), fold(0.7), 3, "flat"),
    shape("eye-l", ellipsePath(face.x + 0.09, face.y + 0.03, 0.03, 0.015), fold(0.7), 3, "flat"),
    shape(
      "brow-r",
      sliver(face.x - 0.13, face.y + 0.075, face.x - 0.05, face.y + 0.09, 0.015, 0.005),
      fold(0.4),
      3,
      "flat",
    ),
    shape(
      "brow-l",
      sliver(face.x + 0.05, face.y + 0.09, face.x + 0.13, face.y + 0.075, 0.015, 0.005),
      fold(0.4),
      3,
      "flat",
    ),
    shape(
      "mouth",
      sliver(face.x - 0.04, face.y - 0.1, face.x + 0.04, face.y - 0.1, 0.02, 0),
      fold(0.4),
      3,
      "flat",
    ),
    shape("circlet", cuff(0, headZ + 0.16, headZ + 0.08, headR + 0.012), BRONZE, 4, "cylinder"),
    shape("stud", discPath(stud.x, stud.y, 0.035), GOLD, 5, "dome"),
  ];
}

// -------------------------------------------------------------------- crest

/** The plume's socket on the crown, and where the wings spring from the temples. */
const CREST = { socket: 2.3, wingZ: 2.18 } as const;

/**
 * The crest from the front: a cream plume rising from a gold socket on
 * the crown to `crestTop`, narrow seen end-on, and a gold wing
 * sweeping out and up from each temple, feathered with two dark lines.
 * The wings are the widest the head gets and the plume the tallest.
 */
function crestFront(): GeometryShape[] {
  const { crestTop } = PARAGON_MEASURE;
  const { socket, wingZ } = CREST;
  const plume = path()
    .move(-0.065, socket)
    .cubic(-0.075, socket + 0.2, -0.07, crestTop - 0.1, 0, crestTop)
    .cubic(0.07, crestTop - 0.1, 0.075, socket + 0.2, 0.065, socket)
    .close()
    .done();
  const wing = (s: number): PathCommand[] =>
    path()
      .move(s * 0.17, wingZ)
      .cubic(s * 0.3, wingZ + 0.02, s * 0.4, wingZ + 0.18, s * 0.44, wingZ + 0.4)
      .cubic(s * 0.36, wingZ + 0.32, s * 0.3, wingZ + 0.24, s * 0.2, wingZ + 0.12)
      .close()
      .done();
  const feathers = (s: number): GeometryShape[] => [
    shape(
      `feather-a${s < 0 ? "-r" : "-l"}`,
      sliver(s * 0.24, wingZ + 0.06, s * 0.38, wingZ + 0.3, 0.012, 0),
      fold(0.4),
      4,
      "flat",
    ),
    shape(
      `feather-b${s < 0 ? "-r" : "-l"}`,
      sliver(s * 0.3, wingZ + 0.04, s * 0.42, wingZ + 0.22, 0.012, 0),
      fold(0.4),
      4,
      "flat",
    ),
  ];
  return [
    shape("wing-r", wing(-1), GOLD, 0, "flat"),
    shape("wing-l", wing(1), GOLD, 0, "flat"),
    shape("socket", cuff(0, socket + 0.06, socket - 0.04, 0.085), GOLD, 1, "cylinder"),
    shape("plume", plume, cloth("lining"), 2, "cylinder"),
    shape(
      "plume-shade",
      sliver(0.03, socket + 0.08, 0.02, crestTop - 0.14, 0.02, 0.01),
      fold(0.2),
      3,
      "flat",
    ),
    ...feathers(-1),
    ...feathers(1),
  ];
}

/**
 * The crest from the figure's right side: the plume runs front to back
 * over the crown, from the brow over to the nape, its top at
 * `crestTop`, and the near wing sweeps back and up from the temple.
 * Forward is `+x` here, as the camera sees it.
 */
function crestSide(): GeometryShape[] {
  const { crestTop } = PARAGON_MEASURE;
  const { socket, wingZ } = CREST;
  const plume = path()
    .move(0.2, socket - 0.02)
    .cubic(0.22, socket + 0.22, 0.12, crestTop, -0.04, crestTop)
    .cubic(-0.2, crestTop, -0.32, socket + 0.26, -0.36, socket + 0.04)
    .line(-0.28, socket)
    .cubic(-0.22, socket + 0.18, -0.14, socket + 0.3, -0.04, socket + 0.3)
    .cubic(0.06, socket + 0.3, 0.12, socket + 0.14, 0.12, socket - 0.02)
    .close()
    .done();
  const wing = path()
    .move(0.02, wingZ)
    .cubic(-0.1, wingZ + 0.02, -0.3, wingZ + 0.14, -0.44, wingZ + 0.36)
    .cubic(-0.32, wingZ + 0.3, -0.2, wingZ + 0.22, -0.08, wingZ + 0.12)
    .close()
    .done();
  return [
    shape("wing", wing, GOLD, 0, "flat"),
    shape(
      "feather-a",
      sliver(-0.12, wingZ + 0.06, -0.36, wingZ + 0.26, 0.012, 0),
      fold(0.4),
      1,
      "flat",
    ),
    shape(
      "feather-b",
      sliver(-0.18, wingZ + 0.03, -0.4, wingZ + 0.18, 0.012, 0),
      fold(0.4),
      1,
      "flat",
    ),
    shape("socket", cuff(0, socket + 0.06, socket - 0.04, 0.085), GOLD, 2, "cylinder"),
    shape("plume", plume, cloth("lining"), 3, "cylinder"),
    shape(
      "plume-shade",
      sliver(0.1, socket + 0.1, -0.2, socket + 0.3, 0.02, 0.02),
      fold(0.2),
      4,
      "flat",
    ),
  ];
}

// -------------------------------------------------------------------- spear

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/**
 * The spear, upright in the right hand (screen left in the front view):
 * a dark shaft from a gold butt cap below the hand to a gold collar, a
 * leather grip through the hand, and a leaf-shaped pale head to its tip
 * at `spearTip`. Authored about the hand at (`cx`, 0.92), the weapon
 * grip.
 */
function spear(cx: number): GeometryShape[] {
  const { spearTip } = PARAGON_MEASURE;
  const hand = 0.92;
  const butt = 0.3;
  const collar = spearTip - 0.4;
  const shaft = path()
    .move(cx - 0.03, butt)
    .line(cx + 0.03, butt)
    .line(cx + 0.03, collar)
    .line(cx - 0.03, collar)
    .close()
    .done();
  const blade = path()
    .move(cx - 0.02, collar - 0.02)
    .cubic(cx - 0.1, collar + 0.1, cx - 0.08, spearTip - 0.14, cx, spearTip)
    .cubic(cx + 0.08, spearTip - 0.14, cx + 0.1, collar + 0.1, cx + 0.02, collar - 0.02)
    .close()
    .done();
  return [
    shape("shaft", shaft, { material: "wood", tone: "wood" }, 0, "cylinder"),
    shape("grip", cuff(cx, hand + 0.12, hand - 0.14, 0.036), LEATHER, 1, "cylinder"),
    shape("butt", cuff(cx, butt + 0.06, butt - 0.02, 0.036), GOLD, 2, "cylinder"),
    shape("blade", blade, STEEL, 3, "cylinder"),
    shape(
      "blade-ridge",
      sliver(cx, collar + 0.06, cx, spearTip - 0.1, 0.02, 0),
      ridge(0.3),
      4,
      "flat",
    ),
    shape("collar", cuff(cx, collar + 0.04, collar - 0.06, 0.05), GOLD, 5, "cylinder"),
  ];
}

/** The spear in the near hand of the side view: forward of the hip and lower. */
function sideSpear(): GeometryShape[] {
  return moved(spear(0.16), 0, -NEAR_ARM);
}

// ------------------------------------------------------------------- shield

/**
 * The Warrior's shield (`warrior.ts`), pixel for pixel: a heater on the
 * left forearm. It is authored about the Warrior's hand at `x` 0.72 and
 * moved to this figure's by `SHIELD_SHIFT`, so that the move into the
 * library (the developer's half of #5178) can take a hand position and
 * leave both figures' pixels as they are.
 */
function heater(x0: number, x1: number, top: number, point: number, inset: number): PathCommand[] {
  const l = x0 + inset;
  const r = x1 - inset;
  const t = top - inset;
  const p = point + inset * 1.4;
  const cx = (x0 + x1) / 2;
  return path()
    .move(l, t)
    .line(r, t)
    .cubic(r, t - 0.42, cx + 0.26, p + 0.18, cx, p)
    .cubic(cx - 0.26, p + 0.18, l, t - 0.42, l, t)
    .close()
    .done();
}

const SHIELD = { x0: 0.4, x1: 1.16, top: 1.72, point: 0.86 } as const;
/** From the Warrior's left hand at `x` 0.72 to this figure's. */
const SHIELD_SHIFT = -ARM_AXIS - 0.72;

/** The shield facing the camera: a steel rim round a face in the team's colour, a steel boss, a gold chevron. */
function shieldFront(): GeometryShape[] {
  const { x0, x1, top, point } = SHIELD;
  const cx = (x0 + x1) / 2;
  const bossZ = 1.34;
  const chevron = path()
    .move(x0 + 0.1, top - 0.12)
    .line(cx, top - 0.3)
    .line(x1 - 0.1, top - 0.12)
    .line(x1 - 0.1, top - 0.2)
    .line(cx, top - 0.38)
    .line(x0 + 0.1, top - 0.2)
    .close()
    .done();
  return moved(
    [
      shape("rim", heater(x0, x1, top, point, 0), STEEL, 0, "flat"),
      shape("face", heater(x0, x1, top, point, 0.06), cloth("team"), 1, "flat"),
      shape("chevron", chevron, GOLD, 2, "flat"),
      shape("boss", discPath(cx, bossZ, 0.11), STEEL, 3, "dome"),
    ],
    SHIELD_SHIFT,
    0,
  );
}

/** The shield from behind: its steel back with the leather strap the forearm goes through. */
function shieldBack(): GeometryShape[] {
  const { x0, x1, top, point } = SHIELD;
  const strap = path()
    .move(x0 + 0.14, 1.42)
    .line(x1 - 0.14, 1.42)
    .line(x1 - 0.14, 1.22)
    .line(x0 + 0.14, 1.22)
    .close()
    .done();
  return rear(
    moved(
      [
        shape("back", heater(x0, x1, top, point, 0), STEEL, 0, "flat"),
        shape("back-shade", heater(x0, x1, top, point, 0.06), fold(0.18), 1, "flat"),
        shape("strap", strap, LEATHER, 2, "cylinder"),
      ],
      SHIELD_SHIFT,
      0,
    ),
  );
}

/** The shield from the figure's right side: on the far arm, only its steel edge forward of the hip. */
function sideShield(): GeometryShape[] {
  const { top, point } = SHIELD;
  const edge = path()
    .move(0.12, top)
    .line(0.2, top)
    .line(0.2, point + 0.3)
    .line(0.16, point)
    .line(0.12, point + 0.3)
    .close()
    .done();
  return moved([shape("edge", edge, STEEL, 0, "cylinder")], 0, NEAR_ARM);
}

// --------------------------------------------------------------------- cape

/** The worn cape: from the shoulders to just outside the tabard's hem, above the knees. */
const CAPE_CUT: CapeCut = {
  shoulderY: PARAGON_MEASURE.shoulderY,
  waist: PARAGON_MEASURE.waist,
  waistY: PARAGON_MEASURE.waistY,
  top: 0.5,
  flare: 0.6,
  hem: { r: 0.6, z: 0.4, sag: 0.05 },
};

// --------------------------------------------------------------- definition

/**
 * The body's anchors, `x` towards the figure's left. The spear hand is
 * its right, screen left when it faces the camera; the shield is on
 * the left forearm. The hands sit 0.16 forward, as the Dervish's.
 */
const ATTACHMENTS: readonly AttachmentDefinition[] = [
  { anchor: "waist", at: { x: 0, y: 0, z: PARAGON_MEASURE.waistY } },
  { anchor: "hip-l", at: { x: PARAGON_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "hip-r", at: { x: -PARAGON_MEASURE.stance, y: 0, z: 1.0 } },
  { anchor: "foot-l", at: { x: PARAGON_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "foot-r", at: { x: -PARAGON_MEASURE.stance, y: 0, z: 0 } },
  { anchor: "neck", at: { x: 0, y: 0, z: 1.8 }, parent: "waist" },
  { anchor: "head-centre", at: { x: 0, y: 0, z: PARAGON_MEASURE.headZ }, parent: "neck" },
  { anchor: "back", at: { x: 0, y: -0.28, z: 1.66 }, parent: "neck" },
  { anchor: "shoulder-l", at: { x: 0.56, y: 0, z: 1.72 }, parent: "neck" },
  { anchor: "shoulder-r", at: { x: -0.56, y: 0, z: 1.72 }, parent: "neck" },
  { anchor: "elbow-l", at: { x: -ARM_AXIS, y: 0, z: 1.3 }, parent: "shoulder-l" },
  { anchor: "elbow-r", at: { x: ARM_AXIS, y: 0, z: 1.3 }, parent: "shoulder-r" },
  { anchor: "hand-l", at: { x: -ARM_AXIS, y: 0.16, z: 1.05 }, parent: "elbow-l" },
  { anchor: "hand-r", at: { x: ARM_AXIS, y: 0.16, z: 1.05 }, parent: "elbow-r" },
  { anchor: "weapon-grip", at: { x: ARM_AXIS, y: 0.16, z: 1.05 }, parent: "hand-r" },
  { anchor: "offhand-grip", at: { x: -ARM_AXIS, y: 0.16, z: 1.05 }, parent: "hand-l" },
];

const LYING_LIFT = 0.32;

const PARAGON_RIG = rig("Paragon", ATTACHMENTS, LYING_LIFT);

const { rest, nearest, turning, onScreen, follow, perView, lyingBody, offsets, posedBody } =
  PARAGON_RIG;

/** The views whose drawing is the side's or the rear's. */
const SIDE_VIEWS: readonly RigViewId[] = ["h067", "h090", "h112"];
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

/**
 * The shield faces the way the figure does: turned, it foreshortens to
 * the cosine of the heading. Edge-on from the side, it is its own
 * drawing. From behind, it hangs behind the arm and the body.
 */
const SHIELD_TURN: Readonly<Record<string, Omit<Transform, "mirror" | "directional">>> =
  Object.fromEntries(
    RIG_VIEWS.map((view) => {
      const heading = rigHeading(view);
      const facing = Math.abs(Math.cos((heading * Math.PI) / 180));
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
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.84),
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
    id: "leg-r",
    slot: "legs",
    geometry: { h000: leg() },
    revolve: LEG,
    material: material(cloth("lining")),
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
    material: material(cloth("lining")),
    anchor: "hip-r",
    depth: 0,
    layer: "legs",
    transform: { mirror: true },
  },
  {
    id: "tabard",
    slot: "tunic",
    geometry: { h000: tabard() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: 1 },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 1,
    layer: "legs",
  },
  {
    id: "torso",
    slot: "torso",
    geometry: { h000: torso() },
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
    material: material(LEATHER),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "arm-r",
    slot: "arms",
    geometry: { h000: arm() },
    revolve: ARM,
    material: material(SKIN),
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
    material: material(SKIN),
    anchor: "shoulder-r",
    depth: 0,
    layer: "arms",
    transform: { mirror: true },
  },
  {
    id: "head",
    slot: "head-shape",
    geometry: { h000: head() },
    revolve: HEAD,
    material: material(SKIN),
    anchor: "neck",
    depth: 0,
    layer: "head",
  },
  {
    id: "crest",
    slot: "helmet",
    geometry: nearest(crestFront(), crestSide(), rear(crestFront())),
    material: material(GOLD),
    anchor: "neck",
    depth: 0,
    layer: "front-head-covering",
  },
  {
    id: "spear",
    slot: "main-weapon",
    weapon: "spear",
    geometry: turning(spear(ARM_AXIS), sideSpear()),
    material: material({ material: "wood", tone: "wood" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  },
  {
    id: "shield",
    slot: "off-hand",
    offhand: "shield",
    geometry: nearest(shieldFront(), sideShield(), shieldBack()),
    material: material(STEEL),
    anchor: "offhand-grip",
    depth: 1,
    layer: "weapon",
    transform: { directional: SHIELD_TURN },
  },
];

// -------------------------------------------------------------------- poses

/** How a pose moves the body (#4999), in the body's frame, and the spear with it. */
interface Motion extends JointMotion {
  /**
   * The spear's tilt on the hand, degrees: positive leans its tip across
   * the body in the front and rear views and forward in the side's,
   * negative out and back. A tilt past 90° either way would swing the
   * long way round at the rear quarters (`acrossTurn`); the spear is too
   * long for that in this frame, so no pose asks for one.
   */
  readonly tilt: number;
  /** The side view's tilt when it is not `tilt`. */
  readonly sideTilt?: number;
}

/**
 * `across` for an angle: the rig's lerp runs numerically from the side
 * value to the rear's, and those two have opposite signs for a held
 * item, so a large tilt would swing the long way round through
 * horizontal in between (the Ritualist's lesson, #5176). This turns
 * each step the short way round instead.
 */
function acrossTurn(heading: number, front: number, side: number, back: number): number {
  const turn = (from: number, to: number, t: number) => {
    const d = ((((to - from) % 360) + 540) % 360) - 180;
    return from + d * t;
  };
  return heading <= 90 ? turn(front, side, heading / 90) : turn(side, back, (heading - 90) / 90);
}

const HANG: Swing = { forward: 0, out: 0 };
const STILL: Motion = { bob: 0, breath: 0, lean: 0, armR: HANG, armL: HANG, step: 0, tilt: 0 };

/**
 * The standing poses. The idle is upright, chest forward, the spear
 * upright beside the body and the shield on the arm. A contact is a
 * light stride: the arms swing a little against the feet, the spear
 * stays near upright. A cast is a shout: the spear arm thrown up and
 * out, the shield arm forward, the chest out. The attack pair (#4920)
 * is a thrust and a throw, not a swing: `attack-a` is an overhand
 * thrust, the spear hand raised and brought forward with the tip
 * leaning forward over the shield brought up before the body;
 * `attack-b` is the throw's wind-up, the spear hand drawn back and up
 * beside the head with the tip cocked back, the body leaning into the
 * throw to come. The spear stays in the hand: the figure never shows a
 * thrown one.
 */
const MOTIONS: Readonly<Record<Exclude<RigPoseId, "lying">, Motion>> = {
  stand: STILL,
  "breath-a": { ...STILL, breath: 0.015 },
  "breath-b": { ...STILL, breath: 0.03 },
  "contact-a": {
    ...STILL,
    bob: -0.03,
    armR: { forward: 14, out: 2 },
    armL: { forward: -10, out: 2 },
    step: 0.24,
    tilt: 4,
  },
  "pass-a": {
    ...STILL,
    bob: 0.04,
    armR: { forward: 4, out: 2 },
    armL: { forward: -3, out: 2 },
    step: 0.06,
    tilt: 1,
  },
  "contact-b": {
    ...STILL,
    bob: -0.03,
    armR: { forward: -14, out: 2 },
    armL: { forward: 10, out: 2 },
    step: -0.24,
    tilt: -4,
  },
  "pass-b": {
    ...STILL,
    bob: 0.04,
    armR: { forward: -4, out: 2 },
    armL: { forward: 3, out: 2 },
    step: -0.06,
    tilt: -1,
  },
  cast: {
    ...STILL,
    lean: -5,
    armR: { forward: 10, out: 14, bend: 22 },
    armL: { forward: 20, out: 6 },
    tilt: 26,
    sideTilt: 30,
  },
  "attack-a": {
    ...STILL,
    bob: 0.02,
    lean: -4,
    armR: { forward: 26, out: 8, bend: 6 },
    armL: { forward: 34, out: 4 },
    step: 0.14,
    tilt: 36,
    sideTilt: 30,
  },
  "attack-b": {
    ...STILL,
    bob: -0.02,
    lean: 10,
    armR: { forward: -30, out: 10, bend: 50 },
    armL: { forward: 18, out: 0 },
    step: -0.2,
    tilt: 35,
    sideTilt: -40,
  },
};

/** The view whose art the lying body draws in every view: on its back, its front faces up. */
const LYING_DRAWN: RigViewId = "h000";

/**
 * A pose as anchors and transforms: the joints move the anchors, and
 * each part follows the segment it lies along. The torso, belt and cape
 * follow the waist to the neck, the tabard turns with them, the head
 * and the crest the neck to the head, an arm its shoulder to its hand,
 * a leg its hip to its foot, the spear the hand that grips it and the
 * shield the forearm it is strapped to.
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
  const capeCollapse = id === "lying" ? PARAGON_MEASURE.shoulder / capeReach : 1;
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
      tabard: perView((view) => ({ rotate: along(view, "waist", "neck").rotate })),
      torso: perView(chest),
      belt: perView((view) => along(view, "waist", "neck")),
      cape: perView((view) => {
        const { scale, rotate } = along(view, "waist", "neck");
        return { scale: { x: scale.x * capeCollapse, y: scale.y }, rotate };
      }),
      head: perView((view) => along(view, "neck", "head-centre")),
      crest: perView((view) => along(view, "neck", "head-centre")),
      "arm-r": perView((view) => along(view, "shoulder-r", "hand-r")),
      "arm-l": perView((view) => along(view, "shoulder-l", "hand-l")),
      // The wrist holds the spear as the arm moves. Lying, it lies
      // alongside the body on its far side, wherever the hand fell.
      spear: perView((view) => {
        if (id !== "lying") {
          return {
            rotate: acrossTurn(rigHeading(view), -m.tilt, -(m.sideTilt ?? m.tilt), m.tilt),
          };
        }
        const axis = onScreen(at(view, "waist"), view).y;
        const off = onScreen(at(view, "hand-r"), view).y - axis;
        return {
          rotate: along(view, "waist", "neck").rotate + 180,
          translate: { x: 0, y: Math.abs(off) - off },
        };
      }),
      // Strapped to the forearm, it lies down with the body (#5013), drawn
      // in over the chest, so the fallen figure is no taller than its body.
      ...(id === "lying"
        ? {
            shield: perView((view) => {
              const axis = onScreen(at(view, "waist"), view).y;
              const off = onScreen(at(view, "hand-l"), view).y - axis;
              return {
                rotate: along(view, "waist", "neck").rotate,
                translate: { x: 0, y: -off },
              };
            }),
          }
        : {}),
    },
  };
}

/** The Paragon as a character definition: `assemble` draws it in a view and pose. */
export const PARAGON: CharacterDefinition = defineCharacter({
  id: "paragon",
  // The Dervish's frame (68×88, feet at 34/68): the crest, the upright
  // spear and the shield's edge stay inside it, see
  // `4920-attack-poses.mjs --character paragon` for the margins.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: ATTACHMENTS,
  poses: RIG_POSES.map(pose),
  capeStates: capeStates(PARAGON_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: PARAGON_TONES,
});
