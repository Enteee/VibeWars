import { AREA_ADJACENT } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";

import { ACTOR_RADIUS, TARGET_RING_OFFSET, TARGET_RING_WIDTH } from "./arena-snapshot.js";
import { BUBBLE_COLOUR } from "./body-conditions.js";
import { ENCHANTMENT_COLOUR } from "./body-rings.js";
import { playsAtCaster } from "./combat-feedback.js";
import {
  BURST_SECONDS,
  CALTROPS_SECONDS,
  HAZE_SECONDS,
  mirrorCut,
  PARTING_SECONDS,
  SMEAR_SECONDS,
  STITCH_SECONDS,
} from "./shadow-arts.js";
import { AIR_CAP, CASTER_HAND, STILL_FLASH } from "./signature-kit.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  hit,
  inkOf,
  marks,
  onBody,
  statusOf,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { SHADOW } from "./steel-daggers.js";
import { SCAR, SCAR_RIM, scarPlace, SHADOW_HEXES } from "./steel-hexes.js";
import { FADE_SECONDS } from "./steel-stances.js";
import { paintStepLanded, paintStepLeft, STEP_STILL } from "./steel-steps.js";
import { MOTION } from "./steel-swords.js";
import { CASTER_TALL, ELITE_GOLD, headAt, STEEL_EDGE } from "./steel-vocab.js";

const CHARGE = "assassin.deaths-charge";
const HEART = "assassin.heart-of-shadow";
const VIPERS = "assassin.vipers-defense";
const RETREAT = "assassin.deaths-retreat";
const HAZE = "assassin.beguiling-haze";
const RETURN = "assassin.return";
const HEALING = [CHARGE, HEART, RETREAT] as const;
const PARTING = [VIPERS, RETURN] as const;
const AIMED = [CHARGE, RETREAT, HAZE, RETURN] as const;
const SELF = [HEART, VIPERS] as const;
const SIX = [...AIMED, ...SELF] as const;

/** Where she leaves and lands, level, and the body she steps to. */
const FROM = { x: 80, y: 281 };
const TO = { x: 200, y: 281 };
const THEM = { x: 228, y: 281 };
const HAND = { x: TO.x, y: TO.y - CASTER_HAND * CASTER_TALL };
const STILL = { reducedMotion: true };

const her = hit({ at: TO, damage: 0, healed: 1, healedFor: 173 });
const them = hit({ at: THEM, damage: 0, targeted: true });
const LEVEL = { from: FROM, to: TO };

const artOf = (id: string): ImpactArt => {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
};
/** A step from the left, her healed beside the body she stepped to. */
const frame = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, { at: TO, caster: HAND, casterFeet: TO, step: LEVEL, hits: [her, them], ...at });
const ground = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    artOf(id).paintGround(painter, frame(age, at));
  });
const air = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    artOf(id).paintAir(painter, frame(age, at));
  });
const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
/** The stitches' steel: the straight steel lines, the shells' being curves. */
const stitches = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ colour, points }) => colour === STEEL_EDGE && points.length === 2);
const coloured = (painted: readonly Mark[], colour: number): Mark[] =>
  painted.filter((mark) => mark.colour === colour);
/** The parting's ring pieces, charcoal and drawn through seven points, and how far off `centre` they run. */
const pieces = (painted: readonly Mark[]): Mark[] =>
  painted.filter(
    ({ name, colour, points }) =>
      name === "strokePoints" && colour === SHADOW && points.length === 7,
  );
const ringAt = (painted: readonly Mark[], centre: Point): number[] =>
  pieces(painted).flatMap(({ points }) =>
    points.map((p) => Math.hypot(p.x - centre.x, p.y - centre.y)),
  );
/** The steel of the caltrops' spikes, four each. */
const spikes = (painted: readonly Mark[]): number =>
  painted.filter(({ colour, width }) => colour === STEEL_EDGE && width < 0.9).length;

describe("Shadow Arts' six steps (I1)", () => {
  it.each(SIX)("%s: takes every message under its id, and steps as board H does", (id) => {
    expect("takes" in artOf(id)).toBe(false);
    const plain = { hits: [them] };
    const left = marks((painter) => {
      paintStepLeft(painter, frame(0.05));
    });
    const landed = marks((painter) => {
      paintStepLanded(painter, frame(0.05));
    });
    expect(ground(id, 0.05, plain).slice(-left.length)).toEqual(left);
    expect(air(id, 0.05, plain).slice(0, landed.length)).toEqual(landed);
  });

  it("plays the four that aim though nothing happened, and the two on herself where she is", () => {
    for (const id of AIMED) {
      expect(artOf(id).emptyTarget, id).toBe(true);
      const sent = strikeSent(id, [
        { kind: "skill-used", casterId: "me", skillId: id, targetId: "them" },
        { kind: "shadow-stepped", targetId: "me", toId: "them" },
      ]);
      expect(sent?.hits, id).toMatchObject([{ id: "them", targeted: true, healedFor: 0 }]);
    }
    for (const id of SELF) {
      expect(artOf(id).emptyTarget, id).toBeUndefined();
      const sent = strikeSent(id, [
        { kind: "skill-used", casterId: "me", skillId: id, targetId: "me" },
        { kind: "shadow-stepped-away", targetId: "me" },
      ]);
      expect(sent !== undefined && playsAtCaster(sent, artOf(id)), id).toBe(true);
    }
  });

  it.each(SIX)("%s: is gone by its life and the cap, in motion and still", (id) => {
    for (const at of [{}, STILL]) {
      const life = artOf(id).life(frame(0, at));
      expect(life).toBeLessThan(AIR_CAP);
      expect([...ground(id, life, at), ...air(id, life, at)]).toEqual([]);
    }
  });

  it.each(SIX)("%s: under reduced motion, a shell's still and a cut held whole", (id) => {
    const alone = { ...STILL, hits: [them] };
    expect(air(id, 0.1, alone).length).toBeGreaterThan(0);
    expect(air(id, STILL_FLASH + 0.01, alone)).toEqual([]);
    expect(ground(id, 0.2, STILL).length).toBeGreaterThan(0);
    expect(ground(id, 0.41, STILL)).toEqual(ground(id, 0.2, STILL));
    expect(ground(id, STEP_STILL + 0.01, STILL)).toEqual([]);
  });

  it.each(SIX)("%s: stays inside the boxes it is culled by, at both ends", (id) => {
    const art = artOf(id);
    const here = { step: undefined };
    for (const age of [0, 0.05, 0.12, 0.18, 0.29]) {
      for (const [painted, box] of [
        [ground(id, age), art.stepBounds?.(FROM)],
        [ground(id, age, here), art.casterBounds?.(HAND)],
        [air(id, age, { hits: [her] }), art.casterBounds?.(HAND)],
        [air(id, age, { at: THEM, hits: [them], step: undefined }), art.bounds(THEM.x, THEM.y, 14)],
      ] as const) {
        const out = painted
          .flatMap(inkOf)
          .filter(
            (p) =>
              box === undefined ||
              p.x < box.left ||
              p.x > box.right ||
              p.y < box.top ||
              p.y > box.bottom,
          );
        expect(out, `${id} at ${String(age)}`).toEqual([]);
      }
    }
  });
});

describe("the stitches (I1)", () => {
  it.each(HEALING)("%s: sews her only where it healed her", (id) => {
    expect(stitches(air(id, 0.12))).toHaveLength(6);
    expect(stitches(air(id, 0.12, { hits: [them] }))).toEqual([]);
    expect(stitches(air(id, 0.12, { hits: [hit({ at: TO }), them] }))).toEqual([]);
    const theirs = hit({ at: THEM, healedFor: 50, targeted: true });
    expect(stitches(air(id, 0.12, { hits: [theirs] }))).toEqual([]);
  });

  it("sews none on the other three", () => {
    for (const id of [VIPERS, HAZE, RETURN]) {
      expect(stitches(air(id, 0.12)), id).toEqual([]);
    }
  });

  it("goes in one by one, whole by 100 ms, held, gone by 400", () => {
    expect(stitches(air(CHARGE, 0))).toHaveLength(2);
    expect(stitches(air(CHARGE, 0.05))).toHaveLength(4);
    expect(stitches(air(CHARGE, 0.1))).toHaveLength(6);
    expect(stitches(air(CHARGE, 0.23))[0]?.alpha).toBe(1);
    expect(stitches(air(CHARGE, 0.39))[0]?.alpha).toBeLessThan(0.1);
    expect(air(CHARGE, STITCH_SECONDS)).toEqual([]);
  });

  it("lies three before her and three behind, along the way she came; upright with no step", () => {
    const offs = (at: Partial<ImpactFrame>): Point[] =>
      stitches(air(HEART, 0.12, at)).map(({ points }) => {
        const { x, y } = middleOf(points);
        return { x: x - TO.x, y: y - TO.y };
      });
    const level = offs({});
    expect(level.every(({ y }) => Math.abs(y) < 0.001)).toBe(true);
    expect(level.filter(({ x }) => x > 0)).toHaveLength(3);
    expect(level.filter(({ x }) => x < 0)).toHaveLength(3);
    const upright = offs({ step: undefined });
    expect(upright.every(({ x }) => Math.abs(x) < 0.001)).toBe(true);
    expect(upright.filter(({ y }) => y < 0)).toHaveLength(3);
  });

  it("draws no cut and no shells when she did not move", () => {
    expect(ground(HEART, 0.05, { step: undefined })).toEqual([]);
    expect(air(HEART, 0.05, { step: undefined, hits: [them] })).toEqual([]);
  });

  it("is whole at once under reduced motion, held for 400 ms and cut", () => {
    const held = air(CHARGE, 0.39, STILL);
    expect(stitches(air(CHARGE, 0, STILL))).toHaveLength(6);
    expect(stitches(held)).toEqual(stitches(air(CHARGE, 0, STILL)));
    expect(held.every(({ alpha }) => alpha > 0.85)).toBe(true);
    expect(air(CHARGE, 0.41, STILL)).toEqual([]);
  });
});

describe("the parting (I1)", () => {
  it.each(PARTING)(
    "%s: opens to the adjacent radius round where she stood, whoever is there",
    (id) => {
      const lone = { hits: [them], radius: 14 };
      for (const at of [{}, lone, { radius: 200 }]) {
        const ring = ringAt(ground(id, 0.18, at), FROM);
        expect(ring).toHaveLength(56);
        for (const out of ring) {
          expect(out).toBeCloseTo(AREA_ADJACENT);
        }
      }
      expect(ringAt(ground(id, 0), FROM)[0]).toBeCloseTo(ACTOR_RADIUS);
      expect(pieces(ground(id, 0.29))[0]?.alpha).toBeLessThan(0.1);
      expect(pieces(ground(id, PARTING_SECONDS))).toEqual([]);
    },
  );

  it.each(PARTING)("%s: opens round her feet when she did not move", (id) => {
    for (const out of ringAt(ground(id, 0.18, { step: undefined, hits: [] }), TO)) {
      expect(out).toBeCloseTo(AREA_ADJACENT);
    }
    expect(ground(id, 0.18, { step: undefined, casterFeet: undefined })).toEqual([]);
  });

  it("carries eight beads for Viper's Defense, eight caltrops for Return", () => {
    const vipers = ground(VIPERS, 0.18, { hits: [them] });
    const back = ground(RETURN, 0.18, { hits: [them] });
    expect(coloured(vipers, BUBBLE_COLOUR)).toHaveLength(8);
    expect(spikes(vipers)).toBe(0);
    expect(coloured(back, BUBBLE_COLOUR)).toEqual([]);
    expect(spikes(back)).toBe(32);
  });

  it("is not drawn by the other four", () => {
    for (const id of [...HEALING, HAZE]) {
      expect(pieces(ground(id, 0.18)), id).toEqual([]);
    }
  });

  it("stands at its full radius under reduced motion", () => {
    expect(ringAt(ground(VIPERS, 0, STILL), FROM)[0]).toBeCloseTo(AREA_ADJACENT);
  });
});

describe("the haze (I1)", () => {
  const golds = (at: Partial<ImpactFrame> = {}, age = 0.15): Mark[] =>
    coloured(air(HAZE, age, at), ELITE_GOLD);

  it("doubles the outline of the foe it was used on, an arc off each side, and of no other", () => {
    const [right, left] = golds().map(({ points }) => middleOf(points));
    expect(right?.x).toBeGreaterThan(THEM.x + ACTOR_RADIUS);
    expect(left?.x).toBeLessThan(THEM.x - ACTOR_RADIUS);
    expect(golds({ hits: [her, hit({ at: THEM })] })).toEqual([]);
    for (const id of [...HEALING, ...PARTING]) {
      expect(coloured(air(id, 0.15), ELITE_GOLD), id).toEqual([]);
    }
  });

  it("is gone by 300 ms, and is one still of 150 under reduced motion", () => {
    expect(golds({}, 0.29)).toHaveLength(2);
    expect(golds({}, HAZE_SECONDS)).toEqual([]);
    expect(golds(STILL, 0.1)).toEqual(golds(STILL, 0));
    expect(golds(STILL, 0.1)).toHaveLength(2);
    expect(golds(STILL, 0.16)).toEqual([]);
  });

  it("stays on the foe though she did not move", () => {
    expect(golds({ step: undefined })).toEqual(golds());
  });
});

const MIRROR = "mirrored-stance";
const CALTROPS = "hidden-caltrops";
const SHROUD = "shadow-shroud";
const BURDEN = "shadowy-burden";
/** A stance, an enchantment and a hex of others'. */
const SPRINT = "sprint";
const MENDING = "mending";
const PARASITE = "parasitic-bond";

/** The hex `id` on test-support's body, whole, worn alone unless `at` says what else is. */
const wearing = (id: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame =>
  onBody(12, { statusId: id, worn: [id], hexed: true, ...at });
const worn = (id: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => {
    SCAR.paintOver(painter, wearing(id, at));
  });
const ended = (id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
  marks((painter) => SCAR.end?.paint(painter, wearing(id, at), t));
const steelOf = (painted: readonly Mark[]): Mark[] => coloured(painted, STEEL_EDGE);

describe("Shadow Arts' four hexes (I2)", () => {
  it.each(SHADOW_HEXES)("%s: wears the scar and has no impact", (id) => {
    expect(signatureOf(`assassin.${id}`)).toEqual({ onBody: SCAR });
    expect(statusOf(`assassin.${id}`)).toBe(id);
    expect(onBodyOf(id)?.art).toBe(SCAR);
  });

  it("lights Mirrored Stance's second cut while the foe holds a stance, and for nothing else", () => {
    expect(steelOf(worn(MIRROR))).toEqual([]);
    expect(steelOf(worn(MIRROR, { worn: [MIRROR, MENDING, PARASITE, BURDEN] }))).toEqual([]);
    const lit = steelOf(worn(MIRROR, { worn: [MIRROR, SPRINT] }));
    expect(lit).toHaveLength(1);
  });

  it("lays Mirrored Stance's second cut wholly past the target ring, dark and lit, in every slot", () => {
    const ringEdge = ACTOR_RADIUS + TARGET_RING_OFFSET + TARGET_RING_WIDTH / 2;
    const feet = { x: 200, y: 300 };
    for (const slot of [1, 2, 3, 4]) {
      const { middle, way, out } = scarPlace(feet, ACTOR_RADIUS, slot);
      const scar = { middle, way, out, lead: middle, tail: middle, half: 3, moving: false };
      const { charcoal, lit } = mirrorCut({ ...scar, worn: [MIRROR, SPRINT] });
      expect([charcoal.length, lit.length]).toEqual([1, 1]);
      for (const piece of [...charcoal, ...lit]) {
        const { from, to, wide } = piece as { from: Point; to: Point; wide: number };
        // The chord is nearest the body at its middle.
        const nearest = Math.hypot((from.x + to.x) / 2 - feet.x, (from.y + to.y) / 2 - feet.y);
        expect(nearest - wide / 2 - SCAR_RIM, String(slot)).toBeGreaterThan(ringEdge);
      }
    }
  });

  it("lights Shadowy Burden's foot while it is the only hex, drawn or not", () => {
    expect(steelOf(worn(BURDEN))).toHaveLength(1);
    expect(steelOf(worn(BURDEN, { worn: [BURDEN, SPRINT, MENDING] }))).toHaveLength(1);
    for (const other of [MIRROR, PARASITE]) {
      expect(steelOf(worn(BURDEN, { worn: [BURDEN, other] })), other).toEqual([]);
    }
  });

  it("hangs Hidden Caltrops' caltrop dark, whatever else is worn", () => {
    for (const others of [[], [SPRINT], [PARASITE]]) {
      const painted = worn(CALTROPS, { worn: [CALTROPS, ...others] });
      expect(steelOf(painted)).toEqual([]);
      expect(coloured(painted, SHADOW).length).toBeGreaterThan(1);
    }
  });

  it("bars Shadow Shroud's ring in the enchantment brass, which never flares", () => {
    const painted = worn(SHROUD);
    expect(coloured(painted, ENCHANTMENT_COLOUR)).toHaveLength(1);
    const colours = painted.map(({ colour }) => colour);
    // The bar crosses over the brass, and the hairline is drawn last.
    expect(colours.lastIndexOf(SHADOW)).toBeGreaterThan(colours.indexOf(ENCHANTMENT_COLOUR));
    expect(colours.at(-1)).toBe(ELITE_GOLD);
    for (const others of [[SPRINT], [MENDING], [PARASITE]]) {
      expect(worn(SHROUD, { worn: [SHROUD, ...others] })).toEqual(painted);
    }
    for (const id of [MIRROR, CALTROPS, BURDEN]) {
      expect(coloured(worn(id), ENCHANTMENT_COLOUR), id).toEqual([]);
    }
  });

  it("is whole at once under reduced motion, its states changing at once too", () => {
    const still = { ...STILL, clock: 10 };
    for (const id of SHADOW_HEXES) {
      expect(worn(id, still), id).toEqual(worn(id));
    }
    expect(steelOf(worn(MIRROR, { ...still, worn: [MIRROR, SPRINT] }))).toHaveLength(1);
    expect(steelOf(worn(BURDEN, { ...still, worn: [BURDEN, MIRROR] }))).toEqual([]);
  });
});

describe("Hidden Caltrops' drop (I2)", () => {
  /** How far each steel spike's middle lies below the foe's rim, u. */
  const below = (painted: readonly Mark[]): number[] =>
    steelOf(painted).map(({ points }) => middleOf(points).y - 300 - ACTOR_RADIUS);

  it("drops three with steel spikes at any end, over 300 ms", () => {
    expect(FADE_SECONDS).toBe(0.3);
    const drop = ended(CALTROPS, 0.5);
    expect(steelOf(drop)).toHaveLength(3 * 4);
    for (const spentBy of ["assassin.hidden-caltrops", "monk.smite-hex"]) {
      expect(ended(CALTROPS, 0.5, { spentBy })).toEqual(drop);
    }
    expect(ended(CALTROPS, 1).every(({ alpha }) => alpha === 0)).toBe(true);
  });

  it("lands them in a row at the foe's feet, wide apart, and holds them there", () => {
    const xs = steelOf(ended(CALTROPS, 0.4)).map(({ points }) => middleOf(points).x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(18);
    for (const y of below(ended(CALTROPS, 0.4))) {
      expect(y).toBeGreaterThan(-5);
      expect(y).toBeLessThan(7);
    }
    expect(below(ended(CALTROPS, 0.6))).toEqual(below(ended(CALTROPS, 0.4)));
  });

  it("drops none for the other three: they fade in their place", () => {
    for (const id of [MIRROR, SHROUD, BURDEN]) {
      const shapes = (painted: readonly Mark[]): unknown => painted.map(({ points }) => points);
      expect(shapes(ended(id, 0.5)), id).toEqual(shapes(worn(id)));
    }
  });

  it("has the three on the ground from the first frame under reduced motion, unfaded", () => {
    const still = ended(CALTROPS, 0, STILL);
    expect(below(still)).toEqual(below(ended(CALTROPS, 0.4)));
    expect(ended(CALTROPS, 0.9, STILL)).toEqual(still);
  });

  it("stays inside the scar's bounds, but for a fall", () => {
    const box = SCAR.bounds(200, 300, 40, ACTOR_RADIUS);
    for (const t of [0, 0.2, 0.4]) {
      for (const p of ended(CALTROPS, t).flatMap(inkOf)) {
        expect(p.x).toBeGreaterThan(box.left);
        expect(p.x).toBeLessThan(box.right);
        expect(p.y).toBeLessThan(box.bottom);
      }
    }
  });
});

/** The foe a powder is used on, and one beside it. */
const FOE = hit({ at: THEM, damage: 0, targeted: true });
const BESIDE = hit({ at: { x: THEM.x + 30, y: THEM.y }, damage: 0 });
const POWDERED = { at: THEM, step: undefined, hits: [FOE, BESIDE] };

describe("Caltrops (I3)", () => {
  const CALTROPS = "assassin.caltrops";
  const AREA = { ...POWDERED, radius: AREA_ADJACENT };
  const lying = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    ground(CALTROPS, age, { ...AREA, ...at });
  /** Each caltrop's middle: the bend of its two charcoal lines. */
  const middles = (painted: readonly Mark[]): Point[] =>
    coloured(painted, SHADOW)
      .filter(({ points }) => points.length === 3)
      .flatMap(({ points }, index) => (index % 2 === 0 ? points.slice(1, 2) : []));

  it.each([0.1, 0.7])("lays nine inside the area and one at each struck heel, at %s s", (age) => {
    const all = middles(lying(age));
    expect(all).toHaveLength(11);
    for (const { x, y } of all.slice(0, 9)) {
      expect(Math.hypot(x - THEM.x, y - THEM.y)).toBeLessThan(AREA_ADJACENT);
    }
    for (const [index, { at }] of [FOE, BESIDE].entries()) {
      expect(all[9 + index]?.y).toBe(at.y + ACTOR_RADIUS + 3);
      expect(Math.abs((all[9 + index]?.x ?? 0) - at.x)).toBeLessThan(ACTOR_RADIUS);
    }
    expect(middles(lying(age, { hits: [FOE] }))).toHaveLength(10);
  });

  it("holds them without a pulse, fades them last, gone by 900 ms", () => {
    expect(lying(0.7)).toEqual(lying(0.2));
    const alpha = (age: number) => Math.max(...lying(age).map((mark) => mark.alpha));
    expect(alpha(0.85)).toBeLessThan(alpha(0.7));
    expect(lying(CALTROPS_SECONDS)).toEqual([]);
    expect(lying(0.95)).toEqual([]);
  });

  it("draws nothing in the air, and plays only where a foe was struck", () => {
    for (const age of [0, 0.1, 0.5, 0.85]) {
      expect(air(CALTROPS, age, AREA)).toEqual([]);
    }
    expect(artOf(CALTROPS).emptyTarget).toBeUndefined();
  });

  it("stays in the box it is culled by, a heel at the area's edge too", () => {
    const edge = hit({ at: { x: THEM.x, y: THEM.y + AREA_ADJACENT } });
    const box = artOf(CALTROPS).bounds(THEM.x, THEM.y, AREA_ADJACENT);
    for (const { x, y } of lying(0.5, { hits: [FOE, edge] }).flatMap(inkOf)) {
      expect(x).toBeGreaterThan(box.left);
      expect(x).toBeLessThan(box.right);
      expect(y).toBeGreaterThan(box.top);
      expect(y).toBeLessThan(box.bottom);
    }
  });

  it("lies in place from the start under reduced motion, and goes without a fade", () => {
    expect(middles(lying(0, STILL))).toEqual(middles(lying(0.5)));
    for (const age of [0.2, 0.41, 0.89]) {
      expect(lying(age, STILL)).toEqual(lying(0, STILL));
    }
    expect(lying(0.95, STILL)).toEqual([]);
  });
});

describe("Blinding Powder (I3)", () => {
  const POWDER = "assassin.blinding-powder";
  const thrown = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    air(POWDER, age, { ...POWDERED, ...at });
  const filled = (painted: readonly Mark[], corners: number): Mark[] =>
    painted.filter(({ name, points }) => name === "fillPoints" && points.length === corners);
  const grains = (painted: readonly Mark[]): Mark[] => filled(painted, 4);
  const smears = (painted: readonly Mark[]): Mark[] => filled(painted, 11);

  it("bursts round the foe it was used on alone, every third grain grey, gone by 300 ms", () => {
    const burst = grains(thrown(0.1));
    expect(burst).toHaveLength(30);
    expect(coloured(burst, MOTION)).toHaveLength(10);
    const middle = middleOf(burst.map(({ points }) => middleOf(points)));
    expect(Math.abs(middle.x - THEM.x)).toBeLessThan(6);
    expect(grains(thrown(0.29))).toHaveLength(30);
    expect(grains(thrown(BURST_SECONDS))).toEqual([]);
  });

  it("smears the eyes of each body it blinded, gone by 500 ms", () => {
    for (const age of [0.1, 0.45]) {
      const bands = smears(thrown(age));
      expect(bands).toHaveLength(2);
      for (const [index, { at, tall }] of [FOE, BESIDE].entries()) {
        const { x, y } = middleOf(bands[index]?.points ?? []);
        expect(Math.hypot(x - at.x, y - headAt(at, tall).y)).toBeLessThan(4);
      }
    }
    expect(thrown(SMEAR_SECONDS)).toEqual([]);
  });

  it("has no burst when the foe it was used on took nothing", () => {
    const painted = thrown(0.1, { hits: [BESIDE] });
    expect(grains(painted)).toEqual([]);
    expect(smears(painted)).toHaveLength(1);
  });

  it("draws nothing without the off-hand's mark, and nothing on the ground", () => {
    const art = artOf(POWDER);
    expect(art.emptyTarget).toBeUndefined();
    const lost = strikeSent(POWDER, [
      { kind: "skill-used", casterId: "me", skillId: POWDER, targetId: "them" },
    ]);
    expect(lost?.hits ?? []).toEqual([]);
    expect(lost !== undefined && playsAtCaster(lost, art)).toBe(false);
    expect(ground(POWDER, 0.1, POWDERED)).toEqual([]);
  });

  it("is one still under reduced motion, gone after 150 ms", () => {
    expect(grains(thrown(0.1, STILL))).toHaveLength(30);
    expect(thrown(0.1, STILL)).toEqual(thrown(0, STILL));
    expect(thrown(0.16, STILL)).toEqual([]);
  });
});
