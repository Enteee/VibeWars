/**
 * The Guild Lord as authored vector geometry (#5192, epic #4910 Phase
 * 7): the second creature drawn by the new pipeline, the boss of a
 * guild hall (`match/guild-lord.ts`, look `guild-lord`).
 *
 * It wears the Warrior's plate (`../components/plate.ts`), dark where a
 * body wears its team's colour and gold where a body wears steel: the
 * helm, the pauldrons, the gauntlets and the greaves, with the plate's
 * gold trim on the tassets' hem. A dark red cape hangs from its back,
 * always, and a dark red crest runs front to back over its helm. It
 * raises the Warrior's sword (`../components/held.ts`), a bright blade
 * over a gold crossguard, and carries no shield. Dark and gold, never a
 * side's colour: it reads as the hall's boss, not as a player Warrior.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913) on
 * the Dervish's rig (`../components/rig.ts`). A creature bakes only its
 * stand and its two stride contacts, at its own drawn radius
 * (`CREATURE_DRAWN_RADIUS["guild-lord"]`), the cape swinging across
 * with each stride (`capeStates`).
 */
import { path } from "../../vector/path.js";
import { capeStates } from "../components/garments.js";
import { swordComponent } from "../components/held.js";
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
import { cloth, fold, materialTable, rear, sliver } from "../components/shapes.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type CharacterPalette,
  type CharacterPoseDefinition,
  type GeometryShape,
} from "../definition.js";

/**
 * The Guild Lord's own colours, the legacy lord's (`stack-beasts.ts`):
 * `cloth` is the dark plate, which a creature's `team` tone takes
 * (`creatureTones`, no side's colour), and the padding under it;
 * `lining` the red of the cape and the crest; `steel` and `accent` the
 * gold of its metal and trim; `bone` the sword's bright blade, the one
 * metal on it that is not gold.
 */
export const GUILD_LORD_TONES: CharacterPalette = {
  cloth: "#26262e",
  lining: "#8a2a2a",
  accent: "#c9a227",
  skin: "#b89a84",
  steel: "#c9a227",
  wood: "#4a3220",
  leather: "#3a2a20",
  bone: "#dfe3ea",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The sword's tip, stand pose: the Warrior's. */
const BLADE_TIP = 2.72;

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

// -------------------------------------------------------------------- crest

/** The crest's foot on the helm's crown, and its top. */
const CREST = { foot: PLATE_MEASURE.topY - 0.06, top: PLATE_MEASURE.topY + 0.2 } as const;

/** The crest's red: the cape's. */
const RED = cloth("lining");

/**
 * The crest from the front: a narrow red fin standing on the helm's
 * crown, seen end-on.
 */
function crestFront(): GeometryShape[] {
  const { foot, top } = CREST;
  const fin = path()
    .move(-0.06, foot)
    .cubic(-0.07, foot + 0.12, -0.05, top - 0.04, 0, top)
    .cubic(0.05, top - 0.04, 0.07, foot + 0.12, 0.06, foot)
    .close()
    .done();
  return [
    shape("fin", fin, RED, 0, "cylinder"),
    shape(
      "fin-shade",
      sliver(0.025, foot + 0.04, 0.015, top - 0.06, 0.015, 0.008),
      fold(0.2),
      1,
      "flat",
    ),
  ];
}

/**
 * The crest from the figure's right side: a red ridge running front to
 * back over the crown, from above the brow down to the nape. Forward
 * is `+x` here, as the camera sees it.
 */
function crestSide(): GeometryShape[] {
  const { foot, top } = CREST;
  const ridge = path()
    .move(0.26, foot - 0.12)
    .cubic(0.28, top - 0.04, 0.1, top, -0.06, top)
    .cubic(-0.24, top, -0.38, foot + 0.02, -0.4, foot - 0.22)
    .cubic(-0.3, foot - 0.12, -0.18, foot, -0.04, foot)
    .cubic(0.1, foot, 0.18, foot - 0.04, 0.2, foot - 0.12)
    .close()
    .done();
  return [
    shape("ridge", ridge, RED, 0, "cylinder"),
    shape(
      "ridge-shade",
      sliver(0.14, foot + 0.02, -0.26, foot - 0.06, 0.02, 0),
      fold(0.25),
      1,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------- definition

const GUILD_LORD_RIG = rig("Guild Lord", PLATE_ATTACHMENTS, PLATE_LYING_LIFT);

const COMPONENTS: readonly CharacterComponent[] = [
  plateCapeComponent(TABLE, GUILD_LORD_RIG, "lining"),
  ...plateComponents(TABLE, "cloth"),
  {
    id: "crest",
    slot: "helmet",
    geometry: GUILD_LORD_RIG.nearest(crestFront(), crestSide(), rear(crestFront())),
    material: material(RED),
    anchor: "neck",
    depth: 1,
    layer: "front-head-covering",
  },
  swordComponent(TABLE, GUILD_LORD_RIG, {
    handX: -PLATE_ARM_AXIS,
    tip: BLADE_TIP,
    blade: { material: "metal", tone: "bone" },
    guard: { material: "gold", tone: "accent" },
  }),
];

/** The plate's pose, the crest moving with the helm it stands on. */
function crested(pose: CharacterPoseDefinition): CharacterPoseDefinition {
  const helm = pose.transforms?.helm;
  if (helm === undefined) {
    throw new Error(`the plate's pose "${pose.id}" does not move the helm`);
  }
  return { ...pose, transforms: { ...pose.transforms, crest: helm } };
}

/** The Guild Lord as a character definition: `assemble` draws it in a view and pose. */
export const GUILD_LORD: CharacterDefinition = defineCharacter({
  id: "guild-lord",
  // A body's frame (68×88, feet at 34/68), which the atlas scales to the
  // lord's drawn radius: the sword's tip and the cape's swing stay inside it.
  bounds: { width: 48, height: 72, feetX: 24, feetY: 62 },
  alpha: 1,
  components: COMPONENTS,
  materials: materials(),
  attachments: PLATE_ATTACHMENTS,
  poses: RIG_POSES.map(platePose(GUILD_LORD_RIG, "sword", PLATE_CAPE_CUT, false)).map(crested),
  capeStates: capeStates(GUILD_LORD_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: GUILD_LORD_TONES,
});
