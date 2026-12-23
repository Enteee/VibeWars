import { findStatusDefinition } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { STANCE_COLOUR } from "./body-rings.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import {
  bodyArt,
  hit,
  marks,
  onBody,
  statusOf,
  strike,
  type Mark,
} from "./signatures/test-support.js";
import { CRIT_FLASH } from "./steel-axe.js";
import {
  BLOW_SECONDS,
  blowAlpha,
  FALL_AT,
  FALL_SECONDS,
  paintParry,
  parryShape,
  swingOf,
} from "./steel-blows.js";
import {
  COWARD,
  DISTRACTING_BLOW,
  feintOf,
  FLURRY,
  FOR_GREAT_JUSTICE,
  FRENZIED_DEFENSE,
  GRAPPLE,
  ON_YOUR_KNEES,
  parryPoints,
  placeParry,
  SKULL_CRACK,
  SYMBOLIC_STRIKE,
  TRIES,
  WILD_BLOW,
  YOURE_ALL_ALONE,
} from "./steel-brawl.js";
import { type GuardKind, wornGuard } from "./steel-blocks.js";
import { glyphOf, rally, sweep } from "./steel-shouts.js";
import { bark } from "./steel-signets.js";
import { steelStance } from "./steel-stances.js";
import { clampOf, FLATTENS, ownHit, paintClampedFall, paintSelfFall } from "./steel-footing.js";
import { bandsOf } from "./steel-hammers.js";
import {
  along,
  type BarBody,
  CASTER_TALL,
  chestAt,
  ELITE_GOLD,
  IRON,
  IRON_DARK,
  overBand,
  SPARK,
  STEEL,
} from "./steel-vocab.js";

const BLOW = "warrior.distracting-blow";
const STRIKE = "warrior.distracting-strike";
const SKULL = "warrior.skull-crack";
const WILD = "warrior.wild-blow";
const SYMBOLIC = "warrior.symbolic-strike";
const CLINCH = "warrior.grapple";
const FEINTS = [BLOW, STRIKE] as const;
const BLOWS = [SKULL, WILD, SYMBOLIC] as const;
const SIX = [...FEINTS, ...BLOWS, CLINCH] as const;
/** The board A row each plain blow is, and the rows this card must leave as they were. */
const POWER = "warrior.power-attack";
const HEADBUTT = "warrior.headbutt";
const SHOVE = "warrior.shove";
const BEFORE = [
  "warrior.disarm",
  "warrior.dwarven-battle-stance",
  HEADBUTT,
  "warrior.whirling-axe",
  SHOVE,
] as const;
const TIGER = "tiger-stance";

/** The Warrior beside the foe, in melee, as boards F's to K's tests. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 }, targeted: true };
const EAST = { caster: { x: 324, y: 286 }, casterFeet: { x: 338, y: 300 } };
/** The foe due south of the Warrior, and due north, at melee range. */
const FOE_SOUTH = { caster: { x: 300, y: 258 }, casterFeet: { x: 300, y: 272 } };
const FOE_NORTH = { caster: { x: 300, y: 314 }, casterFeet: { x: 300, y: 328 } };
const GONE = { caster: undefined, casterFeet: undefined };
const PLACES = [WARRIOR, EAST, FOE_SOUTH, FOE_NORTH] as const;

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** A body standing by, unharmed. */
function beside(x: number, y: number): ImpactHit {
  return hit({ at: { x, y }, damage: 0 });
}

/** The crowd: a body standing by on every side of the Warrior and the foe. */
const CROWD = [
  beside(262, 338),
  beside(224, 300),
  beside(262, 262),
  beside(338, 300),
  beside(300, 338),
  beside(300, 262),
];

/** The Warrior's own fall at `feet`: knocked, no damage, facing the foe. */
function own(feet: Point): ImpactHit {
  const facing = { x: Math.sign(300 - feet.x), y: Math.sign(300 - feet.y) };
  return hit({ at: feet, tall: CASTER_TALL, facing, damage: 0, knocked: true });
}

/** The skill on the foe at 300, 300, from `place`, with `others` standing by. */
function land(
  age: number,
  at: Partial<ImpactHit> = {},
  place: Partial<ImpactFrame> = WARRIOR,
  others: readonly ImpactHit[] = [],
): ImpactFrame {
  return strike(age, { radius: 14, ...place, hits: [hit({ ...FOE, ...at }), ...others] });
}

/** A Distracting hit: no damage, the foe's skill cut short. */
const CUT: Partial<ImpactHit> = { damage: 0, interrupted: true };

/** The clinch from `place`: the targeted foe (fallen with `fell`), and the Warrior's own fall with `self`. */
function clinch(
  age: number,
  { fell = true, self = true }: { fell?: boolean; self?: boolean } = {},
  place: { caster: Point; casterFeet: Point } = WARRIOR,
  others: readonly ImpactHit[] = [],
): ImpactFrame {
  const foe = hit({ ...FOE, damage: 0, knocked: fell });
  const mine = self ? [own(place.casterFeet)] : [];
  // The frame's `at`: the foe when it fell, else the Warrior when it fell, else the foe.
  const at = !fell && self ? place.casterFeet : foe.at;
  return strike(age, { radius: 14, ...place, at, hits: [foe, ...mine, ...others] });
}

function groundOf(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function airOf(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function all(id: string, frame: ImpactFrame): Mark[] {
  return [...groundOf(id, frame), ...airOf(id, frame)];
}

function points(drawn: readonly Mark[]): Point[] {
  return drawn.flatMap((mark) => mark.points);
}

/** `drawn` past every mark of `base`, one for one: what a payoff adds over its blow. */
function added(drawn: readonly Mark[], base: readonly Mark[]): Mark[] {
  const left = base.map((mark) => JSON.stringify(mark));
  return drawn.filter((mark) => {
    const index = left.indexOf(JSON.stringify(mark));
    if (index < 0) {
      return true;
    }
    left.splice(index, 1);
    return false;
  });
}

/** `frame` with nothing cut: the blow alone. */
function uncut(frame: ImpactFrame): ImpactFrame {
  return { ...frame, hits: frame.hits.map((each) => ({ ...each, interrupted: false })) };
}

/** The parts: A's bite at 1, the fall's ring and ticks, E's crit flash and breaker, the push's steel. */
const bites = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON && mark.width === 3.2);
const rings = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON_DARK && mark.name === "fillPoints");
const ticks = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === IRON && mark.width === 1.6);
const crits = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === CRIT_FLASH);
const breakers = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === STANCE_COLOUR);
const pushes = (drawn: readonly Mark[]): Mark[] =>
  drawn.filter((mark) => mark.colour === STEEL && mark.name === "fillPoints");
const gold = (drawn: readonly Mark[]): Mark[] => drawn.filter((mark) => mark.colour === ELITE_GOLD);

function mid(mark: Mark): Point {
  const sum = mark.points.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y }), { x: 0, y: 0 });
  return { x: sum.x / mark.points.length, y: sum.y / mark.points.length };
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** Every body in the frame: the Warrior and each hit. */
function bodiesOf(frame: ImpactFrame): BarBody[] {
  return [
    ...(frame.casterFeet === undefined ? [] : [{ at: frame.casterFeet, tall: CASTER_TALL }]),
    ...frame.hits,
  ];
}

/** The points of `drawn` over any body's r+8 line. */
function over(drawn: readonly Mark[], bodies: readonly BarBody[]): Point[] {
  return points(drawn).filter((p) => bodies.some((body) => overBand(p, body)));
}

/** A's parry exactly as `shape` places it, at `frame`'s beat. */
function parryAt(frame: ImpactFrame, shape: Parameters<typeof paintParry>[1]): Mark[] {
  return marks((painter) => paintParry(painter, shape, blowAlpha(frame.age, frame.reducedMotion)));
}

/** The clamp's own test, as the study's: a 1.5 u mark round `p` over any band. */
function touches(p: Point, frame: ImpactFrame): boolean {
  return bandsOf(frame).some((band) =>
    [-1.5, 1.5].some((dx) => overBand({ x: p.x + dx, y: p.y - 1.5 }, band)),
  );
}

/** Each try placed on the foe's swing, in order, and the index of the first that clears; -1 for none. */
function firstClear(
  frame: ImpactFrame,
  foe: ImpactHit,
): { placed: ReturnType<typeof parryShape>[]; k: number } {
  const swing = swingOf(frame, foe);
  const ours = along(swing.centre, swing.chest);
  const placed = TRIES.map((place) => placeParry(parryShape(swing), place, ours));
  const k = placed.findIndex((shape) => !parryPoints(shape).some((p) => touches(p, frame)));
  return { placed, k };
}

/** The feint's frames: every side, gone, a crowd, and the neighbours that move it each way. */
function feintFrames(age: number, at: Partial<ImpactHit> = CUT): ImpactFrame[] {
  return [
    ...PLACES.map((place) => land(age, at, place)),
    land(age, { ...at, facing: { x: 0, y: -1 } }, GONE),
    land(age, { ...at, facing: { x: 1, y: 0 } }, GONE),
    // Mirrored, stepped down plain and mirrored, squashed, and left out.
    land(age, at, WARRIOR, [beside(254, 314)]),
    land(age, at, WARRIOR, [beside(260, 316)]),
    land(age, at, WARRIOR, [beside(254, 322)]),
    land(age, at, WARRIOR, [beside(314, 322)]),
    land(age, at, WARRIOR, [beside(300, 338)]),
    land(age, at, WARRIOR, CROWD),
    land(age, at, FOE_NORTH, [beside(338, 300), beside(262, 300)]),
  ];
}

/** Every placing and case the six are held to. */
function hardFrames(age: number, at: Partial<ImpactHit> = {}): ImpactFrame[] {
  return [
    ...feintFrames(age, { ...CUT, ...at }),
    ...PLACES.flatMap((place) => [
      land(age, { ...at, critical: true, removedIds: [TIGER] }, place),
      land(age, { ...at, interrupted: true, applied: ["dazed"] }, place),
      clinch(age, {}, place),
      clinch(age, { self: false }, place),
      clinch(age, { fell: false }, place),
      clinch(age, { fell: false, self: false }, place),
    ]),
    land(age, { ...at, critical: true, removedIds: [TIGER], facing: { x: 0, y: -1 } }, GONE),
    land(age, { ...at, critical: true, interrupted: true }, WARRIOR, CROWD),
    clinch(age, {}, WARRIOR, CROWD),
    clinch(age, {}, FOE_NORTH, [beside(338, 300), beside(262, 300)]),
    clinch(age, { fell: false }, WARRIOR, CROWD),
  ];
}

/** A fingerprint of everything `id` paints over `frames`, to the micron: its marks, hashed. */
function fingerprint(id: string, frames: readonly ImpactFrame[]): string {
  const text = JSON.stringify(
    frames.map((frame) => all(id, frame)),
    (_key, value: unknown) => (typeof value === "number" ? Math.round(value * 1e6) : value),
  );
  let hash = 5381;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 33 + text.charCodeAt(index)) >>> 0;
  }
  return `${String(text.length)}:${hash.toString(16)}`;
}

/**
 * What boards A and E and 1K2's Shove painted on bot/developer/issue-5630, before the parry
 * was split for the clamp and the push's hairline put behind a flag: each output-neutral.
 */
const FINGERPRINTS = {
  disarm: "130433:5fcc6638",
  rider: "27307:6c746bb5",
  headbutt: "88753:32142437",
  whirling: "173983:ecdeb3a5",
  shove: "73934:c23e98a0",
};

describe("the steel (#5649)", () => {
  it("maps the six to an impact alone; Grapple's with emptyTarget and hitBounds, the hand's casterBounds", () => {
    for (const id of SIX) {
      const signature = signatureOf(id);
      expect(signature?.impact, id).toBeDefined();
      expect(signature?.cast, id).toBeUndefined();
      expect(signature?.onBody, id).toBeUndefined();
      expect(signature?.groundPulse, id).toBeUndefined();
      expect(signature?.impact?.energyOnly, id).toBeUndefined();
      expect(signature?.impact?.removalHits, id).toBeUndefined();
      expect(signature?.impact?.emptyTarget !== undefined, id).toBe(id === CLINCH);
      expect(signature?.impact?.hitBounds !== undefined, id).toBe(id === CLINCH);
      // The feint draws nothing at the hand.
      expect(signature?.impact?.casterBounds !== undefined, id).toBe(
        !(FEINTS as readonly string[]).includes(id),
      );
    }
    expect(signatureOf(BLOW)).toBe(DISTRACTING_BLOW);
    expect(signatureOf(SKULL)).toBe(SKULL_CRACK);
    expect(signatureOf(WILD)).toBe(WILD_BLOW);
    expect(signatureOf(SYMBOLIC)).toBe(SYMBOLIC_STRIKE);
    expect(signatureOf(CLINCH)).toBe(GRAPPLE);
  });

  it("Distracting Blow and Distracting Strike are one look, frame for frame", () => {
    expect(signatureOf(STRIKE)).toBe(signatureOf(BLOW));
    for (const frame of hardFrames(0.05)) {
      expect(all(STRIKE, frame)).toEqual(all(BLOW, frame));
    }
  });

  it.each(FEINTS)(
    "%s: the clamped parry on every hit it cut, nothing else, whatever the damage",
    (id) => {
      for (const damage of [0, 7]) {
        const frame = land(0.05, { interrupted: true, damage });
        const foe = frame.hits[0] ?? hit();
        const placed = feintOf(frame, swingOf(frame, foe));
        expect(placed).toBeDefined();
        if (placed !== undefined) {
          expect(airOf(id, frame)).toEqual(parryAt(frame, placed));
        }
        // Never an edge, a bite or a stamp: no gold, no chevron, nothing on the floor.
        expect(gold(airOf(id, frame))).toEqual([]);
        expect(bites(airOf(id, frame))).toEqual([]);
        expect(groundOf(id, frame)).toEqual([]);
      }
      // Nothing on a hit it did not cut, struck or not, and nothing with no hit.
      expect(all(id, land(0.05, { damage: 7 }))).toEqual([]);
      expect(all(id, land(0.05, { damage: 0 }))).toEqual([]);
      expect(all(id, strike(0.05, { ...WARRIOR, hits: [] }))).toEqual([]);
      // One parry per cut hit, none for the hit beside it.
      const one = airOf(id, land(0.05, CUT, WARRIOR, [beside(380, 300)]));
      const two = airOf(id, land(0.05, CUT, WARRIOR, [hit({ at: { x: 380, y: 300 }, ...CUT })]));
      expect(one.filter((mark) => mark.colour === SPARK)).toHaveLength(1);
      expect(two.filter((mark) => mark.colour === SPARK)).toHaveLength(2);
      // A's beat: gone by BLOW_SECONDS.
      expect(airOf(id, land(BLOW_SECONDS, CUT))).toEqual([]);
    },
  );

  it("the clamp: as A draws it when clear, else the first of TRIES that clears, else nothing", () => {
    const kinds = new Set<string>();
    for (const frame of feintFrames(0.05)) {
      const foe = frame.hits[0] ?? hit();
      const swing = swingOf(frame, foe);
      const { placed, k } = firstClear(frame, foe);
      const chosen = feintOf(frame, swing);
      expect(chosen).toEqual(k < 0 ? undefined : placed[k]);
      const place = TRIES[k];
      kinds.add(
        place === undefined
          ? "none"
          : place.squash < 1
            ? "squashed"
            : place.step !== 0
              ? "stepped"
              : place.mirrored
                ? "mirrored"
                : "drawn",
      );
      if (k === 0) {
        // As drawn: A's own parry, shape for shape.
        expect(chosen).toEqual(parryShape(swing));
      }
      if (k < 0) {
        expect(airOf(BLOW, frame)).toEqual([]);
      }
    }
    // The frames reach every rung of the ladder; no share of places is asserted.
    expect([...kinds].sort()).toEqual(["drawn", "mirrored", "none", "squashed", "stepped"]);
    // The ladder: as drawn, mirrored, then each squash's steps 3, -3, ..., -24, plain then mirrored.
    expect(TRIES.slice(0, 4)).toEqual([
      { squash: 1, step: 0, mirrored: false },
      { squash: 1, step: 0, mirrored: true },
      { squash: 1, step: 3, mirrored: false },
      { squash: 1, step: 3, mirrored: true },
    ]);
    expect([...new Set(TRIES.map((place) => place.squash))]).toEqual([1, 0.75, 0.55, 0.4]);
    expect([...new Set(TRIES.slice(2).map((place) => place.step))]).toEqual([
      3, -3, 6, -6, 9, -9, -12, -15, -18, -21, -24,
    ]);
    expect(TRIES).toHaveLength(2 + 4 * 11 * 2);
  });

  it("after the clamp, no point of the blades or the spark lies in any band", () => {
    for (const age of [0.01, 0.05, 0.2]) {
      for (const frame of feintFrames(age)) {
        for (const id of [BLOW, SKULL]) {
          const parry =
            id === SKULL
              ? added(airOf(SKULL, frame), airOf(SKULL, uncut(frame)))
              : airOf(id, frame);
          expect(over(parry, bodiesOf(frame)), `${id} at ${String(age)}`).toEqual([]);
        }
      }
    }
  });

  it("Skull Crack: A's blow with the hairline, the bite at Headbutt's head height, A's stamp", () => {
    for (const place of PLACES) {
      const frame = land(0.05, {}, place);
      const drawn = airOf(SKULL, frame);
      // The hairline rides A's edge; with the foe due north A leaves its edge out (A's open point).
      expect(gold(drawn).length > 0, JSON.stringify(place)).toBe(place !== FOE_NORTH);
      expect(gold(airOf(POWER, frame))).toEqual([]);
      // The same bite, at the same place, as Headbutt's; not A's plain one at the chest.
      expect(bites(drawn)).toHaveLength(1);
      expect(bites(drawn)).toEqual(bites(airOf(HEADBUTT, frame)));
      expect(bites(drawn)).not.toEqual(bites(airOf(POWER, frame)));
      expect(groundOf(SKULL, frame)).toEqual(groundOf(POWER, frame));
    }
  });

  it("Skull Crack: the clamped parry only on a hit it cut, nothing for Dazed", () => {
    for (const frame of feintFrames(0.05, { interrupted: true })) {
      const foe = frame.hits[0] ?? hit();
      const parry = added(airOf(SKULL, frame), airOf(SKULL, uncut(frame)));
      const placed = feintOf(frame, swingOf(frame, foe));
      expect(parry).toEqual(placed === undefined ? [] : parryAt(frame, placed));
    }
    const plain = land(0.05);
    expect(airOf(SKULL, plain).filter((mark) => mark.colour === SPARK)).toEqual([]);
    expect(all(SKULL, land(0.05, { applied: ["dazed"] }))).toEqual(all(SKULL, plain));
    const cut = land(0.05, { interrupted: true });
    expect(all(SKULL, land(0.05, { interrupted: true, applied: ["dazed"] }))).toEqual(
      all(SKULL, cut),
    );
    // A critical is the renderer's tint: no crit flash of ours.
    expect(crits(airOf(SKULL, land(0.05, { critical: true })))).toEqual([]);
  });

  it("Wild Blow: E's crit flash on every critical hit, as Thrill of Victory places it", () => {
    for (const place of PLACES) {
      const frame = land(0.05, { critical: true }, place);
      expect(crits(airOf(WILD, frame))).toHaveLength(1);
      expect(crits(airOf(WILD, frame))).toEqual(crits(airOf("warrior.thrill-of-victory", frame)));
    }
    expect(crits(airOf(WILD, land(0.05)))).toEqual([]);
    const both = land(0.05, { critical: true }, WARRIOR, [
      hit({ at: { x: 300, y: 380 }, critical: true }),
    ]);
    expect(crits(airOf(WILD, both))).toHaveLength(2);
    // A miss: no effect ran, no hit, nothing.
    expect(all(WILD, strike(0.05, { ...WARRIOR, hits: [] }))).toEqual([]);
    expect(crits(airOf(WILD, land(BLOW_SECONDS, { critical: true })))).toEqual([]);
  });

  it("Wild Blow: E's breaker only with a stance in removedIds, by its category", () => {
    const crit = { critical: true };
    expect(breakers(airOf(WILD, land(0.05, crit)))).toEqual([]);
    expect(breakers(airOf(WILD, land(0.05, { ...crit, removedIds: ["regeneration"] })))).toEqual(
      [],
    );
    for (const stance of [TIGER, "gladiators-defense", "frenzy"]) {
      expect(
        breakers(airOf(WILD, land(0.05, { ...crit, removedIds: [stance] }))),
        stance,
      ).toHaveLength(3);
    }
    // Thrown along the blow, away from the Warrior on the west.
    for (const piece of breakers(airOf(WILD, land(0.05, { ...crit, removedIds: [TIGER] })))) {
      expect(mid(piece).x).toBeGreaterThan(300);
    }
    // Otherwise A's plain blow, nothing more.
    expect(airOf(WILD, land(0.05))).toEqual(airOf(POWER, land(0.05)));
    expect(groundOf(WILD, land(0.05, crit))).toEqual(groundOf(POWER, land(0.05, crit)));
  });

  it("Symbolic Strike: the same shapes as Power Attack, on every frame", () => {
    for (const age of [0.01, 0.05, 0.2, 0.5]) {
      for (const frame of hardFrames(age)) {
        expect(all(SYMBOLIC, frame)).toEqual(all(POWER, frame));
      }
    }
  });
});

describe("the clinch (#5649)", () => {
  it("pushes as Shove pushes, without the hairline, toward the targeted foe only", () => {
    for (const place of PLACES) {
      const frame = clinch(0.05, {}, place);
      const drawn = airOf(CLINCH, frame);
      expect(pushes(drawn), JSON.stringify(place)).toHaveLength(2);
      expect(gold(drawn)).toEqual([]);
      // Shove on the same fallen foe: the same push, and its gold hairline.
      const shove = airOf(SHOVE, land(0.05, { knocked: true }, place));
      expect(gold(shove)).toHaveLength(1);
      expect(drawn).toEqual(shove.filter((mark) => mark.colour !== ELITE_GOLD));
    }
    // A second foe beside it, fallen too, takes no push; nor the Warrior's own hit.
    const crowd = clinch(0.05, {}, WARRIOR, [hit({ at: { x: 380, y: 300 }, knocked: true })]);
    expect(pushes(airOf(CLINCH, crowd))).toHaveLength(2);
    expect(airOf(CLINCH, crowd)).toEqual(airOf(CLINCH, clinch(0.05)));
    const untargeted = { ...crowd, hits: crowd.hits.map((each) => ({ ...each, targeted: false })) };
    expect(airOf(CLINCH, untargeted)).toEqual([]);
    // Neither fell: the push alone.
    expect(pushes(airOf(CLINCH, clinch(0.05, { fell: false, self: false })))).toHaveLength(2);
    expect(groundOf(CLINCH, clinch(0.2, { fell: false, self: false }))).toEqual([]);
  });

  it("drops A's fall under each fallen hit but the Warrior's, clamped, its ticks away from the Warrior", () => {
    const fall = groundOf(CLINCH, clinch(0.2, { self: false }));
    expect(rings(fall)).toHaveLength(1);
    expect(ticks(fall)).toHaveLength(3);
    for (const tick of ticks(fall)) {
      expect(mid(tick).x).toBeGreaterThan(300);
    }
    // A standing foe: no fall under it.
    expect(groundOf(CLINCH, clinch(0.2, { fell: false, self: false }))).toEqual([]);
    // A second fallen body: its own fall, as Shove's would be.
    const two = clinch(0.2, { self: false }, WARRIOR, [
      hit({ at: { x: 380, y: 300 }, knocked: true }),
    ]);
    expect(rings(groundOf(CLINCH, two))).toHaveLength(2);
  });

  it("drops the self-fall only on the hit at casterFeet with knocked, its ticks away from the foe", () => {
    for (const place of PLACES) {
      const frame = clinch(0.2, { fell: false }, place);
      const drawn = groundOf(CLINCH, frame);
      expect(rings(drawn).length, JSON.stringify(place)).toBeGreaterThan(0);
      expect(ticks(drawn)).toHaveLength(3);
      const f = place.casterFeet;
      const away = { x: f.x - 300, y: f.y - 300 };
      for (const tick of ticks(drawn)) {
        const p = mid(tick);
        expect((p.x - f.x) * away.x + (p.y - f.y) * away.y).toBeGreaterThan(0);
      }
      // The Warrior's hit standing: nothing under it.
      const up = { ...frame, hits: frame.hits.map((each) => ({ ...each, knocked: false })) };
      expect(groundOf(CLINCH, up)).toEqual([]);
    }
    // A fallen body a unit off the Warrior's feet is A's fall, thrown from the Warrior, not the self-fall.
    const near = { ...own({ x: 262, y: 301 }), targeted: false };
    const moved = clinch(0.2, { fell: false, self: false }, WARRIOR, [near]);
    const expected = marks((painter) =>
      paintClampedFall(painter, moved, near.at, WARRIOR.casterFeet),
    );
    expect(groundOf(CLINCH, moved)).toEqual(expected);
  });

  it("never keys on casterDown", () => {
    for (const frame of [clinch(0.2), clinch(0.2, { self: false }), clinch(0.2, { fell: false })]) {
      expect(all(CLINCH, { ...frame, casterDown: true })).toEqual(all(CLINCH, frame));
    }
  });

  it("the clamp: each fall K's, flattened 1, 0.75 or 0.55, never less, nothing in a band after", () => {
    for (const frame of hardFrames(0.2).filter((each) => each.hits.some((h) => h.knocked))) {
      const expected = marks((painter) => {
        for (const each of frame.hits) {
          if (each.knocked && !ownHit(frame, each)) {
            paintClampedFall(painter, frame, each.at, swingOf(frame, each).from);
          }
        }
        paintSelfFall(painter, frame);
      });
      expect(groundOf(CLINCH, frame)).toEqual(expected);
      for (const each of frame.hits.filter((h) => h.knocked)) {
        const from = ownHit(frame, each) ? (frame.hits[0] ?? hit()).at : swingOf(frame, each).from;
        const flat = clampOf(each.at, from, bodiesOf(frame)).flat;
        expect(FLATTENS).toContain(flat);
      }
      expect(over(groundOf(CLINCH, frame), bodiesOf(frame))).toEqual([]);
    }
    // In the crowd the rings are cut, and still drawn.
    const crowd = groundOf(CLINCH, clinch(0.2, {}, WARRIOR, CROWD));
    expect(rings(crowd).length).toBeGreaterThan(0);
    expect(rings(crowd).length).toBeLessThan(2 * 18);
  });

  it("one strike: the push, the foe's fall and the self-fall begin together, with A's timing", () => {
    expect(rings(groundOf(CLINCH, clinch(FALL_AT / 2)))).toEqual([]);
    const now = clinch(FALL_AT + 0.02);
    expect(pushes(airOf(CLINCH, now))).toHaveLength(2);
    expect(rings(groundOf(CLINCH, now))).toHaveLength(2);
    expect(all(CLINCH, clinch(FALL_SECONDS))).toEqual([]);
    expect(impactOf(CLINCH).life(clinch(0.05))).toBe(FALL_SECONDS);
    // No bite, no edge, no stamp, no breaker: nothing struck.
    const drawn = all(CLINCH, clinch(0.05, {}, WARRIOR));
    expect(bites(drawn)).toEqual([]);
    const stanced = clinch(0.1);
    const lost = {
      ...stanced,
      hits: stanced.hits.map((each) => ({ ...each, removedIds: [TIGER] })),
    };
    expect(all(CLINCH, lost)).toEqual(all(CLINCH, stanced));
  });
});

describe("the six and the boards before them (#5649)", () => {
  it.each(SIX)("%s: nothing changes with any amount", (id) => {
    for (const frame of hardFrames(0.05, { applied: ["dazed"] })) {
      const more = {
        ...frame,
        casterPaid: 9,
        hits: frame.hits.map((each) => ({
          ...each,
          damage: each.damage > 0 ? 63 : each.damage,
          healthLost: 63,
          energyLost: 4,
          healed: 0,
        })),
      };
      expect(all(id, more)).toEqual(all(id, frame));
    }
    // The feint, struck under Signet of Strength, is the feint.
    if ((FEINTS as readonly string[]).includes(id)) {
      expect(all(id, land(0.05, { ...CUT, damage: 12 }))).toEqual(all(id, land(0.05, CUT)));
    }
  });

  it("boards A and E and Shove paint as they did before this card", () => {
    let seed = 10_000;
    const frames = (at: Partial<ImpactHit>): ImpactFrame[] =>
      [0.01, 0.05, 0.2, 0.5].flatMap((age) =>
        [
          ...PLACES.map((place) => land(age, at, place)),
          land(age, { ...at, facing: { x: 0, y: -1 } }, GONE),
          land(age, at, WARRIOR, CROWD),
        ].map((frame) => ({ ...frame, seed: (seed += 1) })),
      );
    const cut = { interrupted: true };
    const fallen = { knocked: true, removedIds: [TIGER], critical: true };
    // Fingerprints taken on bot/developer/issue-5630, before the parry was split and the push's hairline flagged.
    expect({
      disarm: fingerprint(BEFORE[0], frames(cut)),
      rider: fingerprint(BEFORE[1], frames({ ...cut, damage: 0 })),
      headbutt: fingerprint(BEFORE[2], frames({})),
      whirling: fingerprint(BEFORE[3], frames(fallen)),
      shove: fingerprint(BEFORE[4], frames(fallen)),
    }).toEqual(FINGERPRINTS);
  });

  it.each(SIX)("%s: every painted point lies inside bounds, casterBounds or hitBounds", (id) => {
    const art = impactOf(id);
    for (const frame of [0.01, 0.05, 0.2, 0.5].flatMap((age) => hardFrames(age))) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...frame.hits.flatMap((each) =>
          art.hitBounds === undefined ? [] : [art.hitBounds(each.at)],
        ),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ].filter((box): box is Box => box !== undefined);
      for (const point of all(id, frame).flatMap((mark) => mark.points)) {
        expect(
          boxes.some((box) => inside(box, point)),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(true);
      }
    }
  });

  it.each(SIX)(
    "%s: nothing it adds reaches r+8 over the Warrior, the foe or any hit, on any frame",
    (id) => {
      for (const frame of [0.01, 0.05, 0.1, 0.2, 0.3, 0.5].flatMap((age) => hardFrames(age))) {
        const bodies = bodiesOf(frame);
        const where = `${id} at ${String(frame.age)}`;
        const foe = frame.hits[0] ?? hit();
        const chest = chestAt(foe.at, foe.tall);
        // Where the foe's chest stands in a body's band, a mark on the foe lands over that line, as
        // 1K2 holds its push and flash and E its breaker; the falls and the feint are held to every line.
        const held = bodies.filter((body) => body.at === foe.at || !overBand(chest, body));
        const floor = (BLOWS as readonly string[]).includes(id) ? [] : groundOf(id, frame);
        expect(over(floor, bodies), where).toEqual([]);
        if ((FEINTS as readonly string[]).includes(id)) {
          expect(over(airOf(id, frame), bodies), where).toEqual([]);
        } else if (id === SKULL) {
          // The parry by the clamp; the head bite under the foe's own line.
          expect(
            over(added(airOf(SKULL, frame), airOf(SKULL, uncut(frame))), bodies),
            where,
          ).toEqual([]);
          // (A Skull Crack never fells the Warrior: the clinch's frames are no frames of its.)
          if (!frame.hits.some((each) => ownHit(frame, each))) {
            expect(over(bites(airOf(SKULL, frame)), [foe]), where).toEqual([]);
          }
        } else {
          // A's blow is A's, held as on board A; what this card adds over it is held here.
          const ours =
            id === CLINCH ? airOf(id, frame) : added(airOf(id, frame), airOf(POWER, frame));
          expect(over(ours, held), where).toEqual([]);
        }
      }
    },
  );

  it.each(SIX)("%s: stills under reduced motion", (id) => {
    const still = (age: number): ImpactFrame =>
      id === CLINCH
        ? { ...clinch(age), reducedMotion: true }
        : {
            ...land(age, {
              ...CUT,
              damage: id === BLOW || id === STRIKE ? 0 : 5,
              critical: true,
              removedIds: [TIGER],
            }),
            reducedMotion: true,
          };
    const early = all(id, still(0.01));
    expect(early.length).toBeGreaterThan(0);
    expect(all(id, still(0.1))).toEqual(early);
    expect(airOf(id, still(0.3))).toEqual([]);
    // The clinch's push and both falls at once: no frame up first.
    if (id === CLINCH) {
      expect(rings(groundOf(id, still(0.01)))).toHaveLength(2);
      expect(pushes(airOf(id, still(0.01)))).toHaveLength(2);
    }
  });
});

const FRENZIED = "warrior.frenzied-defense";
const FLURRY_ID = "warrior.flurry";
const JUSTICE = "warrior.for-great-justice";
const COWARD_ID = "warrior.coward";
const ALONE = "warrior.youre-all-alone";
const KNEES = "warrior.on-your-knees";
const STANCES = [FRENZIED, FLURRY_ID] as const;
const BARKS = [JUSTICE, COWARD_ID, ALONE, KNEES] as const;
const EIGHT: readonly Point[] = Array.from({ length: 8 }, (_, index) => ({
  x: Math.cos((index * Math.PI) / 4),
  y: Math.sin((index * Math.PI) / 4),
}));

function wornOf(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function endOf(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => art.end?.paint(painter, frame, t));
}

function drawnBy(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The shout on the foe at 300, 300 from `place`, the Warrior facing it, with `others` standing by. */
function shout(
  age: number,
  at: Partial<ImpactHit> = {},
  place: { caster: Point; casterFeet: Point } = WARRIOR,
  others: readonly ImpactHit[] = [],
): ImpactFrame {
  const way = { x: 300 - place.casterFeet.x, y: 300 - place.casterFeet.y };
  const length = Math.hypot(way.x, way.y);
  const facing = { x: way.x / length, y: way.y / length };
  return strike(age, {
    radius: 14,
    ...place,
    hits: [hit({ ...FOE, ...at }), ...others],
    shoutedFrom: { at: place.casterFeet, facing, radius: 14 },
  });
}

const AIMED = bark("take", true);
const ORDER = bark("order");

describe("the stance and the voice (#5650)", () => {
  it("maps Frenzied Defense and Flurry to an onBody alone off their statuses; the shouts' impacts as the card says", () => {
    for (const id of STANCES) {
      const signature = signatureOf(id);
      expect(signature?.onBody?.end, id).toBeDefined();
      expect(signature?.impact, id).toBeUndefined();
      expect(statusOf(id), id).toBe(id.slice("warrior.".length));
      expect(findStatusDefinition(statusOf(id))?.category, id).toBe("stance");
    }
    for (const id of BARKS) {
      const signature = signatureOf(id);
      expect(signature?.impact?.casterBounds !== undefined, id).toBe(true);
      expect(signature?.onBody !== undefined, id).toBe(id === JUSTICE);
      expect(signature?.impact?.emptyTarget !== undefined, id).toBe(
        id === COWARD_ID || id === ALONE,
      );
      expect(signature?.impact?.hitBounds !== undefined, id).toBe(id === COWARD_ID);
      expect(signature?.impact?.energyOnly, id).toBeUndefined();
      expect(signature?.impact?.removalHits, id).toBeUndefined();
    }
    for (const id of [...STANCES, ...BARKS]) {
      expect(signatureOf(id)?.cast, id).toBeUndefined();
      expect(signatureOf(id)?.groundPulse, id).toBeUndefined();
    }
    expect(statusOf(JUSTICE)).toBe("for-great-justice");
    expect(findStatusDefinition("for-great-justice")?.category).toBe("shout");
    expect(signatureOf(FRENZIED)).toBe(FRENZIED_DEFENSE);
    expect(signatureOf(FLURRY_ID)).toBe(FLURRY);
    expect(signatureOf(JUSTICE)).toBe(FOR_GREAT_JUSTICE);
    expect(signatureOf(COWARD_ID)).toBe(COWARD);
    expect(signatureOf(ALONE)).toBe(YOURE_ALL_ALONE);
    expect(signatureOf(KNEES)).toBe(ON_YOUR_KNEES);
  });

  it("Frenzied Defense: J's guard with the swallowtail, a tenth outline, fixed at J's places whatever the facing, no nick", () => {
    const art = bodyArt(FRENZIED);
    const guard = wornGuard("swallowtail");
    const north = wornOf(art, onBody(12, { facing: { x: 0, y: -1 } }));
    for (const facing of EIGHT) {
      for (const guardBeat of [undefined, { kind: "blocked" as const, at: 12 }]) {
        const frame = onBody(12.1, { facing, guardBeat });
        expect(wornOf(art, frame)).toEqual(wornOf(guard, frame));
        expect(endOf(art, frame, 0.5)).toEqual(endOf(guard, frame, 0.5));
      }
      // The swallowtails never turn with the facing: B's nicks would.
      expect(wornOf(art, onBody(12, { facing }))).toEqual(north);
    }
    // Not an elite: no hairline.
    expect(north.filter((mark) => mark.colour === ELITE_GOLD)).toEqual([]);
    const outline = (kind: GuardKind) =>
      JSON.stringify(
        wornOf(wornGuard(kind), onBody(12, { worn: ["call-of-haste"] }))
          .filter((mark) => mark.colour === STEEL)
          .map((mark) => mark.points),
      );
    const kinds: GuardKind[] = [
      "stud",
      "wedge",
      "buckler",
      "bars",
      "bell",
      "lens",
      "lozenge",
      "slant",
      "hook",
      "swallowtail",
    ];
    expect(new Set(kinds.map(outline)).size).toBe(kinds.length);
  });

  it("Flurry: B's plain tooth, frame for frame", () => {
    const art = bodyArt(FLURRY_ID);
    const tooth = steelStance({ teeth: "tooth", elite: false });
    for (const facing of EIGHT) {
      for (const clock of [10.05, 12]) {
        const frame = onBody(clock, { facing });
        expect(wornOf(art, frame)).toEqual(wornOf(tooth, frame));
        expect(endOf(art, frame, 0.5)).toEqual(endOf(tooth, frame, 0.5));
        const spent = { ...frame, spentBy: "warrior.frenzy" };
        expect(endOf(art, spent, 0.2)).toEqual(endOf(tooth, spent, 0.2));
      }
    }
  });

  it('"For Great Justice!": the order bark and the crossed-blades plate under L\'s owner rule', () => {
    const art = bodyArt(JUSTICE);
    const plate = rally("justice");
    for (const facing of EIGHT) {
      const frame = onBody(12, {
        facing,
        statusId: "for-great-justice",
        worn: ["for-great-justice"],
      });
      expect(wornOf(art, frame).length).toBeGreaterThan(0);
      expect(wornOf(art, frame)).toEqual(wornOf(plate, frame));
      expect(endOf(art, frame, 0.5)).toEqual(endOf(plate, frame, 0.5));
    }
    // "Charge!" or "Fear Me!" worn own the plate; behind the rest it is the crossed blades'.
    for (const other of ["charge", "fear-me"]) {
      const worn = [other, "for-great-justice"].sort();
      expect(wornOf(art, onBody(12, { statusId: "for-great-justice", worn }))).toEqual([]);
    }
    for (const other of ["retreat", "shields-up", "to-the-limit", "watch-yourself"]) {
      const worn = ["for-great-justice", other];
      expect(
        wornOf(art, onBody(12, { statusId: "for-great-justice", worn })).length,
      ).toBeGreaterThan(0);
    }
    // The crossed blades: two iron strokes through the plate's middle, the only shape that crosses itself.
    const blades = glyphOf("justice", onBody(12), 0);
    expect(blades).toHaveLength(2);
    for (const frame of [shout(0.05), shout(0.2, {}, EAST), shout(0.1, {}, FOE_NORTH)]) {
      expect(drawnBy(impactOf(JUSTICE), frame)).toEqual(drawnBy(ORDER, frame));
    }
  });

  it('"On Your Knees!": the order bark along the facing, every time, nothing more', () => {
    for (const place of PLACES) {
      for (const age of [0.02, 0.1, 0.3]) {
        const frame = shout(age, {}, place);
        expect(drawnBy(impactOf(KNEES), frame)).toEqual(drawnBy(ORDER, frame));
        expect(gold(drawnBy(impactOf(KNEES), frame))).toEqual([]);
      }
    }
  });

  it('"You\'re All Alone!": the aimed bark with the hairline, the same with or without its conditions', () => {
    for (const place of PLACES) {
      for (const age of [0.02, 0.1, 0.3]) {
        const lone = shout(age, { applied: ["crippled", "weakness"] }, place);
        const company = shout(age, {}, place);
        expect(drawnBy(impactOf(ALONE), lone)).toEqual(drawnBy(AIMED, lone));
        expect(drawnBy(impactOf(ALONE), lone)).toEqual(drawnBy(impactOf(ALONE), company));
      }
    }
    expect(gold(drawnBy(impactOf(ALONE), shout(0.05))).length).toBeGreaterThan(0);
  });

  it('"Coward!": the aimed bark with the hairline; the sweep only under a knocked foe', () => {
    for (const place of PLACES) {
      for (const age of [0.02, 0.1, 0.3]) {
        const standing = shout(age, {}, place);
        expect(drawnBy(impactOf(COWARD_ID), standing)).toEqual(drawnBy(AIMED, standing));
        const fell = shout(age, { knocked: true }, place);
        expect(drawnBy(impactOf(COWARD_ID), fell)).toEqual(drawnBy(sweep(AIMED), fell));
      }
    }
    const fell = shout(FALL_AT + 0.05, { knocked: true });
    expect(added(drawnBy(impactOf(COWARD_ID), fell), drawnBy(AIMED, fell)).length).toBeGreaterThan(
      0,
    );
    expect(gold(drawnBy(impactOf(COWARD_ID), shout(0.05))).length).toBeGreaterThan(0);
    expect(impactOf(COWARD_ID).life(fell)).toBeGreaterThanOrEqual(FALL_SECONDS);
  });

  it('"Coward!": inside its bounds and over no body\'s r+8 line, alone and in the crowd, on any frame', () => {
    const art = impactOf(COWARD_ID);
    for (const place of PLACES) {
      for (const others of [[], CROWD]) {
        for (const age of [0.02, FALL_AT, FALL_AT + 0.1, FALL_SECONDS - 0.02]) {
          const frame = shout(age, { knocked: true }, place, others);
          const drawn = drawnBy(art, frame);
          // The fall, clamped as L's sweep, against every body; the bark lies on the
          // renderer's ground ring, as C2 holds it.
          expect(over(added(drawn, drawnBy(AIMED, frame)), bodiesOf(frame))).toEqual([]);
          const boxes: Box[] = [
            art.bounds(frame.at.x, frame.at.y, frame.radius),
            ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
            ...frame.hits.map((each) => art.hitBounds?.(each.at)),
          ].filter((box): box is Box => box !== undefined);
          for (const p of points(drawn)) {
            expect(
              boxes.some((box) => inside(box, p)),
              JSON.stringify(p),
            ).toBe(true);
          }
        }
      }
    }
  });

  it("change with no amount, and hold a still under reduced motion", () => {
    for (const id of STANCES) {
      expect(wornOf(bodyArt(id), onBody(12, { endsAt: 30 }))).toEqual(
        wornOf(bodyArt(id), onBody(12)),
      );
    }
    for (const id of BARKS) {
      const still = (age: number) => drawnBy(impactOf(id), { ...shout(age), reducedMotion: true });
      expect(still(0.3)).toEqual(still(0.05));
    }
  });
});
