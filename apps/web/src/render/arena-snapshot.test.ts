import { FLAT_STRUCTURE } from "./arena-snapshot.js";
import { describe, expect, it } from "vitest";

import { CREATURE_LOOKS, type CreatureLook, vec2 } from "@vibewars/game-core";
import { ELEVATION_STEP } from "@vibewars/game-maps/schema";

import {
  AREA_FLASH_SECONDS,
  EMPTY_SNAPSHOT,
  FLOATING_TEXT_LINE,
  FLOATING_TEXT_SECONDS,
  FLOATING_TEXT_STACK,
  NAMEPLATE_SIGNET_SIZE,
  areaFlashAlpha,
  beaconBoltPoints,
  decayAreaFlashes,
  floatingTextY,
  actorAtPoint,
  healthFraction,
  nameLabelBottom,
  overheadRise,
  figureTall,
  isStackedFigure,
  nameShown,
  nameTagBox,
  spiritRingAlpha,
  offhandMarkLayout,
  type OffhandMarkLayout,
  nameplateLayout,
  bodyGlyphLayout,
  BODY_EDGE,
  BODY_GLYPH_ALPHA,
  BODY_GLYPH_SIZE,
  CREATURE_GLYPH_SIZE,
  GHOST_GLYPH_TINT,
  DEAD_COLOUR,
  EXPLOITED_CORPSE_COLOUR,
  wearsFigureBadge,
  withNames,
  placeFloatingText,
  teamColour,
  markedForTeam,
  recordBody,
  teamSide,
  toRenderableGroundEffect,
  type ArenaSnapshot,
  type FloatingText,
  type Rect,
  type RenderableActor,
} from "./arena-snapshot.js";
import {
  STACK_HEIGHT,
  STACK_STEP,
  creatureStack,
  stackBadge,
  stackOverheadRise,
} from "./sprite-stack.js";
import { PROFESSION_GLYPH_SIZE } from "./arena-atlas.js";
import { recordBreakable } from "./breakable-objects.js";
import { isSpiritLook } from "./creature-shape.js";
import {
  FLAG_PICK_RADIUS,
  STAND_RADIUS,
  SWITCH_PICK_RADIUS,
  recordFlag,
  recordStand,
  recordSwitch,
} from "./flag-objects.js";
import { pickAt, type DrawnClickable } from "./pick.js";
import { atRest } from "./pick.test-support.js";
import { PROFESSION_COLOUR, STACK_GLYPH_TINT } from "./profession-colours.js";
import { elevationOf } from "./render-order.js";

describe("beaconBoltPoints (#2694)", () => {
  it("starts and ends exactly on its ends, and keeps its shape", () => {
    const bolt = { id: 7, from: vec2(0, 0), to: vec2(400, 0) };
    const points = beaconBoltPoints(bolt);
    expect(points[0]).toEqual({ x: 0, y: 0 });
    expect(points.at(-1)).toEqual({ x: 400, y: 0 });
    expect(points.some((point) => point.y !== 0)).toBe(true);
    expect(beaconBoltPoints(bolt)).toEqual(points);
  });
});

describe("teamColour", () => {
  it("draws you in your team's colour, and the two sides apart", () => {
    expect(teamColour("self")).toBe(teamColour("ally"));
    expect(teamColour("ally")).not.toBe(teamColour("enemy"));
  });

  it("draws a third team apart from both (#2684)", () => {
    expect(teamColour("third")).not.toBe(teamColour("ally"));
    expect(teamColour("third")).not.toBe(teamColour("enemy"));
  });
});

/** Machado 2009 (severity 1) matrices, applied to linear sRGB. */
const CVD = {
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
} as const;

const linear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** CIE L*a*b* (D65) of a 0xRRGGBB colour after the matrix `m`. */
function labOf(hex: number, m: readonly (readonly number[])[]): [number, number, number] {
  const rgb = [hex >> 16, (hex >> 8) & 255, hex & 255].map((c) => linear(c / 255));
  const [r = 0, g = 0, b = 0] = m.map(
    (row) =>
      (row[0] ?? 0) * (rgb[0] ?? 0) + (row[1] ?? 0) * (rgb[1] ?? 0) + (row[2] ?? 0) * (rgb[2] ?? 0),
  );
  const f = (v: number): number => (v > 216 / 24389 ? Math.cbrt(v) : ((24389 / 27) * v + 16) / 116);
  const fx = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const fy = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const fz = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** CIE76 distance between two colours as someone with `vision` sees them. */
function seenApart(a: number, b: number, vision: keyof typeof CVD): number {
  const [l1, a1, b1] = labOf(a, CVD[vision]);
  const [l2, a2, b2] = labOf(b, CVD[vision]);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

describe("the third team's colour (#2755)", () => {
  it.each(Object.keys(CVD) as (keyof typeof CVD)[])(
    "is at least 45 from the ally blue and the foe red under %s",
    (vision) => {
      expect(seenApart(teamColour("third"), teamColour("ally"), vision)).toBeGreaterThanOrEqual(45);
      expect(seenApart(teamColour("third"), teamColour("enemy"), vision)).toBeGreaterThanOrEqual(
        45,
      );
    },
  );

  it("marks only the third team with a ◆", () => {
    expect(markedForTeam("third", "Brynn")).toBe("◆ Brynn");
    for (const side of ["ally", "enemy", "self"] as const) {
      expect(markedForTeam(side, "Brynn")).toBe("Brynn");
    }
  });
});

describe("teamSide (#2684)", () => {
  it("is the ally's for ours, the enemy's for the lowest other team, third for the last", () => {
    expect([0, 1, 2].map((team) => teamSide(team, 0))).toEqual(["ally", "enemy", "third"]);
    expect([0, 1, 2].map((team) => teamSide(team, 1))).toEqual(["enemy", "ally", "third"]);
    expect([0, 1, 2].map((team) => teamSide(team, 2))).toEqual(["enemy", "third", "ally"]);
  });
});

function actor(
  id: string,
  x: number,
  y: number,
  radius = 14,
  overrides: Partial<RenderableActor> = {},
): RenderableActor {
  return {
    id,
    name: id,
    nameLead: undefined,
    guildTag: undefined,
    heroRank: 0,
    signet: undefined,
    cosmetics: {},
    cape: undefined,
    bot: false,
    position: vec2(x, y),
    facing: 0,
    layer: 0,
    weaponId: undefined,
    swingElapsed: 0,
    swingTotal: 0,
    attackCast: undefined,
    spellCast: undefined,
    offhandId: undefined,
    profession: undefined,
    secondaryProfession: undefined,
    creatureLook: undefined,
    auraRadius: undefined,
    creatureSkillId: undefined,
    radius,
    team: "ally",
    health: 500,
    maxHealth: 500,
    healthPips: 0,
    ownerId: undefined,
    dead: false,
    exploited: false,
    knockedDown: false,
    knockdownRemaining: 0,
    knockdownTotal: 0,
    castProgress: undefined,
    castType: undefined,
    castSkillId: undefined,
    statuses: [],
    enchanted: false,
    stanced: false,
    hexed: false,
    formed: false,
    cursed: false,
    invulnerable: false,
    teleportReadyAt: 0,
    conditionCues: [],
    ...overrides,
  };
}
describe("toRenderableGroundEffect (#1087, #3283)", () => {
  const ward = {
    id: 4,
    skillId: "elementalist.ward-against-melee",
    team: 1,
    x: 120,
    y: 80,
    layer: 1,
    radius: 109,
    endsAt: 19,
    durationSeconds: 17,
  };
  const well = { ...ward, skillId: "necromancer.well-of-darkness" };

  it("draws a ward where it was placed, at its radius, with its skill and its reach", () => {
    expect(toRenderableGroundEffect(ward, 1, false)).toEqual({
      id: 4,
      skillId: "elementalist.ward-against-melee",
      position: { x: 120, y: 80 },
      layer: 1,
      radius: 109,
      reach: "allies",
      owner: "ally",
      dashed: false,
      endsAt: 19,
      durationSeconds: 17,
      armed: false,
    });
  });

  it("keeps which list it came in (#5583): armed only from the team's own traps", () => {
    expect(toRenderableGroundEffect(ward, 1, true).armed).toBe(true);
    expect(toRenderableGroundEffect(ward, 1, false).armed).toBe(false);
  });

  it("dashes what can hurt your side: a foe's well, not yours, nor a foe's ward", () => {
    expect(toRenderableGroundEffect(well, 0, false).dashed).toBe(true);
    expect(toRenderableGroundEffect(well, 0, false).owner).toBe("enemy");
    expect(toRenderableGroundEffect(well, 1, false).dashed).toBe(false);
    expect(toRenderableGroundEffect(ward, 0, false).dashed).toBe(false);
  });

  it("shows a watcher the skill's own reach", () => {
    expect(toRenderableGroundEffect(well, undefined, false).dashed).toBe(true);
    expect(toRenderableGroundEffect(ward, undefined, false).dashed).toBe(false);
  });
});

describe("actorAtPoint", () => {
  it("returns undefined when there are no actors", () => {
    const snapshot: ArenaSnapshot = atRest({
      actors: [],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(0, 0))).toBeUndefined();
  });

  it("hits an actor when the point is within its radius", () => {
    const self = actor("a", 100, 100, 14);
    const snapshot: ArenaSnapshot = atRest({
      actors: [self],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(105, 100))?.id).toBe("a");
  });

  it("misses when the point is outside every actor's radius", () => {
    const self = actor("a", 100, 100, 14);
    const snapshot: ArenaSnapshot = atRest({
      actors: [self],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(200, 200))).toBeUndefined();
  });

  it("hits exactly at the radius boundary", () => {
    const self = actor("a", 0, 0, 10);
    const snapshot: ArenaSnapshot = atRest({
      actors: [self],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(10, 0))?.id).toBe("a");
  });

  it("picks the closest actor when two overlap the point", () => {
    const near = actor("near", 100, 100, 20);
    const far = actor("far", 110, 100, 20);
    const snapshot: ArenaSnapshot = atRest({
      actors: [far, near],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(100, 100))?.id).toBe("near");
  });
});

describe("actorAtPoint and the dead", () => {
  it("skips a dead actor so a click selects whoever is behind the corpse", () => {
    const corpse = actor("corpse", 100, 100, 20, { dead: true });
    const living = actor("living", 105, 100, 20);
    const snapshot: ArenaSnapshot = atRest({
      actors: [corpse, living],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(100, 100))?.id).toBe("living");
  });

  it("returns undefined when the only actor under the point is a dead foe", () => {
    const corpse = actor("corpse", 100, 100, 20, { team: "enemy", dead: true });
    const snapshot: ArenaSnapshot = atRest({
      actors: [corpse],
      walls: [],
      structure: FLAT_STRUCTURE,
      shrines: [],
      flags: [],
      stand: undefined,
      altar: undefined,
      capturePoints: [],
      gates: [],
      switches: [],
      hiddenSwitches: [],
      teleports: [],
      breakables: [],
      lifts: [],
      targetId: undefined,
      projectiles: [],
      groundEffects: [],
      clock: 0,
      hoverId: undefined,
      showAllNames: false,
      nameBoxes: new Map(),
      calledId: undefined,
      pings: [],
      strokes: [],
      goals: [],
      spawnBubble: undefined,
    });
    expect(actorAtPoint(atRest(snapshot), vec2(100, 100))).toBeUndefined();
  });
});

describe("actorAtPoint and an ally's corpse (#812)", () => {
  const arena = (actors: readonly RenderableActor[]): ArenaSnapshot => ({
    ...EMPTY_SNAPSHOT,
    actors,
  });

  it("picks an ally's corpse when nobody living is under the point", () => {
    const corpse = actor("corpse", 100, 100, 20, { dead: true });
    expect(actorAtPoint(atRest(arena([corpse])), vec2(100, 100))?.id).toBe("corpse");
  });

  it("still prefers the living, even farther from the point", () => {
    const corpse = actor("corpse", 100, 100, 20, { dead: true });
    const living = actor("living", 115, 100, 20, { team: "enemy" });
    expect(actorAtPoint(atRest(arena([corpse, living])), vec2(100, 100))?.id).toBe("living");
  });

  it("never picks a foe's corpse or your own", () => {
    const foe = actor("foe", 100, 100, 20, { team: "enemy", dead: true });
    const me = actor("me", 100, 100, 20, { team: "self", dead: true });
    expect(actorAtPoint(atRest(arena([foe, me])), vec2(100, 100))).toBeUndefined();
  });
});

describe("actorAtPoint with name tags (#2738)", () => {
  const box = (left: number, top: number, right: number, bottom: number): Rect => ({
    left,
    top,
    right,
    bottom,
  });
  const arena = (actors: readonly RenderableActor[]): ArenaSnapshot => ({
    ...EMPTY_SNAPSHOT,
    actors,
  });
  // A body at (100, 100), radius 14; its tag 40 wide, 16 tall, 24 above.
  const foe = actor("foe", 100, 100, 14, { team: "enemy" });
  const tags = new Map([["foe", box(80, 60, 120, 76)]]);

  it("hits on the tag with the boxes, and misses without", () => {
    expect(actorAtPoint(atRest(arena([foe])), vec2(115, 65), tags)?.id).toBe("foe");
    expect(actorAtPoint(atRest(arena([foe])), vec2(115, 65))).toBeUndefined();
  });

  it("hits between the tag and the body", () => {
    expect(actorAtPoint(atRest(arena([foe])), vec2(100, 80), tags)?.id).toBe("foe");
    expect(actorAtPoint(atRest(arena([foe])), vec2(100, 80))).toBeUndefined();
  });

  it("misses beside the column and below the body", () => {
    expect(actorAtPoint(atRest(arena([foe])), vec2(125, 70), tags)).toBeUndefined();
    expect(actorAtPoint(atRest(arena([foe])), vec2(100, 115), tags)).toBeUndefined();
  });

  it("lets a body under the point beat a nearer tag column", () => {
    const body = actor("body", 100, 100, 14, { team: "enemy" });
    // A small body whose wide tag column covers the point, centre nearer it.
    const small = actor("small", 113, 108, 5, { team: "enemy" });
    const both = new Map([["small", box(90, 90, 160, 100)]]);
    expect(actorAtPoint(atRest(arena([body, small])), vec2(113, 100), both)?.id).toBe("body");
  });

  it("picks the nearest body when two tag columns hold the point", () => {
    const left = actor("left", 100, 100, 14, { team: "enemy" });
    const right = actor("right", 130, 100, 14, { team: "enemy" });
    const overlapping = new Map([
      ["left", box(70, 60, 160, 76)],
      ["right", box(70, 60, 160, 76)],
    ]);
    expect(actorAtPoint(atRest(arena([left, right])), vec2(125, 65), overlapping)?.id).toBe(
      "right",
    );
    expect(actorAtPoint(atRest(arena([left, right])), vec2(105, 65), overlapping)?.id).toBe("left");
  });

  it("never picks a foe's corpse through its tag, but an ally's", () => {
    const foeCorpse = actor("foe", 100, 100, 14, { team: "enemy", dead: true });
    const allyCorpse = actor("foe", 100, 100, 14, { team: "ally", dead: true });
    expect(actorAtPoint(atRest(arena([foeCorpse])), vec2(100, 65), tags)).toBeUndefined();
    expect(actorAtPoint(atRest(arena([allyCorpse])), vec2(100, 65), tags)?.id).toBe("foe");
  });

  it("prefers a living actor's tag to an ally's corpse under the point", () => {
    const corpse = actor("corpse", 100, 70, 10, { team: "ally", dead: true });
    expect(actorAtPoint(atRest(arena([corpse, foe])), vec2(100, 70), tags)?.id).toBe("foe");
  });

  it("gives the same hit at any zoom, the boxes being world units", () => {
    const monk = actor("monk", 100, 100, 14, { team: "enemy", profession: "monk" });
    for (const zoom of [0.5, 2]) {
      const tag = nameTagBox(monk, 40, 14, zoom, false);
      const onTag = vec2((tag.left + tag.right) / 2, (tag.top + tag.bottom) / 2);
      expect(actorAtPoint(atRest(arena([monk])), onTag, new Map([["monk", tag]]))?.id).toBe("monk");
    }
  });
});

describe("nameTagBox (#2738)", () => {
  it("covers the glyph and the label, as tall as the taller", () => {
    const monk = actor("m", 200, 100, 14, { profession: "monk" });
    const layout = nameplateLayout(monk, 40, 1, false);
    expect(nameTagBox(monk, 40, 14, 1, false)).toEqual({
      left: (layout.glyphX ?? 0) - PROFESSION_GLYPH_SIZE / 2,
      top: layout.bottom - Math.max(14, PROFESSION_GLYPH_SIZE),
      right: layout.textX + 20,
      bottom: layout.bottom,
    });
  });

  it("is the label alone with no profession", () => {
    const creature = actor("c", 200, 100, 10);
    const layout = nameplateLayout(creature, 40, 1, false);
    expect(nameTagBox(creature, 40, 14, 1, false)).toEqual({
      left: 180,
      top: layout.bottom - 14,
      right: 220,
      bottom: layout.bottom,
    });
  });

  it("spans more world zoomed out, as the screen-sized label does", () => {
    const creature = actor("c", 200, 100, 10);
    const near = nameTagBox(creature, 40, 14, 1, false);
    const wide = nameTagBox(creature, 40, 14, 0.5, false);
    expect(wide.right - wide.left).toBeCloseTo(2 * (near.right - near.left), 9);
    expect(wide.bottom - wide.top).toBeCloseTo(2 * (near.bottom - near.top), 9);
  });
});

describe("healthFraction", () => {
  it("is 1 at full health and 0 at none", () => {
    expect(healthFraction(actor("a", 0, 0, 14, { health: 500, maxHealth: 500 }))).toBe(1);
    expect(healthFraction(actor("a", 0, 0, 14, { health: 0, maxHealth: 500 }))).toBe(0);
  });

  it("is the ratio in between", () => {
    expect(healthFraction(actor("a", 0, 0, 14, { health: 250, maxHealth: 500 }))).toBe(0.5);
  });

  it("clamps rather than returning a value outside 0..1", () => {
    expect(healthFraction(actor("a", 0, 0, 14, { health: 900, maxHealth: 500 }))).toBe(1);
    expect(healthFraction(actor("a", 0, 0, 14, { health: -50, maxHealth: 500 }))).toBe(0);
  });

  it("does not divide by zero when maxHealth is zero", () => {
    expect(healthFraction(actor("a", 0, 0, 14, { health: 0, maxHealth: 0 }))).toBe(0);
  });
});

describe("area flashes", () => {
  const flash = {
    id: 1,
    position: vec2(0, 0),
    radius: 81,
    colour: 0,
    remainingSeconds: AREA_FLASH_SECONDS,
  };

  it("fade from full to nothing over their lifetime, then are gone", () => {
    expect(areaFlashAlpha(flash)).toBe(1);
    const half = decayAreaFlashes([flash], AREA_FLASH_SECONDS / 2);
    expect(half).toHaveLength(1);
    expect(areaFlashAlpha(half[0] ?? flash)).toBeCloseTo(0.5);
    expect(decayAreaFlashes(half, AREA_FLASH_SECONDS / 2)).toEqual([]);
  });

  it("never change their radius, and leave the input alone", () => {
    const [older] = decayAreaFlashes([flash], 0.1);
    expect(older?.radius).toBe(81);
    expect(flash.remainingSeconds).toBe(AREA_FLASH_SECONDS);
  });
});

describe("isStackedFigure (ADR-0057, #4286)", () => {
  it("draws a living body as a figure, standing or knocked down on its back", () => {
    expect(isStackedFigure(actor("a", 100, 100))).toBe(true);
    expect(isStackedFigure(actor("a", 100, 100, 14, { knockedDown: true }))).toBe(true);
  });

  it("keeps a knocked-down creature and a dead body flat", () => {
    for (const look of [
      "ghostly-hero",
      "beast",
      "bone-minion",
      "nature-spirit",
      "binding-spirit",
    ] as const) {
      expect(isStackedFigure(actor("c", 100, 100, 10, { creatureLook: look }))).toBe(false);
      expect(
        isStackedFigure(actor("c", 100, 100, 10, { creatureLook: look, knockedDown: true })),
      ).toBe(false);
    }
    expect(isStackedFigure(actor("a", 100, 100, 14, { dead: true }))).toBe(false);
    expect(isStackedFigure(actor("a", 100, 100, 14, { dead: true, knockedDown: true }))).toBe(
      false,
    );
  });
});

describe("nameLabelBottom", () => {
  it("keeps a living actor's name clear of its health and cast bars", () => {
    const living = actor("a", 100, 100);
    // The cast bar's top is 19 above the circle; the name sits above that.
    expect(nameLabelBottom(living, 1)).toBeLessThan(100 - 14 - 19);
  });

  it("lowers a corpse's name, which has no bars to clear", () => {
    expect(nameLabelBottom(actor("a", 100, 100, 14, { dead: true }), 1)).toBeGreaterThan(
      nameLabelBottom(actor("a", 100, 100), 1),
    );
  });

  it("rises over a standing figure and its badge, never a flat body (ADR-0057, #4031)", () => {
    expect(overheadRise(actor("a", 100, 100))).toBe(stackOverheadRise(14));
    // Clear of the badge's top, where the glyph rides.
    expect(14 + overheadRise(actor("a", 100, 100))).toBeGreaterThan(
      stackBadge(14).rise + stackBadge(14).radius,
    );
    expect(overheadRise(actor("a", 100, 100, 14, { dead: true }))).toBe(0);
    // A binding spirit's ghost (#4428) and a nature spirit's stag (#4430) stand
    // a body tall: their bars clear the head or the antlers, and they wear no
    // badge, which would only hide them.
    for (const creatureLook of ["binding-spirit", "nature-spirit"] as const) {
      expect(overheadRise(actor("a", 100, 100, 10, { creatureLook }))).toBeGreaterThan(0);
      expect(wearsFigureBadge(actor("a", 100, 100, 10, { creatureLook }))).toBe(false);
    }
    // A beast stands as a figure since #4173, so it wears the badge too.
    expect(overheadRise(actor("a", 100, 100, 10, { creatureLook: "beast" }))).toBeGreaterThan(0);
    expect(wearsFigureBadge(actor("a", 100, 100, 10, { creatureLook: "beast" }))).toBe(true);
  });

  it("stands a creature a character definition draws as tall as a body, its badge over its head (#5191)", () => {
    const guard = actor("g", 100, 100, 12, { creatureLook: "guard" });
    expect(figureTall(guard)).toBe(STACK_HEIGHT);
    expect(overheadRise(guard)).toBe(stackOverheadRise(12, STACK_HEIGHT));
    expect(bodyGlyphLayout(guard)).toMatchObject({
      y: 100 - stackBadge(12, STACK_HEIGHT).rise,
    });
  });

  it("lowers its bars and name to a lying figure's top, five steps up, knocked down (#4286)", () => {
    const down = actor("a", 100, 100, 14, { knockedDown: true });
    expect(figureTall(down)).toBe(5 * STACK_STEP);
    expect(overheadRise(down)).toBe(stackOverheadRise(14, 5 * STACK_STEP));
    expect(overheadRise(down)).toBeGreaterThan(0);
    expect(overheadRise(down)).toBeLessThan(overheadRise(actor("a", 100, 100)));
  });

  it("keeps the gap over the cast bar the same on screen at every zoom (#456)", () => {
    const living = actor("a", 100, 100);
    for (const zoom of [0.26, 0.65, 1]) {
      // The cast bar's top scales with the world; the gap above it does not.
      const gap = (100 - 14 - overheadRise(living) - 19 - nameLabelBottom(living, zoom)) * zoom;
      expect(gap).toBeCloseTo(3, 9);
    }
  });
});

describe("placeFloatingText", () => {
  let nextId = 0;
  const text = (anchorId: string, remainingSeconds = FLOATING_TEXT_SECONDS): FloatingText => {
    nextId += 1;
    return {
      id: nextId,
      anchorId,
      text: "−10",
      position: vec2(100, 100),
      lift: 0,
      colour: 0xff7b72,
      weight: "normal",
      align: "start",
      remainingSeconds,
    };
  };
  /** Add texts one by one, as the scene does, and say where each one is now. */
  const burst = (texts: FloatingText[], zoom = 1): number[] => {
    const placed: FloatingText[] = [];
    for (const incoming of texts) {
      const next = placeFloatingText(placed, incoming, zoom);
      if (next !== undefined) {
        placed.push(next);
      }
    }
    return placed.map((floating) => floatingTextY(floating, zoom));
  };

  it("stacks hits landing together a line apart, newest on top (#54)", () => {
    expect(burst([text("b"), text("b"), text("b")])).toEqual([
      100,
      100 - FLOATING_TEXT_LINE,
      100 - 2 * FLOATING_TEXT_LINE,
    ]);
  });

  it("leaves a number alone once the last one has risen out of its way", () => {
    // A second old: risen 24px, well clear of a fresh number.
    expect(burst([text("b", FLOATING_TEXT_SECONDS - 1), text("b")])).toEqual([76, 100]);
  });

  it("lifts past an old number only as far as it has to", () => {
    // Half a second old: risen 12px, so the new one goes a line above it.
    const ys = burst([text("b", FLOATING_TEXT_SECONDS - 0.5), text("b")]);
    expect(ys[1]).toBeCloseTo(88 - FLOATING_TEXT_LINE, 6);
  });

  it("stacks and rises in screen px, so a zoomed-out line is more world (#456)", () => {
    for (const zoom of [0.26, 0.65, 1]) {
      const [first = 0, second = 0] = burst([text("b"), text("b")], zoom);
      expect((first - second) * zoom).toBeCloseTo(FLOATING_TEXT_LINE, 9);
    }
    const older = text("b", FLOATING_TEXT_SECONDS - 1);
    // A second's 24 px rise, on screen.
    expect((100 - floatingTextY(older, 0.5)) * 0.5).toBeCloseTo(24, 9);
  });

  it("makes no room for numbers over somebody else", () => {
    expect(burst([text("a"), text("b")])).toEqual([100, 100]);
  });

  it("never stacks more than FLOATING_TEXT_STACK over one actor, even from a stream", () => {
    // A status ticking at 20 Hz for one text lifetime: 24 texts.
    let live: FloatingText[] = [];
    let tallest = 0;
    for (let tick = 0; tick < 24; tick += 1) {
      for (const floating of live) {
        floating.remainingSeconds -= 0.05;
      }
      live = live.filter((floating) => floating.remainingSeconds > 0);
      const placed = placeFloatingText(live, text("b"), 1);
      if (placed !== undefined) {
        live.push(placed);
      }
      expect(live.length).toBeLessThanOrEqual(FLOATING_TEXT_STACK);
      tallest = Math.max(tallest, ...live.map((floating) => 100 - floatingTextY(floating, 1)));
    }
    // A column of FLOATING_TEXT_STACK lines, plus how far one rises in its life.
    expect(tallest).toBeLessThanOrEqual((FLOATING_TEXT_STACK - 1) * FLOATING_TEXT_LINE + 24 * 1.2);
  });
});

describe("spiritRingAlpha (#3306)", () => {
  const spirit = actor("winds", 100, 100, 10, { creatureLook: "binding-spirit", auraRadius: 1190 });
  const arena = (overrides: Partial<ArenaSnapshot>): ArenaSnapshot => ({
    ...EMPTY_SNAPSHOT,
    actors: [spirit],
    ...overrides,
  });

  it("rings a living spirit faintly, and stronger while you target or hover it", () => {
    expect(spiritRingAlpha(arena({}), spirit)).toBe(0.18);
    expect(spiritRingAlpha(arena({ targetId: "winds" }), spirit)).toBe(0.45);
    expect(spiritRingAlpha(arena({ hoverId: "winds" }), spirit)).toBe(0.45);
    expect(spiritRingAlpha(arena({ targetId: "someone" }), spirit)).toBe(0.18);
  });

  it("rings no dead spirit, no spirit without an aura, and no other creature", () => {
    expect(spiritRingAlpha(arena({}), { ...spirit, dead: true })).toBeUndefined();
    expect(spiritRingAlpha(arena({}), { ...spirit, auraRadius: undefined })).toBeUndefined();
    expect(spiritRingAlpha(arena({}), { ...spirit, creatureLook: "beast" })).toBeUndefined();
    expect(spiritRingAlpha(arena({}), { ...spirit, creatureLook: undefined })).toBeUndefined();
  });
});

describe("nameShown (#253)", () => {
  const enemy = actor("enemy", 100, 100, 14, { team: "enemy" });
  const me = actor("me", 200, 100, 14, { team: "self" });
  const corpse = actor("corpse", 300, 100, 14, { team: "enemy", dead: true });
  const arena = (overrides: Partial<ArenaSnapshot>): ArenaSnapshot => ({
    ...EMPTY_SNAPSHOT,
    actors: [enemy, me, corpse],
    ...overrides,
  });

  it("shows your target's, the hovered body's, and every name under Ctrl", () => {
    expect(nameShown(arena({ targetId: "enemy" }), enemy)).toBe(true);
    expect(nameShown(arena({ hoverId: "enemy" }), enemy)).toBe(true);
    expect(nameShown(arena({ showAllNames: true }), enemy)).toBe(true);
  });

  it("hides every other name", () => {
    expect(nameShown(arena({}), enemy)).toBe(false);
    expect(nameShown(arena({ targetId: "corpse", hoverId: "me" }), enemy)).toBe(false);
  });

  it("never shows your own, whatever the rule", () => {
    expect(nameShown(arena({ targetId: "me" }), me)).toBe(false);
    expect(nameShown(arena({ hoverId: "me" }), me)).toBe(false);
    expect(nameShown(arena({ showAllNames: true }), me)).toBe(false);
  });

  it("shows a dead target's name, and the dead under Ctrl", () => {
    expect(nameShown(arena({ targetId: "corpse" }), corpse)).toBe(true);
    expect(nameShown(arena({ showAllNames: true }), corpse)).toBe(true);
  });

  it("does not mind a hovered id that is not in the snapshot", () => {
    expect(nameShown(arena({ hoverId: "gone" }), enemy)).toBe(false);
  });
});

describe("withNames (#253)", () => {
  const enemy = actor("enemy", 100, 100, 14, { team: "enemy" });
  const corpse = actor("corpse", 300, 100, 14, { team: "enemy", dead: true });
  const base: ArenaSnapshot = atRest({ ...EMPTY_SNAPSHOT, actors: [enemy, corpse] });

  it("hovers the living body under the cursor, as a click would target it", () => {
    expect(withNames(base, vec2(105, 100), false, new Map(), atRest(base).drawn).hoverId).toBe(
      "enemy",
    );
    expect(
      withNames(base, vec2(300, 100), false, new Map(), atRest(base).drawn).hoverId,
    ).toBeUndefined();
    expect(
      withNames(base, vec2(500, 500), false, new Map(), atRest(base).drawn).hoverId,
    ).toBeUndefined();
  });

  it("hovers a body by its name while Show names is held (#2738)", () => {
    const tags = new Map([["enemy", { left: 80, top: 60, right: 120, bottom: 76 }]]);
    expect(withNames(base, vec2(115, 65), true, tags, atRest(base).drawn).hoverId).toBe("enemy");
    expect(withNames(base, vec2(115, 65), false, tags, atRest(base).drawn).hoverId).toBeUndefined();
  });

  it("hovers nothing once the cursor has left, and carries Ctrl through", () => {
    const named = withNames(base, undefined, true, new Map(), atRest(base).drawn);
    expect(named.hoverId).toBeUndefined();
    expect(named.showAllNames).toBe(true);
    expect(named.actors).toBe(base.actors);
  });
});

describe("offhandMarkLayout (#276)", () => {
  const R = 14;
  const X = 100;
  const Y = 100;
  const FACINGS = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

  /** Points on both edges of the casing, the widest thing the mark paints. */
  function painted(mark: OffhandMarkLayout): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    for (const offset of [-mark.casing / 2, mark.casing / 2]) {
      for (let k = 0; k <= 24; k += 1) {
        if (mark.kind === "arc") {
          const angle = mark.from + ((mark.to - mark.from) * k) / 24;
          const radius = mark.radius + offset;
          points.push({
            x: mark.x + Math.cos(angle) * radius,
            y: mark.y + Math.sin(angle) * radius,
          });
        } else {
          const angle = (k * 2 * Math.PI) / 24;
          const radius = mark.radius + offset;
          points.push({
            x: mark.x + Math.cos(angle) * radius,
            y: mark.y + Math.sin(angle) * radius,
          });
        }
      }
    }
    return points;
  }

  /** Signed angle from the facing to the point, in degrees; negative is left (y down). */
  function bearing(point: { x: number; y: number }, facing: number): number {
    const raw = Math.atan2(point.y - Y, point.x - X) - facing;
    return (Math.atan2(Math.sin(raw), Math.cos(raw)) * 180) / Math.PI;
  }

  it("draws nothing without an off-hand", () => {
    expect(offhandMarkLayout(X, Y, R, 0, undefined)).toBeUndefined();
  });

  it("makes the shield an arc on the body at r + 3.5, cased 5 under 3", () => {
    expect(offhandMarkLayout(X, Y, R, 0, "shield")).toEqual({
      kind: "arc",
      x: X,
      y: Y,
      radius: R + 3.5,
      from: (-105 * Math.PI) / 180,
      to: (-45 * Math.PI) / 180,
      casing: 5,
      core: 3,
    });
  });

  it("makes the focus a 1.75 ring at r + 3.5, 75° left, cased 3 under 1.5", () => {
    const mark = offhandMarkLayout(X, Y, R, 0, "focus");
    expect(mark?.kind).toBe("ring");
    expect(mark?.radius).toBe(1.75);
    expect(mark?.casing).toBe(3);
    expect(mark?.core).toBe(1.5);
    expect(Math.hypot((mark?.x ?? 0) - X, (mark?.y ?? 0) - Y)).toBeCloseTo(R + 3.5, 9);
  });

  for (const offhand of ["shield", "focus"] as const) {
    it(`keeps the ${offhand} inside r + 7, left of the facing, clear of the weapon's 25°`, () => {
      for (const facing of FACINGS) {
        const mark = offhandMarkLayout(X, Y, R, facing, offhand);
        expect(mark).toBeDefined();
        if (mark === undefined) {
          continue;
        }
        for (const point of painted(mark)) {
          expect(Math.hypot(point.x - X, point.y - Y)).toBeLessThanOrEqual(R + 7 + 1e-9);
          const off = bearing(point, facing);
          // Left of the facing, never inside the weapon mark's corridor.
          expect(off, `facing ${String(facing)}`).toBeLessThan(-25);
          expect(off).toBeGreaterThan(-180);
        }
      }
    });
  }

  it("turns with the body: facing south puts it east, facing north puts it west", () => {
    const south = offhandMarkLayout(X, Y, R, Math.PI / 2, "focus");
    const north = offhandMarkLayout(X, Y, R, -Math.PI / 2, "focus");
    expect(south?.x ?? 0).toBeGreaterThan(X);
    expect(north?.x ?? 0).toBeLessThan(X);
  });
});

describe("nameplateLayout (#281)", () => {
  it("centres glyph, gap and name together on the body, on the name's bottom", () => {
    const monk = actor("m", 200, 100, 14, { profession: "monk" });
    const layout = nameplateLayout(monk, 40, 1, false);
    const glyphLeft = (layout.glyphX ?? 0) - PROFESSION_GLYPH_SIZE / 2;
    const textRight = layout.textX + 40 / 2;
    expect((glyphLeft + textRight) / 2).toBeCloseTo(200, 9);
    // Glyph, then a 2 px gap, then the name.
    expect(layout.textX - 20 - ((layout.glyphX ?? 0) + PROFESSION_GLYPH_SIZE / 2)).toBeCloseTo(
      2,
      9,
    );
    expect(layout.bottom).toBe(nameLabelBottom(monk, 1));
  });

  it("lays glyph, gap and name out in screen px, so they span more world zoomed out (#456)", () => {
    const monk = actor("m", 200, 100, 14, { profession: "monk" });
    const near = nameplateLayout(monk, 40, 1, false);
    const wide = nameplateLayout(monk, 40, 0.5, false);
    expect(wide.textX - 200).toBeCloseTo(2 * (near.textX - 200), 9);
    expect(wide.glyphX ?? 0).toBeCloseTo(200 + 2 * ((near.glyphX ?? 0) - 200), 9);
  });

  it("moves the glyph left with a longer name", () => {
    const monk = actor("m", 200, 100, 14, { profession: "monk" });
    expect(nameplateLayout(monk, 120, 1, false).glyphX ?? 0).toBeLessThan(
      nameplateLayout(monk, 40, 1, false).glyphX ?? 0,
    );
  });

  it("centres the glyph alone on a zero-width name", () => {
    const layout = nameplateLayout(actor("m", 200, 100, 14, { profession: "monk" }), 0, 1, false);
    expect(
      (layout.glyphX ?? 0) + (PROFESSION_GLYPH_SIZE + 2) / 2 - PROFESSION_GLYPH_SIZE / 2,
    ).toBeCloseTo(200, 9);
  });

  it("centres the name alone, with no glyph, for no profession", () => {
    const layout = nameplateLayout(actor("d", 200, 100), 40, 1, false);
    expect(layout.glyphX).toBeUndefined();
    expect(layout.textX).toBe(200);
  });

  it("puts a drawn signet between glyph and name, all centred together (#2805)", () => {
    const monk = actor("m", 200, 100, 14, { profession: "monk", signet: 42 });
    const layout = nameplateLayout(monk, 40, 1, true);
    const glyphRight = (layout.glyphX ?? 0) + PROFESSION_GLYPH_SIZE / 2;
    const signetLeft = (layout.signetX ?? 0) - NAMEPLATE_SIGNET_SIZE / 2;
    const signetRight = (layout.signetX ?? 0) + NAMEPLATE_SIGNET_SIZE / 2;
    expect(signetLeft - glyphRight).toBeCloseTo(2, 9);
    expect(layout.textX - 20 - signetRight).toBeCloseTo(2, 9);
    expect(((layout.glyphX ?? 0) - PROFESSION_GLYPH_SIZE / 2 + layout.textX + 20) / 2).toBeCloseTo(
      200,
      9,
    );
  });

  it("leaves no gap for a signet not loaded yet, nor for none, as over a bot (#2805)", () => {
    const plain = nameplateLayout(actor("m", 200, 100, 14, { profession: "monk" }), 40, 1, false);
    const loading = actor("m", 200, 100, 14, { profession: "monk", signet: 42 });
    expect(nameplateLayout(loading, 40, 1, false)).toEqual(plain);
    const bot = actor("b", 200, 100, 14, { profession: "monk", bot: true });
    expect(nameplateLayout(bot, 40, 1, true)).toEqual(plain);
    expect(plain.signetX).toBeUndefined();
  });

  it("puts a ghost's leader's signet between its lead and the name, all centred (#3252)", () => {
    const ghost = actor("g", 200, 100, 14, { nameLead: "Ghostly Hero ›", signet: 42 });
    const layout = nameplateLayout(ghost, 40, 1, true, 84);
    const leadRight = (layout.leadX ?? 0) + 42;
    const signetLeft = (layout.signetX ?? 0) - NAMEPLATE_SIGNET_SIZE / 2;
    const signetRight = (layout.signetX ?? 0) + NAMEPLATE_SIGNET_SIZE / 2;
    expect(signetLeft).toBeGreaterThan(leadRight);
    expect(layout.textX - 20).toBeGreaterThan(signetRight);
    expect(((layout.leadX ?? 0) - 42 + layout.textX + 20) / 2).toBeCloseTo(200, 9);
    const box = nameTagBox(ghost, 40, 14, 1, true, 84);
    expect(box.left).toBeCloseTo((layout.leadX ?? 0) - 42, 9);
    expect((box.left + box.right) / 2).toBeCloseTo(200, 9);
  });

  it("lays out a lead with no signet as text alone, centred (#3252)", () => {
    const ghost = actor("g", 200, 100, 14, { nameLead: "Ghostly Hero ›" });
    const layout = nameplateLayout(ghost, 40, 1, true, 84);
    expect(layout.signetX).toBeUndefined();
    expect(layout.textX - 20).toBeGreaterThan((layout.leadX ?? 0) + 42);
    expect(((layout.leadX ?? 0) - 42 + layout.textX + 20) / 2).toBeCloseTo(200, 9);
    expect(nameplateLayout(actor("d", 200, 100), 40, 1, false).leadX).toBeUndefined();
  });

  it("widens the name tag's box by the signet only when it is drawn (#2805)", () => {
    const marked = actor("m", 200, 100, 14, { signet: 42 });
    const without = nameTagBox(marked, 40, 14, 1, false);
    const drawn = nameTagBox(marked, 40, 14, 1, true);
    expect(drawn.right - drawn.left - (without.right - without.left)).toBeCloseTo(
      NAMEPLATE_SIGNET_SIZE + 2,
      9,
    );
    expect(drawn.bottom - drawn.top).toBe(NAMEPLATE_SIGNET_SIZE);
  });
});

describe("bodyGlyphLayout (#1037)", () => {
  it("puts a 13 u glyph on a standing figure's badge, pale and opaque (ADR-0057)", () => {
    const layout = bodyGlyphLayout(actor("m", 200, 100, 14, { profession: "monk" }));
    expect(layout).toEqual({
      glyph: { kind: "profession", profession: "monk" },
      x: 200,
      y: 100 - stackBadge(14).rise,
      size: 13,
      tint: STACK_GLYPH_TINT,
      alpha: 1,
    });
    expect(BODY_GLYPH_SIZE).toBe(13);
    expect(BODY_GLYPH_ALPHA).toBe(0.6);
  });

  it("greys a corpse's glyph at full opacity, same size", () => {
    const layout = bodyGlyphLayout(
      actor("m", 200, 100, 14, { profession: "necromancer", dead: true }),
    );
    expect(layout).toMatchObject({ size: 13, tint: DEAD_COLOUR, alpha: 1, x: 200, y: 100 });
  });

  it("darkens an exploited corpse's glyph (#466)", () => {
    const layout = bodyGlyphLayout(
      actor("m", 200, 100, 14, { profession: "necromancer", dead: true, exploited: true }),
    );
    expect(layout).toMatchObject({ tint: EXPLOITED_CORPSE_COLOUR, alpha: 1 });
  });

  it("keeps a knocked-down body's glyph on its badge, over its lying figure (#4286)", () => {
    const down = actor("m", 200, 100, 14, { profession: "warrior", knockedDown: true });
    expect(bodyGlyphLayout(down)).toMatchObject({
      x: 200,
      y: 100 - stackBadge(14, figureTall(down)).rise,
      size: 13,
      tint: STACK_GLYPH_TINT,
      alpha: 1,
    });
  });

  it("fills a body's badge glyph with its secondary's colour, pale with none (#4506)", () => {
    const mesmer = actor("m", 200, 100, 14, { profession: "monk", secondaryProfession: "mesmer" });
    expect(bodyGlyphLayout(mesmer)).toMatchObject({
      glyph: { kind: "profession", profession: "monk" },
      tint: 0xe87fd0,
      alpha: 1,
    });
    expect(PROFESSION_COLOUR.mesmer).toBe(0xe87fd0);
    const down = actor("m", 200, 100, 14, {
      profession: "warrior",
      secondaryProfession: "necromancer",
      knockedDown: true,
    });
    expect(bodyGlyphLayout(down)).toMatchObject({ tint: PROFESSION_COLOUR.necromancer });
    const dead = actor("m", 200, 100, 14, {
      profession: "monk",
      secondaryProfession: "mesmer",
      dead: true,
    });
    expect(bodyGlyphLayout(dead)).toMatchObject({ tint: DEAD_COLOUR });
  });

  it("draws none without a profession", () => {
    expect(bodyGlyphLayout(actor("m", 200, 100))).toBeUndefined();
  });

  it("gives a creature its kind's glyph, opaque, and keeps its size knocked down (#1162)", () => {
    for (const look of CREATURE_LOOKS.filter(
      (look) => !isSpiritLook(look) && creatureStack(look) === undefined,
    )) {
      const standing = bodyGlyphLayout(actor("c", 200, 100, 10, { creatureLook: look }));
      expect(standing).toEqual({
        glyph: { kind: "creature", look },
        x: 200,
        y: 100,
        size: CREATURE_GLYPH_SIZE,
        tint: BODY_EDGE,
        alpha: 1,
      });
      expect(
        bodyGlyphLayout(actor("c", 200, 100, 10, { creatureLook: look, knockedDown: true })),
      ).toEqual(standing);
    }
  });

  it("puts a standing minion's glyph on a badge over its own figure's height, its bar over that (#4172)", () => {
    const rise = (look: CreatureLook): number =>
      overheadRise(actor("c", 200, 100, 10, { creatureLook: look }));
    for (const look of ["bone-minion", "bone-horror", "flesh-golem"] as const) {
      const minion = actor("c", 200, 100, 10, { creatureLook: look });
      expect(bodyGlyphLayout(minion)).toMatchObject({
        x: 200,
        y: 100 - stackBadge(10, figureTall(minion)).rise,
        tint: STACK_GLYPH_TINT,
      });
      expect(rise(look)).toBe(stackOverheadRise(10, figureTall(minion)));
      expect(figureTall(minion)).toBeGreaterThan(0);
      // Dead or knocked down it is its disc again, its glyph on the disc.
      for (const fallen of [{ dead: true }, { knockedDown: true }]) {
        const down = actor("c", 200, 100, 10, { creatureLook: look, ...fallen });
        expect(bodyGlyphLayout(down)).toMatchObject({ x: 200, y: 100 });
        expect(overheadRise(down)).toBe(0);
      }
    }
    expect(rise("bone-minion")).toBeLessThan(rise("bone-horror"));
    expect(rise("bone-horror")).toBeLessThan(rise("flesh-golem"));
    expect(rise("flesh-golem")).toBeGreaterThan(stackOverheadRise(10));
  });

  it("puts a standing Ghostly Hero's glyph on its figure's badge, as a player's, and clears its bar over it (#4171)", () => {
    const ghost = actor("c", 200, 100, 10, { creatureLook: "ghostly-hero" });
    expect(bodyGlyphLayout(ghost)).toMatchObject({
      x: 200,
      y: 100 - stackBadge(10).rise,
      tint: STACK_GLYPH_TINT,
    });
    expect(overheadRise(ghost)).toBe(stackOverheadRise(10));
    // Knocked down it is its disc again, its glyph pale on it (#1377).
    const down = actor("c", 200, 100, 10, { creatureLook: "ghostly-hero", knockedDown: true });
    expect(bodyGlyphLayout(down)).toMatchObject({ x: 200, y: 100, tint: GHOST_GLYPH_TINT });
    expect(overheadRise(down)).toBe(0);
  });

  it("gives a living spirit none, its wisp is its glyph, and greys a dead one's (#3306)", () => {
    expect(
      bodyGlyphLayout(actor("c", 200, 100, 10, { creatureLook: "binding-spirit" })),
    ).toBeUndefined();
    expect(
      bodyGlyphLayout(actor("c", 200, 100, 10, { creatureLook: "binding-spirit", dead: true })),
    ).toMatchObject({ glyph: { kind: "creature", look: "binding-spirit" }, tint: DEAD_COLOUR });
  });

  it("greys a dead pet's glyph (#1162)", () => {
    expect(
      bodyGlyphLayout(actor("c", 200, 100, 10, { creatureLook: "beast", dead: true })),
    ).toMatchObject({ glyph: { kind: "creature", look: "beast" }, tint: DEAD_COLOUR, alpha: 1 });
  });
});

describe("picked where drawn, on every layer (#3634)", () => {
  // Ground on layer 1, so layer 0 is a tunnel under it, drawn lower.
  const GROUND = 1;
  const at = vec2(500, 500);
  interface Row {
    readonly kind: string;
    readonly radius: number;
    /** Record it on `layer` as the draw code does; the lift it is drawn by. */
    readonly record: (out: DrawnClickable[], layer: number) => number;
  }
  const rows: readonly Row[] = [
    {
      kind: "switch",
      radius: SWITCH_PICK_RADIUS,
      record: (out, layer) =>
        recordSwitch(
          out,
          { id: "switch", mark: "west", position: at, layer, up: true, targets: [] },
          GROUND,
          0,
        ),
    },
    {
      kind: "flag",
      radius: FLAG_PICK_RADIUS,
      record: (out, layer) =>
        recordFlag(
          out,
          {
            id: "flag",
            kind: "flag",
            team: "ally",
            position: at,
            layer,
            spot: { place: "home" },
          },
          GROUND,
          0,
        ),
    },
    {
      kind: "stand",
      radius: STAND_RADIUS,
      record: (out, layer) =>
        recordStand(
          out,
          { id: "stand", position: at, layer, holder: undefined, held: 0 },
          GROUND,
          0,
        ),
    },
    {
      kind: "body",
      radius: 14,
      record: (out, layer) => {
        // The scene draws a settled body lifted by its layer's height.
        const lift = elevationOf(layer, GROUND);
        recordBody(out, actor("body", at.x, at.y - lift), 0);
        return lift;
      },
    },
  ];
  for (const { kind, radius, record } of rows) {
    for (const layer of [0, 1, 2, 3]) {
      it(`picks a ${kind} on layer ${String(layer)} at its drawn centre, not its ground point`, () => {
        const drawn: DrawnClickable[] = [];
        const lift = record(drawn, layer);
        expect(lift).toBe((layer - GROUND) * ELEVATION_STEP);
        expect(pickAt(drawn, { x: at.x, y: at.y - lift })?.id).toBe(kind);
        if (Math.abs(lift) >= radius) {
          expect(pickAt(drawn, at)).toBeUndefined();
        }
      });
    }
  }

  it("picks a breakable wall on a deck by its lifted top, not its footprint", () => {
    const structure = { ground: 0, layerCount: 2 };
    const outline = [vec2(0, 100), vec2(60, 100), vec2(60, 116), vec2(0, 116)];
    const drawn: DrawnClickable[] = [];
    recordBreakable(
      drawn,
      {
        id: "wall",
        layer: 1,
        outline,
        health: 10,
        maxHealth: 10,
        wall: { kind: "rect", x: 0, y: 100, width: 60, height: 16 },
        target: undefined,
        statue: false,
      },
      structure,
      0,
    );
    expect(pickAt(drawn, vec2(30, 108 - ELEVATION_STEP))?.id).toBe("wall");
    expect(pickAt(drawn, vec2(30, 108))).toBeUndefined();
  });

  it("follows a body mid-climb: the eased lift it is drawn with, not its layer's", () => {
    // Halfway up to a deck, drawn 28 above its point.
    const drawn: DrawnClickable[] = [];
    recordBody(drawn, actor("climber", 500, 500 - ELEVATION_STEP / 2), 0);
    expect(pickAt(drawn, vec2(500, 500 - ELEVATION_STEP / 2))?.id).toBe("climber");
    expect(pickAt(drawn, vec2(500, 500 - ELEVATION_STEP))).toBeUndefined();
    expect(pickAt(drawn, vec2(500, 500))).toBeUndefined();
  });
});

describe("a knocked-down body is picked where its figure lies (#4286)", () => {
  // Lying east, its head about 2.3 radii west of its feet.
  const down = actor("down", 500, 500, 14, { knockedDown: true, facing: 0 });

  it("picks it by the head, the torso and the feet", () => {
    const drawn: DrawnClickable[] = [];
    recordBody(drawn, down, 0);
    for (const x of [470, 485, 500]) {
      expect(pickAt(drawn, vec2(x, 500))?.id).toBe("down");
    }
    expect(actorAtPoint(atRest({ ...EMPTY_SNAPSHOT, actors: [down] }), vec2(470, 500))?.id).toBe(
      "down",
    );
  });

  it("misses past its feet and beside it, and a standing body by its head", () => {
    const drawn: DrawnClickable[] = [];
    recordBody(drawn, down, 0);
    expect(pickAt(drawn, vec2(516, 500))).toBeUndefined();
    expect(pickAt(drawn, vec2(485, 516))).toBeUndefined();
    const standing: DrawnClickable[] = [];
    recordBody(standing, { ...down, knockedDown: false }, 0);
    expect(pickAt(standing, vec2(470, 500))).toBeUndefined();
  });
});
