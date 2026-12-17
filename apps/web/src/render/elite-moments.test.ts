import { SKILLS_BY_ID, vec2 } from "@vibewars/game-core";
import type { CombatMessage } from "@vibewars/game-session";
import { describe, expect, it } from "vitest";

import {
  addEliteSigils,
  anyInView,
  decayEliteSigils,
  EliteMoments,
  eliteCastsIn,
  GLOW_PEAK,
  glowAlpha,
  MAX_ELITE_SIGILS,
  paintEdgeGlow,
  paintEliteSigil,
  PUNCH_ZOOM,
  punchZoom,
  SIGIL_REACH,
  SIGIL_SECONDS,
  sigilReach,
  type EliteBody,
  type EliteSigil,
} from "./elite-moments.js";
import type { SignaturePainter } from "./skill-signatures.js";

/** The first skill in the catalogue that is, or is not, elite. */
function skillWhere(elite: boolean): string {
  const skill = [...SKILLS_BY_ID.values()].find((s) => s.elite === elite);
  if (skill === undefined) {
    throw new Error(`no ${elite ? "elite" : "plain"} skill`);
  }
  return skill.id;
}

const ELITE = skillWhere(true);
const PLAIN = skillWhere(false);

function used(skillId: string, casterId = "me"): CombatMessage {
  return {
    casterSessionId: casterId,
    cause: "skill",
    skillId,
    weaponId: "",
    attributeId: "",
    events: [{ kind: "skill-used", casterId, skillId, targetId: casterId }],
    doubleStrike: false,
  };
}

const BODIES: Readonly<Record<string, EliteBody>> = {
  me: { position: vec2(10, 20), layer: 0, radius: 14, dead: false },
  foe: { position: vec2(50, 60), layer: 1, radius: 14, dead: false },
  gone: { position: vec2(0, 0), layer: 0, radius: 14, dead: true },
};
const bodyOf = (id: string): EliteBody | undefined => BODIES[id];

/** A painter that keeps the alpha and the extent of everything it is asked to draw. */
function recorder(): SignaturePainter & { alphas: number[]; reach: number } {
  const alphas: number[] = [];
  const out = {
    alphas,
    reach: 0,
    fillStyle: (_colour: number, alpha: number) => alphas.push(alpha),
    lineStyle: (_width: number, _colour: number, alpha: number) => alphas.push(alpha),
    fillCircle: () => undefined,
    fillTriangle: () => undefined,
    lineBetween: () => undefined,
    strokePoints: () => undefined,
    strokeCircle: (_x: number, _y: number, radius: number) => {
      out.reach = Math.max(out.reach, radius);
    },
    fillPoints: (points: readonly { x: number; y: number }[]) => {
      for (const { x, y } of points) {
        out.reach = Math.max(out.reach, Math.abs(x), Math.abs(y));
      }
    },
  };
  return out;
}

describe("eliteCastsIn (#5274)", () => {
  it("finds an elite's skill-used, whoever's it is", () => {
    expect(eliteCastsIn(used(ELITE), bodyOf)).toEqual([
      { casterId: "me", position: vec2(10, 20), layer: 0, radius: 14 },
    ]);
    expect(eliteCastsIn(used(ELITE, "foe"), bodyOf)).toEqual([
      { casterId: "foe", position: vec2(50, 60), layer: 1, radius: 14 },
    ]);
  });

  it("finds nothing for a plain skill, a dead caster or one not in the state", () => {
    expect(eliteCastsIn(used(PLAIN), bodyOf)).toEqual([]);
    expect(eliteCastsIn(used(ELITE, "gone"), bodyOf)).toEqual([]);
    expect(eliteCastsIn(used(ELITE, "nobody"), bodyOf)).toEqual([]);
  });
});

describe("anyInView (#5362)", () => {
  const view = { x: 0, y: 0, width: 50, height: 60 };
  const at = (x: number, y: number, layer = 0) => [
    { casterId: "foe", position: vec2(x, y), layer, radius: 14 },
  ];
  /** As the arena draws a raised layer: 56 px up per step. */
  const lift = (_position: unknown, layer: number) => layer * 56;

  it("counts a cast inside the view, and one on its edge, as in", () => {
    expect(anyInView(at(25, 30), view, lift)).toBe(true);
    expect(anyInView(at(0, 0), view, lift)).toBe(true);
    expect(anyInView(at(50, 60), view, lift)).toBe(true);
  });

  it("counts a cast just past the view, or none at all, as out", () => {
    expect(anyInView(at(50.5, 30), view, lift)).toBe(false);
    expect(anyInView(at(25, -0.5), view, lift)).toBe(false);
    expect(anyInView([], view, lift)).toBe(false);
  });

  it("tests where a raised caster is drawn, not where it stands", () => {
    expect(anyInView(at(25, 100, 1), view, lift)).toBe(true);
    expect(anyInView(at(25, 30, 1), view, lift)).toBe(false);
  });

  it("finds a foe's elite in view, and not one off-screen", () => {
    expect(anyInView(eliteCastsIn(used(ELITE, "foe"), bodyOf), view, lift)).toBe(true);
    expect(anyInView(eliteCastsIn(used(ELITE, "foe"), bodyOf), { ...view, x: 100 }, lift)).toBe(
      false,
    );
  });
});

describe("punchZoom and glowAlpha (#5274)", () => {
  it("peaks the punch at 1.04 and is back to 1 by 330 ms", () => {
    expect(punchZoom(0)).toBe(1);
    expect(punchZoom(0.08)).toBeCloseTo(PUNCH_ZOOM);
    for (let age = 0; age <= 0.4; age += 0.01) {
      expect(punchZoom(age)).toBeLessThanOrEqual(PUNCH_ZOOM + 1e-9);
      expect(punchZoom(age)).toBeGreaterThanOrEqual(1);
    }
    expect(punchZoom(0.33)).toBe(1);
  });

  it("keeps the glow at most 0.25, and gone by 400 ms", () => {
    for (let age = 0; age <= 0.5; age += 0.01) {
      expect(glowAlpha(age)).toBeLessThanOrEqual(0.25);
    }
    expect(glowAlpha(0.08)).toBeCloseTo(GLOW_PEAK);
    expect(glowAlpha(0.4)).toBe(0);
  });
});

describe("EliteMoments (#5274)", () => {
  it("does not restart a punch on a second trigger while it plays, nor queue it", () => {
    const moments = new EliteMoments();
    moments.trigger(1, true);
    moments.trigger(1.1, true);
    expect(moments.zoom(1.08)).toBeCloseTo(PUNCH_ZOOM);
    expect(moments.zoom(1.33)).toBe(1);
    expect(moments.glow(1.41)).toBe(0);
    expect(moments.playing(1.45)).toBe(false);
    moments.trigger(2, true);
    expect(moments.zoom(2.08)).toBeCloseTo(PUNCH_ZOOM);
  });

  it("plays no punch or glow when not allowed: the option off, or reduced motion", () => {
    const moments = new EliteMoments();
    moments.trigger(1, false);
    expect(moments.zoom(1.08)).toBe(1);
    expect(moments.glow(1.08)).toBe(0);
  });
});

describe("elite sigils (#5274)", () => {
  const cast = eliteCastsIn(used(ELITE, "foe"), bodyOf);

  it("plays one per cast, each, and drops them once spent", () => {
    const live: EliteSigil[] = [];
    addEliteSigils(live, cast);
    addEliteSigils(live, cast);
    expect(live).toHaveLength(2);
    decayEliteSigils(live, SIGIL_SECONDS / 2);
    expect(live).toHaveLength(2);
    decayEliteSigils(live, SIGIL_SECONDS / 2);
    expect(live).toEqual([]);
  });

  it("keeps at most MAX_ELITE_SIGILS", () => {
    const live: EliteSigil[] = [];
    for (let i = 0; i < MAX_ELITE_SIGILS + 5; i += 1) {
      addEliteSigils(live, cast);
    }
    expect(live).toHaveLength(MAX_ELITE_SIGILS);
  });

  it("grows to 1.5 radii and fades, within its reach", () => {
    const late = recorder();
    paintEliteSigil(late, 0, 0, 14, SIGIL_SECONDS * 0.99, false);
    expect(late.reach).toBeLessThanOrEqual(sigilReach(14));
    const ring = recorder();
    paintEliteSigil(ring, 0, 0, 14, SIGIL_SECONDS * 0.99, false);
    expect(Math.max(...ring.alphas)).toBeLessThan(0.05);
    const early = recorder();
    paintEliteSigil(early, 0, 0, 14, 0.05, false);
    expect(early.reach).toBeLessThan(late.reach);
  });

  it("stands still at full size under reduced motion, and still fades", () => {
    const first = recorder();
    paintEliteSigil(first, 0, 0, 14, 0, true);
    const last = recorder();
    paintEliteSigil(last, 0, 0, 14, SIGIL_SECONDS * 0.9, true);
    expect(first.reach).toBeCloseTo(last.reach);
    expect(first.reach).toBeGreaterThanOrEqual(14 * SIGIL_REACH);
    expect(Math.max(...last.alphas)).toBeLessThan(Math.max(...first.alphas));
  });
});

describe("paintEdgeGlow (#5274)", () => {
  it("stays at the edges of the unit view: the centre is clear", () => {
    const inner: number[] = [];
    const painter = recorder();
    painter.fillPoints = (points) => {
      for (const { x, y } of points) {
        inner.push(Math.max(Math.abs(x), Math.abs(y)));
      }
    };
    paintEdgeGlow(painter);
    expect(Math.min(...inner)).toBeGreaterThanOrEqual(0.37);
    expect(Math.max(...inner)).toBeLessThanOrEqual(0.5);
  });
});
