import { AREA_ADJACENT, AREA_NEARBY, getSkill, type StatusId } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { playsAtCaster } from "./combat-feedback.js";
import { STILL_FLASH, TURN } from "./signature-kit.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import {
  blowOn,
  bodyArt,
  hit,
  inkOf,
  marks,
  onBody,
  strike,
  strikeSent,
  type Mark,
} from "./signatures/test-support.js";
import { STACK_HEIGHT } from "./sprite-stack.js";
import { lineY } from "./steel-vocab.js";
import { CYAN, DEEP_TEAL, ICE, TEAL } from "./water-strikes.js";
import {
  CAP_SECONDS,
  COLD_OUT,
  COLD_SECONDS,
  CRUST_SECONDS,
  MEND_SECONDS,
  POUR_SECONDS,
  SLIVER_SECONDS,
} from "./wind-cold.js";
import {
  ANSWER_SECONDS,
  COLLAR_IN,
  COLLAR_OUT,
  collarOwner,
  END_SECONDS,
  mantleAt,
  RIBBON_SECONDS,
  RIME_WHITE,
} from "./wind-prayers.js";

const COLDS = ["grenths-aura", "grenths-fingers", "rending-aura"] as const;
const WINDS = "winds-of-disenchantment";
const SPELLS = ["mystic-twister", WINDS, "test-of-faith"] as const;
/** The casts that send a ring or arms out to the nearby reach. */
const RINGED = ["grenths-fingers", "rending-aura", WINDS] as const;

const R = ACTOR_RADIUS;
const TALL = STACK_HEIGHT * R;
const HER: Point = { x: 200, y: 300 };
const CHEST = mantleAt({ at: HER, tall: TALL });
const EIGHT = Array.from({ length: 8 }, (_, k) => ({
  x: Math.cos((k / 8) * TURN),
  y: Math.sin((k / 8) * TURN),
}));

const skillOf = (name: string): string => `dervish.${name}`;
const outOf = (from: Point, p: Point): number => Math.hypot(p.x - from.x, p.y - from.y);
const inkPoints = (painted: readonly Mark[]): Point[] => painted.flatMap(inkOf);

function wearing(status: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(12, { statusId: status, worn: [status], at: HER, tall: TALL, ...at });
}
const over = (frame: OnBodyFrame): Mark[] =>
  marks((painter) => {
    bodyArt(skillOf(frame.statusId)).paintOver(painter, frame);
  });
const ended = (frame: OnBodyFrame, t: number): Mark[] =>
  marks((painter) => bodyArt(skillOf(frame.statusId)).end?.paint(painter, frame, t));
/** `status`'s sign alone: Enchanted Haste, which has none, wears the collar. */
const sign = (status: string, at: Partial<OnBodyFrame> = {}): Mark[] =>
  over(wearing(status, { worn: ["enchanted-haste", status], ...at }));

function impactOf(name: string): ImpactArt {
  const art = signatureOf(skillOf(name))?.impact;
  if (art === undefined) {
    throw new Error(`${name} has no impact`);
  }
  return art;
}
/** A foe 60 px east of her, hurt. */
const FOE = hit({ at: { x: HER.x + 60, y: HER.y }, tall: TALL });
const FOE_CHEST = mantleAt(FOE);
/** A strike of hers `age` s old on that foe. */
const sent = (age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  strike(age, {
    at: FOE.at,
    casterFeet: HER,
    caster: { x: HER.x, y: HER.y - 0.75 * TALL },
    hits: [FOE],
    ...at,
  });
const cast = (name: string, age: number, at: Partial<ImpactFrame> = {}): ImpactFrame =>
  sent(
    age,
    name === WINDS ? { casterRemoved: ["onslaught"], ...at } : { casterApplied: [name], ...at },
  );
const ground = (name: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(name).paintGround(painter, frame);
  });
const air = (name: string, frame: ImpactFrame): Mark[] =>
  marks((painter) => {
    impactOf(name).paintAir(painter, frame);
  });
/** The ring's radius in `painted`: its hoop is the only stroked circle round her feet. */
const hoopOf = (painted: readonly Mark[]): number | undefined => {
  const hoop = painted.find(
    ({ name, points }) =>
      name === "strokeCircle" && points.length > 0 && Math.abs(meanOf(points).x - HER.x) < 0.01,
  );
  const first = hoop?.points[0];
  return first === undefined ? undefined : outOf(HER, first);
};
const meanOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
});
const STEEL_SLIVER = 0xc4ccd6;
const has = (painted: readonly Mark[], colour: number): boolean =>
  painted.some((mark) => mark.colour === colour);
const stripped = hit({ ...FOE, damage: 0, removedEnchantments: 1 });
const given = (applied: readonly string[]) => hit({ ...FOE, damage: 0, applied });

describe("the cold worn (I1) (#6021)", () => {
  it("covers its six skills, the three enchantments with an onBody", () => {
    for (const name of [...COLDS, ...SPELLS]) {
      expect(getSkill(skillOf(name))?.profession).toBe("dervish");
      expect(signatureOf(skillOf(name))?.impact, name).toBeDefined();
      expect(signatureOf(skillOf(name))?.onBody !== undefined, name).toBe(
        (COLDS as readonly string[]).includes(name),
      );
    }
  });

  it("wears H's one collar: a cold alone has it, a wind and a cold share it", () => {
    for (const cold of COLDS) {
      expect(collarOwner(["dust-cloak", cold])).toBe(cold);
      expect(over(wearing(cold)).length).toBeGreaterThan(sign(cold).length);
      expect(collarOwner(["enchanted-haste", cold])).toBe("enchanted-haste");
    }
    expect(collarOwner([...COLDS])).toBe("grenths-aura");
  });

  it("hangs five dark fangs inward, four white icicles down the flanks, and two cuts through", () => {
    const fangs = sign("grenths-aura").filter(({ name }) => name === "fillTriangle");
    expect(fangs).toHaveLength(5);
    for (const fang of fangs) {
      expect(fang.colour).toBe(DEEP_TEAL);
      const out = fang.points.map((p) => outOf(CHEST, p));
      expect(Math.max(...out)).toBeLessThan(COLLAR_OUT * R);
      expect(Math.min(...out)).toBeLessThan(COLLAR_IN * R - 2);
    }
    const icicles = sign("grenths-fingers").filter(({ name }) => name === "fillTriangle");
    expect(icicles.map(({ colour }) => colour)).toEqual([0xffffff, 0xffffff, 0xffffff, 0xffffff]);
    expect(icicles.filter(({ points }) => meanOf(points).x < CHEST.x)).toHaveLength(2);
    const cuts = sign("rending-aura").filter(({ name }) => name === "fillPoints");
    expect(cuts).toHaveLength(2);
    for (const cut of cuts) {
      const out = cut.points.map((p) => outOf(CHEST, p));
      expect(Math.min(...out)).toBeLessThan(COLLAR_IN * R);
      expect(Math.max(...out)).toBeGreaterThan(COLLAR_OUT * R);
    }
  });

  it.each(COLDS)("%s keeps its place at eight facings, inside r + 6 and under the bars", (cold) => {
    const still = sign(cold);
    const bars = lineY({ at: HER, tall: TALL });
    for (const facing of EIGHT) {
      expect(sign(cold, { facing })).toEqual(still);
    }
    for (const p of inkPoints(still)) {
      expect(outOf(CHEST, p)).toBeLessThanOrEqual(R + 6);
      expect(p.y).toBeGreaterThan(bars);
    }
  });

  it.each(COLDS)("%s unwinds at its end, and is gone at once when released", (cold) => {
    expect(bodyArt(skillOf(cold)).end?.seconds).toBe(END_SECONDS);
    expect(ended(wearing(cold), 0.4).length).toBeGreaterThan(0);
    expect(ended(wearing(cold, { releasedBy: skillOf(WINDS) }), 0.1)).toEqual([]);
    const still = wearing(cold, { reducedMotion: true });
    expect(ended(still, 0.1)).toEqual(ended(still, 0.9));
  });
});

describe("the cold thrown (I1) (#6021)", () => {
  it("rings Grenth's Aura dark to 40 u with twelve fangs pointing home", () => {
    const ring = ground("grenths-aura", cast("grenths-aura", COLD_OUT));
    expect(hoopOf(ring)).toBeCloseTo(AREA_ADJACENT, 1);
    const fangs = ring.filter(({ name }) => name === "fillTriangle");
    expect(fangs).toHaveLength(12);
    for (const fang of fangs) {
      expect(fang.colour).toBe(DEEP_TEAL);
      expect(Math.min(...fang.points.map((p) => outOf(HER, p)))).toBeCloseTo(AREA_ADJACENT - 7, 1);
    }
  });

  it.each(RINGED)("%s rings ice out to 81 u from her feet, foe or none, over by 400 ms", (name) => {
    const early = hoopOf(ground(name, cast(name, 0.05))) ?? 0;
    expect(early).toBeGreaterThan(R);
    expect(early).toBeLessThan(AREA_NEARBY);
    for (const at of [{}, { hits: [], at: HER }]) {
      const ring = ground(name, cast(name, COLD_OUT, at));
      expect(hoopOf(ring)).toBeCloseTo(AREA_NEARBY, 1);
      expect(ring.some(({ name: kind, colour }) => kind === "fillTriangle" && colour === ICE)).toBe(
        true,
      );
      expect(Math.max(...inkPoints(ring).map((p) => outOf(HER, p)))).toBeGreaterThan(
        AREA_NEARBY + 5,
      );
      expect(ground(name, cast(name, COLD_SECONDS, at))).toEqual([]);
    }
  });

  it("winds the Twister's three arms to 81 u, turning on the way", () => {
    const arms = (age: number): Mark[] =>
      ground("mystic-twister", sent(age, { at: HER, radius: AREA_NEARBY })).filter(
        ({ name }) => name === "fillPoints",
      );
    expect(arms(COLD_OUT)).toHaveLength(3);
    const far = Math.max(...inkPoints(arms(COLD_OUT)).map((p) => outOf(HER, p)));
    expect(far).toBeGreaterThan(AREA_NEARBY - 2);
    expect(far).toBeLessThan(AREA_NEARBY + 8);
    expect(arms(0.1)).not.toEqual(arms(0.15));
    expect(arms(COLD_SECONDS)).toEqual([]);
  });

  it.each(["grenths-fingers", "rending-aura", "mystic-twister", WINDS])(
    "%s lands its shards on the near side at 250 ms, gone at 550, never on her",
    (name) => {
      const ice = (age: number, hits = [FOE]): Mark[] =>
        air(name, cast(name, age, { hits })).filter(
          ({ name: kind, colour }) => kind === "fillTriangle" && colour === ICE,
        );
      expect(ice(COLD_OUT - 0.01)).toEqual([]);
      const landed = ice(COLD_OUT + 0.1);
      expect(landed).toHaveLength(3);
      expect(Math.max(...inkPoints(landed).map(({ x }) => x))).toBeLessThan(FOE_CHEST.x);
      expect(ice(COLD_OUT + ANSWER_SECONDS)).toEqual([]);
      const herself = [hit({ at: HER, marked: true }), hit({ at: HER, healed: 1 })];
      expect(ice(COLD_OUT + 0.1, herself)).toEqual([]);
    },
  );

  it("draws Grenth's thread home from each foe stolen from, on a rider too, never from her", () => {
    const rider = sent(0.2);
    expect(ground("grenths-aura", rider)).toEqual([]);
    const thread = inkPoints(air("grenths-aura", rider)).map(({ x }) => x);
    expect(Math.min(...thread)).toBeLessThan(HER.x + R + 3);
    expect(Math.max(...thread)).toBeGreaterThan(FOE.at.x - R - 1);
    expect(air("grenths-aura", sent(ANSWER_SECONDS))).toEqual([]);
    const herself = hit({ at: HER, tall: TALL, damage: 0, healed: 1 });
    expect(air("grenths-aura", sent(0.2, { hits: [herself] }))).toEqual([]);
  });

  it("lifts the sliver only off a foe that lost an enchantment", () => {
    for (const name of ["rending-aura", "test-of-faith"]) {
      expect(has(air(name, sent(0.1, { hits: [stripped] })), STEEL_SLIVER), name).toBe(true);
      expect(has(air(name, sent(0.1)), STEEL_SLIVER), name).toBe(false);
      expect(air(name, sent(SLIVER_SECONDS, { hits: [stripped] })), name).toEqual([]);
    }
    const winds = (age: number, hits = [stripped]): boolean =>
      has(air(WINDS, cast(WINDS, age, { hits })), STEEL_SLIVER);
    expect(winds(COLD_OUT - 0.01)).toBe(false);
    expect(winds(COLD_OUT + 0.1)).toBe(true);
    expect(winds(COLD_OUT + 0.1, [FOE])).toBe(false);
  });

  it("fans Test of Faith's five shards, and caps the brow of a bare foe alone", () => {
    const bare = hit({ ...FOE, applied: ["dazed"] });
    const fan = air("test-of-faith", sent(0.1)).filter(
      ({ name, colour }) => name === "fillTriangle" && colour === ICE,
    );
    expect(fan).toHaveLength(5);
    const caps = (hits: ImpactFrame["hits"], age = 0.1): Mark[] =>
      air("test-of-faith", sent(age, { hits })).filter(
        ({ name, colour }) => name === "fillPoints" && (colour === ICE || colour === TEAL),
      );
    expect(caps([bare])).toHaveLength(2);
    expect(caps([bare], 0.35)).toHaveLength(2);
    expect(caps([bare], CAP_SECONDS)).toEqual([]);
    expect(caps([FOE])).toEqual([]);
    expect(caps([hit({ ...bare, removedEnchantments: 1 })])).toEqual([]);
  });

  it("puffs at her feet when Winds had nothing to spend, and else throws grains and the ring", () => {
    const puff = sent(0.1, { at: HER, hits: [] });
    expect(hoopOf(ground(WINDS, puff))).toBeUndefined();
    const drawn = inkPoints(ground(WINDS, puff));
    expect(drawn.length).toBeGreaterThan(0);
    for (const p of drawn) {
      expect(outOf(HER, p)).toBeLessThan(2.5 * R);
    }
    expect(air(WINDS, puff)).toEqual([]);
    expect(ground(WINDS, sent(COLD_SECONDS, { hits: [] }))).toEqual([]);
    expect(air(WINDS, cast(WINDS, 0.1, { hits: [] })).length).toBeGreaterThan(0);
  });

  it("hands one mote over for each condition at Grenth's Fingers' end, on a ribbon", () => {
    const motes = (applied: readonly string[], at: Partial<ImpactFrame> = {}): Mark[] =>
      air(
        "grenths-fingers",
        sent(0.12, { casterRemoved: [...applied], hits: [given(applied)], ...at }),
      ).filter(({ name, colour }) => name === "fillCircle" && colour === DEEP_TEAL);
    expect(motes(["poison"])).toHaveLength(1);
    expect(motes(["poison", "bleeding"])).toHaveLength(2);
    expect(motes(["poison"], { age: RIBBON_SECONDS })).toEqual([]);
    const still = motes(["poison", "bleeding"], { reducedMotion: true });
    expect(still).toHaveLength(2);
    for (const mote of still) {
      expect(outOf(FOE_CHEST, meanOf(mote.points))).toBeCloseTo(R, 0);
    }
  });

  it("splits the near rim twice where Rending Aura's end cracked armor, for 300 ms", () => {
    const gashes = (age: number, applied: readonly string[]): Mark[] =>
      air("rending-aura", sent(age, { hits: [given(applied)] })).filter(
        ({ name, colour }) => name === "fillPoints" && colour === DEEP_TEAL,
      );
    expect(gashes(0.05, ["cracked-armor"])).toHaveLength(2);
    expect(gashes(0.2, ["cracked-armor"])).toHaveLength(2);
    expect(gashes(ANSWER_SECONDS, ["cracked-armor"])).toEqual([]);
    expect(gashes(0.05, ["weakness"])).toEqual([]);
    expect(ground("rending-aura", sent(0.05, { hits: [given(["cracked-armor"])] }))).toEqual([]);
  });

  it("stands whole and still for the still flash under reduced motion", () => {
    for (const name of [...RINGED, "mystic-twister"]) {
      const still = (age: number): Mark[] => ground(name, cast(name, age, { reducedMotion: true }));
      expect(still(0)).toEqual(still(0.14));
      expect(Math.max(...inkPoints(still(0)).map((p) => outOf(HER, p)))).toBeGreaterThan(
        AREA_NEARBY - 2,
      );
      expect(still(STILL_FLASH)).toEqual([]);
      const landed = (age: number): Mark[] => air(name, cast(name, age, { reducedMotion: true }));
      expect(landed(0).length).toBeGreaterThan(0);
      expect(landed(0)).toEqual(landed(0.14));
    }
  });

  it("keeps all it paints inside its boxes, whether it is placed at her or at the foe", () => {
    const far = hit({ at: { x: HER.x + 90, y: HER.y }, tall: TALL, applied: ["cracked-armor"] });
    for (const name of [...COLDS, ...SPELLS]) {
      const foe = name === "grenths-aura" || name === "test-of-faith" ? FOE : far;
      for (const at of [HER, foe.at]) {
        const box = impactOf(name).bounds(at.x, at.y, AREA_NEARBY);
        for (const age of [0, 0.14, COLD_OUT, 0.35]) {
          const frame = cast(name, age, { at, hits: [foe] });
          const outside = inkPoints([...ground(name, frame), ...air(name, frame)]).filter(
            ({ x, y }) => x < box.left || x > box.right || y < box.top || y > box.bottom,
          );
          expect(outside, name).toEqual([]);
        }
      }
    }
  });
});

describe("what the cold takes (I1) (#6021)", () => {
  type Events = CombatMessage["events"];
  const put = (targetId: string, statusId: StatusId): Events[number] => ({
    kind: "status-applied",
    targetId,
    statusId,
    durationSeconds: 8,
  });
  const lost = (targetId: string, statusId: StatusId): Events[number] => ({
    kind: "status-removed",
    targetId,
    statusId,
  });
  const takes = (name: string, events: Events): boolean =>
    strikeSent(skillOf(name), events) !== undefined;

  it("takes each cold's cast, and the answers and ends that are its own", () => {
    for (const cold of COLDS) {
      expect(takes(cold, [put("me", cold)]), cold).toBe(true);
    }
    expect(takes("grenths-aura", [blowOn("foe")])).toBe(true);
    expect(takes("grenths-fingers", [lost("me", "poison"), put("foe", "poison")])).toBe(true);
    expect(takes("rending-aura", [lost("foe", "protective-spirit")])).toBe(true);
    expect(takes("rending-aura", [put("foe", "cracked-armor")])).toBe(true);
  });

  it("leaves a message with none of them to the generic marks", () => {
    expect(takes("grenths-aura", [put("foe", "weakness")])).toBe(false);
    expect(takes("grenths-fingers", [put("foe", "weakness")])).toBe(false);
    expect(takes("rending-aura", [put("foe", "weakness")])).toBe(false);
  });

  it("plays Winds at her with nothing to spend, and makes a hit of a strip alone", () => {
    const used: Events[number] = {
      kind: "skill-used",
      casterId: "me",
      skillId: skillOf(WINDS),
      targetId: "me",
    };
    const empty = strikeSent(skillOf(WINDS), [used]);
    expect(empty !== undefined && playsAtCaster(empty, impactOf(WINDS))).toBe(true);
    const strip = strikeSent(skillOf("rending-aura"), [lost("foe", "protective-spirit")]);
    expect(strip?.hits.map(({ removedEnchantments }) => removedEnchantments)).toEqual([1]);
  });

  it("lifts Winds' sliver off the stripped foe, never off her own spent enchantment", () => {
    const winds = (events: Events): ImpactFrame => {
      const strikeOf = strikeSent(skillOf(WINDS), [
        { kind: "skill-used", casterId: "me", skillId: skillOf(WINDS), targetId: "me" },
        lost("me", "onslaught"),
        ...events,
      ]);
      const hits = (strikeOf?.hits ?? []).map(({ id, ...told }) =>
        hit({ ...told, at: id === "me" ? HER : FOE.at, tall: TALL }),
      );
      return cast(WINDS, COLD_OUT + 0.1, { at: HER, hits });
    };
    const slivers = (frame: ImpactFrame): Mark[] =>
      air(WINDS, frame).filter(({ colour }) => colour === STEEL_SLIVER);
    const alone = winds([]);
    expect(alone.hits).toHaveLength(1);
    expect(slivers(alone)).toEqual([]);
    expect(air(WINDS, alone).length).toBeGreaterThan(0);
    expect(hoopOf(ground(WINDS, alone))).toBeDefined();
    expect(slivers(winds([blowOn("foe")]))).toEqual([]);
    const both = winds([lost("foe", "protective-spirit"), blowOn("foe")]);
    expect(both.hits).toHaveLength(2);
    const drawn = slivers(both);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn).toEqual(slivers({ ...both, hits: both.hits.filter(({ at }) => at !== HER) }));
  });
});

describe("the meltwater (I2) (#6022)", () => {
  type Events = CombatMessage["events"];
  const MENDS = ["natural-healing", "mystic-healing", "dwaynas-touch"] as const;
  const PIOUS = "pious-restoration";
  const SIGNET = "signet-of-pious-restraint";
  const ALL = [...MENDS, PIOUS, SIGNET] as const;
  const mended = hit({ ...FOE, damage: 0, healed: 1, healedFor: 60 });
  const herself = hit({ ...mended, at: HER });
  const cuffed = given(["crippled"]);
  const hurt = (name: string, age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
    air(name, sent(age, { hits: [mended], ...at }));
  /** The white wave on the water, under whose middle the line stands; the crust's white is ice. */
  const waveOf = (painted: readonly Mark[]): Mark | undefined =>
    painted.find(({ name, colour }) => name === "strokePoints" && colour === RIME_WHITE);
  /** How high the water stands over the chest, shares of r. */
  const lineOf = (painted: readonly Mark[]): number => {
    const wave = waveOf(painted);
    return wave === undefined ? Number.NaN : (FOE_CHEST.y - meanOf(wave.points).y) / R;
  };
  const heal = (targetId: string): Events[number] => ({ kind: "heal", targetId, amount: 60 });
  const lost = (targetId: string, statusId: StatusId): Events[number] => ({
    kind: "status-removed",
    targetId,
    statusId,
  });
  const put = (targetId: string, statusId: StatusId): Events[number] => ({
    kind: "status-applied",
    targetId,
    statusId,
    durationSeconds: 8,
  });

  it("covers its five skills, none of them worn", () => {
    for (const name of ALL) {
      expect(getSkill(skillOf(name))?.profession).toBe("dervish");
      expect(signatureOf(skillOf(name))?.impact, name).toBeDefined();
      expect(signatureOf(skillOf(name))?.onBody, name).toBeUndefined();
    }
  });

  it("fills from the feet to over the chest in 200 ms, holds, and drains by 600 ms", () => {
    for (const name of ["natural-healing", "dwaynas-touch", PIOUS]) {
      const line = (age: number): number => lineOf(hurt(name, age));
      expect(line(0.02), name).toBeLessThan(-0.7);
      expect(line(0.1), name).toBeLessThan(line(0.15));
      for (const age of [0.2, 0.3, 0.4]) {
        expect(line(age), name).toBeCloseTo(0.35, 1);
      }
      expect(line(0.5), name).toBeLessThan(0);
      expect(hurt(name, MEND_SECONDS), name).toEqual([]);
    }
  });

  it("fills to the waist for Mystic Healing, over two ripples on the ground to 600 ms", () => {
    expect(lineOf(hurt("mystic-healing", 0.3))).toBeCloseTo(0, 1);
    const rings = (age: number, hits = [mended]): Mark[] =>
      ground("mystic-healing", sent(age, { hits })).filter(({ colour }) => colour === TEAL);
    const wide = rings(0.3).map(({ points }) => Math.max(...points.map((p) => p.x - FOE.at.x)));
    expect(wide).toHaveLength(2);
    expect(wide[0]).toBeCloseTo(1.7 * R, 0);
    expect(wide[1]).toBeCloseTo(1.3 * R, 0);
    expect(rings(MEND_SECONDS - 0.01)).toHaveLength(2);
    expect(rings(MEND_SECONDS)).toEqual([]);
    // One pair under each body healed, none under the bare one.
    expect(rings(0.3, [mended, herself, hit({ ...FOE, damage: 0 })])).toHaveLength(4);
    expect(ground("natural-healing", sent(0.3, { hits: [mended] }))).toEqual([]);
  });

  it("never tells the amount by the line", () => {
    for (const name of [...MENDS, PIOUS]) {
      const more = hit({ ...mended, healedFor: 200 });
      expect(hurt(name, 0.3, { hits: [more] }), name).toEqual(hurt(name, 0.3));
    }
  });

  it("crusts the feet for the first 100 ms alone", () => {
    const icicles = (age: number): number =>
      hurt("natural-healing", age).filter(({ name }) => name === "fillTriangle").length;
    expect(icicles(0)).toBeGreaterThanOrEqual(5);
    expect(icicles(CRUST_SECONDS - 0.01)).toBe(icicles(0));
    expect(icicles(CRUST_SECONDS)).toBe(0);
  });

  it("pours from Dwayna's hand to the ally's near shoulder for 150 ms, her own body dry", () => {
    const only = (age: number, at: Partial<ImpactFrame> = {}): Mark[] =>
      hurt("dwaynas-touch", age, at).slice(hurt("natural-healing", age, at).length);
    const hand = { x: HER.x, y: HER.y - 0.75 * TALL };
    const pour = inkPoints(only(0.14));
    expect(Math.min(...pour.map((p) => outOf(hand, p)))).toBeLessThan(6);
    const shoulder = { x: FOE_CHEST.x - 0.8 * R, y: FOE_CHEST.y };
    expect(Math.min(...pour.map((p) => outOf(shoulder, p)))).toBeLessThan(6);
    expect(Math.max(...pour.map((p) => p.x))).toBeLessThan(FOE_CHEST.x);
    expect(only(POUR_SECONDS)).toEqual([]);
    // Her water would stand round her chest: past the pour nothing is near her.
    const near = inkPoints(hurt("dwaynas-touch", 0.3)).filter((p) => outOf(CHEST, p) < 2 * R);
    expect(near).toEqual([]);
    // On herself the water rises alone, with no pour.
    expect(only(0.1, { at: HER, hits: [herself] })).toEqual([]);
  });

  it("spends Pious Restoration's grains, and washes the hex off only when one went", () => {
    const pious = (at: Partial<ImpactFrame>, age = 0.14): Mark[] =>
      air(PIOUS, sent(age, { at: HER, ...at }));
    const dry = hit({ ...herself, healed: 0, healedFor: 0 });
    const washed = hit({ ...dry, removedHexes: 1 });
    const casterRemoved = ["dust-cloak"];
    expect(pious({ hits: [dry] })).toEqual([]);
    const water = pious({ hits: [herself] });
    const grains = pious({ hits: [dry], casterRemoved });
    const drop = pious({ hits: [washed] });
    expect(waveOf(water)).toBeDefined();
    expect(grains.length).toBeGreaterThan(0);
    expect(waveOf(grains)).toBeUndefined();
    // At full Health the grains and the drop still show.
    expect(pious({ hits: [washed], casterRemoved })).toHaveLength(grains.length + drop.length);
    // The drop runs down off the hip and is gone at 300 ms.
    const low = (age: number): number =>
      Math.max(...inkPoints(pious({ hits: [washed] }, age)).map((p) => p.y));
    expect(low(0.2)).toBeGreaterThan(low(0.05));
    expect(pious({ hits: [washed] }, ANSWER_SECONDS)).toEqual([]);
  });

  it("shuts the signet's cuff on a crippled foe alone, and plays the grains at her with none", () => {
    const signet = (hits: readonly ReturnType<typeof hit>[], age: number, spent: string[] = []) =>
      air(SIGNET, sent(age, { hits, casterRemoved: spent }));
    const cuff = signet([cuffed], 0.2);
    expect(cuff.length).toBeGreaterThan(0);
    for (const p of inkPoints(cuff)) {
      expect(outOf(FOE.at, p)).toBeLessThan(R);
    }
    expect(signet([cuffed], ANSWER_SECONDS)).toEqual([]);
    expect(signet([given(["weakness"])], 0.2)).toEqual([]);
    const alone = strikeSent(skillOf(SIGNET), [lost("me", "dust-cloak")]);
    expect(alone?.hits).toEqual([]);
    expect(alone !== undefined && playsAtCaster(alone, impactOf(SIGNET))).toBe(true);
    const grains = signet([], 0.1, ["dust-cloak"]);
    expect(grains.length).toBeGreaterThan(0);
    expect(inkPoints(grains).every((p) => outOf(HER, p) < 3 * R)).toBe(true);
  });

  it("takes a heal, a washed hex, a crippled foe or a spend, each its own", () => {
    const takes = (name: string, events: Events): boolean =>
      strikeSent(skillOf(name), events) !== undefined;
    for (const name of MENDS) {
      expect(takes(name, [heal("ally")]), name).toBe(true);
      expect(takes(name, [put("ally", "weakness")]), name).toBe(false);
    }
    expect(takes(PIOUS, [heal("me")])).toBe(true);
    expect(takes(PIOUS, [lost("me", "parasitic-bond")])).toBe(true);
    expect(takes(PIOUS, [lost("me", "dust-cloak")])).toBe(true);
    expect(takes(PIOUS, [put("me", "weakness")])).toBe(false);
    expect(takes(SIGNET, [put("foe", "crippled")])).toBe(true);
    expect(takes(SIGNET, [lost("me", "dust-cloak")])).toBe(true);
    expect(takes(SIGNET, [put("foe", "weakness")])).toBe(false);
    // A steal is Grenth's Aura's own message: its thread, never this water.
    const steal = strikeSent(skillOf("grenths-aura"), [blowOn("foe"), heal("me")]);
    const hits = (steal?.hits ?? []).map(({ id, ...told }) =>
      hit({ ...told, at: id === "me" ? HER : FOE.at, tall: TALL }),
    );
    expect(has(air("grenths-aura", sent(0.1, { hits })), CYAN)).toBe(false);
  });

  it("holds one still for the still flash under reduced motion, the ripples to 600 ms", () => {
    const reducedMotion = true;
    const stills: readonly (readonly [string, Partial<ImpactFrame>])[] = [
      ...MENDS.map((name) => [name, { hits: [mended] }] as const),
      [PIOUS, { hits: [hit({ ...mended, removedHexes: 1 })] }],
      [SIGNET, { hits: [cuffed] }],
    ];
    for (const [name, at] of stills) {
      const still = (age: number): Mark[] => air(name, sent(age, { ...at, reducedMotion }));
      expect(still(0).length, name).toBeGreaterThan(0);
      expect(still(0), name).toEqual(still(0.14));
      expect(still(STILL_FLASH), name).toEqual([]);
    }
    expect(lineOf(hurt("natural-healing", 0, { reducedMotion }))).toBeCloseTo(0.35, 1);
    const ripples = (age: number): Mark[] =>
      ground("mystic-healing", sent(age, { hits: [mended], reducedMotion }));
    expect(ripples(0)).toEqual(ripples(MEND_SECONDS - 0.01));
    expect(ripples(MEND_SECONDS)).toEqual([]);
  });

  it("keeps the water, the drop and the cuff inside the body's box", () => {
    for (const name of ALL) {
      const body = hit({ ...mended, removedHexes: 1, applied: ["crippled"] });
      // The pour starts at her hand, which `casterBounds` holds.
      const caster = name === "dwaynas-touch" ? undefined : HER;
      const box = impactOf(name).bounds(body.at.x, body.at.y, AREA_NEARBY);
      for (const age of [0, 0.05, 0.14, 0.29, 0.59]) {
        const frame = sent(age, { hits: [body], caster });
        const outside = inkPoints([...ground(name, frame), ...air(name, frame)]).filter(
          ({ x, y }) => x < box.left || x > box.right || y < box.top || y > box.bottom,
        );
        expect(outside, name).toEqual([]);
      }
    }
  });
});
