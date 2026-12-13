/**
 * The Warrior as authored vector geometry (#5035, tracker #4922, epic
 * #4910): the second profession drawn by the new pipeline in a match,
 * after the Dervish (#4919), every part a designed outline over a
 * material fill the renderer lights from the upper left.
 *
 * Shape language (docs/art/character-2/poc/design.md): a block with a
 * head and a shield. Square shoulders under heavy domed pauldrons, a
 * plate cuirass in the team's colour over short tassets, two greaved
 * legs in boots standing close, a closed helm with a visor slit and a
 * nasal, steel vambraces and gauntlets. The widest profession at the
 * shoulders and the narrowest at the feet, the opposite of the
 * Dervish's bell. The signature loadout bakes in: a sword upright in the
 * right hand and a heater shield on the left forearm, which reads as the
 * figure's silhouette from the front and the left. No cape of its own;
 * a worn cape hangs from its back as the Dervish's does.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913):
 * components on the body's anchors, each authored as the camera sees it
 * at the drawn headings at rest, and poses that move anchors and
 * transform components. The rig that poses it is the Dervish's,
 * `../components/rig.ts`. The plate is the library's,
 * `../components/plate.ts`, worn by the Guard too; the heater shield is
 * `../components/held.ts`'s.
 */
import { project } from "../../camera.js";
import { path } from "../../vector/path.js";
import { capeStates, sideWornCape, wornCape, type CapeCut } from "../components/garments.js";
import { shieldComponent, type ShieldCut } from "../components/held.js";
import {
  PLATE_ARM_AXIS,
  PLATE_ATTACHMENTS,
  PLATE_LYING_LIFT,
  PLATE_MEASURE,
  plateComponents,
  platePose,
} from "../components/plate.js";
import { rig, RIG_POSES, RIG_VIEWS, rigHeading, type RigViewId } from "../components/rig.js";
import { cloth, fold, materialTable, moved, rear, sliver } from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type GeometryShape,
  type CharacterPalette,
} from "../definition.js";
import { discPath } from "../geometry.js";

/**
 * The Warrior's own colours. `cloth` is the legacy Warrior's dark grey
 * (`profession-outfits.ts`), the padding under the plate; `accent` is
 * the gold trim of `visual-style.md`'s plate, which a secondary
 * profession's accent replaces (#4919). `team` comes from the side.
 */
export const WARRIOR_TONES: CharacterPalette = {
  cloth: "#4a4e58",
  lining: "#262830",
  accent: "#c9a227",
  skin: "#b89a84",
  steel: "#c4ccd6",
  wood: "#4a3220",
  leather: "#3a2a20",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The figure's measurements, in body radii: the plate's, and its sword. */
export const WARRIOR_MEASURE = {
  ...PLATE_MEASURE,
  /** The sword's tip, stand pose. */
  bladeY: 2.72,
} as const;

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

// -------------------------------------------------------------------- sword

/** How far the side view's near arm drops: it hangs `0.4` towards the camera. */
const NEAR_ARM = -project({ x: 0, y: 0.4, z: 0 }).y;

/**
 * The sword, upright in the right hand (screen left in the front view):
 * a leather grip through the gauntlet, a steel pommel below it, a
 * crossguard, and a straight blade with a fuller to its tip at
 * `bladeY`. Authored about the hand at (`cx`, 0.92), the weapon grip;
 * `guard` is the crossguard's half-width, short when seen edge-on.
 */
function sword(cx: number, guard: number): GeometryShape[] {
  const { bladeY } = WARRIOR_MEASURE;
  const hand = 0.92;
  const guardZ = 1.14;
  const grip = path()
    .move(cx - 0.04, hand - 0.1)
    .line(cx + 0.04, hand - 0.1)
    .line(cx + 0.04, guardZ)
    .line(cx - 0.04, guardZ)
    .close()
    .done();
  const cross = path()
    .move(cx - guard, guardZ)
    .line(cx + guard, guardZ)
    .line(cx + guard - 0.02, guardZ + 0.08)
    .line(cx - guard + 0.02, guardZ + 0.08)
    .close()
    .done();
  const blade = path()
    .move(cx - 0.07, guardZ + 0.06)
    .line(cx + 0.07, guardZ + 0.06)
    .line(cx + 0.05, bladeY - 0.24)
    .line(cx, bladeY)
    .line(cx - 0.05, bladeY - 0.24)
    .close()
    .done();
  return [
    shape("grip", grip, { material: "leather", tone: "leather" }, 0, "cylinder"),
    shape(
      "pommel",
      discPath(cx, hand - 0.12, 0.06),
      { material: "metal", tone: "steel" },
      1,
      "dome",
    ),
    shape("blade", blade, { material: "metal", tone: "steel" }, 2, "cylinder"),
    shape("fuller", sliver(cx, guardZ + 0.16, cx, bladeY - 0.36, 0.03, 0), fold(0.3), 3, "flat"),
    shape("cross", cross, { material: "metal", tone: "steel" }, 4, "cylinder"),
  ];
}

/** The sword in the near hand of the side view: forward of the hip, lower, its crossguard edge-on. */
function sideSword(): GeometryShape[] {
  return moved(sword(0.16, 0.08), 0, -NEAR_ARM);
}

// ------------------------------------------------------------------- shield

/** The shield's plate on the left forearm: its top hides the elbow, the pauldron shows above it. */
const SHIELD: ShieldCut = { x0: 0.4, x1: 1.16, top: 1.72, point: 0.86 };

// --------------------------------------------------------------------- cape

/** The worn cape: from the shoulders to just outside the tassets' hem, above the knees. */
const CAPE_CUT: CapeCut = {
  shoulderY: WARRIOR_MEASURE.shoulderY,
  waist: WARRIOR_MEASURE.waist,
  waistY: WARRIOR_MEASURE.waistY,
  top: 0.64,
  flare: 0.72,
  hem: { r: 0.66, z: 0.4, sag: 0.05 },
};

// --------------------------------------------------------------- definition

const WARRIOR_RIG = rig("Warrior", PLATE_ATTACHMENTS, PLATE_LYING_LIFT);

const { nearest, turning } = WARRIOR_RIG;

/** The views whose drawing is the rear's. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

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
  ...plateComponents(TABLE, "cloth"),
  {
    id: "sword",
    slot: "main-weapon",
    weapon: "sword",
    geometry: turning(sword(PLATE_ARM_AXIS, 0.22), sideSword()),
    material: material({ material: "metal", tone: "steel" }),
    anchor: "weapon-grip",
    depth: 0,
    layer: "weapon",
  },
  shieldComponent(TABLE, WARRIOR_RIG, SHIELD),
];

/** The Warrior as a character definition: `assemble` draws it in a view and pose. */
export const WARRIOR: CharacterDefinition = defineCharacter({
  id: "warrior",
  // The Dervish's frame (68×88, feet at 34/68): the shield's edge and
  // the swung blade stay inside it, see `4920-attack-poses.mjs
  // --character warrior` for the margins.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  components: COMPONENTS,
  materials: materials(),
  attachments: PLATE_ATTACHMENTS,
  poses: RIG_POSES.map(platePose(WARRIOR_RIG, "sword", CAPE_CUT)),
  capeStates: capeStates(WARRIOR_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: WARRIOR_TONES,
});
