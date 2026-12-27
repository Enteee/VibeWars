import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { capped, STILL_FLASH } from "./signature-kit.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type ProjectileArt,
  type ProjectileFrame,
} from "./skill-signatures.js";
import {
  blowOn,
  hit,
  inkOf,
  marks,
  shot,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { laidPalmOf, PALM_CAST, paintPalm } from "./steel-crits.js";
import {
  BLADE,
  inBands,
  type Landing,
  landingOf,
  latchOf,
  MAIN_HAND,
  notchOf,
  OFF_HAND,
  paintLatch,
  paintOpening,
  paintShadow,
  SHADOW,
  thrustAlpha,
  thrustOn,
} from "./steel-daggers.js";
import { bandsOf } from "./steel-hammers.js";
import {
  ASP_COIL,
  ASP_SECONDS,
  coilOf,
  laneOf,
  onLane,
  STICK_SECONDS,
  stickOf,
  thrownAt,
} from "./steel-thrown.js";
import { chestAt, STEEL, WOUND } from "./steel-vocab.js";

const DANCING = "assassin.dancing-daggers";
const DISRUPTING = "assassin.disrupting-dagger";
const CRIPPLING = "assassin.crippling-dagger";
const THREE = [DANCING, DISRUPTING, CRIPPLING] as const;
const SINGLE = [DISRUPTING, CRIPPLING] as const;

function flightOf(id: string): ProjectileArt {
  const art = signatureOf(id)?.projectile;
  if (art === undefined) {
    throw new Error(`${id} has no flight`);
  }
  return art;
}

function landingArtOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no landing`);
  }
  return art;
}

const flown = (id: string, at: Partial<ProjectileFrame> = {}): Mark[] =>
  marks((painter) => {
    flightOf(id).paintAir(painter, shot(0, at));
  });
const shadowOf = (id: string, at: Partial<ProjectileFrame> = {}): Mark[] =>
  marks((painter) => {
    flightOf(id).paintGround(painter, shot(0, at));
  });
/** Each frame painted its own strike, unless a test names the seed: a landing's turn is kept by strike. */
let seeds = 1000;
const struck = (age: number, at: Partial<ImpactFrame>): ImpactFrame =>
  strike(age, { seed: (seeds += 1), ...at });
const landed = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    landingArtOf(id).paintAir(painter, struck(age, at));
  });

/** The one blade among `painted`: its steel, hilt then tip. */
function bladeOf(painted: readonly Mark[]): { readonly hilt: Point; readonly tip: Point } {
  const [mark, ...more] = painted.filter(({ colour }) => colour === STEEL);
  const [hilt, tip] = mark?.points ?? [];
  if (hilt === undefined || tip === undefined || more.length > 0) {
    throw new Error("not one blade");
  }
  return { hilt, tip };
}

/** The filled charcoal shapes: the smear, the floor shadow or the opening. */
const charcoal = (painted: readonly Mark[]): Mark[] =>
  painted.filter(({ name, colour }) => name.startsWith("fill") && colour === SHADOW);

/** A smear's length: from its hilt end back along a shot flying right. */
function smearOf(painted: readonly Mark[]): number {
  const xs = charcoal(painted).flatMap(({ points }) => points.map((p) => p.x));
  return xs.length === 0 ? 0 : Math.max(...xs) - Math.min(...xs);
}

describe("the three thrown in flight (F1)", () => {
  it.each(THREE)("%s has a flight and a landing, and nothing on her body", (id) => {
    expect(Object.keys(signatureOf(id) ?? {}).sort()).toEqual(["impact", "projectile"]);
    expect("paintOver" in flightOf(id)).toBe(false);
    expect("takes" in landingArtOf(id)).toBe(false);
  });

  it("flies Dancing Daggers' three seeds on three lanes, 2.4 u apart at mid-flight", () => {
    expect([0, 1, 2, 3].map(laneOf)).toEqual([-1, 0, 1, -1]);
    const tips = [0, 1, 2].map((seed) => bladeOf(flown(DANCING, { seed })).tip);
    expect(tips.map((tip) => tip.x)).toEqual([100, 100, 100]);
    expect(tips[0]?.y).toBeCloseTo(-2.4);
    expect(tips[1]?.y).toBeCloseTo(0);
    expect(tips[2]?.y).toBeCloseTo(2.4);
  });

  it("closes the fan at the hand and at the entry", () => {
    for (const t of [0, 1]) {
      const frame = shot(0, { t });
      const { tip, way } = thrownAt(frame, 1);
      expect(tip.y).toBeCloseTo(0);
      expect(way.y).toBeCloseTo(0);
    }
    const quarter = thrownAt(shot(0, { t: 0.25 }), 1).tip.y;
    expect(quarter).toBeCloseTo(2.4 * Math.SQRT1_2);
  });

  it.each(SINGLE)("%s flies the centre lane whatever its seed", (id) => {
    for (const seed of [0, 1, 2]) {
      expect(flown(id, { seed })).toEqual(flown(DANCING, { seed: 1 }));
      expect(shadowOf(id, { seed })).toEqual(shadowOf(DANCING, { seed: 1 }));
    }
  });

  it.each([0, Math.PI / 2, 2.5, -1])("points the blade along a heading of %d rad", (heading) => {
    const { hilt, tip } = bladeOf(flown(CRIPPLING, { heading }));
    expect(tip.x).toBeCloseTo(100);
    expect(tip.y).toBeCloseTo(0);
    expect(tip.x - hilt.x).toBeCloseTo(BLADE * Math.cos(heading));
    expect(tip.y - hilt.y).toBeCloseTo(BLADE * Math.sin(heading));
  });

  it("grows its smear to 14 u over the first fifth, behind the hilt", () => {
    expect(smearOf(flown(CRIPPLING, { t: 0 }))).toBe(0);
    expect(smearOf(flown(CRIPPLING, { t: 0.1, at: { x: 100, y: 0 } }))).toBeCloseTo(7);
    for (const t of [0.2, 0.5, 0.8]) {
      expect(smearOf(flown(CRIPPLING, { t }))).toBeCloseTo(14);
    }
    const xs = charcoal(flown(CRIPPLING)).flatMap(({ points }) => points.map((p) => p.x));
    expect(Math.max(...xs)).toBeCloseTo(100 - BLADE);
  });

  it.each(THREE)("%s: no smear under reduced motion, the blade and its shadow stay", (id) => {
    const still = flown(id, { reducedMotion: true });
    expect(charcoal(still)).toEqual([]);
    expect(bladeOf(still)).toEqual(bladeOf(flown(id)));
    expect(shadowOf(id, { reducedMotion: true })).toEqual(shadowOf(id));
    expect(charcoal(shadowOf(id))).toHaveLength(1);
  });

  it("lays its shadow on the floor under it, down the screen", () => {
    for (const heading of [0, 1, Math.PI, -2]) {
      const [near] = charcoal(shadowOf(CRIPPLING, { heading }))[0]?.points ?? [];
      expect(near?.x).toBeCloseTo(100);
      expect(near?.y).toBeCloseTo(2.8);
    }
  });

  it.each(THREE)("%s stays inside its bounds on every heading and lane", (id) => {
    for (const heading of [0, 0.8, 2, Math.PI, -2.2, -0.7]) {
      for (const seed of [0, 1, 2]) {
        const at = { heading, seed };
        const box = flightOf(id).bounds?.(shot(0, at));
        for (const p of [...flown(id, at), ...shadowOf(id, at)].flatMap(inkOf)) {
          expect(p.x).toBeGreaterThanOrEqual(box?.left ?? Infinity);
          expect(p.x).toBeLessThanOrEqual(box?.right ?? -Infinity);
          expect(p.y).toBeGreaterThanOrEqual(box?.top ?? Infinity);
          expect(p.y).toBeLessThanOrEqual(box?.bottom ?? -Infinity);
        }
      }
    }
  });
});

describe("the three landings (F1)", () => {
  /** The hit a message about `foe` makes, on a standing body. */
  const sent = (id: string, ...more: Parameters<typeof strikeSent>[1]): Partial<ImpactHit> => {
    const got = strikeSent(id, [blowOn("foe"), ...more])?.hits[0];
    return {
      damage: got?.damage ?? 0,
      applied: got?.applied ?? [],
      interrupted: got?.interrupted ?? false,
    };
  };
  const crippled = {
    kind: "status-applied",
    targetId: "foe",
    statusId: "crippled",
    durationSeconds: 12,
  } as const;
  const interrupted = {
    kind: "interrupted",
    targetId: "foe",
    skillId: "monk.word-of-healing",
  } as const;
  const tipOf = (id: string, at: Partial<ImpactHit>): Point =>
    bladeOf(landed(id, 0.1, { hits: [hit(at)] })).tip;
  const centre = chestAt(hit().at, hit().tall);

  it("stands at the chest landing for a plain hit, a third buried", () => {
    const frame = strike(0.1);
    const land = landingOf(frame, hit());
    for (const id of SINGLE) {
      const { hilt, tip } = bladeOf(landed(id, 0.1, { hits: [hit(sent(id))] }));
      expect(Math.hypot(tip.x - (land?.at.x ?? 0), tip.y - (land?.at.y ?? 0))).toBeCloseTo(3);
      expect(Math.hypot(tip.x - hilt.x, tip.y - hilt.y)).toBeCloseTo(BLADE);
      expect(hilt.x).toBeLessThan(tip.x);
    }
  });

  it("lies level across the brow when Disrupting Dagger interrupted, from either side", () => {
    const at = sent(DISRUPTING, interrupted);
    expect(at.interrupted).toBe(true);
    const { hilt, tip } = bladeOf(landed(DISRUPTING, 0.1, { hits: [hit(at)] }));
    expect(tip.y).toBeCloseTo(centre.y - (ACTOR_RADIUS - 4));
    expect(hilt.y).toBeCloseTo(tip.y);
    expect(hilt.x).toBeLessThan(tip.x);
    const east = { caster: { x: 400, y: 260 }, casterFeet: { x: 400, y: 281 } };
    const other = bladeOf(landed(DISRUPTING, 0.1, { ...east, hits: [hit(at)] }));
    expect(other.tip.x - centre.x).toBeCloseTo(centre.x - tip.x);
    expect(other.hilt.x).toBeGreaterThan(other.tip.x);
  });

  it("stands at the foot line on her side when Crippling Dagger crippled", () => {
    const at = sent(CRIPPLING, crippled);
    expect(at.applied).toEqual(["crippled"]);
    const foot = tipOf(CRIPPLING, at);
    expect(foot.y).toBeGreaterThan(tipOf(CRIPPLING, sent(CRIPPLING)).y + 5);
    expect(foot.x).toBeLessThan(centre.x);
  });

  it("reads each place off its own skill alone", () => {
    expect(tipOf(CRIPPLING, { interrupted: true })).toEqual(tipOf(CRIPPLING, {}));
    expect(tipOf(DISRUPTING, { applied: ["crippled"] })).toEqual(tipOf(DISRUPTING, {}));
  });

  it("stands Dancing Daggers' three on three lanes by the strike's seed", () => {
    const frame = strike(0.1);
    const stick = stickOf(frame, hit(), "chest");
    if (stick === undefined) {
      throw new Error("no landing");
    }
    const tips = [3, 4, 5].map((seed) => bladeOf(landed(DANCING, 0.1, { seed })).tip);
    expect(tips).toEqual(([-1, 0, 1] as const).map((lane) => onLane(stick, lane).tip));
    expect(new Set(tips.map((tip) => tip.y.toFixed(2))).size).toBe(3);
    expect(bladeOf(landed(DANCING, 0.1, { seed: 6 })).tip).toEqual(tips[0]);
  });

  it("cuts A's opening on Dancing Daggers only, at one place for all three", () => {
    const frame = strike(0.2);
    const land = landingOf(frame, hit());
    if (land === undefined) {
      throw new Error("no landing");
    }
    for (const seed of [3, 4, 5]) {
      const cut = charcoal(landed(DANCING, 0.2, { seed }));
      expect(cut.map(({ points }) => points)).toEqual([notchOf(land)]);
    }
    for (const id of SINGLE) {
      expect(charcoal(landed(id, 0.2))).toEqual([]);
    }
  });

  it.each(THREE)("%s: a hit that dealt nothing, or no hit at all, draws nothing", (id) => {
    expect(landed(id, 0.1, { hits: [hit({ damage: 0, interrupted: true })] })).toEqual([]);
    expect(landed(id, 0.1, { hits: [] })).toEqual([]);
  });

  it.each(THREE)("%s: the blade is gone at 300 ms, and after the still flash", (id) => {
    const steel = (painted: readonly Mark[]): number =>
      painted.filter(({ colour }) => colour === STEEL).length;
    expect(steel(landed(id, STICK_SECONDS - 0.01))).toBe(1);
    expect(steel(landed(id, STICK_SECONDS))).toBe(0);
    expect(steel(landed(id, STILL_FLASH - 0.01, { reducedMotion: true }))).toBe(1);
    expect(landed(id, STILL_FLASH, { reducedMotion: true })).toEqual([]);
  });

  it.each(SINGLE)(
    "%s: the smear's last breath is gone by 100 ms, none under reduced motion",
    (id) => {
      expect(charcoal(landed(id, 0.02))).toHaveLength(1);
      expect(charcoal(landed(id, 0.1))).toEqual([]);
      expect(charcoal(landed(id, 0.02, { reducedMotion: true }))).toEqual([]);
    },
  );
});

const IRON_PALM = "assassin.iron-palm";
const MANTIS = "assassin.mantis-touch";
const EXPUNGE = "assassin.expunge-enchantments";
const VAMPIRIC = "assassin.vampiric-assault";
const IMPALE = "assassin.impale";
const ASP = "assassin.entangling-asp";
const PALMS = [IRON_PALM, MANTIS, EXPUNGE] as const;
const USED = [...PALMS, IMPALE, ASP] as const;

/** A strike whose one hit is the body the skill was used on. */
const aimed = (at: Partial<ImpactHit> = {}, frame: Partial<ImpactFrame> = {}) => ({
  ...frame,
  hits: [hit({ targeted: true, ...at })],
});
const floored = (id: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
  marks((painter) => {
    landingArtOf(id).paintGround(painter, struck(age, at));
  });
function landOf(frame: ImpactFrame): Landing {
  const land = landingOf(frame, hit());
  if (land === undefined) {
    throw new Error("no landing");
  }
  return land;
}

describe("the palms (F2)", () => {
  const frame = strike(0.05);
  const land = landOf(frame);
  const bodies = bandsOf(frame);
  const alpha = thrustAlpha(0.05, false);
  const palm = laidPalmOf(land, bodies, false);
  const handed = (open: number): Mark[] =>
    marks((painter) => {
      if (palm === undefined) {
        throw new Error("no palm");
      }
      paintPalm(painter, palm.at, open, palm.thumb, alpha);
    });
  const opened = marks((painter) => {
    paintOpening(painter, land, bodies, alpha);
  });
  const latched = marks((painter) => {
    paintLatch(painter, land, latchOf(land, bodies), alpha, false);
  });

  it.each(PALMS)("%s: casts with Palm Strike's hand, and wears nothing", (id) => {
    expect(signatureOf(id)?.cast).toEqual(capped({ cast: PALM_CAST }).cast);
    expect(signatureOf(id)?.onBody).toBeUndefined();
  });

  it("lays Iron Palm's hand over A's opening, and nothing else on a clean foe", () => {
    expect(landed(IRON_PALM, 0.05, aimed())).toEqual([...opened, ...handed(1)]);
  });

  it("lays Mantis Touch's hand over A's latch, whether or not it crippled", () => {
    const drawn = [...opened, ...latched, ...handed(1)];
    expect(landed(MANTIS, 0.05, aimed({ damage: 0 }))).toEqual(drawn);
    expect(landed(MANTIS, 0.05, aimed({ damage: 0, applied: ["crippled"] }))).toEqual(drawn);
  });

  it("closes Expunge Enchantments' hand over nothing, however many it stripped", () => {
    for (const removedEnchantments of [0, 1, 3]) {
      expect(landed(EXPUNGE, 0.05, aimed({ damage: 0, removedEnchantments }))).toEqual(
        handed(0.15),
      );
    }
    expect(landingArtOf(EXPUNGE).emptyTarget).toBe(true);
  });

  it("shoves from her side only when Iron Palm knocked the foe down", () => {
    const plain = landed(IRON_PALM, 0.05, aimed());
    const knocked = landed(IRON_PALM, 0.05, aimed({ knocked: true }));
    expect(knocked).toHaveLength(plain.length + 4);
    const strokes = knocked.filter(({ width, colour }) => width === 1.8 && colour === SHADOW);
    expect(strokes).toHaveLength(2);
    for (const { points } of strokes) {
      const [from, to] = [points[0], points.at(-1)];
      if (from === undefined || to === undefined || palm === undefined) {
        throw new Error("no stroke");
      }
      expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeCloseTo(7);
      expect(from.x).toBeLessThan(to.x);
      expect(to.x).toBeLessThan(palm.at.x);
    }
    for (const id of [MANTIS, EXPUNGE]) {
      expect(landed(id, 0.05, aimed({ knocked: true }))).toEqual(landed(id, 0.05, aimed()));
    }
  });

  it("leaves the shove out under reduced motion", () => {
    const still = { reducedMotion: true };
    expect(landed(IRON_PALM, 0.05, aimed({ knocked: true }, still))).toEqual(
      landed(IRON_PALM, 0.05, aimed({}, still)),
    );
  });
});

describe("Vampiric Assault (F2)", () => {
  /** Another of B's duals, one damage event a blow. */
  const DUAL = "assassin.nine-tail-strike";
  const steal = { kind: "life-stolen", targetId: "foe", amount: 34 } as const;
  const drunk = (blows: number): ImpactHit => {
    const events = Array.from({ length: blows }, () => [blowOn("foe"), steal]).flat();
    return hit({
      targeted: true,
      damage: strikeSent(VAMPIRIC, events)?.hits[0]?.damage ?? 0,
    });
  };
  const beadOf = (drawn: readonly Mark[]): Mark[] => drawn.filter(({ colour }) => colour === WOUND);

  it("draws B's dual with one star for one blow, both for two, and one drop over either", () => {
    for (const blows of [1, 2]) {
      const got = drunk(blows);
      expect(got.damage).toBe(2 * blows);
      const drawn = landed(VAMPIRIC, 0.05, { hits: [got] });
      const plain = landed(DUAL, 0.05, aimed({ damage: blows }));
      expect(drawn.slice(0, plain.length)).toEqual(plain);
      expect(beadOf(drawn.slice(plain.length))).toHaveLength(2);
      expect(drawn).toHaveLength(plain.length + 3);
    }
  });

  it("lights the second star at 3 damage events, not at 2", () => {
    const count = (damage: number): number => landed(VAMPIRIC, 0.05, aimed({ damage })).length;
    expect(count(3)).toBeGreaterThan(count(2));
    expect(count(4)).toBe(count(3));
  });

  it("hangs the drop under the landing", () => {
    const land = landOf(strike(0.05));
    const ys = beadOf(landed(VAMPIRIC, 0.05, aimed({ damage: 2 }))).flatMap(({ points }) =>
      points.map(({ y }) => y),
    );
    expect(Math.min(...ys)).toBeGreaterThan(land.at.y);
  });

  it("draws what B draws, and no drop, when it was blocked", () => {
    const blocked = aimed({ damage: 0, blocked: true });
    expect(landed(VAMPIRIC, 0.05, blocked)).toEqual(landed(DUAL, 0.05, blocked));
    expect(beadOf(landed(VAMPIRIC, 0.05, blocked))).toEqual([]);
  });
});

describe("Impale (F2)", () => {
  it("lays the dual's two shadows again at B's places, faint", () => {
    const frame = strike(0.05);
    const land = landOf(frame);
    const places = marks((painter) => {
      for (const side of [MAIN_HAND, OFF_HAND]) {
        const thrust = thrustOn(frame, hit(), land, side);
        if (thrust !== undefined) {
          paintShadow(painter, thrust, bandsOf(frame), 1);
        }
      }
    });
    const ghost = floored(IMPALE, 0.05, aimed());
    expect(charcoal(ghost)).toHaveLength(2);
    expect(ghost.map(({ points }) => points)).toEqual(places.map(({ points }) => points));
    for (const [index, { alpha }] of ghost.entries()) {
      expect(alpha).toBeLessThan(places[index]?.alpha ?? 0);
    }
  });

  it("stands the blade straight down in the landing for 300 ms, and the ghost with it", () => {
    const { hilt, tip } = bladeOf(landed(IMPALE, 0.05, aimed()));
    expect(hilt.x).toBeCloseTo(tip.x);
    expect(hilt.y).toBeLessThan(tip.y);
    expect(Math.abs(tip.x - landOf(strike(0.05)).at.x)).toBeLessThan(2);
    for (const paint of [landed, floored]) {
      expect(paint(IMPALE, STICK_SECONDS - 0.01, aimed()).length).toBeGreaterThan(0);
      expect(paint(IMPALE, STICK_SECONDS, aimed())).toEqual([]);
    }
  });
});

describe("Entangling Asp (F2)", () => {
  const centre = chestAt(hit().at, hit().tall);
  const land = landOf(strike(0));
  /** How far round the rim from the landing a coil's end is, rad. */
  const turned = (coil: readonly Point[]): number => {
    const end = coil.at(-1);
    if (end === undefined) {
      throw new Error("no coil");
    }
    const by = Math.atan2(end.y - centre.y, end.x - centre.x) - land.angle;
    return Math.abs(Math.atan2(Math.sin(by), Math.cos(by)));
  };
  /** The coil's own line on the frame: the wide charcoal stroke. */
  const coilOn = (drawn: readonly Mark[]): Point[] =>
    drawn
      .filter(({ width, colour }) => width === 1.6 && colour === SHADOW)
      .flatMap(({ points }) => points);

  it("runs 1.7 rad round the rim, whole at 150 ms", () => {
    expect(ASP_COIL).toBe(1.7);
    expect(ASP_SECONDS).toBe(0.15);
    expect(turned(coilOf(centre, land, 1, []))).toBeCloseTo(ASP_COIL);
    expect(turned(coilOf(centre, land, 0.5, []))).toBeCloseTo(ASP_COIL / 2);
    const early = coilOn(landed(ASP, 0.05, aimed()));
    const whole = coilOn(landed(ASP, ASP_SECONDS, aimed()));
    expect(early.length).toBeGreaterThan(0);
    expect(turned(whole)).toBeGreaterThan(turned(early));
    expect(coilOn(landed(ASP, 0.25, aimed()))).toEqual(whole);
  });

  it("is laid whole at frame 0 under reduced motion", () => {
    const still = coilOn(landed(ASP, 0, aimed({}, { reducedMotion: true })));
    expect(still).toEqual(coilOn(landed(ASP, ASP_SECONDS, aimed())));
  });

  it("runs by the bottom of the body from either side", () => {
    for (const angle of [Math.PI, 0]) {
      const coil = coilOf(centre, { ...land, angle }, 1, []);
      expect(coil.at(-1)?.y).toBeGreaterThan(centre.y + ACTOR_RADIUS / 2);
    }
  });

  it("comes out of A's opening with a steel head, no knockdown or Poison read", () => {
    const drawn = landed(ASP, 0.2, aimed());
    expect(charcoal(drawn)[0]?.points).toEqual(notchOf(land));
    expect(() => bladeOf(drawn)).not.toThrow();
    expect(landed(ASP, 0.2, aimed({ knocked: true, applied: ["poison"] }))).toEqual(drawn);
  });
});

describe("the six over the bars (F2)", () => {
  it.each(USED)("%s: draws on the body it was used on alone", (id) => {
    expect(landed(id, 0.05, { hits: [hit()] })).toEqual([]);
    expect(landed(id, 0.05, { hits: [] })).toEqual([]);
  });

  it.each([...USED, VAMPIRIC])("%s: keeps every point out of the bars, from any side", (id) => {
    for (let degrees = 0; degrees < 360; degrees += 15) {
      const way = (degrees * Math.PI) / 180;
      const casterFeet = { x: 300 - 40 * Math.cos(way), y: 300 - 40 * Math.sin(way) };
      const at = aimed(
        { knocked: true, damage: 4 },
        { casterFeet, caster: { x: casterFeet.x, y: casterFeet.y - 21 } },
      );
      const ink = landed(id, 0.16, at).flatMap(inkOf);
      const over = ink.filter((p) => inBands(p, bandsOf(strike(0.16, at))));
      expect(over, `at ${String(degrees)}`).toEqual([]);
    }
  });
});
