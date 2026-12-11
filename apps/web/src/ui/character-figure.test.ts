import { BUILDS, HEIGHTS, packEmblem } from "@vibewars/game-protocol";
import { describe, expect, it } from "vitest";

import {
  NO_UPGRADES,
  MINIMAL_GW_INSPIRED_PVP_V1,
  MatchSimulation,
  PROFESSIONS,
  STARTER_BUILDS,
  loadoutSpec,
  resolveJoinLoadout,
  resolveLoadout,
  type PlayerBuild,
} from "@vibewars/game-core";

import { AVERAGE_BODY } from "../render/figure-body.js";
import { REST_FRAME } from "../render/attack-clock.js";
import { capeLook, presetEmblem } from "../render/cape-shape.js";
import { fromPlayerBuild, toPlayerBuild } from "../storage/build-validation.js";
import type { StoredCharacter } from "../storage/schema.js";
import { newCharacter } from "./build-editor.js";
import {
  FIGURE_BOX,
  FIGURE_FRAME,
  boxDecor,
  characterAppearance,
  figureBody,
  matchDecor,
  paintFigure,
  type FigureContext,
  type FigureWearing,
} from "./character-figure.js";
import { teamColour } from "../render/arena-snapshot.js";
import { armLookOf } from "../render/arm-geometry.js";
import { HELD_ITEMS, armSprites, heldPhysique, heldSprites } from "../render/held-pose.js";
import { type Painter, type StandingBody } from "../render/body-painter.js";
import {
  STACK_SHADOW_ALPHA,
  bucketFacing,
  capeSlices,
  headingBucket,
  stackBadge,
  stackLayers,
  stackShade,
  stackSlices,
  stackTones,
} from "../render/sprite-stack.js";
import { WARRIOR_OUTFIT } from "../render/profession-outfits.js";
import { STACK_BAKE_RADIUS, STACK_BAKE_SCALE } from "../render/stack-atlas.js";

/** No professions: the bare body, in the warrior's outfit. */
const BARE: FigureWearing = { primary: undefined, secondary: undefined, physique: AVERAGE_BODY };

const RULES = MINIMAL_GW_INSPIRED_PVP_V1;

function starter(profession: PlayerBuild["primaryProfession"]): PlayerBuild {
  const build = STARTER_BUILDS.find((b) => b.primaryProfession === profession);
  if (build === undefined) {
    throw new Error(`no ${profession} starter`);
  }
  return build;
}

const stored = (build: PlayerBuild): StoredCharacter => fromPlayerBuild(build, "c1", 0);

/**
 * What a match sends for `character`, seated as `match-host.ts` seats a
 * player: its build as the wire carries it, through the join checks,
 * resolved, made a body in a simulation, and that body's weapon and
 * off-hand read as the host reads them for the snapshot.
 */
function hostHeld(character: StoredCharacter): {
  readonly weaponId: string;
  readonly offhandId: string | undefined;
} {
  const wire: unknown = JSON.parse(JSON.stringify(toPlayerBuild(character)));
  const { loadout } = resolveJoinLoadout(wire, RULES.attributes, () => 0);
  const resolved = resolveLoadout(
    {
      primaryProfession: loadout.primaryProfession,
      secondaryProfession: loadout.secondaryProfession,
      allocatedRanks: loadout.attributeRanks,
      equipment: loadout.equipment,
    },
    RULES.combat,
  );
  const sim = new MatchSimulation({ seed: 1 });
  const body = sim.add({
    id: "p1",
    team: 0,
    skillBar: loadout.skillBar,
    ...loadoutSpec(resolved),
    spawn: { x: 100, y: 100 },
    facing: 0,
  });
  return {
    weaponId: body.combatant.equipment.mainHand.weapon.id,
    offhandId: body.combatant.equipment.offhandId,
  };
}

describe("characterAppearance (#1250)", () => {
  it("gives a sword Warrior the sword and shield a match gives it", () => {
    const sworded = STARTER_BUILDS.find((build) => build.name === "June Star Burst (W/E)");
    if (sworded === undefined) {
      throw new Error("no June Star Burst (W/E)");
    }
    const warrior = stored(sworded);
    expect(characterAppearance(warrior)).toEqual({ weaponId: "sword", offhandId: "shield" });
    expect(characterAppearance(warrior)).toEqual(hostHeld(warrior));
  });

  it("gives a Ranger with a longbow its longbow and no off-hand", () => {
    const build = starter("ranger");
    const [set1, ...spare] = build.equipment.weaponSets;
    const longbow = stored({
      ...build,
      equipment: {
        ...build.equipment,
        weaponSets: [
          {
            ...set1,
            mainHand: { weaponId: "longbow", requirementAttributeId: null, upgrades: NO_UPGRADES },
          },
          ...spare,
        ],
      },
    });
    expect(characterAppearance(longbow)).toEqual({ weaponId: "longbow", offhandId: undefined });
    expect(characterAppearance(longbow)).toEqual(hostHeld(longbow));
  });

  it("gives a fresh character, empty bar and all, the sword it plays with (#1290)", () => {
    const fresh = newCharacter("c1");
    expect(characterAppearance(fresh).weaponId).toBe("sword");
    expect(characterAppearance(fresh)).toEqual(hostHeld(fresh));
  });

  it("gives an invalid build no weapon and no off-hand: its starter is random", () => {
    const illegal = stored({
      ...starter("ranger"),
      attributes: [{ attributeId: "ranger.marksmanship", rank: 99 }],
    });
    expect(characterAppearance(illegal)).toEqual({ weaponId: undefined, offhandId: undefined });
  });
});

describe("figureBody (#1250, #4032)", () => {
  it("is your own body at rest, turned three-quarter towards you", () => {
    const body = figureBody({ weaponId: "sword", offhandId: "shield" }, undefined);
    expect(body).toMatchObject({
      r: RULES.collision.playerRadius,
      facing: Math.PI / 4,
      team: "self",
      weaponId: "sword",
      offhandId: "shield",
      frame: REST_FRAME,
      cape: undefined,
    });
    expect(body.x).toBeCloseTo(FIGURE_FRAME / 2);
  });

  it("stands in the same place at the same size with a cape or without (#4082)", () => {
    const worn = figureBody({ weaponId: "sword", offhandId: "shield" }, cape);
    const bare = figureBody({ weaponId: "sword", offhandId: "shield" }, undefined);
    expect([worn.x, worn.y, worn.r]).toEqual([bare.x, bare.y, bare.r]);
    expect(drawn(worn).body).toEqual(drawn(bare).body);
  });

  it("puts the badge behind the head, never over the visor (#4082)", () => {
    const body = figureBody({ weaponId: "sword", offhandId: "shield" }, cape);
    const { badge } = boxDecor(body);
    const tones = { ...stackTones(0, undefined, WARRIOR_OUTFIT, undefined), visor: 0xff00ff };
    const visor = stackLayers(
      stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY),
      bucketFacing(headingBucket(body.facing)),
      body.r,
      tones,
      "average",
    )
      .filter((layer) => layer.colour === 0xff00ff)
      .flatMap((layer) => layer.points);
    expect(visor.length).toBeGreaterThan(0);
    for (const point of visor) {
      expect(Math.hypot(body.x + point.x - badge.x, body.y + point.y - badge.y)).toBeGreaterThan(
        stackBadge(body.r).radius + 1,
      );
    }
  });

  it("holds the weapon and off-hand as sprite stacks, over and under the figure (#4348)", () => {
    const body = figureBody({ weaponId: "sword", offhandId: "shield" }, undefined);
    const { context, fills } = recording();
    paintFigure(silent, context, body, BARE, "stand", boxDecor(body), () => undefined);
    const bare = figureBody({ weaponId: "sword", offhandId: undefined }, undefined);
    const alone = recording();
    paintFigure(silent, alone.context, bare, BARE, "stand", boxDecor(bare), () => undefined);
    expect(fills.length).toBeGreaterThan(alone.fills.length);
    expect(alone.fills.length).toBeGreaterThan(arenaFills(bare).length);
  });

  it("fills about nine tenths of its box at either size, nothing past its edges (#4082)", () => {
    for (const worn of [cape, undefined]) {
      for (const appearance of [
        { weaponId: "sword", offhandId: "shield" },
        { weaponId: "longbow", offhandId: undefined },
        { weaponId: "staff", offhandId: "focus" },
      ] as const) {
        const { all } = drawn(figureBody(appearance, worn));
        for (const box of [FIGURE_BOX.narrow, FIGURE_BOX.wide]) {
          const perUnit = box / FIGURE_FRAME;
          const side = Math.max(all.right - all.left, all.bottom - all.top) * perUnit;
          expect(side / box).toBeGreaterThanOrEqual(0.85);
          expect(side / box).toBeLessThanOrEqual(0.95);
          expect(Math.min(all.left, all.top) * perUnit).toBeGreaterThanOrEqual(0);
          expect(Math.max(all.right, all.bottom) * perUnit).toBeLessThanOrEqual(box);
        }
      }
    }
  });

  it("keeps every height and build, in every outfit, inside its box (#4176)", () => {
    const body = figureBody({ weaponId: "sword", offhandId: "shield" }, cape);
    for (const height of HEIGHTS) {
      for (const build of BUILDS) {
        for (const primary of [undefined, ...Object.values(PROFESSIONS).map(({ id }) => id)]) {
          const { all } = drawn(body, {
            primary,
            secondary: undefined,
            physique: { height, build },
          });
          expect(Math.min(all.left, all.top)).toBeGreaterThanOrEqual(0);
          expect(Math.max(all.right, all.bottom)).toBeLessThanOrEqual(FIGURE_FRAME);
        }
      }
    }
  });

  it("draws a Dervish by its definition: its own scythe, no item apart, its cape worn or not (#4919)", () => {
    const dervish: FigureWearing = { ...BARE, primary: "dervish" };
    const paint = (body: StandingBody): string[] => {
      const { context, fills } = recording();
      paintFigure(silent, context, body, dervish, "stand", boxDecor(body), () => undefined);
      return fills;
    };
    const armed = paint(figureBody({ weaponId: "scythe", offhandId: undefined }, undefined));
    const bare = paint(figureBody({ weaponId: undefined, offhandId: undefined }, undefined));
    expect(armed.length).toBeGreaterThan(0);
    // Holding nothing, or any other weapon (#4919), it is drawn without
    // its scythe: none of the blade's and the haft's shades.
    const scythe = armed.filter((fill) => !bare.includes(fill));
    expect(scythe.length).toBeGreaterThan(0);
    for (const held of [
      { weaponId: "sword", offhandId: undefined },
      { weaponId: "staff", offhandId: "focus" as const },
    ]) {
      const fills = paint(figureBody(held, undefined));
      expect(fills.filter((fill) => scythe.includes(fill))).toEqual([]);
    }
    // Its costume cape hangs without one worn (Q307): a worn one draws no second.
    const caped = paint(figureBody({ weaponId: "scythe", offhandId: undefined }, cape));
    expect(caped).toHaveLength(armed.length);
  });

  it("hangs a Warrior's cape only while one is worn (#5089)", () => {
    const warrior: FigureWearing = { ...BARE, primary: "warrior" };
    const paint = (body: StandingBody): string[] => {
      const { context, fills } = recording();
      paintFigure(silent, context, body, warrior, "stand", boxDecor(body), () => undefined);
      return fills;
    };
    const held = { weaponId: "sword", offhandId: "shield" } as const;
    const bare = paint(figureBody(held, undefined));
    const caped = paint(figureBody(held, cape));
    expect(bare.length).toBeGreaterThan(0);
    expect(caped.length).toBeGreaterThan(bare.length);
  });
});

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** The bounds of everything `body` draws in its box, as `wearing` dresses it, of its stacked body alone, and of its marks. */
function drawn(
  body: StandingBody,
  wearing: FigureWearing = BARE,
): { all: Bounds; body: Bounds; marks: Bounds } {
  const empty = (): Bounds => ({
    left: Infinity,
    right: -Infinity,
    top: Infinity,
    bottom: -Infinity,
  });
  const bounds = { all: empty(), body: empty(), marks: empty() };
  const grow = (into: Bounds, x: number, y: number, radius: number): void => {
    into.left = Math.min(into.left, x - radius);
    into.right = Math.max(into.right, x + radius);
    into.top = Math.min(into.top, y - radius);
    into.bottom = Math.max(into.bottom, y + radius);
  };
  let marking = false;
  const at = (x: number, y: number, radius = 0): void => {
    grow(bounds.all, x, y, radius);
    grow(marking ? bounds.marks : bounds.body, x, y, radius);
  };
  const { context } = recording(at);
  const decor = boxDecor(body);
  const painter: Painter = {
    ...silent,
    fillCircle: (x, y, radius) => {
      grow(bounds.all, x, y, radius);
      // The badge, its rim and its fill, before the glyph; the marks follow it.
    },
    strokeCircle: at,
    moveTo: at,
    lineTo: at,
    arc: (x, y, radius, from, to) => {
      // A shield is an arc, not a circle: as far as its points go, and its casing.
      for (let step = 0; step <= 16; step += 1) {
        const angle = from + ((to - from) * step) / 16;
        at(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 2.5);
      }
    },
    fillPoints: (points) => {
      for (const point of points) {
        at(point.x, point.y);
      }
    },
  };
  paintFigure(painter, context, body, wearing, "stand", decor, () => {
    marking = true;
  });
  return bounds;
}

/** A guild cape in purple and white. */
const cape = capeLook({
  main: "a078e0",
  trim: "f2f2f2",
  emblemColours: ["f2f2f2"],
  emblem: packEmblem(presetEmblem("diamond")),
});

/** A painter that draws nothing. */
const silent: Painter = {
  fillStyle: () => undefined,
  lineStyle: () => undefined,
  fillCircle: () => undefined,
  strokeCircle: () => undefined,
  beginPath: () => undefined,
  moveTo: () => undefined,
  lineTo: () => undefined,
  arc: () => undefined,
  strokePath: () => undefined,
  fillPoints: () => undefined,
};

/**
 * A figure context that hands every point it draws to `at`, placed by its
 * translate and scale, and keeps the colour of every polygon it fills.
 */
function recording(at: (x: number, y: number, radius?: number) => void = () => undefined): {
  readonly context: FigureContext;
  readonly fills: string[];
  /** Every filled polygon, as `fills` has its colour: its points on the screen. */
  readonly shapes: (readonly (readonly [number, number])[])[];
} {
  const fills: string[] = [];
  const shapes: (readonly (readonly [number, number])[])[] = [];
  let path: [number, number][] = [];
  let shift = { x: 0, y: 0, k: 1 };
  const saved: (typeof shift)[] = [];
  let polygon = false;
  const point = (x: number, y: number): void => {
    polygon = true;
    path.push([shift.x + x * shift.k, shift.y + y * shift.k]);
    at(shift.x + x * shift.k, shift.y + y * shift.k);
  };
  const context: FigureContext = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineJoin: "miter",
    globalAlpha: 1,
    beginPath: () => {
      polygon = false;
      path = [];
    },
    moveTo: point,
    lineTo: point,
    // A curve's end is a point it draws through (#4919).
    quadraticCurveTo: (_cx, _cy, x, y) => {
      point(x, y);
    },
    bezierCurveTo: (_ax, _ay, _bx, _by, x, y) => {
      point(x, y);
    },
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    createRadialGradient: () => ({ addColorStop: () => undefined }),
    globalCompositeOperation: "source-over",
    closePath: () => undefined,
    fill: () => {
      if (polygon && typeof context.fillStyle === "string") {
        fills.push(context.fillStyle);
        shapes.push(path);
      }
    },
    stroke: () => undefined,
    clearRect: () => undefined,
    save: () => {
      saved.push(shift);
    },
    restore: () => {
      shift = saved.pop() ?? { x: 0, y: 0, k: 1 };
    },
    translate: (x, y) => {
      shift = { ...shift, x: shift.x + x * shift.k, y: shift.y + y * shift.k };
    },
    scale: (k) => {
      shift = { ...shift, k: shift.k * k };
    },
    // The figures recorded stand still, their cape hanging unturned (#4312).
    rotate: () => undefined,
    rect: () => undefined,
    clip: () => undefined,
  };
  return { context, fills, shapes };
}

/**
 * The colours, bottom to top, of the arena's own slices of a standing
 * figure turned to `facing`: without its arms, which the arm layer draws
 * (#4349), unless `arms`, and without its cape, its own layer (#4312).
 */
function arenaFills(body: StandingBody, arms = false): string[] {
  return stackLayers(
    stackSlices("stand", WARRIOR_OUTFIT, undefined, AVERAGE_BODY, false, arms),
    bucketFacing(headingBucket(body.facing)),
    STACK_BAKE_RADIUS * STACK_BAKE_SCALE,
    stackTones(teamColour(body.team), body.cape?.look, WARRIOR_OUTFIT, undefined),
    "average",
  ).map((layer) => `#${layer.colour.toString(16).padStart(6, "0")}`);
}

/**
 * Where `expected` runs inside `fills` (#4348): the held items fill before and
 * after the figure's slices, and the slices are one unbroken run.
 */
function runOf(fills: readonly string[], expected: readonly string[]): number {
  const at = fills.findIndex((_, i) => expected.every((colour, k) => fills[i + k] === colour));
  expect(at).toBeGreaterThanOrEqual(0);
  return at;
}

/** How far past `body`'s centre anything `paint` draws through a painter reaches, its badge on top aside. */
function reach(body: StandingBody, paint: (painter: Painter) => void): number {
  let farthest = 0;
  const at = (x: number, y: number, radius = 0): void => {
    farthest = Math.max(farthest, Math.hypot(x - body.x, y - body.y) + radius);
  };
  // The figure's own shadow on the ground (#4060), as when the bake drew it, is no mark.
  let shadow = false;
  paint({
    fillStyle: (colour, alpha) => {
      shadow = colour === 0x000000 && alpha === STACK_SHADOW_ALPHA;
    },
    lineStyle: () => undefined,
    fillCircle: (x, y, radius) => {
      if (y !== body.y - stackBadge(body.r).rise) {
        at(x, y, radius);
      }
    },
    strokeCircle: at,
    beginPath: () => undefined,
    moveTo: (x, y) => {
      at(x, y);
    },
    lineTo: (x, y) => {
      at(x, y);
    },
    arc: at,
    strokePath: () => undefined,
    fillPoints: (points) => {
      for (const point of shadow ? [] : points) {
        at(point.x, point.y);
      }
    },
  });
  return farthest;
}

describe("paintFigure (#1290, #4032)", () => {
  it("draws the arena's own slices of the figure, then the glyph on its badge", () => {
    const body = figureBody(characterAppearance(newCharacter("c1")), undefined);
    const { context, fills } = recording();
    const badge = stackBadge(body.r);
    const decor = boxDecor(body);
    const circles: { y: number; radius: number }[] = [];
    let glyphAfter = -1;
    paintFigure(
      {
        ...silent,
        fillCircle: (_x, y, radius) => {
          circles.push({ y, radius });
        },
      },
      context,
      body,
      BARE,
      "stand",
      decor,
      () => {
        glyphAfter = circles.length;
      },
    );
    runOf(fills, arenaFills(body));
    expect(circles).toEqual([
      { y: decor.badge.y, radius: badge.radius + 1 },
      { y: decor.badge.y, radius: badge.radius },
    ]);
    expect(glyphAfter).toBe(2);
  });

  it("with a cape, draws its hanging cape layer behind a body facing the camera (#4312)", () => {
    const body = figureBody(characterAppearance(newCharacter("c1")), cape);
    const { context, fills } = recording();
    paintFigure(silent, context, body, BARE, "stand", boxDecor(body), () => undefined);
    const start = runOf(fills, arenaFills(body));
    const capeFills = stackLayers(
      capeSlices("hang", WARRIOR_OUTFIT, undefined, AVERAGE_BODY),
      bucketFacing(headingBucket(body.facing)),
      STACK_BAKE_RADIUS * STACK_BAKE_SCALE,
      stackTones(teamColour(body.team), body.cape?.look, WARRIOR_OUTFIT, undefined),
      "average",
    ).map((layer) => `#${layer.colour.toString(16).padStart(6, "0")}`);
    expect(capeFills.length).toBeGreaterThan(0);
    expect(runOf(fills, capeFills)).toBeLessThan(start);
  });

  it("holds a fresh character's weapon past its body's edge, drawn through the context (#4348)", () => {
    const body = figureBody(characterAppearance(newCharacter("c1")), undefined);
    let farthest = 0;
    const { context } = recording((x, y) => {
      farthest = Math.max(farthest, Math.hypot(x - body.x, y - body.y));
    });
    paintFigure(
      silent,
      context,
      body,
      BARE,
      "stand",
      matchDecor(body, AVERAGE_BODY),
      () => undefined,
    );
    expect(farthest).toBeGreaterThan(body.r + 2);
  });

  it("bakes the body without its arms and draws the arm layer, the hand on the grip at all 16 headings (#4376)", () => {
    const tones = armLookOf({
      kind: "body",
      body: teamColour("self"),
      cape: undefined,
      emblemFrame: undefined,
      primary: undefined,
      secondary: undefined,
      physique: AVERAGE_BODY,
      armed: false,
    });
    for (const weaponId of ["sword", "staff"]) {
      for (let h = 0; h < 16; h++) {
        const facing = bucketFacing(h);
        const body = { ...figureBody({ weaponId, offhandId: undefined }, undefined), facing };
        const { context, fills, shapes } = recording();
        paintFigure(silent, context, body, BARE, "stand", boxDecor(body), () => undefined);
        const start = runOf(fills, arenaFills(body));
        expect(
          fills.some((_, i) => arenaFills(body, true).every((c, k) => fills[i + k] === c)),
        ).toBe(false);
        const holder = {
          weaponId,
          offhandId: undefined,
          physique: heldPhysique(AVERAGE_BODY),
          facing,
          casting: false,
        };
        const grip = heldSprites(HELD_ITEMS, holder, REST_FRAME).find((s) => s.hand === "r");
        const arm = armSprites(HELD_ITEMS, holder, REST_FRAME, "average", "average", {
          stride: 0,
          lean: 0,
        }).find((s) => s.hand === "r");
        const part = HELD_ITEMS.partsOf(arm?.item ?? "", arm?.key ?? "").find(
          (p) => p.hand === "r",
        );
        // The hand's last slice, in the shade the arm layer lights it.
        const zs = (part?.slices ?? []).map((slice) => slice.z);
        const low = Math.min(...zs);
        const end = zs.at(-1) ?? 0;
        const light = 0.6 + 0.4 * ((end - low) / (Math.max(...zs) - low || 1));
        const shade = `#${stackShade(tones.hand ?? 0, light)
          .toString(16)
          .padStart(6, "0")}`;
        const gx = body.x + (grip?.dx ?? 0) * body.r;
        const gy = body.y + (grip?.dy ?? 0) * body.r;
        const near = shapes
          .filter(
            (_, i) => fills[i] === shade && (i < start || i >= start + arenaFills(body).length),
          )
          .map((points) => {
            const x = points.reduce((sum, [px]) => sum + px, 0) / points.length;
            const y = points.reduce((sum, [, py]) => sum + py, 0) / points.length;
            return Math.hypot(x - gx, y - gy) / body.r;
          });
        expect(Math.min(...near), `${weaponId} heading ${String(h)}`).toBeLessThan(0.1);
      }
    }
  });

  it("draws an invalid build's bare body no further than its edge", () => {
    const body = figureBody({ weaponId: undefined, offhandId: undefined }, undefined);
    expect(
      reach(body, (painter) =>
        paintFigure(
          painter,
          recording().context,
          body,
          BARE,
          "stand",
          matchDecor(body, AVERAGE_BODY),
          () => undefined,
        ),
      ),
    ).toBeLessThanOrEqual(body.r + 2);
  });
});
