import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ARCANE_MOTE, ARCANE_PINK, ARCANE_PLUM } from "./arcane-vocab.js";
import { signatureOf, type ImpactArt, type ImpactFrame } from "./skill-signatures.js";
import { bodyArt, hit, marks, nearCaster, onBody, strike } from "./signatures/test-support.js";

/** The slice's nine drains (#5445). */
const NINE = [
  "mesmer.power-drain",
  "mesmer.power-leech",
  "mesmer.energy-tap",
  "mesmer.energy-drain",
  "mesmer.ether-feast",
  "mesmer.leech-signet",
  "mesmer.waste-not-want-not",
  "mesmer.tease",
  "mesmer.feedback",
] as const;

const FEAST = 0x7ee787;
const STEEL = 0xe8eef2;

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function painted(id: string, frame: ImpactFrame) {
  const art = impactOf(id);
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** How many mote squares a frame paints: each sheet of a split counts. */
function motes(id: string, frame: ImpactFrame): number {
  return painted(id, frame).filter(
    (mark) => mark.name === "fillPoints" && mark.colour === ARCANE_MOTE,
  ).length;
}

/** A still frame: one beat held, every mote on the thread or the arc. */
function still(at: Partial<ImpactFrame>): ImpactFrame {
  return strike(0.05, { reducedMotion: true, ...at });
}

const drained = hit({ damage: 0, energyLost: 1 });
const cut = hit({ damage: 0, interrupted: true });

describe("Inspiration Magic's energy drains (#5445)", () => {
  it.each(NINE)("%s: is a real skill with its hooks", (id) => {
    expect(getSkill(id), id).toBeDefined();
    const hooks = Object.entries(signatureOf(id) ?? {})
      .filter(([, art]) => art !== undefined)
      .map(([hook]) => hook)
      .sort();
    expect(hooks).toEqual(
      id === "mesmer.power-leech" ? ["cast", "impact", "onBody"] : ["cast", "impact"],
    );
  });

  it("asks for the hits each drain draws, and no other", () => {
    const lossy = NINE.filter((id) => impactOf(id).energyLossHits === true);
    expect(lossy).toEqual([
      "mesmer.power-leech",
      "mesmer.energy-tap",
      "mesmer.energy-drain",
      "mesmer.ether-feast",
      "mesmer.tease",
      "mesmer.feedback",
    ]);
    expect(NINE.filter((id) => impactOf(id).removalHits === true)).toEqual(["mesmer.feedback"]);
    expect(NINE.filter((id) => impactOf(id).emptyTarget === true)).toEqual([
      "mesmer.waste-not-want-not",
    ]);
  });

  it("snaps only on an interrupted hit", () => {
    const pink = (frame: ImpactFrame) =>
      painted("mesmer.power-drain", frame).filter((mark) => mark.colour === ARCANE_PINK).length;
    expect(pink(still({ hits: [cut], energy: true }))).toBeGreaterThan(0);
    expect(painted("mesmer.power-drain", still({ hits: [hit()], energy: true }))).toEqual([]);
  });

  it("pairs Energy Tap's motes and triples Energy Drain's past the midpoint, and splits nothing else", () => {
    // Still: the motes spread the thread's length, the far half split.
    expect(motes("mesmer.energy-tap", still({ hits: [drained] }))).toBe(3 + 3 * 2);
    expect(motes("mesmer.energy-drain", still({ hits: [drained] }))).toBe(4 + 4 * 3);
    expect(motes("mesmer.ether-feast", still({ hits: [drained] }))).toBe(3);
    expect(motes("mesmer.tease", still({ hits: [drained] }))).toBe(4);
    expect(motes("mesmer.power-leech", still({ hits: [drained] }))).toBe(13);
  });

  it("flows twice and thrice the drained motes in with Energy", () => {
    expect(motes("mesmer.energy-tap", still({ hits: [drained], energy: true }))).toBe(9 + 12);
    expect(motes("mesmer.energy-drain", still({ hits: [drained], energy: true }))).toBe(16 + 24);
  });

  it("draws Power Drain's 25 motes only with Energy", () => {
    expect(motes("mesmer.power-drain", still({ hits: [cut], energy: true }))).toBe(25 + 25);
    expect(motes("mesmer.power-drain", still({ hits: [cut], energy: false }))).toBe(0);
  });

  it("gives Leech Signet's cut swing the steel arc and no motes", () => {
    const swing = still({ hits: [cut], energy: false });
    expect(motes("mesmer.leech-signet", swing)).toBe(0);
    expect(painted("mesmer.leech-signet", swing).some((mark) => mark.colour === STEEL)).toBe(true);
    expect(motes("mesmer.leech-signet", still({ hits: [cut], energy: true }))).toBe(13 + 13);
  });

  it("draws nothing for Waste Not without Energy, twelve formed and twelve in with it", () => {
    const empty = hit({ damage: 0 });
    expect(painted("mesmer.waste-not-want-not", still({ hits: [empty] }))).toEqual([]);
    expect(motes("mesmer.waste-not-want-not", still({ hits: [empty], energy: true }))).toBe(24);
  });

  it("lands Ether Feast's green at the healed hit's chest", () => {
    const fed = hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1, healedFor: 56 });
    const frame = still({ hits: [fed, drained] });
    const greens = painted("mesmer.ether-feast", frame).filter((mark) => mark.colour === FEAST);
    expect(greens.length).toBeGreaterThan(0);
    const chest = { x: 200, y: 281 - fed.tall * 0.5 };
    const flash = greens.filter((mark) => mark.width >= 4);
    expect(flash.length).toBe(1);
    const [left, right, top, bottom] = flash[0]?.points ?? [];
    expect(((left?.x ?? 0) + (right?.x ?? 0)) / 2).toBeCloseTo(chest.x);
    expect(((top?.y ?? 0) + (bottom?.y ?? 0)) / 2).toBeCloseTo(chest.y);
    // No heal, no feast.
    const dry = painted("mesmer.ether-feast", still({ hits: [drained] }));
    expect(dry.some((mark) => mark.colour === FEAST)).toBe(false);
  });

  it("draws one Tease thread per hit and four motes per drained one", () => {
    const hits = [
      hit({ at: { x: 300, y: 300 }, damage: 0, interrupted: true, energyLost: 1 }),
      hit({ at: { x: 360, y: 320 }, damage: 0, energyLost: 1 }),
      hit({ at: { x: 250, y: 340 }, damage: 0, energyLost: 1 }),
    ];
    const frame = still({ hits });
    const threads = painted("mesmer.tease", frame).filter(
      (mark) => mark.name === "strokePoints" && mark.colour === ARCANE_PLUM && mark.width === 1.6,
    );
    expect(threads.length).toBe(3);
    expect(motes("mesmer.tease", frame)).toBe(12);
    expect(motes("mesmer.tease", { ...frame, energy: true })).toBe(12 + 12);
  });

  it("draws nothing of Feedback at the caster", () => {
    const frame = still({ hits: [hit({ damage: 0, removed: 1, energyLost: 1 })], energy: true });
    const hand = frame.caster ?? { x: 0, y: 0 };
    const points = painted("mesmer.feedback", frame).flatMap((mark) => mark.points);
    expect(points.length).toBeGreaterThan(0);
    expect(points.every((point) => Math.hypot(point.x - hand.x, point.y - hand.y) > 40)).toBe(true);
    expect(motes("mesmer.feedback", frame)).toBe(9);
  });

  it("forms Power Leech's pane on the marked hit and steals on an unmarked drained one only", () => {
    const formed = painted(
      "mesmer.power-leech",
      still({ hits: [hit({ damage: 0, marked: true })] }),
    );
    expect(formed.length).toBeGreaterThan(0);
    expect(motes("mesmer.power-leech", still({ hits: [hit({ damage: 0, marked: true })] }))).toBe(
      0,
    );
    expect(painted("mesmer.power-leech", still({ hits: [hit({ damage: 0 })] }))).toEqual([]);
    expect(motes("mesmer.power-leech", still({ hits: [drained], energy: true }))).toBe(13 + 13);
    // Worn: the pane, gold-edged; then the dissolve.
    const art = bodyArt("mesmer.power-leech");
    expect(art.end).toBeDefined();
    const worn = marks((painter) => art.paintOver(painter, onBody(12)));
    expect(worn.length).toBeGreaterThan(0);
  });

  it.each(NINE)(
    "%s: draws while it plays on the hits it answers, nothing once it has played",
    (id) => {
      const answered: Record<(typeof NINE)[number], Partial<ImpactFrame>> = {
        "mesmer.power-drain": { hits: [cut], energy: true },
        "mesmer.power-leech": { hits: [drained] },
        "mesmer.energy-tap": { hits: [drained], energy: true },
        "mesmer.energy-drain": { hits: [drained], energy: true },
        "mesmer.ether-feast": { hits: [drained] },
        "mesmer.leech-signet": { hits: [cut], energy: true },
        "mesmer.waste-not-want-not": { hits: [hit({ damage: 0 })], energy: true },
        "mesmer.tease": { hits: [cut, drained], energy: true },
        "mesmer.feedback": { hits: [hit({ damage: 0, removed: 1, energyLost: 1 })] },
      };
      const life = impactOf(id).life(strike(0, answered[id]));
      expect(life).toBeGreaterThan(0);
      expect(life).toBeLessThanOrEqual(10);
      expect(painted(id, strike(0.05, answered[id])).length).toBeGreaterThan(0);
      expect(painted(id, strike(life + 0.01, answered[id]))).toEqual([]);
    },
  );

  it("bounds what each draws round the caster's hand", () => {
    const frames: Record<string, readonly ImpactFrame[]> = {
      "mesmer.power-drain": [strike(0.4, { hits: [cut], energy: true })],
      "mesmer.power-leech": [strike(0.4, { hits: [drained], energy: true })],
      "mesmer.energy-tap": [strike(0.4, { hits: [drained], energy: true })],
      "mesmer.energy-drain": [strike(0.4, { hits: [drained], energy: true })],
      "mesmer.ether-feast": [
        strike(0.4, {
          hits: [hit({ at: { x: 200, y: 281 }, damage: 0, healed: 1 }), drained],
        }),
      ],
      "mesmer.leech-signet": [strike(0.4, { hits: [cut], energy: true })],
      "mesmer.waste-not-want-not": [strike(0.4, { hits: [hit({ damage: 0 })], energy: true })],
      "mesmer.tease": [strike(0.4, { hits: [cut, drained], energy: true })],
    };
    for (const [id, list] of Object.entries(frames)) {
      for (const frame of list) {
        for (const age of [0.05, 0.25, 0.35, 0.45, 0.55]) {
          const { near, outside } = nearCaster(impactOf(id), { ...frame, age }, 40);
          expect(near, id).toBeGreaterThan(0);
          expect(outside, id).toEqual([]);
        }
      }
    }
    expect("casterBounds" in impactOf("mesmer.feedback")).toBe(false);
  });

  it("keeps everything under r+8 over the foe's and the caster's bodies", () => {
    const tall = 28;
    const casterTop = 281 - (281 - 260) / 0.75;
    for (const id of NINE) {
      for (const foeTall of [14, tall]) {
        const foe = hit({
          tall: foeTall,
          damage: 0,
          energyLost: 1,
          interrupted: id !== "mesmer.energy-tap",
          removed: 1,
          marked: false,
        });
        for (const age of [0.05, 0.15, 0.25, 0.35, 0.45, 0.55]) {
          for (const reducedMotion of [false, true]) {
            const frame = strike(age, { hits: [foe], energy: true, reducedMotion });
            for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
              if (Math.abs(point.x - foe.at.x) <= 12) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(
                  foe.at.y - foeTall - 8,
                );
              }
              if (Math.abs(point.x - 200) <= 12) {
                expect(point.y, `${id} ${String(age)}`).toBeGreaterThanOrEqual(casterTop - 8);
              }
            }
          }
        }
      }
    }
  });

  it("holds one frame under reduced motion", () => {
    for (const id of NINE) {
      const hits = [hit({ damage: 0, energyLost: 1, interrupted: true, removed: 1 })];
      const at = (age: number) =>
        painted(id, strike(age, { hits, energy: true, reducedMotion: true }));
      expect(at(0.01), id).toEqual(at(0.1));
    }
  });
});
