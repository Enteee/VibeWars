import {
  isOffhandId,
  isProfessionId,
  isWeaponId,
  type OffhandId,
  type ProfessionId,
  type WeaponId,
} from "@vibewars/game-core";
import { BUILDS, HEIGHTS, type FigureBody } from "@vibewars/game-protocol";

import { STACK_BAKE_RADIUS, STACK_BAKE_SCALE, stackFrameSize } from "../render/stack-atlas.js";
import { HEIGHT_SCALE } from "../render/figure-body.js";
import { CHARACTER_DEFINITIONS } from "../render/character/registry.js";
import {
  STACK_HEADINGS,
  STACK_HEIGHT,
  headingBucket,
  stackBadge,
  type StackPose,
} from "../render/sprite-stack.js";

/**
 * The character-sheet tool's looks and layout (#4911), for
 * `scripts/assets/character-sheet.mjs` and its `?character-sheet=` hook.
 * Pure: no DOM, no map.
 */

/**
 * A look the sheet draws, from its id: what `stackLookKey` takes, but
 * for the body colour, which is the team's in every shot.
 */
export interface SheetLook {
  readonly id: string;
  readonly primary: ProfessionId;
  readonly secondary: ProfessionId | undefined;
  readonly physique: FigureBody;
  readonly cape: boolean;
  /** Whether that cape wears a guild emblem and a trim emblem frame (#5121). */
  readonly emblem: boolean;
  /** What it holds instead of its starter build's weapon and off-hand (#4919). */
  readonly weaponId: WeaponId | undefined;
  readonly offhandId: OffhandId | undefined;
}

/**
 * The look `id` names: `<primary>[/<secondary>]`, then any of
 * `+<height>`, `+<build>`, `+cape`, `+emblem` (a guild emblem and a trim
 * frame on that cape, #5121), and a weapon id with an off-hand if any
 * (#4919), e.g. `warrior/monk+tall+heavy+cape`, `dervish+sword+shield`.
 * Unnamed, the body is average, wears no cape and holds its starter
 * build's weapon. Throws on anything else.
 */
export function parseLookId(id: string): SheetLook {
  const [professions = "", ...tags] = id.split("+");
  const [primary, secondary, ...extra] = professions.split("/");
  if (!isProfessionId(primary) || extra.length > 0) {
    throw new Error(`look ${id}: wants <primary>[/<secondary>], professions by id`);
  }
  if (secondary !== undefined && !isProfessionId(secondary)) {
    throw new Error(`look ${id}: no profession ${secondary}`);
  }
  if (new Set(tags).size < tags.length) {
    throw new Error(`look ${id}: a tag twice`);
  }
  const height = HEIGHTS.find((each) => tags.includes(each));
  const build = BUILDS.find((each) => tags.includes(each));
  const cape = tags.includes("cape");
  const emblem = tags.includes("emblem");
  const weaponId = tags.find(isWeaponId);
  const offhandId = tags.find(isOffhandId);
  const known = [
    height,
    build,
    cape ? "cape" : undefined,
    emblem ? "emblem" : undefined,
    weaponId,
    offhandId,
  ].filter((tag) => tag !== undefined);
  if (known.length < tags.length || (height !== undefined && height === build)) {
    throw new Error(
      `look ${id}: tags are a height, a build, cape, emblem, a weapon and an off-hand`,
    );
  }
  if (emblem && !cape) {
    throw new Error(`look ${id}: an emblem is worn on a cape`);
  }
  if (offhandId !== undefined && weaponId === undefined) {
    throw new Error(`look ${id}: an off-hand is held with a weapon`);
  }
  return {
    id,
    primary,
    secondary,
    physique: { height: height ?? "average", build: build ?? "average" },
    cape,
    emblem,
    weaponId,
    offhandId,
  };
}

/** The sheet's columns, per team (§11: walking and casting poses). */
export const SHEET_POSES = [
  "stand",
  "contact-a",
  "pass-a",
  "cast",
] as const satisfies readonly StackPose[];
export type SheetPose = (typeof SHEET_POSES)[number];

/** The teams every sheet shows, ally's colour first. */
export const SHEET_TEAMS = ["ally", "enemy"] as const;
export type SheetTeam = (typeof SHEET_TEAMS)[number];

/**
 * The four representative headings (§11), as buckets: facing the camera,
 * three-quarters to it, side on and away. The world's y is down the screen.
 */
export const FOUR_HEADINGS = [
  { name: "front", bucket: headingBucket(Math.PI / 2) },
  { name: "three-quarter", bucket: headingBucket(Math.PI / 4) },
  { name: "side", bucket: headingBucket(0) },
  { name: "back", bucket: headingBucket(-Math.PI / 2) },
] as const;

/** One figure on a sheet: where in its grid, and how it stands. */
export interface SheetCell {
  readonly row: number;
  readonly column: number;
  readonly bucket: number;
  readonly pose: SheetPose;
  readonly team: SheetTeam;
}

/**
 * The full directional sheet of `looks` drawn at body radius `radius`:
 * every heading a row, bucket 0 first, and every pose a column for each
 * team, ally first. A cell is the largest frame of any of `looks`, world
 * units, so a heavy or tall build fits and every look of a comparison
 * stands on the same grid. Its top clears the badge on the figure's head.
 */
export function sheetLayout(
  looks: readonly SheetLook[],
  radius: number,
): {
  readonly cell: { readonly width: number; readonly height: number; readonly feetY: number };
  readonly rows: number;
  readonly columns: number;
  readonly cells: readonly SheetCell[];
} {
  // A look drawn by its character definition bakes in the frame it declares (#4918).
  const frames = looks.map(
    (look) => CHARACTER_DEFINITIONS.get(look.primary)?.bounds ?? stackFrameSize(look.physique),
  );
  if (frames.length === 0) {
    throw new Error("a sheet wants a look");
  }
  // A frame is baked at `STACK_BAKE_RADIUS`, `STACK_BAKE_SCALE` px per unit.
  const toWorld = radius / STACK_BAKE_RADIUS / STACK_BAKE_SCALE;
  const width = Math.max(...frames.map((frame) => frame.width)) * toWorld;
  const badges = looks.map((look) => {
    const badge = stackBadge(radius, STACK_HEIGHT * HEIGHT_SCALE[look.physique.height]);
    return badge.rise + badge.radius + 1;
  });
  const above = Math.max(...frames.map((frame) => frame.feetY * toWorld), ...badges);
  const below = Math.max(...frames.map((frame) => frame.height - frame.feetY)) * toWorld;
  const cells: SheetCell[] = [];
  for (let bucket = 0; bucket < STACK_HEADINGS; bucket += 1) {
    SHEET_TEAMS.forEach((team, t) => {
      SHEET_POSES.forEach((pose, p) => {
        cells.push({ row: bucket, column: t * SHEET_POSES.length + p, bucket, pose, team });
      });
    });
  }
  return {
    cell: { width, height: above + below, feetY: above },
    rows: STACK_HEADINGS,
    columns: SHEET_TEAMS.length * SHEET_POSES.length,
    cells,
  };
}
