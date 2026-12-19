import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ARCANE_MOTE, ARCANE_PANE, ARCANE_PINK } from "./arcane-vocab.js";
import { onBodyOf, signatureOf, type ImpactArt, type ImpactFrame } from "./skill-signatures.js";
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
import type { OnBodyFrame } from "./skill-signatures.js";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { stackOverheadRise } from "./sprite-stack.js";

const ELEMENTS = [
  "mesmer.mantra-of-flame",
  "mesmer.mantra-of-earth",
  "mesmer.mantra-of-frost",
  "mesmer.mantra-of-lightning",
] as const;

const PAYING = [...ELEMENTS, "mesmer.mantra-of-signets"] as const;

const LATCHES = ["mesmer.mantra-of-concentration", "mesmer.mantra-of-resolve"] as const;

const ELEVEN = [
  ...LATCHES,
  ...ELEMENTS,
  "mesmer.mantra-of-signets",
  "mesmer.mantra-of-inscriptions",
  "mesmer.mantra-of-persistence",
  "mesmer.elemental-resistance",
  "mesmer.physical-resistance",
] as const;

const SIGNET = "mesmer.signet-of-humility";
const ILLUSION_HEX = "mesmer.conjure-phantasm";
const SPELL = "mesmer.power-spike";

const FEAST = 0x7ee787;

/** The caster's top in `strike`'s frame: its feet at 281, its hand three quarters up at 260. */
const CASTER_TOP = 281 - (281 - 260) / 0.75;

/**
 * The health bar's bottom over a body of `radius` and `tall` with its feet
 * at `feet`: what a charm stays under (#5479), as `drawHealthBar` places it.
 */
function barBottom(feet: number, radius: number, tall: number): number {
  return feet - radius - stackOverheadRise(radius, tall / radius) - 8;
}

/** The bar's bottom over `strike`'s caster. */
const CASTER_BAR = barBottom(281, ACTOR_RADIUS, 28);

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function air(id: string, frame: ImpactFrame): Mark[] {
  const art = impactOf(id);
  return marks((painter) => {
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

function ended(id: string, frame: OnBodyFrame, t: number): Mark[] {
  const end = bodyArt(id).end;
  if (end === undefined) {
    throw new Error(`${id} has no end`);
  }
  return marks((painter) => {
    end.paint(painter, frame, t);
  });
}

/** Energy motes drawn: their small lilac squares. */
function motes(drawn: readonly Mark[]): number {
  return drawn.filter((mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE).length;
}

/** A break's shards: lilac triangles. */
function shards(drawn: readonly Mark[]): number {
  return drawn.filter((mark) => mark.name === "fillTriangle" && mark.colour === ARCANE_PANE).length;
}

/** The cast message's frame: the Mesmer its own marked hit, no Energy, nothing healed. */
function castMessage(at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(0.35, {
    hits: [hit({ at: { x: 200, y: 281 }, tall: 28, damage: 0, marked: true })],
    energy: false,
    ...at,
  });
}

/** The light's frame: an element mantra's trigger, the Mesmer's gain and no hit. */
function lit(age: number, at: Partial<ImpactFrame> = {}): ImpactFrame {
  return strike(age, { hits: [], energy: true, ...at });
}

describe("the mantras' table (#5461)", () => {
  it.each(ELEVEN)("%s wears the hoop, with no cast art of its own", (id) => {
    const signature = signatureOf(id);
    expect(signature?.onBody).toBeDefined();
    expect(signature?.onBody?.end).toBeDefined();
    expect(signature?.cast).toBeUndefined();
    expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
    expect(signature?.impact !== undefined).toBe((PAYING as readonly string[]).includes(id));
    expect(signature?.impact?.energyOnly === true).toBe(
      (ELEMENTS as readonly string[]).includes(id),
    );
    if (signature?.impact !== undefined) {
      expect(signature.impact.casterBounds !== undefined).toBe(true);
    }
  });

  it("hangs a charm of its own on each hoop", () => {
    const looks = ELEVEN.map((id) => JSON.stringify(worn(id, onBody(12))));
    expect(new Set(looks).size).toBe(ELEVEN.length);
  });

  it("draws the four element mantras alike but for their colours", () => {
    const shape = (id: string): string =>
      JSON.stringify(worn(id, onBody(12)).map(({ colour: _colour, ...rest }) => rest));
    const colours = (id: string): string =>
      JSON.stringify(worn(id, onBody(12)).map((mark) => mark.colour));
    const [flame, ...rest] = ELEMENTS;
    for (const id of rest) {
      if (id === "mesmer.mantra-of-lightning") {
        // The fork is the one line the others draw as a glint.
        continue;
      }
      expect(shape(id)).toBe(shape(flame));
      expect(colours(id)).not.toBe(colours(flame));
    }
    expect(colours("mesmer.mantra-of-lightning")).not.toBe(colours(flame));
  });
});

describe("the mantras' pays (#5461)", () => {
  it.each(PAYING)("%s draws nothing for its cast, the marked Mesmer", (id) => {
    expect(air(id, castMessage())).toEqual([]);
    expect(air(id, castMessage({ reducedMotion: true }))).toEqual([]);
  });

  it.each(ELEMENTS)(
    "%s lights only with energy: two motes from the hoop's top into the head",
    (id) => {
      expect(air(id, lit(0.4, { energy: false }))).toEqual([]);
      const drawn = air(id, lit(0.4));
      expect(motes(drawn)).toBe(2);
      for (const mark of drawn.filter((each) => each.colour === ARCANE_MOTE)) {
        for (const point of mark.points) {
          expect(Math.abs(point.x - 200)).toBeLessThan(6);
          expect(point.y).toBeGreaterThanOrEqual(CASTER_BAR);
          expect(point.y).toBeLessThan(CASTER_TOP + 14);
        }
      }
      // Under reduced motion it holds one frame: the motes standing, the lozenge lit.
      expect(air(id, lit(0.1, { reducedMotion: true }))).toEqual(
        air(id, lit(0.02, { reducedMotion: true })),
      );
      expect(motes(air(id, lit(0.1, { reducedMotion: true })))).toBe(2);
    },
  );

  it("feasts Signets' heal into the Mesmer's chest, and only on a heal", () => {
    const id = "mesmer.mantra-of-signets";
    const fed = (healed: number): Mark[] =>
      air(
        id,
        strike(0.4, { hits: [hit({ at: { x: 200, y: 281 }, tall: 28, damage: 0, healed })] }),
      );
    expect(fed(0)).toEqual([]);
    expect(fed(1).some((mark) => mark.colour === FEAST)).toBe(true);
  });

  it.each(PAYING)("%s keeps to its caster's bounds, under the health bar", (id) => {
    const art = impactOf(id);
    for (const age of [0.05, 0.2, 0.35, 0.42, 0.5]) {
      for (const reducedMotion of [false, true]) {
        const frames = [
          lit(age, { reducedMotion }),
          strike(age, {
            reducedMotion,
            hits: [hit({ at: { x: 200, y: 281 }, tall: 28, damage: 0, healed: 1 })],
          }),
        ];
        for (const frame of frames) {
          expect(nearCaster(art, frame, 60).outside).toEqual([]);
          for (const point of air(id, frame).flatMap((mark) => mark.points)) {
            if (Math.abs(point.x - 200) <= 12) {
              expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(CASTER_BAR);
            }
          }
        }
      }
    }
  });
});

describe("the mantras worn (#5461)", () => {
  it("gleams a keeper only while the bearer casts what it keeps", () => {
    expect(getSkill(SIGNET)?.type).toBe("signet");
    expect(getSkill(ILLUSION_HEX)?.type).toBe("hex");
    expect(getSkill(ILLUSION_HEX)?.attributeId).toBe("mesmer.illusion-magic");
    const gleams: Record<string, readonly string[]> = {
      "mesmer.mantra-of-signets": [SIGNET],
      "mesmer.mantra-of-inscriptions": [SIGNET],
      "mesmer.mantra-of-persistence": [ILLUSION_HEX],
    };
    for (const id of ELEVEN) {
      const plain = JSON.stringify(worn(id, onBody(12)));
      for (const cast of [SIGNET, ILLUSION_HEX, SPELL]) {
        const casting = JSON.stringify(
          worn(id, onBody(12, { castSkillId: cast, castProgress: 0.5 })),
        );
        expect(casting !== plain, `${id} casting ${cast}`).toBe(
          gleams[id]?.includes(cast) === true,
        );
      }
    }
  });

  it("tolls Resolve's five motes on a held beat for 250 ms, and no other mantra", () => {
    const held = (clock: number, at = 12): OnBodyFrame =>
      onBody(clock, { guardBeat: { kind: "held", at } });
    for (const id of ELEVEN) {
      const plain = motes(worn(id, onBody(12.1)));
      const tolled = motes(worn(id, held(12.1)));
      expect(tolled - plain, id).toBe(id === "mesmer.mantra-of-resolve" ? 5 : 0);
    }
    const resolve = "mesmer.mantra-of-resolve";
    expect(worn(resolve, held(12.3))).toEqual(worn(resolve, onBody(12.3)));
    expect(worn(resolve, onBody(12.1, { guardBeat: { kind: "blocked", at: 12 } }))).toEqual(
      worn(resolve, onBody(12.1)),
    );
    // Under reduced motion the five stand on the hoop's sides.
    const still = (clock: number): Mark[] =>
      worn(resolve, onBody(clock, { reducedMotion: true, guardBeat: { kind: "held", at: 12 } }));
    expect(still(12.02)).toEqual(still(12.2));
  });

  it.each(ELEVEN)("%s breaks or flares when cut short, and fades when it runs out", (id) => {
    const latch = (LATCHES as readonly string[]).includes(id);
    const early = ended(id, onBody(12), 0.4);
    expect(shards(early) > 0).toBe(latch);
    expect(early.some((mark) => mark.colour === ARCANE_PINK)).toBe(true);
    const ranOut = ended(id, onBody(15.95), 0.4);
    expect(shards(ranOut)).toBe(0);
    expect(ranOut.some((mark) => mark.colour === ARCANE_PINK)).toBe(false);
    expect(ranOut.length).toBeGreaterThan(0);
    // Cut short under reduced motion, it holds its flare frame.
    expect(ended(id, onBody(12, { reducedMotion: true }), 0.1)).toEqual(
      ended(id, onBody(12, { reducedMotion: true }), 0.9),
    );
  });

  it.each(ELEVEN)(
    "%s grows from the top, stands still under reduced motion, and keeps under the health bar",
    (id) => {
      const still = (clock: number): Mark[] => worn(id, onBody(clock, { reducedMotion: true }));
      expect(still(10.05)).toEqual(still(14));
      expect(worn(id, onBody(16))).toEqual([]);
      expect(worn(id, onBody(10.05)).length).toBeLessThan(worn(id, onBody(12)).length);
      for (const tall of [14, 42]) {
        const frames = [
          onBody(12, { tall }),
          onBody(12, { tall, castSkillId: SIGNET, castProgress: 0.5 }),
          onBody(12, { tall, castSkillId: ILLUSION_HEX, castProgress: 0.5 }),
          onBody(12.1, { tall, guardBeat: { kind: "held", at: 12 } }),
        ];
        const drawn = [
          ...frames.flatMap((frame) => worn(id, frame)),
          ...[0.1, 0.4, 0.8].flatMap((t) => ended(id, onBody(12, { tall }), t)),
        ];
        for (const point of drawn.flatMap((mark) => mark.points)) {
          expect(point.y, `${id} ${String(tall)}`).toBeGreaterThanOrEqual(barBottom(300, 14, tall));
        }
      }
    },
  );
});
