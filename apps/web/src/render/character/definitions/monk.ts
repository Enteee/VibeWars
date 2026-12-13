/**
 * The Monk as authored vector geometry (#5066, tracker #4922, epic
 * #4910): the fourth profession drawn by the new pipeline in a match,
 * after the Dervish (#4919), the Warrior (#5035) and the Ranger (#5050),
 * and the first caster.
 *
 * Shape language (docs/art/character-2/poc/design.md): calm, upright,
 * soft-edged. An ascetic healer, not a fighter: a long loose robe of
 * pale undyed linen falling straight to the ankles, a little flared; a
 * wide sash in the team's colour tied at the waist, its ends hanging
 * long at the front; wide sleeves to the elbow over bare forearms with
 * cloth wraps at the wrists; a shaved head with nothing on it; prayer
 * beads at the neck; sandals showing under the hem. The robe is the
 * silhouette: no plate, no pauldrons, no cape of its own; a worn cape
 * hangs over the robe's back. The signature loadout bakes in: a wand in
 * the right hand and a focus in the left; the attack pair is a cast,
 * the wand raised and then flicked forward, not a swing.
 *
 * The figure is a `CharacterDefinition` (`../definition.ts`, #4913):
 * components on the body's anchors, each authored as the camera sees it
 * at the drawn headings at rest, and poses that move anchors and
 * transform components. The rig that poses it is the Dervish's,
 * `../components/rig.ts`; its robe and sleeves are the Dervish's cut,
 * `../components/garments.ts`.
 */
import { ellipsePath, path, type PathCommand } from "../../vector/path.js";
import { capeStates, sideWornCape, wornCape, type CapeCut } from "../components/garments.js";
import { focusComponent, wandComponent } from "../components/held.js";
import { rig, RIG_POSES, RIG_VIEWS, rigHeading, type RigViewId } from "../components/rig.js";
import {
  ON_ROBE_CHEST,
  ROBE_ATTACHMENTS,
  ROBE_HANDS,
  ROBE_LYING_LIFT,
  ROBE_MEASURE,
  ROBE_TORSO_DEPTH,
  robeChestRadius,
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
  sliver,
} from "../components/shapes.js";
import { ringArc } from "../../camera.js";
import {
  defineCharacter,
  type CharacterComponent,
  type CharacterDefinition,
  type GeometryShape,
  type CharacterPalette,
} from "../definition.js";
import { discPath } from "../geometry.js";

/**
 * The Monk's own colours. `cloth` is the robe's pale undyed linen, a
 * little lighter than the legacy Monk's (`profession-outfits.ts`), the
 * lightest body on the roster but not white, so it does not wash out on
 * snow or under a light; `accent` is the beads' tassel and the gold
 * collars on the wand and focus, which a secondary profession's accent
 * replaces (#4919). `team` is the sash, the hem's band, the bodice's
 * front facing and the sleeves' linings: the team reads from the front,
 * and from behind, where the sash does not show.
 */
export const MONK_TONES: CharacterPalette = {
  cloth: "#e4ddc9",
  lining: "#8f877a",
  accent: "#b8893a",
  skin: "#b89a84",
  steel: "#c4ccd6",
  wood: "#7a5a36",
  leather: "#5a4230",
  bone: "#e8dcc0",
  magic: "#c8ecff",
  ink: "#08080a",
  light: "#fff4e0",
};

const TABLE = materialTable();
const { material, shape, materials } = TABLE;

/** The robe to just above the ankles, the feet showing under it; the team on its trim. */
const ROBE = robeParts(TABLE, { hemZ: 0.14, trim: "team" });

const MONK_RIG = rig("Monk", ROBE_ATTACHMENTS, ROBE_LYING_LIFT);
const { nearest } = MONK_RIG;

/** The views whose drawing is the rear's. */
const REAR_VIEWS: readonly RigViewId[] = ["h135", "h157", "h180"];

// --------------------------------------------------------------------- sash

/** The sash's band round the waist: wide, its rings dipping at the front. */
function sashBand(): GeometryShape[] {
  const { waist, waistY } = ROBE_MEASURE;
  const band = join(
    path()
      .move(-waist - 0.04, waistY + 0.1)
      .done(),
    ringArc(0, waistY + 0.1, waist + 0.04, Math.PI, 0),
    path()
      .line(waist + 0.05, waistY - 0.08)
      .done(),
    ringArc(0, waistY - 0.08, waist + 0.05, 0, Math.PI),
    CLOSE,
  );
  return [
    shape("band", band, cloth("team"), 0, "cylinder"),
    shape("band-fold", cuff(0, waistY + 0.02, waistY - 0.0, waist + 0.052), fold(0.22), 1, "flat"),
  ];
}

/**
 * The sash's knot and its two long ends, hanging from the knot on the
 * figure's left hip almost to the knee. Front only: from the side the
 * band shows, from behind nothing of it.
 */
function sashEnds(): GeometryShape[] {
  const { waist, waistY } = ROBE_MEASURE;
  const knot = onFront(0.16, waistY, waist + 0.06);
  const end = (dx: number, len: number, sway: number): PathCommand[] =>
    path()
      .move(knot.x + dx - 0.05, knot.y - 0.02)
      .cubic(
        knot.x + dx - 0.06,
        knot.y - len * 0.4,
        knot.x + dx + sway - 0.06,
        knot.y - len * 0.7,
        knot.x + dx + sway - 0.06,
        knot.y - len,
      )
      .line(knot.x + dx + sway + 0.06, knot.y - len - 0.03)
      .cubic(
        knot.x + dx + sway + 0.06,
        knot.y - len * 0.7,
        knot.x + dx + 0.06,
        knot.y - len * 0.4,
        knot.x + dx + 0.05,
        knot.y - 0.02,
      )
      .close()
      .done();
  return [
    shape("end-a", end(-0.02, 0.46, -0.03), cloth("team", 0.88), 0, "cylinder"),
    shape("end-b", end(0.08, 0.38, 0.04), cloth("team"), 1, "cylinder"),
    shape("knot", ellipsePath(knot.x + 0.02, knot.y, 0.08, 0.06), cloth("team"), 2, "dome"),
  ];
}

// -------------------------------------------------------------------- beads

/**
 * The prayer beads: a loop of wooden beads round the neck lying on the
 * chest, an ochre tassel at its lowest bead. Front only, like the sash.
 */
function beads(): GeometryShape[] {
  const wood = { material: "wood", tone: "wood" } as const;
  const count = 9;
  const beadsOn = Array.from({ length: count }, (_, i) => {
    const x = -0.22 + (0.44 * i) / (count - 1);
    const at = onFront(x, 1.62 - 0.22 * (1 - (x / 0.22) ** 2), robeChestRadius(1.5) + 0.02);
    return shape(`bead-${String(i)}`, discPath(at.x, at.y, 0.035), wood, 0, "dome");
  });
  const low = onFront(0, 1.4, robeChestRadius(1.4) + 0.02);
  return [
    ...beadsOn,
    shape(
      "tassel",
      sliver(low.x, low.y - 0.02, low.x, low.y - 0.16, 0.05, 0),
      cloth("accent"),
      1,
      "flat",
    ),
  ];
}

// --------------------------------------------------------------------- cape

/** The worn cape: from the shoulders over the robe's back to a hem below the knees. */
const CAPE_CUT: CapeCut = {
  shoulderY: ROBE_MEASURE.shoulderY,
  waist: ROBE_MEASURE.waist,
  waistY: ROBE_MEASURE.waistY,
  top: 0.52,
  flare: 0.62,
  hem: { r: 0.64, z: 0.34, sag: 0.05 },
};
// --------------------------------------------------------------- definition

const COMPONENTS: readonly CharacterComponent[] = [
  {
    id: "cape",
    slot: "cape",
    geometry: nearest(
      wornCape(TABLE, CAPE_CUT, false),
      sideWornCape(TABLE, CAPE_CUT.shoulderY, 0.7),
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
  ...ROBE.feet,
  ROBE.robe,
  ROBE.torso,
  {
    id: "sash",
    slot: "sash",
    geometry: { h000: sashBand() },
    revolve: { axisX: 0, top: "open", bottom: "open", depth: ROBE_TORSO_DEPTH },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 1,
    layer: "torso",
  },
  {
    id: "sash-ends",
    slot: "sash",
    geometry: { h000: sashEnds(), h022: sashEnds(), h045: sashEnds() },
    material: material(cloth("team")),
    anchor: "waist",
    depth: 0,
    layer: "front-clothing",
    transform: ON_ROBE_CHEST,
  },
  {
    id: "beads",
    slot: "accessories",
    geometry: { h000: beads(), h022: beads(), h045: beads() },
    material: material({ material: "wood", tone: "wood" }),
    anchor: "neck",
    depth: 1,
    layer: "front-clothing",
    transform: ON_ROBE_CHEST,
  },
  ...ROBE.arms,
  ROBE.head,
  wandComponent(TABLE, MONK_RIG, ROBE_HANDS),
  focusComponent(TABLE, MONK_RIG, ROBE_HANDS),
];

/** The Monk as a character definition: `assemble` draws it in a view and pose. */
export const MONK: CharacterDefinition = defineCharacter({
  id: "monk",
  // The Dervish's frame (68×88, feet at 34/68): the raised wand and the
  // robe's hem stay inside it.
  bounds: { width: 68, height: 88, feetX: 34, feetY: 68 },
  alpha: 1,
  components: COMPONENTS,
  materials: materials(),
  attachments: ROBE_ATTACHMENTS,
  poses: RIG_POSES.map(
    robePose(MONK_RIG, {
      stride: 1,
      chest: ["sash-ends", "beads"],
      waist: ["sash"],
      head: [],
      held: [
        { id: "wand", hand: "hand-r", tilt: 1 },
        { id: "focus", hand: "hand-l", tilt: 0 },
      ],
      cape: CAPE_CUT,
    }),
  ),
  capeStates: capeStates(MONK_RIG),
  directions: RIG_VIEWS.map((id) => ({ id, heading: rigHeading(id) })),
  palette: MONK_TONES,
});
