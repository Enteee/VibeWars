import { describe, expect, it } from "vitest";
import type { Box } from "./graphics-cull.js";
import { RITUALIST_SIGNATURES } from "./signatures/ritualist.js";
import { hit, marks, onBody, strike, type Mark } from "./signatures/test-support.js";
import {
  type CastFrame,
  type ImpactArt,
  type ImpactFrame,
  type ImpactHit,
  type OnBodyArt,
  type OnBodyFrame,
  onBodyOf,
  type Point,
} from "./skill-signatures.js";
import {
  ASH_KINDS,
  ashSeat,
  ashTag,
  ashTagAt,
  CROWN,
  CROWNS,
  heldAshes,
  lid,
  weaponHandOf,
} from "./spirit-ash-vocab.js";
import { BITE_SECONDS, PAYOUT_SECONDS, xikoLit } from "./spirit-ashes.js";
import { TALLEST_BODY } from "./spirit-menders.js";
import { urnLidAt } from "./spirit-weapon-vocab.js";
import { ASH_DARK, ASH_PALE, SPIRIT_CORE, SPIRIT_GREEN } from "./spirit-vocab.js";
import { SETTLE_SECONDS, SHED_SECONDS } from "./spirit-weapons.js";

const SEVEN = [
  ["ritualist.protective-was-kaolai", "protective-was-kaolai", "kaolai"],
  ["ritualist.generous-was-tsungrai", "generous-was-tsungrai", "tsungrai"],
  ["ritualist.defiant-was-xinrae", "defiant-was-xinrae", "xinrae"],
  ["ritualist.blind-was-mingson", "blind-was-mingson", "mingson"],
  ["ritualist.pure-was-li-ming", "pure-was-li-ming", "liming"],
  ["ritualist.resilient-was-xiko", "resilient-was-xiko", "xiko"],
  ["ritualist.lively-was-naomei", "lively-was-naomei", "naomei"],
] as const;
const XIKO = "ritualist.resilient-was-xiko";
const KAOLAI = "ritualist.protective-was-kaolai";

/** Eight facings round the compass, up-right among them. */
const FACINGS: readonly Point[] = Array.from({ length: 8 }, (_, index) => {
  const a = (index / 8) * 2 * Math.PI;
  return { x: Math.cos(a), y: Math.sin(a) };
});
/** A player, a short creature and the tallest body. */
const BODIES = [
  { tall: 28, radius: 14 },
  { tall: 12, radius: 9 },
  { tall: TALLEST_BODY, radius: 22 },
];

function signature(id: string) {
  const found = RITUALIST_SIGNATURES[id];
  if (found?.cast === undefined || found.onBody === undefined || found.impact === undefined) {
    throw new Error(`${id} lacks a hook`);
  }
  return { cast: found.cast, onBody: found.onBody, impact: found.impact };
}

/** A player body of 28 px at 200, 300 holding `statusId`, applied at 10 s, now 20 s. */
function holder(statusId: string, at: Partial<OnBodyFrame> = {}): OnBodyFrame {
  return onBody(20, { statusId, tall: 28, radius: 14, worn: [statusId], ...at });
}

function worn(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
  return marks((painter) => {
    art.paintUnder(painter, frame);
    art.paintOver(painter, frame);
  });
}

function ended(art: OnBodyArt, frame: OnBodyFrame, t: number): Mark[] {
  return marks((painter) => art.end?.paint(painter, frame, t));
}

function struck(art: ImpactArt, frame: ImpactFrame): Mark[] {
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

function casting(at: Partial<CastFrame> = {}): CastFrame {
  return {
    hand: { x: 210, y: 280 },
    feet: { x: 200, y: 300 },
    facing: { x: 1, y: 0 },
    beat: { phase: "casting", skillId: "x", progress: 0.5, seconds: 1 },
    corpses: [],
    clock: 20,
    reducedMotion: false,
    seed: 3,
    ...at,
  };
}

function cast(id: string, frame: CastFrame): Mark[] {
  const art = signature(id).cast;
  return marks((painter) => {
    art.paintGround(painter, frame);
    art.paintAir(painter, frame);
  });
}

/** The core spent on a stroke: a lit lid rim or tag. */
const lit = (all: Mark[]): boolean =>
  all.some((m) => m.colour === SPIRIT_CORE && m.name !== "fillPoints");

/** The highest point any mark reaches, world y. */
const highest = (all: Mark[]): number =>
  all.reduce((top, mark) => Math.min(top, ...mark.points.map((p) => p.y)), Infinity);

function inside(box: Box, all: Mark[]): boolean {
  return all.every((mark) =>
    mark.points.every(
      (p) => p.x >= box.left && p.x <= box.right && p.y >= box.top && p.y <= box.bottom,
    ),
  );
}

/** Each payout's hit, on a body `tall` high at `x`. */
function payouts(tall: number, x = 300) {
  const at = { x, y: 300 };
  const none = { damage: 0, tall, at };
  return {
    settle: hit({ ...none, healed: 1 }),
    take: hit({ ...none, damage: 1 }),
    dusting: hit({ ...none, applied: ["blind"] }),
    cleanse: hit({ ...none, removed: 1, removedIds: ["bleeding"] }),
    condense: hit({ ...none, raised: true }),
  };
}

describe("Restoration, the paying ashes (#5603)", () => {
  it.each(SEVEN)("%s has a cast, the urn on its holder and a payout", (id, status) => {
    expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([
      "cast",
      "impact",
      "onBody",
    ]);
    expect(onBodyOf(status)?.skillId).toBe(id);
    expect("casterBounds" in signature(id).impact).toBe(false);
    expect(signature(id).impact.removalHits === true).toBe(
      id === "ritualist.pure-was-li-ming" || id === XIKO,
    );
  });

  describe("the lids and the tags", () => {
    it("draws each of the sixteen its own lid and its own tag (#5661, #5679)", () => {
      const lids = ASH_KINDS.map((kind) =>
        JSON.stringify(marks((p) => lid(p, kind, { x: 0, y: 0 }))),
      );
      const tags = ASH_KINDS.map((kind) =>
        JSON.stringify(marks((p) => ashTag(p, kind, { x: 0, y: 0 }))),
      );
      expect(new Set(lids).size).toBe(16);
      expect(new Set(tags).size).toBe(16);
    });

    it("measures the crowns off the lids, the knot's the tallest at 4.25 urn units", () => {
      expect(CROWNS.xiko).toBeCloseTo(4.25);
      expect(CROWN).toBe(CROWNS.xiko);
      for (const kind of ASH_KINDS) {
        expect(CROWNS[kind]).toBeGreaterThanOrEqual(1.5);
        expect(CROWNS[kind]).toBeLessThanOrEqual(CROWN);
      }
    });

    it("never spends the core or the green on an unlit lid but the hinge's gap", () => {
      for (const kind of ASH_KINDS) {
        const all = marks((p) => {
          lid(p, kind, { x: 0, y: 0 });
          ashTag(p, kind, { x: 0, y: 0 });
        });
        expect(all.some((m) => m.colour === SPIRIT_CORE)).toBe(false);
        expect(all.some((m) => m.colour === SPIRIT_GREEN)).toBe(kind === "naomei");
      }
    });
  });

  describe("held", () => {
    it("paints each of the seven its own lid and tag on the same urn in the same seat", () => {
      const looks = SEVEN.map(([id, status]) =>
        JSON.stringify(worn(signature(id).onBody, holder(status))),
      );
      expect(new Set(looks).size).toBe(7);
      for (const facing of FACINGS) {
        // The urn itself, its first six marks, sits in one seat whatever the lid.
        const urns = SEVEN.map(([, , kind]) =>
          JSON.stringify(
            marks((painter) =>
              heldAshes(
                painter,
                kind,
                { at: { x: 200, y: 300 }, tall: 28, radius: 14, facing },
                () => 0.5,
              ),
            ).slice(0, 6),
          ),
        );
        expect(new Set(urns).size).toBe(1);
      }
    });

    it.each(SEVEN)("%s: unlit at rest, even with a condition on", (id, status) => {
      const art = signature(id).onBody;
      expect(lit(worn(art, holder(status)))).toBe(false);
      if (id !== XIKO) {
        expect(lit(worn(art, holder(status, { worn: [status, "bleeding", "pacifism"] })))).toBe(
          false,
        );
      }
    });

    it("lights Xiko under a condition or a hex, by catalog category, never under itself or an enchantment", () => {
      const art = signature(XIKO).onBody;
      const at = (ids: string[]) => worn(art, holder("resilient-was-xiko", { worn: ids }));
      expect(lit(at(["resilient-was-xiko", "bleeding"]))).toBe(true);
      expect(lit(at(["resilient-was-xiko", "pacifism"]))).toBe(true);
      expect(lit(at(["resilient-was-xiko", "boon-of-creation"]))).toBe(false);
      expect(lit(at(["resilient-was-xiko"]))).toBe(false);
      expect(xikoLit({ worn: ["resilient-was-xiko", "unknown-status"] })).toBe(false);
    });

    it("lights and unlights Xiko under reduced motion too", () => {
      const art = signature(XIKO).onBody;
      const at = (ids: string[]) =>
        worn(art, holder("resilient-was-xiko", { worn: ids, reducedMotion: true }));
      expect(lit(at(["resilient-was-xiko", "bleeding"]))).toBe(true);
      expect(lit(at(["resilient-was-xiko"]))).toBe(false);
    });

    it.each(SEVEN)(
      "%s: the urn forms in the hand over the first 0.4 s, then is held",
      (id, status) => {
        const art = signature(id).onBody;
        const age = (s: number) => worn(art, holder(status, { clock: 10 + s }));
        expect(age(0.1)).not.toEqual(age(0.3));
        expect(age(SETTLE_SECONDS + 0.01).length).toBeLessThan(age(0.1).length);
      },
    );

    it.each(SEVEN)("%s: held still under reduced motion, the forming too", (id, status) => {
      const art = signature(id).onBody;
      const at = (clock: number) => worn(art, holder(status, { clock, reducedMotion: true }));
      expect(at(10.1)).toEqual(at(20));
      expect(at(20)).toEqual(at(21.3));
    });
  });

  describe("the cast", () => {
    it.each(SEVEN)("%s: ash gathers into the off hand, the urn condensing late", (id) => {
      const early = cast(
        id,
        casting({ beat: { phase: "casting", skillId: id, progress: 0.2, seconds: 1 } }),
      );
      const late = cast(
        id,
        casting({ beat: { phase: "casting", skillId: id, progress: 0.9, seconds: 1 } }),
      );
      expect(early.length).toBeGreaterThan(0);
      expect(late.length).toBeGreaterThan(early.length);
      expect(cast(id, casting({ beat: { phase: "released", skillId: id, since: 0.1 } }))).toEqual(
        [],
      );
    });

    it("drifts off stopped short, no urn; nothing under reduced motion", () => {
      const stopped = (reducedMotion: boolean) =>
        cast(
          KAOLAI,
          casting({
            reducedMotion,
            beat: { phase: "stopped", skillId: KAOLAI, since: 0.1, progress: 0.6 },
          }),
        );
      expect(stopped(false).length).toBeGreaterThan(0);
      expect(stopped(false).some((m) => m.name === "fillPoints" && m.colour === SPIRIT_GREEN)).toBe(
        false,
      );
      expect(stopped(true)).toEqual([]);
    });
  });

  describe("the drop", () => {
    it.each(SEVEN)("%s: the same unlit tip for every end, whoever spent it", (id, status) => {
      const art = signature(id).onBody;
      expect(art.end?.seconds).toBe(SHED_SECONDS);
      for (const t of [0.2, 0.6, 0.9]) {
        const plain = ended(art, holder(status), t);
        expect(plain.length).toBeGreaterThan(0);
        expect(lit(plain)).toBe(false);
        expect(ended(art, holder(status, { spentBy: id }), t)).toEqual(plain);
        expect(ended(art, holder(status, { spentBy: "ritualist.mighty-was-vorizun" }), t)).toEqual(
          plain,
        );
        expect(ended(art, holder(status, { endedBySwing: true }), t)).toEqual(plain);
      }
      // Xiko's end is unlit even under a hex.
      expect(lit(ended(art, holder(status, { worn: [status, "pacifism"] }), 0.2))).toBe(false);
    });

    it("tips and falls, the ash running out low; under reduced motion the fallen urn, still", () => {
      const art = signature(KAOLAI).onBody;
      const lowest = (all: Mark[]) => Math.max(...all.flatMap((m) => m.points.map((p) => p.y)));
      const frame = holder("protective-was-kaolai");
      expect(lowest(ended(art, frame, 0.9))).toBeGreaterThan(lowest(ended(art, frame, 0)) + 10);
      const still = { ...frame, reducedMotion: true };
      expect(ended(art, still, 0.1)).toEqual(ended(art, still, 0.9));
      expect(lowest(ended(art, still, 0.1))).toBeGreaterThan(lowest(worn(art, frame)));
    });
  });

  describe("the payout", () => {
    const art = () => signature(KAOLAI).impact;
    const play = (hits: ImpactHit[], age = 0.3, reducedMotion = false) =>
      struck(art(), strike(age, { hits, reducedMotion }));
    const p = payouts(28);

    it("settles a healed body: a core stub to the knee and the green glow, no thread", () => {
      const all = play([p.settle]);
      const stub = all.filter((m) => m.name === "lineBetween" && m.colour === SPIRIT_CORE);
      expect(stub).toHaveLength(1);
      const [a, b] = stub[0]?.points ?? [];
      expect(a?.x).toBe(b?.x);
      expect(Math.abs((a?.y ?? 0) - (b?.y ?? 99))).toBeLessThanOrEqual(8);
      expect(all.some((m) => m.colour === SPIRIT_GREEN)).toBe(true);
    });

    it("takes from a hurt body: the dark ring on the ground, the ash lifting, no core", () => {
      const all = play([p.take]);
      expect(all.some((m) => m.name === "strokePoints" && m.colour === ASH_DARK)).toBe(true);
      expect(all.some((m) => m.colour === SPIRIT_CORE)).toBe(false);
    });

    it("dusts a blinded body: board A's band across the eyes", () => {
      const all = play([p.dusting]);
      const band = all.find((m) => m.name === "lineBetween" && m.colour === ASH_PALE);
      expect(band?.points[0]?.y).toBeCloseTo(300 - 28 * 0.85);
    });

    it("cleanses a body that lost a status, and condenses a raised one", () => {
      expect(play([p.cleanse]).length).toBeGreaterThan(0);
      expect(play([p.condense]).length).toBeGreaterThan(0);
      expect(play([p.cleanse])).not.toEqual(play([p.condense]));
    });

    it("draws each payout apart, and nothing for the cast's mark or no hits", () => {
      const looks = Object.values(p).map((h) => JSON.stringify(play([h])));
      expect(new Set(looks).size).toBe(5);
      const mark = hit({ damage: 0, marked: true, applied: ["protective-was-kaolai"] });
      for (const frame of [strike(0.3, { hits: [mark] }), strike(0.3, { hits: [] })]) {
        expect(art().life(frame)).toBe(0);
        expect(struck(art(), frame)).toEqual([]);
      }
      expect(art().life(strike(0, { hits: [mark, p.settle] }))).toBe(PAYOUT_SECONDS);
    });

    it("plays at every hit, however far apart, and is gone once played", () => {
      const far = payouts(28, 2000).settle;
      const all = play([p.settle, far]);
      expect(all.some((m) => m.points.some((q) => q.x > 1900))).toBe(true);
      expect(play([p.settle], PAYOUT_SECONDS + 0.01)).toEqual([]);
    });

    it("stands as its last frame under reduced motion", () => {
      for (const h of Object.values(p)) {
        expect(play([h], 0.05, true)).toEqual(play([h], 0.5, true));
      }
    });

    it("is the same size for any amount", () => {
      const small = hit({ damage: 0, healed: 1, healedFor: 5 });
      const big = hit({ damage: 0, healed: 1, healedFor: 244 });
      expect(play([small])).toEqual(play([big]));
    });
  });

  describe("on any body, at any facing", () => {
    /** Every frame the urn paints on a body: forming, held, lit, each end beat, moving and still. */
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        const at = { ...frame, reducedMotion };
        for (const age of [0, 0.1, 0.25, 0.35, 5, 5.7]) {
          out.push(...worn(art, { ...at, clock: 10 + age }));
        }
        for (const t of [0, 0.2, 0.5, 0.8, 1]) {
          out.push(...ended(art, at, t));
        }
      }
      return out;
    }

    function everyStrike(art: ImpactArt, tall: number): Mark[] {
      const hits = Object.values(payouts(tall));
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.1, 0.25, 0.35, 0.45, 0.59]) {
          out.push(...struck(art, strike(age, { hits, reducedMotion })));
        }
      }
      return out;
    }

    it.each(SEVEN)("%s: nothing reaches r+8 over any body", (id, status) => {
      const { onBody: art, impact } = signature(id);
      for (const body of BODIES) {
        const line = 300 - body.tall - 8;
        for (const facing of FACINGS) {
          for (const ids of [[status], [status, "bleeding"]]) {
            const frame = holder(status, { ...body, facing, worn: ids });
            expect(
              highest(everything(art, frame)),
              `facing ${JSON.stringify(facing)}`,
            ).toBeGreaterThanOrEqual(line - 1e-9);
          }
        }
        expect(highest(everyStrike(impact, body.tall))).toBeGreaterThanOrEqual(line - 1e-9);
      }
    });

    it.each(SEVEN)("%s: the cast stays under its caster's line at any facing", (id) => {
      const line = 300 - 28 - 8;
      for (const facing of FACINGS) {
        for (const progress of [0, 0.3, 0.6, 1]) {
          const all = cast(
            id,
            casting({ facing, beat: { phase: "casting", skillId: id, progress, seconds: 1 } }),
          );
          expect(highest(all)).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it("seats every lid, as drawn, with its top at or under r+7.5 at every facing", () => {
      for (const body of BODIES) {
        const line = 300 - body.tall - 8;
        for (const facing of FACINGS) {
          const b = ashSeat({ at: { x: 200, y: 300 }, ...body, facing });
          for (const [, , kind] of SEVEN) {
            const drawn = marks((painter) => lid(painter, kind, urnLidAt(b, 0, facing)));
            expect(highest(drawn)).toBeGreaterThanOrEqual(line + 0.5 - 1e-9);
          }
        }
      }
    });

    it.each(SEVEN)(
      "%s: everything stays in its bounds, the urn off the disc and the run included",
      (id, status) => {
        const { onBody: art, impact } = signature(id);
        for (const body of BODIES) {
          for (const facing of FACINGS) {
            const frame = holder(status, { ...body, facing });
            expect(
              inside(art.bounds(200, 300, body.tall, body.radius), everything(art, frame)),
            ).toBe(true);
          }
          expect(inside(impact.bounds(300, 300, 14), everyStrike(impact, body.tall))).toBe(true);
          expect(
            inside(
              impact.hitBounds?.({ x: 300, y: 300 }) ?? impact.bounds(0, 0, 0),
              everyStrike(impact, body.tall),
            ),
          ).toBe(true);
        }
      },
    );
  });
});

const THREE = [
  ["ritualist.tranquil-was-tanasen", "tranquil-was-tanasen", "tanasen"],
  ["ritualist.vengeful-was-khanhei", "vengeful-was-khanhei", "khanhei"],
  ["ritualist.vocal-was-sogolon", "vocal-was-sogolon", "sogolon"],
] as const;
const KHANHEI = "ritualist.vengeful-was-khanhei";
/** A player, a binding spirit's flat body (tall its radius), a short creature and the tallest body. */
const ALL_BODIES = [
  { tall: 28, radius: 14 },
  { tall: 12.5, radius: 12.5 },
  { tall: 12, radius: 9 },
  { tall: TALLEST_BODY, radius: 22 },
];

describe("Restoration, the held ashes (#5604)", () => {
  /** The marks in `inner` all appear, in order, inside `outer`. */
  const holds = (outer: Mark[], inner: Mark[]): boolean => {
    const all = outer.map((m) => JSON.stringify(m)).join("\n");
    return all.includes(inner.map((m) => JSON.stringify(m)).join("\n"));
  };

  it.each(THREE)(
    "%s has a cast, the urn on its holder and an impact, none at its caster",
    (id, status) => {
      expect(Object.keys(RITUALIST_SIGNATURES[id] ?? {}).sort()).toEqual([
        "cast",
        "impact",
        "onBody",
      ]);
      expect(onBodyOf(status)?.skillId).toBe(id);
      expect("casterBounds" in signature(id).impact).toBe(false);
      expect(signature(id).impact.removalHits).toBeUndefined();
    },
  );

  it.each(THREE)(
    "%s: paints its own lid and its own tag on board B's urn, in the one seat",
    (id, status, kind) => {
      for (const facing of FACINGS) {
        const frame = holder(status, { facing });
        const all = worn(signature(id).onBody, frame);
        const b = ashSeat({ at: frame.at, tall: 28, radius: 14, facing });
        expect(
          holds(
            all,
            marks((p) => lid(p, kind, urnLidAt(b, 0, facing))),
          ),
        ).toBe(true);
        expect(
          holds(
            all,
            marks((p) =>
              ashTag(p, kind, ashTagAt({ at: frame.at, tall: 28, radius: 14, facing }, b)),
            ),
          ),
        ).toBe(true);
        for (const [, , other] of [...SEVEN, ...THREE]) {
          if (other !== kind) {
            expect(
              holds(
                all,
                marks((p) => lid(p, other, urnLidAt(b, 0, facing))),
              ),
            ).toBe(false);
          }
        }
      }
      const looks = [...SEVEN, ...THREE].map(([oid, ostatus]) =>
        JSON.stringify(worn(signature(oid).onBody, holder(ostatus))),
      );
      expect(new Set(looks).size).toBe(10);
      expect(lit(worn(signature(id).onBody, holder(status, { worn: [status, "bleeding"] })))).toBe(
        false,
      );
    },
  );

  it.each(THREE)("%s: the plain unlit tip for every end", (id, status) => {
    const art = signature(id).onBody;
    expect(art.end?.seconds).toBe(SHED_SECONDS);
    for (const t of [0.2, 0.6, 0.9]) {
      const plain = ended(art, holder(status), t);
      expect(plain.length).toBeGreaterThan(0);
      expect(lit(plain)).toBe(false);
      expect(ended(art, holder(status, { spentBy: id }), t)).toEqual(plain);
      expect(ended(art, holder(status, { endedBySwing: true }), t)).toEqual(plain);
    }
  });

  it("Tanasen's and Sogolon's impact draws nothing for the cast's mark", () => {
    for (const id of ["ritualist.tranquil-was-tanasen", "ritualist.vocal-was-sogolon"]) {
      const frame = strike(0.1, { hits: [hit({ damage: 0, marked: true })] });
      expect(signature(id).impact.life(frame)).toBe(0);
      expect(struck(signature(id).impact, frame)).toEqual([]);
    }
  });

  describe("Khanhei's bite", () => {
    const art = () => signature(KHANHEI).impact;
    const attacker = hit({ damage: 1, at: { x: 300, y: 300 }, facing: { x: 1, y: 0 } });
    const holderHit = hit({ damage: 0, healed: 1, at: { x: 330, y: 300 } });
    const mark = hit({ damage: 0, marked: true, applied: ["vengeful-was-khanhei"] });

    it("bites a hit with damage 1: the barb lit at its weapon hand, three flakes off it", () => {
      const all = struck(art(), strike(0.1, { hits: [attacker] }));
      expect(art().life(strike(0, { hits: [attacker] }))).toBe(BITE_SECONDS);
      const hand = weaponHandOf(attacker.at, attacker.tall, attacker.facing);
      expect(hand.x).toBeGreaterThan(attacker.at.x);
      const core = all.filter((m) => m.colour === SPIRIT_CORE);
      expect(core.length).toBeGreaterThan(0);
      for (const m of core) {
        for (const p of m.points) {
          expect(Math.hypot(p.x - hand.x, p.y - hand.y)).toBeLessThan(5);
        }
      }
      expect(all.some((m) => m.colour === SPIRIT_GREEN)).toBe(false);
      // The hand follows the facing.
      const left = struck(
        art(),
        strike(0.1, { hits: [hit({ damage: 1, facing: { x: -1, y: 0 } })] }),
      );
      const leftCore = left.find((m) => m.colour === SPIRIT_CORE);
      expect(leftCore?.points[0]?.x ?? 999).toBeLessThan(300);
    });

    it("settles the holder only when its steal healed, nothing at a hit that only bit", () => {
      const settled = struck(art(), strike(0.4, { hits: [holderHit] }));
      expect(settled.some((m) => m.name === "lineBetween" && m.colour === SPIRIT_CORE)).toBe(true);
      expect(art().life(strike(0, { hits: [holderHit] }))).toBe(PAYOUT_SECONDS);
      const both = struck(art(), strike(0.1, { hits: [attacker, holderHit] }));
      expect(both.some((m) => m.points.some((p) => p.x > 320))).toBe(true);
      expect(
        struck(art(), strike(0.4, { hits: [attacker] })).some((m) => m.colour === SPIRIT_GREEN),
      ).toBe(false);
    });

    it("draws nothing for the cast's mark, nor with no hits", () => {
      for (const frame of [
        strike(0.1, { hits: [mark] }),
        strike(0.1, { hits: [] }),
        strike(0.1, { hits: [{ ...attacker, marked: true }] }),
      ]) {
        expect(art().life(frame)).toBe(0);
        expect(struck(art(), frame)).toEqual([]);
      }
    });

    it("bites each attacker in a pack, one size for every hit, and is gone once played", () => {
      const pack = [0, 1, 2].map((i) => hit({ damage: 1, at: { x: 260 + 40 * i, y: 300 } }));
      const all = struck(art(), strike(0.1, { hits: pack }));
      const lits = all.filter((m) => m.colour === SPIRIT_CORE && m.name === "strokePoints");
      expect(lits).toHaveLength(3);
      const big = hit({ damage: 1, healthLost: 200 });
      expect(struck(art(), strike(0.1, { hits: [big] }))).toEqual(
        struck(art(), strike(0.1, { hits: [attacker] })),
      );
      expect(struck(art(), strike(BITE_SECONDS + 0.01, { hits: [attacker] }))).toEqual([]);
    });

    it("is the lit barb held for the bite's life under reduced motion, no flakes", () => {
      const still = (age: number) =>
        struck(art(), strike(age, { hits: [attacker], reducedMotion: true }));
      expect(art().life(strike(0, { hits: [attacker], reducedMotion: true }))).toBe(BITE_SECONDS);
      expect(lit(still(0))).toBe(true);
      expect(still(0).some((m) => m.colour === ASH_PALE)).toBe(false);
      // A frame slower than 20 fps still paints it, and the same still.
      expect(still(0.1)).toEqual(still(0));
      expect(still(BITE_SECONDS + 0.01)).toEqual([]);
      // The settle stands as its still for its 0.6 s.
      const settle = (age: number) =>
        struck(art(), strike(age, { hits: [holderHit], reducedMotion: true }));
      expect(settle(0.1)).toEqual(settle(0.5));
    });
  });

  describe("on any body, at any facing", () => {
    function everything(art: OnBodyArt, frame: OnBodyFrame): Mark[] {
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        const at = { ...frame, reducedMotion };
        for (const age of [0, 0.1, 0.25, 0.35, 5, 5.7]) {
          out.push(...worn(art, { ...at, clock: 10 + age }));
        }
        for (const t of [0, 0.2, 0.5, 0.8, 1]) {
          out.push(...ended(art, at, t));
        }
      }
      return out;
    }

    function everyBite(art: ImpactArt, body: { tall: number }, facing: Point): Mark[] {
      const hits = [
        hit({ damage: 1, tall: body.tall, facing }),
        hit({ damage: 0, healed: 1, tall: body.tall, facing }),
      ];
      const out: Mark[] = [];
      for (const reducedMotion of [false, true]) {
        for (const age of [0, 0.03, 0.1, 0.2, 0.29, 0.45, 0.59]) {
          out.push(...struck(art, strike(age, { hits, reducedMotion })));
        }
      }
      return out;
    }

    it.each(THREE)("%s: no urn point and no bite point reaches r+8 over its body", (id, status) => {
      const { onBody: art, impact } = signature(id);
      for (const body of ALL_BODIES) {
        const line = 300 - body.tall - 8;
        for (const facing of FACINGS) {
          const frame = holder(status, { ...body, facing });
          expect(highest(everything(art, frame))).toBeGreaterThanOrEqual(line - 1e-9);
          expect(highest(everyBite(impact, body, facing))).toBeGreaterThanOrEqual(line - 1e-9);
        }
      }
    });

    it.each(THREE)("%s: everything stays in its bounds", (id, status) => {
      const { onBody: art, impact } = signature(id);
      for (const body of ALL_BODIES) {
        for (const facing of FACINGS) {
          const frame = holder(status, { ...body, facing });
          expect(inside(art.bounds(200, 300, body.tall, body.radius), everything(art, frame))).toBe(
            true,
          );
          const all = everyBite(impact, body, facing);
          expect(inside(impact.bounds(300, 300, 14), all)).toBe(true);
          expect(
            inside(impact.hitBounds?.({ x: 300, y: 300 }) ?? impact.bounds(0, 0, 0), all),
          ).toBe(true);
        }
      }
    });

    it.each(THREE)("%s: held still under reduced motion", (id, status) => {
      const art = signature(id).onBody;
      const at = (clock: number) => worn(art, holder(status, { clock, reducedMotion: true }));
      expect(at(10.1)).toEqual(at(20));
      const end = (t: number) => ended(art, holder(status, { reducedMotion: true }), t);
      expect(end(0.1)).toEqual(end(0.9));
    });
  });
});
