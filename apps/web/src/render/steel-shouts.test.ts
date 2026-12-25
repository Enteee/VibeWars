import { AREA_EARSHOT, findStatusDefinition } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  nearCaster,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { shouted } from "./steel-blocks.js";
import { BLOW_SECONDS, FALL_SECONDS, GLINT_AT } from "./steel-blows.js";
import { clampOf } from "./steel-footing.js";
import {
  BREAK_SECONDS,
  BREAK_SLIDE,
  glyphOf,
  PLATE_HALF,
  RALLY,
  rallyFree,
  rallyOwner,
  rallyPlaces,
  sweepFrom,
  type RallyKind,
} from "./steel-shouts.js";
import {
  backOf,
  BREATH,
  frontOf,
  poleAngle,
  RIM_IN,
  RIM_OUT,
  SLIVER_SPAN,
  THREAD_SPAN,
  TOP_FREE,
  UP,
  WIDE_SPAN,
  POLE_HALF,
} from "./steel-signets.js";
import { FADE_SECONDS } from "./steel-stances.js";
import {
  CASTER_TALL,
  ELITE_GOLD,
  ENERGY,
  FLAT,
  IRON,
  IRON_DARK,
  overBand,
  RIM,
  SPARK,
  STAMP_REACH,
  STEEL,
  STEEL_EDGE,
} from "./steel-vocab.js";

const WATCH = "warrior.watch-yourself";
const CHARGE = "warrior.charge";
const RETREAT = "warrior.retreat";
const SHIELDS = "warrior.shields-up";
const LIMIT = "warrior.to-the-limit";
const FEAR = "warrior.fear-me";
const VICTORY = "warrior.victory-is-mine";
const NONE_SHALL_PASS = "warrior.none-shall-pass";
const JUSTICE = "warrior.for-great-justice";
const FOUR = [WATCH, CHARGE, RETREAT, SHIELDS] as const;
/** The party shouts, the self shouts (#5630) and "For Great Justice!" (#5650): every skill with a rally plate. */
const SEVEN = [...FOUR, LIMIT, FEAR, JUSTICE] as const;
type Rally = (typeof SEVEN)[number];
/** Each skill's status and the shape its plate engraves. */
const STATUS: Readonly<Record<Rally, string>> = {
  [WATCH]: "watch-yourself",
  [CHARGE]: "charge",
  [RETREAT]: "retreat",
  [SHIELDS]: "shields-up",
  [LIMIT]: "to-the-limit",
  [FEAR]: "fear-me",
  [JUSTICE]: "for-great-justice",
};
const KIND: Readonly<Record<string, RallyKind>> = {
  "watch-yourself": "watch",
  charge: "charge",
  retreat: "retreat",
  "shields-up": "shields",
  "to-the-limit": "limit",
  "fear-me": "fear",
  "for-great-justice": "justice",
};
const SKILL_OF: Readonly<Record<string, Rally>> = {
  "watch-yourself": WATCH,
  charge: CHARGE,
  retreat: RETREAT,
  "shields-up": SHIELDS,
  "to-the-limit": LIMIT,
  "fear-me": FEAR,
  "for-great-justice": JUSTICE,
};
const RALLY_IDS = [
  "charge",
  "fear-me",
  "for-great-justice",
  "retreat",
  "shields-up",
  "to-the-limit",
  "watch-yourself",
] as const;
/** The Paragon's Command shouts on the same plate, `steel-commands.test.ts`. */
const COMMAND_IDS = [
  "brace-yourself",
  "cant-touch-this",
  "fall-back",
  "find-their-weakness",
  "go-for-the-eyes",
  "godspeed",
  "help",
  "incoming",
  "make-haste",
  "never-surrender",
  "stand-your-ground",
  "we-shall-return",
] as const;
/** The Paragon's anthems on it too, `steel-chants.test.ts`. */
const ANTHEM_IDS = [
  "anthem-of-disruption",
  "anthem-of-envy",
  "anthem-of-guidance",
  "anthem-of-weariness",
  "crippling-anthem",
] as const;
/** The Paragon's Leadership chants on it too, `steel-echoes.test.ts`. */
const CREST_IDS = ["anthem-of-flame", "anthem-of-fury", "defensive-anthem"] as const;
/** The Paragon's Leadership shouts on it too (#5932). */
const LEAD_IDS = ["lead-the-way", "theyre-on-fire"] as const;
/** The Paragon's Motivation shouts on it too, `steel-finales.test.ts`. */
const ELITE_IDS = ["its-just-a-flesh-wound", "the-power-is-yours"] as const;
/** The Paragon's chants with the cup on it too, `steel-motivation.test.ts` and `steel-remedies.test.ts`. */
const CUP_IDS = [
  "aria-of-restoration",
  "aria-of-zeal",
  "ballad-of-restoration",
  "chorus-of-restoration",
  "energizing-chorus",
  "hexbreaker-aria",
  "lyric-of-purification",
  "lyric-of-zeal",
  "song-of-concentration",
  "song-of-power",
  "song-of-purification",
  "song-of-restoration",
  "zealous-anthem",
] as const;
/** A shout with no plate of its own: C2's stitches. */
const UNREGISTERED = "i-will-avenge-you";

/** test-support's body: feet at 200, 300, radius 14. */
const FEET = { x: 200, y: 300 };
const R = 14;
/** A figure's height over its feet, a standing body's `tall`. */
const FIGURE = STACK_HEIGHT * ACTOR_RADIUS;
/** Where test-support's strike says the caster shouted from. */
const FROM = { x: 200, y: 281 };
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));
/** A facing every `step` degrees round. */
function facings(step: number): Point[] {
  const out: Point[] = [];
  for (let deg = 0; deg < 360; deg += step) {
    const a = (deg * Math.PI) / 180;
    out.push({ x: Math.cos(a), y: Math.sin(a) });
  }
  return out;
}
const WORN = 12;

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function points(painted: readonly Mark[]): Point[] {
  return painted.flatMap((mark) => mark.points);
}

/** The frame of `skill`'s status on a body wearing `worn` besides it. */
function frameOf(skill: Rally, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  const own = STATUS[skill];
  const worn = [...new Set([own, ...(at.worn ?? [])])].sort();
  return onBody(WORN, { statusId: own, ...at, worn });
}

function worn(skill: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(skill);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ending(skill: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(skill).end;
  if (end === undefined) {
    throw new Error(`${skill} has no end`);
  }
  return marks((painter) => end.paint(painter, frame, t));
}

function impactOf(skill: string): ImpactArt {
  const art = signatureOf(skill)?.impact;
  if (art === undefined) {
    throw new Error(`${skill} has no impact`);
  }
  return art;
}

function drawn(skill: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(skill);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** `p`'s angle round the feet and its distance in from the body's edge. */
function polar(p: Point): { angle: number; inset: number } {
  return {
    angle: Math.atan2(p.y - FEET.y, p.x - FEET.x),
    inset: R - Math.hypot(p.x - FEET.x, p.y - FEET.y),
  };
}

const plates = (painted: readonly Mark[]): Mark[] =>
  painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);

describe("the party shouts (#5629)", () => {
  it("are each an impact and an onBody from their own status; none casts, pulses, targets empty or waits on Energy", () => {
    for (const skill of SEVEN) {
      const signature = signatureOf(skill);
      expect(signature?.impact, skill).toBeDefined();
      expect(signature?.onBody?.end, skill).toBeDefined();
      expect(signature?.cast, skill).toBeUndefined();
      expect(signature?.groundPulse, skill).toBeUndefined();
      expect(signature?.impact?.emptyTarget, skill).toBeUndefined();
      expect(signature?.impact?.energyOnly, skill).toBeUndefined();
      expect(signature?.impact?.casterBounds !== undefined, skill).toBe(true);
      expect(statusOf(skill)).toBe(STATUS[skill]);
      expect(findStatusDefinition(STATUS[skill])?.category, skill).toBe("shout");
    }
    // The owner list holds only those with a look: these seven, the Paragon's shouts and its chants.
    expect([...RALLY.keys()]).toEqual(
      [
        ...RALLY_IDS,
        ...COMMAND_IDS,
        ...ANTHEM_IDS,
        ...CREST_IDS,
        ...LEAD_IDS,
        ...ELITE_IDS,
        ...CUP_IDS,
      ].sort(),
    );
  });
});

describe("the order bark (#5629)", () => {
  const steelOf = (painted: readonly Mark[]): Mark[] =>
    painted.filter((mark) => mark.name === "fillPoints" && mark.colour === STEEL);

  it("rides `shoutedFrom` along its facing for every `at`; the gold hairline on Charge's alone", () => {
    for (const age of [0.05, 0.15, 0.25]) {
      for (const facing of EIGHT) {
        for (const at of [FROM, { x: 500, y: 100 }, { x: 140, y: 420 }]) {
          const frame = strike(age, {
            at,
            hits: [hit({ at }), hit({ at: { x: 260, y: 300 } })],
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          for (const skill of SEVEN) {
            const painted = drawn(skill, frame);
            const arc = steelOf(painted);
            expect(arc, skill).toHaveLength(1);
            const mid = points(arc).reduce((s, p) => ({ x: s.x + p.x, y: s.y + p.y }), {
              x: 0,
              y: 0,
            });
            const n = points(arc).length;
            const way =
              Math.atan2(mid.y / n - FROM.y, mid.x / n - FROM.x) - Math.atan2(facing.y, facing.x);
            expect(Math.abs(wrap(way)), skill).toBeLessThan(0.05);
            const gold = coloured(painted, ELITE_GOLD);
            expect(gold.length, skill).toBe(skill === CHARGE ? 1 : 0);
            // The order bark is C2's along the facing, the hairline aside.
            expect(
              painted.filter((mark) => mark.colour !== ELITE_GOLD),
              skill,
            ).toEqual(drawn("warrior.i-will-survive", frame));
          }
        }
      }
    }
  });

  it("lays Charge's hairline along the arc's inner edge, r-0.9, ±0.8 of its span", () => {
    const frame = strike(0.1, { hits: [] });
    const [gold] = coloured(drawn(CHARGE, frame), ELITE_GOLD);
    const [arc] = steelOf(drawn(CHARGE, frame));
    if (gold === undefined || arc === undefined) {
      throw new Error("no hairline or arc");
    }
    const ring =
      arc.points.reduce((s, p) => s + Math.hypot(p.x - FROM.x, p.y - FROM.y), 0) /
      arc.points.length;
    const span = (pts: readonly Point[]) => {
      const angles = pts.map((p) => Math.atan2(p.y - FROM.y, p.x - FROM.x));
      return Math.max(...angles) - Math.min(...angles);
    };
    for (const p of gold.points) {
      expect(Math.hypot(p.x - FROM.x, p.y - FROM.y)).toBeCloseTo(ring - 0.9, 0);
    }
    expect(span(gold.points) / span(arc.points)).toBeCloseTo(0.8, 2);
  });

  it('paints once, never per hit, and alone at the caster with no hit ("Retreat!" with nobody dead)', () => {
    for (const skill of SEVEN) {
      const one = drawn(skill, strike(0.1, { hits: [hit()] }));
      expect(drawn(skill, strike(0.1, { hits: [hit(), hit(), hit()] })), skill).toEqual(one);
      expect(drawn(skill, strike(0.1, { hits: [] })), skill).toEqual(one);
      expect(one.length, skill).toBeGreaterThan(0);
    }
  });

  it("leaves C2's four barks as they were: no hairline on any", () => {
    for (const skill of [
      "warrior.you-will-die",
      "warrior.i-will-survive",
      "warrior.i-will-avenge-you",
      "warrior.i-meant-to-do-that",
    ]) {
      for (const casterDown of [false, true]) {
        const frame = strike(0.1, {
          hits: [hit({ targeted: true, at: { x: 200, y: 500 } })],
          casterDown,
          fallen: [{ x: 120, y: 260 }],
        });
        expect(coloured(drawn(skill, frame), ELITE_GOLD), skill).toEqual([]);
      }
    }
  });

  it("stays inside its caster bounds, the ring at earshot", () => {
    for (const skill of SEVEN) {
      for (const age of [0, 0.1, 0.2, 0.29]) {
        for (const facing of EIGHT) {
          const frame = strike(age, {
            hits: [],
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          const { near, outside } = nearCaster(impactOf(skill), frame, AREA_EARSHOT * 2);
          expect(near, skill).toBeGreaterThan(0);
          expect(outside, skill).toEqual([]);
        }
      }
    }
  });

  it("holds C2's still bark under reduced motion: half earshot, 0.5 s, then gone", () => {
    for (const skill of SEVEN) {
      const still = (age: number) => drawn(skill, strike(age, { hits: [], reducedMotion: true }));
      expect(still(0.05), skill).toEqual(still(0.45));
      for (const p of points(steelOf(still(0.05)))) {
        const d = Math.hypot(p.x - FROM.x, p.y - FROM.y);
        expect(Math.abs(d - AREA_EARSHOT / 2), skill).toBeLessThanOrEqual(2.3);
      }
      expect(still(0.51), skill).toEqual([]);
    }
  });
});

describe("the rally plate's place (#5629)", () => {
  const FINE = facings(0.1);
  /** C's three flips, screen degrees of facing: back straight up, back straight down, front straight up. */
  const FLIPS = [90, 270, 270 + (0.2 * 180) / Math.PI];
  const nearFlip = (deg: number) => FLIPS.some((flip) => Math.abs(deg - flip) < 0.15);

  it("gives one place, or two whose shares sum to 1, for every facing", () => {
    for (const facing of FINE) {
      const places = rallyPlaces(facing);
      expect(places.length).toBeGreaterThanOrEqual(1);
      expect(places.length).toBeLessThanOrEqual(2);
      expect(places.reduce((s, p) => s + p.share, 0)).toBeCloseTo(1, 9);
    }
  });

  it("keeps each place clear of the top, the stitches, the wide yoke, the sliver and the pennant root, every tenth of a degree", () => {
    for (const facing of FINE) {
      const stitches = backOf(facing, THREAD_SPAN);
      const yoke = backOf(facing, WIDE_SPAN);
      const sliver = frontOf(facing, SLIVER_SPAN);
      const pole = poleAngle(facing);
      for (const { angle } of rallyPlaces(facing)) {
        const off = (b: number) => Math.abs(wrap(angle - b));
        expect(off(UP)).toBeGreaterThanOrEqual(TOP_FREE + PLATE_HALF);
        expect(off(stitches)).toBeGreaterThanOrEqual(THREAD_SPAN + PLATE_HALF);
        expect(off(yoke)).toBeGreaterThanOrEqual(WIDE_SPAN + PLATE_HALF);
        expect(off(sliver)).toBeGreaterThanOrEqual(SLIVER_SPAN + PLATE_HALF);
        expect(off(pole)).toBeGreaterThanOrEqual(POLE_HALF + PLATE_HALF);
        expect(rallyFree(facing)(angle)).toBe(true);
      }
    }
  });

  it("moves only by sliding or fading, jumping only at C's three flips", () => {
    let last = rallyPlaces(FINE[FINE.length - 1] ?? { x: 1, y: 0 });
    const jumps: number[] = [];
    FINE.forEach((facing, index) => {
      const deg = index * 0.1;
      const now = rallyPlaces(facing);
      // How much of the plate is somewhere it was not a tenth of a degree ago.
      const jumped = now
        .filter((place) => !last.some((was) => Math.abs(wrap(place.angle - was.angle)) < 0.03))
        .reduce((s, place) => s + place.share, 0);
      if (jumped > 0.02) {
        jumps.push(deg);
        expect(nearFlip(deg), `jumped ${String(jumped)} at ${String(deg)}°`).toBe(true);
      }
      last = now;
    });
    // Each flip moves the plate with C's marks, at most once.
    expect(jumps.length).toBeLessThanOrEqual(FLIPS.length);
  });
});

describe("the rally plate (#5629)", () => {
  it("lies only inside r-4.5..r-0.5 and ±0.24 rad round its places, every facing", () => {
    for (const facing of facings(3)) {
      const places = rallyPlaces(facing);
      for (const skill of SEVEN) {
        for (const moving of [undefined, facing]) {
          const painted = worn(skill, frameOf(skill, { facing, moving }));
          expect(plates(painted).length, skill).toBe(places.length);
          for (const p of points(painted)) {
            const { angle, inset } = polar(p);
            expect(inset, skill).toBeGreaterThanOrEqual(RIM_OUT - 1e-9);
            expect(inset, skill).toBeLessThanOrEqual(RIM_IN + 1e-9);
            expect(
              places.some((place) => Math.abs(wrap(angle - place.angle)) <= PLATE_HALF + 1e-9),
              skill,
            ).toBe(true);
          }
        }
      }
    }
  });

  it("paints each place at its share: across a fade, two plates whose alphas sum to 1", () => {
    let seen = 0;
    for (const facing of facings(0.5)) {
      const places = rallyPlaces(facing);
      if (places.length !== 2) {
        continue;
      }
      seen += 1;
      const skins = plates(worn(SHIELDS, frameOf(SHIELDS, { facing })));
      expect(skins.map((mark) => mark.alpha).reduce((s, a) => s + a, 0)).toBeCloseTo(1, 9);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("is iron-outlined steel, lit on its outer edge; the seven shapes distinct in data, Charge's with the hairline", () => {
    const shapes = new Set<string>();
    for (const skill of SEVEN) {
      const painted = worn(skill, frameOf(skill, { facing: { x: 0, y: 1 } }));
      expect(plates(painted), skill).toHaveLength(1);
      expect(
        painted.some((mark) => mark.name === "strokePoints" && mark.colour === IRON),
        skill,
      ).toBe(true);
      expect(coloured(painted, STEEL_EDGE), skill).toHaveLength(1);
      expect(coloured(painted, ELITE_GOLD).length, skill).toBe(skill === CHARGE ? 1 : 0);
      for (const mark of coloured(painted, ELITE_GOLD)) {
        for (const p of mark.points) {
          expect(polar(p).inset).toBeCloseTo(4, 6);
        }
      }
      const kind = KIND[STATUS[skill]] ?? "watch";
      const frame = onBody(WORN);
      // Drawn at one angle so only the shape tells them apart.
      shapes.add(JSON.stringify(glyphOf(kind, frame, 0)));
    }
    expect(shapes.size).toBe(7);
    // The engraved strokes sit round the plate's middle, r-2.5, inside the plate.
    for (const kind of [
      "watch",
      "charge",
      "retreat",
      "shields",
      "limit",
      "fear",
      "justice",
    ] as const) {
      for (const p of glyphOf(kind, onBody(WORN), 1).flat()) {
        const { angle, inset } = polar(p);
        expect(inset).toBeGreaterThan(RIM_OUT);
        expect(inset).toBeLessThan(RIM_IN);
        expect(Math.abs(wrap(angle - 1))).toBeLessThan(PLATE_HALF);
      }
    }
  });

  it("stacks: for every set of the seven worn, exactly one look paints, in the first id's shape", () => {
    for (let mask = 1; mask < 1 << RALLY_IDS.length; mask += 1) {
      const set = RALLY_IDS.filter((_, index) => (mask & (1 << index)) !== 0);
      // C2's stitches and pennant and a stance beside, sorted as the renderer sorts.
      const all = [...set, "i-will-avenge-you", "i-will-survive", "soldiers-stance"].sort();
      const painting = set.filter((id) => {
        const skill = SKILL_OF[id] ?? WATCH;
        return worn(skill, onBody(WORN, { statusId: id, worn: all })).length > 0;
      });
      expect(painting, set.join(",")).toEqual([set[0]]);
      expect(rallyOwner(all)).toBe(set[0]);
    }
    // An unregistered shout first in `worn` never takes the plate: the eye shows.
    const unregistered = [UNREGISTERED, "watch-yourself"];
    expect(
      worn(WATCH, onBody(WORN, { statusId: "watch-yourself", worn: unregistered })).length,
    ).toBe(worn(WATCH, frameOf(WATCH)).length);
    // The stacked Warrior's one plate is Charge's.
    const stacked = ["charge", "shields-up", "watch-yourself", "i-will-survive"];
    expect(
      coloured(worn(CHARGE, onBody(WORN, { statusId: "charge", worn: stacked })), ELITE_GOLD),
    ).toHaveLength(1);
  });

  it("lights its outer edge spark-white only while moving, and only Charge's and Retreat's", () => {
    for (const skill of SEVEN) {
      for (const facing of EIGHT) {
        const standing = worn(skill, frameOf(skill, { facing }));
        const moving = worn(skill, frameOf(skill, { facing, moving: { x: 0, y: 1 } }));
        expect(coloured(standing, SPARK), skill).toEqual([]);
        const lit = skill === CHARGE || skill === RETREAT;
        expect(coloured(moving, SPARK).length > 0, skill).toBe(lit);
        for (const p of points(coloured(moving, SPARK))) {
          expect(polar(p).inset).toBeCloseTo(0.7, 6);
        }
      }
    }
    // Retreat's edge lights under Charge's plate only as Charge's: the owner draws.
    const both = ["charge", "retreat"];
    const moving = { x: 1, y: 0 };
    expect(worn(RETREAT, onBody(WORN, { statusId: "retreat", worn: both, moving }))).toEqual([]);
  });

  it("pairs with K's drill: a lit drill under a rally status has the plate; a dim drill never a worn plate", () => {
    const drill = (wearing: readonly string[]) =>
      marks((painter) =>
        bodyArt("warrior.soldiers-stance").paintOver(
          painter,
          onBody(WORN, { statusId: "soldiers-stance", worn: wearing, startedAt: null }),
        ),
      );
    for (const id of RALLY_IDS) {
      const wearing = [id, "soldiers-stance"].sort();
      expect(shouted(wearing)).toBe(true);
      expect(coloured(drill(wearing), SPARK).length).toBeGreaterThan(0);
      const skill = SKILL_OF[id] ?? WATCH;
      expect(worn(skill, onBody(WORN, { statusId: id, worn: wearing })).length).toBeGreaterThan(0);
    }
    expect(shouted(["soldiers-stance"])).toBe(false);
    expect(coloured(drill(["soldiers-stance"]), SPARK)).toEqual([]);
    expect(rallyOwner(["soldiers-stance"])).toBeUndefined();
    // A chant lights the drill and owns the plate too (#5937).
    expect(shouted(["defensive-anthem", "soldiers-stance"])).toBe(true);
    expect(rallyOwner(["defensive-anthem", "soldiers-stance"])).toBe("defensive-anthem");
  });

  it("changes with no amount: the same plate however long it has left", () => {
    for (const skill of SEVEN) {
      expect(worn(skill, frameOf(skill, { endsAt: 40 }))).toEqual(worn(skill, frameOf(skill)));
      expect(worn(skill, frameOf(skill, { endsAt: null }))).toEqual(worn(skill, frameOf(skill)));
    }
  });

  it("holds still under reduced motion, the moving edge a state", () => {
    for (const skill of SEVEN) {
      for (const moving of [undefined, { x: 1, y: 0 }]) {
        const at = (clock: number) =>
          worn(skill, frameOf(skill, { clock, moving, reducedMotion: true }));
        expect(at(10.01), skill).toEqual(at(15));
      }
    }
  });
});

describe("the rally plate's ends (#5629)", () => {
  const spentWays: readonly Partial<OnBodyFrame>[] = [
    { spentBy: "warrior.power-attack" },
    { endedBySwing: true },
  ];

  it("breaks Watch Yourself! when spent, owner or not: the crack, the halves sliding apart, nothing past 250 ms", () => {
    for (const spent of spentWays) {
      for (const beside of [[], ["charge"]]) {
        const last = frameOf(WATCH, { ...spent, worn: beside });
        const early = ending(WATCH, last, 0.05 / FADE_SECONDS);
        expect(coloured(early, IRON_DARK)).toHaveLength(1);
        expect(plates(early)).toHaveLength(2);
        expect(coloured(early, SPARK)).toEqual([]);
        // The halves part by up to the slide, along the rim, inside the band.
        const late = ending(WATCH, last, 0.24 / FADE_SECONDS);
        expect(coloured(late, IRON_DARK)).toEqual([]);
        const place = rallyPlaces(last.facing)[0]?.angle ?? 0;
        for (const p of points(late)) {
          const { angle, inset } = polar(p);
          expect(Math.abs(wrap(angle - place))).toBeLessThanOrEqual(
            PLATE_HALF + BREAK_SLIDE + 0.04 + 1e-9,
          );
          expect(inset).toBeGreaterThanOrEqual(RIM_OUT - 1e-9);
          expect(inset).toBeLessThanOrEqual(RIM_IN + 1e-9);
        }
        expect(ending(WATCH, last, (BREAK_SECONDS + 0.01) / FADE_SECONDS)).toEqual([]);
        expect(ending(WATCH, last, 1)).toEqual([]);
      }
    }
  });

  it("fades otherwise, C2's 300 ms, only when no other rally status is left", () => {
    for (const skill of SEVEN) {
      const ways: Partial<OnBodyFrame>[] = skill === WATCH ? [{}] : [{}, ...spentWays];
      for (const way of ways) {
        const last = frameOf(skill, way);
        const faded = ending(skill, last, 0.5);
        expect(coloured(faded, IRON_DARK), skill).toEqual([]);
        expect(plates(faded), skill).toHaveLength(1);
        expect(plates(faded)[0]?.alpha, skill).toBeCloseTo(0.5, 9);
        expect(points(faded), skill).toEqual(points(worn(skill, last)));
        expect(ending(skill, last, 1), skill).toEqual([]);
        // Another rally status still worn takes the plate on the next frame.
        const other = RALLY_IDS.find((id) => id !== STATUS[skill]) ?? "charge";
        expect(ending(skill, frameOf(skill, { ...way, worn: [other] }), 0.5), skill).toEqual([]);
        // An unregistered shout left over does not hold the fade back.
        expect(
          plates(ending(skill, frameOf(skill, { ...way, worn: [UNREGISTERED] }), 0.5)),
          skill,
        ).toHaveLength(1);
      }
    }
  });

  it("under reduced motion holds the cracked plate, then nothing; skips the fade", () => {
    for (const spent of spentWays) {
      const last = frameOf(WATCH, { ...spent, reducedMotion: true });
      const held = ending(WATCH, last, 0.01);
      expect(coloured(held, IRON_DARK)).toHaveLength(1);
      expect(ending(WATCH, last, 0.2 / FADE_SECONDS)).toEqual(held);
      expect(ending(WATCH, last, (BREAK_SECONDS + 0.01) / FADE_SECONDS)).toEqual([]);
    }
    for (const skill of SEVEN) {
      expect(ending(skill, frameOf(skill, { reducedMotion: true }), 0.5), skill).toEqual([]);
    }
  });
});

describe("the rally plate's reach (#5629)", () => {
  it("paints inside its bounds, worn and ending, facing and moving every way", () => {
    for (const skill of SEVEN) {
      const box = bodyArt(skill).bounds(FEET.x, FEET.y, 14, R);
      for (const facing of facings(5)) {
        for (const moving of [undefined, facing]) {
          const frame = frameOf(skill, { facing, moving });
          const painted = [
            ...worn(skill, frame),
            ...ending(skill, frame, 0.5),
            ...ending(skill, { ...frame, endedBySwing: true }, 0.1),
            ...ending(skill, { ...frame, endedBySwing: true }, 0.7),
          ];
          const outside = points(painted).filter(
            (p) => p.x < box.left || p.x > box.right || p.y < box.top || p.y > box.bottom,
          );
          expect(outside, skill).toEqual([]);
        }
      }
    }
  });

  it("reaches nothing over r+8 of the bearer or a body at melee range all round, facing every way", () => {
    const over = (painted: readonly Mark[], bodies: readonly { at: Point; tall: number }[]) =>
      points(painted).filter((p) => bodies.some((body) => overBand(p, body)));
    const near = (way: Point, tall: number) => ({
      at: { x: FEET.x + way.x * 2 * R, y: FEET.y + way.y * 2 * R },
      tall,
    });
    for (const skill of SEVEN) {
      for (const facing of facings(2)) {
        for (const moving of [undefined, facing]) {
          for (const tall of [14, FIGURE]) {
            const frame = frameOf(skill, { facing, moving, tall });
            const painted = [
              ...worn(skill, frame),
              ...ending(skill, frame, 0.3),
              ...ending(skill, { ...frame, endedBySwing: true }, 0.05),
              ...ending(skill, { ...frame, spentBy: "warrior.frenzy" }, 0.6),
            ];
            const where = `${skill} facing ${JSON.stringify(facing)}, tall ${String(tall)}`;
            expect(over(painted, [{ at: FEET, tall }]), where).toEqual([]);
            expect(
              over(
                painted,
                EIGHT.map((way) => near(way, FIGURE)),
              ),
              where,
            ).toEqual([]);
          }
        }
      }
    }
  });
});

/** `frame` with its shout's every look painted, ground then air. */
function sweepParts(frame: ImpactFrame): { bark: Mark[]; fall: Mark[] } {
  const all = drawn(NONE_SHALL_PASS, frame);
  const bark = drawn(CHARGE, frame).filter((mark) => mark.colour !== ELITE_GOLD);
  return { bark: all.slice(0, bark.length), fall: all.slice(bark.length) };
}

/** A knocked foe at `at`, facing the Warrior. */
function knocked(at: Point): ImpactHit {
  return hit({ at, knocked: true, damage: 0, tall: 14 });
}

/** The fall's ticks: iron strokes of two points. */
const ticks = (fall: readonly Mark[]): Mark[] =>
  fall.filter((mark) => mark.colour === IRON && mark.points.length === 2);

/** Ages across a fall's life, and its still under reduced motion. */
const FALL_AGES = [0, 0.1, 0.3, 0.5, 0.79];

describe("the self shouts and the payoffs (#5630)", () => {
  it("To the Limit! and Fear Me! are an impact and an onBody; the take and the sweep impacts alone", () => {
    for (const skill of [LIMIT, FEAR, VICTORY, NONE_SHALL_PASS]) {
      const signature = signatureOf(skill);
      expect(signature?.impact?.casterBounds !== undefined, skill).toBe(true);
      expect(signature?.cast, skill).toBeUndefined();
      expect(signature?.groundPulse, skill).toBeUndefined();
      expect(signature?.impact?.energyOnly, skill).toBeUndefined();
      expect(signature?.impact?.energyLossHits, skill).toBeUndefined();
    }
    for (const skill of [LIMIT, FEAR] as const) {
      expect(signatureOf(skill)?.onBody?.end, skill).toBeDefined();
      expect(signatureOf(skill)?.impact?.emptyTarget, skill).toBeUndefined();
      expect(statusOf(skill)).toBe(STATUS[skill]);
    }
    expect(signatureOf(VICTORY)?.onBody).toBeUndefined();
    expect(signatureOf(VICTORY)?.impact?.emptyTarget).toBe(true);
    expect(signatureOf(VICTORY)?.impact?.hitBounds === undefined).toBe(true);
    expect(signatureOf(NONE_SHALL_PASS)?.onBody).toBeUndefined();
    expect(signatureOf(NONE_SHALL_PASS)?.impact?.emptyTarget).toBeUndefined();
    expect(signatureOf(NONE_SHALL_PASS)?.impact?.hitBounds !== undefined).toBe(true);
  });

  it("one plate on a Warrior with To the Limit! and a hearer's Watch Yourself!: the capped bar", () => {
    const both = ["to-the-limit", "watch-yourself"];
    expect(rallyOwner(both)).toBe("to-the-limit");
    expect(worn(WATCH, onBody(WORN, { statusId: "watch-yourself", worn: both }))).toEqual([]);
    expect(worn(LIMIT, onBody(WORN, { statusId: "to-the-limit", worn: both }))).toEqual(
      worn(LIMIT, frameOf(LIMIT)),
    );
    // To the Limit! ending under Charge!: no fade, Charge's plate stays.
    const charged = ["charge", "to-the-limit"];
    expect(ending(LIMIT, onBody(WORN, { statusId: "to-the-limit", worn: charged }), 0.5)).toEqual(
      [],
    );
  });
});

describe("the take (#5630)", () => {
  const FOE = { x: 260, y: 240 };
  const foe = hit({ at: FOE, targeted: true, damage: 0 });
  const warrior = hit({ at: FROM, healed: 40, damage: 0, facing: { x: 1, y: 0 } });
  const wayToFoe = (() => {
    const dx = FOE.x - FROM.x;
    const dy = FOE.y - FROM.y;
    const length = Math.hypot(dx, dy);
    return { x: dx / length, y: dy / length };
  })();

  it("barks at the foe it named with the elite hairline, every time, and never draws the sight", () => {
    for (const age of [0, 0.1, 0.2]) {
      for (const at of [FOE, FROM, { x: 500, y: 100 }]) {
        const frame = strike(age, { at, hits: [foe] });
        const painted = drawn(VICTORY, frame);
        // The order bark, turned at the foe, with the hairline: the take's whole look here.
        const turned = drawn(CHARGE, {
          ...frame,
          shoutedFrom: { at: FROM, facing: wayToFoe, radius: ACTOR_RADIUS },
        });
        expect(painted, `age ${String(age)}`).toEqual(turned);
        expect(coloured(painted, ELITE_GOLD).length).toBeGreaterThan(0);
      }
    }
  });

  it("adds C's breath only on a healed hit and A's glint only with Energy", () => {
    const age = 0.12;
    const bare = drawn(VICTORY, strike(age, { hits: [foe] }));
    const breath = marks((painter) => BREATH.paintAir(painter, strike(age, { hits: [warrior] })));
    expect(breath.length).toBeGreaterThan(0);
    const healed = drawn(VICTORY, strike(age, { hits: [warrior, foe] }));
    expect(healed).toEqual([...bare, ...breath]);
    const energised = drawn(VICTORY, strike(age, { hits: [foe], energy: true }));
    expect(coloured(bare, ENERGY)).toEqual([]);
    expect(coloured(energised, ENERGY).length).toBeGreaterThan(0);
    const both = drawn(VICTORY, strike(age, { hits: [warrior, foe], energy: true }));
    expect(coloured(both, ENERGY)).toEqual(coloured(energised, ENERGY));
    expect(both.slice(0, healed.length)).toEqual(healed);
    // The count of conditions is never read: the same look with three as with one.
    const three = hit({ ...warrior, healed: 120, healedFor: 120 });
    expect(drawn(VICTORY, strike(age, { hits: [three, foe], energy: true }))).toEqual(both);
  });

  it("lives as long as the longest of the bark, the breath and the glint", () => {
    const art = impactOf(VICTORY);
    expect(art.life(strike(0))).toBeCloseTo(
      Math.max(0.3, FADE_SECONDS, GLINT_AT + BLOW_SECONDS),
      9,
    );
  });

  it("stays inside its caster bounds facing every way; the breath and glint off the Warrior's line", () => {
    const art = impactOf(VICTORY);
    for (const facing of facings(15)) {
      const own = hit({ ...warrior, facing });
      for (const age of [0, 0.05, 0.12, 0.2, 0.3]) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, {
            hits: [own, foe],
            energy: true,
            reducedMotion,
            shoutedFrom: { at: FROM, facing, radius: ACTOR_RADIUS },
          });
          expect(nearCaster(art, frame, 0).outside).toEqual([]);
          const air = marks((painter) => art.paintAir(painter, frame));
          const over = points(air).filter((p) => overBand(p, { at: FROM, tall: CASTER_TALL }));
          expect(over, JSON.stringify(facing)).toEqual([]);
        }
      }
    }
  });
});

describe("the sweep (#5630)", () => {
  it("is the order bark alone with nobody knocked", () => {
    for (const age of [0, 0.1, 0.25]) {
      const at = strike(age, { at: FROM, hits: [hit({ at: FROM, damage: 0 })] });
      const { fall } = sweepParts(at);
      expect(fall).toEqual([]);
      const standing = strike(age, { hits: [hit({ damage: 0 })] });
      expect(sweepParts(standing).fall).toEqual([]);
    }
  });

  it("lays A's fall under each knocked foe alone, a full ring with three ticks", () => {
    const runner = knocked({ x: 300, y: 300 });
    const stander = hit({ at: { x: 200, y: 360 }, damage: 0 });
    const frame = strike(0.3, { hits: [runner, stander] });
    const { fall } = sweepParts(frame);
    expect(coloured(fall, RIM).length).toBeGreaterThan(0);
    for (const p of points(fall)) {
      expect(Math.hypot(p.x - runner.at.x, (p.y - runner.at.y) / FLAT)).toBeLessThan(
        STAMP_REACH / FLAT,
      );
    }
    expect(ticks(fall).length).toBeLessThanOrEqual(3);
    expect(ticks(fall).length).toBeGreaterThan(0);
    // Two knocked: two falls.
    const two = sweepParts(strike(0.3, { hits: [runner, knocked({ x: 480, y: 480 })] })).fall;
    expect(coloured(two, RIM).length).toBe(2 * coloured(fall, RIM).length);
  });

  it("throws its ticks away from where the Warrior shouted, not where it stands now", () => {
    const feet = { x: 300, y: 300 };
    for (const facing of EIGHT) {
      const from = { x: feet.x - facing.x * 40, y: feet.y - facing.y * 40 };
      // The Warrior has stepped since, past the foe, beside its column: thrown from
      // where it stands now, the ticks would point back at the shout.
      const now = {
        x: feet.x + facing.x * 60 + (Math.abs(facing.x) < 0.5 ? 70 : 0),
        y: feet.y + facing.y * 60,
      };
      const frame = strike(0.3, {
        hits: [knocked(feet)],
        casterFeet: now,
        caster: { x: now.x, y: now.y - 20 },
        shoutedFrom: { at: from, facing, radius: ACTOR_RADIUS },
      });
      const shown = ticks(sweepParts(frame).fall);
      expect(shown.length, JSON.stringify(facing)).toBeGreaterThan(0);
      const away = Math.atan2((feet.y - from.y) / FLAT, feet.x - from.x);
      for (const tick of shown) {
        const start = tick.points[0] ?? feet;
        const off = Math.atan2(start.y - feet.y, start.x - feet.x);
        // Unflattening only stretches y, so the tick keeps its side of the line.
        const toward = Math.cos(off) * Math.cos(away) + Math.sin(off) * Math.sin(away);
        expect(toward, JSON.stringify(facing)).toBeGreaterThan(0);
      }
    }
    // The Warrior never seen: A's `swingOf` source.
    const unseen = strike(0.3, { hits: [knocked(feet)], shoutedFrom: undefined });
    expect(ticks(sweepParts(unseen).fall).length).toBeGreaterThan(0);
    expect(sweepFrom(unseen, knocked(feet))).toEqual(unseen.casterFeet);
  });

  it("flattens 1, 0.75 or 0.55, never less, and keeps out of every bar band: due north, south, east, west and in a crowd", () => {
    const warrior = { x: 200, y: 281 };
    const reach = 2 * ACTOR_RADIUS;
    const ways = [
      { x: 0, y: -1 },
      { x: 0, y: 1 },
      { x: 1, y: 0 },
      { x: -1, y: 0 },
    ];
    const layouts: ImpactHit[][] = ways.map((way) => [
      knocked({ x: warrior.x + way.x * reach, y: warrior.y + way.y * reach }),
    ]);
    // A crowd: a runner with a body on every side.
    const centre = { x: 300, y: 300 };
    layouts.push([
      knocked(centre),
      ...EIGHT.map((way) =>
        knocked({ x: centre.x + way.x * reach, y: centre.y + way.y * reach * FLAT }),
      ),
    ]);
    for (const hits of layouts) {
      const bodies = [{ at: warrior, tall: CASTER_TALL }, ...hits.map((each) => each)];
      for (const each of hits) {
        const clamp = clampOf(each.at, FROM, bodies);
        expect(clamp.flat).toBeGreaterThanOrEqual(0.55);
        expect([1, 0.75, 0.55]).toContain(clamp.flat);
      }
      for (const age of FALL_AGES) {
        for (const reducedMotion of [false, true]) {
          const frame = strike(age, { hits, reducedMotion, casterFeet: warrior });
          const { fall } = sweepParts(frame);
          const over = points(fall).filter((p) => bodies.some((body) => overBand(p, body)));
          expect(over, `${String(hits.length)} at ${String(age)}`).toEqual([]);
        }
      }
    }
  });

  it("paints inside its bounds, casterBounds or hitBounds", () => {
    const art = impactOf(NONE_SHALL_PASS);
    const hand = { x: 200, y: 260 };
    for (const facing of EIGHT) {
      const hits = [
        knocked({ x: 200 + facing.x * 30, y: 281 + facing.y * 30 }),
        knocked({ x: 200 + facing.x * 150, y: 281 + facing.y * 150 }),
      ];
      for (const age of FALL_AGES) {
        const at = hits[0]?.at ?? FROM;
        const frame = strike(age, { at, hits, shoutedFrom: { at: FROM, facing, radius: R } });
        const boxes = [
          art.bounds(at.x, at.y, 40),
          ...(art.casterBounds === undefined ? [] : [art.casterBounds(hand)]),
          ...hits.flatMap((each) => (art.hitBounds === undefined ? [] : [art.hitBounds(each.at)])),
        ];
        const outside = points(drawn(NONE_SHALL_PASS, frame)).filter(
          (p) =>
            !boxes.some(
              (box) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
            ),
        );
        expect(outside).toEqual([]);
      }
    }
  });

  it("lives the fall's 0.8 s with a knocked foe, the bark's otherwise; reduced motion lays the fall at once", () => {
    const art = impactOf(NONE_SHALL_PASS);
    expect(art.life(strike(0, { hits: [knocked({ x: 300, y: 300 })] }))).toBe(FALL_SECONDS);
    expect(art.life(strike(0, { hits: [hit({ damage: 0 })] }))).toBe(0.3);
    const still = strike(0, { hits: [knocked({ x: 300, y: 300 })], reducedMotion: true });
    expect(coloured(sweepParts(still).fall, RIM).length).toBeGreaterThan(0);
    expect(sweepParts({ ...still, age: 0.4 }).fall).toEqual(sweepParts(still).fall);
  });
});
