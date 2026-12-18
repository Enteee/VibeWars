import { getSkill, getTrainingScenario } from "@vibewars/game-core";
import { NO_GUILD } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";
import { cueColourOf } from "./body-conditions.js";
import { AIR_CAP, STILL_FLASH } from "./fire-signatures.js";
import { ACTOR_RADIUS, FORM_SCALE } from "./arena-snapshot.js";
import { signatureStrikeOf, type SignatureStrike } from "./combat-feedback.js";
import { onBodyOf, signatureOf, type ImpactArt, type ImpactFrame } from "./skill-signatures.js";
import {
  createLocalConnection,
  NO_PROFESSIONS,
  TICK_SECONDS,
} from "../training/local-connection.js";
import { SELF_ID, setupScenario } from "../training/scenario-setup.js";
import { newCharacter, setProfessions, setRank, setSkill } from "../ui/build-editor.js";
import {
  type Shapes,
  seen,
  hit,
  strike,
  statusOf,
  bodyArt,
  onBody,
  bodyShapes,
  marks,
} from "./signatures/test-support.js";

/** The slice's fourteen, and the hooks the card gives each (#5378). */
const HOOKS = {
  "necromancer.enfeeble": ["cast", "impact"],
  "necromancer.enfeebling-blood": ["cast", "impact"],
  "necromancer.enfeebling-touch": ["impact"],
  "necromancer.weaken-armor": ["cast", "impact"],
  "necromancer.poisoned-heart": ["cast", "impact"],
  "necromancer.envenom-enchantments": ["cast", "impact"],
  "necromancer.suffering": ["cast", "onBody"],
  "necromancer.parasitic-bond": ["cast", "onBody", "impact"],
  "necromancer.weaken-knees": ["cast", "onBody", "impact"],
  "necromancer.defile-flesh": ["cast", "onBody"],
  "necromancer.plague-touch": ["impact"],
  "necromancer.plague-sending": ["cast", "impact"],
  "necromancer.plague-signet": ["impact"],
  "necromancer.feast-of-corruption": ["cast", "impact"],
} as const;
const SLICE = Object.keys(HOOKS) as (keyof typeof HOOKS)[];
/** The rot hexes: worn marks at heights of their own. */
const ROT = [
  "necromancer.suffering",
  "necromancer.parasitic-bond",
  "necromancer.weaken-knees",
  "necromancer.defile-flesh",
];
/** The condition spells, and the condition each clot hands over to. */
const CLOTS = {
  "necromancer.enfeeble": "weakness",
  "necromancer.enfeebling-blood": "weakness",
  "necromancer.weaken-armor": "cracked-armor",
  "necromancer.poisoned-heart": "poison",
} as const;
const IMPACTS = SLICE.filter((id) => (HOOKS[id] as readonly string[]).includes("impact"));
const LEFT = { x: -1, y: 0 };
const RIGHT = { x: 1, y: 0 };
const NO_CASTER = { caster: undefined, casterFeet: undefined };
/** A strike that gave every impact something to play on. */
const FULL_HITS = [
  hit({
    damage: 2,
    removed: 1,
    healed: 1,
    healthLost: 1,
    applied: ["weakness", "poison", "cracked-armor"],
  }),
  hit({ at: { x: 340, y: 300 }, damage: 1, applied: ["poison"] }),
];

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

/** Everything an impact paints over its frames, on both layers. */
function impactShapes(id: string, frames: readonly ReturnType<typeof strike>[]): Shapes {
  const impact = impactOf(id);
  return seen((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  });
}

/** What a hex's look paints over the body besides the leech every Dark hex shares. */
function markOf(id: string, at: Parameters<typeof onBody>[1]): Shapes {
  const leech = seen((painter) =>
    bodyArt("necromancer.blood-bond").paintOver(painter, onBody(12, at)),
  );
  const over = seen((painter) => bodyArt(id).paintOver(painter, onBody(12, at)));
  return over.slice(leech.length);
}

function xsOf(shapes: Shapes): number[] {
  return shapes.flatMap((shape) =>
    shape.name === "fillCircle" || shape.name === "strokeCircle"
      ? [shape.args[0] ?? 0]
      : shape.args.filter((_, index) => index % 2 === 0),
  );
}

function ysOf(shapes: Shapes): number[] {
  return shapes.flatMap((shape) =>
    shape.name === "fillCircle" || shape.name === "strokeCircle"
      ? [shape.args[1] ?? 0]
      : shape.args.filter((_, index) => index % 2 === 1),
  );
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** The colours an impact paints with over its frames, seen. */
function coloursOf(id: string, frames: readonly ReturnType<typeof strike>[]): number[] {
  const impact = impactOf(id);
  return marks((painter) => {
    for (const frame of frames) {
      impact.paintGround(painter, frame);
      impact.paintAir(painter, frame);
    }
  })
    .filter((mark) => mark.alpha > 0.001)
    .map((mark) => mark.colour);
}

describe("Curses, the rot and the conditions (#5378)", () => {
  it.each(SLICE)("%s: is a real skill with exactly the card's hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const signature = signatureOf(id) ?? {};
    const hooks = Object.entries(signature)
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual([...HOOKS[id]].sort());
  });

  describe("the rot hexes", () => {
    it.each(ROT)("%s: wears its mark on the body of its own status", (id) => {
      expect(onBodyOf(statusOf(id))?.skillId).toBe(id);
    });

    it("sets each rot mark at a height of its own: knees, belly, chest, nape", () => {
      const height = (id: string): number => mean(ysOf(markOf(id, { tall: 42 })));
      const knees = height("necromancer.weaken-knees");
      const belly = height("necromancer.suffering");
      const chest = height("necromancer.defile-flesh");
      const nape = height("necromancer.parasitic-bond");
      expect(knees).toBeGreaterThan(belly);
      expect(belly).toBeGreaterThan(chest);
      expect(chest).toBeGreaterThan(nape);
    });

    it("gives each rot mark a look of its own", () => {
      const looks = ROT.map((id) => JSON.stringify(markOf(id, {})));
      expect(new Set(looks).size).toBe(ROT.length);
    });

    it.each(ROT)("%s: draws while it holds, nothing once it ends", (id) => {
      const art = bodyArt(id);
      for (const clock of [10, 11.3, 15.9]) {
        expect(bodyShapes(art, onBody(clock)).length, String(clock)).toBeGreaterThan(0);
      }
      expect(bodyShapes(art, onBody(16))).toEqual([]);
    });

    it.each(ROT)("%s: holds one still frame under reduced motion", (id) => {
      const still = (clock: number): Shapes =>
        bodyShapes(bodyArt(id), onBody(clock, { reducedMotion: true }));
      expect(still(10.5).length).toBeGreaterThan(0);
      expect(still(10.5)).toEqual(still(14.2));
    });

    it("weeps a bead from Suffering's lowest sore on the match clock, and not under reduced motion", () => {
      const sores = (clock: number, reducedMotion = false) =>
        markOf("necromancer.suffering", { clock, reducedMotion });
      expect(sores(12.2)).not.toEqual(sores(12.9));
      expect(markOf("necromancer.suffering", { reducedMotion: true }).length).toBeLessThan(
        sores(12.5).length,
      );
    });

    it("swells Parasitic Bond's tick as the hex runs, and lets it go at the end", () => {
      const width = (clock: number): number => {
        const xs = xsOf(
          seen((painter) =>
            bodyArt("necromancer.parasitic-bond").paintOver(painter, onBody(clock)),
          ),
        );
        return Math.max(...xs) - Math.min(...xs);
      };
      expect(width(15.5)).toBeGreaterThan(width(10.7));
      const end = bodyArt("necromancer.parasitic-bond").end;
      const at = (t: number): Shapes => seen((painter) => end?.paint(painter, onBody(15), t));
      expect(at(0.2).length).toBeGreaterThan(0);
      expect(at(0.2)).not.toEqual(at(0.6));
      expect(at(1)).toEqual([]);
    });

    it.each(ROT)("%s: paints inside its bounds, on a body of any size", (id) => {
      const art = bodyArt(id);
      for (const radius of [14, 14 * FORM_SCALE]) {
        for (const tall of [radius, 3 * radius]) {
          const box = art.bounds(200, 300, tall, radius);
          for (const facing of [LEFT, RIGHT]) {
            for (const clock of [10, 10.2, 12.5, 15.5]) {
              const frame = onBody(clock, { radius, tall, facing });
              const shapes = [
                ...bodyShapes(art, frame),
                ...seen((painter) => art.end?.paint(painter, frame, 0.5)),
              ];
              const xs = xsOf(shapes);
              const ys = ysOf(shapes);
              expect(Math.min(...xs)).toBeGreaterThanOrEqual(box.left);
              expect(Math.max(...xs)).toBeLessThanOrEqual(box.right);
              expect(Math.min(...ys)).toBeGreaterThanOrEqual(box.top);
              expect(Math.max(...ys)).toBeLessThanOrEqual(box.bottom);
            }
          }
        }
      }
    });

    it.each(ROT)("%s: keeps inside r+6, clear of the health bar", (id) => {
      for (const tall of [14, 42]) {
        for (const facing of [LEFT, RIGHT]) {
          const frame = onBody(12, { radius: 14, tall, facing });
          for (const shape of bodyShapes(bodyArt(id), frame)) {
            const [cx = 0, cy = 0, round = 0] = shape.args;
            const circle = shape.name === "fillCircle" || shape.name === "strokeCircle";
            const xs = circle
              ? [cx - round, cx + round]
              : shape.args.filter((_, index) => index % 2 === 0);
            const ys = circle ? [cy - round] : shape.args.filter((_, index) => index % 2 === 1);
            const what = `${id} tall ${String(tall)} ${shape.name}`;
            expect(Math.min(...ys), what).toBeGreaterThanOrEqual(300 - tall - 6);
            expect(Math.min(...xs), what).toBeGreaterThanOrEqual(200 - 14 - 6);
            expect(Math.max(...xs), what).toBeLessThanOrEqual(200 + 14 + 6);
          }
        }
      }
    });
  });

  describe("the clot", () => {
    it.each(Object.entries(CLOTS))(
      "%s: clots only a body given %s, its motes in the cue's colour",
      (id, status) => {
        const frames = [strike(0.3, { hits: [hit({ applied: [status] })], ...NO_CASTER })];
        expect(impactShapes(id, frames).length).toBeGreaterThan(0);
        expect(coloursOf(id, frames)).toContain(cueColourOf(status));
        // Refused or immune: no `status-applied`, no clot.
        const refused = impactShapes(id, [
          strike(0.3, { hits: [hit({ damage: 0 })], ...NO_CASTER }),
        ]);
        expect(refused).toEqual([]);
      },
    );

    it("puts the Weakness clot on the striking hand, which flips with the facing", () => {
      const at = (facing: typeof LEFT): number =>
        mean(
          xsOf(
            impactShapes("necromancer.enfeeble", [
              strike(0.3, { hits: [hit({ facing, applied: ["weakness"] })] }),
            ]),
          ),
        );
      expect(at(RIGHT)).toBeGreaterThan(300);
      expect(at(LEFT)).toBeLessThan(300);
    });

    it("collapses in 400 ms, and holds collapsed under reduced motion", () => {
      const id = "necromancer.weaken-armor";
      const at = (age: number, reducedMotion = false) =>
        impactShapes(id, [
          strike(age, { hits: [hit({ applied: ["cracked-armor"] })], reducedMotion }),
        ]);
      expect(at(0.05)).not.toEqual(at(0.2));
      expect(at(0.45)).toEqual([]);
      expect(at(0.05, true)).toEqual(at(0.12, true));
    });

    it("draws Poisoned Heart's heart clot at its caster, who is no hit", () => {
      const id = "necromancer.poisoned-heart";
      const alone = impactShapes(id, [strike(0.2, { hits: [] })]);
      expect(alone.length).toBeGreaterThan(0);
      expect(mean(xsOf(alone))).toBeLessThan(250);
      expect(impactShapes(id, [strike(0.2, { hits: [], ...NO_CASTER })])).toEqual([]);
    });

    it("drops Enfeebling Blood's price into the caster's pool only when the caster paid", () => {
      const id = "necromancer.enfeebling-blood";
      const foe = hit({ applied: ["weakness"] });
      const paid = impactShapes(id, [strike(0.1, { hits: [foe], casterPaid: 50 })]);
      const free = impactShapes(id, [strike(0.1, { hits: [foe] })]);
      expect(paid.length).toBeGreaterThan(free.length);
    });

    it("tears Envenom's ring alone when no Poison landed, and clots too when it did", () => {
      const id = "necromancer.envenom-enchantments";
      expect(impactOf(id).removalHits).toBe(true);
      const tear = impactShapes(id, [strike(0.15, { hits: [hit({ damage: 0, removed: 1 })] })]);
      const both = impactShapes(id, [
        strike(0.15, { hits: [hit({ damage: 0, removed: 1, applied: ["poison"] })] }),
      ]);
      expect(tear.length).toBeGreaterThan(0);
      expect(both.length).toBeGreaterThan(tear.length);
      expect(coloursOf(id, [strike(0.15, { hits: [hit({ damage: 0, removed: 1 })] })])).toContain(
        cueColourOf("poison"),
      );
    });
  });

  describe("the palm and the plague", () => {
    it("presses Enfeebling Touch's palm, and slides the clot to the striking hand", () => {
      const id = "necromancer.enfeebling-touch";
      const touched = hit({ damage: 1, healthLost: 1, applied: ["weakness"] });
      const early = mean(xsOf(impactShapes(id, [strike(0.02, { hits: [touched] })])));
      const late = mean(xsOf(impactShapes(id, [strike(0.3, { hits: [touched] })])));
      expect(late).toBeGreaterThan(early);
    });

    it("runs the thread from the caster to the first plagued body, skipping the caster's hit", () => {
      const id = "necromancer.plague-sending";
      const caster = hit({ at: { x: 200, y: 281 }, damage: 0, removed: 2, healthLost: 1 });
      const target = hit({ damage: 0, applied: ["bleeding", "poison"] });
      const withCaster = impactShapes(id, [strike(0.12, { hits: [caster, target] })]);
      const without = impactShapes(id, [strike(0.12, { hits: [target] })]);
      expect(withCaster).toEqual(without);
      const colours = coloursOf(id, [strike(0.12, { hits: [target] })]);
      expect(colours).toContain(cueColourOf("bleeding"));
      expect(colours).toContain(cueColourOf("poison"));
    });

    it("forks Plague Sending on from the target to each copy, and not with none", () => {
      const id = "necromancer.plague-sending";
      const target = hit({ damage: 0, applied: ["bleeding"] });
      const copy = hit({ at: { x: 340, y: 300 }, damage: 0, applied: ["bleeding"] });
      const forked = impactShapes(id, [strike(0.3, { hits: [target, copy] })]);
      const alone = impactShapes(id, [strike(0.3, { hits: [target] })]);
      expect(forked.length).toBeGreaterThan(alone.length);
      expect(Math.max(...xsOf(forked))).toBeGreaterThan(330);
    });

    it("draws Plague Signet on the pale line, not the smoke, with the same motes", () => {
      const target = hit({ damage: 0, applied: ["bleeding", "poison"] });
      const signet = impactShapes("necromancer.plague-signet", [strike(0.12, { hits: [target] })]);
      const sending = impactShapes("necromancer.plague-sending", [
        strike(0.12, { hits: [target] }),
      ]);
      expect(signet).not.toEqual(sending);
      const colours = coloursOf("necromancer.plague-signet", [strike(0.12, { hits: [target] })]);
      expect(colours).toContain(0xb9a0d8);
      expect(colours).toContain(cueColourOf("poison"));
    });

    it("plays Plague Touch's palm on the body it touched even when nothing moved", () => {
      const id = "necromancer.plague-touch";
      expect(impactOf(id).emptyTarget).toBe(true);
      const empty = impactShapes(id, [strike(0.1, { hits: [hit({ damage: 0 })] })]);
      const moved = impactShapes(id, [
        strike(0.1, { hits: [hit({ damage: 0, applied: ["bleeding"] })] }),
      ]);
      expect(empty.length).toBeGreaterThan(0);
      expect(moved.length).toBeGreaterThan(empty.length);
    });

    it("stands the thread whole with its motes under reduced motion", () => {
      const id = "necromancer.plague-signet";
      const target = hit({ damage: 0, applied: ["bleeding", "poison"] });
      const at = (age: number) =>
        impactShapes(id, [strike(age, { hits: [target], reducedMotion: true })]);
      expect(coloursOf(id, [strike(0.05, { hits: [target], reducedMotion: true })])).toContain(
        cueColourOf("poison"),
      );
      expect(at(0.05)).toEqual(at(0.1));
    });
  });

  describe("the triggers", () => {
    it.each(IMPACTS)("%s: paints nothing for a marked-only hit", (id) => {
      const frames = [0, 0.1, 0.3].map((age) =>
        strike(age, { hits: [hit({ damage: 0, marked: true })], ...NO_CASTER }),
      );
      // Plague Touch's palm plays on the body it touched, whatever moved.
      if (id === "necromancer.plague-touch") {
        return;
      }
      expect(impactShapes(id, frames)).toEqual([]);
    });

    it("plays Parasitic Bond's pulse only at a body healed", () => {
      const id = "necromancer.parasitic-bond";
      const caster = hit({ damage: 0, healed: 1, healedFor: 102 });
      expect(impactShapes(id, [strike(0.1, { hits: [caster] })]).length).toBeGreaterThan(0);
      expect(impactShapes(id, [strike(0.1, { hits: [hit({ damage: 0 })] })])).toEqual([]);
    });

    it("snaps Weaken Knees from the knees on a pulse's damage", () => {
      const id = "necromancer.weaken-knees";
      const pulse = impactShapes(id, [strike(0.1)]);
      expect(pulse.length).toBeGreaterThan(0);
      expect(Math.max(...ysOf(pulse))).toBeGreaterThan(290);
    });

    it("bites with Feast only on a body it also stole from, and bursts on every one", () => {
      const id = "necromancer.feast-of-corruption";
      const plain = impactShapes(id, [strike(0.2, { hits: [hit({ damage: 1 })] })]);
      const hexed = impactShapes(id, [strike(0.2, { hits: [hit({ damage: 2 })] })]);
      expect(plain.length).toBeGreaterThan(0);
      expect(hexed.length).toBeGreaterThan(plain.length);
      expect(impactShapes(id, [strike(0.2, { hits: [hit({ damage: 2 })], ...NO_CASTER })])).toEqual(
        plain,
      );
    });

    it.each(IMPACTS)("%s: draws inside its strike's or its caster's bounds", (id) => {
      const impact = impactOf(id);
      const hits = [
        hit({
          damage: 2,
          removed: 1,
          healed: 1,
          healthLost: 1,
          applied: ["weakness", "poison", "cracked-armor"],
        }),
        hit({ at: { x: 340, y: 300 }, damage: 1, applied: ["poison"] }),
      ];
      for (const age of [0.05, 0.15, 0.3]) {
        const frame = strike(age, { hits, casterPaid: 20 });
        const boxes = [
          impact.bounds(frame.at.x, frame.at.y, frame.radius),
          ...(impact.casterBounds === undefined || frame.caster === undefined
            ? []
            : [impact.casterBounds(frame.caster)]),
        ];
        const left = Math.min(...boxes.map((box) => box.left));
        const top = Math.min(...boxes.map((box) => box.top));
        const right = Math.max(...boxes.map((box) => box.right));
        const bottom = Math.max(...boxes.map((box) => box.bottom));
        const shapes = impactShapes(id, [frame]);
        expect(Math.min(...xsOf(shapes))).toBeGreaterThanOrEqual(left);
        expect(Math.max(...xsOf(shapes))).toBeLessThanOrEqual(right);
        expect(Math.min(...ysOf(shapes))).toBeGreaterThanOrEqual(top);
        expect(Math.max(...ysOf(shapes))).toBeLessThanOrEqual(bottom);
      }
    });

    it.each(IMPACTS)(
      "%s: draws while it plays, nothing once it has played, nothing over a body past the cap",
      (id) => {
        const impact = impactOf(id);
        const at = { hits: FULL_HITS, casterPaid: 20 };
        expect(impactShapes(id, [strike(0.05, at)]).length).toBeGreaterThan(0);
        const life = impact.life(strike(0, at));
        expect(life).toBeGreaterThan(0);
        expect(life).toBeLessThanOrEqual(10);
        expect(impactShapes(id, [strike(life + 0.01, at)])).toEqual([]);
        const air = (frame: ReturnType<typeof strike>) =>
          seen((painter) => {
            impact.paintAir(painter, frame);
          });
        for (const age of [AIR_CAP, 0.8, 1.5]) {
          expect(air(strike(age, at)), `${id} at ${String(age)} s`).toEqual([]);
        }
        for (const age of [STILL_FLASH, 0.4, 1.5]) {
          const still = strike(age, { ...at, reducedMotion: true });
          expect(air(still), `${id} still at ${String(age)} s`).toEqual([]);
        }
      },
    );
  });
});

/** `skillId`'s strike as the Training Ground reports it: a Necromancer casting it on one dummy, `tall`. */
function trainingStrike(skillId: string, tall: number): ImpactFrame {
  let character = setProfessions(newCharacter("c1"), "necromancer", undefined);
  character = setRank(character, "necromancer.curses", 12);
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
    const landed = signatureStrikeOf(message);
    if (landed !== undefined && landed.hits.length > 0) {
      strikes.push(landed);
    }
  });
  connection.sendIntent({ kind: "use-skill", slot: 0 });
  for (let i = 0; i < 120 && strikes.length === 0; i += 1) {
    connection.advance(TICK_SECONDS);
  }
  const [landed] = strikes;
  if (landed === undefined) {
    throw new Error(`${skillId} landed no strike`);
  }
  const foe = connection.getSnapshot().players.find(({ sessionId }) => sessionId === dummy.id);
  if (foe === undefined) {
    throw new Error(`${dummy.id} is not in the snapshot`);
  }
  // As the arena frames it: an area strike's radius is its area's, a single target's a body's.
  return strike(0.1, {
    at: { x: foe.x, y: foe.y },
    radius: landed.area?.radius ?? ACTOR_RADIUS,
    caster: undefined,
    casterFeet: undefined,
    hits: landed.hits
      .filter(({ id }) => id === dummy.id)
      .map((one) => hit({ ...one, at: { x: foe.x, y: foe.y }, tall })),
  });
}

describe("the rot's clots in the Training Ground (#5378)", () => {
  // QA saw Enfeebling Blood's clot hang ~35 px off its dummy, where Enfeeble's sat on the hand.
  it.each(["necromancer.enfeeble", "necromancer.enfeebling-blood"])(
    "%s: sets the Weakness clot within r+6 of the dummy it hit",
    (id) => {
      for (const tall of [28, 42]) {
        const landed = trainingStrike(id, tall);
        const [foe] = landed.hits;
        expect(foe?.applied).toContain("weakness");
        const xs = xsOf(impactShapes(id, [landed]));
        expect(xs.length).toBeGreaterThan(0);
        for (const x of xs) {
          expect(Math.abs(x - landed.at.x), `${id} tall ${String(tall)}`).toBeLessThanOrEqual(
            ACTOR_RADIUS + 6,
          );
        }
      }
    },
  );
});
