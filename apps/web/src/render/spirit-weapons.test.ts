import { describe, expect, it } from "vitest";
import type { CastBeat } from "./attack-clock.js";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, onBody, statusOf, strike, type Mark } from "./signatures/test-support.js";
import {
  type CastFrame,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { ASH, ASH_DARK, IRON, IRON_LIT, SPIRIT_CORE } from "./spirit-vocab.js";
import {
  CLEFT_SECONDS,
  dimmed,
  LAY_REACH,
  layLinks,
  SETTLE_SECONDS,
  SHED_SECONDS,
  WEAPON_LAY,
} from "./spirit-weapons.js";
import { chestAt } from "./steel-vocab.js";

const SIX = [
  ["ritualist.brutal-weapon", "brutal-weapon"],
  ["ritualist.ghostly-weapon", "ghostly-weapon"],
  ["ritualist.guided-weapon", "guided-weapon"],
  ["ritualist.sundering-weapon", "sundering-weapon"],
  ["ritualist.vital-weapon", "vital-weapon"],
  ["ritualist.weapon-of-quickening", "weapon-of-quickening"],
] as const;
const IDS = SIX.map(([id]) => id);

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

function cast(beat: CastBeat, at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 100, y: 80 },
    feet: { x: 100, y: 100 },
    facing: { x: 1, y: 0 },
    beat,
    corpses: [],
    clock: 5,
    reducedMotion: false,
    seed: 9,
    ...at,
  };
}

const casting = (progress: number): CastBeat => ({
  phase: "casting",
  skillId: "ritualist.guided-weapon",
  progress,
  seconds: 2,
});
const released = (since: number): CastBeat => ({
  phase: "released",
  skillId: "ritualist.guided-weapon",
  since,
});
const stopped = (since: number): CastBeat => ({
  phase: "stopped",
  skillId: "ritualist.guided-weapon",
  since,
  progress: 0.5,
});

function layMarks(frame: CastFrame): Mark[] {
  return marks((painter) => {
    WEAPON_LAY.paintGround(painter, frame);
    WEAPON_LAY.paintAir(painter, frame);
  });
}

const iron = (all: Mark[]): Point[] =>
  all.filter((mark) => mark.colour === IRON || mark.colour === IRON_LIT).flatMap((m) => m.points);

/** A player body of 28 px at 200, 300, its status 10 s old, its blade held forward and down. */
function bearer(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, {
    statusId,
    tall: 28,
    radius: 14,
    worn: [statusId],
    tip: { x: 222, y: 290 },
    ...at,
  });
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter: SignaturePainter) => art.end?.paint(painter, frame, t));
}

/** The cuff's links: its iron ovals at their full weight. */
const links = (all: Mark[]): Mark[] =>
  all.filter((m) => m.name === "strokePoints" && m.colour === IRON && m.width === 1.7);

const centre = (mark: Mark): Point => ({
  x: mark.points.reduce((sum, p) => sum + p.x, 0) / mark.points.length,
  y: mark.points.reduce((sum, p) => sum + p.y, 0) / mark.points.length,
});

/** How low the first cuff link sits, px; NaN with none, so a test on it fails. */
const linkY = (all: Mark[]): number => {
  const [first] = links(all);
  return first === undefined ? Number.NaN : centre(first).y;
};

const lit = (all: Mark[]): boolean => all.some((mark) => mark.colour === SPIRIT_CORE);

function inside(box: Box, all: Mark[]): boolean {
  return all.every((mark) =>
    mark.points.every(
      (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
    ),
  );
}

describe("Communing, the weapon spells (#5555)", () => {
  describe("the lay", () => {
    it("lays ceil(progress * 6) links, one at least, all six once let go", () => {
      expect(layLinks(cast(casting(0)))).toBe(1);
      expect(layLinks(cast(casting(0.4)))).toBe(3);
      expect(layLinks(cast(casting(1)))).toBe(6);
      expect(layLinks(cast(released(0.1)))).toBe(6);
    });

    it.each([
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -0.6, y: -0.8 },
    ])("runs along the facing %o and ends at 0.92 of the bind's reach", (facing) => {
      const frame = cast(released(0.01), { facing });
      const points = iron(layMarks(frame));
      const reach = Math.max(
        ...points.map((p) => (p.x - frame.hand.x) * facing.x + (p.y - frame.hand.y) * facing.y),
      );
      expect(reach).toBeGreaterThan(LAY_REACH - 6);
      expect(reach).toBeLessThan(LAY_REACH + 3);
      for (const p of points) {
        const across = (p.x - frame.hand.x) * -facing.y + (p.y - frame.hand.y) * facing.x;
        expect(Math.abs(across)).toBeLessThan(3.5);
      }
    });

    it("reaches farther as the cast fills", () => {
      const far = (progress: number): number =>
        Math.max(...iron(layMarks(cast(casting(progress)))).map((p) => p.x));
      expect(far(0.2)).toBeLessThan(far(0.6));
      expect(far(0.6)).toBeLessThan(far(1));
    });

    it("flashes the core only as the chain snaps taut", () => {
      expect(lit(layMarks(cast(casting(0.9))))).toBe(false);
      expect(lit(layMarks(cast(released(0.05))))).toBe(true);
      expect(lit(layMarks(cast(stopped(0.05))))).toBe(false);
    });

    it("drops its links loose under where they were when stopped", () => {
      const frame = cast(stopped(0.05));
      for (const p of iron(layMarks(frame))) {
        expect(p.y).toBeGreaterThan(frame.hand.y + 4);
      }
    });

    it("never reads the corpses", () => {
      const frame = cast(casting(0.5));
      expect(layMarks({ ...frame, corpses: [{ x: 10, y: 10 }] })).toEqual(layMarks(frame));
    });

    it("stays well inside the scene's cast reach in any facing", () => {
      for (const angle of [0, 1, 2, 3, 4, 5]) {
        const frame = cast(released(0.01), { facing: { x: Math.cos(angle), y: Math.sin(angle) } });
        const box = { left: 100 - 96, top: 80 - 96, right: 100 + 96, bottom: 100 + 96 };
        expect(inside(box, layMarks(frame))).toBe(true);
      }
    });

    it("lays no rising ash under reduced motion", () => {
      const all = layMarks(cast(casting(0.5), { reducedMotion: true }));
      expect(all.some((mark) => mark.colour === ASH)).toBe(false);
      expect(iron(all).length).toBeGreaterThan(0);
    });
  });

  it.each(SIX)("%s has the lay, a look on the blade and a strike", (id, status) => {
    const { onBody: art } = signature(id);
    expect(art.wantsTip).toBe(true);
    expect(art.end?.seconds).toBe(SHED_SECONDS);
    expect(statusOf(id)).toBe(status);
    expect(onBodyOf(status)?.skillId).toBe(id);
  });

  describe("the worn look", () => {
    it("paints each of the six its own band and tag", () => {
      const looks = SIX.map(([id, status]) =>
        JSON.stringify(worn(signature(id).onBody, bearer(status))),
      );
      expect(new Set(looks).size).toBe(6);
    });

    it.each(SIX)("%s: one cuff link for Ghostly, two for the rest", (id, status) => {
      expect(links(worn(signature(id).onBody, bearer(status)))).toHaveLength(
        status === "ghostly-weapon" ? 1 : 2,
      );
    });

    it.each(SIX)("%s: the cuff sits at the hand, a blade back from the tip", (id, status) => {
      const frame = bearer(status);
      const [first] = links(worn(signature(id).onBody, frame));
      const at = centre(first ?? { name: "", width: 0, colour: 0, alpha: 0, points: [] });
      const tip = frame.tip ?? { x: 0, y: 0 };
      expect(Math.hypot(at.x - tip.x, at.y - tip.y)).toBeGreaterThan(14);
      expect(Math.hypot(at.x - tip.x, at.y - tip.y)).toBeLessThan(20);
    });

    it.each(SIX)("%s: with no blade, no band and the cuff at the rim's front", (id, status) => {
      const frame = bearer(status, { tip: undefined, facing: { x: -1, y: 0 } });
      const all = worn(signature(id).onBody, frame);
      expect(
        all.some((m) => m.name === "lineBetween" && (m.colour === ASH || m.colour === ASH_DARK)),
      ).toBe(false);
      expect(all.some((m) => m.name === "fillPoints" && m.colour === ASH)).toBe(false);
      const rim = { x: frame.at.x - frame.radius, y: chestAt(frame.at, frame.tall).y };
      for (const link of links(all)) {
        const at = centre(link);
        expect(Math.hypot(at.x - rim.x, at.y - rim.y)).toBeLessThan(2.5);
      }
    });

    it("steps Quickening's flakes round with the clock, and holds them under reduced motion", () => {
      const art = signature("ritualist.weapon-of-quickening").onBody;
      const at = (clock: number, reducedMotion = false) =>
        worn(art, bearer("weapon-of-quickening", { clock, reducedMotion }));
      expect(at(20)).not.toEqual(at(20.25));
      expect(at(20)).toEqual(at(20.5));
      expect(at(20, true)).toEqual(at(20.25, true));
    });
  });

  describe("the settle", () => {
    it.each(SIX)("%s: plays for its first 0.4 s, lit only in the last 0.15 s", (id, status) => {
      const art = signature(id).onBody;
      const age = (seconds: number) => worn(art, bearer(status, { clock: 10 + seconds }));
      const settled = age(SETTLE_SECONDS + 0.5);
      expect(age(0.1)).not.toEqual(settled);
      expect(lit(age(0.1))).toBe(false);
      expect(lit(age(0.2))).toBe(false);
      expect(lit(age(0.3))).toBe(true);
      expect(lit(settled)).toBe(false);
    });

    it("draws nothing extra for an older status, or one with no start", () => {
      const art = signature("ritualist.vital-weapon").onBody;
      const old = worn(art, bearer("vital-weapon", { clock: 30 }));
      expect(worn(art, bearer("vital-weapon", { clock: 30, startedAt: null }))).toEqual(old);
      expect(lit(old)).toBe(false);
    });

    it("is a still under reduced motion: the worn look, no gathering ash", () => {
      const art = signature("ritualist.brutal-weapon").onBody;
      const frame = (clock: number) => bearer("brutal-weapon", { clock, reducedMotion: true });
      expect(worn(art, frame(10.05))).toEqual(worn(art, frame(10.15)));
      expect(worn(art, frame(10.05))).toEqual(worn(art, frame(25)));
    });
  });

  describe("Brutal held by an enchantment", () => {
    it("dims under an enchantment, by the sim's own rule, and not under another weapon spell", () => {
      expect(dimmed(bearer("brutal-weapon"))).toBe(false);
      expect(
        dimmed(bearer("brutal-weapon", { worn: ["brutal-weapon", "protective-spirit"] })),
      ).toBe(true);
      expect(dimmed(bearer("brutal-weapon", { worn: ["brutal-weapon", "vital-weapon"] }))).toBe(
        false,
      );
      expect(dimmed(bearer("vital-weapon", { worn: ["vital-weapon", "protective-spirit"] }))).toBe(
        false,
      );
    });

    it("thins its band to flakes and dims its cuff while held", () => {
      const art = signature("ritualist.brutal-weapon").onBody;
      const full = worn(art, bearer("brutal-weapon"));
      const held = worn(
        art,
        bearer("brutal-weapon", { worn: ["brutal-weapon", "protective-spirit"] }),
      );
      const dark = (all: Mark[]) =>
        all.some((m) => m.name === "lineBetween" && m.colour === ASH_DARK);
      expect(dark(full)).toBe(true);
      expect(dark(held)).toBe(false);
      expect(Math.max(...links(held).map((m) => m.alpha))).toBeCloseTo(0.55);
      expect(Math.max(...links(full).map((m) => m.alpha))).toBeCloseTo(1);
    });
  });

  describe("the shed", () => {
    it("lights Ghostly's ring only when its swing spent it", () => {
      const art = signature("ritualist.ghostly-weapon").onBody;
      expect(lit(ended(art, bearer("ghostly-weapon", { endedBySwing: true }), 0.3))).toBe(true);
      expect(lit(ended(art, bearer("ghostly-weapon"), 0.3))).toBe(false);
    });

    it("springs Sundering's cuff unlit on its third hit", () => {
      const art = signature("ritualist.sundering-weapon").onBody;
      const frame = bearer("sundering-weapon", { endedBySwing: true });
      expect(lit(ended(art, frame, 0.3))).toBe(false);
      expect(linkY(ended(art, frame, 0.8))).toBeGreaterThan(linkY(ended(art, frame, 0)) + 3);
    });

    it.each(SIX)(
      "%s: run out, the plain shed: the cuff springs and drops, no core",
      (id, status) => {
        const art = signature(id).onBody;
        const frame = bearer(status);
        expect(lit(ended(art, frame, 0.5))).toBe(false);
        expect(linkY(ended(art, frame, 0.9))).toBeGreaterThan(linkY(ended(art, frame, 0)) + 3);
      },
    );

    it("is the worn look at half alpha under reduced motion, no springing", () => {
      const art = signature("ritualist.guided-weapon").onBody;
      const frame = bearer("guided-weapon", { reducedMotion: true });
      expect(ended(art, frame, 0.2)).toEqual(ended(art, frame, 0.8));
      expect(Math.max(...links(ended(art, frame, 0.5)).map((m) => m.alpha))).toBeCloseTo(0.5);
    });
  });

  describe("Sundering's work", () => {
    const victim = hit({ at: { x: 320, y: 300 }, applied: ["cracked-armor"] });
    const bearerFeet = { x: 280, y: 300 };

    it("lights the cleft at a cracked victim's rim, on the side toward the bearer", () => {
      const art = signature("ritualist.sundering-weapon").impact;
      const frame = strike(0.05, { hits: [victim], casterFeet: bearerFeet, at: victim.at });
      expect(art.life(frame)).toBe(CLEFT_SECONDS);
      const all = marks((painter) => art.paintAir(painter, frame));
      const core = all.filter((m) => m.colour === SPIRIT_CORE).flatMap((m) => m.points);
      expect(core.length).toBeGreaterThan(0);
      expect(core.every((p) => p.x < victim.at.x)).toBe(true);
    });

    it("plays nothing for the cast's own mark on the bearer", () => {
      const art = signature("ritualist.sundering-weapon").impact;
      const mark = hit({ marked: true, applied: ["sundering-weapon"] });
      expect(art.life(strike(0.05, { hits: [mark] }))).toBe(0);
    });

    it.each(IDS.filter((id) => id !== "ritualist.sundering-weapon"))(
      "%s: its strike never plays",
      (id) => {
        const art = signature(id).impact;
        expect(art.life(strike(0.05, { hits: [victim] }))).toBe(0);
        expect(art.life(strike(0.05, { hits: [hit({ marked: true })] }))).toBe(0);
      },
    );

    it("stays in its bounds and under the victim's bar line", () => {
      const art = signature("ritualist.sundering-weapon").impact;
      for (const age of [0, 0.1, 0.2, 0.39]) {
        for (const casterFeet of [bearerFeet, { x: 320, y: 250 }, undefined]) {
          const frame = strike(age, { hits: [victim], casterFeet, at: victim.at });
          const all = marks((painter) => art.paintAir(painter, frame));
          expect(inside(art.bounds(victim.at.x, victim.at.y, 14), all)).toBe(true);
          for (const p of all.flatMap((m) => m.points)) {
            expect(p.y).toBeGreaterThanOrEqual(victim.at.y - victim.tall - 8 - 1e-9);
          }
        }
      }
    });
  });

  describe("on any body", () => {
    const BODIES = [
      { tall: 28, radius: 14 },
      { tall: 12, radius: 9 },
      { tall: 56, radius: 22 },
    ];

    /** Every frame a look paints: settling, worn, each end beat; plain and spent, moving and still. */
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const endedBySwing of [false, true]) {
          const at = { ...frame, reducedMotion, endedBySwing };
          for (const age of [0, 0.1, 0.25, 0.35, 5]) {
            out.push(...worn(art, { ...at, clock: 10 + age }));
          }
          for (const t of [0, 0.2, 0.5, 0.8, 1]) {
            out.push(...ended(art, at, t));
          }
        }
      }
      return out;
    }

    it.each(SIX)(
      "%s: nothing reaches r+8 over the body, the tip straight above its head",
      (id, status) => {
        const art = signature(id).onBody;
        for (const body of BODIES) {
          for (const over of [2, 10, 30]) {
            const frame = bearer(status, { ...body, tip: { x: 200, y: 300 - body.tall - over } });
            const line = 300 - body.tall - 8;
            for (const p of everything(art, frame).flatMap((m) => m.points)) {
              expect(p.y).toBeGreaterThanOrEqual(line - 1e-9);
            }
          }
        }
      },
    );

    it("keeps some band on a blade held high, shortened under the line", () => {
      const art = signature("ritualist.guided-weapon").onBody;
      const frame = bearer("guided-weapon", { tip: { x: 230, y: 300 - 28 - 4 } });
      const all = worn(art, frame);
      expect(all.some((m) => m.name === "lineBetween" && m.colour === ASH)).toBe(true);
    });

    it.each(SIX)("%s: everything stays in its bounds, wherever the blade is", (id, status) => {
      const art = signature(id).onBody;
      for (const body of BODIES) {
        for (const tip of [
          { x: 200 + body.tall, y: 300 - body.tall * 0.5 },
          { x: 200 - body.tall, y: 300 },
          { x: 200, y: 300 - body.tall - 10 },
          undefined,
        ]) {
          const frame = bearer(status, { ...body, tip });
          const box = art.bounds(200, 300, body.tall, body.radius);
          expect(inside(box, everything(art, frame))).toBe(true);
        }
      }
    });
  });
});
