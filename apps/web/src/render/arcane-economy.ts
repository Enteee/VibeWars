/**
 * Inspiration Magic, the signets, the purses and the ether hexes (#5466,
 * ADR-0070), Mesmer slice 5D of #5273. The study is #5459
 * (`docs/art/5273-arcane-economy-study.md`). One purse, at the chest: each
 * of the five Energy statuses wears a glass square there, plum edged, grown
 * from a sliver, and what is behind the glass is the whole read. Its growth
 * is the cast of the three enchantments: nothing aimed.
 *
 * Several purses share the chest side by side, in `worn` order, scaled to
 * stay inside r. The four hexes wear the hex board's pane with a glyph of
 * their own. The loops are keyed on the worn status, never on a number: the
 * trickle (a mote at a time into the head) and the leak (Power Flux's mote).
 *
 * The end comes from the snapshot: the Recalls always crack, Auspicious
 * cracks when spent and fades run out, Channeling and Lyssa's Aura fade.
 * The pays draw only on real data: a payout, the gather, the tithe and
 * Failure's pay on the frame's `energy`, Hex Eater's motes on
 * `removedHexes`, the foe losses on `energyLost`, Ether Lord's shed on
 * `casterLost`, Lyssa's renew on `renewedAt`. Mote counts are the art's,
 * never an amount. Nothing reaches r+8 over a body, and under reduced
 * motion each beat holds one frame.
 */

import { stroke } from "./arcane-illusion.js";
import { casterOf, columnAt, drain, fadeOf, gainOf, riseOf, threadOf } from "./arcane-drains.js";
import { BAND_END, BROKEN_EARLY, castOf } from "./arcane-interrupts.js";
import { handSlotOf } from "./arcane-locks.js";
import {
  bodyOf,
  END_SECONDS,
  fluxMote,
  glyphPoint,
  HAND_CAST,
  headOf,
  hexWorn,
  seedOf,
  slotOf,
  STEEL,
  topOf,
  type Body,
  type GlyphInk,
  type Hex,
} from "./arcane-statuses.js";
import {
  ARCANE_GLASS,
  ARCANE_MOTE,
  ARCANE_PANE,
  ARCANE_PLUM,
  ARCANE_VIOLET,
  ARCANE_WEARY,
  along,
  cracks,
  mindThread,
  mote,
  seal,
  shard,
  shatterFlash,
} from "./arcane-vocab.js";
import { ELITE_GOLD } from "./elite-moments.js";
import { noise } from "./meteor-shower.js";
import {
  bodyBounds,
  capped,
  clamp01,
  easeOut,
  elapsed,
  holds,
  none,
  spent,
} from "./signature-kit.js";
import type {
  ImpactArt,
  ImpactFrame,
  OnBodyArt,
  OnBodyFrame,
  Point,
  SignaturePainter,
  SignatureTable,
  SkillSignature,
} from "./skill-signatures.js";

/** The purse: its side, the gap between two, and its growth from a sliver, s. */
const PURSE = 9;
const PURSE_GAP = 1.6;
const PURSE_FORM = 0.3;
/** How much of r a row of purses may span either side of the body. */
const ROW_SPAN = 0.9;
/** Signet of Recall's long sheet beside its purse: the gap, its width, its height for the purse's. */
const SHEET_GAP = 1.2;
const SHEET_WIDE = 1.6;
const SHEET_TALL = 1.2;
/** A tiny mote behind the glass, its pitch, and how many to a row. */
const TINY = 1.1;
const TINY_PITCH = 1.45;
const TINY_ROW = 5;
/** How often the trickle sends a mote into the head, s. */
const TRICKLE_EVERY = 2;
/** How long Lyssa's renew flash lasts, s. */
const RENEW_FLASH = 0.25;
/** How far the crack's four shards fall, px, and how much of the end the glass holds cracked. */
const CRACK_SHARDS = 4;
const CRACK_FALL = 7;
const CRACK_HOLD = 0.3;
/** Past this many, a payout rises in two columns: board A's flood. */
const FLOOD = 10;
const STREAM_GAP = 3;
/** The gain's lift over the straight way in, px. */
const LIFT = 4;
/** The gather's ring round the head, px, how long it forms, and its three waves' start and spacing, s. */
const GATHER_RING = 12;
const GATHER_FORM = 0.1;
const GATHER_AT = 0.15;
const GATHER_WAVE = 0.1;
const GATHER_SECONDS = 0.14;
const GATHER_WAVES = 3;
/** Where loose motes form round the head (the tithe, Failure's pay), px: Waste Not's. */
const LOOSE_RING = 8;
/** How long Ether Signet's seal takes to fade when nothing fired, s. */
const SEAL_FADE = 0.5;
/** The column off a head stops under the bar: r+8 less a mote. */
const BAR = 8;
const MOTE_HALF = 1.4;

/** The five Energy statuses that wear a purse, in no order: `worn` gives theirs. */
const PURSE_STATUSES: ReadonlySet<string> = new Set([
  "mantra-of-recall",
  "signet-of-recall",
  "auspicious-incantation",
  "channeling",
  "lyssas-aura",
]);

/** What is behind a purse's glass. */
type Contents =
  | { readonly kind: "grid"; readonly count: number; readonly watermark: boolean }
  | { readonly kind: "pane" }
  | { readonly kind: "ringed" }
  | { readonly kind: "column" };

/** One Energy status's purse: what it holds, its edge, and how it ends. */
interface Purse {
  readonly contents: Contents;
  /** The elite's gold edge, its whole life. */
  readonly gold: boolean;
  /** Signet of Recall's long sheet, shortening with the time. */
  readonly sheet: boolean;
  /** Mantra of Recall's glass thinning with the time, its motes staying. */
  readonly thins: boolean;
  /** "crack" whatever the end, "spent" cracks only early, "fade" never cracks. */
  readonly ends: "crack" | "spent" | "fade";
  /** The trickle out of its top, the leak off the head. */
  readonly trickle: boolean;
  readonly leak: boolean;
  /** Lyssa's renew flash on `renewedAt`. */
  readonly renews: boolean;
}

const PURSE_DEFAULTS = {
  gold: false,
  sheet: false,
  thins: false,
  trickle: false,
  leak: false,
  renews: false,
} as const;

/** How a purse shows this frame. */
interface PurseLook {
  /** From a sliver at 0 to whole at 1. */
  readonly formed: number;
  readonly alpha: number;
  /** How much of its glass is left, 1 whole. */
  readonly glass: number;
  /** Signet of Recall's sheet, the share of its time left. */
  readonly left: number;
  /** A flash over it, 0 for none. */
  readonly flash: number;
  /** Cracks in its glass. */
  readonly cracked: number;
  readonly seed: number;
}

// --- The places -------------------------------------------------------------------

/** The chest: the seal's place, half way up the body. */
function chestOf(body: Body): Point {
  return { x: body.at.x, y: body.at.y - body.tall * 0.5 };
}

/** How wide a purse sits in the row, u: Signet of Recall's with its sheet. */
function footprint(statusId: string): number {
  return statusId === "signet-of-recall" ? PURSE + SHEET_GAP + SHEET_WIDE : PURSE;
}

/**
 * Where `frame`'s purse sits in the row at the chest, and its scale: each
 * takes its place among the purse statuses in `worn`, sorted, so it never
 * reshuffles, and the row is scaled to stay inside r.
 */
function purseAt(frame: OnBodyFrame): { centre: Point; scale: number } {
  const row = frame.worn.filter((id) => PURSE_STATUSES.has(id));
  const ids = row.includes(frame.statusId) ? row : [frame.statusId];
  const total =
    ids.reduce((sum, id) => sum + footprint(id), 0) + PURSE_GAP * Math.max(0, ids.length - 1);
  const scale = Math.min(1, (2 * ROW_SPAN * frame.radius) / total);
  let offset = 0;
  for (const id of ids) {
    if (id === frame.statusId) {
      break;
    }
    offset += footprint(id) + PURSE_GAP;
  }
  const chest = chestOf(frame);
  return {
    centre: { x: chest.x + (offset + PURSE / 2 - total / 2) * scale, y: chest.y },
    scale,
  };
}

// --- The shapes -------------------------------------------------------------------

/** An upright rectangle `wide` by `tall` round `at`. */
function rect(at: Point, wide: number, tall: number): Point[] {
  return [
    { x: at.x - wide / 2, y: at.y - tall / 2 },
    { x: at.x + wide / 2, y: at.y - tall / 2 },
    { x: at.x + wide / 2, y: at.y + tall / 2 },
    { x: at.x - wide / 2, y: at.y + tall / 2 },
  ];
}

/** A tiny mote behind the glass, `size` px. */
function tiny(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(ARCANE_MOTE, 0.95 * alpha);
  painter.fillPoints(rect(at, size, size), true);
}

/** What `contents` puts behind the glass round `at`, `s` px a unit. */
function paintContents(
  painter: SignaturePainter,
  at: Point,
  s: number,
  contents: Contents,
  alpha: number,
): void {
  const point = (x: number, y: number): Point => ({ x: at.x + x * s, y: at.y + y * s });
  switch (contents.kind) {
    case "grid": {
      if (contents.watermark) {
        // The seal's diamond, left in the glass.
        painter.fillStyle(ARCANE_VIOLET, 0.3 * alpha);
        painter.fillPoints([point(0, -3), point(3, 0), point(0, 3), point(-3, 0)], true);
      }
      const rows = Math.ceil(contents.count / TINY_ROW);
      for (let index = 0; index < contents.count; index += 1) {
        const row = Math.floor(index / TINY_ROW);
        const inRow = Math.min(TINY_ROW, contents.count - row * TINY_ROW);
        const column = index % TINY_ROW;
        tiny(
          painter,
          point((column - (inRow - 1) / 2) * TINY_PITCH, (row - (rows - 1) / 2) * TINY_PITCH),
          TINY * s,
          alpha,
        );
      }
      return;
    }
    case "pane": {
      // A skill (the next one), its cost back beside it, the longer recharge under it.
      const pane = rect(point(-1.1, -0.5), 2.6 * s, 3.2 * s);
      painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
      painter.fillPoints(pane, true);
      painter.lineStyle(0.6, ARCANE_PLUM, 0.9 * alpha);
      painter.strokePoints(pane, true);
      tiny(painter, point(1.9, -0.5), 1.5 * s, alpha);
      const under = [point(-2.6, 2), point(0.4, 2)] as const;
      painter.lineStyle(0.5, ARCANE_WEARY, 0.95 * alpha);
      painter.lineBetween(under[0].x, under[0].y, under[1].x, under[1].y);
      return;
    }
    case "ringed":
      painter.lineStyle(0.8, ARCANE_PLUM, 0.9 * alpha);
      painter.strokeCircle(at.x, at.y, 2.4 * s);
      tiny(painter, at, 1.6 * s, alpha);
      return;
    case "column":
      for (const y of [-2.2, -0.73, 0.73, 2.2]) {
        tiny(painter, point(0, y), TINY * s, alpha);
      }
  }
}

/**
 * A purse at `at`, `scale` of its size: plum edged glass grown from a
 * sliver, its contents, its highlight, gold for an elite, Signet of
 * Recall's sheet beside it, cracked or flashed as `look` says.
 */
function paintPurse(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  purse: Purse,
  look: PurseLook,
): void {
  const { alpha } = look;
  if (alpha <= 0 || look.formed <= 0) {
    return;
  }
  const side = PURSE * scale;
  const wide = side * (0.1 + 0.9 * look.formed);
  if (look.flash > 0) {
    shatterFlash(painter, at, side * 0.75, look.flash * alpha);
  }
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(rect(at, wide, side), true);
  painter.fillStyle(ARCANE_PANE, (0.25 + 0.5 * look.glass) * alpha);
  painter.fillPoints(rect(at, wide - 1.4 * scale, side - 1.4 * scale), true);
  // The contents come in as the glass widens past half.
  const inside = clamp01((look.formed - 0.5) * 2);
  if (inside > 0) {
    paintContents(painter, at, scale, purse.contents, inside * alpha);
  }
  painter.lineStyle(0.8, ARCANE_GLASS, (0.4 + 0.5 * look.glass) * alpha);
  painter.lineBetween(
    at.x - wide * 0.36,
    at.y - side * 0.36,
    at.x - wide * 0.36 + wide * 0.4,
    at.y - side * 0.36,
  );
  if (purse.gold) {
    painter.lineStyle(0.8, ELITE_GOLD, 0.9 * alpha);
    painter.strokePoints(rect(at, wide + 1.2 * scale, side + 1.2 * scale), true);
  }
  if (purse.sheet && inside > 0) {
    // The debt's time, standing beside the purse, shorter as it runs.
    const tall = side * SHEET_TALL * look.left;
    const foot = at.y + side / 2;
    const x = at.x + side / 2 + (SHEET_GAP + SHEET_WIDE / 2) * scale;
    const sheet = rect({ x, y: foot - tall / 2 }, SHEET_WIDE * scale, tall);
    painter.fillStyle(ARCANE_PLUM, 0.8 * inside * alpha);
    painter.fillPoints(sheet, true);
    painter.fillStyle(ARCANE_GLASS, 0.9 * inside * alpha);
    painter.fillPoints(rect({ x, y: foot - tall / 2 }, SHEET_WIDE * scale * 0.5, tall * 0.9), true);
  }
  if (look.cracked > 0) {
    cracks(painter, at, wide / 2, side / 2, look.cracked, look.seed, alpha);
  }
}

/** The crack's four shards falling from the purse at `at`, `k` of their fall. */
function crackShards(
  painter: SignaturePainter,
  at: Point,
  scale: number,
  k: number,
  alpha: number,
  seed: number,
): void {
  for (let index = 0; index < CRACK_SHARDS; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const out = (1.5 + 2.5 * noise(seed, 1500 + index)) * scale;
    const from = { x: at.x + side * (index < 2 ? 1.5 : 3) * scale, y: at.y };
    shard(
      painter,
      { x: from.x + side * out * k, y: from.y + CRACK_FALL * k * k },
      Math.PI / 2 + side * (0.4 + noise(seed, 1510 + index)),
      2 * scale,
      alpha,
    );
  }
}

/** One mote in flight `q` from `from` to `to` on a short arc lifted over the straight way. */
function arc(from: Point, to: Point, q: number): Point {
  const lift = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - LIFT };
  return along(along(from, lift, q), along(lift, to, q), q);
}

/** The lilac glow at `head` as `home` of `count` motes have gone in. */
function glow(
  painter: SignaturePainter,
  head: Point,
  home: number,
  count: number,
  alpha: number,
): void {
  if (home > 0) {
    painter.fillStyle(ARCANE_MOTE, 0.45 * alpha * Math.min(1, home / Math.min(count, 6)));
    painter.fillCircle(head.x, head.y, 3);
  }
}

/**
 * `count` motes from where each sets out, `from(index)`, into `head` on
 * board A's gain timing; two columns past ten. Half-way when still.
 */
function intoHead(
  painter: SignaturePainter,
  frame: ImpactFrame,
  from: (index: number) => Point,
  head: Point,
  count: number,
): void {
  const streams = count > FLOOD ? 2 : 1;
  const fade = fadeOf(frame);
  let home = 0;
  for (let index = 0; index < count; index += 1) {
    const q = gainOf(frame, index, count);
    if (q >= 1) {
      home += 1;
      continue;
    }
    const out = ((index % streams) - (streams - 1) / 2) * STREAM_GAP;
    const start = from(index);
    mote(
      painter,
      arc({ x: start.x + out, y: start.y }, { x: head.x + out * 0.4, y: head.y }, q),
      fade,
    );
  }
  glow(painter, head, home, count, fade);
}

/** Where the `index`th of `count` motes forms loose round `body`'s head, `ring` px out, under the bar. */
function looseAt(body: Body, index: number, count: number, ring: number, seed: number): Point {
  const head = headOf(body);
  const angle = (index / count) * Math.PI * 2 + noise(seed, 940 + index) * 0.4;
  return {
    x: head.x + Math.cos(angle) * ring,
    y: Math.max(head.y + Math.sin(angle) * ring * 0.6, topOf(body) - BAR + MOTE_HALF + 0.2),
  };
}

/** `count` motes rising off `body`'s head and fading, going nowhere: Energy lost. */
function shed(
  painter: SignaturePainter,
  frame: ImpactFrame,
  body: Body,
  count: number,
  seed: number,
): void {
  const k = riseOf(frame);
  const fade = fadeOf(frame) * (frame.reducedMotion ? 1 : 1 - 0.6 * k);
  for (let index = 0; index < count; index += 1) {
    mote(painter, columnAt(body, index, count, k, seed), fade);
  }
}

// --- The loops --------------------------------------------------------------------

/** The trickle: one mote at a time rising from `from` into the head; under reduced motion one standing there, lit. */
function trickle(painter: SignaturePainter, frame: OnBodyFrame, from: Point): void {
  const head = headOf(frame);
  if (frame.reducedMotion) {
    mote(painter, head, 1);
    return;
  }
  const k = (elapsed(frame) % TRICKLE_EVERY) / TRICKLE_EVERY;
  mote(painter, along(from, head, easeOut(k)), Math.sin(k * Math.PI));
}

/** The leak: Power Flux's mote off the head; under reduced motion one standing there, faded. */
function leak(painter: SignaturePainter, frame: OnBodyFrame): void {
  if (frame.reducedMotion) {
    mote(painter, headOf(frame), 0.35);
    return;
  }
  fluxMote(painter, frame);
}

// --- The purses -------------------------------------------------------------------

/** Whether `frame`'s look left well before its end: spent, stripped or broken. */
function endedEarly(frame: OnBodyFrame): boolean {
  return frame.endsAt === null || frame.endsAt - frame.clock > BROKEN_EARLY;
}

/** How `purse` shows worn in `frame`. */
function wornPurse(purse: Purse, frame: OnBodyFrame): PurseLook {
  const since = frame.renewedAt === null ? Infinity : frame.clock - frame.renewedAt;
  const renewing = purse.renews && since >= 0 && since < RENEW_FLASH;
  return {
    formed: frame.reducedMotion ? 1 : easeOut(clamp01(elapsed(frame) / PURSE_FORM)),
    alpha: 1,
    glass: purse.thins ? 1 - 0.7 * spent(frame) : 1,
    left: 1 - spent(frame),
    flash: renewing ? (frame.reducedMotion ? 0.6 : 1 - since / RENEW_FLASH) : 0,
    cracked: 0,
    seed: frame.seed,
  };
}

/**
 * An Energy status's purse at the chest (#5466): grown from a sliver, its
 * contents behind the glass, its loop. It ends from the snapshot: the
 * crack (the glass breaks, four shards fall) or the fade.
 */
function pursed(purse: Purse): OnBodyArt {
  return {
    paintUnder: none,
    paintOver(painter, frame) {
      if (!holds(frame)) {
        return;
      }
      const { centre, scale } = purseAt(frame);
      paintPurse(painter, centre, scale, purse, wornPurse(purse, frame));
      if (purse.trickle) {
        trickle(painter, frame, { x: centre.x, y: centre.y - (PURSE * scale) / 2 });
      }
      if (purse.leak) {
        leak(painter, frame);
      }
    },
    bounds: bodyBounds(1.4, 8),
    end: {
      seconds: BAND_END,
      paint(painter, frame, t) {
        const { centre, scale } = purseAt(frame);
        const last = wornPurse(purse, frame);
        const cracks = purse.ends === "crack" || (purse.ends === "spent" && endedEarly(frame));
        if (!cracks) {
          paintPurse(painter, centre, scale, purse, { ...last, flash: 0, alpha: 1 - t });
          return;
        }
        if (frame.reducedMotion) {
          // The broken frame, held, fading.
          paintPurse(painter, centre, scale, purse, {
            ...last,
            flash: 0,
            alpha: 1 - t,
            cracked: 4,
          });
          crackShards(painter, centre, scale, 0.5, 1 - t, frame.seed);
          return;
        }
        paintPurse(painter, centre, scale, purse, {
          ...last,
          flash: 1 - clamp01(t / CRACK_HOLD),
          alpha: 1 - clamp01(t / CRACK_HOLD),
          cracked: 4,
        });
        crackShards(painter, centre, scale, easeOut(t), 1 - t, frame.seed);
      },
    },
  };
}

// --- The glyphs -------------------------------------------------------------------

/** A glyph's square, `size` u: plum round a glass core. */
function square(painter: SignaturePainter, at: Point, size: number, alpha: number): void {
  painter.fillStyle(ARCANE_PLUM, 0.9 * alpha);
  painter.fillPoints(rect(at, size, size), true);
  painter.fillStyle(ARCANE_GLASS, 0.9 * alpha);
  painter.fillPoints(rect(at, size * 0.5, size * 0.5), true);
}

/** Ether Lord's glyph: a crown of three squares over a bar, Energy taken as a crown. */
const CROWN: GlyphInk = (painter, at, scale, alpha) => {
  for (const x of [-1.3, 0, 1.3]) {
    square(painter, glyphPoint(at, scale, x, x === 0 ? -1.5 : -0.9), 1.1 * scale, alpha);
  }
  stroke(
    painter,
    at,
    scale,
    [
      [-1.8, 0.6],
      [1.8, 0.6],
    ],
    alpha,
  );
};

/** Ether Phantom's glyph: an empty mote, its outline in dashes, Energy that is not there. */
const EMPTY_MOTE: GlyphInk = (painter, at, scale, alpha) => {
  const half = 1.5;
  const dash = 0.9;
  painter.lineStyle(0.9 * scale, ARCANE_PLUM, 0.9 * alpha);
  for (const sign of [-1, 1]) {
    for (const along of [-half + dash / 2, half - dash / 2]) {
      // Two dashes down each side, two along the top and the foot.
      const across = glyphPoint(at, scale, sign * half, along);
      painter.lineBetween(
        across.x,
        across.y - (dash / 2) * scale,
        across.x,
        across.y + (dash / 2) * scale,
      );
      const lengthways = glyphPoint(at, scale, along, sign * half);
      painter.lineBetween(
        lengthways.x - (dash / 2) * scale,
        lengthways.y,
        lengthways.x + (dash / 2) * scale,
        lengthways.y,
      );
    }
  }
};

/** Spirit of Failure's glyph: a steel slant that misses the square at its foot, a swing gone wrong. */
const SLANT: GlyphInk = (painter, at, scale, alpha) => {
  const from = glyphPoint(at, scale, -1.4, -2.2);
  const to = glyphPoint(at, scale, 1.5, 1.4);
  painter.lineStyle(1.3 * scale, ARCANE_PLUM, 0.9 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  painter.lineStyle(0.6 * scale, STEEL, 0.95 * alpha);
  painter.lineBetween(from.x, from.y, to.x, to.y);
  square(painter, glyphPoint(at, scale, -0.9, 1.8), 1.3 * scale, alpha);
};

/** Spirit Shackles' glyph: two plum bars over a mote, the shackle and what each swing costs. */
const BARS: GlyphInk = (painter, at, scale, alpha) => {
  for (const y of [-1.8, -0.6]) {
    stroke(
      painter,
      at,
      scale,
      [
        [-1.6, y],
        [1.6, y],
      ],
      alpha,
    );
  }
  square(painter, glyphPoint(at, scale, 0, 1.5), 1.3 * scale, alpha);
};

/** A hex worn: the hex board's pane; one with a leak keeps one faded mote at the head when still. */
function hexed(hex: Hex): OnBodyArt {
  const base = hexWorn(hex);
  if (hex.motes !== true) {
    return base;
  }
  return {
    ...base,
    paintOver(painter, frame) {
      base.paintOver(painter, frame);
      if (frame.reducedMotion && holds(frame)) {
        leak(painter, frame);
      }
    },
  };
}

const ETHER_LORD_PANE = hexed({ kind: "frosted", glyph: CROWN, motes: true });

/**
 * Ether Lord worn, by its status: on the foe (`ether-lord`) the frosted
 * crown pane and the leak; on the Mesmer (`ether-lord-regeneration`) the
 * bare trickle from the chest, no pane, no purse. Its end, the pane's
 * dissolve, or the trickle's last mote going in.
 */
const ETHER_LORD_WORN: OnBodyArt = {
  paintUnder: none,
  paintOver(painter, frame) {
    if (frame.statusId !== "ether-lord-regeneration") {
      ETHER_LORD_PANE.paintOver(painter, frame);
      return;
    }
    if (holds(frame)) {
      trickle(painter, frame, chestOf(frame));
    }
  },
  bounds: bodyBounds(1.4, 8),
  end: {
    seconds: END_SECONDS,
    paint(painter, frame, t) {
      if (frame.statusId !== "ether-lord-regeneration") {
        ETHER_LORD_PANE.end?.paint(painter, frame, t);
        return;
      }
      const head = headOf(frame);
      const at = frame.reducedMotion ? head : along(chestOf(frame), head, easeOut(t));
      mote(painter, at, 1 - t);
    },
  },
};

// --- The pays ---------------------------------------------------------------------

/**
 * A payout (`energyOnly`): the status's own message, the Mesmer's gain and
 * no hit. `count` motes rise from the chest into the head, two columns
 * past ten. The crack is the end beat's. Without `energy`, nothing.
 */
function payout(count: number): ImpactArt {
  return {
    ...drain((painter, frame) => {
      const body = casterOf(frame);
      if (!frame.energy || body === undefined) {
        return;
      }
      const chest = chestOf(body);
      intoHead(
        painter,
        frame,
        (index) => ({ x: chest.x, y: chest.y + ((index % 3) - 1) * 1.5 }),
        headOf(body),
        count,
      );
    }),
    energyOnly: true,
  };
}

/**
 * `count` motes formed loose round the caster's head, falling in on the
 * gain timing; standing when still. Channeling's tithe and Failure's pay.
 */
function looseIn(painter: SignaturePainter, frame: ImpactFrame, body: Body, count: number): void {
  const head = headOf(body);
  const formed = frame.reducedMotion ? 1 : clamp01(frame.age / GATHER_FORM);
  const fade = fadeOf(frame);
  let home = 0;
  for (let index = 0; index < count; index += 1) {
    const q = frame.reducedMotion ? 0 : gainOf(frame, index, count);
    if (q >= 1) {
      home += 1;
      continue;
    }
    mote(
      painter,
      along(looseAt(body, index, count, LOOSE_RING, frame.seed), head, q),
      formed * fade,
    );
  }
  glow(painter, head, home, count, fade);
}

/** Channeling's tithe (`energyOnly`): the ringed mote flashes in the purse, three motes form loose and fall in. */
const TITHE: ImpactArt = {
  ...drain((painter, frame) => {
    const body = casterOf(frame);
    if (!frame.energy || body === undefined) {
      return;
    }
    const chest = chestOf(body);
    shatterFlash(
      painter,
      chest,
      3,
      fadeOf(frame) * (frame.reducedMotion ? 0.6 : 1 - clamp01(frame.age / 0.3)),
    );
    looseIn(painter, frame, body, 3);
  }),
  energyOnly: true,
};

/** Spirit of Failure's pay (`energyOnly`): three motes loose beside the Mesmer's head, falling in. */
const FAILURE_PAY: ImpactArt = {
  ...drain((painter, frame) => {
    const body = casterOf(frame);
    if (frame.energy && body !== undefined) {
      looseIn(painter, frame, body, 3);
    }
  }),
  energyOnly: true,
};

/**
 * Ether Signet: the message is on the caster. With `energy`, the gather:
 * eighteen motes form in a ring round the head and close on it in three
 * waves of six. Without, the seal fades at the hand.
 */
const GATHER = drain((painter, frame) => {
  const body = casterOf(frame);
  const hand = frame.caster;
  if (body === undefined || hand === undefined) {
    return;
  }
  if (!frame.energy) {
    seal(painter, hand, 9, frame.reducedMotion ? 1 : 1 - clamp01(frame.age / SEAL_FADE));
    return;
  }
  const head = headOf(body);
  const count = GATHER_WAVES * 6;
  const formed = frame.reducedMotion ? 1 : clamp01(frame.age / GATHER_FORM);
  const fade = fadeOf(frame);
  let home = 0;
  for (let index = 0; index < count; index += 1) {
    const wave = Math.floor(index / 6);
    const q = frame.reducedMotion
      ? 0
      : clamp01((frame.age - GATHER_AT - wave * GATHER_WAVE) / GATHER_SECONDS);
    if (q >= 1) {
      home += 1;
      continue;
    }
    const at = along(looseAt(body, index, count, GATHER_RING, frame.seed), head, easeOut(q));
    mote(painter, at, formed * fade);
  }
  glow(painter, head, home, count, fade);
});

/** Signet of Humility: the thread of thought from the hand to the foe's hand slot; the lock layer draws the rest. */
const HUMILITY = drain(
  (painter, frame) => {
    const hand = frame.caster;
    const target = frame.hits.find((hit) => hit.targeted);
    if (hand === undefined || target === undefined) {
      return;
    }
    const { reach, alpha } = threadOf(frame);
    mindThread(painter, hand, handSlotOf(bodyOf(frame, target)), reach, alpha);
  },
  { emptyTarget: true },
);

/**
 * Hex Eater Signet: the thread to the touched ally's hex slot. With
 * `energy`, three motes per hex lifted form at each hit's slot and ride
 * into the Mesmer's head. The panes leave through their own ends.
 */
const HEX_EATER = drain(
  (painter, frame) => {
    const hand = frame.caster;
    const target = frame.hits.find((hit) => hit.targeted);
    if (hand !== undefined && target !== undefined) {
      const { reach, alpha } = threadOf(frame);
      mindThread(painter, hand, slotOf(bodyOf(frame, target), "whole"), reach, alpha);
    }
    const body = casterOf(frame);
    if (!frame.energy || body === undefined) {
      return;
    }
    const starts = frame.hits.flatMap((hit) => {
      const slot = slotOf(bodyOf(frame, hit), "whole");
      return Array.from({ length: 3 * hit.removedHexes }, () => slot);
    });
    if (starts.length > 0) {
      intoHead(
        painter,
        frame,
        (index) => starts[index] ?? headOf(body),
        headOf(body),
        starts.length,
      );
    }
  },
  { emptyTarget: true, removalHits: true },
);

/** Ether Lord's cast message: with `casterLost`, the shed, eight motes off the Mesmer's own head. */
const ETHER_LORD_SHED = drain((painter, frame) => {
  const body = casterOf(frame);
  if (frame.casterLost && body !== undefined) {
    shed(painter, frame, body, 8, frame.seed);
  }
});

/**
 * A foe's loss (`energyLossHits`): on each hit that lost Energy, `count`
 * motes rise off its head and fade, going nowhere; Shackles' pane flashes.
 */
function foeLoss(count: number, flashes: boolean): ImpactArt {
  return drain(
    (painter, frame) => {
      for (const hit of frame.hits) {
        if (hit.energyLost < 1) {
          continue;
        }
        const body = bodyOf(frame, hit);
        if (flashes) {
          const lit = frame.reducedMotion ? 0.6 : 1 - clamp01(frame.age / 0.3);
          shatterFlash(painter, slotOf(body, "whole"), 3.2, lit * fadeOf(frame));
        }
        shed(painter, frame, body, count, seedOf(frame, hit));
      }
    },
    { energyLossHits: true },
    false,
  );
}

// --- The twelve -------------------------------------------------------------------

const SEAL_CAST = castOf("seal");

export const SIGNET_OF_HUMILITY: SkillSignature = capped({ cast: SEAL_CAST, impact: HUMILITY });

export const HEX_EATER_SIGNET: SkillSignature = capped({ cast: SEAL_CAST, impact: HEX_EATER });

export const ETHER_SIGNET: SkillSignature = capped({ cast: SEAL_CAST, impact: GATHER });

export const SIGNET_OF_RECALL: SkillSignature = capped({
  cast: SEAL_CAST,
  onBody: pursed({
    ...PURSE_DEFAULTS,
    contents: { kind: "grid", count: 19, watermark: true },
    sheet: true,
    ends: "crack",
    leak: true,
  }),
  impact: payout(19),
});

export const CHANNELING: SkillSignature = capped({
  onBody: pursed({ ...PURSE_DEFAULTS, contents: { kind: "ringed" }, ends: "fade" }),
  impact: TITHE,
});

export const LYSSAS_AURA: SkillSignature = {
  onBody: pursed({
    ...PURSE_DEFAULTS,
    contents: { kind: "column" },
    gold: true,
    ends: "fade",
    trickle: true,
    renews: true,
  }),
};

export const AUSPICIOUS_INCANTATION: SkillSignature = capped({
  onBody: pursed({ ...PURSE_DEFAULTS, contents: { kind: "pane" }, ends: "spent" }),
  impact: payout(9),
});

export const MANTRA_OF_RECALL: SkillSignature = capped({
  onBody: pursed({
    ...PURSE_DEFAULTS,
    contents: { kind: "grid", count: 22, watermark: false },
    gold: true,
    thins: true,
    ends: "crack",
  }),
  impact: payout(22),
});

export const ETHER_LORD: SkillSignature = capped({
  cast: HAND_CAST,
  onBody: ETHER_LORD_WORN,
  impact: ETHER_LORD_SHED,
});

export const ETHER_PHANTOM: SkillSignature = capped({
  onBody: hexed({ kind: "frosted", glyph: EMPTY_MOTE, motes: true }),
  impact: foeLoss(4, false),
});

export const SPIRIT_OF_FAILURE: SkillSignature = capped({
  onBody: hexed({ kind: "whole", glyph: SLANT }),
  impact: FAILURE_PAY,
});

export const SPIRIT_SHACKLES: SkillSignature = capped({
  onBody: hexed({ kind: "whole", glyph: BARS }),
  impact: foeLoss(5, true),
});

export const ARCANE_ECONOMY_SIGNATURES: SignatureTable = {
  // Inspiration Magic: the signets, the purses and the ether hexes (#5466).
  "mesmer.signet-of-humility": SIGNET_OF_HUMILITY,
  "mesmer.hex-eater-signet": HEX_EATER_SIGNET,
  "mesmer.ether-signet": ETHER_SIGNET,
  "mesmer.signet-of-recall": SIGNET_OF_RECALL,
  "mesmer.channeling": CHANNELING,
  "mesmer.lyssas-aura": LYSSAS_AURA,
  "mesmer.auspicious-incantation": AUSPICIOUS_INCANTATION,
  "mesmer.mantra-of-recall": MANTRA_OF_RECALL,
  "mesmer.ether-lord": ETHER_LORD,
  "mesmer.ether-phantom": ETHER_PHANTOM,
  "mesmer.spirit-of-failure": SPIRIT_OF_FAILURE,
  "mesmer.spirit-shackles": SPIRIT_SHACKLES,
};
