import { AREA_IN_THE_AREA, AREA_NEARBY, getTrainingScenario } from "@vibewars/game-core";
import { NO_GUILD } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { headOf } from "./air-strikes.js";
import { ARCANE_PINK } from "./arcane-vocab.js";
import { signatureStrikeOf, type SignatureStrike } from "./combat-feedback.js";
import { STILL_AGE } from "./fire-signatures.js";
import {
  signatureOf,
  type ImpactFrame,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { SATURATED_BLUE } from "./water-strikes.js";
import {
  createLocalConnection,
  NO_PROFESSIONS,
  TICK_SECONDS,
} from "../training/local-connection.js";
import { SELF_ID, setupScenario } from "../training/scenario-setup.js";
import { newCharacter, setProfessions, setRank, setSkill } from "../ui/build-editor.js";
import { fillRecorder, hit, hueOf, recorder, seen, strike } from "./signatures/test-support.js";

const DOMINATION_STRIKES = [
  "mesmer.power-spike",
  "mesmer.shatter-enchantment",
  "mesmer.energy-burn",
  "mesmer.energy-surge",
  "mesmer.cry-of-frustration",
  "mesmer.spiritual-pain",
  "mesmer.unnatural-signet",
  "mesmer.signet-of-disruption",
  "mesmer.signet-of-weariness",
  "mesmer.shatter-hex",
  "mesmer.hex-eater-vortex",
  "mesmer.shatter-delusions",
  "mesmer.aneurysm",
] as const;

function impactOf(id: string): NonNullable<ReturnType<typeof signatureOf>>["impact"] {
  return signatureOf(id)?.impact;
}

/** Every stroke `paint` makes: its colour, and the points or circle it runs through. */
function strokes(paint: (painter: SignaturePainter) => void): { colour: number; xs: number[] }[] {
  const drawn: { colour: number; xs: number[] }[] = [];
  let colour = 0;
  paint({
    ...recorder(),
    lineStyle: (_width: number, at: number) => {
      colour = at;
    },
    lineBetween: (x0: number, _y0: number, x1: number) => {
      drawn.push({ colour, xs: [x0, x1] });
    },
    strokePoints: (points: readonly { x: number }[]) => {
      drawn.push({ colour, xs: points.map((point) => point.x) });
    },
    strokeCircle: (x: number, _y: number, radius: number) => {
      drawn.push({ colour, xs: [x - radius, x + radius] });
    },
  });
  return drawn;
}

/** Splashed foes round the target at 300, 300. */
const SPLASH = [hit(), hit({ at: { x: 340, y: 310 } }), hit({ at: { x: 270, y: 330 } })];

function both(id: string, frame: ImpactFrame) {
  return (painter: SignaturePainter) => {
    impactOf(id)?.paintGround(painter, frame);
    impactOf(id)?.paintAir(painter, frame);
  };
}

describe("Domination Magic's strikes (#5350)", () => {
  it("gives each of the thirteen a look of its own", () => {
    const impacts = DOMINATION_STRIKES.map(impactOf);
    expect(impacts.every((impact) => impact !== undefined)).toBe(true);
    expect(new Set(impacts).size).toBe(impacts.length);
  });

  it.each(DOMINATION_STRIKES)(
    "%s: never fills with the pink, nor a large saturated red or blue",
    (id) => {
      const painter = fillRecorder();
      for (const variant of [{}, { hits: SPLASH }, { hits: [hit({ knocked: true })] }]) {
        for (const age of [0, 0.05, 0.12, 0.2, 0.3, 0.45, 0.58]) {
          for (const reducedMotion of [false, true]) {
            both(id, strike(age, { ...variant, reducedMotion }))(painter);
          }
        }
      }
      expect(painter.fills.length).toBeGreaterThan(0);
      for (const fill of painter.fills) {
        expect(fill.colour, `${id} fills the pink`).not.toBe(ARCANE_PINK);
        if (fill.alpha <= 0.3 || fill.size <= 6) {
          continue;
        }
        const { hue, saturation } = hueOf(fill.colour);
        const blue =
          hue >= SATURATED_BLUE.fromHue &&
          hue <= SATURATED_BLUE.toHue &&
          saturation > SATURATED_BLUE.saturation;
        const red = (hue >= 340 || hue <= 15) && saturation > 0.6;
        expect(
          blue || red,
          `${id} fills ${fill.colour.toString(16)} at ${String(fill.size)} px`,
        ).toBe(false);
      }
    },
  );

  it.each(DOMINATION_STRIKES)("%s: draws nothing for a strike that hit nobody", (id) => {
    expect(seen(both(id, strike(0.1, { hits: [] })))).toEqual([]);
  });

  // The engine cuts a strike off at its life, so a late shatter must have faded by then, not pop.
  it.each(DOMINATION_STRIKES)(
    "%s: has faded by the end of its life, however far it splashed",
    (id) => {
      const far = [
        ...SPLASH,
        hit({ at: { x: 300 + AREA_IN_THE_AREA * 0.4, y: 300 } }),
        hit({ at: { x: 300, y: 300 + AREA_NEARBY + 20 } }),
      ];
      const life = impactOf(id)?.life(strike(0, { hits: far })) ?? 0;
      const shapes = seen(both(id, strike(life - 0.01, { hits: far })));
      expect(Math.max(0, ...shapes.map((shape) => shape.alpha))).toBeLessThan(0.15);
    },
  );

  // The frame cannot tell a summoned body or a bonus packet: nothing keys on a second damage event.
  it.each(DOMINATION_STRIKES)(
    "%s: draws a hit the same however many damage events it took",
    (id) => {
      const drawn = (damage: number) =>
        [0.05, 0.15, 0.3].flatMap((age) =>
          seen(both(id, strike(age, { hits: [hit({ damage })] }))),
        );
      expect(drawn(2)).toEqual(drawn(1));
    },
  );

  it("bursts Energy Surge's ring out to the nearby radius, and Energy Burn has none", () => {
    const widest = (id: string): number =>
      Math.max(
        ...[0.25, 0.35].flatMap((age) =>
          strokes((painter) => impactOf(id)?.paintAir(painter, strike(age))).map(
            ({ xs }) => Math.max(...xs) - Math.min(...xs),
          ),
        ),
      );
    expect(widest("mesmer.energy-surge")).toBeGreaterThan(AREA_NEARBY);
    expect(widest("mesmer.energy-burn")).toBeLessThan(AREA_NEARBY / 2);
  });

  it("draws Signet of Weariness with no pink and no dust: it does no damage", () => {
    const art = impactOf("mesmer.signet-of-weariness");
    for (const age of [0.05, 0.2, 0.4]) {
      const frame = strike(age, { hits: SPLASH });
      expect(
        strokes((painter) => art?.paintAir(painter, frame)).map(({ colour }) => colour),
      ).not.toContain(ARCANE_PINK);
      expect(seen((painter) => art?.paintGround(painter, frame))).toEqual([]);
    }
  });

  it.each(["mesmer.shatter-hex", "mesmer.hex-eater-vortex"])(
    "%s: flies its shards to each other foe and flashes at its head",
    (id) => {
      const other = SPLASH[1] ?? hit();
      const head = headOf(other);
      const flashed = [0.3, 0.35, 0.4, 0.45].some((age) =>
        seen((painter) => impactOf(id)?.paintAir(painter, strike(age, { hits: SPLASH }))).some(
          ({ name, args }) => name === "fillCircle" && args[0] === head.x && args[1] === head.y,
        ),
      );
      expect(flashed).toBe(true);
    },
  );

  it("snaps the foe's cast on Power Spike, and never on Energy Burn", () => {
    const pinkCrosses = (id: string): number =>
      strokes((painter) => impactOf(id)?.paintAir(painter, strike(0.05))).filter(
        ({ colour, xs }) => colour === ARCANE_PINK && xs.length === 2 && xs.every((x) => x < 300),
      ).length;
    expect(pinkCrosses("mesmer.power-spike")).toBeGreaterThan(0);
    expect(pinkCrosses("mesmer.energy-burn")).toBe(0);
  });
});

/** `skillId`'s strike as the Training Ground reports it: a Mesmer casting it on one dummy. */
function trainingStrike(skillId: string): ImpactFrame & { casterAt: Point } {
  let character = setProfessions(newCharacter("c1"), "mesmer", undefined);
  character = setRank(character, "mesmer.domination-magic", 12);
  character = setSkill(character, 0, skillId);
  const ladder = getTrainingScenario("armor-ladder");
  const dummy = ladder?.dummies.find(({ id }) => id === "armor-60");
  if (ladder === undefined || dummy === undefined) {
    throw new Error("armor-ladder has no armor-60");
  }
  const setup = setupScenario({ ...ladder, dummies: [dummy] }, character);
  const connection = createLocalConnection({
    simulation: setup.simulation,
    selfId: SELF_ID,
    map: setup.map,
    nameOf: (id) => id,
    guildOf: () => NO_GUILD,
    professionsOf: () => NO_PROFESSIONS,
  });
  const strikes: SignatureStrike[] = [];
  connection.onCombat((message) => {
    const strike = signatureStrikeOf(message);
    if (strike !== undefined && strike.hits.length > 0) {
      strikes.push(strike);
    }
  });
  // No target: the skill picks the nearest foe, the dummy.
  connection.sendIntent({ kind: "use-skill", slot: 0 });
  for (let i = 0; i < 120 && strikes.length === 0; i += 1) {
    connection.advance(TICK_SECONDS);
  }
  const [landed] = strikes;
  const players = connection.getSnapshot().players;
  const bodyOf = (id: string): Point => {
    const player = players.find(({ sessionId }) => sessionId === id);
    if (player === undefined) {
      throw new Error(`${id} is not in the snapshot`);
    }
    return { x: player.x, y: player.y };
  };
  if (landed === undefined) {
    throw new Error(`${skillId} landed no strike`);
  }
  const casterAt = bodyOf(landed.casterId);
  return {
    ...strike(0, {
      at: bodyOf(dummy.id),
      caster: { x: casterAt.x, y: casterAt.y - 20 },
      casterFeet: casterAt,
      hits: landed.hits.map((one) => hit({ ...one, at: bodyOf(one.id) })),
    }),
    casterAt,
  };
}

describe("Domination Magic's strikes in the Training Ground (#5350)", () => {
  // QA saw Energy Surge draw nothing on its foe: its real events must reach the foe, as Energy Burn's do.
  it.each(["mesmer.energy-surge", "mesmer.energy-burn"])(
    "%s: draws on the dummy it hit, not round its caster",
    (id) => {
      const { casterAt, ...landed } = trainingStrike(id);
      const [foe] = landed.hits;
      expect(landed.hits).toHaveLength(1);
      expect(foe?.at).toEqual(landed.at);
      for (const reducedMotion of [false, true]) {
        for (const age of reducedMotion ? [STILL_AGE] : [0.05, 0.15, 0.3]) {
          const shapes = seen((painter) =>
            impactOf(id)?.paintAir(painter, { ...landed, age, reducedMotion }),
          );
          const near = (at: Point) =>
            shapes.filter(
              ({ args: [x = Infinity, y = Infinity] }) => Math.hypot(x - at.x, y - at.y) < 40,
            );
          expect(near(landed.at).length, `${id} at ${String(age)} s`).toBeGreaterThan(5);
          expect(near(casterAt).length, `${id} round its caster`).toBeLessThan(
            near(landed.at).length,
          );
        }
      }
    },
  );
});
