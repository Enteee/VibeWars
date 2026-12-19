import { describe, expect, it } from "vitest";
import { ENCHANT_RING_OFFSET } from "./body-rings.js";
import {
  beadsOf,
  boundTo,
  chargeOf,
  creatureTurns,
  eyeBounds,
  eyeOpen,
  eyesAfter,
  gazeBounds,
  MOST_BEADS,
  paintEye,
  paintGaze,
  type CreatureTurn,
  type TurnBody,
} from "./dark-verata.js";
import { BONE } from "./dark-risen.js";
import { colourOf } from "./dark-rot.js";
import { DARK_GREEN } from "./dark-strikes.js";
import { STILL_FLASH } from "./fire-signatures.js";
import type { Box } from "./graphics-cull.js";
import {
  ownStatusesOf,
  onBodyOf,
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type OnBodyArt,
  type OnBodyFrame,
  type Point,
} from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, seen, strike, type Mark } from "./signatures/test-support.js";
import { LYING_LIFTS, STACK_HEIGHT, STACK_STEP } from "./sprite-stack.js";
import { getSkill } from "@vibewars/game-core";

/** The slice's six, and the hooks the card gives each (#5412). */
const HOOKS = {
  "necromancer.veratas-gaze": ["cast"],
  "necromancer.veratas-aura": ["cast", "onBody"],
  "necromancer.malign-intervention": ["cast", "onBody"],
  "necromancer.death-nova": ["cast", "impact", "onBody"],
  "necromancer.putrid-bile": ["cast", "impact", "onBody"],
  "necromancer.dark-aura": ["cast", "impact", "onBody"],
} as const;

const IMPACTS = ["necromancer.death-nova", "necromancer.putrid-bile", "necromancer.dark-aura"];
const WORN = Object.entries(HOOKS)
  .filter(([, hooks]) => (hooks as readonly string[]).includes("onBody"))
  .map(([id]) => id);

/** Three foes round the bearer, each Poisoned. */
const FOES = [
  hit({ at: { x: 300, y: 300 }, applied: ["poison"] }),
  hit({ at: { x: 330, y: 312 }, applied: ["poison"] }),
  hit({ at: { x: 276, y: 322 }, applied: ["poison"] }),
];

/** A standing player's figure, a creature's, and a knocked-down player's: how tall each stands. */
const PLAYER = STACK_HEIGHT * 14;
const TALLS = [14, PLAYER, LYING_LIFTS * STACK_STEP * 14];

function impactOf(id: string): ImpactArt {
  const art = signatureOf(id)?.impact;
  if (art === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return art;
}

function body(id: string, at: Partial<TurnBody> = {}): TurnBody {
  return {
    id,
    team: "enemy",
    ownerId: "foe-necro",
    creatureLook: "bone-horror",
    dead: false,
    ...at,
  };
}

function player(id: string, team = "self"): TurnBody {
  return { id, team, ownerId: undefined, creatureLook: undefined, dead: false };
}

function within(point: Point, box: Box): boolean {
  return (
    point.x >= box.left - 0.01 &&
    point.x <= box.right + 0.01 &&
    point.y >= box.top - 0.01 &&
    point.y <= box.bottom + 0.01
  );
}

function wornMarks(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

/** Each shape's box: what two marks may not share. */
function shapeBoxes(found: readonly Mark[]): Box[] {
  return found.map((mark) => ({
    left: Math.min(...mark.points.map((point) => point.x)),
    top: Math.min(...mark.points.map((point) => point.y)),
    right: Math.max(...mark.points.map((point) => point.x)),
    bottom: Math.max(...mark.points.map((point) => point.y)),
  }));
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

describe("Death Magic, Verata and the death marks (#5412)", () => {
  it.each(Object.entries(HOOKS))(
    "%s: is a real skill with exactly the card's hooks",
    (id, want) => {
      expect(getSkill(id), id).toBeDefined();
      const signature = signatureOf(id);
      const present = (["groundAura", "cast", "projectile", "impact", "onBody"] as const).filter(
        (hook) => signature?.[hook] !== undefined,
      );
      expect(present).toEqual(want);
    },
  );

  it.each(WORN)("%s: its status wears its look", (id) => {
    const skill = getSkill(id);
    const statuses = skill === undefined ? [] : ownStatusesOf(skill);
    expect(statuses.length).toBeGreaterThan(0);
    for (const status of statuses) {
      expect(onBodyOf(status)?.skillId, status).toBe(id);
    }
  });

  describe("the turn", () => {
    it("finds a turn to masterless, owner gone", () => {
      const before = [body("horror"), player("me")];
      const after = [body("horror", { team: "third", ownerId: undefined }), player("me")];
      expect(creatureTurns(before, after)).toEqual([
        { id: "horror", toTeam: "third", ownerId: undefined },
      ]);
    });

    it("finds a turn to a player, with its new owner", () => {
      const before = [body("horror", { team: "third", ownerId: undefined })];
      const after = [body("horror", { team: "ally", ownerId: "necro" })];
      expect(creatureTurns(before, after)).toEqual([
        { id: "horror", toTeam: "ally", ownerId: "necro" },
      ]);
    });

    it("finds none with no change, for a body that left or arrived, or for a player", () => {
      const before = [body("horror"), body("gone"), player("p", "enemy")];
      expect(creatureTurns(before, [body("horror"), player("p", "ally")])).toEqual([]);
      expect(creatureTurns(before, [body("fresh", { team: "ally" })])).toEqual([]);
    });
  });

  describe("the eye set", () => {
    const necro = player("necro", "ally");
    const taken: CreatureTurn = { id: "horror", toTeam: "ally", ownerId: "necro" };
    const mine = body("horror", { team: "ally", ownerId: "necro" });

    it("opens a stayed eye on a turn to an owner in view, and none without one", () => {
      expect([...eyesAfter(new Map(), [taken], [mine, necro])]).toEqual([["horror", "necro"]]);
      // Its owner off the snapshot: the beat plays, nothing stays.
      expect(eyesAfter(new Map(), [taken], [mine]).size).toBe(0);
      // Masterless: no owner, no eye.
      const loose = body("horror", { team: "third", ownerId: undefined });
      const freed: CreatureTurn = { id: "horror", toTeam: "third", ownerId: undefined };
      expect(eyesAfter(new Map(), [freed], [loose, necro]).size).toBe(0);
    });

    it("closes it on the creature's next turn, and on its leaving or falling", () => {
      const eyes = new Map([["horror", "necro"]]);
      const loose = body("horror", { team: "third", ownerId: undefined });
      const freed: CreatureTurn = { id: "horror", toTeam: "third", ownerId: undefined };
      expect(eyesAfter(eyes, [freed], [loose, necro]).size).toBe(0);
      expect(eyesAfter(eyes, [], [necro]).size).toBe(0);
      expect(eyesAfter(eyes, [], [{ ...mine, dead: true }, necro]).size).toBe(0);
      // Kept while nothing changes.
      expect([...eyesAfter(eyes, [], [mine, necro])]).toEqual([["horror", "necro"]]);
    });

    it("follows the last turn: taken again by another owner, it is that owner's", () => {
      const eyes = new Map([["horror", "necro"]]);
      const other = player("other", "enemy");
      const retaken: CreatureTurn = { id: "horror", toTeam: "enemy", ownerId: "other" };
      const theirs = body("horror", { team: "enemy", ownerId: "other" });
      expect([...eyesAfter(eyes, [retaken], [theirs, necro, other])]).toEqual([
        ["horror", "other"],
      ]);
    });

    it("counts the minions each owner keeps", () => {
      const eyes = new Map([
        ["a", "necro"],
        ["b", "necro"],
        ["c", "other"],
      ]);
      expect(boundTo(eyes, "necro")).toBe(2);
      expect(boundTo(eyes, "nobody")).toBe(0);
    });
  });

  describe("the eye beat", () => {
    it("opens and closes in the beat, or opens and stays", () => {
      expect(eyeOpen(0.5, false, false)).toBeCloseTo(1);
      expect(eyeOpen(0.99, false, false)).toBeLessThan(0.1);
      expect(eyeOpen(0.99, true, false)).toBe(1);
      expect(eyeOpen(undefined, true, false)).toBe(1);
      expect(eyeOpen(undefined, false, false)).toBe(0);
      // Held open for the beat under reduced motion.
      expect(eyeOpen(0.1, false, true)).toBe(eyeOpen(0.9, false, true));
    });

    it("paints the eye and the gaze inside their bounds", () => {
      const skull = { x: 300, y: 280 };
      const eyes = { x: 200, y: 240 };
      for (const point of marks((painter) => paintEye(painter, skull, 1)).flatMap(
        (mark) => mark.points,
      )) {
        expect(within(point, eyeBounds(skull))).toBe(true);
      }
      const beam = marks((painter) => paintGaze(painter, eyes, skull, 0.5, false));
      expect(beam.length).toBeGreaterThan(0);
      for (const point of beam.flatMap((mark) => mark.points)) {
        expect(within(point, gazeBounds(eyes, skull))).toBe(true);
      }
      expect(marks((painter) => paintEye(painter, skull, 0))).toEqual([]);
    });
  });

  describe("the beads", () => {
    const aura = bodyArt("necromancer.veratas-aura");
    const beads = (bound: number, at: Partial<OnBodyFrame> = {}): Mark[] =>
      marks((painter) => aura.paintUnder(painter, onBody(12, { bound, ...at }))).filter(
        (mark) => mark.name === "fillCircle" && mark.width === 1.4,
      );

    it("wants the bound count, and draws min(bound, 3)", () => {
      expect(aura.wantsBound).toBe(true);
      expect(beadsOf(0)).toBe(0);
      expect(beadsOf(2)).toBe(2);
      expect(beadsOf(7)).toBe(MOST_BEADS);
      expect(beads(0)).toHaveLength(0);
      expect(beads(1)).toHaveLength(1);
      expect(beads(5)).toHaveLength(3);
    });

    it("rides the brass ring, moving round it, still under reduced motion", () => {
      const frame = onBody(12, { bound: 3 });
      for (const bead of beads(3)) {
        const [left, right] = bead.points;
        const centre = { x: ((left?.x ?? 0) + (right?.x ?? 0)) / 2, y: left?.y ?? 0 };
        expect(Math.hypot(centre.x - frame.at.x, centre.y - frame.at.y)).toBeCloseTo(
          frame.radius + ENCHANT_RING_OFFSET,
        );
      }
      expect(beads(3, { clock: 12 })).not.toEqual(beads(3, { clock: 13 }));
      expect(beads(3, { clock: 12, reducedMotion: true })).toEqual(
        beads(3, { clock: 13, reducedMotion: true }),
      );
    });

    it("fall off as smoke at the end", () => {
      const end = aura.end;
      expect(end).toBeDefined();
      const at = (t: number): Mark[] =>
        marks((painter) => end?.paint(painter, onBody(20, { bound: 2, endsAt: null }), t));
      expect(at(0.3).length).toBeGreaterThan(0);
      expect(at(1)).toEqual([]);
    });
  });

  describe("the worn marks", () => {
    it.each(WORN)("%s: draws inside its bounds and r+6, at every height", (id) => {
      const art = bodyArt(id);
      for (const tall of TALLS) {
        for (const reducedMotion of [false, true]) {
          for (const clock of [10.1, 12, 15.9]) {
            const frame = onBody(clock, { tall, reducedMotion, bound: 3 });
            const box = art.bounds(frame.at.x, frame.at.y, tall, frame.radius);
            const points = wornMarks(art, frame).flatMap((mark) => mark.points);
            expect(points.length).toBeGreaterThan(0);
            for (const point of points) {
              expect(within(point, box)).toBe(true);
              expect(Math.abs(point.x - frame.at.x)).toBeLessThanOrEqual(frame.radius + 6.01);
              // A ring round the feet reaches r+6 up the screen, over a short body.
              expect(point.y).toBeGreaterThanOrEqual(
                frame.at.y - Math.max(tall, frame.radius) - 6.01,
              );
              expect(point.y).toBeLessThanOrEqual(frame.at.y + frame.radius + 6.01);
            }
          }
        }
      }
    });

    it("keeps the knuckle, the bile, the charge, the crown, the band and the stub apart on a player", () => {
      const places = [
        "necromancer.malign-intervention",
        "necromancer.putrid-bile",
        "necromancer.death-nova",
        "necromancer.aura-of-the-lich",
        "necromancer.order-of-undeath",
        "necromancer.infuse-condition",
      ];
      for (const reducedMotion of [false, true]) {
        const frame = onBody(15.9, {
          tall: PLAYER,
          reducedMotion,
          minion: { x: 400, y: 300 },
        });
        // Only each mark's own shapes: a hex's pool and leech are the renderer's look, shared.
        const own = places.map((id) => {
          const found = wornMarks(bodyArt(id), frame);
          if (id === "necromancer.malign-intervention") {
            return shapeBoxes(found.filter((mark) => mark.colour === BONE));
          }
          if (id === "necromancer.putrid-bile") {
            return shapeBoxes(found.filter((mark) => mark.name === "lineBetween"));
          }
          return shapeBoxes(found.filter((mark) => mark.name !== "strokePoints" || mark.width > 1));
        });
        own.forEach((boxes, a) => {
          expect(boxes.length, places[a]).toBeGreaterThan(0);
          own.slice(a + 1).forEach((others, offset) => {
            for (const box of boxes) {
              for (const other of others) {
                expect(
                  overlap(box, other),
                  `${places[a] ?? ""} / ${places[a + 1 + offset] ?? ""}`,
                ).toBe(false);
              }
            }
          });
        });
      }
    });

    it("puts the charge at a minion's ribs and under a player's chest, Poison green", () => {
      const ribs = chargeOf(onBody(12, { tall: 14 }));
      const chest = chargeOf(onBody(12, { tall: PLAYER }));
      expect(ribs.y).toBeCloseTo(300 - 7);
      expect(chest.y).toBeLessThan(ribs.y);
      const colours = wornMarks(bodyArt("necromancer.death-nova"), onBody(12)).map(
        (mark) => mark.colour,
      );
      expect(colours).toContain(colourOf("poison"));
    });

    it("grows the knuckle over the hex's life, never past the knee", () => {
      const art = bodyArt("necromancer.malign-intervention");
      const tips = (clock: number, tall: number): number =>
        Math.min(
          ...marks((painter) => art.paintUnder(painter, onBody(clock, { tall })))
            .filter((mark) => mark.colour === BONE)
            .flatMap((mark) => mark.points.map((point) => point.y)),
        );
      expect(tips(15.5, PLAYER)).toBeLessThan(tips(10.5, PLAYER));
      for (const tall of TALLS) {
        expect(tips(15.99, tall)).toBeGreaterThanOrEqual(300 - tall * 0.25);
      }
    });

    it("swells the bile over the hex's life; the bile, the charge and the beads stand under reduced motion", () => {
      const bile = bodyArt("necromancer.putrid-bile");
      const lowest = (clock: number): number =>
        Math.max(
          ...marks((painter) => bile.paintOver(painter, onBody(clock)))
            .filter((mark) => mark.colour === DARK_GREEN)
            .flatMap((mark) => mark.points.map((point) => point.y)),
        );
      expect(lowest(15.5)).toBeGreaterThan(lowest(10.5));
      for (const id of ["necromancer.putrid-bile", "necromancer.death-nova"]) {
        const art = bodyArt(id);
        const still = (clock: number): Mark[] =>
          wornMarks(art, onBody(clock, { reducedMotion: true }));
        expect(still(11)).toEqual(still(14.3));
      }
    });

    it("lays the sheath between the rim and the brass ring", () => {
      const art = bodyArt("necromancer.dark-aura");
      const frame = onBody(12);
      for (const point of wornMarks(art, frame).flatMap((mark) => mark.points)) {
        const out = Math.hypot(point.x - frame.at.x, point.y - frame.at.y);
        expect(out).toBeGreaterThanOrEqual(frame.radius - 0.01);
        expect(out).toBeLessThanOrEqual(frame.radius + ENCHANT_RING_OFFSET + 0.01);
      }
    });
  });

  describe("the bursts", () => {
    it.each(IMPACTS)(
      "%s: runs out to its radius inside its bounds, and is gone by its life",
      (id) => {
        const art = impactOf(id);
        const life = art.life(strike(0));
        for (const reducedMotion of [false, true]) {
          for (const age of [0.05, life * 0.5, life * 0.95]) {
            const frame = strike(age, { hits: FOES, radius: 40, reducedMotion });
            const points = marks((painter) => {
              art.paintGround(painter, frame);
              art.paintAir(painter, frame);
            }).flatMap((mark) => mark.points);
            expect(points.length).toBeGreaterThan(0);
            const box = art.bounds(frame.at.x, frame.at.y, frame.radius);
            for (const point of points) {
              expect(within(point, box)).toBe(true);
            }
            // The ring itself runs out to the radius, never past it.
            for (const point of marks((painter) => art.paintGround(painter, frame)).flatMap(
              (mark) => mark.points,
            )) {
              expect(Math.abs(point.x - frame.at.x)).toBeLessThanOrEqual(frame.radius + 4);
            }
          }
        }
        const after = strike(life + 0.01, { hits: FOES });
        expect(
          seen((painter) => {
            art.paintGround(painter, after);
            art.paintAir(painter, after);
          }),
        ).toEqual([]);
      },
    );

    it.each(IMPACTS)(
      "%s: is held at its half ring under reduced motion, its air a still flash",
      (id) => {
        const art = impactOf(id);
        const ground = (age: number): Mark[] =>
          marks((painter) =>
            art.paintGround(painter, strike(age, { hits: FOES, reducedMotion: true })),
          );
        expect(ground(0.05)).toEqual(ground(0.35));
        expect(
          seen((painter) =>
            art.paintAir(painter, strike(STILL_FLASH, { hits: FOES, reducedMotion: true })),
          ),
        ).toEqual([]);
      },
    );

    it.each(IMPACTS)("%s: draws nothing on the cast that puts its mark on", (id) => {
      const art = impactOf(id);
      const cast: ImpactFrame = strike(0.1, { hits: [hit({ damage: 0, marked: true })] });
      expect(
        seen((painter) => {
          art.paintGround(painter, cast);
          art.paintAir(painter, cast);
        }),
      ).toEqual([]);
    });

    it("plays a burst round a bearer with no foe inside", () => {
      for (const id of IMPACTS) {
        const art = impactOf(id);
        expect(
          seen((painter) => art.paintGround(painter, strike(0.1, { hits: [] }))).length,
        ).toBeGreaterThan(0);
      }
    });

    it("clots every foe the nova Poisoned, and only those", () => {
      const art = impactOf("necromancer.death-nova");
      const poison = colourOf("poison");
      const motes = (hits: ImpactFrame["hits"]): number =>
        marks((painter) => art.paintAir(painter, strike(0.35, { hits }))).filter(
          (mark) => mark.name === "fillCircle" && mark.colour === poison,
        ).length;
      expect(motes(FOES)).toBe(motes(FOES.slice(0, 1)) * 3);
      expect(motes(FOES.slice(0, 1))).toBeGreaterThan(0);
      expect(motes([hit({ applied: [] })])).toBe(0);
    });
  });
});
