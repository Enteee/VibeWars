import { SPIRIT_CORE, SPIRIT_GREEN } from "./creature-shape.js";
import { VIEW_SQUASH } from "./camera.js";
import { ellipse, STACK_STEP, type StackSlice } from "./sprite-stack.js";
import type { Point } from "./weapon-mark-geometry.js";

/**
 * The spirits as stacked figures (`docs/art/4428-spirits.md`). A binding
 * ritual's (#4428) is the dead person of the study's variant B, a head,
 * shoulders and one reaching arm over a body that thins to mist below the
 * waist; a ranger's (#4430) is variant D's holy stag. Both stand on the
 * body's lifts, so each is a body's height at its drawn radius. Nothing here runs when the module
 * loads: `sprite-stack.ts` imports it back.
 */

/** The ghost's hair, a shade under its pale face, and its hollow eyes and mouth. */
const GHOST_HAIR = 0xbfe8b8;
const GHOST_HOLLOW = 0x101418;

/** Ritual green at `t` 0, the pale ghost tone at 1: the body pales as it rises. */
function ghostTone(t: number): number {
  const mix = (shift: number): number => {
    const a = (SPIRIT_GREEN >> shift) & 0xff;
    const b = (SPIRIT_CORE >> shift) & 0xff;
    return Math.round(a + (b - a) * t) << shift;
  };
  return mix(16) | mix(8) | mix(0);
}

/** The lift the hem floats at: the body's lifts under it are empty air. */
const HEM_LIFT = 5;
/** The lifts the mist thickens over, to the waist. */
const MIST_SLICES = 6;
/** The torso's lifts, waist to the shoulders, as a body's. */
const TORSO_LIFT = 11;
const TORSO_SLICES = 7;
/** The shoulders, the neck and the head's first lift, as a body's. */
const SHOULDER_LIFT = 18;
const NECK_LIFT = 20;
const HEAD_LIFT = 21;
/** The head's radii, bottom up: a body's bare head. */
const HEAD_RADII = [0.3, 0.36, 0.38, 0.38, 0.34, 0.26];

/** A slice of the ghost's own colour, never lifted by a breath. */
function slice(
  parts: Point[][],
  tone: number,
  light: number,
  lift: number,
  alpha: number,
): StackSlice {
  return { parts, tone, light, lift, rise: 0, alpha };
}

/**
 * The ghost, `x` forward and `y` to the right: three tatters of mist
 * floating over the ground, thickening into a torso, the right arm
 * reaching forward from the shoulder to a pale hand, the left hanging
 * and fading, and a pale head with hair at its back and sides, two
 * hollow eyes and a hollow mouth. Each slice is more opaque than the one
 * below it, from a wisp at the hem to the solid head.
 */
export function ghostSpiritSlices(): readonly StackSlice[] {
  const slices: StackSlice[] = [];
  for (let i = 0; i < MIST_SLICES; i += 1) {
    const t = i / (MIST_SLICES - 1);
    const alpha = 0.04 + 0.1 * t;
    const light = 0.8 + 0.1 * t;
    // The mist trails behind the figure, and gathers as it rises.
    const x = -0.22 * (1 - t);
    if (i < 2) {
      const r = 0.14 + 0.04 * i;
      slices.push(
        slice(
          [
            ellipse(x - 0.1, -0.24, r, r, 8),
            ellipse(x + 0.08, 0, r, r, 8),
            ellipse(x - 0.1, 0.24, r, r, 8),
          ],
          ghostTone(0.2 * t),
          light,
          HEM_LIFT + i,
          alpha,
        ),
      );
    } else {
      slices.push(
        slice(
          [ellipse(x, 0, 0.3 + 0.12 * t, 0.36 + 0.16 * t, 12)],
          ghostTone(0.2 * t),
          light,
          HEM_LIFT + i,
          alpha,
        ),
      );
    }
  }
  for (let i = 0; i < TORSO_SLICES; i += 1) {
    const t = i / (TORSO_SLICES - 1);
    const lift = TORSO_LIFT + i;
    const alpha = 0.16 + 0.12 * t;
    slices.push(
      slice(
        [ellipse(0, 0, 0.42 + 0.06 * t, 0.54 + 0.12 * t, 14)],
        ghostTone(0.25 + 0.35 * t),
        0.9 + 0.1 * t,
        lift,
        alpha,
      ),
    );
    // The left arm hangs at the side, fading toward its end.
    if (i >= 2) {
      slices.push(
        slice(
          [ellipse(-0.04, -0.72, 0.13, 0.12, 8)],
          ghostTone(0.3 + 0.35 * t),
          0.9 + 0.1 * t,
          lift,
          alpha - 0.1,
        ),
      );
    }
  }
  // The right arm reaches forward from the shoulder, rising to its hand.
  for (let i = 0; i < 2; i += 1) {
    const lift = TORSO_LIFT + TORSO_SLICES - 2 + i;
    const arm: Point[] = [
      { x: -0.05, y: 0.56 },
      { x: 0.86, y: 0.74 },
      { x: 0.86, y: 0.94 },
      { x: -0.05, y: 0.82 },
    ];
    slices.push(slice([arm], ghostTone(0.75), 1, lift, 0.55));
  }
  for (let i = 0; i < 3; i += 1) {
    slices.push(
      slice([ellipse(0.98, 0.86, 0.14, 0.13, 8)], SPIRIT_CORE, 0.95, SHOULDER_LIFT - 1 + i, 0.6),
    );
  }
  for (let i = 0; i < 2; i += 1) {
    slices.push(slice([ellipse(0, 0, 0.4, 0.7, 14)], ghostTone(0.65), 1, SHOULDER_LIFT + i, 0.4));
  }
  slices.push(slice([ellipse(0.06, 0, 0.16, 0.16, 10)], SPIRIT_CORE, 0.9, NECK_LIFT, 0.7));
  const cx = 0.1;
  HEAD_RADII.forEach((r, i) => {
    const lift = HEAD_LIFT + i;
    // Hair at the back and the sides; the face shows in front of it.
    if (i >= 1) {
      slices.push(
        slice([ellipse(cx - 0.06, 0, r * 1.02, r * 1.04)], GHOST_HAIR, 0.9 + 0.02 * i, lift, 1),
      );
    }
    const face =
      i >= 1 && i < HEAD_RADII.length - 1
        ? ellipse(cx + 0.05, 0, r * 0.98, r * 0.88)
        : ellipse(cx, 0, r * 1.05, r);
    slices.push(slice([face], SPIRIT_CORE, 0.95 + 0.01 * i, lift, 1));
    if (i === 1) {
      slices.push(slice([ellipse(cx + 0.3, 0, 0.06, 0.08, 8)], GHOST_HOLLOW, 1, lift, 1));
    }
    if (i === 2 || i === 3) {
      slices.push(
        slice(
          [ellipse(cx + 0.3, -0.14, 0.07, 0.08, 8), ellipse(cx + 0.3, 0.14, 0.07, 0.08, 8)],
          GHOST_HOLLOW,
          1,
          lift,
          1,
        ),
      );
    }
  });
  return slices;
}

/** Holy gold at `t` 0, its pale light at 1 (#4430): a ranger's spirit, told from the green ghost. */
export const STAG_GOLD = 0xffd96b;
export const STAG_LIGHT = 0xfff8dc;
/** The stag's eye. */
const STAG_EYE = 0x101418;

/** Holy gold at `t` 0, the pale light at 1: the stag pales as it rises. */
function stagTone(t: number): number {
  const mix = (shift: number): number => {
    const a = (STAG_GOLD >> shift) & 0xff;
    const b = (STAG_LIGHT >> shift) & 0xff;
    return Math.round(a + (b - a) * t) << shift;
  };
  return mix(16) | mix(8) | mix(0);
}

/**
 * The stag is drawn from the study's mock (`4428-spirits-study.mjs`), in
 * its units: `x` forward from its chest, `up` above the ground, its hooves
 * floating at 10. A mock unit is `STAG_LIFTS` lifts high and `STAG_X`
 * body radii long, so the antlers' tips reach a body's height.
 */
const STAG_LIFTS = 0.55;
const STAG_X = STAG_LIFTS * (1 / 12);
const STAG_HOOF = 10;
const stagX = (x: number): number => (x - 2) * STAG_X;
const stagLift = (up: number): number => HEM_LIFT - 1 + Math.round((up - STAG_HOOF) * STAG_LIFTS);

/** Each lift from mock height `from` to `to`: the lift, how far along it is, 0 to 1, and its height. */
function stagLifts(from: number, to: number): (readonly [number, number, number])[] {
  const [low, high] = [stagLift(from), stagLift(to)];
  return Array.from({ length: high - low + 1 }, (_, i) => [
    low + i,
    high === low ? 0 : i / (high - low),
    from + ((to - from) * i) / Math.max(1, high - low),
  ]);
}

/** Where along a polyline of mock points `up` is: its `x`, or `undefined` outside it. */
function along(line: readonly (readonly [number, number])[], up: number): number | undefined {
  for (let i = 1; i < line.length; i += 1) {
    const [x0, u0] = line[i - 1] ?? [0, 0];
    const [x1, u1] = line[i] ?? [0, 0];
    if ((up >= u0 && up <= u1) || (up <= u0 && up >= u1)) {
      return u1 === u0 ? x1 : x0 + ((x1 - x0) * (up - u0)) / (u1 - u0);
    }
  }
  return undefined;
}

/** An antler's beam, from the brow up and back, and the tine it forks into. */
const BEAM: readonly (readonly [number, number])[] = [
  [15, 37],
  [11.5, 44],
  [8, 47],
];
const TINE: readonly (readonly [number, number])[] = [
  [11.5, 44],
  [14.5, 48],
];
/** The halo: a ring of light round the head, in the stag's own plane. */
const HALO_X = 14;
const HALO_UP = 38;
const HALO_R = 9;

/**
 * The centre of the halo a stag of `radius` at `at` draws (#5607), world px:
 * its slices' centre, forward along `facing` (radians) in the stag's plane,
 * squashed as `placeSlices` places them, and `bob` px lower as the figure bobs.
 */
export function stagHalo(at: Point, facing: number, radius: number, bob: number): Point {
  const forward = stagX(HALO_X) * radius;
  return {
    x: at.x + Math.cos(facing) * forward,
    y:
      at.y +
      Math.sin(facing) * forward * VIEW_SQUASH -
      (stagLift(HALO_UP) + 1) * STACK_STEP * radius +
      bob,
  };
}

/**
 * A ranger's spirit as a stacked figure (#4430): the holy stag of the
 * spirits study's variant D (`docs/art/4428-spirits.md`), `x` forward
 * and `y` to the right. Four legs float over the ground, faint, under a
 * body that firms as it rises; a neck reaches up and forward to the
 * head, its muzzle, ears and dark eyes; two antlers fork up and back
 * from the brow, in the pale light; and a gold halo rings the head.
 */
export function stagSpiritSlices(): readonly StackSlice[] {
  const slices: StackSlice[] = [];
  const legs = [8.5, -9].flatMap((x) =>
    [-0.14, 0.14].map((y) => ellipse(stagX(x), y, 0.07, 0.06, 6)),
  );
  for (const [lift, t] of stagLifts(STAG_HOOF, 17)) {
    slices.push(slice(legs, stagTone(0.1 * t), 1 + 0.05 * t, lift, 0.2 + 0.25 * t));
  }
  for (const [lift, t] of stagLifts(18, 26)) {
    // The back is longer than the belly, and rounds off at either end.
    const round = Math.sin(t * Math.PI);
    slices.push(
      slice(
        [ellipse(stagX(-1), 0, (11 + 1.5 * round) * STAG_X, 0.22 + 0.06 * round, 14)],
        stagTone(0.2 + 0.2 * t),
        1.05 + 0.05 * t,
        lift,
        0.55 + 0.25 * t,
      ),
    );
  }
  // A short pale tail, raised at the rump.
  slices.push(slice([ellipse(stagX(-13.5), 0, 0.1, 0.06, 8)], STAG_LIGHT, 1.1, stagLift(24), 0.8));
  for (const [lift, t] of stagLifts(27, 33)) {
    slices.push(
      slice(
        [ellipse(stagX(5 + 8 * t), 0, 0.17, 0.13, 10)],
        stagTone(0.4 + 0.2 * t),
        1.1,
        lift,
        0.85 + 0.1 * t,
      ),
    );
  }
  for (const [lift, t] of stagLifts(34, 38)) {
    const head = ellipse(stagX(15.5), 0, 0.2 - 0.04 * t, 0.13 - 0.02 * t, 12);
    // The muzzle forward at the head's foot, the eyes over it.
    const muzzle = t < 0.5 ? [ellipse(stagX(19.5), 0, 0.09, 0.08, 8)] : [];
    slices.push(slice([head, ...muzzle], stagTone(0.65 + 0.15 * t), 1.15, lift, 1));
    if (lift === stagLift(36)) {
      slices.push(
        slice(
          [ellipse(stagX(18), -0.1, 0.04, 0.03, 6), ellipse(stagX(18), 0.1, 0.04, 0.03, 6)],
          STAG_EYE,
          1,
          lift,
          1,
        ),
      );
    }
  }
  // The ears, out to either side under the antlers.
  const ear = (side: number): Point[] => [
    { x: stagX(14), y: 0.1 * side },
    { x: stagX(12), y: 0.26 * side },
    { x: stagX(11.5), y: 0.08 * side },
  ];
  slices.push(slice([ear(-1), ear(1)], stagTone(0.7), 1.15, stagLift(38), 1));
  for (const [lift, t, up] of stagLifts(39, 48)) {
    // The antlers spread apart as they rise.
    const y = 0.08 + 0.14 * t;
    const parts = [along(BEAM, up), along(TINE, up)]
      .filter((x): x is number => x !== undefined)
      .flatMap((x) => [-y, y].map((side) => ellipse(stagX(x), side, 0.07, 0.07, 6)));
    slices.push(slice(parts, STAG_LIGHT, 1.2, lift, 1));
  }
  // The halo, a thin ring in the stag's plane: two beads of it at each lift, an arc at its ends.
  for (const [lift, , up] of stagLifts(HALO_UP - HALO_R, HALO_UP + HALO_R)) {
    const half = Math.sqrt(Math.max(0, HALO_R * HALO_R - (up - HALO_UP) ** 2));
    const parts =
      half < 3
        ? [ellipse(stagX(HALO_X), 0, Math.max(half, 1.5) * STAG_X, 0.06, 8)]
        : [-half, half].map((dx) => ellipse(stagX(HALO_X + dx), 0, 0.07, 0.06, 6));
    slices.push(slice(parts, STAG_GOLD, 1.25, lift, 0.85));
  }
  return slices;
}
