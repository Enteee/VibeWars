/**
 * Curses, the wells and the strips (#5384, ADR-0070), Necromancer slice 3D
 * of #5273 and the last Curses card, in #5332's language
 * (docs/art/5273-dark-wells-study.md).
 *
 * A well is a mouth: #5357's heart in the renderer's violet pool, deep where
 * Blood's is maroon and a size up, with one tell each: Silence's lit slit
 * and inward ripples, Darkness' unlit lens, Ruin's three white cracks,
 * Weariness' pale pit with beads sinking into it. A foe in Silence wears
 * #5376's gag; a hexed foe in Darkness wears the veil across the eyes. Both
 * follow the well's aura status, which has no start: they stand whole the
 * frame a foe steps in. The study's drain is dropped, as #5357 dropped the
 * Blood wells' threads: the ground frame has no bodies, the body frame no well.
 *
 * A strip is a tear, one arc per enchantment it took off (`removed`, eight
 * at most; one enchantment is the ring split in two), and what it does next
 * is a mark of its own: Rip's Bleeding clot at the hem, Corrupt's shard on
 * the chest, Pain's pale shatter, Rend's price, Chilblains' frost. A strip
 * that took nothing plays nothing. Desecrate and Defile take nothing and
 * count: one thin ring per enchantment the body wore, out to r+6.
 *
 * Worn marks stay inside r+6, lit along their top. Energy is pale, never
 * blue. Under reduced motion the hearts hold their mid frame, a tear stands
 * half lifted, Pain's shards stand mid-flight and the count's rings are all on.
 */

import { paintGag, RIME_LARGE, RIME_SMALL, throatOf } from "./dark-casting.js";
import { chestOf, snap, snapBeat, SNAP_SECONDS, strikeHandOf, strikeSide } from "./dark-curses.js";
import {
  casterBody,
  heartDeep,
  heartWell,
  paleBead,
  type HeartLook,
  type HeartTell,
} from "./dark-gifts.js";
import {
  breastOf,
  clotBeat,
  clotFade,
  colourOf,
  CLOT_SECONDS,
  flankOf,
  handBounds,
  paidSeconds,
  paintClot,
  paintClots,
  paintPaidDrops,
  paintPaidPool,
  placeOf,
} from "./dark-rot.js";
import { burst } from "./dark-steals.js";
import {
  airFade,
  between,
  DARK_DEEP,
  DARK_PULSE,
  DARK_RIM,
  DARK_SMOKE,
  darkPulse,
  droplet,
  hitSeed,
  MAROON,
  MAROON_LIT,
  moved,
  seeded,
  towards,
} from "./dark-strikes.js";
import {
  arc,
  DARK_CAST,
  END_SECONDS,
  FLAT,
  formedOf,
  HEAVY_CAST,
  hex,
  lastOf,
  LIT,
  POOL_DROP,
  RING_BRASS,
  smokeLine,
  tear,
  TEAR_SECONDS,
  wearerOf,
  type Mark,
  type TearEdge,
} from "./dark-statuses.js";
import {
  AIR_CAP,
  bodyBounds,
  boundsAround,
  capped,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  STILL_FLASH,
  TURN,
  upBody,
} from "./signature-kit.js";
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
import { ellipse } from "./water-strikes.js";

// --- The wells: four hearts ------------------------------------------------------------------

/** The Curses' heart (#5384): deep where Blood's is maroon, lit on its upper left, 9 u to Blood's 7. */
export const CURSE_HEART: HeartLook = { dome: DARK_DEEP, lit: DARK_SMOKE, size: 9 / 7 };
/** Darkness' heart: the one unlit Dark mark. */
const UNLIT_HEART: HeartLook = { ...CURSE_HEART, lit: undefined };
/** A core darker than the deep: Darkness' lens, Weariness' throat, the slit's lower lip. */
const CORE = 0x0b0810;

/** Silence's ripples: how many run in at once, and how far out they start, of the heart's size. */
const RIPPLES = 2;
const RIPPLE_FROM = 1.7;

/** Silence's tell: the slit across the dome, lit above and dark below, and two ripples running in. */
const SLIT: HeartTell = (painter, at, size, alpha, flat, cycle) => {
  const deep = heartDeep(flat);
  for (let ripple = 0; ripple < RIPPLES; ripple += 1) {
    const k = (cycle + ripple / RIPPLES) % 1;
    const r = size * (RIPPLE_FROM - (RIPPLE_FROM - 1.3) * k);
    painter.lineStyle(0.7, DARK_RIM, 0.45 * Math.sin(k * Math.PI) * alpha);
    painter.strokePoints(ellipse(at, r, deep), true);
  }
  const w = size * 0.7;
  painter.lineStyle(1.1, CORE, 0.95 * alpha);
  painter.lineBetween(at.x - w, at.y + 0.4, at.x + w, at.y + 0.4);
  painter.lineStyle(LIT, DARK_RIM, 0.9 * alpha);
  painter.lineBetween(at.x - w, at.y - 0.4, at.x + w, at.y - 0.4);
};

/** Darkness' tell: a soft smoke halo round the lens and a darker core in it, nothing lit. */
const LENS: HeartTell = (painter, at, size, alpha, flat) => {
  const deep = heartDeep(flat);
  painter.lineStyle(2.4, DARK_SMOKE, 0.3 * alpha);
  painter.strokePoints(ellipse(at, size * 1.45, deep), true);
  painter.fillStyle(CORE, 0.95 * alpha);
  painter.fillPoints(ellipse(at, size * 0.5, deep), true);
};

/** Ruin's three cracks, the angles they drive out at. */
const CRACKS = [TURN * 0.6, TURN * 0.93, TURN * 0.27];

/** Ruin's tell: three cracks in the Cracked Armor white driving out from the dome's centre. */
const CRACKED: HeartTell = (painter, at, size, alpha, flat) => {
  const deep = heartDeep(flat);
  const white = colourOf("cracked-armor");
  for (const [index, angle] of CRACKS.entries()) {
    const d = { x: Math.cos(angle), y: Math.sin(angle) * deep };
    const bend = moved(at, d, size * 0.5);
    const tip = moved(bend, { x: d.y, y: -d.x }, index === 1 ? 0.8 : -0.8);
    const end = moved(tip, d, size * 0.55);
    painter.lineStyle(0.7, white, 0.9 * alpha);
    painter.strokePoints([at, tip, end], false);
  }
};

/** Weariness' three spokes, the angles its beads sink along. */
const SPOKES = [TURN * 0.62, TURN * 0.88, TURN * 0.25];

/** Weariness' tell: a pale rim round a deep throat with a darker core, pale beads sinking into it. */
const PIT: HeartTell = (painter, at, size, alpha, flat, cycle) => {
  const deep = heartDeep(flat);
  painter.fillStyle(DARK_DEEP, alpha);
  painter.fillPoints(ellipse(at, size * 0.75, deep), true);
  painter.fillStyle(CORE, alpha);
  painter.fillPoints(ellipse(at, size * 0.35, deep), true);
  painter.lineStyle(0.9, DARK_PULSE, 0.85 * alpha);
  painter.strokePoints(ellipse(at, size, deep), true);
  for (const [index, angle] of SPOKES.entries()) {
    const k = (cycle + index / SPOKES.length) % 1;
    const d = { x: Math.cos(angle), y: Math.sin(angle) * deep };
    paleBead(painter, moved(at, d, size * (1 - 0.75 * k)), 0.9 * (1 - 0.6 * k), alpha * (1 - k));
  }
};

/**
 * A well's price (#5384): with no corpse the caster pays in health, droplets
 * off the hand into its own pool. On a corpse, or with the caster out of
 * view, nothing plays. `also` adds what the well's own trigger draws over
 * the struck body, inside the 600 ms cap.
 */
function wellStrike(also: ImpactArt["paintAir"] = none): ImpactArt {
  return {
    life: () => paidSeconds(),
    paintGround: paintPaidPool,
    paintAir(painter, frame) {
      paintPaidDrops(painter, frame);
      if (frame.age < (frame.reducedMotion ? STILL_FLASH : AIR_CAP)) {
        also(painter, frame);
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  };
}

// --- The wells: what a foe inside wears ------------------------------------------------------

/** How far a well's mark has formed: an aura status has no start, so it stands whole from the first frame. */
function insideOf(frame: OnBodyFrame): number {
  return frame.startedAt === null ? 1 : formedOf(frame);
}

/**
 * A mark worn while standing in a well: `mark`, on bodies `wears` lets it
 * on, with no leech and no pool (a well is no hex). Stepping out, it sinks
 * and fades as a hex's mark does: the plain end beat.
 */
function inside(mark: Mark, wears: (frame: OnBodyFrame) => boolean = () => true): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (holds(frame) && wears(frame)) {
        mark(painter, frame, insideOf(frame), 1);
      }
    },
    bounds: bodyBounds(1.6, 8),
    end: {
      seconds: END_SECONDS,
      paint(painter, frame, t) {
        if (!wears(frame)) {
          return;
        }
        const last = lastOf(frame);
        const slid = frame.reducedMotion ? 0.5 : easeOut(t);
        mark(painter, { ...last, at: { x: last.at.x, y: last.at.y + slid * 6 } }, 1, 1 - t);
      },
    },
  };
}

/** The veil's half-width, radii, its height between the throat and the brow, and its trailing ends, px. */
const VEIL_WIDE = 0.95;
const VEIL_DOWN = -0.68;
const VEIL_TRAIL = 4.5;

/** The eyes, above the throat: where the veil lies. */
function eyesOf(frame: OnBodyFrame): Point {
  const throat = throatOf(frame);
  return { x: throat.x, y: upBody(frame, 0.475 - 0.5 * VEIL_DOWN).y };
}

/**
 * The veil: a straight smoke band across the eyes, higher and wider than the
 * gag, lit along its top, its back end trailing off into smoke behind the head.
 */
function paintVeil(
  painter: SignaturePainter,
  frame: OnBodyFrame,
  formed: number,
  alpha: number,
): void {
  if (formed <= 0) {
    return;
  }
  const eyes = eyesOf(frame);
  const w = frame.radius * VEIL_WIDE * formed;
  smokeLine(
    painter,
    [
      { x: eyes.x - w, y: eyes.y },
      { x: eyes.x + w, y: eyes.y },
    ],
    2,
    alpha,
  );
  const back = -strikeSide(frame);
  const end = { x: eyes.x + back * w, y: eyes.y };
  for (const [lane, width] of [
    [-0.8, 1.1],
    [0.9, 0.8],
  ] as const) {
    painter.lineStyle(width, DARK_DEEP, 0.85 * alpha);
    painter.strokePoints(
      [
        end,
        { x: end.x + back * VEIL_TRAIL * 0.5 * formed, y: end.y + lane },
        { x: end.x + back * VEIL_TRAIL * formed, y: end.y + lane * 2 + 0.8 },
      ],
      false,
    );
  }
}

/** The well's tell on Silence's foes: #5376's gag, the same forbidding. */
const GAGGED: OnBodyArt = inside(paintGag);

/** The veil on Darkness' foes, only those the miss is for: the hexed. */
const VEILED: OnBodyArt = inside(paintVeil, (frame) => frame.hexed);

/** Well of Silence (#5384): the slit heart; every foe inside gagged. */
export const WELL_OF_SILENCE: SkillSignature = {
  groundAura: heartWell(CURSE_HEART, SLIT),
  onBody: GAGGED,
  impact: wellStrike(),
};

/** Well of Darkness (#5384): the unlit heart; every hexed foe inside veiled. */
export const WELL_OF_DARKNESS: SkillSignature = {
  groundAura: heartWell(UNLIT_HEART, LENS),
  onBody: VEILED,
  impact: wellStrike(),
};

/**
 * Well of Ruin (#5384): the cracked heart. Its trigger, a physical hit on a
 * foe inside, goes out under the well's id: the Cracked Armor clot on the
 * breast of each foe it gave it, in the cracks' white.
 */
export const WELL_OF_RUIN: SkillSignature = {
  groundAura: heartWell(CURSE_HEART, CRACKED),
  impact: wellStrike((painter, frame) => {
    paintClots(painter, frame, "cracked-armor", breastOf);
  }),
};

/** Well of Weariness (#5384): the pale pit; nothing worn, the energy bar is the player's own. */
export const WELL_OF_WEARINESS: SkillSignature = {
  groundAura: heartWell(CURSE_HEART, PIT),
  impact: wellStrike(),
};

// --- Lingering Curse and Corrupt Enchantment: the pall and the shard -------------------------

/** The pall: its half-width, radii, how flat its crescent lies, how far its tatters hang, px. */
const PALL_WIDE = 0.95;
const PALL_FLAT = 0.5;
const PALL_FROM = TURN * 0.52;
const PALL_TO = TURN * 0.98;
const TATTERS = [0.3, 0.5, 0.7];
const TATTER = 3;

/** The pall's crescent, shoulder to shoulder over the head, `formed` of the way from the left. */
function pallPoints(frame: OnBodyFrame, formed: number): Point[] {
  const r = frame.radius * PALL_WIDE;
  const centre = { x: frame.at.x, y: frame.at.y - frame.tall - 1 + r * PALL_FLAT };
  return arc(centre, r, PALL_FLAT, PALL_FROM, PALL_FROM + (PALL_TO - PALL_FROM) * formed, 12);
}

/**
 * The pall: a deep crescent along the upper rim from shoulder to shoulder,
 * lit along its top, three tatters hanging, a maroon bead at each shoulder.
 * It draws across from the left as it lands.
 */
const paintPall: Mark = (painter, frame, formed, alpha) => {
  if (formed <= 0) {
    return;
  }
  const points = pallPoints(frame, formed);
  smokeLine(painter, points, 2.2, alpha);
  const whole = pallPoints(frame, 1);
  for (const share of TATTERS) {
    if (share > formed) {
      continue;
    }
    const at = whole[Math.round(share * (whole.length - 1))] ?? frame.at;
    painter.lineStyle(1, DARK_DEEP, 0.85 * alpha);
    painter.strokePoints(
      [at, { x: at.x + 0.6, y: at.y + TATTER * 0.6 }, { x: at.x - 0.3, y: at.y + TATTER }],
      false,
    );
  }
  for (const at of [whole[0], formed >= 1 ? whole[whole.length - 1] : undefined]) {
    if (at !== undefined) {
      painter.fillStyle(MAROON, 0.95 * alpha);
      painter.fillCircle(at.x, at.y, 1.2);
      painter.fillStyle(MAROON_LIT, 0.8 * alpha);
      painter.fillCircle(at.x - 0.35, at.y - 0.4, 0.45);
    }
  }
};

/** Lingering Curse (#5384, elite): the leech and the pall. Worn only: the lessened heal sends nothing. */
export const LINGERING_CURSE: SkillSignature = {
  cast: DARK_CAST,
  onBody: hex(paintPall),
};

/** The shard: where it lies, share of the height up, its half-width, radii, and its sag. */
const SHARD_AT = 0.55;
const SHARD_WIDE = 0.62;
const SHARD_FLAT = 0.35;
/** How often a maroon bead seeps from under it, s, and how far it runs, px. */
const SEEP_EVERY = 1.4;
const SEEP_RUN = 3;

/** The shard's arc across the chest, sagging, at `at`. */
function shardPoints(at: Point, wide: number): Point[] {
  return arc(at, wide, SHARD_FLAT, TURN * 0.08, TURN * 0.42, 9);
}

/** A torn arc as a shard: deep, a thin brass edge under it, a lit rim along its top. */
function paintShardArc(
  painter: SignaturePainter,
  points: readonly Point[],
  brass: number,
  alpha: number,
): void {
  painter.lineStyle(2.4, DARK_DEEP, 0.95 * alpha);
  painter.strokePoints(points, false);
  painter.lineStyle(0.6, RING_BRASS, brass * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y + 1 })),
    false,
  );
  painter.lineStyle(LIT, DARK_RIM, 0.85 * alpha);
  painter.strokePoints(
    points.map((point) => ({ x: point.x, y: point.y - 1.1 })),
    false,
  );
}

/** The shard: the corrupted arc lying across the chest, maroon seeping from under it. */
const paintShard: Mark = (painter, frame, formed, alpha) => {
  if (formed <= 0) {
    return;
  }
  const chest = upBody(frame, SHARD_AT);
  const at = { x: chest.x, y: chest.y - frame.radius * SHARD_WIDE * SHARD_FLAT };
  const points = shardPoints(at, frame.radius * SHARD_WIDE * formed);
  paintShardArc(painter, points, 0.9, alpha);
  const seep = frame.reducedMotion ? 0.5 : (elapsed(frame) / SEEP_EVERY) % 1;
  for (const [index, share] of [0.35, 0.65].entries()) {
    const from = points[Math.round(share * (points.length - 1))] ?? chest;
    const k = (seep + index * 0.5) % 1;
    droplet(painter, { x: from.x, y: from.y + 1.4 + SEEP_RUN * k }, 0.8, { x: 0, y: 1 }, 0, alpha);
  }
};

// --- The strips: the tear --------------------------------------------------------------------

/** The most arcs a ring breaks into: Rend's eight. */
export const TEAR_MOST = 8;

/** How many arcs the ring breaks into for `removed` enchantments: one is Blood's two halves, none is nothing. */
export function arcsOf(removed: number): number {
  return removed <= 0 ? 0 : Math.max(2, Math.min(TEAR_MOST, removed));
}

/** How far a tear has lifted, 0..1: half lifted and held under reduced motion. */
function tearBeat(frame: ImpactFrame): number {
  return frame.reducedMotion ? 0.5 : easeOut(clamp01(frame.age / TEAR_SECONDS));
}

/** The bodies a strip took enchantments off. */
function stripped(frame: ImpactFrame): ImpactHit[] {
  return frame.hits.filter((hit) => hit.removed > 0);
}

/** Every stripped body's tear, `edge` on each arc. */
function paintTears(painter: SignaturePainter, frame: ImpactFrame, edge?: TearEdge): void {
  const t = tearBeat(frame);
  const alpha = airFade(frame);
  for (const [index, hit] of frame.hits.entries()) {
    if (hit.removed > 0) {
      tear(painter, frame, hit, index, t, alpha, arcsOf(hit.removed), edge);
    }
  }
}

/** The hem, low on the front, where the Bleeding drops live. */
function hemOf(frame: OnBodyFrame): Point {
  return placeOf(frame, 0.25, 0.75);
}

/**
 * Rip Enchantment (#5384): the tear on each body it stripped, and under it,
 * where the Bleeding landed, its clot at the hem in the cue's red.
 */
export const RIP_ENCHANTMENT: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => Math.max(TEAR_SECONDS * 3, CLOT_SECONDS),
    paintGround: none,
    paintAir(painter, frame) {
      paintTears(painter, frame);
      const k = clotBeat(frame);
      const alpha = clotFade(frame);
      for (const hit of stripped(frame)) {
        if (hit.applied.includes("bleeding")) {
          paintClot(painter, hemOf(wearerOf(frame, hit)), colourOf("bleeding"), k, alpha);
        }
      }
    },
    bounds: boundsAround,
    removalHits: true,
  },
});

/**
 * Corrupt Enchantment (#5384, elite): the tear on the body it stripped, one
 * more arc tarnishing as it settles from the ring onto the chest; then the
 * leech and the shard, worn. Nothing came off, no hex went on: nothing plays.
 */
export const CORRUPT_ENCHANTMENT: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => TEAR_SECONDS * 3,
    paintGround: none,
    paintAir(painter, frame) {
      paintTears(painter, frame);
      const t = tearBeat(frame);
      const alpha = airFade(frame);
      for (const hit of stripped(frame)) {
        const wearer = wearerOf(frame, hit);
        const ring = { x: hit.at.x, y: hit.at.y + POOL_DROP * wearer.radius };
        const chest = upBody(wearer, SHARD_AT);
        const at = between(ring, chest, t);
        const wide = wearer.radius * (1 - (1 - SHARD_WIDE) * t);
        paintShardArc(painter, shardPoints(at, wide), 1 - 0.6 * t, alpha);
      }
    },
    bounds: boundsAround,
    removalHits: true,
  },
  onBody: hex(paintShard),
});

// --- Pain of Disenchantment: the shatter -----------------------------------------------------

/** The shatter's most arcs, how far they fly out, px, and its shards' flight, s. */
const SHATTER_MOST = 3;
const SHATTER_OUT = 6;
const SHARD_FLIGHT = 0.25;

/** One pale arc of the shatter, `k` of its flight out, with its deep shadow under it. */
function paintShatter(
  painter: SignaturePainter,
  wearer: OnBodyFrame,
  arcs: number,
  k: number,
  alpha: number,
): void {
  const ring = { x: wearer.at.x, y: wearer.at.y + POOL_DROP * wearer.radius };
  const share = TURN / arcs;
  for (let piece = 0; piece < arcs; piece += 1) {
    const middle = Math.PI + piece * share;
    const at = moved(ring, { x: Math.cos(middle), y: Math.sin(middle) * FLAT }, SHATTER_OUT * k);
    const from = middle - share * 0.4;
    const points = arc(at, wearer.radius + 3, FLAT, from, from + share * 0.8, 7);
    painter.lineStyle(2, DARK_DEEP, 0.7 * alpha);
    painter.strokePoints(
      points.map((point) => ({ x: point.x, y: point.y + 0.9 })),
      false,
    );
    painter.lineStyle(1.3, DARK_PULSE, 0.95 * alpha);
    painter.strokePoints(points, false);
  }
}

/** A pale shard in flight from `from` to `to`, `k` of the way: a small lit diamond. */
function paintPaleShard(
  painter: SignaturePainter,
  from: Point,
  to: Point,
  k: number,
  alpha: number,
): void {
  const at = between(from, to, k, 4 * Math.sin(k * Math.PI));
  const d = towards(from, to);
  const side = { x: -d.y, y: d.x };
  const diamond = [moved(at, d, 2.4), moved(at, side, 1), moved(at, d, -2.4), moved(at, side, -1)];
  painter.fillStyle(DARK_DEEP, 0.6 * alpha);
  painter.fillPoints(
    diamond.map((point) => ({ x: point.x, y: point.y + 0.8 })),
    true,
  );
  painter.fillStyle(DARK_PULSE, alpha);
  painter.fillPoints(diamond, true);
}

/**
 * Pain of Disenchantment (#5384, elite): on the body it stripped, its ring's
 * pieces, up to three, turned pale and flying out; a pale shard from it to
 * each neighbour that lost health, and #5374's snap on every body that did.
 * Nothing removed, nobody loses anything: nothing plays.
 */
export const PAIN_OF_DISENCHANTMENT: SkillSignature = capped({
  cast: DARK_CAST,
  impact: {
    life: () => SHARD_FLIGHT + SNAP_SECONDS,
    paintGround: none,
    paintAir(painter, frame) {
      const [source] = stripped(frame);
      if (source === undefined) {
        return;
      }
      const centre = wearerOf(frame, source);
      const k = frame.reducedMotion ? 0.5 : clamp01(frame.age / SHARD_FLIGHT);
      const fade = frame.reducedMotion ? 1 : 1 - k;
      paintShatter(painter, centre, Math.min(source.removed, SHATTER_MOST), k, fade);
      for (const hit of frame.hits) {
        if (hit.healthLost <= 0) {
          continue;
        }
        const wearer = wearerOf(frame, hit);
        if (hit === source) {
          snap(painter, wearer, strikeHandOf(wearer), snapBeat(frame), 1);
          continue;
        }
        const to = chestOf(wearer);
        if (k < 1) {
          paintPaleShard(painter, chestOf(centre), to, k, 1);
        }
        const rim = moved(to, towards(to, chestOf(centre)), wearer.radius * 0.8);
        snap(painter, wearer, rim, snapBeat(frame, frame.reducedMotion ? 0 : SHARD_FLIGHT), 1);
      }
    },
    bounds: boundsAround,
  },
});

// --- Rend, Desecrate and Defile, Chilblains --------------------------------------------------

/** How long Rend's price waits after the tear, s: the art's beat, not the sim's. */
const CASTER_PRICE_LATE = 0.6;

/**
 * Rend Enchantments (#5384): the tear on each body it stripped, its ring in
 * as many arcs as came off, eight at most; then the price, 600 ms late, the
 * caster's droplets for the Monk enchantments it took. Under reduced motion
 * the tear stands half lifted and the price with it.
 */
export const REND_ENCHANTMENTS: SkillSignature = {
  cast: HEAVY_CAST,
  impact: {
    life: () => paidSeconds(CASTER_PRICE_LATE),
    paintGround(painter, frame) {
      paintPaidPool(painter, frame, frame.reducedMotion ? 0 : CASTER_PRICE_LATE);
    },
    paintAir(painter, frame) {
      if (frame.age < (frame.reducedMotion ? STILL_FLASH : TEAR_SECONDS * 3)) {
        paintTears(painter, frame);
      }
      paintPaidDrops(painter, frame, frame.reducedMotion ? 0 : CASTER_PRICE_LATE);
    },
    bounds: boundsAround,
    casterBounds: handBounds,
    removalHits: true,
  },
};

/** The count: how far out its rings start and end, px past the rim, and how fast they step out, s. */
const COUNT_FROM = 1.5;
const COUNT_TO = 6;
const COUNT_STEP = 0.06;
const COUNT_GROW = 0.12;
/** #5332's burst on the chest, px. */
const COUNT_BURST = 8;

/** How far out the count's ring `index` of `count` lies past the rim, px: never past r+6. */
export function countRingOut(index: number, count: number): number {
  const step = count > 1 ? Math.min(COUNT_FROM, (COUNT_TO - COUNT_FROM) / (count - 1)) : 0;
  return COUNT_FROM + step * index;
}

/** The count on `hit`: one thin deep ring per enchantment it wore, stepping out from the rim, lit on top. */
function paintCount(
  painter: SignaturePainter,
  frame: ImpactFrame,
  hit: ImpactHit,
  alpha: number,
): void {
  const wearer = wearerOf(frame, hit);
  const ring = { x: hit.at.x, y: hit.at.y + POOL_DROP * wearer.radius };
  for (let index = 0; index < hit.enchantments; index += 1) {
    const grown = frame.reducedMotion
      ? 1
      : easeOut(clamp01((frame.age - index * COUNT_STEP) / COUNT_GROW));
    if (grown <= 0) {
      break;
    }
    const r = wearer.radius + countRingOut(index, hit.enchantments) * grown;
    painter.lineStyle(0.8, DARK_DEEP, 0.85 * alpha);
    painter.strokePoints(ellipse(ring, r, FLAT), true);
    painter.lineStyle(LIT, DARK_RIM, 0.7 * alpha);
    painter.strokePoints(arc(ring, r, FLAT, Math.PI * 1.1, Math.PI * 1.9, 7), false);
  }
}

/**
 * Desecrate Enchantments and Defile Enchantments (#5384), one look: #5332's
 * burst on each body it hurt and one ring per enchantment it wore. The
 * enchantments stay: a bare foe gets the burst alone.
 */
const COUNT: SkillSignature = capped({
  cast: HEAVY_CAST,
  impact: {
    life: () => TEAR_SECONDS * 3,
    paintGround: none,
    paintAir(painter, frame) {
      const alpha = airFade(frame);
      const grow = frame.reducedMotion ? 1 : easeOut(clamp01(frame.age / 0.1));
      for (const [index, hit] of frame.hits.entries()) {
        if (hit.damage < 1) {
          continue;
        }
        const chest = chestOf(wearerOf(frame, hit));
        burst(
          painter,
          chest,
          COUNT_BURST * (0.5 + 0.5 * grow),
          seeded(hitSeed(frame, index)),
          alpha,
        );
        paintCount(painter, frame, hit, alpha);
      }
    },
    bounds: boundsAround,
  },
});

export const DESECRATE_ENCHANTMENTS: SkillSignature = COUNT;
export const DEFILE_ENCHANTMENTS: SkillSignature = COUNT;

/** #5376's rime on a torn arc: pale beads along its outer edge, large and small by turns. */
const RIMED: TearEdge = (painter, points, out, alpha) => {
  for (let index = 1; index < points.length; index += 2) {
    const at = points[index];
    if (at !== undefined) {
      const size = index % 4 === 1 ? RIME_LARGE : RIME_SMALL;
      paleBead(painter, moved(at, out, 1.2), size * 0.8, alpha);
    }
  }
};

/**
 * Chilblains (#5384): the price is a condition, so #5378's Poison clot forms
 * on the caster's own flank (it makes no hit, as Poisoned Heart's); on each
 * foe, the rimed tear for what came off it and the dark pulse under the cold.
 */
export const CHILBLAINS: SkillSignature = capped({
  cast: HEAVY_CAST,
  impact: {
    life: () => TEAR_SECONDS * 3,
    paintGround: none,
    paintAir(painter, frame) {
      const caster = casterBody(frame);
      if (caster !== undefined) {
        paintClot(painter, flankOf(caster), colourOf("poison"), clotBeat(frame), clotFade(frame));
      }
      paintTears(painter, frame, RIMED);
      const t = tearBeat(frame);
      for (const hit of frame.hits) {
        if (hit.damage >= 1) {
          darkPulse(painter, chestOf(wearerOf(frame, hit)), 4, 1 - t);
        }
      }
    },
    bounds: boundsAround,
    casterBounds: handBounds,
  },
});

export const DARK_WELLS_SIGNATURES: SignatureTable = {
  // Curses: the wells and the strips (#5384).
  "necromancer.well-of-silence": WELL_OF_SILENCE,
  "necromancer.well-of-darkness": WELL_OF_DARKNESS,
  "necromancer.well-of-ruin": WELL_OF_RUIN,
  "necromancer.well-of-weariness": WELL_OF_WEARINESS,
  "necromancer.lingering-curse": LINGERING_CURSE,
  "necromancer.rip-enchantment": RIP_ENCHANTMENT,
  "necromancer.corrupt-enchantment": CORRUPT_ENCHANTMENT,
  "necromancer.pain-of-disenchantment": PAIN_OF_DISENCHANTMENT,
  "necromancer.rend-enchantments": REND_ENCHANTMENTS,
  "necromancer.desecrate-enchantments": DESECRATE_ENCHANTMENTS,
  "necromancer.defile-enchantments": DEFILE_ENCHANTMENTS,
  "necromancer.chilblains": CHILBLAINS,
};
