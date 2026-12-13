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
 * `../components/plate.ts`, worn by the Guard too; the sword and the
 * heater shield are `../components/held.ts`'s.
 */
import { capeStates } from "../components/garments.js";
import { shieldComponent, swordComponent, type ShieldCut } from "../components/held.js";
import {
  PLATE_ARM_AXIS,
  PLATE_ATTACHMENTS,
  PLATE_CAPE_CUT,
  PLATE_LYING_LIFT,
  PLATE_MEASURE,
  plateCapeComponent,
  plateComponents,
  platePose,
} from "../components/plate.js";
import { rig, RIG_POSES, RIG_VIEWS, rigHeading } from "../components/rig.js";
import { materialTable } from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPalette,
} from "../definition.js";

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
const { materials } = TABLE;

/** The sword's blade and crossguard: the plate's steel. */
const STEEL = { material: "metal", tone: "steel" } as const;

// ------------------------------------------------------------------- shield

/** The shield's plate on the left forearm: its top hides the elbow, the pauldron shows above it. */
const SHIELD: ShieldCut = { x0: 0.4, x1: 1.16, top: 1.72, point: 0.86 };

// --------------------------------------------------------------- definition

const WARRIOR_RIG = rig("Warrior", PLATE_ATTACHMENTS, PLATE_LYING_LIFT);

const COMPONENTS: readonly CharacterComponent[] = [
  plateCapeComponent(TABLE, WARRIOR_RIG, "team"),
  ...plateComponents(TABLE, "cloth"),
  swordComponent(TABLE, WARRIOR_RIG, {
    handX: -PLATE_ARM_AXIS,
    tip: WARRIOR_MEASURE.bladeY,
    blade: STEEL,
    guard: STEEL,
  }),
  shieldComponent(TABLE, WARRIOR_RIG, SHIELD),
];

/** The Warrior as a character definition: `assemble` draws it in a view and pose. */
export const WARRIOR: CharacterDefinition = defineCharacter({
  id: "warrior",
  // The Dervish's frame (68×88, feet at 34/68): the shield's edge and
  // the swung blade stay inside it, see `4920-attack-poses.mjs
  // --character warrior` for the margins.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  alpha: 1,
  components: COMPONENTS,
  materials: materials(),
  attachments: PLATE_ATTACHMENTS,
  poses: RIG_POSES.map(platePose(WARRIOR_RIG, "sword", PLATE_CAPE_CUT, true)),
  capeStates: capeStates(WARRIOR_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: WARRIOR_TONES,
});
