/**
 * The Guard as authored vector geometry (#5191, epic #4910 Phase 7): the
 * first creature drawn by the new pipeline, a match's NPC guard
 * (`match/guards.ts`, look `guard`).
 *
 * It wears the Warrior's plate in steel (`../components/plate.ts`):
 * square shoulders under domed pauldrons, a plate cuirass over short
 * tassets, greaved legs standing close, a closed helm with a visor slit.
 * No cape and no crest. What tells it from a player's Warrior at a
 * glance is steel where a body wears its team's colour, and its two
 * weapons: the Paragon's spear standing upright over its head in the
 * right hand, and a kite shield with a gold boss on the left forearm,
 * both from `../components/held.ts`, never a sword and a heater.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913) on
 * the Dervish's rig (`../components/rig.ts`). A creature bakes only its
 * stand and its two stride contacts, at its own drawn radius
 * (`CREATURE_DRAWN_RADIUS.guard`), so the other poses are the plate's,
 * kept so the rig's pose set stays whole.
 */
import { kiteShieldComponent, spearComponent, type ShieldCut } from "../components/held.js";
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
 * The Guard's own colours, the legacy Guard's (`stack-beasts.ts`):
 * `cloth` is the plate's dark steel, which a creature's `team` tone
 * takes (`creatureTones`, no side's colour), `lining` the padding
 * under it, `steel` the helm, the greaves and the spear's head, and
 * `accent` the gold of the trim and the shield's boss.
 */
export const GUARD_TONES: CharacterPalette = {
  cloth: "#6c727c",
  lining: "#3c4048",
  accent: "#c9a227",
  skin: "#b89a84",
  steel: "#9aa0a8",
  wood: "#4a3220",
  leather: "#3a2a20",
  bone: "#e8dcc0",
  magic: "#a8f0c0",
  ink: "#08080a",
  light: "#fff4e0",
};

/** The spear's tip, stand pose: well over the helm. */
const SPEAR_TIP = 2.8;

const TABLE = materialTable();
const { materials } = TABLE;

/**
 * The kite on the left forearm, where the Warrior's heater is: its top
 * hides the elbow, the pauldron shows above it, and its long point
 * reaches past the tassets' hem.
 */
const SHIELD: ShieldCut = { x0: 0.42, x1: 1.14, top: 1.76, point: 0.5 };

// --------------------------------------------------------------- definition

const GUARD_RIG = rig("Guard", PLATE_ATTACHMENTS, PLATE_LYING_LIFT);

/** The plate, its padding in `lining`; the spear's butt cap is steel. */
const COMPONENTS: readonly CharacterComponent[] = [
  ...plateComponents(TABLE, "lining"),
  spearComponent(TABLE, GUARD_RIG, {
    handX: -PLATE_ARM_AXIS,
    tip: SPEAR_TIP,
    butt: { material: "metal", tone: "steel" },
  }),
  kiteShieldComponent(TABLE, GUARD_RIG, SHIELD),
];

/** The Guard as a character definition: `assemble` draws it in a view and pose. */
export const GUARD: CharacterDefinition = defineCharacter({
  id: "guard",
  // A body's frame (68×88, feet at 34/68), which the atlas scales to the
  // Guard's drawn radius: the spear's tip and the kite's point stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  alpha: 1,
  components: COMPONENTS,
  materials: materials(),
  attachments: PLATE_ATTACHMENTS,
  poses: RIG_POSES.map(platePose(GUARD_RIG, "spear", undefined, true)),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: GUARD_TONES,
});
