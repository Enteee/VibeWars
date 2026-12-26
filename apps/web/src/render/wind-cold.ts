/**
 * The cold of the Dervish's Wind Prayers (epic #5273), as the asset-designer's
 * study draws it (docs/art/5273-water-cold-study.md, #5999). The cold is what
 * her wind carries: it bites the collar of `wind-prayers.ts`, rides out on a
 * closed ring and lands as ice stuck in the side of the foe toward her.
 *
 * Each worn cold is one sign on that collar, never a second collar: dark fangs
 * hanging off it, white icicles down the flanks, two cuts through it. They are
 * the screen's and never turn.
 *
 * A cast is one closed ring on the ground, from her feet to its reach, with
 * the Elementalist's shards standing on it. Grenth's own is dark, its fangs
 * point home, and a dark thread runs back to her from each foe it steals from.
 * An end that strikes has no ring: a straight ribbon to each foe, with a mote
 * for each condition it hands over, or a split in the rim it cracks.
 *
 * Under reduced motion the ring and the Twister stand whole at their reach for
 * a still flash, every landing lies in place as long, and no ribbon flies.
 */

import { AREA_ADJACENT, AREA_NEARBY } from "@vibewars/game-core";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import type { SignatureStrike } from "./combat-feedback.js";
import type { Box } from "./graphics-cull.js";
import { noise } from "./meteor-shower.js";
import {
  areaBox,
  capped,
  CASTER_HAND,
  clamp01,
  easeOut,
  none,
  STILL_FLASH,
  TURN,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  Point,
  SignaturePainter,
  SignatureTable,
} from "./skill-signatures.js";
import { ownHit } from "./steel-footing.js";
import {
  bodiesOf,
  paintRelease,
  paintStrip,
  reapAlpha,
  releaseTravel,
  stripOf,
} from "./steel-scythes.js";
import { along, lerpPoint, step, stroke, turn } from "./steel-vocab.js";
import { DEEP_TEAL, ICE, MIST, paintMist, TEAL } from "./water-strikes.js";
import {
  angleOf,
  ANSWER_FADE,
  ANSWER_IN,
  ANSWER_SECONDS,
  arc,
  deedBox,
  hurt,
  mantleAt,
  PALE_EDGE,
  paintLick,
  paintMote,
  paintRibbon,
  paintShard,
  paintSplashed,
  polar,
  RIBBON_SECONDS,
  RIME_WHITE,
  scaleOf,
  wornArt,
  type Answer,
  type SignPaint,
} from "./wind-prayers.js";

// Wind Prayers, the cold (I1).

/** How long a ring, the Twister and the puff take out, and when they are gone, s. */
export const COLD_OUT = 0.25;
export const COLD_SECONDS = 0.4;
/** How long the rime cap stays, s. */
export const CAP_SECONDS = 0.4;
/** How long a strip's sliver stays, s: `reapAlpha`'s whole and its fade. */
export const SLIVER_SECONDS = 0.6;

// --- The signs --------------------------------------------------------------------------

/** Grenth's Aura's fangs: where they hang round the chest, turns, how far out, radii, and their lengths, px. */
const FANGS = [0.61, 0.68, 0.75, 0.82, 0.89] as const;
const FANG_OUT = 0.76;
const FANG_LONG = 6;
const FANG_SHORT = 4.4;
/** Grenth's Fingers' icicles on each flank: how far aside and up they hang, radii, their length and width, px. */
const ICICLES = [
  { aside: 0.78, up: 0.3, long: 9.5, wide: 3 },
  { aside: 0.54, up: 0.36, long: 6.5, wide: 2.6 },
] as const;
/** Rending Aura's cuts: where round the chest, turns, how far each leans, rad, and its two ends, radii. */
const RENTS = [0.665, 0.815] as const;
const RENT_LEAN = 0.12;
const RENT_IN = 0.62;
const RENT_OUT = 1.04;

/** A spike of ice off `root` toward `angle`: where, its length and its base's width, px. */
interface Spike {
  readonly root: Point;
  readonly angle: number;
  readonly long: number;
  readonly wide: number;
}

/** A spike of ice: white over a teal shaded side with a deep edge, or `dark` with a pale one. */
function paintSpike(
  painter: SignaturePainter,
  { root, angle, long, wide }: Spike,
  scale: number,
  alpha: number,
  dark = false,
): void {
  const half = (wide / 2) * scale;
  const left = polar(root, half, angle - Math.PI / 2);
  const right = polar(root, half, angle + Math.PI / 2);
  const tip = polar(root, long * scale, angle);
  painter.fillStyle(dark ? DEEP_TEAL : RIME_WHITE, alpha);
  painter.fillTriangle(left.x, left.y, right.x, right.y, tip.x, tip.y);
  if (!dark) {
    stroke(painter, [lerpPoint(root, right, 0.6), tip], 0.8 * scale, TEAL, alpha);
  }
  painter.lineStyle(0.6 * scale, dark ? PALE_EDGE : DEEP_TEAL, alpha);
  painter.strokePoints([left, tip, right], true);
}

/** Grenth's Aura: five dark fangs off the collar, pointing home. */
const paintFangs: SignPaint = (painter, frame, alpha) => {
  for (const [index, turns] of FANGS.entries()) {
    const angle = turns * TURN;
    const spike = {
      root: polar(mantleAt(frame), FANG_OUT * frame.radius, angle),
      angle: angle + Math.PI,
      long: index % 2 === 0 ? FANG_LONG : FANG_SHORT,
      wide: 3,
    };
    paintSpike(painter, spike, scaleOf(frame), alpha, true);
  }
};

/** Grenth's Fingers: two white icicles down each flank, off the collar's ends. */
const paintIcicles: SignPaint = (painter, frame, alpha) => {
  const at = mantleAt(frame);
  for (const side of [-1, 1]) {
    for (const { aside, up, long, wide } of ICICLES) {
      const root = { x: at.x + side * aside * frame.radius, y: at.y - up * frame.radius };
      paintSpike(painter, { root, angle: Math.PI / 2, long, wide }, scaleOf(frame), alpha);
    }
  }
};

/** Rending Aura: two dark cuts right through the collar, each with a lit lip. */
const paintRents: SignPaint = (painter, frame, alpha) => {
  const at = mantleAt(frame);
  const scale = scaleOf(frame);
  for (const turns of RENTS) {
    const angle = turns * TURN;
    const cut = [
      polar(at, RENT_IN * frame.radius, angle - RENT_LEAN),
      polar(at, RENT_OUT * frame.radius, angle + RENT_LEAN),
    ];
    painter.fillStyle(DEEP_TEAL, alpha);
    painter.fillPoints(band(cut, 1.3 * scale), true);
    const lip = cut.map(({ x, y }) => ({ x: x - 1.5 * scale, y }));
    stroke(painter, lip, 0.8 * scale, RIME_WHITE, alpha);
  }
};

// --- The rings --------------------------------------------------------------------------

/** How far off the ring's line its ice starts, px. */
const RING_ROOT = 2;
/** The dark ring's fangs: how many, their length and width, px. */
const HOME_FANGS = 12;
const HOME_FANG = { long: 7, wide: 3.4 } as const;
/** The Twister's arms: how many, how far each winds, how far all turn on the way out, rad, and where they start, px. */
const ARMS = 3;
const ARM_WIND = 3.1;
const ARM_TURN = 1.2;
const ARM_FROM = 17.5;
const ARM_WIDE = 11;
/** Where on an arm its shards ride, shares of it. */
const ARM_SHARDS = [0.45, 0.66, 0.86] as const;
/** The puff's tufts: how far to the side of her feet each one is, and how far below them, radii. */
const TUFTS = [-0.7, 0, 0.7] as const;
const TUFT_DOWN = 0.75;

/** How far a ring has come at `frame`'s age, 0..1, and how strong it stands. */
function travelOf({ age, reducedMotion }: ImpactFrame): { out: number; alpha: number } {
  return reducedMotion
    ? { out: 1, alpha: 1 }
    : {
        out: easeOut(clamp01(age / COLD_OUT)),
        alpha: clamp01((COLD_SECONDS - age) / (COLD_SECONDS - COLD_OUT)),
      };
}

/** Whether the ground art of a cast still shows in `frame`. */
const spreads = ({ age, reducedMotion }: ImpactFrame): boolean =>
  age < (reducedMotion ? STILL_FLASH : COLD_SECONDS);

/** The cold's ring round her feet, on its way to `reach` px: ice standing out of it, or `dark` with fangs pointing home. */
function paintColdRing(
  painter: SignaturePainter,
  frame: ImpactFrame,
  reach: number,
  dark = false,
): void {
  const at = frame.casterFeet;
  if (at === undefined || !spreads(frame)) {
    return;
  }
  const { out, alpha } = travelOf(frame);
  const radius = ACTOR_RADIUS + (reach - ACTOR_RADIUS) * out;
  painter.lineStyle(2.6, TEAL, 0.85 * alpha);
  painter.strokeCircle(at.x, at.y, radius);
  painter.lineStyle(1.4, dark ? PALE_EDGE : MIST, alpha);
  painter.strokeCircle(at.x, at.y, radius);
  const count = dark ? HOME_FANGS : Math.round(reach / 5);
  for (let index = 0; index < count; index += 1) {
    const angle = ((index + 0.3 * noise(frame.seed, index)) / count) * TURN;
    if (dark) {
      const root = polar(at, radius, angle);
      paintSpike(painter, { root, angle: angle + Math.PI, ...HOME_FANG }, 1, alpha, true);
    } else {
      const back = polar(at, radius - RING_ROOT, angle);
      const way = { x: Math.cos(angle), y: Math.sin(angle) };
      paintShard(painter, { back, way, long: index % 2 === 0 ? 9 : 6, half: 2 }, 1, alpha);
    }
  }
}

/** Mystic Twister: three arms of mist wound round her feet, ice riding in each. */
function paintTwister(painter: SignaturePainter, frame: ImpactFrame): void {
  const at = frame.casterFeet;
  if (at === undefined || !spreads(frame)) {
    return;
  }
  const { out, alpha } = travelOf(frame);
  for (let arm = 0; arm < ARMS; arm += 1) {
    const from = (arm / ARMS) * TURN + ARM_TURN * out;
    const on = (share: number): Point =>
      polar(at, ARM_FROM + (AREA_NEARBY - ARM_FROM) * out * share, from + ARM_WIND * share);
    const path = Array.from({ length: 25 }, (_, k) => on(k / 24));
    paintLick(painter, path, ARM_WIDE, 2, alpha, 0.2);
    for (const [index, share] of ARM_SHARDS.entries()) {
      const angle = from + ARM_WIND * share + 1.5 + 0.3 * noise(frame.seed + arm, index);
      const way = { x: Math.cos(angle), y: Math.sin(angle) };
      paintShard(painter, { back: on(share), way, long: 8, half: 2.2 }, 1, alpha);
    }
  }
}

/** Winds of Disenchantment with nothing to spend: three low tufts of mist at her feet, a teal curl on each. */
function paintPuff(painter: SignaturePainter, frame: ImpactFrame): void {
  const feet = frame.casterFeet;
  if (feet === undefined || !spreads(frame)) {
    return;
  }
  const { out, alpha } = travelOf(frame);
  for (const [index, aside] of TUFTS.entries()) {
    const at = {
      x: feet.x + aside * ACTOR_RADIUS * (0.7 + 0.5 * out),
      y: feet.y + TUFT_DOWN * ACTOR_RADIUS,
    };
    const size = 0.6 + 0.4 * out;
    paintMist(painter, at, 7 * size, alpha, frame.seed + index);
    const curl = arc(at, () => 3.6 * size, 0.02 * TURN, 0.46 * TURN, 9);
    stroke(painter, curl, 1.4, TEAL, 0.9 * alpha);
  }
}

// --- The landings -----------------------------------------------------------------------

/** The thread: how far off its line it sways, px, and how long its bite is in the foe's rim. */
const THREAD_SWAY = 3;
const THREAD_BITE = { long: 9, wide: 6 } as const;
/** How long the thread takes home, s. */
const THREAD_IN = 0.2;
/** The palm's fan: where its shards stand off the near side, rad. */
const FAN = [-0.7, -0.35, 0, 0.35, 0.7] as const;
/** The split's two gashes: how far each is off the near side, rad. */
const GASHES = [-0.32, 0.32] as const;
/** The cap over the brow: its ends round the chest, turns, and the ticks standing off it. */
const CAP_FROM = 0.61;
const CAP_TO = 0.89;
const CAP_TICKS = [0.66, 0.75, 0.84] as const;

/** A round-ended band along `path`, `half` px to each side. */
function band(path: readonly Point[], half: number): Point[] {
  const last = path.length - 1;
  const ways = path.map((point, k) =>
    angleOf(along(path[Math.max(0, k - 1)] ?? point, path[Math.min(last, k + 1)] ?? point)),
  );
  const side = (by: number): Point[] =>
    path.map((point, k) => polar(point, half, (ways[k] ?? 0) + by));
  const cap = (k: number, from: number): Point[] =>
    [0.25, 0.5, 0.75].map((share) =>
      polar(path[k] ?? { x: 0, y: 0 }, half, (ways[k] ?? 0) + from + share * Math.PI),
    );
  return [
    ...side(-Math.PI / 2),
    ...cap(last, -Math.PI / 2),
    ...side(Math.PI / 2).reverse(),
    ...cap(0, Math.PI / 2),
  ];
}

/** `path` in `core`, `wide` px across, inside a rim of `edge`, `rim` px across. */
function paintBand(
  painter: SignaturePainter,
  path: readonly Point[],
  [edge, rim]: readonly [number, number],
  [core, wide]: readonly [number, number],
  alpha: number,
): void {
  painter.fillStyle(edge, alpha);
  painter.fillPoints(band(path, rim / 2), true);
  painter.fillStyle(core, alpha);
  painter.fillPoints(band(path, wide / 2), true);
}

/** Paints one landing on `hit`; `near` is the angle toward her, `frame` the strike it is of. */
type LandingPaint = (
  painter: SignaturePainter,
  hit: ImpactHit,
  near: number,
  answer: Answer,
  frame: ImpactFrame,
) => void;

/** Her chest, from her feet and her hand. */
function chestOf({ caster, casterFeet: feet }: ImpactFrame): Point | undefined {
  return caster === undefined || feet === undefined
    ? undefined
    : mantleAt({ at: feet, tall: (feet.y - caster.y) / CASTER_HAND });
}

/** Grenth's Aura: a dark bite in the foe's rim, and the thread it draws home to her. */
const paintSteal: LandingPaint = (painter, hit, near, { come, alpha }, frame) => {
  const foe = mantleAt(hit);
  const chest = chestOf(frame);
  if (chest !== undefined) {
    const way = along(foe, chest);
    const from = step(foe, way, 0.8 * ACTOR_RADIUS);
    const to = step(chest, way, -0.95 * ACTOR_RADIUS);
    const path = Array.from({ length: 13 }, (_, k) => {
      const share = (k / 12) * come;
      const sway = THREAD_SWAY * Math.sin(TURN * share);
      return step(lerpPoint(from, to, share), turn(way, Math.PI / 2), sway);
    });
    paintBand(painter, path, [PALE_EDGE, 3], [DEEP_TEAL, 1.7], alpha);
    const head = path.at(-1) ?? from;
    painter.fillStyle(PALE_EDGE, alpha);
    painter.fillCircle(head.x, head.y, 3.1);
    painter.fillStyle(DEEP_TEAL, alpha);
    painter.fillCircle(head.x, head.y, 2.3);
  }
  const root = polar(foe, 1.02 * ACTOR_RADIUS, near);
  paintSpike(painter, { root, angle: near + Math.PI, ...THREAD_BITE }, 1, alpha, true);
};

/** Test of Faith: her palm's rime on the near rim, and five shards fanned into it. */
const paintFan: LandingPaint = (painter, hit, near, { come, alpha, seed }) => {
  const at = mantleAt(hit);
  paintMist(painter, polar(at, 0.95 * ACTOR_RADIUS, near), 8, 0.9 * alpha, seed);
  for (const off of FAN) {
    const back = polar(at, ACTOR_RADIUS * (1.6 - 0.35 * come), near + 0.8 * off);
    const inward = near + Math.PI + 0.5 * off;
    const way = { x: Math.cos(inward), y: Math.sin(inward) };
    paintShard(painter, { back, way, long: off === 0 ? 14 : 10, half: 2.5 }, 1, alpha);
  }
};

/** Test of Faith on a bare foe: rime capped over its brow. */
const paintCap: LandingPaint = (painter, hit, _near, { come, alpha }) => {
  const at = mantleAt(hit);
  const half = ((CAP_TO - CAP_FROM) / 2) * come;
  const middle = (CAP_FROM + CAP_TO) / 2;
  const brow = arc(
    at,
    () => 0.78 * ACTOR_RADIUS,
    (middle - half) * TURN,
    (middle + half) * TURN,
    13,
  );
  paintBand(painter, brow, [TEAL, 6], [ICE, 4.4], alpha);
  for (const turns of CAP_TICKS) {
    const angle = turns * TURN;
    const tick = [polar(at, 0.98 * ACTOR_RADIUS, angle), polar(at, 1.22 * ACTOR_RADIUS, angle)];
    stroke(painter, tick, 1.3, RIME_WHITE, alpha);
  }
};

/** Rending Aura's end: two gashes with lit lips in the near rim. */
const paintSplit: LandingPaint = (painter, hit, near, { come, alpha }) => {
  const at = mantleAt(hit);
  for (const off of GASHES) {
    const gash = [
      polar(at, 1.08 * ACTOR_RADIUS, near + off),
      polar(at, (1.08 - 0.3 * come) * ACTOR_RADIUS, near + off + 0.16),
      polar(at, (1.08 - 0.56 * come) * ACTOR_RADIUS, near + off - 0.05),
    ];
    paintBand(painter, gash, [RIME_WHITE, 3.6], [DEEP_TEAL, 2], alpha);
  }
};

/** Scythe Mastery's sliver, off the far side of a foe that lost an enchantment. */
function paintSliver(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  alpha: number,
): void {
  const from = frame.casterFeet ?? step(hit.at, hit.facing, AREA_ADJACENT);
  const shape = stripOf(from, hit, bodiesOf(frame));
  if (shape !== undefined) {
    paintStrip(painter, shape, alpha);
  }
}

/** The motes of Grenth's Fingers' end: how far apart they fly, a share of the way, and how far aside, px. */
const MOTE_APART = 0.2;
const MOTE_ASIDE = 3;
/** How far apart they rest at the foe's rim under reduced motion, rad. */
const MOTE_REST = 0.4;

/** One mote for each condition `hit` was given: riding the ribbon over, or at its rim under reduced motion. */
function paintHanded(
  painter: SignaturePainter,
  chest: Point,
  hit: ImpactHit,
  { age, reducedMotion }: ImpactFrame,
): void {
  const foe = mantleAt(hit);
  const way = along(chest, foe);
  const count = hit.applied.length;
  for (let index = 0; index < count; index += 1) {
    if (reducedMotion) {
      const angle = angleOf(way) + Math.PI + MOTE_REST * (index - (count - 1) / 2);
      paintMote(painter, polar(foe, ACTOR_RADIUS, angle), 1);
      continue;
    }
    const share = Math.max(0, age / RIBBON_SECONDS - MOTE_APART * index);
    const from = step(chest, way, ACTOR_RADIUS);
    const to = step(foe, way, -ACTOR_RADIUS);
    const aside = index % 2 === 0 ? MOTE_ASIDE : -MOTE_ASIDE;
    paintMote(painter, step(lerpPoint(from, to, share), turn(way, Math.PI / 2), aside), 1);
  }
}

// --- The strikes ------------------------------------------------------------------------

/** What `paint` lays on each of `struck`, from `from` s on for `seconds`; whole at once under reduced motion. */
function paintLanded(
  painter: SignaturePainter,
  frame: ImpactFrame,
  struck: readonly ImpactHit[],
  paint: LandingPaint,
  { from = 0, seconds = ANSWER_SECONDS, come = ANSWER_IN } = {},
): void {
  const { age, casterFeet, reducedMotion, seed } = frame;
  const since = reducedMotion ? 0 : age - from;
  if (since < 0 || since >= seconds) {
    return;
  }
  const answer = {
    come: reducedMotion ? 1 : easeOut(clamp01(since / come)),
    alpha: reducedMotion ? 1 : clamp01((1 - since / seconds) / ANSWER_FADE),
  };
  for (const [index, hit] of struck.entries()) {
    const near = casterFeet === undefined ? hit.facing : along(hit.at, casterFeet);
    paint(painter, hit, angleOf(near), { ...answer, seed: seed + index }, frame);
  }
}

/** The ribbons of an end: one to each of `struck`, none under reduced motion. */
function paintRibbons(
  painter: SignaturePainter,
  frame: ImpactFrame,
  struck: readonly ImpactHit[],
): void {
  const chest = chestOf(frame);
  if (chest !== undefined && !frame.reducedMotion && frame.age < RIBBON_SECONDS) {
    for (const hit of struck) {
      paintRibbon(painter, chest, mantleAt(hit), frame.age / RIBBON_SECONDS);
    }
  }
}

/** The ring's shards, landing as it arrives. */
const ARRIVING = { from: COLD_OUT } as const;

/** What a strike and its art both tell of a hit. */
type Told = Pick<ImpactHit, "applied" | "damage" | "healed" | "marked" | "removedEnchantments">;
const isStolen = (hit: Told): boolean => hurt(hit) && hit.healed === 0;
const isStripped = (hit: Told): boolean => hit.removedEnchantments > 0;
const isCracked = (hit: Told): boolean => hit.applied.includes("cracked-armor");
const isDazed = (hit: ImpactHit): boolean => hit.applied.includes("dazed") && !isStripped(hit);
const casts = (id: string, { casterApplied }: Pick<ImpactFrame, "casterApplied">): boolean =>
  casterApplied.includes(id);

/** How far from a hit a cast of `reach` px may paint: across her and out the far side. */
const boundsOf =
  (reach: number) =>
  (x: number, y: number): Box =>
    areaBox(x, y, 2 * (reach + ACTOR_RADIUS), 0);

/** The longest of `parts` that `frame` plays, s: the still flash under reduced motion. */
const lifeOf = (
  { reducedMotion }: ImpactFrame,
  ...parts: readonly (readonly [boolean, number])[]
): number =>
  reducedMotion ? STILL_FLASH : Math.max(...parts.map(([plays, seconds]) => (plays ? seconds : 0)));

const LANDED = COLD_OUT + ANSWER_SECONDS;

const GRENTHS_AURA: ImpactArt = {
  takes: (strike: SignatureStrike) => casts("grenths-aura", strike) || strike.hits.some(isStolen),
  life: (frame) =>
    lifeOf(frame, [casts("grenths-aura", frame), COLD_SECONDS], [true, ANSWER_SECONDS]),
  paintGround(painter, frame) {
    if (casts("grenths-aura", frame)) {
      paintColdRing(painter, frame, AREA_ADJACENT, true);
    }
  },
  paintAir(painter, frame) {
    paintLanded(painter, frame, frame.hits.filter(isStolen), paintSteal, { come: THREAD_IN });
  },
  bounds: boundsOf(AREA_ADJACENT),
  hitBounds: deedBox,
};

const GRENTHS_FINGERS: ImpactArt = {
  takes: (strike) => casts("grenths-fingers", strike) || strike.casterRemoved.length > 0,
  life: (frame) =>
    casts("grenths-fingers", frame)
      ? lifeOf(frame, [true, COLD_SECONDS], [frame.hits.some(isStolen), LANDED])
      : lifeOf(frame, [true, RIBBON_SECONDS]),
  paintGround(painter, frame) {
    if (casts("grenths-fingers", frame)) {
      paintColdRing(painter, frame, AREA_NEARBY);
    }
  },
  paintAir(painter, frame) {
    if (casts("grenths-fingers", frame)) {
      paintLanded(painter, frame, frame.hits.filter(isStolen), paintSplashed, ARRIVING);
      return;
    }
    const chest = chestOf(frame);
    if (frame.casterRemoved.length === 0 || chest === undefined || frame.age >= RIBBON_SECONDS) {
      return;
    }
    const given = frame.hits.filter((hit) => hit.applied.length > 0);
    paintRibbons(painter, frame, given);
    for (const hit of given) {
      paintHanded(painter, chest, hit, frame);
    }
  },
  bounds: boundsOf(AREA_NEARBY),
  hitBounds: deedBox,
};

const RENDING_AURA: ImpactArt = {
  takes: (strike) =>
    casts("rending-aura", strike) || strike.hits.some((hit) => isStripped(hit) || isCracked(hit)),
  life: (frame) =>
    lifeOf(
      frame,
      [casts("rending-aura", frame), COLD_SECONDS],
      [casts("rending-aura", frame) && frame.hits.some(isStolen), LANDED],
      [frame.hits.some(isCracked), ANSWER_SECONDS],
      [frame.hits.some(isStripped), SLIVER_SECONDS],
    ),
  paintGround(painter, frame) {
    if (casts("rending-aura", frame)) {
      paintColdRing(painter, frame, AREA_NEARBY);
    }
  },
  paintAir(painter, frame) {
    if (casts("rending-aura", frame)) {
      paintLanded(painter, frame, frame.hits.filter(isStolen), paintSplashed, ARRIVING);
    }
    const cracked = frame.hits.filter(isCracked);
    paintRibbons(painter, frame, cracked);
    paintLanded(painter, frame, cracked, paintSplit);
    for (const hit of frame.hits.filter(isStripped)) {
      paintSliver(painter, frame, hit, reapAlpha(frame.age, frame.reducedMotion));
    }
  },
  bounds: boundsOf(AREA_NEARBY),
  hitBounds: deedBox,
  removalHits: true,
};

const MYSTIC_TWISTER: ImpactArt = {
  life: (frame) => lifeOf(frame, [true, COLD_SECONDS], [frame.hits.some(isStolen), LANDED]),
  paintGround: paintTwister,
  paintAir(painter, frame) {
    paintLanded(painter, frame, frame.hits.filter(isStolen), paintSplashed, ARRIVING);
  },
  bounds: boundsOf(AREA_NEARBY),
  hitBounds: deedBox,
};

/** The foes Winds took an enchantment off: never her, whose own spend `removalHits` makes a hit of. */
const strippedFoes = (frame: ImpactFrame): ImpactHit[] =>
  frame.hits.filter((hit) => isStripped(hit) && !ownHit(frame, hit));

const WINDS_OF_DISENCHANTMENT: ImpactArt = {
  life: (frame) =>
    lifeOf(
      frame,
      [true, COLD_SECONDS],
      [frame.hits.some(isStolen) || strippedFoes(frame).length > 0, LANDED],
      [frame.casterRemoved.length > 0, SLIVER_SECONDS],
    ),
  paintGround(painter, frame) {
    if (frame.casterRemoved.length === 0) {
      paintPuff(painter, frame);
      return;
    }
    paintColdRing(painter, frame, AREA_NEARBY);
  },
  paintAir(painter, frame) {
    const { age, casterFeet, casterRemoved, hits, reducedMotion } = frame;
    if (casterRemoved.length === 0) {
      return;
    }
    const alpha = reapAlpha(age, reducedMotion);
    if (casterFeet !== undefined && alpha > 0) {
      paintRelease(painter, casterFeet, bodiesOf(frame), releaseTravel(age, reducedMotion), alpha);
    }
    paintLanded(painter, frame, hits.filter(isStolen), paintSplashed, ARRIVING);
    paintLanded(
      painter,
      frame,
      strippedFoes(frame),
      (_painter, hit, _near, answer) => {
        paintSliver(painter, frame, hit, answer.alpha);
      },
      ARRIVING,
    );
  },
  bounds: boundsOf(AREA_NEARBY),
  hitBounds: deedBox,
  removalHits: true,
};

const TEST_OF_FAITH: ImpactArt = {
  life: (frame) =>
    lifeOf(
      frame,
      [true, ANSWER_SECONDS],
      [frame.hits.some(isDazed), CAP_SECONDS],
      [frame.hits.some(isStripped), SLIVER_SECONDS],
    ),
  paintGround: none,
  paintAir(painter, frame) {
    paintLanded(painter, frame, frame.hits.filter(isStolen), paintFan);
    paintLanded(painter, frame, frame.hits.filter(isDazed), paintCap, { seconds: CAP_SECONDS });
    for (const hit of frame.hits.filter(isStripped)) {
      paintSliver(painter, frame, hit, reapAlpha(frame.age, frame.reducedMotion));
    }
  },
  bounds: boundsOf(AREA_ADJACENT),
  hitBounds: deedBox,
  removalHits: true,
};

export const WIND_COLD_SIGNATURES: SignatureTable = {
  "dervish.grenths-aura": capped({ impact: GRENTHS_AURA, onBody: wornArt({ sign: paintFangs }) }),
  "dervish.grenths-fingers": capped({
    impact: GRENTHS_FINGERS,
    onBody: wornArt({ sign: paintIcicles }),
  }),
  "dervish.rending-aura": capped({ impact: RENDING_AURA, onBody: wornArt({ sign: paintRents }) }),
  "dervish.mystic-twister": capped({ impact: MYSTIC_TWISTER }),
  "dervish.winds-of-disenchantment": capped({ impact: WINDS_OF_DISENCHANTMENT }),
  "dervish.test-of-faith": capped({ impact: TEST_OF_FAITH }),
};
