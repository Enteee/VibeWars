/**
 * The Priest as authored vector geometry (#5193, epic #4910 Phase 7):
 * the third creature drawn by the new pipeline, the NPC of Priest
 * Annihilation (`match/priest.ts`, look `priest`).
 *
 * It wears the Monk's robe (`../components/robe.ts`) let down to the
 * ground, all in pale undyed linen: no team colour anywhere on it, its
 * trim a shade lighter than the cloth. A brown rope is knotted at its
 * waist, its two ends hanging; a deep hood is drawn up over its head,
 * the face lit inside it. It holds a tall staff upright
 * (`../components/held.ts`), a gold orb at its head. Pale cloth, hood,
 * rope and staff: it reads as a priest, never as a player Monk, who
 * goes bareheaded in a team sash with a wand and a focus.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913) on
 * the Dervish's rig (`../components/rig.ts`). A creature bakes only its
 * stand and its two stride contacts, at its own drawn radius
 * (`CREATURE_DRAWN_RADIUS.priest`). The robe hides the feet, so a stride
 * shows in the hem's swing and the staff's sway.
 */
import { ringArc } from "../../camera.js";
import { ellipsePath, path, type PathCommand } from "../../vector/path.js";
import { staffComponent } from "../components/held.js";
import { rig, RIG_POSES, RIG_VIEWS, rigHeading } from "../components/rig.js";
import {
  ON_ROBE_CHEST,
  ROBE_ATTACHMENTS,
  ROBE_HANDS,
  ROBE_LYING_LIFT,
  ROBE_MEASURE,
  ROBE_TORSO_DEPTH,
  robeParts,
  robePose,
} from "../components/robe.js";
import {
  CLOSE,
  cloth,
  cuff,
  fold,
  join,
  materialTable,
  onFront,
  rear,
  ridge,
  sliver,
} from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPalette,
  type GeometryShape,
} from "../definition.js";

/**
 * The Priest's own colours, the legacy priest's (`stack-beasts.ts`):
 * `cloth` the robe's and the hood's undyed linen, which a creature's
 * `team` tone takes (`creatureTones`, no side's colour); `lining` the
 * paler trim and the hood's inner edge; `leather` the rope; `wood` the
 * staff; `accent` the orb's gold and `magic` its glint.
 */
export const PRIEST_TONES: CharacterPalette = {
  cloth: "#c8bfa8",
  lining: "#d9d2c0",
  accent: "#c9a227",
  skin: "#b89a84",
  steel: "#9aa0a8",
  wood: "#6a4a2c",
  leather: "#8a6a3a",
  bone: "#e8dcc0",
  magic: "#f6e7a0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The orb's centre, stand pose: at the hood's height, beside the head, clear of the badge over it. */
const ORB = 2.2;

/** Twice the Monk's walk: a robe to the ground hides the legs, so the hem and the staff tell the stride. */
const PRIEST_STRIDE = 2;

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The robe to the ground, its trim the paler lining. */
const ROBE = robeParts(TABLE, { hemZ: 0.04, trim: "lining" });

const PRIEST_RIG = rig("Priest", ROBE_ATTACHMENTS, ROBE_LYING_LIFT);
const { nearest } = PRIEST_RIG;

// --------------------------------------------------------------------- rope

const ROPE = { material: "leather", tone: "leather" } as const;

/** The rope round the waist: a thin cord, its rings dipping at the front. */
function ropeBand(): GeometryShape[] {
  const { waist, waistY } = ROBE_MEASURE;
  const band = join(
    path()
      .move(-waist - 0.03, waistY + 0.03)
      .done(),
    ringArc(0, waistY + 0.03, waist + 0.03, Math.PI, 0),
    path()
      .line(waist + 0.035, waistY - 0.04)
      .done(),
    ringArc(0, waistY - 0.04, waist + 0.035, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("cord", band, ROPE, 0, "cylinder"),
    shape(
      "cord-light",
      cuff(0, waistY + 0.02, waistY + 0.005, waist + 0.04),
      ridge(0.2),
      1,
      "flat",
    ),
  ];
}

/**
 * The rope's knot at the front, a little to the figure's left, and its
 * two ends hanging to mid-thigh, each with a knot at its tip. Front
 * only: from the side the band shows, from behind nothing of it.
 */
function ropeEnds(): GeometryShape[] {
  const { waist, waistY } = ROBE_MEASURE;
  const knot = onFront(0.12, waistY, waist + 0.05);
  const end = (dx: number, len: number, sway: number): PathCommand[] =>
    sliver(knot.x + dx, knot.y - 0.02, knot.x + dx + sway, knot.y - len, 0.035, sway / 2);
  return [
    shape("end-a", end(-0.03, 0.42, -0.04), ROPE, 0, "cylinder"),
    shape("end-b", end(0.03, 0.34, 0.03), ROPE, 1, "cylinder"),
    shape("tip-a", ellipsePath(knot.x - 0.07, knot.y - 0.42, 0.035, 0.03), ROPE, 2, "dome"),
    shape("tip-b", ellipsePath(knot.x + 0.06, knot.y - 0.34, 0.035, 0.03), ROPE, 2, "dome"),
    shape("knot", ellipsePath(knot.x, knot.y, 0.06, 0.045), ROPE, 3, "dome"),
  ];
}

// --------------------------------------------------------------------- hood

/** The hood's crown over the head, its sides at the shoulders, and the face's opening. */
const HOOD = {
  crown: ROBE_MEASURE.headZ + 0.36,
  side: ROBE_MEASURE.headR + 0.11,
  foot: ROBE_MEASURE.shoulderY - 0.06,
  face: { r: 0.21, z: ROBE_MEASURE.headZ - 0.04 },
} as const;

const LINEN = cloth("cloth");

/** The hood's outer shell from the front or behind: a soft point at the crown, falling to the shoulders. */
function shell(): PathCommand[] {
  const { crown, side, foot } = HOOD;
  return path()
    .move(-side - 0.12, foot)
    .cubic(-side - 0.02, foot + 0.3, -side - 0.02, crown - 0.18, -0.06, crown - 0.02)
    .cubic(-0.02, crown + 0.02, 0.02, crown + 0.02, 0.06, crown - 0.02)
    .cubic(side + 0.02, crown - 0.18, side + 0.02, foot + 0.3, side + 0.12, foot)
    .cubic(side * 0.5, foot - 0.04, -side * 0.5, foot - 0.04, -side - 0.12, foot)
    .close()
    .done();
}

/**
 * The hood from the front: the shell with the face's oval cut out of it,
 * the head drawn through it, a pale edge round the opening and a
 * shadow under its brow. The face stays lit: the shadow is thin.
 */
function hoodFront(): GeometryShape[] {
  const { crown, side, foot, face } = HOOD;
  const opening = join(
    path()
      .move(-side - 0.12, foot)
      .cubic(-side - 0.02, foot + 0.3, -side - 0.02, crown - 0.18, -0.06, crown - 0.02)
      .cubic(-0.02, crown + 0.02, 0.02, crown + 0.02, 0.06, crown - 0.02)
      .cubic(side + 0.02, crown - 0.18, side + 0.02, foot + 0.3, side + 0.12, foot)
      .line(face.r * 0.7, foot + 0.02)
      .cubic(face.r + 0.02, face.z - 0.16, face.r + 0.02, face.z + 0.1, 0, face.z + face.r + 0.04)
      .cubic(
        -face.r - 0.02,
        face.z + 0.1,
        -face.r - 0.02,
        face.z - 0.16,
        -face.r * 0.7,
        foot + 0.02,
      )
      .done(),
    CLOSE,
  );
  return [
    shape("shell", opening, LINEN, 0, "cylinder"),
    shape(
      "edge",
      sliver(-face.r - 0.01, face.z - 0.06, face.r + 0.01, face.z - 0.06, 0.04, face.r + 0.1),
      cloth("lining"),
      1,
      "flat",
    ),
    shape(
      "brow-shade",
      sliver(-face.r * 0.8, face.z + 0.1, face.r * 0.8, face.z + 0.1, 0.035, 0.08),
      fold(0.22),
      2,
      "flat",
    ),
    shape(
      "fold-l",
      sliver(-side + 0.02, foot + 0.1, -side + 0.06, crown - 0.2, 0.04, -0.02),
      fold(0.18),
      2,
      "flat",
    ),
    shape(
      "crown-light",
      sliver(-0.16, crown - 0.12, 0.02, crown - 0.04, 0.04, 0.02),
      ridge(0.25),
      3,
      "flat",
    ),
  ];
}

/**
 * The hood from the figure's right side: drawn up over the crown, the
 * brim out over the brow, the back falling to the nape and the
 * shoulders. Forward is `+x` here, as the camera sees it: the face shows
 * in front of the brim.
 */
function hoodSide(): GeometryShape[] {
  const { crown, foot, face } = HOOD;
  const { headR } = ROBE_MEASURE;
  const profile = path()
    .move(headR - 0.02, face.z + 0.14)
    .cubic(headR, crown - 0.08, 0.06, crown + 0.01, -0.1, crown - 0.02)
    .cubic(-headR - 0.12, crown - 0.1, -headR - 0.14, foot + 0.24, -headR - 0.06, foot)
    .line(0.1, foot)
    .cubic(0.12, face.z - 0.16, headR - 0.12, face.z + 0.02, headR - 0.02, face.z + 0.14)
    .close()
    .done();
  return [
    shape("shell", profile, LINEN, 0, "cylinder"),
    shape(
      "brim",
      sliver(headR - 0.04, face.z + 0.14, 0.1, face.z - 0.16, 0.04, 0.03),
      cloth("lining"),
      1,
      "flat",
    ),
    shape(
      "back-fold",
      sliver(-0.12, crown - 0.08, -headR - 0.04, foot + 0.12, 0.04, -0.04),
      fold(0.2),
      2,
      "flat",
    ),
  ];
}

/** The hood from behind: the whole shell, a seam down its back. */
function hoodBack(): GeometryShape[] {
  const { crown, foot } = HOOD;
  return [
    shape("shell", shell(), LINEN, 0, "cylinder"),
    shape("seam", sliver(0, crown - 0.04, 0, foot + 0.08, 0.025, 0), fold(0.2), 1, "flat"),
  ];
}

// --------------------------------------------------------------- definition

const COMPONENTS: readonly CharacterComponent[] = [
  ...ROBE.feet,
  ROBE.robe,
  ROBE.torso,
  {
    id: "rope",
    slot: "belt",
    geometry: { h000: ropeBand() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: ROBE_TORSO_DEPTH },
    material: material(ROPE),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "rope-ends",
    slot: "belt",
    geometry: { h000: ropeEnds(), h022: ropeEnds(), h045: ropeEnds() },
    material: material(ROPE),
    anchor: "waist",
    depth: 0,
    layer: "front-clothing",
    transform: ON_ROBE_CHEST,
  },
  ...ROBE.arms,
  ROBE.head,
  {
    id: "hood",
    slot: "hood",
    geometry: nearest(hoodFront(), hoodSide(), rear(hoodBack())),
    material: material(LINEN),
    anchor: "neck",
    depth: 1,
    layer: "front-head-covering",
  },
  staffComponent(TABLE, PRIEST_RIG, { handX: ROBE_HANDS.handX, orb: ORB }),
];

/** The Priest as a character definition: `assemble` draws it in a view and pose. */
export const PRIEST: CharacterDefinition = defineCharacter({
  id: "priest",
  // The frame cut to what it paints (a body's is 68×88, feet at 34/68),
  // which the atlas scales to the priest's drawn radius: the staff's
  // swing, the orb and the robe's hem stay inside it.
  bounds: { width: 54, height: 66, feetX: 27, feetY: 55 },
  alpha: 1,
  components: COMPONENTS,
  materials: materials(),
  attachments: ROBE_ATTACHMENTS,
  poses: RIG_POSES.map(
    robePose(PRIEST_RIG, {
      stride: PRIEST_STRIDE,
      chest: [],
      waist: ["rope", "rope-ends"],
      head: ["hood"],
      held: [{ id: "staff", hand: "hand-r", tilt: 1 }],
    }),
  ),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: PRIEST_TONES,
});
