import type { CombatMessage } from "@vibewars/game-session";
import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { seeded } from "./dark-strikes.js";
import type { Box } from "./graphics-cull.js";
import { clamp01 } from "./signature-kit.js";
import type {
  CastArt,
  CastFrame,
  ImpactArt,
  ImpactHit,
  OnBodyArt,
  OnBodyEnd,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { BIND_REACH } from "./spirit-bindings.js";
import {
  along,
  ashDrift,
  ashGather,
  dir,
  DRIFT_REACH,
  flake,
  STANCE_BELOW,
  STANCE_REACH,
  step,
} from "./spirit-vocab.js";
import {
  BAR_OVER,
  barLine,
  bladeStake,
  bladeStakeAt,
  collar,
  COLLAR_DROP,
  handOf,
  heldUrn,
  hemOf,
  offHandOf,
  paintTag,
  PIN_FALL,
  pinnedBlade,
  shell,
  SHELL_OUT,
  shellEnd,
  shouldersAt,
  staked,
  TAG_DISC,
  TAG_OUT,
  underLine,
  URN_DROP,
} from "./spirit-weapon-vocab.js";
import {
  LAY_REACH,
  SETTLE_LIT_SECONDS,
  SETTLE_SECONDS,
  SHED_SECONDS,
  WEAPON_LAY,
} from "./spirit-weapons.js";
import { CASTER_TALL, chestAt } from "./steel-vocab.js";

/**
 * Communing, the hexes and the odd ones (#5556, ADR-0070), Ritualist slice
 * 7B2 of #5273 (docs/art/5273-spirit-weapons-study.md, rows 7 to 11). Each
 * sits at its own seat on 7B1's kit: Binding Chains stakes a foe's feet,
 * Dulled Weapon pins its blade to the ground, Armor of Unfeeling is ash on
 * the caster's shoulders, Mighty Was Vorizun the urn in its off hand, the
 * Signet a collar at a creature's hem. As on 7B1 every land is the `onBody`
 * art's first 400 ms from the status's own start, and every end 500 ms;
 * nothing reaches a body's health bar line, and nothing is drawn at the
 * caster after the cast.
 */

/** Where in its settle a status is, 0..1; `undefined` past it or with no start. */
function settleOf(frame: OnBodyFrame): number | undefined {
  if (frame.startedAt === null) {
    return undefined;
  }
  const age = frame.clock - frame.startedAt;
  return age >= 0 && age < SETTLE_SECONDS ? age / SETTLE_SECONDS : undefined;
}

/** Whether a settle `k` of the way through is in its lit last part. */
function settleLit(k: number): boolean {
  return k >= 1 - SETTLE_LIT_SECONDS / SETTLE_SECONDS;
}

/** Everything a look paints round a body at `x`, `y`, `reach` out and under its bar line. */
function round(x: number, y: number, tall: number, reach: number, below = reach): Box {
  return { left: x - reach, top: y - tall - BAR_OVER, right: x + reach, bottom: y + below };
}

/** A look's art from its three states: settling `k` of the way, worn, ended `t` of the way. */
export interface Looks {
  readonly under?: (painter: SignaturePainter, frame: OnBodyFrame, k: number) => void;
  readonly over: (painter: SignaturePainter, frame: OnBodyFrame, k: number) => void;
  readonly end: (painter: SignaturePainter, frame: OnBodyFrame, t: number) => void;
  readonly bounds: (x: number, y: number, tall: number, radius: number) => Box;
  readonly wantsTip?: true;
}

/**
 * A hex's or an odd one's art on its bearer: each layer handed how far its
 * settle is (1 once worn), every point held under the body's bar line.
 */
export function bearerArt(looks: Looks): OnBodyArt {
  const held = (painter: SignaturePainter, frame: OnBodyFrame): SignaturePainter =>
    underLine(painter, barLine(frame.at, frame.tall));
  const end: OnBodyEnd = {
    seconds: SHED_SECONDS,
    paint(painter, frame, t) {
      looks.end(held(painter, frame), frame, clamp01(t));
    },
  };
  return {
    paintUnder(painter, frame) {
      looks.under?.(held(painter, frame), frame, settleOf(frame) ?? 1);
    },
    paintOver(painter, frame) {
      looks.over(held(painter, frame), frame, settleOf(frame) ?? 1);
    },
    bounds: looks.bounds,
    end,
    ...(looks.wantsTip === undefined ? {} : { wantsTip: true }),
  };
}

// --- Binding Chains ------------------------------------------------------------------

/** How long the bite plays at a foe's feet, s. */
export const BITE_SECONDS = 0.3;
/** How long the bite's lit chains hold under reduced motion: one beat, s. */
export const BITE_STILL_SECONDS = 0.1;

/** Binding Chains' lay: 7B1's, along the facing, ending on the ground `BIND_REACH` ahead at the foe's feet. */
export const GROUND_LAY: CastArt = {
  paintGround() {
    // The chain is laid through the air down to the ground.
  },
  paintAir(painter, frame) {
    const end = step(frame.feet, frame.facing, BIND_REACH);
    // 7B1's lay ends `LAY_REACH` along its facing: aimed at the ground, that span is the hand's to `end`.
    const facing = { x: (end.x - frame.hand.x) / LAY_REACH, y: (end.y - frame.hand.y) / LAY_REACH };
    // Under reduced motion the chain lies laid whole from the first frame, not link by link.
    const beat =
      frame.reducedMotion && frame.beat.phase === "casting"
        ? { ...frame.beat, progress: 1 }
        : frame.beat;
    WEAPON_LAY.paintAir(painter, { ...frame, facing, beat });
  },
};

/** Whether `hit` is Binding Chains biting: a pulse's damage on a moving foe, not the cast's own mark. */
export function bitten(hit: ImpactHit): boolean {
  return hit.damage >= 1 && !hit.marked;
}

/** The staked foe: stakes driving in and chains drawing out over the settle, slack once worn. */
function chainsUnder(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  if (frame.reducedMotion) {
    staked(painter, frame.at);
    return;
  }
  staked(painter, frame.at, {
    high: clamp01(k * 2),
    reach: clamp01(k * 2 - 0.5),
    sag: 2.5 + 3.5 * (1 - k),
    alpha: 0.4 + 0.6 * k,
  });
}

function chainsOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  paintTag(painter, "chains", chestAt(frame.at, frame.tall), 1, k < 1 && settleLit(k));
}

/** Binding Chains' end: the chains slacken, the stakes fade, the tag crumbles. */
function chainsEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const chest = chestAt(frame.at, frame.tall);
  if (frame.reducedMotion) {
    staked(painter, frame.at, { alpha: 0.5 });
    paintTag(painter, "chains", chest, 1, false, 0.5);
    return;
  }
  staked(painter, frame.at, { sag: 2.5 + 5 * t, alpha: 1 - t });
  paintTag(painter, "chains", chest, 1, false, 1 - t);
  ashDrift(painter, chest, 4, { x: 0, y: 1 }, t, seeded(frame.seed + 23), 0.9);
}

/** Binding Chains' bite (#5556): on the pulse's own message, the chains taut and lit at each moving foe, ash at its feet. */
const BITE: ImpactArt = {
  life(frame) {
    return frame.hits.some(bitten) ? BITE_SECONDS : 0;
  },
  paintGround(painter, frame) {
    if (frame.age >= BITE_SECONDS) {
      return;
    }
    for (const hit of frame.hits.filter(bitten)) {
      if (frame.reducedMotion && frame.age >= BITE_STILL_SECONDS) {
        // Under reduced motion the bite is the lit chains for one beat.
        continue;
      }
      const fade = frame.reducedMotion ? 1 : 1 - clamp01(frame.age / BITE_SECONDS);
      staked(underLine(painter, barLine(hit.at, hit.tall)), hit.at, {
        sag: 0,
        lit: true,
        alpha: fade,
      });
    }
  },
  paintAir(painter, frame) {
    if (frame.reducedMotion || frame.age >= BITE_SECONDS) {
      return;
    }
    const k = clamp01(frame.age / BITE_SECONDS);
    for (const [index, hit] of frame.hits.filter(bitten).entries()) {
      const held = underLine(painter, barLine(hit.at, hit.tall));
      const rnd = seeded(frame.seed + 29 + index);
      for (const out of [-1, 1]) {
        ashDrift(held, hemOf(hit.at), 3, { x: out * 0.8, y: -0.6 }, k, rnd, 0.9);
      }
    }
  },
  bounds(x, y, radius) {
    const reach = radius + STANCE_REACH + DRIFT_REACH;
    return {
      left: x - reach,
      top: y - reach - 2 * ACTOR_RADIUS,
      right: x + reach,
      bottom: y + reach,
    };
  },
};

export const BINDING_CHAINS: SkillSignature = {
  cast: GROUND_LAY,
  onBody: bearerArt({
    under: chainsUnder,
    over: chainsOver,
    end: chainsEnd,
    bounds: (x, y, tall, radius) =>
      round(x, y, tall, Math.max(STANCE_REACH, radius) + DRIFT_REACH, STANCE_BELOW + DRIFT_REACH),
  }),
  impact: BITE,
};

// --- Dulled Weapon ---------------------------------------------------------------------

/** How long one of Dulled's flakes takes to fall off the blade, s. */
export const SHED_FALL_SECONDS = 1.2;

/** Where Dulled's chain reaches on a foe: its weapon hand, or its rim's front with no blade. */
export function pinnedAt(frame: OnBodyFrame): Point {
  return frame.tip === undefined
    ? step(chestAt(frame.at, frame.tall), frame.facing, frame.radius)
    : handOf(frame.tip, frame.at, frame.tall);
}

/** Where Dulled's blunt tag hangs: out from the hand, away from the chest. */
function bluntAt(frame: OnBodyFrame, hand: Point): Point {
  const chest = chestAt(frame.at, frame.tall);
  const away = Math.hypot(hand.x - chest.x, hand.y - chest.y) > 0.5;
  return step(hand, away ? dir(chest, hand) : frame.facing, 6);
}

function dulledUnder(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  bladeStake(painter, frame.at, frame.facing, {
    high: frame.reducedMotion ? 1 : clamp01(k * 2),
    alpha: frame.reducedMotion ? 1 : 0.4 + 0.6 * k,
  });
}

function dulledOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const hand = pinnedAt(frame);
  const fall = frame.reducedMotion ? 0.25 : (frame.clock / SHED_FALL_SECONDS) % 1;
  pinnedBlade(painter, frame.at, frame.facing, hand, frame.tip, seeded(frame.seed + 7), fall, {
    high: frame.reducedMotion ? 1 : clamp01(k * 2),
    reach: frame.reducedMotion ? 1 : clamp01(k * 2 - 0.5),
  });
  paintTag(painter, "dulled", bluntAt(frame, hand), 0.85, k < 1 && settleLit(k));
}

/** Dulled's end: the chain crumbles from the hand down, the stake fades. */
function dulledEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const hand = pinnedAt(frame);
  if (frame.reducedMotion) {
    bladeStake(painter, frame.at, frame.facing, { alpha: 0.5 });
    pinnedBlade(painter, frame.at, frame.facing, hand, frame.tip, seeded(frame.seed + 7), 0.25, {
      alpha: 0.5,
    });
    paintTag(painter, "dulled", bluntAt(frame, hand), 0.85, false, 0.5);
    return;
  }
  bladeStake(painter, frame.at, frame.facing, { alpha: 1 - t });
  pinnedBlade(painter, frame.at, frame.facing, hand, undefined, seeded(frame.seed + 7), 0, {
    reach: 1 - t,
    alpha: 1 - t * 0.5,
  });
  paintTag(painter, "dulled", bluntAt(frame, hand), 0.85, false, 1 - t);
  // The crumbling end of the chain sheds its ash.
  const pin = bladeStakeAt(frame.at, frame.facing);
  const stakeTop = { x: pin.x, y: pin.y - 7 };
  ashDrift(
    painter,
    along(stakeTop, hand, 1 - t),
    4,
    { x: 0, y: 1 },
    t,
    seeded(frame.seed + 31),
    0.9,
  );
}

export const DULLED_WEAPON: SkillSignature = {
  cast: WEAPON_LAY,
  onBody: bearerArt({
    under: dulledUnder,
    over: dulledOver,
    end: dulledEnd,
    bounds: (x, y, tall, radius) => {
      const reach = 2 * tall + radius + TAG_OUT + TAG_DISC + DRIFT_REACH;
      return round(x, y, tall, reach, Math.max(reach, STANCE_BELOW + PIN_FALL));
    },
    wantsTip: true,
  }),
};

// --- Armor of Unfeeling and Vorizun: the condensing cast ---------------------------------

/** A cast with no one to lay to (#5556): ash condenses onto the caster's seat `seatOf`, from a ring that shrinks. */
function condense(seatOf: (frame: CastFrame) => Point): CastArt {
  return {
    paintGround() {
      // The ash gathers onto the body.
    },
    paintAir(painter, frame) {
      const seat = seatOf(frame);
      const { beat } = frame;
      const rnd = seeded(frame.seed + 5);
      if (beat.phase === "stopped") {
        // Stopped short, the ash blows off.
        if (!frame.reducedMotion) {
          const k = clamp01(beat.since / SHED_SECONDS);
          ashDrift(painter, seat, 4, { x: 0.6, y: -0.8 }, k, rnd, 0.7 * (1 - k));
        }
        return;
      }
      if (beat.phase === "released") {
        // The land is the settle on the body.
        return;
      }
      // `ashGather` condenses 12 px over the point it is handed.
      ashGather(painter, { x: seat.x, y: seat.y + 12 }, 8, clamp01(beat.progress), rnd);
    },
  };
}

// --- Armor of Unfeeling ------------------------------------------------------------------

/** How long the shell's loose flake takes to fall, s. */
export const SHELL_FLAKE_SECONDS = 1.5;

/** Whether the shell is braced: its bearer casting a binding ritual, the sim's own rule. */
export function braced(frame: Pick<OnBodyFrame, "castType">): boolean {
  return frame.castType === "binding-ritual";
}

function unfeelingOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const top = barLine(frame.at, frame.tall);
  const c = shouldersAt(frame.at, frame.tall);
  const settling = k < 1 && !frame.reducedMotion;
  shell(painter, c, frame.radius, {
    braced: braced(frame),
    close: settling ? k : 1,
    alpha: settling ? 0.4 + 0.6 * k : 1,
    top,
  });
  if (k >= 1) {
    // A loose flake falls off the shell's end, held still under reduced motion.
    const fall = frame.reducedMotion ? 0.3 : (frame.clock / SHELL_FLAKE_SECONDS) % 1;
    const from = shellEnd(c, frame.radius, top);
    flake(
      painter,
      { x: from.x + 1, y: from.y + 2 + fall * 14 },
      1.6,
      seeded(frame.seed + 11),
      1 - fall * 0.7,
    );
  }
  paintTag(painter, "unfeeling", chestAt(frame.at, frame.tall), 1, k < 1 && settleLit(k));
}

/** The shell's end: the crust drifts off its shoulders. */
function unfeelingEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const top = barLine(frame.at, frame.tall);
  const c = shouldersAt(frame.at, frame.tall);
  const chest = chestAt(frame.at, frame.tall);
  if (frame.reducedMotion) {
    shell(painter, c, frame.radius, { alpha: 0.5, top });
    paintTag(painter, "unfeeling", chest, 1, false, 0.5);
    return;
  }
  shell(painter, c, frame.radius, { alpha: 1 - t, top });
  paintTag(painter, "unfeeling", chest, 1, false, 1 - t);
  const rnd = seeded(frame.seed + 37);
  for (const out of [-1, 1]) {
    const from = { x: c.x + out * (frame.radius + SHELL_OUT), y: c.y - 2 };
    ashDrift(painter, from, 3, { x: out * 0.6, y: 0.8 }, t, rnd, 0.9);
  }
}

export const ARMOR_OF_UNFEELING: SkillSignature = {
  cast: condense((frame) => shouldersAt(frame.feet, CASTER_TALL)),
  onBody: bearerArt({
    over: unfeelingOver,
    end: unfeelingEnd,
    bounds: (x, y, tall, radius) => round(x, y, tall, radius + SHELL_OUT + 6 + DRIFT_REACH),
  }),
};

// --- Mighty Was Vorizun ------------------------------------------------------------------

/** How long the urn's thread of ash takes to rise, s. */
export const THREAD_SECONDS = 1.6;

/** Where a body holds the urn: its off hand. */
export function urnHand(frame: OnBodyFrame): Point {
  return offHandOf(frame.at, frame.tall, frame.radius, frame.facing);
}

function vorizunOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const top = barLine(frame.at, frame.tall);
  const hand = urnHand(frame);
  const settling = k < 1 && !frame.reducedMotion;
  heldUrn(painter, hand, frame.facing, seeded(frame.seed + 7), {
    thread: frame.reducedMotion ? 0.35 : (frame.clock / THREAD_SECONDS) % 1,
    lit: k < 1 && settleLit(k),
    alpha: settling ? 0.3 + 0.7 * k : 1,
    top,
  });
  if (settling) {
    // The urn forms whole out of ash condensing into the hand.
    ashGather(painter, { x: hand.x, y: hand.y + 6 }, 6, k, seeded(frame.seed + 17));
  }
}

/** The drop: the urn tips off the hand and empties on the way down; under reduced motion it fades in the hand. */
function vorizunEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  const top = barLine(frame.at, frame.tall);
  const hand = urnHand(frame);
  if (frame.reducedMotion) {
    heldUrn(painter, hand, frame.facing, seeded(frame.seed + 7), { alpha: 0.5, top });
    return;
  }
  heldUrn(painter, hand, frame.facing, seeded(frame.seed + 7), {
    tip: t,
    drop: t,
    thread: t,
    alpha: 1 - t * 0.5,
    top,
  });
}

export const MIGHTY_WAS_VORIZUN: SkillSignature = {
  cast: condense((frame) => offHandOf(frame.feet, CASTER_TALL, ACTOR_RADIUS, frame.facing)),
  onBody: bearerArt({
    over: vorizunOver,
    end: vorizunEnd,
    bounds: (x, y, tall, radius) =>
      round(x, y, tall, radius + 8 + DRIFT_REACH, URN_DROP + DRIFT_REACH),
  }),
};

// --- Signet of Ghostly Might -------------------------------------------------------------

/** A body the consumed collar springs open on: where it last stood. */
export interface CollarBody {
  readonly at: Point;
  readonly tall: number;
  readonly radius: number;
  readonly facing: Point;
}

/**
 * The creatures `message` consumed under the Signet (#5556): each target
 * with both `status-expired` `signet-of-ghostly-might` and
 * `creature-destroyed` in it, by id.
 */
export function signetConsumedOf(message: CombatMessage): string[] {
  const expired = new Set(
    message.events.flatMap((event) =>
      event.kind === "status-expired" && event.statusId === "signet-of-ghostly-might"
        ? [event.targetId]
        : [],
    ),
  );
  return message.events.flatMap((event) =>
    event.kind === "creature-destroyed" && expired.has(event.targetId) ? [event.targetId] : [],
  );
}

/**
 * The consumed collar (#5556): at the 10 s destroy, the collar springs open
 * unlit where the creature last stood, `t` 0..1 of its 0.5 s, on top of its
 * own departure; under reduced motion the open collar held.
 */
export function paintCollarSpring(
  painter: SignaturePainter,
  body: CollarBody,
  t: number,
  reducedMotion: boolean,
): void {
  const held = underLine(painter, barLine(body.at, body.tall));
  collar(held, body.at, body.facing, body.tall, {
    open: reducedMotion ? 1 : clamp01(t),
    alpha: reducedMotion ? 1 : 1 - clamp01(t) * 0.6,
  });
}

/** Everything the consumed collar paints round a creature at `x`, `y`. */
export function collarBounds(x: number, y: number, tall: number, radius: number): Box {
  return round(x, y, tall, radius + 8, 8 + COLLAR_DROP);
}

/** How long the consumed collar plays, s. */
export const CONSUMED_SECONDS = SHED_SECONDS;

function signetOver(painter: SignaturePainter, frame: OnBodyFrame, k: number): void {
  const settling = k < 1 && !frame.reducedMotion;
  collar(painter, frame.at, frame.facing, frame.tall, {
    lit: k < 1 && settleLit(k),
    alpha: settling ? 0.3 + 0.7 * k : 1,
  });
}

/** An end this long before its `endsAt` was a strip, not the 10 s consume, s. */
const SIGNET_ENDED_EARLY = 0.5;

/**
 * Stripped early: the plain end, the collar opening unlit. Run out, it draws
 * nothing: the consume's destroy springs the collar (`paintCollarSpring`).
 */
function signetEnd(painter: SignaturePainter, frame: OnBodyFrame, t: number): void {
  if (frame.endsAt === null || frame.endsAt - frame.clock <= SIGNET_ENDED_EARLY) {
    return;
  }
  collar(
    painter,
    frame.at,
    frame.facing,
    frame.tall,
    frame.reducedMotion ? { alpha: 0.5 } : { open: t, alpha: 1 - t * 0.6 },
  );
}

export const SIGNET_OF_GHOSTLY_MIGHT: SkillSignature = {
  cast: WEAPON_LAY,
  onBody: bearerArt({
    over: signetOver,
    end: signetEnd,
    bounds: collarBounds,
  }),
};

export const SPIRIT_HEXES_SIGNATURES: SignatureTable = {
  // The hexes and the odd ones (#5556): each at its own seat, on the same kit.
  "ritualist.binding-chains": BINDING_CHAINS,
  "ritualist.dulled-weapon": DULLED_WEAPON,
  "ritualist.armor-of-unfeeling": ARMOR_OF_UNFEELING,
  "ritualist.mighty-was-vorizun": MIGHTY_WAS_VORIZUN,
  "ritualist.signet-of-ghostly-might": SIGNET_OF_GHOSTLY_MIGHT,
};
