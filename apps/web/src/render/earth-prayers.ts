/**
 * The Dervish's Earth Prayers (epic #5273), as the asset-designer's study
 * draws them (docs/art/5273-earth-dust-study.md, #5982). Earth's rule holds: a
 * material crusted on a body, which comes off in pieces. Hers is sand, the
 * scythe's own pair, packed with Earth's dark edge into a hem of five lobes at
 * the foot of the robe.
 *
 * One hem per body, however many are worn: the first of the seven draws it,
 * black while Ebon Dust Aura is worn, and each other adds only its sign, each
 * in a place of its own and inside r + 6. The cast is one closed ring of grains
 * out to the reach, foe or no foe, and what it carries stays on each body it
 * passes. The hem crumbles at the end; under a release she spent it, and only
 * the release's own ring shows.
 *
 * The hem and its signs are the screen's and never turn. Their lumps are the
 * same on every body, so a hem that changes hands does not change shape. Under
 * reduced motion everything stands still: the hem whole, the ring at its reach.
 */

import { AREA_ADJACENT, AREA_NEARBY } from "@vibewars/game-core";

import { ACTOR_RADIUS } from "./arena-snapshot.js";
import { CRACK, DUST_LIT, OBSIDIAN, OBSIDIAN_GLINT, OBSIDIAN_MID } from "./earth-strikes.js";
import { EDGE } from "./earth-wards.js";
import { noise } from "./meteor-shower.js";
import { bodyBounds, capped, clamp01, elapsed, holds, STILL_FLASH, TURN } from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  ImpactHit,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";
import { SAND_GRAIN, SAND_SHADE } from "./steel-scythes.js";
import { headAt, lerpPoint, stroke } from "./steel-vocab.js";

// Earth Prayers, the dust (C1, #5994).

/** The crust's coats: the face, its shaded underside, its flecks and its edge. */
interface Coat {
  readonly face: number;
  readonly dark: number;
  readonly lit: number;
  readonly edge: number;
}
const SAND: Coat = { face: SAND_GRAIN, dark: SAND_SHADE, lit: DUST_LIT, edge: EDGE };
/** Ebon Dust Aura's black, edged in the glint: it lies on a dark body. */
const BLACK: Coat = {
  face: OBSIDIAN_MID,
  dark: OBSIDIAN,
  lit: OBSIDIAN_GLINT,
  edge: OBSIDIAN_GLINT,
};

/** The point `out` px from `at` at `angle`. */
const polar = (at: Point, out: number, angle: number): Point => ({
  x: at.x + Math.cos(angle) * out,
  y: at.y + Math.sin(angle) * out,
});

/** One grain of `colour`, `size` px round, over its shadow dot. */
function paintGrain(
  painter: SignaturePainter,
  at: Point,
  size: number,
  colour: number,
  shadow: number,
  alpha: number,
): void {
  painter.fillStyle(shadow, 0.75 * alpha);
  painter.fillCircle(at.x + 0.3, at.y + 0.4, size + 0.05);
  painter.fillStyle(colour, alpha);
  painter.fillCircle(at.x, at.y, size);
}

// --- The hem ----------------------------------------------------------------------------

/** The hem's arc round the body, rad, its lobes, and its inner edge, a share of the radius. */
export const HEM_FROM = 0.06 * TURN;
export const HEM_TO = 0.44 * TURN;
const HEM_LONG = HEM_TO - HEM_FROM;
const LOBES = 5;
export const HEM_IN = 0.68;
/** Where a lobe's middle lies, a share of the radius, and its half length and half depth, px at radius 14. */
const LOBE_AT = 0.85;
const LOBE_LONG = 3.3;
const LOBE_DEEP = 2.35;
const LUMP_POINTS = 9;
/** How long the hem takes to form, s, and how much later each lobe starts, of it, a lobe from the middle. */
export const FORM_SECONDS = 0.4;
const LOBE_LAG = 0.3;
/** The end: Earth's 600 ms, and how far the lumps go out, radii, and down, px. */
const CRUMBLE_SECONDS = 0.6;
const CRUMBLE_OUT = 0.45;
const CRUMBLE_FALL = 3;
/** The one moment of it held under reduced motion. */
const CRUMBLE_STILL = 0.6;

/** Lobe `index`'s angle. */
const lobeAngle = (index: number): number => HEM_FROM + ((index + 0.5) / LOBES) * HEM_LONG;

/** One lump of the crust at `at`: `long` and `deep` its half axes, the long one along `angle`. */
function paintLump(
  painter: SignaturePainter,
  at: Point,
  angle: number,
  long: number,
  deep: number,
  scale: number,
  coat: Coat,
  key: number,
  alpha = 1,
): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const place = (x: number, y: number): Point => ({
    x: at.x + cos * x - sin * y,
    y: at.y + sin * x + cos * y,
  });
  const outline = Array.from({ length: LUMP_POINTS }, (_, k) => {
    const t = (k / LUMP_POINTS) * TURN;
    const jag = 0.9 + 0.2 * noise(key, k);
    return place(Math.cos(t) * long * jag, Math.sin(t) * deep * jag);
  });
  painter.fillStyle(coat.face, alpha);
  painter.fillPoints(outline, true);
  painter.lineStyle(0.7 * scale, coat.edge, alpha);
  painter.strokePoints(outline, true);
  const under = [
    place(-0.55 * long, 0.5 * deep),
    place(0, 0.68 * deep),
    place(0.55 * long, 0.5 * deep),
  ];
  stroke(painter, under, 0.9 * scale, coat.dark, alpha);
  const lit = place(-0.3 * long, -0.3 * deep);
  painter.fillStyle(coat.lit, alpha);
  painter.fillCircle(lit.x, lit.y, 0.45 * scale);
  const pit = place(0.3 * long, -0.05 * deep);
  painter.fillStyle(coat.dark, alpha);
  painter.fillCircle(pit.x, pit.y, 0.4 * scale);
}

/** The hem on a body, `formed` 0..1 of it: the lobes grow, the middle one first and on top. */
function paintHem(painter: SignaturePainter, frame: OnBodyFrame, formed: number, coat: Coat): void {
  const scale = scaleOf(frame);
  for (const lobe of [0, 4, 1, 3, 2]) {
    const grown = clamp01(formed * (1 + 2 * LOBE_LAG) - Math.abs(lobe - 2) * LOBE_LAG);
    if (grown > 0) {
      const angle = lobeAngle(lobe);
      paintLump(
        painter,
        polar(frame.at, frame.radius * LOBE_AT, angle),
        angle - Math.PI / 2,
        LOBE_LONG * scale * grown,
        LOBE_DEEP * scale * grown,
        scale,
        coat,
        lobe,
      );
    }
  }
}

/** The hem coming off, `t` of the way: its lumps drop from the rim to the ground, turn and shrink. */
function paintCrumble(painter: SignaturePainter, frame: OnBodyFrame, t: number, coat: Coat): void {
  const scale = scaleOf(frame);
  const left = 1 - 0.55 * t;
  for (let lobe = 0; lobe < LOBES; lobe += 1) {
    const angle = lobeAngle(lobe);
    const out = polar(frame.at, frame.radius * (LOBE_AT + CRUMBLE_OUT * t), angle);
    const at = { x: out.x, y: out.y + CRUMBLE_FALL * scale * t * t };
    paintLump(
      painter,
      at,
      angle - Math.PI / 2 + t * 1.4,
      LOBE_LONG * scale * left,
      LOBE_DEEP * scale * left,
      scale,
      coat,
      lobe,
      1 - 0.5 * t * t,
    );
    painter.fillStyle(coat.face, 0.9 * (1 - 0.5 * t));
    for (let grain = 0; grain < 3; grain += 1) {
      const key = 20 + 2 * (lobe * 3 + grain);
      const off = polar(at, (2 + 4 * noise(0, key)) * scale * t, TURN * noise(0, key + 1));
      painter.fillCircle(off.x, off.y, 0.7 * scale);
    }
  }
}

// --- The signs --------------------------------------------------------------------------

/** One thorn from `from` out along `angle`: dark-edged sand, one side shaded. */
function paintThorn(
  painter: SignaturePainter,
  from: Point,
  angle: number,
  long: number,
  half: number,
  scale: number,
  alpha: number,
): void {
  const tip = polar(from, long, angle);
  const left = polar(from, half, angle - Math.PI / 2);
  const right = polar(from, half, angle + Math.PI / 2);
  painter.fillStyle(SAND.face, alpha);
  painter.fillTriangle(left.x, left.y, tip.x, tip.y, right.x, right.y);
  painter.lineStyle(0.6 * scale, SAND.edge, alpha);
  painter.strokePoints([left, tip, right], true);
  stroke(painter, [lerpPoint(left, right, 0.75), tip], 0.6 * scale, SAND.dark, alpha);
}

type SignPaint = (painter: SignaturePainter, frame: OnBodyFrame, alpha: number) => void;

/** A crack's bends: the share of the radius out, and how far off its lobe's middle, rad. */
const CRACK_BENDS = [
  [0.66, -0.08],
  [0.8, 0.07],
  [0.89, -0.05],
  [1.02, 0.05],
] as const;

/** Staggering Force: a dark crack across each lobe, the glint's on a black one. */
const paintCracks: SignPaint = (painter, frame, alpha) => {
  const colour = coatOf(frame.worn) === BLACK ? BLACK.lit : CRACK;
  for (let lobe = 0; lobe < LOBES; lobe += 1) {
    const bends = CRACK_BENDS.map(([out, off]) =>
      polar(frame.at, frame.radius * out, lobeAngle(lobe) + off),
    );
    stroke(painter, bends, 1.1 * scaleOf(frame), colour, alpha);
  }
};

/** Dust Cloak's grains, how far in they drift, radii, and how long a lap takes, s. */
const ADRIFT = 13;
const ADRIFT_IN = 0.35;
const ADRIFT_OUT = 0.65;
const ADRIFT_LAP = 6;

/** Dust Cloak: loose grains adrift over the robe, inside the hem. */
const paintAdrift: SignPaint = (painter, frame, alpha) => {
  const lap = frame.reducedMotion ? 0 : frame.clock / ADRIFT_LAP;
  for (let grain = 0; grain < ADRIFT; grain += 1) {
    const out = ADRIFT_IN + (ADRIFT_OUT - ADRIFT_IN) * noise(frame.seed, grain);
    const at = polar(frame.at, frame.radius * out, (grain / ADRIFT + lap) * TURN);
    paintGrain(painter, at, 0.8 * scaleOf(frame), SAND.face, SAND.edge, alpha);
  }
};

/** Aura of Thorns' barbs, where they stand, radii, and their two lengths, px. */
const BARBS = 6;
const BARB_FROM = 0.98;
const BARB_LONG = [4, 6] as const;

/** Aura of Thorns: barbs standing out of the hem, r + 6 at the longest. */
const paintBarbs: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  for (let barb = 0; barb < BARBS; barb += 1) {
    const angle = HEM_FROM + (barb / (BARBS - 1)) * HEM_LONG;
    const from = polar(frame.at, frame.radius * BARB_FROM, angle);
    const long = BARB_LONG[barb % 2 === 0 ? 0 : 1];
    paintThorn(painter, from, angle, long * scale, 1.3 * scale, scale, alpha);
  }
};

/** Mirage Cloak's ghosts: how far to either side, px, and how far past the hem's ends they run, rad. */
const GHOST_ASIDE = 6;
const GHOST_PAST = 0.06 * TURN;
const GHOST_POINTS = 15;

/** Mirage Cloak: two pale copies of the hem, one to either side, under the body. */
const paintGhosts: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  for (const side of [-1, 1]) {
    const at = { x: frame.at.x + side * GHOST_ASIDE * scale, y: frame.at.y };
    const arc = (out: number): Point[] =>
      Array.from({ length: GHOST_POINTS }, (_, k) =>
        polar(
          at,
          frame.radius * out,
          HEM_FROM - GHOST_PAST + (k / (GHOST_POINTS - 1)) * (HEM_LONG + 2 * GHOST_PAST),
        ),
      );
    const rim = arc(1);
    painter.fillStyle(SAND.lit, 0.6 * alpha);
    painter.fillPoints([...rim, ...arc(HEM_IN).reverse()], true);
    stroke(painter, rim, 0.9 * scale, SAND.edge, 0.7 * alpha);
  }
};

/** A strand's points, and which of them carry a barb. */
const STRAND_POINTS = 17;
const STRAND_BARBS = [3, 8, 13] as const;

/** Veil of Thorns: two thin barbed strands crossing up each flank, inside the rim. */
const paintStrands: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  for (const side of [1, -1]) {
    // From the hem's end up the flank to the shoulder.
    const angleAt = (k: number): number => Math.PI / 2 - side * (Math.PI / 2 - 0.25 + 1.35 * k);
    for (const phase of [0, Math.PI]) {
      const place = (index: number): Point => {
        const k = index / (STRAND_POINTS - 1);
        const out = 0.8 + 0.11 * Math.sin(3 * Math.PI * k + phase);
        return polar(frame.at, frame.radius * out, angleAt(k));
      };
      const strand = Array.from({ length: STRAND_POINTS }, (_, index) => place(index));
      stroke(painter, strand, 1.5 * scale, SAND.edge, alpha);
      stroke(painter, strand, 0.8 * scale, SAND.face, alpha);
      for (const index of STRAND_BARBS) {
        const from = place(index);
        const tip = polar(from, 1.9 * scale, angleAt(index / (STRAND_POINTS - 1)) + side * 0.6);
        stroke(painter, [from, tip], 0.7 * scale, SAND.face, alpha);
      }
    }
  }
};

const SCALES = 7;

/** Armor of Sanctity: smooth scales laid along the hem, in its coat, and one lit line on its top edge. */
const paintScales: SignPaint = (painter, frame, alpha) => {
  const scale = scaleOf(frame);
  const coat = coatOf(frame.worn);
  const half = (HEM_LONG / SCALES) * 0.56;
  const place = (out: number, angle: number): Point => polar(frame.at, frame.radius * out, angle);
  for (let index = 0; index < SCALES; index += 1) {
    const angle = HEM_FROM + ((index + 0.5) / SCALES) * HEM_LONG;
    const plate = [
      place(0.7, angle - half),
      place(0.7, angle + half),
      place(0.9, angle + half),
      place(1.03, angle),
      place(0.9, angle - half),
    ];
    painter.fillStyle(coat.face, alpha);
    painter.fillPoints(plate, true);
    painter.lineStyle(0.6 * scale, coat.edge, alpha);
    painter.strokePoints(plate, true);
  }
  const top = Array.from({ length: 15 }, (_, k) => place(0.69, HEM_FROM + (k / 14) * HEM_LONG));
  stroke(painter, top, 1.1 * scale, coat.lit, alpha);
};

// --- The seven --------------------------------------------------------------------------

/** One of the seven: its sign, how far its ring runs, and what lands on each foe. */
interface Prayer {
  /** The sign under the body, or over the hem; Ebon Dust Aura's is the hem's own black. */
  readonly under?: SignPaint;
  readonly over?: SignPaint;
  readonly reach: number;
  readonly lands?: Landing;
}

/** Paints what the ring left on `hit`, `from` its caster's feet. */
type Landing = (
  painter: SignaturePainter,
  hit: ImpactHit,
  from: Point,
  seed: number,
  alpha: number,
) => void;

/** The sand slap: a flat splash on the near rim, and grains thrown on past it. */
const paintSlap: Landing = (painter, hit, from, seed, alpha) => {
  const angle = Math.atan2(from.y - hit.at.y, from.x - hit.at.x);
  for (const [index, aside] of [-0.5, 0.5, 0].entries()) {
    const at = polar(hit.at, ACTOR_RADIUS * 0.86, angle + aside);
    paintLump(painter, at, angle + aside - Math.PI / 2, 3.4, 2, 1, SAND, index, alpha);
  }
  for (let grain = 0; grain < 12; grain += 1) {
    const out = 0.75 + 0.75 * noise(seed, 2 * grain);
    const aside = (noise(seed, 2 * grain + 1) - 0.5) * 2.4;
    const at = polar(hit.at, ACTOR_RADIUS * out, angle + aside);
    paintGrain(painter, at, 0.8, SAND.face, SAND.dark, alpha);
  }
};

/** Three thorns struck into the near side, their points in the body. */
const paintStuck: Landing = (painter, hit, from, _seed, alpha) => {
  const angle = Math.atan2(from.y - hit.at.y, from.x - hit.at.x);
  for (const aside of [-0.55, 0, 0.55]) {
    const butt = polar(hit.at, ACTOR_RADIUS * 1.3, angle + aside);
    paintThorn(painter, butt, angle + aside + Math.PI, 8, 1.4, 1, alpha);
  }
};

/** Half the width of the two rows of grains across the eyes, and how far under the head's top they lie, u. */
const EYES_HALF = 4.2;
const EYES_DOWN = 3.5;

/** Black grains across the eyes, each in the glint's rim: on the head, inside the wisp the Blind cue sends round it. */
const paintEyes: Landing = (painter, hit, _from, seed, alpha) => {
  const head = headAt(hit.at, hit.tall);
  for (let grain = 0; grain < 12; grain += 1) {
    const row = grain < 6 ? -1 : 1;
    const along = (grain % 6) + 0.25 * row + 0.7 * (noise(seed, 2 * grain) - 0.5);
    const x = head.x + (along / 2.5 - 1) * EYES_HALF;
    const y = head.y + EYES_DOWN + row * (0.3 + 2.6 * noise(seed, 2 * grain + 1));
    painter.fillStyle(BLACK.lit, 0.55 * alpha);
    painter.fillCircle(x, y, 1.15);
    painter.fillStyle(BLACK.dark, alpha);
    painter.fillCircle(x, y, 0.85);
  }
};

const EBON = "ebon-dust-aura";
const PRAYERS = {
  "staggering-force": { over: paintCracks, reach: AREA_NEARBY, lands: paintSlap },
  "dust-cloak": { over: paintAdrift, reach: AREA_NEARBY, lands: paintSlap },
  "aura-of-thorns": { under: paintBarbs, reach: AREA_NEARBY, lands: paintStuck },
  "mirage-cloak": { under: paintGhosts, reach: AREA_NEARBY, lands: paintSlap },
  "veil-of-thorns": { over: paintStrands, reach: AREA_NEARBY, lands: paintStuck },
  [EBON]: { reach: AREA_NEARBY, lands: paintEyes },
  "armor-of-sanctity": { over: paintScales, reach: AREA_ADJACENT },
} as const satisfies Record<string, Prayer>;
type PrayerId = keyof typeof PRAYERS;

const isPrayer = (id: string): boolean => Object.hasOwn(PRAYERS, id);

/**
 * Which of `worn` draws the hem: the first of the seven in `worn`'s own
 * order, the one its looks are painted in, so the hem lies under every sign.
 */
export function hemOwner(worn: readonly string[]): string | undefined {
  return worn.find(isPrayer);
}

/** The coat of the hem `worn` has: black with Ebon Dust Aura among them, whoever draws it. */
const coatOf = (worn: readonly string[]): Coat => (worn.includes(EBON) ? BLACK : SAND);

/** A look's size scale: 1 on a body of radius 14, the study's. */
function scaleOf(frame: OnBodyFrame): number {
  return frame.radius / ACTOR_RADIUS;
}

/** How far a prayer has formed, 0..1: whole once renewed, and under reduced motion. */
function formedOf(frame: OnBodyFrame): number {
  return frame.reducedMotion || frame.renewedAt !== null
    ? 1
    : clamp01(elapsed(frame) / FORM_SECONDS);
}

/** The hem and `prayer`'s sign on the body, and the hem crumbling as it ends. */
function wornArt(prayer: Prayer): OnBodyArt {
  return {
    paintUnder(painter, frame) {
      if (holds(frame)) {
        prayer.under?.(painter, frame, formedOf(frame));
      }
    },
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const formed = formedOf(frame);
      if (hemOwner(frame.worn) === frame.statusId) {
        // Over another prayer's the hem stands already: it never forms twice.
        const shared = frame.worn.filter(isPrayer).length > 1;
        paintHem(painter, frame, shared ? 1 : formed, coatOf(frame.worn));
      }
      prayer.over?.(painter, frame, formed);
    },
    bounds: bodyBounds(1, 12),
    // C2 (#5995) flies the pieces of Staggering Force, Dust Cloak and Aura of
    // Thorns to the foes their ends strike; here all seven only crumble.
    end: {
      seconds: CRUMBLE_SECONDS,
      paint(painter, frame, t) {
        // A release spent it: the release's own ring stands alone.
        if (frame.releasedBy === null) {
          paintCrumble(painter, frame, frame.reducedMotion ? CRUMBLE_STILL : t, coatOf(frame.worn));
        }
      },
    },
  };
}

// --- The cast ---------------------------------------------------------------------------

/** How long the ring runs to its reach, s, how soon it is gone after, and how long a landing stands. */
export const RING_SECONDS = 0.25;
export const RING_FADE = 0.1;
export const LANDING_SECONDS = 0.3;
/** The share of a landing's time over which it goes. */
const LANDING_FADE = 0.3;
/** One grain of the ring to this much of it, px, how far off the line they lie, and a tail's length. */
const GRAIN_EVERY = 3.4;
const GRAIN_OFF = 1.7;
const TAIL = 5;

/** The cast ring, `t` of its way from her feet to `reach`: grains on a shade line, tails while it runs. */
function paintRing(
  painter: SignaturePainter,
  feet: Point,
  reach: number,
  t: number,
  coat: Coat,
  seed: number,
  alpha: number,
): void {
  const out = ACTOR_RADIUS + (reach - ACTOR_RADIUS) * t;
  // The line under the grains carries the ring on pale floors.
  painter.lineStyle(2.6, EDGE, 0.35 * alpha);
  painter.strokeCircle(feet.x, feet.y, out);
  painter.lineStyle(1.5, coat.dark, 0.8 * alpha);
  painter.strokeCircle(feet.x, feet.y, out);
  // As many all the way, so no grain appears or goes as it runs.
  const count = Math.round((TURN * reach) / GRAIN_EVERY);
  for (let grain = 0; grain < count; grain += 1) {
    const angle = (grain / count) * TURN;
    const at = out + (2 * noise(seed, 2 * grain) - 1) * GRAIN_OFF;
    const place = polar(feet, at, angle);
    if (t < 1 && grain % 2 === 0) {
      stroke(painter, [polar(feet, at - TAIL, angle), place], 0.7, coat.dark, 0.7 * alpha);
    }
    painter.fillStyle(coat === BLACK && grain % 4 === 0 ? coat.lit : coat.face, alpha);
    painter.fillCircle(place.x, place.y, 0.75 + 0.45 * noise(seed, 2 * grain + 1));
  }
}

/** When the ring to `reach` passes `at`, s after it left `feet`. */
function passedAt(feet: Point, at: Point, reach: number): number {
  const far = Math.hypot(at.x - feet.x, at.y - feet.y) - ACTOR_RADIUS;
  return RING_SECONDS * clamp01(far / (reach - ACTOR_RADIUS));
}

/** `id`'s cast: the ring, and what it leaves on each foe it passes. Its later messages are not this one's. */
function castArt(id: PrayerId): ImpactArt {
  const { reach, lands }: Prayer = PRAYERS[id];
  const coat = id === EBON ? BLACK : SAND;
  const life = (frame: ImpactFrame): number =>
    frame.reducedMotion ? STILL_FLASH : RING_SECONDS + LANDING_SECONDS;
  return {
    // The end, Ebon Dust Aura's extra damage and its cure come under the same id (C2, #5995).
    takes: (strike) => strike.casterApplied.includes(id),
    life,
    paintGround(painter, frame) {
      const still = frame.reducedMotion;
      const alpha = still ? 1 : clamp01(1 - (frame.age - RING_SECONDS) / RING_FADE);
      if (frame.casterFeet !== undefined && alpha > 0 && frame.age < life(frame)) {
        const t = still ? 1 : clamp01(frame.age / RING_SECONDS);
        paintRing(painter, frame.casterFeet, reach, t, coat, frame.seed, alpha);
      }
    },
    paintAir(painter, frame) {
      const feet = frame.casterFeet;
      if (lands === undefined || feet === undefined) {
        return;
      }
      for (const [index, hit] of frame.hits.entries()) {
        // Her own cast marks her: nothing lands on her.
        if (hit.marked) {
          continue;
        }
        const since = frame.reducedMotion ? 0 : frame.age - passedAt(feet, hit.at, reach);
        if (since >= 0 && since < LANDING_SECONDS) {
          const alpha = clamp01((1 - since / LANDING_SECONDS) / LANDING_FADE);
          lands(painter, hit, feet, frame.seed + index, alpha);
        }
      }
    },
    // Struck foes are anywhere in the reach, and the strike may be placed at any of them or at her.
    bounds(x, y) {
      const out = 2 * reach + 2 * ACTOR_RADIUS;
      return { left: x - out, top: y - out, right: x + out, bottom: y + out };
    },
  };
}

const prayerOf = (id: PrayerId): SkillSignature =>
  capped({ impact: castArt(id), onBody: wornArt(PRAYERS[id]) });

export const EARTH_PRAYERS_SIGNATURES: SignatureTable = {
  "dervish.staggering-force": prayerOf("staggering-force"),
  "dervish.dust-cloak": prayerOf("dust-cloak"),
  "dervish.aura-of-thorns": prayerOf("aura-of-thorns"),
  "dervish.mirage-cloak": prayerOf("mirage-cloak"),
  "dervish.veil-of-thorns": prayerOf("veil-of-thorns"),
  "dervish.ebon-dust-aura": prayerOf(EBON),
  "dervish.armor-of-sanctity": prayerOf("armor-of-sanctity"),
};
