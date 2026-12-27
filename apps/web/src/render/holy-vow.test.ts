import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { browOf } from "./favor-drops.js";
import { SEAL } from "./holy-favor.js";
import { HOLY_CAST } from "./holy-statuses.js";
import { HOLY_CORE, HOLY_GOLD, HOLY_LIGHT, HOLY_MOTE } from "./holy-strikes.js";
import {
  FILLET_DIP,
  FILLET_SIDE,
  GATHER_MOTES,
  HAND_MOTE_RISE,
  HEM,
  PAY_MOTES,
  QUICK,
  RELEASE_MOTES,
  TOLL_SECONDS,
  TOLL_STEP,
  VEIL,
  VEIL_ALPHA,
  filletPoints,
  handMote,
  handOn,
  veil,
} from "./holy-vow.js";
import { ELITE_GOLD } from "./steel-vocab.js";
import { AIR_CAP, STILL_FLASH } from "./signature-kit.js";
import {
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyFrame,
  type SignaturePainter,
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

/** The slice's twelve and their hooks (#5436). */
const HOOKS = {
  "monk.divine-spirit": ["cast", "impact", "onBody"],
  "monk.blessed-aura": ["cast", "impact", "onBody"],
  "monk.holy-haste": ["cast", "impact", "onBody"],
  "monk.scribes-insight": ["cast", "impact", "onBody"],
  "monk.blessed-signet": ["cast", "impact"],
  "monk.spell-shield": ["cast", "impact", "onBody"],
  "monk.spell-breaker": ["cast", "impact", "onBody"],
  "monk.contemplation-of-purity": ["cast", "impact"],
  "monk.release-enchantments": ["cast", "impact"],
  "monk.withdraw-hexes": ["cast", "impact"],
  "monk.deny-hexes": ["cast", "impact"],
  "monk.peace-and-harmony": ["cast", "impact", "onBody"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
const VOWS = [
  "monk.divine-spirit",
  "monk.blessed-aura",
  "monk.holy-haste",
  "monk.scribes-insight",
] as const;
const WORN = [
  ...VOWS,
  "monk.spell-shield",
  "monk.spell-breaker",
  "monk.peace-and-harmony",
] as const;
const STRIPS = [
  "monk.contemplation-of-purity",
  "monk.release-enchantments",
  "monk.withdraw-hexes",
  "monk.deny-hexes",
  "monk.peace-and-harmony",
] as const;

/** The onBody frame's body: radius 14, 14 tall, feet at 200, 300 (test-support's). */
const R = 14;
const AT = { x: 200, y: 300 };
const BROW = browOf(AT, 14, R);
const CENTRE = { x: 200, y: 300 - 14 * 0.4 };
const HAND = handOn({ at: AT, tall: 14, radius: R });
/** The Monk: hand and feet, 28 px tall (test-support's hit). */
const MONK = { caster: { x: 260, y: 279 }, casterFeet: { x: 260, y: 300 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(age: number, hits: ImpactHit[], at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { radius: 14, ...MONK, hits, ...at });
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter: SignaturePainter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function worn(id: string, frame: OnBodyFrame): Mark[] {
  const art = bodyArt(id);
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(id: string, t: number, at: Partial<OnBodyFrame> = {}): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => end.paint(painter, onBody(20, at), t));
}

/** A circle mark's centre. */
function centreOfMark(mark: Mark) {
  const [left, right] = mark.points;
  return { x: ((left?.x ?? 0) + (right?.x ?? 0)) / 2, y: left?.y ?? 0 };
}

/** The seal's gold disc among `shapes`. */
function sealIn(shapes: readonly Mark[]): Mark | undefined {
  return shapes.find(
    (mark) =>
      mark.name === "fillCircle" &&
      mark.colour === HOLY_LIGHT &&
      Math.abs(mark.width - R * SEAL) < 1e-9,
  );
}

/** The fillet's bright band: a light stroke through more than two points, 1.4 u or wider. */
function filletIn(shapes: readonly Mark[]): Mark | undefined {
  return shapes.find(
    (mark) =>
      mark.name === "strokePoints" &&
      mark.colour === HOLY_LIGHT &&
      mark.points.length > 2 &&
      mark.width >= 1.4 - 1e-9,
  );
}

/** Light strokes of two points: the haste ticks, and the veil's hem. */
function shortLight(shapes: readonly Mark[]): Mark[] {
  return shapes.filter(
    (mark) =>
      mark.name === "strokePoints" && mark.colour === HOLY_LIGHT && mark.points.length === 2,
  );
}

/** The veil's pale cap. */
function capIn(shapes: readonly Mark[]): Mark | undefined {
  return shapes.find(
    (mark) => mark.name === "fillPoints" && mark.colour === HOLY_LIGHT && mark.alpha <= VEIL_ALPHA,
  );
}

/** The bright motes among `shapes`: the mote-gold discs. */
function motesIn(shapes: readonly Mark[]): Mark[] {
  return shapes.filter((mark) => mark.name === "fillCircle" && mark.colour === HOLY_MOTE);
}

/** The gold strokes among `shapes`: the toll's ticks and the quick's hand. */
function goldLines(shapes: readonly Mark[]): Mark[] {
  return shapes.filter((mark) => mark.name === "lineBetween" && mark.colour === HOLY_GOLD);
}

function insideBody(shapes: readonly Mark[], reach = R + 6): void {
  for (const point of shapes.flatMap((mark) => mark.points)) {
    expect(Math.hypot(point.x - CENTRE.x, point.y - CENTRE.y)).toBeLessThanOrEqual(reach + 1e-9);
  }
}

describe("Divine Favor: the vows and the strips (#5436)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]]);
    expect(signature.cast).toBe(HOLY_CAST);
  });

  it.each(WORN)("%s: its own status wears the look, inside r+6, the seal at the brow", (id) => {
    expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
    const shapes = worn(id, onBody(12, { castProgress: 0.5, castType: "spell" }));
    const found = sealIn(shapes);
    expect(found === undefined ? undefined : centreOfMark(found)).toEqual(BROW);
    insideBody(shapes);
    const box = bodyArt(id).bounds(200, 300, 14, R);
    for (const point of shapes.flatMap((mark) => mark.points)) {
      expect(point.x).toBeGreaterThanOrEqual(box.left);
      expect(point.x).toBeLessThanOrEqual(box.right);
      expect(point.y).toBeGreaterThanOrEqual(box.top);
      expect(point.y).toBeLessThanOrEqual(box.bottom);
    }
  });

  it.each(VOWS)("%s: wears the fillet through the seal, 0.62 r each side, dipping 0.22 r", (id) => {
    const band = filletIn(worn(id, onBody(12)));
    expect(band?.points).toEqual(filletPoints(BROW, R));
    const points = band?.points ?? [];
    expect(points[0]?.x).toBeCloseTo(200 - R * FILLET_SIDE);
    expect(points[0]?.y).toBeCloseTo(BROW.y + R * FILLET_DIP);
    expect(points[points.length - 1]?.x).toBeCloseTo(200 + R * FILLET_SIDE);
    expect(points[Math.floor(points.length / 2)]?.y).toBeCloseTo(BROW.y);
  });

  it("gives only Holy Haste's vow its two ticks, stretching as it flares", () => {
    expect(shortLight(worn("monk.divine-spirit", onBody(12)))).toEqual([]);
    const idle = shortLight(worn("monk.holy-haste", onBody(12)));
    expect(idle).toHaveLength(2);
    const length = (mark: Mark) =>
      Math.hypot(
        (mark.points[1]?.x ?? 0) - (mark.points[0]?.x ?? 0),
        (mark.points[1]?.y ?? 0) - (mark.points[0]?.y ?? 0),
      );
    expect(length(mark(idle))).toBeCloseTo(2.2);
    expect(idle.map((mark) => mark.points[0]?.x).sort()).toEqual([200 - 0.2 * R, 200 + 0.2 * R]);
    const casting = (castSkillId: string) =>
      shortLight(
        worn("monk.holy-haste", onBody(12, { castProgress: 0.3, castSkillId, castType: "spell" })),
      );
    expect(length(mark(casting("monk.orison-of-healing")))).toBeCloseTo(4.4);
    // A Smiting Prayer is no Healing Prayer: no flare.
    expect(length(mark(casting("monk.smite")))).toBeCloseTo(2.2);
  });

  it("pays Divine Spirit's three motes seal to hand only for a Monk spell's cast, along the bar", () => {
    const at = (castSkillId: string | null, castProgress: number | null) =>
      motesIn(
        worn("monk.divine-spirit", onBody(12, { castSkillId, castProgress, castType: "spell" })),
      );
    expect(at(null, null)).toEqual([]);
    expect(at("mesmer.empathy", 0.5)).toEqual([]);
    const early = at("monk.orison-of-healing", 0.3);
    const late = at("monk.orison-of-healing", 0.8);
    expect(early.length).toBeGreaterThan(0);
    expect(early.length).toBeLessThanOrEqual(PAY_MOTES);
    const towardHand = (shapes: Mark[]) =>
      Math.min(
        ...shapes.map((mark) =>
          Math.hypot(centreOfMark(mark).x - HAND.x, centreOfMark(mark).y - HAND.y),
        ),
      );
    expect(towardHand(late)).toBeLessThan(towardHand(early));
    // Never leaving the skin.
    insideBody([...early, ...late], R);
    // Reduced motion: all three parked at the hand.
    const still = motesIn(
      worn(
        "monk.divine-spirit",
        onBody(12, {
          castSkillId: "monk.orison-of-healing",
          castProgress: 0.3,
          castType: "spell",
          reducedMotion: true,
        }),
      ),
    );
    expect(still).toHaveLength(PAY_MOTES);
    for (const mark of still) {
      expect(Math.abs(centreOfMark(mark).y - HAND.y)).toBeLessThan(1e-9);
    }
  });

  it("flares Blessed Aura's vow toward a Monk enchantment's landing, and nothing for a spell", () => {
    const width = (castSkillId: string, castProgress: number) =>
      filletIn(
        worn(
          "monk.blessed-aura",
          onBody(12, { castSkillId, castProgress, castType: "enchantment" }),
        ),
      )?.width ?? 0;
    expect(width("monk.mark-of-protection", 1)).toBeGreaterThan(
      width("monk.mark-of-protection", 0.2),
    );
    expect(width("monk.orison-of-healing", 1)).toBeCloseTo(1.4);
  });

  it("veils Spell Shield only while a spell's bar runs, Spell Breaker always, the hem 0.15 r above the centre", () => {
    expect(capIn(worn("monk.spell-shield", onBody(12)))).toBeUndefined();
    expect(
      capIn(worn("monk.spell-shield", onBody(12, { castProgress: 0.5, castType: "attack" }))),
    ).toBeUndefined();
    const cap = capIn(
      worn("monk.spell-shield", onBody(12, { castProgress: 0.5, castType: "spell" })),
    );
    expect(cap).toBeDefined();
    const breaker = worn("monk.spell-breaker", onBody(12));
    const veiled = capIn(breaker);
    expect(veiled).toBeDefined();
    for (const point of veiled?.points ?? []) {
      expect(Math.hypot(point.x - CENTRE.x, point.y - CENTRE.y)).toBeCloseTo(R * VEIL);
      expect(point.y).toBeLessThanOrEqual(CENTRE.y - R * HEM + 1e-9);
    }
    const [hem] = shortLight(breaker);
    expect(hem?.points[0]?.y).toBeCloseTo(CENTRE.y - R * HEM);
    // In Holy's light and nothing else: Vow of Silence's gold is asked for (#6034).
    const asked = (...tone: number[]): Mark[] =>
      marks((painter) => {
        veil(painter, CENTRE, R, 1, ...tone);
      });
    expect(asked()).toEqual(asked(HOLY_LIGHT));
    expect(asked().every(({ colour }) => colour !== ELITE_GOLD)).toBe(true);
    // The cap covers the seal: it is painted after it.
    const order =
      breaker.findIndex((shape) => shape === veiled) -
      breaker.findIndex((shape) => shape === sealIn(breaker));
    expect(order).toBeGreaterThan(0);
    // Reduced motion: up in a step with the bar.
    const step = capIn(
      worn(
        "monk.spell-shield",
        onBody(12, { castProgress: 0.01, castType: "spell", reducedMotion: true }),
      ),
    );
    expect(step?.alpha).toBeCloseTo(VEIL_ALPHA);
  });

  it("turns the quick's hand with its own time, standing at twelve under reduced motion", () => {
    const hand = (at: Partial<OnBodyFrame>) => {
      const [stroke] = goldLines(worn("monk.peace-and-harmony", onBody(at.clock ?? 12, at)));
      return stroke?.points[1];
    };
    // Applied at 10, ends at 16: a quarter round at 11.5.
    const quarter = hand({ clock: 11.5 });
    expect(quarter?.x).toBeCloseTo(BROW.x + R * QUICK);
    expect(quarter?.y).toBeCloseTo(BROW.y);
    const twelve = hand({ clock: 11.5, reducedMotion: true });
    expect(twelve?.x).toBeCloseTo(BROW.x);
    expect(twelve?.y).toBeCloseTo(BROW.y - R * QUICK);
  });

  it.each(WORN)("%s: ends thinning inside r+6, and is gone at once under reduced motion", (id) => {
    const shapes = ended(id, 0.5);
    expect(shapes.length).toBeGreaterThan(0);
    insideBody(shapes);
    expect(ended(id, 0.5, { reducedMotion: true })).toEqual([]);
  });

  it("pays Scribe's Insight at the Monk's hand on an energy-only trigger, and not without energy", () => {
    const art = impactOf("monk.scribes-insight");
    expect(art.energyOnly).toBe(true);
    const trigger = land(0.3, [], { energy: true });
    expect(motesIn(painted("monk.scribes-insight", trigger)).length).toBeGreaterThan(0);
    expect(painted("monk.scribes-insight", land(0.3, [], { energy: false }))).toEqual([]);
    expect(nearCaster(art, trigger, 60).outside).toEqual([]);
  });

  it("gathers Blessed Signet's five motes to the hand only on energy", () => {
    expect(painted("monk.blessed-signet", land(0.2, []))).toEqual([]);
    const gathered = land(0.2, [], { energy: true });
    expect(motesIn(painted("monk.blessed-signet", gathered))).toHaveLength(GATHER_MOTES);
    expect(nearCaster(impactOf("monk.blessed-signet"), gathered, 80).outside).toEqual([]);
    const still = motesIn(painted("monk.blessed-signet", { ...gathered, reducedMotion: true }));
    for (const mark of still) {
      expect(centreOfMark(mark)).toEqual(MONK.caster);
    }
  });

  it.each(SLICE)(
    "%s: a strike on a body it reached draws while it plays, nothing once it has played",
    (id) => {
      const reached = hit({
        marked: true,
        healed: 1,
        healedFor: 40,
        removed: 2,
        removedHexes: 1,
        removedEnchantments: 1,
      });
      const frame = (age: number) => land(age, [reached], { energy: true });
      const life = impactOf(id).life(frame(0));
      expect(painted(id, frame(0.05)).length).toBeGreaterThan(0);
      expect(life).toBeGreaterThan(0);
      expect(life).toBeLessThanOrEqual(10);
      expect(painted(id, frame(life + 0.01))).toEqual([]);
    },
  );

  it.each(["monk.scribes-insight", "monk.blessed-signet"])(
    "%s: its pay leaves the air by the cap, and by the still flash under reduced motion",
    (id) => {
      const air = (frame: ImpactFrame) => marks((painter) => impactOf(id).paintAir(painter, frame));
      expect(air(land(0.05, [], { energy: true })).length).toBeGreaterThan(0);
      expect(air(land(AIR_CAP, [], { energy: true }))).toEqual([]);
      expect(air(land(STILL_FLASH, [], { energy: true, reducedMotion: true }))).toEqual([]);
    },
  );

  it.each(STRIPS)("%s: plays on a body it only stripped", (id) => {
    expect(impactOf(id).removalHits).toBe(true);
  });

  it("releases four motes per enchantment lost, none higher than r+6, then blooms", () => {
    const monk = hit({
      at: MONK.casterFeet,
      damage: 0,
      removed: 2,
      removedEnchantments: 2,
      healed: 1,
      healedFor: 128,
    });
    const early = motesIn(painted("monk.contemplation-of-purity", land(0.1, [monk])));
    expect(early).toHaveLength(2 * RELEASE_MOTES);
    const centreY = MONK.casterFeet.y - 28 * 0.4;
    for (const mark of motesIn(painted("monk.contemplation-of-purity", land(0.45, [monk])))) {
      expect(centreY - (mark.points[2]?.y ?? 0)).toBeLessThanOrEqual(R + 6);
    }
    // Nothing worn, nothing healed: nothing lands.
    expect(painted("monk.contemplation-of-purity", land(0.1, [hit({ damage: 0 })]))).toEqual([]);
    // The bloom with no pour after the release.
    const bloomed = painted("monk.contemplation-of-purity", land(0.6, [monk]));
    expect(bloomed.some((mark) => mark.name === "fillCircle" && mark.colour === HOLY_CORE)).toBe(
      true,
    );
  });

  it("fans Release Enchantments from over the Monk to every chest it healed", () => {
    const monk = hit({
      at: MONK.casterFeet,
      damage: 0,
      removed: 1,
      removedEnchantments: 1,
      healed: 1,
      healedFor: 29,
    });
    const ally = hit({ at: { x: 400, y: 300 }, damage: 0, healed: 1, healedFor: 29 });
    const shapes = painted("monk.release-enchantments", land(0.4, [monk, ally]));
    const reach = Math.max(...shapes.flatMap((mark) => mark.points).map((point) => point.x));
    expect(reach).toBeGreaterThan(390);
    const box = impactOf("monk.release-enchantments").bounds(MONK.casterFeet.x, 300, 14);
    expect(box.right).toBeGreaterThanOrEqual(reach);
  });

  it("tolls one tick per hex Withdraw Hexes took over the Monk's hand, each paid off over 2 s", () => {
    const art = impactOf("monk.withdraw-hexes");
    const target = hit({ damage: 0, removed: 3, removedHexes: 3 });
    const neighbour = hit({ at: { x: 330, y: 300 }, damage: 0, removed: 1, removedHexes: 1 });
    const ticks = goldLines(painted("monk.withdraw-hexes", land(0.1, [target, neighbour])));
    expect(ticks).toHaveLength(4);
    // Withdraw Hexes gives no tint: gold on the holy core, whatever Shatter Storm's toll wears (#6103).
    const cores = painted("monk.withdraw-hexes", land(0.1, [target, neighbour])).filter(
      ({ name, colour, width }) => name === "fillCircle" && colour === HOLY_CORE && width < 1,
    );
    expect(cores).toHaveLength(4);
    const xs = ticks.map((mark) => mark.points[0]?.x ?? 0).sort((a, b) => a - b);
    expect((xs[1] ?? 0) - (xs[0] ?? 0)).toBeCloseTo(TOLL_STEP);
    expect(Math.abs((mark(ticks).points[1]?.y ?? 0) - (mark(ticks).points[0]?.y ?? 0))).toBeCloseTo(
      2.6,
    );
    expect(
      goldLines(painted("monk.withdraw-hexes", land(TOLL_SECONDS + 0.1, [target, neighbour]))),
    ).toHaveLength(3);
    expect(art.life(land(0, [target, neighbour]))).toBeCloseTo(4 * TOLL_SECONDS);
    expect(nearCaster(art, land(0.1, [target, neighbour]), 30).outside).toEqual([]);
    // Reduced motion: whole until paid, then gone in a step.
    const still = { reducedMotion: true };
    expect(
      goldLines(painted("monk.withdraw-hexes", land(5, [target, neighbour], still))),
    ).toHaveLength(4);
    expect(
      goldLines(painted("monk.withdraw-hexes", land(8.1, [target, neighbour], still))),
    ).toEqual([]);
  });

  it("lifts a pane per hex Deny Hexes took, and draws no count", () => {
    const two = painted(
      "monk.deny-hexes",
      land(0.2, [hit({ damage: 0, removed: 2, removedHexes: 2 })]),
    );
    const one = painted(
      "monk.deny-hexes",
      land(0.2, [hit({ damage: 0, removed: 1, removedHexes: 1 })]),
    );
    expect(two.length).toBeGreaterThan(one.length);
    expect(goldLines(two)).toEqual([]);
  });

  it("lifts Peace and Harmony's panes, then wipes its conditions", () => {
    const ally = hit({ damage: 0, marked: true, removed: 3, removedHexes: 2 });
    const panes = painted("monk.peace-and-harmony", land(0.15, [{ ...ally, removed: 2 }]));
    const both = painted("monk.peace-and-harmony", land(0.4, [ally]));
    const panesLater = painted("monk.peace-and-harmony", land(0.4, [{ ...ally, removed: 2 }]));
    expect(panes.length).toBeGreaterThan(0);
    expect(both.length).toBeGreaterThan(panesLater.length);
  });
});

describe("the hand mote (Monk A)", () => {
  const HAND = { x: 100, y: 200 };
  /** The mote's heart: how far over the hand it is, px, and its light; `undefined` when nothing is drawn. */
  const heart = (
    k: number,
    lost: boolean,
    still = false,
  ): { over: number; alpha: number } | undefined => {
    const drawn = marks((painter) => {
      handMote(painter, HAND, k, lost, still);
    });
    const core = drawn.find((each) => each.colour === HOLY_CORE);
    if (core === undefined) {
      expect(drawn).toEqual([]);
      return undefined;
    }
    const ys = core.points.map((point) => point.y);
    return { over: HAND.y - (Math.min(...ys) + Math.max(...ys)) / 2, alpha: core.alpha };
  };

  it("drops into the hand when Energy comes, and lifts off it fading when it is lost", () => {
    expect(heart(0, false)?.over).toBeCloseTo(HAND_MOTE_RISE);
    expect(heart(0.5, false)?.over).toBeCloseTo(HAND_MOTE_RISE / 2);
    expect(heart(0.99, false)?.over).toBeLessThan(0.1);
    expect(heart(0, true)?.over).toBeCloseTo(0);
    expect(heart(0.5, true)?.over).toBeCloseTo(HAND_MOTE_RISE / 2);
    expect(heart(0.75, true)?.alpha).toBeLessThan(heart(0.25, true)?.alpha ?? 0);
    expect(heart(0.75, false)?.alpha).toBe(heart(0.25, false)?.alpha);
  });

  it("stands at the hand under reduced motion, and is gone when its beat is", () => {
    for (const lost of [true, false]) {
      expect(heart(0.1, lost, true)?.over).toBeCloseTo(0);
      expect(heart(0.9, lost, true)).toEqual(heart(0.1, lost, true));
      expect(heart(1, lost, true)).toBeUndefined();
      expect(heart(1, lost)).toBeUndefined();
    }
  });
});

/** The first of `marks`, which the test has shown to be there. */
function mark(marks: readonly Mark[]): Mark {
  const [first] = marks;
  if (first === undefined) {
    throw new Error("no mark");
  }
  return first;
}
