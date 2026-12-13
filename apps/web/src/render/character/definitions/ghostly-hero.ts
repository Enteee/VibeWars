/**
 * The Ghostly Hero as authored vector geometry (#5194, epic #4910
 * Phase 7): the last humanoid creature drawn by the new pipeline, the
 * spectral warrior of Heroes' Ascent (`match/ghost.ts`, look
 * `ghostly-hero`).
 *
 * It wears the Warrior's plate (`../components/plate.ts`) with no cape
 * and no shield, all of it in the legacy ghost's blue-grey, and holds an
 * axe upright in the right hand (`../components/held.ts`), its pale bit
 * flaring away from the body. Cold and colourless, never a side's
 * colour: it reads as a ghost, not as a player Warrior.
 *
 * It is drawn opaque and its whole frame laid down at `alpha` (#5194):
 * the parts that overlap do not double up, and the figure reads as one
 * see-through body. The rig and poses are the Guard's: a creature bakes
 * only its stand and its two stride contacts, at its own drawn radius
 * (`CREATURE_DRAWN_RADIUS["ghostly-hero"]`).
 */
import { axeComponent } from "../components/held.js";
import {
  PLATE_ARM_AXIS,
  PLATE_ATTACHMENTS,
  PLATE_LYING_LIFT,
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
 * The Ghostly Hero's own colours, the legacy ghost's (`GHOST_TONES`,
 * `sprite-stack.ts` before #5194): `cloth` the blue-grey of its plate,
 * which a creature's `team` tone takes (`creatureTones`, no side's
 * colour), `lining` the darker padding under it, `steel` its helm and
 * greaves, `bone` the axe's pale bit. Its trim is a cold grey, not the
 * Warrior's gold, and its haft a greyed wood.
 */
export const GHOST_TONES: CharacterPalette = {
  cloth: "#8fa3b8",
  lining: "#6a7a8e",
  accent: "#c4d0dd",
  skin: "#b4c2d2",
  steel: "#aebdcf",
  wood: "#5e5650",
  leather: "#4c5260",
  bone: "#dfe9f5",
  magic: "#c8e4f0",
  ink: "#08080a",
  light: "#f4f8ff",
};

/** How opaque the whole figure is laid down: see-through, the ground showing through it. */
export const GHOST_ALPHA = 0.75;

/** The haft's top, stand pose: the head beside the helm. */
const HAFT_TOP = 2.3;

const TABLE = materialTable();
const { materials } = TABLE;

// --------------------------------------------------------------- definition

const GHOST_RIG = rig("Ghostly Hero", PLATE_ATTACHMENTS, PLATE_LYING_LIFT);

/** The plate, its padding in `lining`, and the axe. */
const COMPONENTS: readonly CharacterComponent[] = [
  ...plateComponents(TABLE, "lining"),
  axeComponent(TABLE, GHOST_RIG, { handX: -PLATE_ARM_AXIS, top: HAFT_TOP }),
];

/** The Ghostly Hero as a character definition: `assemble` draws it in a view and pose. */
export const GHOSTLY_HERO: CharacterDefinition = defineCharacter({
  id: "ghostly-hero",
  // Cut to what it paints, which the atlas scales to the ghost's drawn
  // radius: the axe's bit, swung out in a stride, stays inside it.
  bounds: { width: 58, height: 64, feetX: 29, feetY: 55 },
  alpha: GHOST_ALPHA,
  components: COMPONENTS,
  materials: materials(),
  attachments: PLATE_ATTACHMENTS,
  poses: RIG_POSES.map(platePose(GHOST_RIG, "axe", undefined, false)),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: GHOST_TONES,
});
