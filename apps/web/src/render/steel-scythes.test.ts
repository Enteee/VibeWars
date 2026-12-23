import { readFileSync } from "node:fs";
import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { hit, marks, strike, type Mark } from "./signatures/test-support.js";
import { CRIT_FLASH } from "./steel-axe.js";
import {
  bestPath,
  halfWidth,
  meet,
  MIRROR_GAIN,
  reapImpact,
  reapPath,
  runs,
  SAND_GRAIN,
  SAND_SHADE,
  SPAN,
  type ReapPath,
} from "./steel-scythes.js";
import { MOTION } from "./steel-swords.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  ENERGY,
  FOE_STEEL,
  IRON,
  IRON_DARK,
  overBand,
  STEEL,
  STEEL_EDGE,
} from "./steel-vocab.js";

const VICTORIOUS = "dervish.victorious-sweep";
const ZEALOUS = "dervish.zealous-sweep";
const CHILLING = "dervish.chilling-victory";
const CRIPPLING_SWEEP = "dervish.crippling-sweep";
const IMPURITIES = "dervish.reap-impurities";
const CRIPPLING_VICTORY = "dervish.crippling-victory";
const LYSSAS = "dervish.lyssas-assault";
const RADIANT = "dervish.radiant-scythe";
const FARMERS = "dervish.farmers-scythe";
const NINE = [
  VICTORIOUS,
  ZEALOUS,
  CHILLING,
  CRIPPLING_SWEEP,
  IMPURITIES,
  CRIPPLING_VICTORY,
  LYSSAS,
  RADIANT,
  FARMERS,
] as const;
/** The rows with a round, and the rows with a glint. */
const ROUNDS = [CHILLING, IMPURITIES, CRIPPLING_VICTORY] as const;
const GLINTS = [ZEALOUS, RADIANT] as const;

/** The primary's feet; test-support's hit is 28 px tall. */
const PRIMARY: Point = { x: 300, y: 300 };
const FOE: Partial<ImpactHit> = { at: PRIMARY, facing: { x: -1, y: 0 }, targeted: true };
/** Two cleaved foes in an arc round the Dervish west of the primary, each struck. */
const NORTH_CLEAVE = { at: { x: 293, y: 278 } } satisfies Partial<ImpactHit>;
const SOUTH_CLEAVE = { at: { x: 293, y: 322 } } satisfies Partial<ImpactHit>;
/** The cluster (Architect decision 3): two cleaved foes either side south of the primary, 39 px off. */
const CLUSTER: readonly Point[] = [PRIMARY, { x: 275, y: 330 }, { x: 325, y: 330 }];

/** The Dervish with its feet at `feet`: its hand a body out toward the primary and up. */
function dervish(feet: Point): { caster: Point; casterFeet: Point } {
  const way = along(feet, PRIMARY);
  return {
    casterFeet: feet,
    caster: { x: feet.x + way.x * ACTOR_RADIUS, y: feet.y + way.y * ACTOR_RADIUS - ACTOR_RADIUS },
  };
}
const WEST = dervish({ x: 262, y: 300 });
const GONE = { caster: undefined, casterFeet: undefined };

/** `deg` round `centre`, `distance` off, on screen (0 east, 90 south). */
function around(centre: Point, deg: number, distance: number): Point {
  const a = (deg * Math.PI) / 180;
  return { x: centre.x + Math.cos(a) * distance, y: centre.y + Math.sin(a) * distance };
}

/** A seed per strike, so the side one frame chose never steers the next. */
let seed = 900;

/** The reap landing on `foes` at `age`, the Dervish west of the primary. */
function reap(
  age: number,
  foes: readonly Partial<ImpactHit>[] = [FOE],
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  seed += 1;
  return strike(age, {
    at: PRIMARY,
    radius: ACTOR_RADIUS,
    ...WEST,
    hits: foes.map((foe) => hit(foe)),
    seed,
    ...frame,
  });
}

/** The caster's own hit on a Victorious Sweep: a heal, no damage, not targeted. */
function healOn(feet: Point, healed = 1): Partial<ImpactHit> {
  return { at: feet, damage: 0, healed, healedFor: 70, targeted: false };
}

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return [...ground(id, frame), ...air(id, frame)];
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** The crescent: its translucent steel lune, one per clear run. */
function lunes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
}

/** The crescent's lit outer edge, one per clear run. */
function outerEdges(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === STEEL_EDGE && mark.width === 1.1,
  );
}

/** The bites: each slit's dark iron core. */
function slits(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) => mark.name === "strokePoints" && mark.colour === IRON_DARK && mark.width === 1.2,
  );
}

/** The round's blades: iron fills on the ground. */
function roundBlades(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === IRON);
}

/** The draw-in's wash on the Dervish's chest. */
function washes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "fillCircle" && mark.colour === SAND_GRAIN && mark.width === ACTOR_RADIUS - 3,
  );
}

/** E's crit flash: its pale six-point star. */
function critFlashes(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === CRIT_FLASH);
}

function glints(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.colour === ENERGY);
}

/** A's parry: the foe's dim blade. */
function parries(drawn: readonly Mark[]): Mark[] {
  return drawn.filter((mark) => mark.colour === FOE_STEEL);
}

/** The hits under which a round lies: some blade within its ellipse's ring, about its feet 5 px down. */
function roundsUnder(drawn: readonly Mark[], hits: readonly ImpactHit[]): ImpactHit[] {
  const rx = ACTOR_RADIUS + 12;
  const ry = rx * 0.45;
  return hits.filter((each) =>
    roundBlades(drawn).some((blade) =>
      blade.points.every((p) => {
        const out = Math.hypot((p.x - each.at.x) / rx, (p.y - each.at.y - 5) / ry);
        return out > 0.7 && out < 1.6;
      }),
    ),
  );
}

/** Every body on `frame`, as its bars stand: the Dervish at its feet and every hit. */
function bodies(frame: ImpactFrame): BarBody[] {
  const hits = frame.hits.map((each) => ({ at: each.at, tall: each.tall }));
  return frame.casterFeet === undefined
    ? hits
    : [{ at: frame.casterFeet, tall: CASTER_TALL }, ...hits];
}

/** The share of `path`'s samples in its clear runs. */
function clearShare(path: ReapPath, all: readonly BarBody[]): number {
  return runs(path, all).reduce((n, run) => n + run.length, 0) / path.points.length;
}

/** The side the mirror rule picks, counted from the clear samples alone. */
function sideOf(feet: Point, crescent: readonly Point[], all: readonly BarBody[]): 1 | -1 {
  const hand = clearShare(reapPath(feet, crescent, 1), all);
  const mirrored = clearShare(reapPath(feet, crescent, -1), all);
  return mirrored > hand + MIRROR_GAIN ? -1 : 1;
}

/** The outer edge of `path` at every sample. */
function outerOf(path: ReapPath): Point[] {
  return path.points.map((_, j) => {
    const r = (path.radii[j] ?? 0) + halfWidth(path.ks[j] ?? 0);
    const a = path.angles[j] ?? 0;
    return { x: path.centre.x + Math.cos(a) * r, y: path.centre.y + Math.sin(a) * r };
  });
}

/** Whether every drawn outer edge point lies on `path`'s outer edge. */
function drawnFrom(drawn: readonly Mark[], path: ReapPath): boolean {
  const outer = outerOf(path);
  return outerEdges(drawn)
    .flatMap((mark) => mark.points)
    .every((p) => outer.some((q) => distance(p, q) < 1e-6));
}

/** How far `p` lies from `path`, the line through its samples. */
function offPath(path: ReapPath, p: Point): number {
  let best = Infinity;
  for (let j = 1; j < path.points.length; j += 1) {
    const a = path.points[j - 1] ?? p;
    const b = path.points[j] ?? p;
    const length = distance(a, b) ** 2;
    const t =
      length === 0
        ? 0
        : Math.min(
            1,
            Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length),
          );
    best = Math.min(best, distance(p, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }));
  }
  return best;
}

/** Whether `node`, a skill's effects, removes one of the caster's own enchantments anywhere in it. */
function removesOwnEnchantment(node: unknown): boolean {
  if (Array.isArray(node)) {
    return node.some(removesOwnEnchantment);
  }
  if (typeof node !== "object" || node === null) {
    return false;
  }
  const fields = Object.entries(node);
  const field = (name: string): unknown => fields.find(([key]) => key === name)?.[1];
  if (
    field("kind") === "remove-status" &&
    field("category") === "enchantment" &&
    field("from") === "caster"
  ) {
    return true;
  }
  return fields.some(([, value]) => removesOwnEnchantment(value));
}

describe("Scythe Mastery board A, the hooks (#5737)", () => {
  it.each(NINE)(
    "%s: an attack of Scythe Mastery with an impact and nothing else, all three boxes",
    (id) => {
      const skill = getSkill(id);
      expect(skill?.type).toBe("attack");
      expect(skill?.attributeId).toBe("dervish.scythe-mastery");
      // Board A's rule: none spends a Dervish enchantment of the caster's.
      expect(removesOwnEnchantment(skill?.effects)).toBe(false);
      const signature = signatureOf(id);
      expect(signature?.impact).toBeDefined();
      for (const hook of [
        "cast",
        "projectile",
        "onBody",
        "spiritBody",
        "groundAura",
        "groundPulse",
      ]) {
        expect(signature !== undefined && hook in signature, hook).toBe(false);
      }
      const impact = impactOf(id);
      for (const field of ["emptyTarget", "energyOnly", "removalHits"]) {
        expect(field in impact, field).toBe(false);
      }
      expect(impact.casterBounds !== undefined).toBe(true);
      expect(impact.hitBounds !== undefined).toBe(true);
      expect(impact.bounds(300, 300, 14)).toBeDefined();
    },
  );

  it.each(NINE)("%s: capped, so no air past AIR_CAP nor past the still flash", (id) => {
    const foes = [FOE, NORTH_CLEAVE, SOUTH_CLEAVE];
    expect(air(id, reap(0.1, foes)).length).toBeGreaterThan(0);
    expect(air(id, reap(AIR_CAP, foes))).toEqual([]);
    expect(air(id, reap(AIR_CAP + 0.05, foes))).toEqual([]);
    const still = (age: number) => reap(age, foes, { reducedMotion: true });
    expect(air(id, still(STILL_FLASH - 0.01)).length).toBeGreaterThan(0);
    expect(air(id, still(STILL_FLASH))).toEqual([]);
    // The reap alone would hold its still: the cap is what ends it.
    const raw = reapImpact({});
    const bare = marks((painter) => raw.paintAir(painter, still(STILL_FLASH + 0.05)));
    expect(bare.length).toBeGreaterThan(0);
  });
});

describe("the reap, the crescent through every body struck (#5737)", () => {
  it("passes through each struck hit's feet, for one, two and three, within 0.5 px of the path", () => {
    for (const foes of [[FOE], [FOE, NORTH_CLEAVE], [FOE, NORTH_CLEAVE, SOUTH_CLEAVE]]) {
      const frame = reap(0.05, [
        ...foes,
        healOn(WEST.casterFeet),
        { at: { x: 330, y: 335 }, damage: 0 },
      ]);
      const crescent = foes.map((foe) => foe.at ?? PRIMARY);
      const path = bestPath(WEST.casterFeet, crescent, bodies(frame));
      for (const at of crescent) {
        expect(offPath(path, at), JSON.stringify(at)).toBeLessThan(0.5);
        // And a sample lies within half a sample's arc of it: every 0.04 rad.
        const nearest = Math.min(...path.points.map((p) => distance(p, at)));
        expect(nearest, JSON.stringify(at)).toBeLessThan(
          0.02 * distance(at, WEST.casterFeet) + 0.01,
        );
      }
      // At least the pose's sweep.
      const swept = Math.abs((path.angles[0] ?? 0) - (path.angles[path.angles.length - 1] ?? 0));
      expect(swept).toBeGreaterThanOrEqual(SPAN - 1e-9);
      // The caster's heal hit and the hit with no damage are on no sample.
      for (const off of [WEST.casterFeet, { x: 330, y: 335 }]) {
        expect(Math.min(...path.points.map((p) => distance(p, off)))).toBeGreaterThan(3);
      }
      // What is drawn is that path, whole.
      const drawn = air(VICTORIOUS, frame);
      expect(lunes(drawn)).toHaveLength(1);
      expect(drawnFrom(drawn, path)).toBe(true);
    }
  });

  it.each(NINE)("%s: no struck hit, no reap; a blocked blow with no damage draws nothing", (id) => {
    for (const foes of [
      [{ ...FOE, damage: 0 }],
      [{ ...FOE, damage: 0, blocked: true }],
      [
        { ...FOE, damage: 0, blocked: true, critical: true, applied: ["crippled"] },
        { at: NORTH_CLEAVE.at, damage: 0, removed: 1 },
      ],
    ]) {
      for (const age of [0.01, 0.1, 0.3]) {
        const drawn = painted(id, reap(age, foes, { energy: false }));
        expect(lunes(drawn)).toEqual([]);
        expect(slits(drawn)).toEqual([]);
        expect(drawn.filter((mark) => mark.colour === MOTION)).toEqual([]);
      }
    }
    for (const age of [0.01, 0.1, 0.3]) {
      expect(painted(id, reap(age, [{ ...FOE, damage: 0, blocked: true }]))).toEqual([]);
    }
  });

  it.each(NINE)(
    "%s: one bite per struck hit whose meeting point clears, none on an unstruck one",
    (id) => {
      const bystander: Partial<ImpactHit> = { at: { x: 335, y: 300 }, damage: 0 };
      const frame = reap(0.05, [FOE, NORTH_CLEAVE, SOUTH_CLEAVE, bystander]);
      const all = bodies(frame);
      const crescent = [FOE, NORTH_CLEAVE, SOUTH_CLEAVE].map((foe) => hit(foe));
      const path = bestPath(
        WEST.casterFeet,
        crescent.map((each) => each.at),
        all,
      );
      const clear = crescent.filter((each) => meet(WEST.casterFeet, path.back, each, all).clear);
      expect(clear.length).toBeGreaterThan(0);
      const bites = slits(air(id, frame));
      expect(bites).toHaveLength(clear.length);
      // Each starts on the rim of a hit it met, never on the bystander's.
      for (const bite of bites) {
        const mouth = bite.points[0] ?? PRIMARY;
        const on = clear.find(
          (each) =>
            Math.abs(distance(mouth, chestAt(each.at, each.tall)) - (ACTOR_RADIUS - 1)) < 1e-6,
        );
        expect(on).toBeDefined();
        const by = chestAt(bystander.at ?? PRIMARY, 28);
        expect(Math.abs(distance(mouth, by) - (ACTOR_RADIUS - 1))).toBeGreaterThan(1e-3);
      }
    },
  );
});

describe("the payoffs, each only on its field (#5737)", () => {
  /** The primary and its two cleaved foes in a row at one height, 40 px apart, so no round meets a foe's band. */
  const ROW = [
    { ...FOE },
    { at: { x: 260, y: 300 }, facing: { x: 0, y: 1 } },
    { at: { x: 340, y: 300 }, facing: { x: 0, y: 1 } },
  ] as const;
  /** The Dervish 38 px north of the primary, where every bite, crit flash and parry clears. */
  const FAR = dervish({ x: 300, y: 262 });
  const row = (
    age: number,
    fields: readonly Partial<ImpactHit>[],
    frame: Partial<ImpactFrame> = {},
  ) =>
    reap(
      age,
      ROW.map((foe, index) => ({ ...foe, ...fields[index] })),
      { ...FAR, ...frame },
    );

  it("Chilling Victory: a round under each hit with damage 2 or more, and none else", () => {
    const frame = row(0.05, [{ damage: 2 }, { damage: 1 }, { damage: 4 }]);
    const under = roundsUnder(ground(CHILLING, frame), frame.hits);
    expect(under.map((each) => frame.hits.indexOf(each))).toEqual([0, 2]);
    expect(ground(CHILLING, row(0.05, [{}, {}, {}]))).toEqual([]);
    // One round, however much the body counts.
    expect(roundBlades(ground(CHILLING, row(0.05, [{ damage: 4 }, {}, {}])))).toEqual(
      roundBlades(ground(CHILLING, row(0.05, [{ damage: 2 }, {}, {}]))),
    );
  });

  it("Reap Impurities: a round under each hit with removed, and none else", () => {
    const frame = row(0.05, [{ removed: 1 }, {}, {}]);
    expect(
      roundsUnder(ground(IMPURITIES, frame), frame.hits).map((each) => frame.hits.indexOf(each)),
    ).toEqual([0]);
    expect(ground(IMPURITIES, row(0.05, [{ damage: 3 }, {}, {}]))).toEqual([]);
  });

  it("Crippling Victory: the crescent skips the uncrippled, the round under the splash and the crippled splashed", () => {
    const frame = row(0.05, [
      { applied: ["crippled"] },
      { damage: 1 },
      { applied: ["crippled"], damage: 2 },
    ]);
    const drawn = painted(CRIPPLING_VICTORY, frame);
    // The rounds: the splash-only foe, and the crippled one also splashed; the target spared.
    expect(roundsUnder(drawn, frame.hits).map((each) => frame.hits.indexOf(each))).toEqual([1, 2]);
    // The crescent and its bites only through the crippled.
    const crippled = [frame.hits[0], frame.hits[2]].filter(
      (each): each is ImpactHit => each !== undefined,
    );
    const all = bodies(frame);
    const path = bestPath(
      FAR.casterFeet,
      crippled.map((each) => each.at),
      all,
    );
    expect(drawnFrom(drawn, path)).toBe(true);
    const bites = slits(drawn).map((bite) => bite.points[0] ?? PRIMARY);
    const splash = chestAt(frame.hits[1]?.at ?? PRIMARY, 28);
    expect(bites.length).toBeGreaterThan(0);
    for (const mouth of bites) {
      expect(Math.abs(distance(mouth, splash) - (ACTOR_RADIUS - 1))).toBeGreaterThan(1e-3);
    }
    // Architect decision 4: nothing crippled, the crescent through every struck hit, no round.
    const none = row(0.05, [{}, { damage: 2 }, {}]);
    expect(ground(CRIPPLING_VICTORY, none)).toEqual([]);
    const every = bestPath(
      FAR.casterFeet,
      none.hits.map((each) => each.at),
      bodies(none),
    );
    expect(drawnFrom(air(CRIPPLING_VICTORY, none), every)).toBe(true);
    expect(lunes(air(CRIPPLING_VICTORY, none)).length).toBeGreaterThan(0);
  });

  it.each(NINE.filter((id) => !ROUNDS.includes(id as (typeof ROUNDS)[number])))(
    "%s: no round, whatever the fields",
    (id) => {
      const frame = row(0.05, [
        { damage: 3, removed: 1, applied: ["crippled"] },
        { damage: 2, removed: 1 },
        {},
      ]);
      expect(roundBlades(ground(id, frame))).toEqual([]);
    },
  );

  it("Victorious Sweep: the draw-in once on the caster's healed hit, for healed 1 and 3", () => {
    /** Foes clear of the Dervish's chest, so the wash can be drawn whole. */
    const foes = [FOE, { at: { x: 300, y: 338 } }, { at: { x: 335, y: 290 } }];
    const healedBy = (healed: number) => reap(0.05, [...foes, healOn(WEST.casterFeet, healed)]);
    for (const healed of [1, 3]) {
      expect(washes(air(VICTORIOUS, healedBy(healed))), `healed ${String(healed)}`).toHaveLength(1);
    }
    expect(air(VICTORIOUS, healedBy(3))).toEqual(air(VICTORIOUS, healedBy(1)));
    expect(washes(air(VICTORIOUS, reap(0.05, foes)))).toEqual([]);
    // A foe's heal is no draw-in: only the caster's own hit, with no damage.
    expect(washes(air(VICTORIOUS, reap(0.05, [{ ...FOE, healed: 1 }, ...foes.slice(1)])))).toEqual(
      [],
    );
    for (const id of NINE.filter((other) => other !== VICTORIOUS)) {
      expect(air(id, healedBy(1)), id).toEqual(air(id, reap(0.05, foes)));
    }
  });

  it("the glint only on Zealous Sweep and Radiant Scythe, only with energy, one for one foe or three", () => {
    /** Two cleaved foes whose bands stand clear of the hand. */
    const three = [FOE, { at: { x: 295, y: 262 } }, { at: { x: 335, y: 318 } }];
    for (const id of NINE) {
      const lit = glints(air(id, reap(0.1, three, { energy: true })));
      const one = glints(air(id, reap(0.1, [FOE], { energy: true })));
      const glinting = GLINTS.includes(id as (typeof GLINTS)[number]);
      expect(lit.length > 0, id).toBe(glinting);
      expect(lit, id).toEqual(one);
      expect(glints(air(id, reap(0.1, three))), id).toEqual([]);
    }
    // With the Dervish gone there is no hand to glint at.
    expect(glints(air(ZEALOUS, reap(0.1, three, { ...GONE, energy: true })))).toEqual([]);
  });

  it("the parry only on Lyssa's Assault, only on each interrupted hit", () => {
    const one = parries(air(LYSSAS, row(0.05, [{ interrupted: true }, {}, {}])));
    expect(one.length).toBeGreaterThan(0);
    const two = parries(air(LYSSAS, row(0.05, [{ interrupted: true }, {}, { interrupted: true }])));
    expect(two.length).toBe(one.length * 2);
    expect(parries(air(LYSSAS, row(0.05, [{}, {}, {}])))).toEqual([]);
    for (const id of NINE.filter((other) => other !== LYSSAS)) {
      expect(parries(air(id, row(0.05, [{ interrupted: true }, {}, {}]))), id).toEqual([]);
    }
  });

  it.each(NINE)("%s: the crit flash once per critted struck hit, at its bite", (id) => {
    expect(critFlashes(air(id, row(0.05, [{}, {}, {}])))).toEqual([]);
    const crits = [{ critical: true }, {}, { critical: true }];
    const frame = row(0.05, crits);
    const drawn = air(id, frame);
    expect(critFlashes(drawn)).toHaveLength(2);
    // Each sits at a critted hit's bite.
    const mouths = slits(drawn).map((bite) => bite.points[0] ?? PRIMARY);
    for (const flash of critFlashes(drawn)) {
      const n = flash.points.length;
      const centre = {
        x: flash.points.reduce((sum, p) => sum + p.x, 0) / n,
        y: flash.points.reduce((sum, p) => sum + p.y, 0) / n,
      };
      expect(mouths.some((mouth) => distance(mouth, centre) < 0.5)).toBe(true);
    }
    // A critted foe not struck has none.
    expect(critFlashes(air(id, row(0.05, [{}, { damage: 0, critical: true }, {}])))).toEqual([]);
  });

  it.each(NINE)("%s: nothing changes with an amount", (id) => {
    const feet = FAR.casterFeet;
    const small = row(0.05, [{ removed: 1, damage: 2 }, {}, {}], {
      hits: [
        hit({ ...ROW[0], removed: 1, damage: 2 }),
        hit({ ...ROW[1] }),
        hit({ ...ROW[2] }),
        hit(healOn(feet, 1)),
      ],
    });
    const large = row(0.05, [{ removed: 3, damage: 4 }, {}, {}], {
      hits: [
        hit({ ...ROW[0], removed: 3, damage: 4, healthLost: 80, removedHexes: 2 }),
        hit({ ...ROW[1], healthLost: 50 }),
        hit({ ...ROW[2] }),
        hit({ ...healOn(feet, 3), healedFor: 210 }),
      ],
    });
    expect(painted(id, large)).toEqual(painted(id, small));
  });

  it("Crippling Sweep paints the same with crippled in applied", () => {
    const plain = row(0.05, [{}, {}, {}]);
    const crippled = row(0.05, [{ applied: ["crippled"] }, { applied: ["crippled"] }, {}]);
    expect(painted(CRIPPLING_SWEEP, crippled)).toEqual(painted(CRIPPLING_SWEEP, plain));
  });
});

describe("the mirror, from the clear samples alone (#5737, Architect decision 1)", () => {
  it("draws the side the >2% rule picks at each of 360 facings of one foe at 39 px", () => {
    let seenSide = 0;
    let mirrored = 0;
    for (let deg = 0; deg < 360; deg += 1) {
      const from = dervish(around(PRIMARY, deg, 39));
      const frame = reap(0.05, [FOE], from);
      const all = bodies(frame);
      const side = sideOf(from.casterFeet, [PRIMARY], all);
      expect(bestPath(from.casterFeet, [PRIMARY], all).back, `${String(deg)}°`).toBe(side);
      const drawn = air(FARMERS, frame);
      if (outerEdges(drawn).length === 0) continue;
      seenSide += 1;
      if (side === -1) mirrored += 1;
      expect(drawnFrom(drawn, reapPath(from.casterFeet, [PRIMARY], side)), `${String(deg)}°`).toBe(
        true,
      );
      expect(
        drawnFrom(drawn, reapPath(from.casterFeet, [PRIMARY], side === 1 ? -1 : 1)),
        `${String(deg)}°`,
      ).toBe(false);
    }
    expect(seenSide).toBeGreaterThan(300);
    // Some facings mirror and most do not.
    expect(mirrored).toBeGreaterThan(0);
    expect(mirrored).toBeLessThan(seenSide / 2);
  });

  it("draws the side the >2% rule picks at every facing of the three-foe cluster", () => {
    for (let deg = 0; deg < 360; deg += 5) {
      for (const reach of [30, 35, 40]) {
        const feet = around(PRIMARY, deg, reach);
        if (CLUSTER.some((at) => distance(at, feet) < 2 * ACTOR_RADIUS)) continue;
        const from = dervish(feet);
        const frame = reap(
          0.05,
          CLUSTER.map((at, index) => ({ at, targeted: index === 0 })),
          from,
        );
        const all = bodies(frame);
        const side = sideOf(feet, CLUSTER, all);
        const where = `${String(deg)}° at ${String(reach)}`;
        expect(bestPath(feet, CLUSTER, all).back, where).toBe(side);
        const drawn = air(FARMERS, frame);
        if (outerEdges(drawn).length > 0) {
          expect(drawnFrom(drawn, reapPath(feet, CLUSTER, side)), where).toBe(true);
        }
      }
    }
  });

  it("keeps the hand side when the mirror gains 2% or less, and mirrors past it", () => {
    // The cluster with the Dervish 30 px south-south-west of the primary: the mirror keeps under 1% more.
    const near = around(PRIMARY, 120, 30);
    const clusterFrame = reap(
      0.05,
      CLUSTER.map((at, index) => ({ at, targeted: index === 0 })),
      dervish(near),
    );
    const clusterBodies = bodies(clusterFrame);
    const small =
      clearShare(reapPath(near, CLUSTER, -1), clusterBodies) -
      clearShare(reapPath(near, CLUSTER, 1), clusterBodies);
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThanOrEqual(MIRROR_GAIN);
    expect(drawnFrom(air(FARMERS, clusterFrame), reapPath(near, CLUSTER, 1))).toBe(true);
    expect(lunes(air(FARMERS, clusterFrame)).length).toBeGreaterThan(0);
    // One foe with the Dervish 30 px south-east of it: the hand side runs into its own band.
    const off = around(PRIMARY, 301, 30);
    const oneFrame = reap(0.05, [FOE], dervish(off));
    const oneBodies = bodies(oneFrame);
    const large =
      clearShare(reapPath(off, [PRIMARY], -1), oneBodies) -
      clearShare(reapPath(off, [PRIMARY], 1), oneBodies);
    expect(large).toBeGreaterThan(MIRROR_GAIN);
    expect(drawnFrom(air(FARMERS, oneFrame), reapPath(off, [PRIMARY], -1))).toBe(true);
    expect(lunes(air(FARMERS, oneFrame)).length).toBeGreaterThan(0);
  });

  it("reads neither the weapon pose nor the attack clock, and picks the side by no facing angle", () => {
    const source = readFileSync(new URL("./steel-scythes.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/weapon-pose/);
    expect(source).not.toMatch(/attack-clock/);
    // The side's whole rule: the two sweeps' clear shares, and the gain.
    const rule = /export function bestPath[\s\S]*?\n}\n/.exec(source)?.[0] ?? "";
    expect(rule).toContain("MIRROR_GAIN");
    expect(rule).not.toMatch(/facing|atan2|Math\.PI|\d\.\d/);
    // The only facing read is the hit's, for where the reap comes from with the Dervish gone.
    expect(source.match(/\.facing/g)).toHaveLength(1);
    expect(source).toMatch(/function centreFor[^}]*hit\.facing/);
  });
});

describe("the bite slide, the cluster (#5737, Architect decision 3)", () => {
  /** Every struck hit's meeting over the cluster's facings: every 15° round the primary, 30 to 40 px off. */
  function clusterMeetings(): { slid: number; all: number } {
    let slid = 0;
    let all = 0;
    for (let deg = 0; deg < 360; deg += 15) {
      for (const reach of [30, 35, 40]) {
        const feet = around(PRIMARY, deg, reach);
        if (CLUSTER.some((at) => distance(at, feet) < 2 * ACTOR_RADIUS)) continue;
        const each = [{ at: feet, tall: CASTER_TALL }, ...CLUSTER.map((at) => ({ at, tall: 28 }))];
        const back = bestPath(feet, CLUSTER, each).back;
        for (const at of CLUSTER) {
          all += 1;
          if (meet(feet, back, hit({ at }), each).slid > 0) slid += 1;
        }
      }
    }
    return { slid, all };
  }

  it("slides a covered bite down its rim, clear of every band, and draws it there", () => {
    let found = false;
    for (let deg = 0; deg < 360 && !found; deg += 15) {
      for (const reach of [30, 35, 40]) {
        const feet = around(PRIMARY, deg, reach);
        if (CLUSTER.some((at) => distance(at, feet) < 2 * ACTOR_RADIUS)) continue;
        const frame = reap(
          0.05,
          CLUSTER.map((at, index) => ({ at, targeted: index === 0 })),
          dervish(feet),
        );
        const all = bodies(frame);
        const back = bestPath(feet, CLUSTER, all).back;
        const slidHit = frame.hits.find((each) => meet(feet, back, each, all).slid > 0);
        if (slidHit === undefined) continue;
        found = true;
        const meeting = meet(feet, back, slidHit, all);
        expect(meeting.clear).toBe(true);
        // Its unslid point, where no band would have moved it, stood higher on screen.
        const first = meet(feet, back, slidHit, []);
        expect(first.slid).toBe(0);
        expect(meeting.at.y).toBeGreaterThan(first.at.y);
        // Another foe's band moved it: without the other foes it would not have slid.
        const others = all.filter((body) => body.at === slidHit.at || body.at === feet);
        expect(meet(feet, back, slidHit, others).slid).toBe(0);
        // The slit drawn there, its every point clear of every band.
        const slit = slits(air(FARMERS, frame)).find(
          (bite) => distance(bite.points[0] ?? PRIMARY, meeting.at) < 1e-6,
        );
        expect(slit).toBeDefined();
        for (const p of slit?.points ?? []) {
          expect(
            all.some((body) => overBand(p, body)),
            JSON.stringify(p),
          ).toBe(false);
        }
        break;
      }
    }
    expect(found).toBe(true);
  });

  it("the cluster's bites slide in 27 of 117 (23.1%), the single foe's in 0 of 360", () => {
    const { slid, all } = clusterMeetings();
    expect(slid / all).toBeGreaterThan(0);
    expect({ slid, all }).toEqual({ slid: 27, all: 117 });
    let single = 0;
    for (let deg = 0; deg < 360; deg += 1) {
      const feet = around(PRIMARY, deg, 39);
      const each = [
        { at: feet, tall: CASTER_TALL },
        { at: PRIMARY, tall: 28 },
      ];
      const back = bestPath(feet, [PRIMARY], each).back;
      if (meet(feet, back, hit({ at: PRIMARY }), each).slid > 0) single += 1;
    }
    expect(single).toBe(0);
  });
});

describe("the foe due north (#5737)", () => {
  it("draws no bite, cuts the crescent's middle and keeps both its ends", () => {
    // The foe 35 px due north: within the Dervish's column, its body over the Dervish's line.
    const feet = { x: 300, y: 335 };
    const frame = reap(0.05, [FOE], dervish(feet));
    const all = bodies(frame);
    const drawn = air(FARMERS, frame);
    expect(slits(drawn)).toEqual([]);
    const path = bestPath(feet, [PRIMARY], all);
    const clear = runs(path, all);
    expect(clear.length).toBeGreaterThanOrEqual(2);
    expect(clear[0]?.[0]).toBe(0);
    expect(clear[clear.length - 1]?.at(-1)).toBe(path.points.length - 1);
    // The sample through the foe is cut.
    const through = path.points.findIndex((p) => distance(p, PRIMARY) < 0.5);
    expect(clear.some((run) => run.includes(through))).toBe(false);
    expect(lunes(drawn)).toHaveLength(clear.length);
  });
});

/** Every field a payoff keys on, set on the primary. */
const EVERYTHING: Partial<ImpactHit> = {
  critical: true,
  interrupted: true,
  removed: 1,
  damage: 2,
  applied: ["crippled"],
};

/** The frames the band and bounds sweeps run: the Dervish round the primary, cleaved foes round it. */
function layouts(): { from: { caster: Point; casterFeet: Point }; foes: Partial<ImpactHit>[] }[] {
  const out: { from: { caster: Point; casterFeet: Point }; foes: Partial<ImpactHit>[] }[] = [];
  const bystander = (feet: Point): Partial<ImpactHit> => ({
    at: { x: feet.x + 60, y: feet.y + 10 },
    damage: 0,
    interrupted: true,
  });
  for (let deg = 0; deg < 360; deg += 15) {
    for (const reach of [30, 40]) {
      const feet = around(PRIMARY, deg, reach);
      out.push({
        from: dervish(feet),
        foes: [{ ...FOE, ...EVERYTHING }, healOn(feet), bystander(feet)],
      });
    }
  }
  for (let dir = 0; dir < 360; dir += 45) {
    for (const reach of [20, 40]) {
      const one = around(PRIMARY, dir, reach);
      const two = around(PRIMARY, dir + 90, reach);
      // The Dervish at the four cardinal points, or the four diagonals, by turns: all eight over the sweep.
      for (let deg = dir % 90; deg < 360; deg += 90) {
        const feet = around(PRIMARY, deg, 35);
        for (const cleaved of [[one], [one, two]]) {
          if (cleaved.some((at) => distance(at, feet) < 2 * ACTOR_RADIUS)) continue;
          out.push({
            from: dervish(feet),
            foes: [
              { ...FOE, ...EVERYTHING },
              ...cleaved.map((at, index) => ({
                at,
                critical: true,
                damage: index + 1,
                interrupted: index === 0,
              })),
              healOn(feet),
            ],
          });
        }
      }
    }
  }
  return out;
}

describe("the bands and the boxes, on every frame (#5737)", () => {
  const AGES = [0.01, 0.15, 0.3, 0.45, 0.59];

  it.each(NINE)("%s: nothing reaches r+8 or the bar line over any body", (id) => {
    const failures: string[] = [];
    for (const { from, foes } of layouts()) {
      seed += 1;
      const strikeSeed = seed;
      for (const age of AGES) {
        const frame = strike(age, {
          at: PRIMARY,
          radius: ACTOR_RADIUS,
          ...from,
          hits: foes.map((foe) => hit(foe)),
          energy: true,
          seed: strikeSeed,
        });
        const all = bodies(frame);
        for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
          const over = all.find((body) => overBand(point, body));
          if (over !== undefined) {
            failures.push(
              `${String(age)}: ${JSON.stringify(point)} over ${JSON.stringify(over.at)} from ${JSON.stringify(from.casterFeet)}`,
            );
          }
        }
      }
    }
    expect(failures, id).toEqual([]);
  });

  it.each(NINE)("%s: nothing reaches a band with the Dervish gone", (id) => {
    for (const { foes } of layouts().slice(0, 48)) {
      const frame = reap(0.05, foes.slice(0, 1).concat(foes.slice(2)), GONE);
      const all = bodies(frame);
      const over = painted(id, frame)
        .flatMap((mark) => mark.points)
        .filter((point) => all.some((body) => overBand(point, body)));
      expect(over).toEqual([]);
    }
  });

  it.each(NINE)("%s: paints only inside its bounds, its hits' and its casterBounds", (id) => {
    const art = impactOf(id);
    const outside: string[] = [];
    for (const { from, foes } of layouts()) {
      for (const frame of [
        reap(0.05, foes, { ...from, energy: true }),
        reap(0.3, foes, { ...from, energy: true, reducedMotion: true }),
        reap(0.05, foes, { ...GONE }),
      ]) {
        const boxes = [
          art.bounds(frame.at.x, frame.at.y, frame.radius),
          ...frame.hits.flatMap((each) =>
            art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
          ),
          ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
        ].filter((box): box is Box => box !== undefined);
        for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
          if (!boxes.some((box) => inside(box, point))) {
            outside.push(JSON.stringify(point));
          }
        }
      }
    }
    expect(outside, id).toEqual([]);
  });
});

describe("reduced motion and the sand (#5737)", () => {
  it.each(NINE)("%s: the same strokes at every age within the still, and the round held", (id) => {
    seed += 1;
    const strikeSeed = seed;
    const foes = [
      { ...FOE, ...EVERYTHING },
      NORTH_CLEAVE,
      { ...SOUTH_CLEAVE, damage: 2 },
      healOn(WEST.casterFeet),
    ];
    const still = (age: number) =>
      reap(age, foes, { reducedMotion: true, energy: true, seed: strikeSeed });
    const early = air(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    for (const age of [0.03, 0.08, 0.12, STILL_FLASH - 0.001]) {
      expect(air(id, still(age)), String(age)).toEqual(early);
    }
    expect(air(id, still(STILL_FLASH))).toEqual([]);
    const floor = ground(id, still(0.01));
    expect(ground(id, still(AIR_CAP - 0.001))).toEqual(floor);
    expect(ground(id, still(AIR_CAP))).toEqual([]);
  });

  it("names no colour but the sand pair", () => {
    const source = readFileSync(new URL("./steel-scythes.ts", import.meta.url), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    const literals = [...source.matchAll(/0x[0-9a-fA-F]{6}\b/g)].map(([literal]) =>
      Number(literal),
    );
    expect(literals.sort()).toEqual([SAND_GRAIN, SAND_SHADE].sort());
    expect(source).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  });

  it.each(NINE)("%s: the sand is matte, no grain above 0.95 and none on the ground", (id) => {
    for (const { from, foes } of layouts().slice(0, 48)) {
      for (const age of [0.01, 0.2, 0.45]) {
        const frame = reap(age, foes, { ...from, energy: true });
        const sand = air(id, frame).filter((mark) => mark.colour === SAND_GRAIN);
        expect(sand.every((mark) => mark.alpha <= 0.95)).toBe(true);
        expect(
          ground(id, frame).filter(
            (mark) => mark.colour === SAND_GRAIN || mark.colour === SAND_SHADE,
          ),
        ).toEqual([]);
      }
    }
  });
});
