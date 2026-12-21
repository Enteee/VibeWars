import { getSkill } from "@vibewars/game-core";
import { describe, expect, it } from "vitest";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { Box } from "./graphics-cull.js";
import {
  signatureOf,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type Point,
  type SignaturePainter,
} from "./skill-signatures.js";
import { bodyArt, hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import { STACK_HEIGHT, stackOverheadRise } from "./sprite-stack.js";
import { BLOW_SECONDS, CAUGHT, edgeCentre, FALL_AT, kiteOn, swingOf } from "./steel-blows.js";
import {
  CASTER_TALL,
  COLUMN,
  type EdgeShape,
  ENERGY,
  IRON,
  lineY,
  overBand,
  paintEdge,
  paintSpeed,
  SPARK,
  STEEL_EDGE,
  WOUND,
} from "./steel-vocab.js";

const BLOWS = [
  "warrior.power-attack",
  "warrior.bulls-strike",
  "warrior.protectors-strike",
  "warrior.griffons-sweep",
  "warrior.magehunter-strike",
  "warrior.body-blow",
  "warrior.leviathans-sweep",
  "warrior.disarm",
  "warrior.counterattack",
] as const;
const SLICE = [...BLOWS, "warrior.shield-bash", "warrior.headbutt"] as const;

/** The Warrior beside the foe, in melee: hand out toward it, feet a body and a half off. */
const WARRIOR = { caster: { x: 276, y: 286 }, casterFeet: { x: 262, y: 300 } };
/** The foe: test-support's hit, feet at 300, 300, 28 px tall, facing the Warrior. */
const FOE: Partial<ImpactHit> = { facing: { x: -1, y: 0 } };

function impactOf(id: string): ImpactArt {
  const impact = signatureOf(id)?.impact;
  if (impact === undefined) {
    throw new Error(`${id} has no impact`);
  }
  return impact;
}

function land(
  age: number,
  at: Partial<ImpactHit> = {},
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  return strike(age, { radius: 14, ...WARRIOR, hits: [hit({ ...FOE, ...at })], ...frame });
}

function ground(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintGround(painter, frame));
}

function air(id: string, frame: ImpactFrame): Mark[] {
  return marks((painter: SignaturePainter) => impactOf(id).paintAir(painter, frame));
}

function painted(id: string, frame: ImpactFrame): Mark[] {
  return [...ground(id, frame), ...air(id, frame)];
}

function coloured(drawn: readonly Mark[], colour: number): Mark[] {
  return drawn.filter((mark) => mark.colour === colour && mark.alpha > 0);
}

function inside(box: Box, p: Point): boolean {
  return p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom;
}

/** The edge's iron outline: its widest stroke. */
function edgeLine(drawn: readonly Mark[]): Mark | undefined {
  return drawn.find((mark) => mark.name === "strokePoints" && mark.width === 4.2);
}

describe("Strength, the blows (#5451)", () => {
  it.each(SLICE)(
    "%s: is a real skill, with only Headbutt casting and only Shield Bash worn",
    (id) => {
      expect(getSkill(id)).toBeDefined();
      const signature = signatureOf(id);
      expect(signature?.impact).toBeDefined();
      expect(signature?.cast !== undefined).toBe(id === "warrior.headbutt");
      expect(signature?.onBody !== undefined).toBe(id === "warrior.shield-bash");
      expect(signature?.impact?.casterBounds !== undefined).toBe(true);
    },
  );

  it.each(BLOWS)("%s: an attack, whose cast hook never draws", (id) => {
    expect(getSkill(id)?.type).toBe("attack");
  });

  it.each(BLOWS)(
    "%s: draws the edge, the bite and the stamp, and nothing changes with the damage",
    (id) => {
      const once = painted(id, land(0.05));
      expect(edgeLine(once)).toBeDefined();
      expect(coloured(once, STEEL_EDGE).length).toBeGreaterThan(0);
      expect(ground(id, land(0.05)).length).toBeGreaterThan(0);
      expect(painted(id, land(0.05, { damage: 2 }))).toEqual(once);
    },
  );

  it.each(BLOWS)(
    "%s: paints only inside its bounds and its casterBounds, payoffs and all",
    (id) => {
      const art = impactOf(id);
      const variants: Partial<ImpactHit>[] = [
        {},
        { knocked: true },
        { applied: ["deep-wound"] },
        { interrupted: true },
        { enchantments: 2 },
      ];
      for (const variant of variants) {
        for (const age of [0, 0.05, 0.12, 0.25]) {
          const frame = land(age, variant, { energy: true });
          const boxes = [
            art.bounds(frame.at.x, frame.at.y, frame.radius),
            art.casterBounds?.(WARRIOR.caster),
          ];
          for (const point of painted(id, frame).flatMap((mark) => mark.points)) {
            expect(boxes.some((box) => box !== undefined && inside(box, point))).toBe(true);
          }
        }
      }
    },
  );

  it.each(SLICE)(
    "%s: nothing over the foe reaches 8 px above its head, clear of its bars",
    (id) => {
      const variants: Partial<ImpactHit>[] = [
        {},
        { applied: ["deep-wound"] },
        { interrupted: true },
        { enchantments: 1 },
      ];
      for (const variant of variants) {
        const top = 300 - 28 - 8;
        for (const point of air(id, land(0.05, variant)).flatMap((mark) => mark.points)) {
          if (Math.abs(point.x - 300) <= 14 + 8) {
            expect(point.y).toBeGreaterThanOrEqual(top);
          }
        }
      }
    },
  );

  it("falls only on `knocked`: the closed stamp and three ticks, the foe up for a frame first", () => {
    const ticks = (frame: ImpactFrame) =>
      ground("warrior.bulls-strike", frame).filter(
        (mark) => mark.colour === IRON && mark.width === 1.6,
      );
    expect(ticks(land(0.2))).toEqual([]);
    expect(ticks(land(FALL_AT / 2, { knocked: true }))).toEqual([]);
    expect(ticks(land(0.2, { knocked: true }))).toHaveLength(3);
    expect(ticks(land(0, { knocked: true }, { reducedMotion: true }))).toHaveLength(3);
  });

  it("stops a sweep's fan short at the guard when it knocked (only a block sends it)", () => {
    for (const id of ["warrior.griffons-sweep", "warrior.leviathans-sweep"]) {
      // The arc's length, heel to tip: a caught one runs part of the swing.
      const span = (frame: ImpactFrame) => {
        const points = edgeLine(air(id, frame))?.points ?? [];
        let length = 0;
        for (let index = 1; index < points.length; index += 1) {
          const a = points[index - 1];
          const b = points[index];
          length += a === undefined || b === undefined ? 0 : Math.hypot(b.x - a.x, b.y - a.y);
        }
        return length;
      };
      const whole = span(land(0.05));
      const caught = span(land(0.05, { knocked: true }));
      expect(caught).toBeGreaterThan(0);
      expect(caught).toBeLessThan((whole * (0.8 + 0.42 * CAUGHT + 0.05)) / 1.22);
    }
  });

  it("slopes Griffon's fan down to the tip and Leviathan's up: the only difference", () => {
    const tipDrop = (id: string) => {
      const points = edgeLine(air(id, land(0.05)))?.points ?? [];
      const first = points[0];
      const last = points[points.length - 1];
      return first === undefined || last === undefined ? 0 : last.y - first.y;
    };
    expect(tipDrop("warrior.griffons-sweep")).toBeGreaterThan(tipDrop("warrior.leviathans-sweep"));
  });

  it("opens the gash only when Body Blow gave a Deep Wound", () => {
    expect(coloured(air("warrior.body-blow", land(0.05)), WOUND)).toEqual([]);
    expect(
      coloured(air("warrior.body-blow", land(0.05, { applied: ["cracked-armor"] })), WOUND),
    ).toEqual([]);
    expect(
      coloured(air("warrior.body-blow", land(0.05, { applied: ["deep-wound"] })), WOUND).length,
    ).toBeGreaterThan(0);
  });

  it("parries only when Disarm cut a swing short, at the foe's hand, nothing at its head", () => {
    expect(coloured(air("warrior.disarm", land(0.05)), SPARK)).toEqual([]);
    const sparks = coloured(air("warrior.disarm", land(0.05, { interrupted: true })), SPARK);
    expect(sparks.length).toBeGreaterThan(0);
    for (const point of sparks.flatMap((mark) => mark.points)) {
      expect(point.y).toBeGreaterThan(300 - 28 * 0.9);
    }
  });

  it("notches the ring twice only on an enchanted foe", () => {
    const notches = (frame: ImpactFrame) =>
      air("warrior.magehunter-strike", frame).filter(
        (mark) => mark.colour === STEEL_EDGE && mark.width === 1.8,
      );
    expect(notches(land(0.05))).toEqual([]);
    expect(notches(land(0.05, { enchantments: 1 }))).toHaveLength(2);
    expect(notches(land(0.05, { enchantments: 3 }))).toHaveLength(2);
  });

  it("glints at the Warrior's hand only on `energy`, the frame after, and never with the Warrior gone", () => {
    const glint = (frame: ImpactFrame) => coloured(air("warrior.counterattack", frame), ENERGY);
    expect(glint(land(0.15))).toEqual([]);
    expect(glint(land(0.02, {}, { energy: true }))).toEqual([]);
    const shown = glint(land(0.15, {}, { energy: true }));
    expect(shown).toHaveLength(3);
    expect(shown[0]?.points.some((p) => Math.hypot(p.x - 276, p.y - 286) < 6)).toBe(true);
    expect(
      glint(land(0.15, {}, { energy: true, caster: undefined, casterFeet: undefined })),
    ).toEqual([]);
  });

  it("still swings with the Warrior gone, from the side the foe faces", () => {
    const frame = land(0.05, {}, { caster: undefined, casterFeet: undefined });
    expect(edgeLine(air("warrior.power-attack", frame))).toBeDefined();
  });

  it("holds every blow still under reduced motion", () => {
    for (const id of SLICE) {
      const variant = {
        knocked: id === "warrior.bulls-strike",
        marked: id === "warrior.shield-bash",
      };
      const at = (age: number) =>
        painted(id, land(age, variant, { reducedMotion: true, energy: true }));
      expect(at(0.02)).toEqual(at(0.12));
    }
  });

  it("is gone from the air by the blow's end", () => {
    for (const id of BLOWS) {
      expect(
        air(
          id,
          land(BLOW_SECONDS + 0.01, {
            applied: ["deep-wound"],
            interrupted: true,
            enchantments: 1,
          }),
        ),
      ).toEqual([]);
    }
  });
});

/** The edge's marks, and the quick blow's speed lines: the fan and its strokes, never the bite or a payoff. */
const EDGE_WIDTHS = [0.8, 4.2, 2.6, 1.1, 0.7, 1];
function edgeOf(drawn: readonly Mark[]): Mark[] {
  return drawn.filter(
    (mark) =>
      mark.name === "fillPoints" ||
      (mark.name === "strokePoints" && EDGE_WIDTHS.includes(mark.width)),
  );
}

/** Whether `p` lies in the bar band of a body at `feet`, `tall`: over its r+8 line, in its column. */
function inBand(p: Point, feet: Point, tall: number): boolean {
  return overBand(p, { at: feet, tall });
}

/** Every half unit along `mark`'s lines: the fan and its outline closed, a stroke open. */
function traced(mark: Mark): Point[] {
  const closed = mark.name === "fillPoints" || mark.width === 0.8;
  const ends = closed ? [...mark.points, ...mark.points.slice(0, 1)] : mark.points;
  const out: Point[] = [];
  for (let index = 1; index < ends.length; index += 1) {
    const a = ends[index - 1];
    const b = ends[index];
    if (a === undefined || b === undefined) {
      continue;
    }
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 0.5));
    for (let k = 0; k <= steps; k += 1) {
      out.push({ x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps });
    }
  }
  return out.length > 0 ? out : [...mark.points];
}

/** A standing body's height, as `bodyTall` gives it. */
const STANDING = STACK_HEIGHT * ACTOR_RADIUS;
/** `drawHealthBar`'s bar (`arena-scene.ts`): its width and height, and its top over the body's edge, px. */
const HEALTH_BAR_WIDTH = 34;
const HEALTH_BAR_HEIGHT = 4;
const HEALTH_BAR_RISE = 12;

const SWEEPS = ["warrior.griffons-sweep", "warrior.leviathans-sweep"];
/** Each blow's edge, as `steel-blows.ts` shapes it. */
const EDGES: Record<(typeof BLOWS)[number], EdgeShape> = {
  "warrior.power-attack": {},
  "warrior.bulls-strike": {},
  "warrior.protectors-strike": { short: true },
  "warrior.griffons-sweep": { low: "dive" },
  "warrior.magehunter-strike": { elite: true },
  "warrior.body-blow": {},
  "warrior.leviathans-sweep": { low: "rise" },
  "warrior.disarm": {},
  "warrior.counterattack": {},
};
/** The Warrior every 5 degrees round the foe at 30, 45 and 70 u, then lost with the foe facing each way. */
const ROUND: Partial<ImpactFrame>[] = [30, 45, 70].flatMap((away) =>
  Array.from({ length: 72 }, (_, index) => {
    const angle = (index * 5 * Math.PI) / 180;
    const feet = { x: 300 + Math.cos(angle) * away, y: 300 + Math.sin(angle) * away };
    return { caster: feet, casterFeet: feet };
  }),
);
const LOST_FACING: Point[] = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];
/** A fresh strike: its own seed, as the renderer gives each, so no turn kept from another carries over. */
let strikes = 1000;
function blow(
  age: number,
  at: Partial<ImpactHit> = {},
  frame: Partial<ImpactFrame> = {},
): ImpactFrame {
  strikes += 1;
  return land(age, at, { seed: strikes, ...frame });
}

/** Every swept frame of `id`: plain, and caught on the guard for the sweeps. */
function sweptFrames(id: string): ImpactFrame[] {
  const hits: Partial<ImpactHit>[] = SWEEPS.includes(id) ? [{}, { knocked: true }] : [{}];
  return hits.flatMap((variant) => [
    ...ROUND.map((where) => blow(0.05, { ...variant, tall: STANDING }, where)),
    ...LOST_FACING.map((facing) =>
      blow(0.05, { ...variant, facing }, { caster: undefined, casterFeet: undefined }),
    ),
  ]);
}

describe("Strength, the edge out of the bar bands (#5652)", () => {
  it("bands every standing body under its drawn health bar: the line under the bar, the column round it", () => {
    for (const tall of [STANDING, CASTER_TALL]) {
      const feet = { x: 300, y: 300 };
      const barBottom =
        feet.y -
        ACTOR_RADIUS -
        stackOverheadRise(ACTOR_RADIUS, STANDING / ACTOR_RADIUS) -
        HEALTH_BAR_RISE +
        HEALTH_BAR_HEIGHT;
      expect(lineY({ at: feet, tall })).toBeGreaterThanOrEqual(barBottom);
    }
    expect(HEALTH_BAR_WIDTH / 2).toBeLessThanOrEqual(COLUMN);
  });

  it.each(BLOWS)(
    "%s: no edge point enters the Warrior's or the foe's bar band, from any side",
    (id) => {
      const entered: string[] = [];
      for (const frame of sweptFrames(id)) {
        const foe = frame.hits[0] ?? hit();
        const own = frame.casterFeet;
        for (const point of edgeOf(air(id, frame)).flatMap(traced)) {
          const where = `from ${JSON.stringify(frame.casterFeet)} at ${JSON.stringify(point)}`;
          if (inBand(point, foe.at, foe.tall)) {
            entered.push(`${where}, the foe's`);
          }
          if (own !== undefined && inBand(point, own, CASTER_TALL)) {
            entered.push(`${where}, the Warrior's`);
          }
        }
      }
      expect(entered.slice(0, 5)).toEqual([]);
    },
  );

  it("still cuts the foe from due north, from the side; from due south, where its chest is in the Warrior's band, the edge is left out", () => {
    // Farther north the kept swing radius lifts the fan's tip over the foe's line from either side.
    for (const away of [40, 45]) {
      const edgeFrom = (y: number) => {
        const feet = { x: 300, y };
        return edgeOf(
          air("warrior.power-attack", blow(0.05, {}, { caster: feet, casterFeet: feet })),
        );
      };
      expect(edgeFrom(300 - away).length, `from ${String(away)} u north`).toBeGreaterThan(0);
      expect(edgeFrom(300 + away), `from ${String(away)} u south`).toEqual([]);
    }
  });

  it("from 40 u south at 75 degrees, nothing of the edge is over the Warrior's line in its column, and the bite stays", () => {
    const angle = (75 * Math.PI) / 180;
    const feet = { x: 300 + Math.cos(angle) * 40, y: 300 + Math.sin(angle) * 40 };
    for (const id of BLOWS) {
      const frame = blow(0.05, { tall: STANDING }, { caster: feet, casterFeet: feet });
      const drawn = air(id, frame);
      for (const point of edgeOf(drawn).flatMap(traced)) {
        expect(
          overBand(point, { at: feet, tall: CASTER_TALL }),
          `${id} at ${JSON.stringify(point)}`,
        ).toBe(false);
      }
      expect(coloured(drawn, STEEL_EDGE).length, id).toBeGreaterThan(0);
    }
  });

  it.each(BLOWS)(
    "%s: paints exactly today's edge wherever today's already clears: from the west always, and east or lost when it does",
    (id) => {
      const east = { x: 338, y: 300 };
      const lost = { caster: undefined, casterFeet: undefined };
      const listed = [
        blow(0.05),
        blow(0.05, {}, { caster: east, casterFeet: east }),
        blow(0.05, { facing: { x: 1, y: 0 } }, lost),
        blow(0.05, { facing: { x: -1, y: 0 } }, lost),
      ];
      const variants: Partial<ImpactHit>[] = SWEEPS.includes(id) ? [{}, { knocked: true }] : [{}];
      const frames = [
        ...variants.flatMap((variant) =>
          listed.map((base) => ({ ...base, hits: [hit({ ...base.hits[0], ...variant })] })),
        ),
        ...sweptFrames(id),
      ];
      for (const frame of frames) {
        const foe = frame.hits[0] ?? hit();
        const swing = swingOf(frame, foe);
        const shape: EdgeShape = { ...EDGES[id], ...(foe.knocked ? { stop: CAUGHT } : {}) };
        const today = edgeOf(
          marks((painter) => {
            paintEdge(painter, swing.centre, swing.chest, shape, 1);
            if (shape.short === true) {
              paintSpeed(painter, swing.centre, swing.chest, 1);
            }
          }),
        );
        // Today's clears when nothing along its lines, widened by half the iron outline, enters a band.
        const widened = (p: Point, feet: Point, tall: number) =>
          [-2.1, 0, 2.1].some((dx) =>
            [-2.1, 0, 2.1].some((dy) => inBand({ x: p.x + dx, y: p.y + dy }, feet, tall)),
          );
        const clears = today
          .flatMap(traced)
          .every(
            (p) =>
              !widened(p, foe.at, foe.tall) &&
              (frame.casterFeet === undefined || !widened(p, frame.casterFeet, CASTER_TALL)),
          );
        if (frame.casterFeet === WARRIOR.casterFeet) {
          expect(clears, "from the west").toBe(true);
        }
        if (clears) {
          expect(edgeOf(air(id, frame))).toEqual(today);
        }
      }
    },
  );

  it("keeps the side it chose for the blow's life while the Warrior walks across due north of the foe", () => {
    const at = (degrees: number): Point => {
      const angle = (-degrees * Math.PI) / 180;
      return { x: 300 + Math.cos(angle) * 45, y: 300 + Math.sin(angle) * 45 };
    };
    const centreAt = (age: number, feet: Point, seed: number): Point | undefined => {
      const frame = land(age, {}, { caster: feet, casterFeet: feet, seed });
      const foe = frame.hits[0] ?? hit();
      return edgeCentre(frame, foe, swingOf(frame, foe), {}, false);
    };
    // Fresh, each side of due north turns its own way.
    const east = centreAt(0.02, at(80), 1);
    const west = centreAt(0.02, at(90), 2);
    expect(Math.sign((east?.x ?? 300) - 300)).toBe(1);
    expect(Math.sign((west?.x ?? 300) - 300)).toBe(-1);
    // One blow, the Warrior walking from 80 to 90 degrees: it stays east, a step at a time.
    let before = centreAt(0.02, at(80), 3);
    for (let step = 1; step <= 10; step += 1) {
      const now = centreAt(0.02 + step * 0.02, at(80 + step), 3);
      expect(Math.sign((now?.x ?? 300) - 300), `at ${String(80 + step)} degrees`).toBe(1);
      const moved = Math.hypot((now?.x ?? 0) - (before?.x ?? 0), (now?.y ?? 0) - (before?.y ?? 0));
      expect(moved).toBeLessThan(5);
      before = now;
    }
    // The blow is over: the next strike with that seed chooses again.
    expect(Math.sign((centreAt(0.01, at(90), 3)?.x ?? 300) - 300)).toBe(-1);
  });

  it.each(BLOWS)("%s: the moved edge stays inside its bounds and its casterBounds", (id) => {
    const art = impactOf(id);
    for (const frame of sweptFrames(id)) {
      const boxes = [
        art.bounds(frame.at.x, frame.at.y, frame.radius),
        ...(frame.caster === undefined ? [] : [art.casterBounds?.(frame.caster)]),
      ];
      for (const point of edgeOf(air(id, frame)).flatMap((mark) => mark.points)) {
        expect(boxes.some((box) => box !== undefined && inside(box, point))).toBe(true);
      }
    }
  });
});

describe("Shield Bash (#5451)", () => {
  const bash = "warrior.shield-bash";

  it("draws nothing with no shield in hand: no marked hit, no knocked one", () => {
    expect(painted(bash, land(0.05, { damage: 0 }))).toEqual([]);
    expect(painted(bash, strike(0.05, { ...WARRIOR, hits: [] }))).toEqual([]);
  });

  it("raises the kite on its marked Warrior, and drops the attacker its trigger knocked", () => {
    const raised = air(bash, land(0.05, { damage: 0, marked: true }));
    expect(raised.length).toBeGreaterThan(0);
    expect(ground(bash, land(0.05, { damage: 0, marked: true }))).toEqual([]);
    const ticks = ground(bash, land(0.2, { damage: 0, knocked: true })).filter(
      (mark) => mark.colour === IRON && mark.width === 1.6,
    );
    expect(ticks).toHaveLength(3);
  });

  it("wears the kite at the off hand, never a ring", () => {
    const art = bodyArt(bash);
    const worn = marks((painter) => {
      art.paintUnder(painter, onBody(12));
      art.paintOver(painter, onBody(12));
    });
    expect(worn.some((mark) => mark.name === "strokeCircle")).toBe(false);
    const kite = kiteOn(onBody(12));
    expect(kite.x).toBeGreaterThan(200);
    const box = art.bounds(200, 300, 14, 14);
    for (const point of worn.flatMap((mark) => mark.points)) {
      expect(inside(box, point)).toBe(true);
    }
  });

  it("ends with the guard's spark only on a block, and fades on running out", () => {
    const end = bodyArt(bash).end;
    if (end === undefined) {
      throw new Error("no end");
    }
    const ended = (frame: ReturnType<typeof onBody>, t: number) =>
      marks((painter) => end.paint(painter, frame, t));
    expect(coloured(ended(onBody(16), 0.3), SPARK)).toEqual([]);
    const blocked = onBody(16, { guardBeat: { kind: "blocked", at: 15.95 } });
    expect(coloured(ended(blocked, 0.3), SPARK).length).toBeGreaterThan(0);
    // Its own block landing after the look left the snapshot lights it too.
    const late = onBody(16, { guardBeat: { kind: "blocked", at: 16.05 } });
    expect(coloured(ended(late, 0.3), SPARK).length).toBeGreaterThan(0);
    const missed = onBody(16, { guardBeat: { kind: "missed", at: 15.95 } });
    expect(coloured(ended(missed, 0.3), SPARK)).toEqual([]);
    const faded = ended(onBody(16), 0.9).map((mark) => mark.alpha);
    expect(Math.max(...faded)).toBeLessThan(0.2);
    expect(ended(onBody(16, { reducedMotion: true }), 0.9)).toEqual(
      ended(onBody(16, { reducedMotion: true }), 0.1),
    );
  });
});

describe("Headbutt (#5451)", () => {
  const butt = "warrior.headbutt";
  const cast = signatureOf(butt)?.cast;
  const brow = (
    beat: Parameters<NonNullable<typeof cast>["paintAir"]>[1]["beat"],
    reducedMotion = false,
  ) =>
    marks((painter) =>
      cast?.paintAir(painter, {
        hand: { x: 220, y: 285 },
        feet: { x: 200, y: 300 },
        beat,
        corpses: [],
        facing: { x: 1, y: 0 },
        clock: 0,
        reducedMotion,
        seed: 3,
      }),
    );

  it("lowers the brow toward the hand as the bar fills", () => {
    const at = (progress: number) => {
      const points = brow({ phase: "casting", skillId: butt, progress, seconds: 0.75 }).flatMap(
        (mark) => mark.points,
      );
      return points.reduce((sum, p) => sum + p.x, 0) / points.length;
    };
    expect(at(1)).toBeGreaterThan(at(0));
  });

  it("fades the brow once stopped, cut at once under reduced motion", () => {
    expect(brow({ phase: "stopped", skillId: butt, since: 0.5, progress: 0.4 })).toEqual([]);
    expect(
      brow({ phase: "stopped", skillId: butt, since: 0.01, progress: 0.4 }).length,
    ).toBeGreaterThan(0);
    expect(brow({ phase: "stopped", skillId: butt, since: 0.01, progress: 0.4 }, true)).toEqual([]);
  });

  it("butts at the foe's head with no edge: the bite at head height and the heavy stamp", () => {
    const drawn = air(butt, land(0.05));
    expect(edgeLine(drawn)).toBeUndefined();
    const highest = Math.min(...drawn.flatMap((mark) => mark.points).map((p) => p.y));
    expect(highest).toBeLessThan(300 - 28 * 0.8);
    expect(ground(butt, land(0.05)).length).toBeGreaterThan(0);
  });
});
